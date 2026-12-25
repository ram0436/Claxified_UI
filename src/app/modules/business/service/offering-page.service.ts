import { Inject, Injectable } from '@angular/core';
import { DOCUMENT, Location } from '@angular/common';
import { Meta } from '@angular/platform-browser';
import { ActivatedRoute, ParamMap } from '@angular/router';
import {
  Observable,
  catchError,
  forkJoin,
  map,
  of,
  switchMap,
  throwError,
} from 'rxjs';
import { recordIssueFromError } from 'src/app/shared/utils/record-issue.util';
import { BusinessService } from './business.service';
import { BusinessOfferingDto, BusinessViewDto } from '../model/Business';
import {
  OfferingKind,
  buildOfferingPath,
  extractUniqueSlug,
} from '../utils/business-url.util';
import { SeoService } from 'src/app/shared/service/seo.service';
import {
  SeoEntityKey,
  SeoEntityModule,
  businessOfferingSeoKey,
  businessOfferingSeoModule,
} from 'src/app/shared/enum/SeoEntity';

export interface OfferingSeoInfo {
  kind: OfferingKind;
  /** The offering's own primary key (never the parent business id). */
  id: number;
  name: string;
  description?: string | null;
  imageUrl?: string | null;
  /** OfferingType of a generic offering (kind 'offering'); selects its SEO module. */
  offeringType?: number | null;
}

const SITE_NAME = 'Claxified';
const KIND_LABEL: Record<OfferingKind, string> = {
  product: 'Product',
  service: 'Service',
  offering: 'Offering',
};

/**
 * Shared logic for the product / service / offering detail pages:
 * - resolves the owning business (from the SEO URL's business slug, or from the
 *   numeric businessId on legacy /business/{kind}/{id} URLs),
 * - rewrites the address bar to the canonical SEO URL (legacy URLs and stale
 *   name slugs collapse onto one URL, so there are no duplicate pages),
 * - hands the offering's SEO entity key to SeoService (title, description,
 *   robots, canonical come from the SEO API; the values built here are the
 *   fallback when no SEO record exists),
 * - sets the Open Graph tags and restores their defaults when the page is left.
 */
@Injectable({ providedIn: 'root' })
export class OfferingPageService {
  private ogDefaults: Record<string, string | null> | null = null;

  private readonly ogProps = [
    'og:type',
    'og:title',
    'og:description',
    'og:url',
    'og:image',
  ];

  constructor(
    private businessService: BusinessService,
    private location: Location,
    private meta: Meta,
    private seo: SeoService,
    @Inject(DOCUMENT) private document: Document,
  ) {}

  /**
   * The business an offering belongs to, or null if it cannot be resolved.
   * The URL slug is only trusted when it resolves to the offering's own
   * business; otherwise (edited / wrong GUID) the businessId wins.
   */
  /**
   * The BusinessOffering with exactly this id, for an offering detail page
   * opened without router state (refresh, shared link, search engine).
   *
   * GET Business/business-offering has no `id` parameter (Swagger: businessId,
   * subCategoryId, offeringType), so `?id=` is ignored and unrelated rows come
   * back. A row is therefore accepted only when its id equals the URL id;
   * otherwise the business from the URL ({...}-{tabRefGUID}) is loaded and
   * its own offerings are searched (no sub category, then each of its sub
   * categories - the calls the Analytics page makes). null when not found;
   * errors when a failed request leaves that open.
   */
  findOfferingById(id: number, params: ParamMap): Observable<BusinessOfferingDto | null> {
    if (!Number.isInteger(id) || id <= 0) return of(null);
    const exact = (rows: unknown): BusinessOfferingDto | null =>
      ((Array.isArray(rows) ? rows : [rows]) as BusinessOfferingDto[]).find(
        (o) => !!o && Number(o.id) === id,
      ) ?? null;

    let byIdError: unknown = null;
    return this.businessService.getBusinessOfferingById(id).pipe(
      map((res) => exact(res)),
      catchError((error) => {
        byIdError = error;
        return of(null);
      }),
      switchMap((found) => {
        if (found) return of(found);
        // Legacy /business/offering/:id has no business to search.
        if (!params.get('businessSlug')) return this.nullOrError(byIdError);
        return this.findInUrlBusiness(id, params);
      }),
    );
  }

