import { TestBed } from '@angular/core/testing';
import { Location } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { OfferingPageService } from './offering-page.service';
import { BusinessService } from './business.service';
import { SeoService } from 'src/app/shared/service/seo.service';
import { OfferingType } from '../enum/business-offering.enum';

describe('OfferingPageService SEO', () => {
  let service: OfferingPageService;
  let seo: jasmine.SpyObj<SeoService>;

  beforeEach(() => {
    seo = jasmine.createSpyObj<SeoService>('SeoService', ['applyEntitySeo', 'siteUrl']);
    seo.siteUrl.and.callFake((p) => (p ? `https://claxified.test${p}` : null));
    TestBed.configureTestingModule({
      providers: [
        { provide: SeoService, useValue: seo },
        { provide: BusinessService, useValue: {} },
        {
          provide: Location,
          useValue: { path: () => '', replaceState: jasmine.createSpy('replaceState') },
        },
      ],
    });
    service = TestBed.inject(OfferingPageService);
  });

  afterEach(() => service.reset());

  it('product page -> (Business, BusinessProduct, product id)', () => {
    expect(service.seoKey({ kind: 'product', id: 303, name: 'Pulsar Bike' })).toEqual({
      entityType: 2,
      entityModule: 12,
      entityId: 303,
    });
  });

  it('service page -> (Business, BusinessService, service id)', () => {
    expect(service.seoKey({ kind: 'service', id: 198, name: 'Car cleaning' })).toEqual({
      entityType: 2,
      entityModule: 13,
      entityId: 198,
    });
  });

  it('generic offering -> module from its OfferingType', () => {
    expect(
      service.seoKey({ kind: 'offering', id: 7, name: 'Yoga', offeringType: OfferingType.Course }),
    ).toEqual({ entityType: 2, entityModule: 14, entityId: 7 });
    expect(
      service.seoKey({ kind: 'offering', id: 8, name: 'Gold', offeringType: OfferingType.MembershipPlan }),
    ).toEqual({ entityType: 2, entityModule: 22, entityId: 8 });
  });

  it('generic offering typed Product/Service or unknown -> no key (ids are from another table)', () => {
    expect(service.seoKey({ kind: 'offering', id: 19, name: 'x', offeringType: OfferingType.Product })).toBeNull();
    expect(service.seoKey({ kind: 'offering', id: 19, name: 'x', offeringType: OfferingType.Service })).toBeNull();
    expect(service.seoKey({ kind: 'offering', id: 19, name: 'x', offeringType: null })).toBeNull();
  });

  it('apply() uses the offering id (not the parent business id) and passes page fallbacks', () => {
    const route = {} as ActivatedRoute;
    service.apply(
      { kind: 'product', id: 303, name: 'Pulsar Bike', description: 'Pulsar Bike' },
      {
        id: 191,
        tabRefGUID: 'f10eb30b-1584-4249-a26e-3964d13cda7e',
        businessName: 'test123',
        businessAddressDto: { city: 'Bangalore', area: 'Whitefield' },
      } as any,
      route,
    );
    expect(seo.applyEntitySeo).toHaveBeenCalledTimes(1);
    const [key, fallback, passedRoute] = seo.applyEntitySeo.calls.mostRecent().args;
    expect(key).toEqual({ entityType: 2, entityModule: 12, entityId: 303 });
    expect(fallback?.title).toBe('Pulsar Bike - test123 - Whitefield, Bangalore | Claxified');
    expect(fallback?.canonicalUrl).toContain('/product/');
    expect(fallback?.canonicalUrl).toMatch(/\/303$/);
    expect(passedRoute).toBe(route);
  });
});
