import { Inject, Injectable, isDevMode } from '@angular/core';
import { DOCUMENT } from '@angular/common';
import {
  HttpClient,
  HttpErrorResponse,
  HttpParams,
} from '@angular/common/http';
import { Meta, Title } from '@angular/platform-browser';
import { ActivatedRoute, ResolveEnd, Router } from '@angular/router';
import { Observable, Subscription, of } from 'rxjs';
import { catchError, filter, map, shareReplay } from 'rxjs/operators';
import { environment } from 'src/environments/environment';
import {
  SeoEntityKey,
  SeoEntityModule,
  SeoEntityType,
  classifiedAdSeoKey,
} from '../enum/SeoEntity';
import {
  SeoFallback,
  SeoMetadata,
  SeoMetadataDto,
} from '../model/SeoMetadata';
import { PostUrlSource, buildPostPath } from '../utils/post-url.util';
import {
  chooseCanonicalUrl,
  staticPageCanonicalUrl,
  toCanonicalUrl,
} from '../utils/canonical-url.util';

/**
 * Site-wide head values from index.html, restored on every page change.
 * There is no default canonical: each page has its own, or none.
 */
interface HeadDefaults {
  title: string;
  description: string | null;
  robots: string | null;
}

interface CacheEntry {
  expires: number;
  value$: Observable<SeoMetadata | null>;
}

const CACHE_TTL_MS = 10 * 60 * 1000;
const ROBOTS_INDEX = 'index, follow';
const ROBOTS_NOINDEX = 'noindex, nofollow';

/**
 * Centralised SEO for detail pages, backed by GET api/Seo/GetByEntity.
 *
 * - getSeoMetadata(): fetches one record by (entityType, entityModule, entityId).
 *   Results (including "no record") are cached per full key; concurrent calls
 *   for the same key share one HTTP request.
 * - applyEntitySeo(): what pages call. Sets <title>, meta description,
 *   meta robots and the single <link rel="canonical"> from the record,
 *   falling back to page-supplied values / site defaults.
 * - setPageCanonical(): for search and category pages, whose canonical is only
 *   known once the location / category has been resolved.
 * - applyNotFound(): for pages without content (missing record, unknown URL).
 * - On every route change the head is reset to the index.html defaults, the
 *   canonical becomes the new page's own URL (listing / static pages), and
 *   any pending SEO request is cancelled, so one page's metadata can never
 *   survive onto the next.
 *
 * This service is the only writer of those four head elements.
 */
@Injectable({ providedIn: 'root' })
export class SeoService {
  private readonly endpoint = `${environment.baseUrl}Seo/GetByEntity`;
  private readonly cache = new Map<string, CacheEntry>();
  private readonly defaults: HeadDefaults;
  private pageSub?: Subscription;
  private lastPath: string | null = null;