  /** null for "not found"; a failed request is rethrown, as it proves nothing. */
  private nullOrError(error: unknown): Observable<null> {
    return error && recordIssueFromError(error) === 'error'
      ? throwError(() => error)
      : of(null);
  }

  private findInUrlBusiness(id: number, params: ParamMap): Observable<BusinessOfferingDto | null> {
    const businessSlug = params.get('businessSlug');
    let listError: unknown = null;
    return this.businessService.getBusinessBySlug(extractUniqueSlug(businessSlug)).pipe(
      catchError((error) => this.nullOrError(error)),
      switchMap((biz) => {
        const businessId = Number(biz?.id);
        if (!biz || !businessId) return of(null);
        const subCategoryIds = ((biz.businessSubCategoryIds || []) as unknown[])
          .map(Number)
          .filter((n) => n > 0);
        return forkJoin(
          [null, ...subCategoryIds].map((subCategoryId) =>
            this.businessService
              .getBusinessOfferingsByBusinessId(businessId, subCategoryId, null)
              .pipe(
                catchError((error) => {
                  listError = error;
                  return of([] as BusinessOfferingDto[]);
                }),
              ),
          ),
        ).pipe(
          map(
            (lists) =>
              lists
                .flat()
                .find((o) => !!o && Number(o.id) === id && Number(o.businessId) === businessId) ??
              null,
          ),
          switchMap((found) => (found ? of(found) : this.nullOrError(listError))),
        );
      }),
    );
  }

  resolveBusiness(
    params: ParamMap,
    businessId: number,
  ): Observable<BusinessViewDto | null> {
    const businessSlug = params.get('businessSlug');
    const byId$ = this.resolveBusinessById(businessId);
    if (!businessSlug) return byId$;

    return this.businessService
      .getBusinessBySlug(extractUniqueSlug(businessSlug))
      .pipe(
        catchError(() => of(null)),
        switchMap((biz) =>
          biz && (!businessId || Number(biz.id) === Number(businessId))
            ? of(biz)
            : byId$,
        ),
      );
  }

  private resolveBusinessById(
    businessId: number,
  ): Observable<BusinessViewDto | null> {
    if (!businessId) return of(null);
    // The API has no lookup by numeric business id; the directory list maps
    // id -> tabRefGUID (and is cached for the session).
    return this.businessService.resolveBusinessesByIds([businessId]).pipe(
      map((cache) => cache.get(Number(businessId))?.tabRefGUID || null),
      switchMap((guid) =>
        guid ? this.businessService.getBusinessByGuid(guid) : of(null),
      ),
      catchError(() => of(null)),
    );
  }

  /** True when the logged-in user owns the business. */
  isOwner(business: BusinessViewDto | null): boolean {
    const me = Number(localStorage.getItem('id'));
    return !!business && !!me && Number(business.userId) === me;
  }

