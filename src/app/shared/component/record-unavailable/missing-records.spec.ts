import { Type } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpClientTestingModule, HttpTestingController, TestRequest } from '@angular/common/http/testing';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { ActivatedRoute, convertToParamMap } from '@angular/router';
import { RouterTestingModule } from '@angular/router/testing';
import { of } from 'rxjs';

import { BookModule } from 'src/app/modules/book/book.module';
import { PostDetailsComponent as BookDetail } from 'src/app/modules/book/component/post-details/post-details.component';
import { CommercialServiceModule } from 'src/app/modules/commercial-service/commercial-service.module';
import { PostDetailsComponent as CommercialDetail } from 'src/app/modules/commercial-service/component/post-details/post-details.component';
import { ElectronicApplianceModule } from 'src/app/modules/electronic-appliance/electronic-appliance.module';
import { PostDetailsComponent as ElectronicDetail } from 'src/app/modules/electronic-appliance/component/post-details/post-details.component';
import { FashionModule } from 'src/app/modules/fashion/fashion.module';
import { PostDetailsComponent as FashionDetail } from 'src/app/modules/fashion/component/post-details/post-details.component';
import { FurnitureModule } from 'src/app/modules/furniture/furniture.module';
import { PostDetailsComponent as FurnitureDetail } from 'src/app/modules/furniture/component/post-details/post-details.component';
import { GadgetModule } from 'src/app/modules/gadget/gadget.module';
import { PostDetailComponent as GadgetDetail } from 'src/app/modules/gadget/component/post-detail/post-detail.component';
import { JobModule } from 'src/app/modules/job/job.module';
import { PostDetailsComponent as JobDetail } from 'src/app/modules/job/component/post-details/post-details.component';
import { PetModule } from 'src/app/modules/pet/pet.module';
import { PostDetailsComponent as PetDetail } from 'src/app/modules/pet/component/post-details/post-details.component';
import { PropertyModule } from 'src/app/modules/property/property.module';
import { PostDetailsComponent as PropertyDetail } from 'src/app/modules/property/component/post-details/post-details.component';
import { SportModule } from 'src/app/modules/sport/sport.module';
import { PostDetailsComponent as SportDetail } from 'src/app/modules/sport/component/post-details/post-details.component';
import { VehicleModule } from 'src/app/modules/vehicle/vehicle.module';
import { PostDetailComponent as VehicleDetail } from 'src/app/modules/vehicle/component/post-detail/post-detail.component';
import { BusinessModule } from 'src/app/modules/business/business.module';
import { BusinessProductDetailComponent } from 'src/app/modules/business/components/business-product-detail/business-product-detail.component';
import { BusinessServiceDetailComponent } from 'src/app/modules/business/components/business-service-detail/business-service-detail.component';
import { BusinessProfileComponent } from 'src/app/modules/business/components/business-profile/business-profile.component';

const GUID = '00000000-0000-4000-8000-000000000000';

interface Page {
  name: string;
  module: Type<unknown>;
  component: Type<unknown>;
  /** The detail request. */
  url: RegExp;
  params: Record<string, string>;
  record: string;
  list: string;
}

const ad = (name: string, module: Type<unknown>, component: Type<unknown>): Page => ({
  name, module, component,
  url: /ByGuid|ByTabRefGuid/,
  params: { id: GUID },
  record: 'Ad',
  list: `/classified-ads/${name}/view-posts`,
});
const AD_PAGES = [
  ad('books', BookModule, BookDetail),
  ad('commercial-services', CommercialServiceModule, CommercialDetail),
  ad('electronics', ElectronicApplianceModule, ElectronicDetail),
  ad('fashion', FashionModule, FashionDetail),
  ad('furniture', FurnitureModule, FurnitureDetail),
  ad('gadgets', GadgetModule, GadgetDetail),
  ad('jobs', JobModule, JobDetail),
  ad('pets', PetModule, PetDetail),
  ad('properties', PropertyModule, PropertyDetail),
  ad('sports', SportModule, SportDetail),
  ad('vehicles', VehicleModule, VehicleDetail),
];
const BUSINESS_PAGES: Page[] = [
  { name: 'product', module: BusinessModule, component: BusinessProductDetailComponent, url: /Business\/product\/9$/, params: { productId: '9' }, record: 'Product', list: '/business' },
  { name: 'service', module: BusinessModule, component: BusinessServiceDetailComponent, url: /Business\/services\/9$/, params: { serviceId: '9' }, record: 'Service', list: '/business' },
  { name: 'business', module: BusinessModule, component: BusinessProfileComponent, url: new RegExp(`Business/${GUID}$`), params: { businessSlug: `x-${GUID}` }, record: 'Business', list: '/business' },
];

