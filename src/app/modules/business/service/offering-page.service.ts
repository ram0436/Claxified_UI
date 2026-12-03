import { Inject, Injectable } from '@angular/core';
import { DOCUMENT, Location } from '@angular/common';
import { Meta, Title } from '@angular/platform-browser';
import { ParamMap } from '@angular/router';
import { Observable, catchError, map, of, switchMap } from 'rxjs';
import { BusinessService } from './business.service';
import { BusinessViewDto } from '../model/Business';
import {
  OfferingKind,
  buildOfferingPath,
  extractUniqueSlug,
} from '../utils/business-url.util';

export interface OfferingSeoInfo {
  kind: OfferingKind;
  id: number;
  name: string;
  description?: string | null;
  imageUrl?: string | null;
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
 * - sets the page title, description, canonical link and Open Graph tags, and
 *   restores the site defaults when the page is left.
 */
@Injectable({ providedIn: 'root' })
export class OfferingPageService {
  private defaults: {
    title: string;
    description: string | null;
    canonical: string | null;
    og: Record<string, string | null>;
  } | null = null;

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
    private title: Title,
    private meta: Meta,
    @Inject(DOCUMENT) private document: Document,
  ) {}

  /**
   * The business an offering belongs to, or null if it cannot be resolved.
   * The URL slug is only trusted when it resolves to the offering's own
   * business; otherwise (edited / wrong GUID) the businessId wins.
   */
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
   */
  apply(info: OfferingSeoInfo, business: BusinessViewDto | null): string {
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

    this.setMetadata(info, business, path);
    return path;
  }

  private setMetadata(
    info: OfferingSeoInfo,
    business: BusinessViewDto | null,
    path: string,
  ): void {
    this.captureDefaults();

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

    const origin = this.document.location.origin;
    const url = path ? `${origin}${path}` : '';

    this.title.setTitle(pageTitle);
    this.meta.updateTag({ name: 'description', content: description });
    this.meta.updateTag({ property: 'og:type', content: info.kind === 'product' ? 'product' : 'website' });
    this.meta.updateTag({ property: 'og:title', content: pageTitle });
    this.meta.updateTag({ property: 'og:description', content: description });
    if (url) {
      this.meta.updateTag({ property: 'og:url', content: url });
      this.setCanonical(url);
    }
    if (info.imageUrl) {
      this.meta.updateTag({ property: 'og:image', content: info.imageUrl });
    }
  }

  /** Restores the site-wide title / meta / canonical from index.html. */
  reset(): void {
    if (!this.defaults) return;
    const d = this.defaults;
    this.title.setTitle(d.title);
    if (d.description === null) this.meta.removeTag("name='description'");
    else this.meta.updateTag({ name: 'description', content: d.description });
    this.ogProps.forEach((p) => {
      const v = d.og[p];
      if (v === null) this.meta.removeTag(`property='${p}'`);
      else this.meta.updateTag({ property: p, content: v });
    });
    if (d.canonical) this.setCanonical(d.canonical);
    this.defaults = null;
  }

  private captureDefaults(): void {
    if (this.defaults) return;
    const og: Record<string, string | null> = {};
    this.ogProps.forEach(
      (p) => (og[p] = this.meta.getTag(`property='${p}'`)?.content ?? null),
    );
    this.defaults = {
      title: this.title.getTitle(),
      description: this.meta.getTag("name='description'")?.content ?? null,
      canonical:
        this.document.head
          .querySelector<HTMLLinkElement>('link[rel="canonical"]')
          ?.getAttribute('href') ?? null,
      og,
    };
  }

  private setCanonical(href: string): void {
    let link = this.document.head.querySelector<HTMLLinkElement>(
      'link[rel="canonical"]',
    );
    if (!link) {
      link = this.document.createElement('link');
      link.setAttribute('rel', 'canonical');
      this.document.head.appendChild(link);
    }
    link.setAttribute('href', href);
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
