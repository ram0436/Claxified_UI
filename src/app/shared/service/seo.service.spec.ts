import { TestBed } from '@angular/core/testing';
import {
  HttpClientTestingModule,
  HttpTestingController,
  TestRequest,
} from '@angular/common/http/testing';
import { DOCUMENT } from '@angular/common';
import { ActivatedRoute, ResolveEnd, Router } from '@angular/router';
import { Subject } from 'rxjs';
import { environment } from 'src/environments/environment';
import { SeoService } from './seo.service';
import { SeoMetadata } from '../model/SeoMetadata';
import {
  SeoEntityModule,
  SeoEntityType,
  businessOfferingSeoModule,
  businessSeoKey,
  classifiedAdSeoKey,
  eventSeoKey,
  newsSeoKey,
  publicNoticeSeoKey,
} from '../enum/SeoEntity';

const ENDPOINT = `${environment.baseUrl}Seo/GetByEntity`;
const SITE = 'https://claxified.com';
const DEFAULT_TITLE = 'Claxified - Default';

/** Minimal Router double: the service only reads events and routerState.root. */
class RouterStub {
  events = new Subject<unknown>();
  activeRoute = {} as ActivatedRoute;
  routerState = { root: { children: [] as ActivatedRoute[] } as unknown as ActivatedRoute };
  activate(route: ActivatedRoute): void {
    (this.routerState.root as any).children = [route];
    (route as any).children = (route as any).children || [];
  }
  navigate(url: string): void {
    this.events.next(new ResolveEnd(1, url, url, {} as any));
  }
}

function dto(over: Record<string, unknown> = {}) {
  return {
    entityType: 1,
    entityModule: 1,
    entityId: 893,
    seoTitle: 'iPhone in Mysore - ₹87,000',
    seoDescription: 'iPhone in Mysore - ₹87,000',
    canonicalUrl:
      'https://claxified.com/classified-ads/Gadgets/mysore/iphone-in-mysore-87000-fc46eefc-8cd4-41ff-8b53-5415d7977acc',
    seoSlug: 'iphone-in-mysore-87000',
    isIndexable: true,
    lastSeoUpdatedAt: '2026-12-06T16:00:50.3957777',
    ...over,
  };
}