describe('Detail pages without a record', () => {
  let http: HttpTestingController;

  function open(page: Page, data: Record<string, unknown> = {}, params = page.params): ComponentFixture<any> {
    const paramMap = convertToParamMap(params);
    TestBed.configureTestingModule({
      // The testing backend comes last, so it replaces HttpClientModule.
      imports: [page.module, RouterTestingModule, NoopAnimationsModule, HttpClientTestingModule],
      providers: [
        { provide: ActivatedRoute, useValue: { paramMap: of(paramMap), queryParams: of({}), queryParamMap: of(convertToParamMap({})), snapshot: { paramMap, data }, children: [] } },
      ],
    });
    http = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent<any>(page.component);
    fixture.detectChanges();
    return fixture;
  }

  const request = (page: Page): TestRequest => http.match((r) => page.url.test(r.urlWithParams))[0];

  function state(fixture: ComponentFixture<any>) {
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;
    return {
      heading: el.querySelector('app-record-unavailable h1')?.textContent?.trim() ?? null,
      loading: !!el.querySelector('mat-spinner, .pd-loading, .page-loading'),
      links: Array.from(el.querySelectorAll('app-record-unavailable a')).map((a) => a.getAttribute('href')),
      retry: !!el.querySelector('app-record-unavailable button'),
      robots: document.head.querySelector('meta[name="robots"]')?.getAttribute('content') ?? null,
    };
  }

  beforeEach(() => document.head.querySelectorAll('meta[name="robots"]').forEach((e) => e.remove()));
  afterEach(() => document.head.querySelectorAll('meta[name="robots"]').forEach((e) => e.remove()));

  for (const page of [...AD_PAGES, ...BUSINESS_PAGES]) {
    describe(page.name, () => {
      const expectMissing = (fixture: ComponentFixture<any>) => {
        const s = state(fixture);
        expect(s.heading).toBe(`${page.record} not found`);
        expect(s.loading).toBeFalse();
        expect(s.links).toEqual([page.list, '/']);
        expect(s.retry).toBeFalse();
        expect(s.robots).toBe('noindex, nofollow');
      };
      const expectError = (fixture: ComponentFixture<any>) => {
        const s = state(fixture);
        expect(s.heading).toBe(`We couldn't load this ${page.record.toLowerCase()}`);
        expect(s.loading).toBeFalse();
        expect(s.retry).toBeTrue();
        expect(s.robots).not.toBe('noindex, nofollow');
      };

      it('shows the loading state until the API answers', () => {
        const s = state(open(page));
        expect(s.loading).toBeTrue();
        expect(s.heading).toBeNull();
      });

      if (page.name !== 'business') {
        it('empty list -> not found', () => {
          const fixture = open(page);
          request(page).flush([]);
          expectMissing(fixture);
        });
      }

      it('empty body (204) -> not found', () => {
        const fixture = open(page);
        request(page).flush(null, { status: 204, statusText: 'No Content' });
        expectMissing(fixture);
      });

      it('404 -> not found', () => {
        const fixture = open(page);
        request(page).flush({}, { status: 404, statusText: 'Not Found' });
        expectMissing(fixture);
      });

      it('500 -> could not load', () => {
        const fixture = open(page);
        request(page).flush('x', { status: 500, statusText: 'Server Error' });
        expectError(fixture);
      });

      it('network failure -> could not load', () => {
        const fixture = open(page);
        request(page).error(new ProgressEvent('error'));
        expectError(fixture);
      });
    });
  }

  for (const page of AD_PAGES) {
    it(`${page.name}: existing ad is shown`, () => {
      const fixture = open(page);
      request(page).flush([{ id: 1, categoryId: 1, title: 'Test ad', tableRefGuid: GUID }]);
      expect(fixture.componentInstance.isLoading).toBeFalse();
      expect(fixture.componentInstance.loadIssue).toBeNull();
      expect(fixture.componentInstance.postDetails.title).toBe('Test ad');
    });

    it(`${page.name}: link that resolves to no ad ('') / could not be resolved (null)`, () => {
      expect(state(open(page, { postGuid: '' }, {})).heading).toBe('Ad not found');
      TestBed.resetTestingModule();
      expect(state(open(page, { postGuid: null }, {})).heading).toBe("We couldn't load this ad");
    });
  }

  for (const page of BUSINESS_PAGES.slice(0, 2)) {
    it(`${page.name}: existing record is shown, invalid id is not found`, () => {
      const fixture = open(page);
      request(page).flush([{ id: 9, businessId: 0, name: 'Test', serviceName: 'Test' }]);
      expect(fixture.componentInstance.loadIssue).toBeNull();
      expect(fixture.componentInstance[page.name].id).toBe(9);
      TestBed.resetTestingModule();
      expect(state(open(page, {}, { productId: 'abc', serviceId: 'abc' })).heading).toBe(`${page.record} not found`);
    });
  }
});
