import { TestBed } from '@angular/core/testing';
import { Location } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { convertToParamMap } from '@angular/router';
import { of, throwError } from 'rxjs';
import { OfferingPageService } from './offering-page.service';
import { BusinessService } from './business.service';
import { SeoService } from 'src/app/shared/service/seo.service';

/**
 * Offering detail page opened directly:
 * /business/bangalore/harnam-eduzone-whitefield-6f4386e3-.../offering/spoken-english-classes/248
 */
describe('OfferingPageService.findOfferingById', () => {
  let service: OfferingPageService;
  let api: jasmine.SpyObj<BusinessService>;

  const GUID = '6f4386e3-bd95-40a0-b822-bc13bd2d4c0d';
  const seoParams = convertToParamMap({
    city: 'bangalore',
    businessSlug: `harnam-eduzone-whitefield-${GUID}`,
    offeringSlug: 'spoken-english-classes',
    id: '248',
  });
  const SPOKEN = { id: 248, businessId: 160, name: 'Spoken English Classes', offeringType: 3 };

  beforeEach(() => {
    api = jasmine.createSpyObj<BusinessService>('BusinessService', [
      'getBusinessOfferingById',
      'getBusinessBySlug',
      'getBusinessOfferingsByBusinessId',
    ]);
    TestBed.configureTestingModule({
      providers: [
        { provide: BusinessService, useValue: api },
        { provide: SeoService, useValue: jasmine.createSpyObj('SeoService', ['applyEntitySeo', 'siteUrl']) },
        { provide: Location, useValue: { path: () => '', replaceState: () => {} } },
      ],
    });
    service = TestBed.inject(OfferingPageService);
  });

  function result(id: number, params = seoParams) {
    let value: any = 'pending';
    service.findOfferingById(id, params).subscribe((v) => (value = v));
    return value;
  }

  it('ignores unrelated rows from ?id= and finds 248 among the URL business offerings', () => {
    // What the live API returns for business-offering?id=248 (id is not a supported parameter).
    api.getBusinessOfferingById.and.returnValue(
      of([{ id: 19, businessId: 0, name: 'string' }, { id: 21, businessId: 0, name: 'string' }] as any),
    );
    api.getBusinessBySlug.and.returnValue(of({ id: 160, businessSubCategoryIds: [701, 702] } as any));
    api.getBusinessOfferingsByBusinessId.and.callFake((_b: number, sc?: number | null) =>
      of((sc === 702 ? [SPOKEN, { id: 249, businessId: 160, name: 'Banking' }] : []) as any),
    );
    expect(result(248)).toEqual(jasmine.objectContaining({ id: 248, name: 'Spoken English Classes' }));
    expect(api.getBusinessBySlug).toHaveBeenCalledWith(GUID);
    expect(api.getBusinessOfferingsByBusinessId.calls.allArgs()).toEqual([
      [160, null, null],
      [160, 701, null],
      [160, 702, null],
    ]);
  });

  it('uses the by-id answer directly when it is exactly the URL id', () => {
    api.getBusinessOfferingById.and.returnValue(of([SPOKEN] as any));
    expect(result(248)).toEqual(jasmine.objectContaining({ id: 248 }));
    expect(api.getBusinessBySlug).not.toHaveBeenCalled();
  });

  it('never accepts another business\'s row with the same id', () => {
    api.getBusinessOfferingById.and.returnValue(throwError(() => ({ status: 500 })));
    api.getBusinessBySlug.and.returnValue(of({ id: 160, businessSubCategoryIds: [] } as any));
    api.getBusinessOfferingsByBusinessId.and.returnValue(of([{ ...SPOKEN, businessId: 999 }] as any));
    expect(result(248)).toBeNull();
  });

  it('returns null (not found) instead of a wrong record', () => {
    api.getBusinessOfferingById.and.returnValue(of([{ id: 19, businessId: 0 }] as any));
    api.getBusinessBySlug.and.returnValue(of({ id: 160, businessSubCategoryIds: [701] } as any));
    api.getBusinessOfferingsByBusinessId.and.returnValue(of([{ id: 249, businessId: 160 }] as any));
    expect(result(248)).toBeNull();
    // Legacy /business/offering/:id has no business in the URL.
    expect(result(248, convertToParamMap({ id: '248' }))).toBeNull();
    expect(result(0)).toBeNull();
  });

  describe('failed requests are errors, not "not found"', () => {
    const outcome = (params = seoParams) => {
      let value = 'pending';
      service.findOfferingById(248, params).subscribe({
        next: (v) => (value = v ? 'found' : 'missing'),
        error: () => (value = 'error'),
      });
      return value;
    };
    const http = (status: number) => throwError(() => new HttpErrorResponse({ status }));

    beforeEach(() => api.getBusinessOfferingById.and.returnValue(of([] as any)));

    it('business lookup: 500 / network -> error, 404 -> missing', () => {
      api.getBusinessBySlug.and.returnValue(http(500));
      expect(outcome()).toBe('error');
      api.getBusinessBySlug.and.returnValue(http(0));
      expect(outcome()).toBe('error');
      api.getBusinessBySlug.and.returnValue(http(404));
      expect(outcome()).toBe('missing');
    });

    it('an offering list that fails leaves the answer open', () => {
      api.getBusinessBySlug.and.returnValue(of({ id: 160, businessSubCategoryIds: [701] } as any));
      api.getBusinessOfferingsByBusinessId.and.callFake((_b: number, sc?: number | null) =>
        sc === 701 ? http(503) : of([]),
      );
      expect(outcome()).toBe('error');
    });

    it('legacy URL without a business: the by-id failure decides', () => {
      api.getBusinessOfferingById.and.returnValue(http(500));
      expect(outcome(convertToParamMap({ id: '248' }))).toBe('error');
    });
  });
});