describe('SeoService', () => {
  let service: SeoService;
  let http: HttpTestingController;
  let router: RouterStub;
  let doc: Document;
  let route: ActivatedRoute;

  const head = () => ({
    title: doc.title,
    description: doc.head.querySelector('meta[name="description"]')?.getAttribute('content') ?? null,
    robots: doc.head.querySelector('meta[name="robots"]')?.getAttribute('content') ?? null,
    canonicals: Array.from(doc.head.querySelectorAll('link[rel="canonical"]')).map((l) =>
      l.getAttribute('href'),
    ),
    robotsCount: doc.head.querySelectorAll('meta[name="robots"]').length,
    descriptionCount: doc.head.querySelectorAll('meta[name="description"]').length,
  });

  const expectSeo = (query: string): TestRequest =>
    http.expectOne((r) => r.url === ENDPOINT && r.params.toString() === query);

  const notFound = (req: TestRequest) =>
    req.flush({ message: 'SEO  not found.' }, { status: 404, statusText: 'Not Found' });

  beforeEach(() => {
    doc = document;
    // index.html defaults
    doc.head
      .querySelectorAll('meta[name="description"],meta[name="robots"],link[rel="canonical"]')
      .forEach((e) => e.remove());
    doc.title = DEFAULT_TITLE;
    const robots = doc.createElement('meta');
    robots.setAttribute('name', 'robots');
    robots.setAttribute('content', 'index, follow');
    doc.head.appendChild(robots);
    const canonical = doc.createElement('link');
    canonical.setAttribute('rel', 'canonical');
    canonical.setAttribute('href', 'https://www.claxified.com/');
    doc.head.appendChild(canonical);

    router = new RouterStub();
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [{ provide: Router, useValue: router }],
    });
    service = TestBed.inject(SeoService);
    http = TestBed.inject(HttpTestingController);
    route = {} as ActivatedRoute;
    router.activate(route);
    router.navigate('/classified-ads/gadgets/mysore/iphone-abc');
  });

  afterEach(() => http.verify());

  // ------------------------------------------------------------ fetching

  describe('getSeoMetadata', () => {
    it('sends the full (type, module, id) key and normalises the response', () => {
      let result: SeoMetadata | null | undefined;
      service
        .getSeoMetadata(SeoEntityType.ClassifiedAd, SeoEntityModule.Gadgets, 893)
        .subscribe((r) => (result = r));
      expectSeo('entityType=1&entityId=893&entityModule=1').flush(dto());
      expect(result).toEqual({
        entityType: 1,
        entityModule: 1,
        entityId: 893,
        title: 'iPhone in Mysore - ₹87,000',
        description: 'iPhone in Mysore - ₹87,000',
        canonicalUrl: dto().canonicalUrl as string,
        slug: 'iphone-in-mysore-87000',
        isIndexable: true,
        lastUpdatedAt: '2026-12-06T16:00:50.3957777',
      });
    });

    it('omits entityModule (null) for Event, News, Business profile and Public Notice', () => {
      for (const key of [eventSeoKey(28), newsSeoKey(150), businessSeoKey(190), publicNoticeSeoKey(1)]) {
        service.getSeoMetadata(key.entityType, key.entityModule, key.entityId).subscribe();
        const req = expectSeo(`entityType=${key.entityType}&entityId=${key.entityId}`);
        expect(req.request.params.has('entityModule')).toBeFalse();
        notFound(req);
      }
    });

    it('returns null for a missing record (404) without logging, and caches it', () => {
      const warn = spyOn(console, 'warn');
      let result: SeoMetadata | null | undefined;
      service.getSeoMetadata(1, 2, 893).subscribe((r) => (result = r));
      notFound(expectSeo('entityType=1&entityId=893&entityModule=2'));
      expect(result).toBeNull();
      expect(warn).not.toHaveBeenCalled();

      service.getSeoMetadata(1, 2, 893).subscribe((r) => (result = r));
      http.expectNone(ENDPOINT); // served from cache
      expect(result).toBeNull();
    });

    it('returns null on server / network errors and does not cache them', () => {
      spyOn(console, 'warn');
      let result: SeoMetadata | null | undefined;
      service.getSeoMetadata(3, null, 28).subscribe((r) => (result = r));
      expectSeo('entityType=3&entityId=28').flush('boom', { status: 500, statusText: 'Server Error' });
      expect(result).toBeNull();

      service.getSeoMetadata(3, null, 28).subscribe((r) => (result = r));
      expectSeo('entityType=3&entityId=28').error(new ProgressEvent('error'));
      expect(result).toBeNull();

      service.getSeoMetadata(3, null, 28).subscribe();
      expectSeo('entityType=3&entityId=28').flush(dto({ entityType: 3, entityModule: null, entityId: 28 }));
    });

    it('shares one request between concurrent callers of the same key', () => {
      const results: (SeoMetadata | null)[] = [];
      service.getSeoMetadata(1, 1, 893).subscribe((r) => results.push(r));
      service.getSeoMetadata(1, 1, 893).subscribe((r) => results.push(r));
      expectSeo('entityType=1&entityId=893&entityModule=1').flush(dto());
      expect(results.length).toBe(2);
      expect(results[0]).toEqual(results[1]);
    });

    it('keeps entities with the same id in different modules apart', () => {
      let gadget: SeoMetadata | null | undefined;
      let book: SeoMetadata | null | undefined;
      service.getSeoMetadata(1, SeoEntityModule.Gadgets, 50).subscribe((r) => (gadget = r));
      service.getSeoMetadata(1, SeoEntityModule.Books, 50).subscribe((r) => (book = r));
      notFound(expectSeo('entityType=1&entityId=50&entityModule=1'));
      expectSeo('entityType=1&entityId=50&entityModule=7').flush(
        dto({ entityModule: 7, entityId: 50, seoTitle: 'Selling old books' }),
      );
      expect(gadget).toBeNull();
      expect(book?.title).toBe('Selling old books');
    });

    it('rejects a response for a different entity than requested', () => {
      spyOn(console, 'warn');
      let result: SeoMetadata | null | undefined;
      service.getSeoMetadata(1, 7, 50).subscribe((r) => (result = r));
      expectSeo('entityType=1&entityId=50&entityModule=7').flush(dto({ entityModule: 1, entityId: 50 }));
      expect(result).toBeNull();
    });

    it('treats empty / non-object bodies as no record', () => {
      spyOn(console, 'warn');
      let result: SeoMetadata | null | undefined = undefined;
      service.getSeoMetadata(1, 1, 1).subscribe((r) => (result = r));
      expectSeo('entityType=1&entityId=1&entityModule=1').flush(null);
      expect(result).toBeNull();
    });

    it('normalises incomplete fields to null (blank strings, bad canonical, missing isIndexable)', () => {
      let result: SeoMetadata | null | undefined;
      service.getSeoMetadata(2, null, 191).subscribe((r) => (result = r));
      expectSeo('entityType=2&entityId=191').flush(
        dto({ entityType: 2, entityModule: null, entityId: 191, seoDescription: '  ', canonicalUrl: 'not a url', isIndexable: undefined }),
      );
      expect(result?.description).toBeNull();
      expect(result?.canonicalUrl).toBeNull();
      expect(result?.isIndexable).toBeNull();
    });

    it('skips the request for invalid keys', () => {
      spyOn(console, 'warn');
      const results: unknown[] = [];
      service.getSeoMetadata(1, 1, 0).subscribe((r) => results.push(r));
      service.getSeoMetadata(1, 1, NaN).subscribe((r) => results.push(r));
      service.getSeoMetadata(9 as SeoEntityType, null, 1).subscribe((r) => results.push(r));
      service.getSeoMetadata(1, 99 as SeoEntityModule, 1).subscribe((r) => results.push(r));
      http.expectNone(ENDPOINT);
      expect(results).toEqual([null, null, null, null]);
    });
  });

  // ------------------------------------------------------------ applying

  describe('applyEntitySeo', () => {
    it('writes title, description, robots (index) and a single canonical from the record', () => {
      service.applyEntitySeo(classifiedAdSeoKey(SeoEntityModule.Gadgets, 893), {}, route);
      expectSeo('entityType=1&entityId=893&entityModule=1').flush(dto());
      const h = head();
      expect(h.title).toBe('iPhone in Mysore - ₹87,000');
      expect(h.description).toBe('iPhone in Mysore - ₹87,000');
      expect(h.robots).toBe('index, follow');
      expect(h.canonicals).toEqual([dto().canonicalUrl as string]);
      expect(h.robotsCount).toBe(1);
      expect(h.descriptionCount).toBe(1);
    });

    it('writes noindex, nofollow when the record is not indexable', () => {
      service.applyEntitySeo(eventSeoKey(28), {}, route);
      expectSeo('entityType=3&entityId=28').flush(
        dto({ entityType: 3, entityModule: null, entityId: 28, isIndexable: false }),
      );
      expect(head().robots).toBe('noindex, nofollow');
    });

    it('missing record: page fallback, site robots default, never the homepage canonical', () => {
      service.applyEntitySeo(
        newsSeoKey(150),
        { title: 'Fallback title', description: 'Fallback description', canonicalUrl: '/news/article/x' },
        route,
      );
      notFound(expectSeo('entityType=4&entityId=150'));
      const h = head();
      expect(h.title).toBe('Fallback title');
      expect(h.description).toBe('Fallback description');
      expect(h.robots).toBe('index, follow'); // index.html default, not an assumed per-entity value
      expect(h.canonicals).toEqual([`${SITE}/news/article/x`]);
    });

    it('missing record without fallback: site title, no canonical at all', () => {
      service.applyEntitySeo(classifiedAdSeoKey(SeoEntityModule.Books, 50), {}, route);
      notFound(expectSeo('entityType=1&entityId=50&entityModule=7'));
      expect(head().title).toBe(DEFAULT_TITLE);
      expect(head().canonicals).toEqual([]);
    });

    it('fills blank record fields from the fallback', () => {
      service.applyEntitySeo(businessSeoKey(191), { description: 'Page description' }, route);
      expectSeo('entityType=2&entityId=191').flush(
        dto({ entityType: 2, entityModule: null, entityId: 191, seoTitle: 'Test123', seoDescription: '' }),
      );
      expect(head().title).toBe('Test123');
      expect(head().description).toBe('Page description');
    });

    it('removes the site canonical while the record is loading', () => {
      service.applyEntitySeo(eventSeoKey(28), {}, route);
      expect(head().canonicals).toEqual([]);
      notFound(expectSeo('entityType=3&entityId=28'));
    });

    it('collapses duplicate canonical / robots tags into one', () => {
      for (let i = 0; i < 2; i++) {
        const l = doc.createElement('link');
        l.setAttribute('rel', 'canonical');
        l.setAttribute('href', 'https://example.com/dup');
        doc.head.appendChild(l);
        const m = doc.createElement('meta');
        m.setAttribute('name', 'robots');
        m.setAttribute('content', 'noindex');
        doc.head.appendChild(m);
      }
      service.applyEntitySeo(classifiedAdSeoKey(1, 893), {}, route);
      expectSeo('entityType=1&entityId=893&entityModule=1').flush(dto());
      expect(head().canonicals.length).toBe(1);
      expect(head().robotsCount).toBe(1);
      expect(head().robots).toBe('index, follow');
    });

    it('ignores calls from a page that is no longer active', () => {
      const oldRoute = {} as ActivatedRoute;
      service.applyEntitySeo(eventSeoKey(28), {}, oldRoute);
      http.expectNone(ENDPOINT);
      expect(head().title).toBe(DEFAULT_TITLE);
      expect(head().canonicals).toEqual([]);
    });

    it('applies only the fallback when the page has no SEO entity key', () => {
      service.applyEntitySeo(null, { title: 'Offering page' }, route);
      http.expectNone(ENDPOINT);
      expect(head().title).toBe('Offering page');
    });
  });

  // ------------------------------------------------------------ navigation

  describe('navigation', () => {
    it('restores site defaults and cancels the pending request when the page changes', () => {
      service.applyEntitySeo(classifiedAdSeoKey(1, 893), {}, route);
      expectSeo('entityType=1&entityId=893&entityModule=1').flush(dto());

      service.applyEntitySeo(classifiedAdSeoKey(1, 914), {}, route);
      const pending = expectSeo('entityType=1&entityId=914&entityModule=1');

      router.navigate('/business');
      expect(pending.cancelled).toBeTrue();
      const h = head();
      expect(h.title).toBe(DEFAULT_TITLE);
      expect(h.description).toBeNull();
      expect(h.robots).toBe('index, follow');
      expect(h.canonicals).toEqual([`${SITE}/business`]);
    });

    it('a cancelled request is re-sent on the next visit (no empty cache entry)', () => {
      service.applyEntitySeo(eventSeoKey(28), {}, route);
      expectSeo('entityType=3&entityId=28');
      router.navigate('/events');
      router.navigate('/events/event/x');
      service.applyEntitySeo(eventSeoKey(28), {}, route);
      expectSeo('entityType=3&entityId=28').flush(dto({ entityType: 3, entityModule: null, entityId: 28 }));
      expect(head().title).toBe('iPhone in Mysore - ₹87,000');
    });

    it('detail A -> detail B never shows A metadata on B', () => {
      service.applyEntitySeo(classifiedAdSeoKey(1, 893), {}, route);
      expectSeo('entityType=1&entityId=893&entityModule=1').flush(dto());
      router.navigate('/classified-ads/books/varanasi/selling-old-books-4744fe1d');
      expect(head().title).toBe(DEFAULT_TITLE);
      service.applyEntitySeo(classifiedAdSeoKey(SeoEntityModule.Books, 50), {}, route);
      notFound(expectSeo('entityType=1&entityId=50&entityModule=7'));
      expect(head().title).toBe(DEFAULT_TITLE);
      expect(head().canonicals).toEqual([]);
    });

    it('query-string-only navigation keeps the current page metadata', () => {
      service.applyEntitySeo(classifiedAdSeoKey(1, 893), {}, route);
      expectSeo('entityType=1&entityId=893&entityModule=1').flush(dto());
      router.navigate('/classified-ads/gadgets/mysore/iphone-abc?tab=2');
      expect(head().title).toBe('iPhone in Mysore - ₹87,000');
    });
  });

  // ------------------------------------------------------------ canonical

  describe('canonical', () => {
    it('listing pages declare themselves, without query parameters', () => {
      for (const path of ['/news', '/events', '/classified-ads', '/business']) {
        router.navigate(`${path}?sub=3&utm_source=x#top`);
        expect(head().canonicals).toEqual([SITE + path]);
      }
      router.navigate('/');
      expect(head().canonicals).toEqual([`${SITE}/`]);
    });

    it('has none on pages the path does not define (detail, private, unknown)', () => {
      for (const path of ['/news/article/x', '/my-claxified/dashboard', '/no-such-page']) {
        router.navigate(path);
        expect(head().canonicals).toEqual([]);
      }
    });

    it('replaces a record canonical that opens another page, keeping the other fields', () => {
      service.applyEntitySeo(eventSeoKey(28), { canonicalUrl: '/events/event/founder-pitches' }, route);
      expectSeo('entityType=3&entityId=28').flush(
        dto({ entityType: 3, entityModule: null, entityId: 28, seoTitle: 'Founder Pitches',
          canonicalUrl: `${SITE}/events/founder-pitches`, isIndexable: false }),
      );
      const h = head();
      expect(h.canonicals).toEqual([`${SITE}/events/event/founder-pitches`]);
      expect(h.title).toBe('Founder Pitches');
      expect(h.robots).toBe('noindex, nofollow');
    });

    it('setPageCanonical sets, clears, and ignores pages that are no longer active', () => {
      service.setPageCanonical('/business/bangalore/whitefield?q=x', route);
      expect(head().canonicals).toEqual([`${SITE}/business/bangalore/whitefield`]);
      service.setPageCanonical('/business/mysore', {} as ActivatedRoute);
      expect(head().canonicals).toEqual([`${SITE}/business/bangalore/whitefield`]);
      service.setPageCanonical(null, route);
      expect(head().canonicals).toEqual([]);
    });

    it('applyNotFound: noindex, no canonical, cancels pending SEO; undone by the next page', () => {
      service.applyEntitySeo(eventSeoKey(28), { canonicalUrl: '/events/event/x' }, route);
      const pending = expectSeo('entityType=3&entityId=28');
      service.applyNotFound('Event not found');
      expect(pending.cancelled).toBeTrue();
      expect(head().title).toBe('Event not found | Claxified');
      expect(head().robots).toBe('noindex, nofollow');
      expect(head().canonicals).toEqual([]);

      router.navigate('/events');
      expect(head().title).toBe(DEFAULT_TITLE);
      expect(head().robots).toBe('index, follow');
      expect(head().canonicals).toEqual([`${SITE}/events`]);
    });
  });

  // ------------------------------------------------------------ classified helper

  it('applyClassifiedAdSeo uses the ad primary key + module, and its SEO route as fallback canonical', () => {
    service.applyClassifiedAdSeo(
      SeoEntityModule.Books,
      { id: 50 as any, title: 'Selling old books', city: 'Varanasi', categoryId: 7 },
      route,
      '4744fe1d-0671-4cf8-bae8-e1102666af8f',
    );
    notFound(expectSeo('entityType=1&entityId=50&entityModule=7'));
    expect(head().canonicals).toEqual([
      `${SITE}/classified-ads/books/varanasi/selling-old-books-4744fe1d-0671-4cf8-bae8-e1102666af8f`,
    ]);
  });
});