  /**
   * Canonicalises the URL and applies SEO metadata. Returns the canonical
   * path ('' when the business is unknown).
   *
   * @param route the detail page's route, so a late callback after the user
   *              has navigated away cannot touch the next page's metadata.
   */
  apply(
    info: OfferingSeoInfo,
    business: BusinessViewDto | null,
    route?: ActivatedRoute,
  ): string {
    const path = business
      ? buildOfferingPath(business as any, info.kind, info.id, info.name)
      : '';

    if (path) {
      const current = this.location.path().split(/[?#]/)[0];
      if (current !== path) {
        // Same pattern as the business profile page: swap the address bar
        // without re-running the route, keeping the navigation state.
        this.location.replaceState(path, '', this.document.defaultView?.history.state);
      }
    }

    this.setMetadata(info, business, path, route);
    return path;
  }

  /**
   * SEO key of the individual product / service / offering, or null when it
   * cannot be determined safely.
   *
   * Products and services have their own tables (and ids); a generic
   * BusinessOffering row typed Product/Service would carry an id from the
   * offering table, so it must not be looked up under those modules.
   */
  seoKey(info: OfferingSeoInfo): SeoEntityKey | null {
    let module: SeoEntityModule | null;
    if (info.kind === 'product') module = SeoEntityModule.BusinessProduct;
    else if (info.kind === 'service') module = SeoEntityModule.BusinessService;
    else {
      module = businessOfferingSeoModule(info.offeringType);
      if (
        module === SeoEntityModule.BusinessProduct ||
        module === SeoEntityModule.BusinessService
      ) {
        module = null;
      }
    }
    return module === null ? null : businessOfferingSeoKey(module, Number(info.id));
  }

  private setMetadata(
    info: OfferingSeoInfo,
    business: BusinessViewDto | null,
    path: string,
    route?: ActivatedRoute,
  ): void {
    this.captureOgDefaults();

    const name = (info.name || KIND_LABEL[info.kind]).trim();
    const city = business?.businessAddressDto?.city?.trim() || '';
    const area = business?.businessAddressDto?.area?.trim() || '';
    const place = [area, city].filter(Boolean).join(', ');
    const bizName = business?.businessName?.trim() || '';

    const titleParts = [name, bizName, place].filter(Boolean).join(' - ');
    const pageTitle = `${titleParts} | ${SITE_NAME}`;

    const summary = this.plainText(info.description);
    const fallback = [
      `${name}${bizName ? ` by ${bizName}` : ''}${place ? ` in ${place}` : ''}.`,
      `View ${KIND_LABEL[info.kind].toLowerCase()} details, pricing and contact options on ${SITE_NAME}.`,
    ].join(' ');
    const description = this.truncate(summary || fallback, 160);

    const url = this.seo.siteUrl(path);

    // Title, description, robots, canonical: SEO API first, these as fallback.
    this.seo.applyEntitySeo(
      this.seoKey(info),
      { title: pageTitle, description, canonicalUrl: url },
      route,
    );

    this.meta.updateTag({ property: 'og:type', content: info.kind === 'product' ? 'product' : 'website' });
    this.meta.updateTag({ property: 'og:title', content: pageTitle });
    this.meta.updateTag({ property: 'og:description', content: description });
    if (url) {
      this.meta.updateTag({ property: 'og:url', content: url });
    }
    if (info.imageUrl) {
      this.meta.updateTag({ property: 'og:image', content: info.imageUrl });
    }
  }

  /**
   * Restores the Open Graph tags from index.html. (Title, description,
   * robots and canonical are reset by SeoService on navigation.)
   */
  reset(): void {
    if (!this.ogDefaults) return;
    const og = this.ogDefaults;
    this.ogProps.forEach((p) => {
      const v = og[p];
      if (v === null) this.meta.removeTag(`property='${p}'`);
      else this.meta.updateTag({ property: p, content: v });
    });
    this.ogDefaults = null;
  }

  private captureOgDefaults(): void {
    if (this.ogDefaults) return;
    const og: Record<string, string | null> = {};
    this.ogProps.forEach(
      (p) => (og[p] = this.meta.getTag(`property='${p}'`)?.content ?? null),
    );
    this.ogDefaults = og;
  }

  private plainText(html: string | null | undefined): string {
    if (!html) return '';
    // DOMParser documents are inert: no scripts run and no resources load.
    const doc = new DOMParser().parseFromString(html, 'text/html');
    return (doc.body.textContent || '').replace(/\s+/g, ' ').trim();
  }

  private truncate(text: string, max: number): string {
    if (text.length <= max) return text;
    const cut = text.slice(0, max - 1);
    const space = cut.lastIndexOf(' ');
    return `${space > max * 0.6 ? cut.slice(0, space) : cut}…`;
  }
}
