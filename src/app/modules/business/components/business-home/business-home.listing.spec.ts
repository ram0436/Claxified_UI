import { CommonModule, Location } from '@angular/common';
import { SpyLocation } from '@angular/common/testing';
import { NO_ERRORS_SCHEMA } from '@angular/core';
import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { FormsModule } from '@angular/forms';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { ActivatedRoute, Router, convertToParamMap } from '@angular/router';
import { NEVER, of } from 'rxjs';
import { SeoService } from 'src/app/shared/service/seo.service';
import { CommonService } from 'src/app/shared/service/common.service';
import { BusinessAnalyticsTracker } from '../../service/business-analytics-tracker.service';
import { BusinessSearchUrlService } from '../../service/business-search-url.service';
import { BusinessService } from '../../service/business.service';
import { BusinessHomeComponent } from './business-home.component';

describe('BusinessHomeComponent: homepage and in-page listing', () => {
  const business = (id: number, over: object = {}) => ({
    id,
    businessName: `B${id}`,
    businessType: 'Retailer',
    businessSubCategoryIds: [],
    ...over,
  });
  const items = [
    business(1, { googlePlace: { businessId: 1, rating: 4.9, userRatingCount: 9 } }),
    business(2, { googlePlace: { businessId: 2, rating: 3.9, userRatingCount: 9 } }),
    business(3, { businessType: 'Service Provider' }),
    business(4, { businessType: null }),
    business(5),
    business(6),
  ];

  let api: jasmine.SpyObj<any>;
  let router: any;
  let location: SpyLocation;
  let fixture: ComponentFixture<BusinessHomeComponent>;
  let c: BusinessHomeComponent;
  const el = () => fixture.nativeElement as HTMLElement;
  const names = () =>
    Array.from(el().querySelectorAll('.business-name')).map((n) => n.textContent!.trim());
  const settle = () => {
    tick();
    fixture.detectChanges();
    tick();
    fixture.detectChanges();
  };

  beforeEach(fakeAsync(() => {
    localStorage.removeItem('id');
    api = jasmine.createSpyObj('BusinessService', [
      'getBusinessList', 'getBusinessCategories', 'getBusinessReviews',
      'getBusinessOffers', 'getBusinessProducts', 'getBusinessServices',
    ]);
    api.getBusinessList.and.returnValue(of({ items, totalCount: items.length }));
    api.getBusinessCategories.and.returnValue(of([{ id: 7, name: 'Furniture' }]));
    api.getBusinessReviews.and.returnValue(of([]));
    api.getBusinessOffers.and.returnValue(of([]));
    api.getBusinessProducts.and.callFake((id: number) => of(id === 4 ? [{}] : []));
    api.getBusinessServices.and.callFake((id: number) => of(id === 5 ? [{}] : []));
    router = {
      url: '/business', events: NEVER, navigateByUrl: jasmine.createSpy(),
      navigate: jasmine.createSpy(), getCurrentNavigation: () => null,
      createUrlTree: () => ({}), serializeUrl: () => '/other',
    };
    const params = convertToParamMap({});
    TestBed.configureTestingModule({
      declarations: [BusinessHomeComponent],
      imports: [CommonModule, FormsModule],
      schemas: [NO_ERRORS_SCHEMA],
      providers: [
        { provide: Location, useClass: SpyLocation },
        { provide: BusinessService, useValue: api },
        { provide: Router, useValue: router },
        {
          provide: ActivatedRoute,
          useValue: {
            paramMap: of(params), queryParamMap: of(params),
            snapshot: { paramMap: params, queryParamMap: params },
          },
        },
        {
          provide: BusinessSearchUrlService,
          useValue: {
            resolve: () => of({ query: '', location: null, category: null, subCategory: null, unresolved: [] }),
            getSubCategories: () => of([{ id: 70, name: 'Sofas' }]),
            rememberLocation: () => {},
          },
        },
        { provide: SeoService, useValue: { setPageCanonical: () => {} } },
        { provide: CommonService, useValue: {} },
        { provide: BusinessAnalyticsTracker, useValue: {} },
        { provide: MatDialog, useValue: {} },
        { provide: MatSnackBar, useValue: {} },
      ],
    });
    location = TestBed.inject(Location) as SpyLocation;
    location.setInitialPath('/business');
    fixture = TestBed.createComponent(BusinessHomeComponent);
    c = fixture.componentInstance;
    fixture.detectChanges();
    settle();
  }));

  it('homepage: five featured businesses, no filters', () => {
    expect(names()).toEqual(['B1', 'B2', 'B3', 'B4', 'B5']);
    expect(el().querySelector('.filters-sidebar')).toBeNull();
    expect(el().querySelector('app-business-home-sections')).not.toBeNull();
  });

  it('View All Businesses: same URL, hero kept, no second request, Back returns', fakeAsync(() => {
    c.viewAllBusinesses();
    settle();
    expect(names().length).toBe(6);
    expect(location.path()).toBe('/business');
    expect(router.navigateByUrl).not.toHaveBeenCalled();
    expect(api.getBusinessList).toHaveBeenCalledTimes(1);
    expect(el().querySelector('.biz-hero')).not.toBeNull();
    expect(el().querySelector('app-business-home-sections')).toBeNull();
    const titles = Array.from(el().querySelectorAll('.filter-group-title')).map((t) => t.textContent);
    expect(titles).toEqual(['Category', 'Rating', 'Business Type']);

    location.back();
    c.onPopState();
    settle();
    expect(c.isListingView).toBeFalse();
    expect(names().length).toBe(5);
  }));

  it('a category opens the listing in place with its subcategories', fakeAsync(() => {
    c.selectCategoryTab({ id: 7 });
    settle();
    expect(router.navigateByUrl).not.toHaveBeenCalled();
    expect(api.getBusinessList.calls.mostRecent().args[0].businessCategoryId).toBe(7);
    expect(el().querySelector('.filter-subcategories')!.textContent).toContain('Sofas');

    location.back();
    c.onPopState();
    settle();
    expect(c.selectedCategoryId).toBeNull();
    expect(api.getBusinessList.calls.mostRecent().args[0].businessCategoryId).toBeNull();
  }));

  it('rating filter uses the Google rating shown on the card', fakeAsync(() => {
    c.viewAllBusinesses();
    c.toggleRatingFilter(4.5);
    settle();
    expect(names()).toEqual(['B1']);
    c.toggleRatingFilter(3.5);
    settle();
    expect(names()).toEqual(['B1', 'B2']);
  }));

  it('Business Type: declared type first, then published products / services', fakeAsync(() => {
    c.viewAllBusinesses();
    c.toggleSupplyFilter('products');
    settle();
    expect(names()).toEqual(['B1', 'B2', 'B4', 'B5', 'B6']);
    c.toggleSupplyFilter('services');
    settle();
    expect(names()).toEqual(['B3', 'B5']);
    c.toggleSupplyFilter('both');
    settle();
    expect(names()).toEqual(['B5']);
    // Each business is asked at most once per side.
    expect(api.getBusinessProducts.calls.allArgs().flat().sort()).toEqual([3, 4]);
    expect(api.getBusinessServices.calls.allArgs().flat().sort()).toEqual([1, 2, 4, 5, 6]);
  }));
});