  constructor(
    private http: HttpClient,
    private title: Title,
    private meta: Meta,
    private router: Router,
    @Inject(DOCUMENT) private document: Document,
  ) {
    this.defaults = this.captureDefaults();

    // ResolveEnd: guards and resolvers have passed and the new components are
    // about to be created, so this always runs before the next page applies
    // its own metadata. Query/fragment-only changes keep the current page.
    this.router.events
      .pipe(filter((e): e is ResolveEnd => e instanceof ResolveEnd))
      .subscribe((e) => {
        const path = e.urlAfterRedirects.split(/[?#]/)[0];
        if (path === this.lastPath) return;
        this.lastPath = path;
        this.resetToDefaults(path);
      });
  }

  // ---------------------------------------------------------------- fetching

  /**
   * The SEO record of one entity, or null when there is none (404), the key
   * is invalid, or the request fails. Never errors.
   */
  getSeoMetadata(
    entityType: SeoEntityType,
    entityModule: SeoEntityModule | null,
    entityId: number,
  ): Observable<SeoMetadata | null> {
    const key: SeoEntityKey = { entityType, entityModule, entityId };
    if (!this.isValidKey(key)) {
      this.debug('Invalid SEO entity key, request skipped', key);
      return of(null);
    }

    const cacheKey = this.cacheKey(key);
    const hit = this.cache.get(cacheKey);
    if (hit && hit.expires > Date.now()) return hit.value$;

    let params = new HttpParams()
      .set('entityType', key.entityType)
      .set('entityId', key.entityId);
    // Modules are nullable: omitting the parameter is how the API receives null.
    if (key.entityModule !== null) {
      params = params.set('entityModule', key.entityModule);
    }

    const value$ = this.http.get<unknown>(this.endpoint, { params }).pipe(
      map((res) => this.normalize(res, key)),
      catchError((err: unknown) => {
        if (err instanceof HttpErrorResponse && err.status === 404) {
          return of(null); // expected: no SEO record for this entity
        }
        // Network / server error: do not cache, so a later visit retries.
        this.evict(cacheKey, value$);
        this.debug('SEO request failed', { key, error: err });
        return of(null);
      }),
      // refCount: if every subscriber leaves (page changed) the HTTP request
      // is cancelled, and the next subscriber starts a fresh one.
      shareReplay({ bufferSize: 1, refCount: true }),
    );

    this.cache.set(cacheKey, { expires: Date.now() + CACHE_TTL_MS, value$ });
    return value$;
  }

  // ------------------------------------------------------------ applying

  /**
   * Fetches the entity's SEO record and applies it to the document head.
   *
   * @param key      full entity key, or null when the page has no SEO entity
   *                 (only the fallback is applied).
   * @param fallback page-known values for a missing record / blank fields.
   *                 Its canonicalUrl is the page's own URL, which also
   *                 replaces a record canonical that opens another page.
   * @param route    the calling page's route: if that page is no longer
   *                 active (late async callback) the call is ignored.
   */
  applyEntitySeo(
    key: SeoEntityKey | null,
    fallback: SeoFallback = {},
    route?: ActivatedRoute,
  ): void {
    if (route && !this.isRouteActive(route)) return;

    this.pageSub?.unsubscribe();
    // No canonical while the record loads.
    this.setCanonical(null);

    if (!key) {
      this.applyTags(null, fallback);
      return;
    }
    this.pageSub = this.getSeoMetadata(
      key.entityType,
      key.entityModule,
      key.entityId,
    ).subscribe((seo) => this.applyTags(seo, fallback));
  }

  /**
   * Classified-ad detail pages: entity key from the page's module and the
   * ad's own primary key; canonical fallback is the ad's SEO route.
   */
  applyClassifiedAdSeo(
    module: SeoEntityModule,
    post: (PostUrlSource & { id?: unknown }) | null | undefined,
    route: ActivatedRoute,
    guid?: string | null,
  ): void {
    const adId = Number(post?.id);
    if (!post || !Number.isInteger(adId) || adId <= 0) return;
    const path = buildPostPath({
      ...post,
      // `id` is the numeric primary key here, not the GUID buildPostPath reads.
      id: null,
      tableRefGuid: post.tableRefGuid || post.tabRefGuid || post.tabRefGUID || guid,
    });
    this.applyEntitySeo(
      classifiedAdSeoKey(module, adId),
      { canonicalUrl: this.siteUrl(path) },
      route,
    );
  }

  /** Public https://claxified.com URL for an app path ('' -> null). */
  siteUrl(path: string | null | undefined): string | null {
    if (!path) return null;
    return toCanonicalUrl(path.startsWith('/') ? path : `/${path}`);
  }

  /** Sets the canonical of a page without SEO entity; null removes it. */
  setPageCanonical(path: string | null, route?: ActivatedRoute): void {
    if (route && !this.isRouteActive(route)) return;
    this.setCanonical(this.siteUrl(path));
  }

  /**
   * Head of a page that has no content: not indexable and no canonical.
   * (The web server answers 200 for every app URL, so robots is what tells
   * search engines.) Do not use it for failed requests.
   */
  applyNotFound(title: string): void {
    this.pageSub?.unsubscribe();
    this.pageSub = undefined;
    this.title.setTitle(`${title} | Claxified`);
    this.setMetaName('description', this.defaults.description);
    this.setMetaName('robots', ROBOTS_NOINDEX);
    this.setCanonical(null);
  }

  /**
   * Restores the index.html title, description and robots, and sets the
   * canonical of the page at `path` (none unless the path alone defines it).
   */
  private resetToDefaults(path: string): void {
    this.pageSub?.unsubscribe();
    this.pageSub = undefined;
    const d = this.defaults;
    this.title.setTitle(d.title);
    this.setMetaName('description', d.description);
    this.setMetaName('robots', d.robots);
    this.setCanonical(staticPageCanonicalUrl(path));
  }

  // ------------------------------------------------------------- internals

  private applyTags(seo: SeoMetadata | null, fallback: SeoFallback): void {
    const d = this.defaults;
    this.title.setTitle(seo?.title || clean(fallback.title) || d.title);
    this.setMetaName(
      'description',
      seo?.description || clean(fallback.description) || d.description,
    );
    // Only the API decides indexability; without a boolean from it the site
    // default stays (never an assumed per-entity "index").
    this.setMetaName(
      'robots',
      seo && seo.isIndexable !== null
        ? seo.isIndexable
          ? ROBOTS_INDEX
          : ROBOTS_NOINDEX
        : d.robots,
    );
    this.setCanonical(chooseCanonicalUrl(seo?.canonicalUrl, fallback.canonicalUrl));
  }

  /** Validates and normalises an API response for the requested key. */
  private normalize(res: unknown, key: SeoEntityKey): SeoMetadata | null {
    if (!res || typeof res !== 'object') {
      this.debug('Empty or invalid SEO response', { key, res });
      return null;
    }
    const dto = res as Partial<SeoMetadataDto>;
    const sameEntity =
      Number(dto.entityType) === key.entityType &&
      Number(dto.entityId) === key.entityId &&
      (dto.entityModule ?? null) === key.entityModule;
    if (!sameEntity) {
      // Guard against ever showing another entity's metadata.
      this.debug('SEO response does not match the requested entity', {
        key,
        res,
      });
      return null;
    }
    return {
      entityType: key.entityType,
      entityModule: key.entityModule,
      entityId: key.entityId,
      title: clean(dto.seoTitle),
      description: clean(dto.seoDescription),
      canonicalUrl: absoluteUrl(dto.canonicalUrl),
      slug: clean(dto.seoSlug),
      isIndexable:
        typeof dto.isIndexable === 'boolean' ? dto.isIndexable : null,
      lastUpdatedAt: clean(dto.lastSeoUpdatedAt),
    };
  }

  private isValidKey(key: SeoEntityKey): boolean {
    const typeOk = Object.values(SeoEntityType).includes(key.entityType);
    const moduleOk =
      key.entityModule === null ||
      Object.values(SeoEntityModule).includes(key.entityModule);
    return (
      typeOk &&
      moduleOk &&
      Number.isInteger(key.entityId) &&
      key.entityId > 0
    );
  }

  private cacheKey(key: SeoEntityKey): string {
    return `${key.entityType}:${key.entityModule ?? 'null'}:${key.entityId}`;
  }

  private evict(cacheKey: string, value$: Observable<SeoMetadata | null>): void {
    if (this.cache.get(cacheKey)?.value$ === value$) this.cache.delete(cacheKey);
  }

  /** True while `route` is part of the activated route tree. */
  private isRouteActive(route: ActivatedRoute): boolean {
    const stack: ActivatedRoute[] = [this.router.routerState.root];
    while (stack.length) {
      const r = stack.pop()!;
      if (r === route) return true;
      stack.push(...r.children);
    }
    return false;
  }

  /** Sets (or removes, for null) a single <meta name="...">. */
  private setMetaName(name: string, content: string | null): void {
    const selector = `name='${name}'`;
    const tags = this.meta.getTags(selector);
    tags.slice(1).forEach((t) => this.meta.removeTagElement(t));
    if (content === null) {
      if (tags[0]) this.meta.removeTagElement(tags[0]);
      return;
    }
    this.meta.updateTag({ name, content }, selector);
  }

  /** Keeps exactly one <link rel="canonical"> (or none, for null). */
  private setCanonical(href: string | null): void {
    const head = this.document.head;
    const links = Array.from(
      head.querySelectorAll<HTMLLinkElement>('link[rel="canonical"]'),
    );
    links.slice(1).forEach((l) => l.remove());
    let link = links[0] || null;
    if (href === null) {
      link?.remove();
      return;
    }
    if (!link) {
      link = this.document.createElement('link');
      link.setAttribute('rel', 'canonical');
      head.appendChild(link);
    }
    link.setAttribute('href', href);
  }

  private captureDefaults(): HeadDefaults {
    return {
      title: this.title.getTitle().trim(),
      description: this.meta.getTag("name='description'")?.content ?? null,
      robots: this.meta.getTag("name='robots'")?.content ?? null,
    };
  }

  /** Development-only diagnostics; missing records (404) are not logged. */
  private debug(message: string, detail: unknown): void {
    if (isDevMode()) console.warn(`[SeoService] ${message}`, detail);
  }
}

function clean(value: unknown): string | null {
  return typeof value === 'string' && value.trim() ? value.trim() : null;
}

/** The URL string unchanged if it is an absolute http(s) URL, else null. */
function absoluteUrl(value: unknown): string | null {
  const v = clean(value);
  if (!v) return null;
  try {
    const { protocol } = new URL(v);
    return protocol === 'http:' || protocol === 'https:' ? v : null;
  } catch {
    return null;
  }
}