describe('SeoEntity mapping', () => {
  it('maps OfferingType 1-11 to SEO modules 12-22', () => {
    expect(businessOfferingSeoModule(1)).toBe(SeoEntityModule.BusinessProduct);
    expect(businessOfferingSeoModule(2)).toBe(SeoEntityModule.BusinessService);
    expect(businessOfferingSeoModule(3)).toBe(SeoEntityModule.BusinessCourse);
    expect(businessOfferingSeoModule(11)).toBe(SeoEntityModule.BusinessMembershipPlan);
    expect(businessOfferingSeoModule(0)).toBeNull();
    expect(businessOfferingSeoModule(12)).toBeNull();
    expect(businessOfferingSeoModule(undefined)).toBeNull();
  });

  it('pairs each entity with its type and nullable module', () => {
    expect(classifiedAdSeoKey(SeoEntityModule.Jobs, 1345)).toEqual({ entityType: 1, entityModule: 4, entityId: 1345 });
    expect(businessSeoKey(190)).toEqual({ entityType: 2, entityModule: null, entityId: 190 });
    expect(eventSeoKey(28)).toEqual({ entityType: 3, entityModule: null, entityId: 28 });
    expect(newsSeoKey(150)).toEqual({ entityType: 4, entityModule: null, entityId: 150 });
    expect(publicNoticeSeoKey(1)).toEqual({ entityType: 5, entityModule: null, entityId: 1 });
  });
});
