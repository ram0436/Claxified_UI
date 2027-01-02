import { TestBed } from '@angular/core/testing';
import { convertToParamMap } from '@angular/router';
import { of } from 'rxjs';
import { LocationService } from 'src/app/shared/location/location.service';
import { NearbyLocation } from 'src/app/shared/location/location.model';
import { BusinessService } from './business.service';
import {
  BusinessSearchUrlService,
  ResolvedBusinessSearch,
} from './business-search-url.service';
import { parseBusinessSearchUrl } from '../utils/business-search-url.util';

const CATEGORIES = [
  { id: 1, name: 'Automobile' },
  { id: 12, name: 'Healthcare' },
];
const HEALTHCARE_SUBS = [
  { id: 391, businessCategoryId: 12, name: 'Hospitals' },
  { id: 392, businessCategoryId: 12, name: 'Multi-Specialty Hospitals' },
];
const NEARBY: Record<string, NearbyLocation[]> = {
  // all-cities search for the city name: the city-level row carries the city
  '|bangalore': [
    { id: 169643, name: 'Anandnagar (Bangalore)', cityId: 13, cityName: 'Bangalore' },
    { id: 169600, name: 'Bangalore', cityId: 13, cityName: 'Bangalore' },
  ],
  '13|whitefield': [{ id: 169642, name: 'Whitefield', cityId: 13, cityName: 'Bangalore' }],
};

describe('BusinessSearchUrlService', () => {
  let service: BusinessSearchUrlService;
  let business: jasmine.SpyObj<BusinessService>;
  let location: jasmine.SpyObj<LocationService>;

  beforeEach(() => {
    business = jasmine.createSpyObj<BusinessService>('BusinessService', [
      'getBusinessCategories',
      'getBusinessSubCategories',
      'getBusinessCityCounts',
    ]);
    business.getBusinessCityCounts.and.returnValue(
      of([{ city: 'North West Delhi', count: 1 }]),
    );
    business.getBusinessCategories.and.returnValue(of(CATEGORIES) as any);
    business.getBusinessSubCategories.and.callFake((id: number) =>
      of(id === 12 ? HEALTHCARE_SUBS : []) as any,
    );
    location = jasmine.createSpyObj<LocationService>('LocationService', ['searchNearby']);
    location.searchNearby.and.callFake((term: string, cityId?: number | null) =>
      of(NEARBY[`${cityId ?? ''}|${term}`] || []),
    );
    TestBed.configureTestingModule({
      providers: [
        { provide: BusinessService, useValue: business },
        { provide: LocationService, useValue: location },
      ],
    });
    service = TestBed.inject(BusinessSearchUrlService);
  });

  it('a city known only from business addresses: browsing yes, text search no', () => {
    const browse = resolve('north-west-delhi');
    expect(browse.location?.cityName).toBe('North West Delhi');
    expect(browse.unresolved).toEqual([]);
    const search = resolve('north-west-delhi', { q: 'plumber' });
    expect(search.location).toBeNull();
    expect(search.unresolved).toEqual(['north-west-delhi']);
  });

  function resolve(path: string, query: Record<string, string> = {}): ResolvedBusinessSearch {
    let out: ResolvedBusinessSearch | undefined;
    service
      .resolve(parseBusinessSearchUrl(path, convertToParamMap(query)))
      .subscribe((r) => (out = r));
    return out!;
  }

  it('/business/bangalore -> whole city', () => {
    const r = resolve('bangalore');
    expect(r.location).toEqual(
      jasmine.objectContaining({ kind: 'city', cityId: 13, nearbyId: null, cityName: 'Bangalore' }),
    );
    expect(r.category).toBeNull();
    expect(r.unresolved).toEqual([]);
  });

  it('/business/bangalore/whitefield -> nearby with both IDs', () => {
    const r = resolve('bangalore/whitefield');
    expect(r.location).toEqual(
      jasmine.objectContaining({
        kind: 'nearby',
        cityId: 13,
        nearbyId: 169642,
        displayName: 'Whitefield, Bangalore',
      }),
    );
    expect(location.searchNearby).toHaveBeenCalledWith('whitefield', 13);
  });

  it('/business/bangalore/healthcare -> city + category', () => {
    const r = resolve('bangalore/healthcare');
    expect(r.location?.kind).toBe('city');
    expect(r.category).toEqual({ id: 12, name: 'Healthcare' });
    expect(r.subCategory).toBeNull();
  });

  it('/business/bangalore/whitefield/healthcare -> nearby + category', () => {
    const r = resolve('bangalore/whitefield/healthcare');
    expect(r.location?.nearbyId).toBe(169642);
    expect(r.category?.id).toBe(12);
  });

  it('/business/bangalore/healthcare/multi-specialty-hospitals -> category + subcategory', () => {
    const r = resolve('bangalore/healthcare/multi-specialty-hospitals');
    expect(r.location?.kind).toBe('city');
    expect(r.category?.id).toBe(12);
    expect(r.subCategory).toEqual({ id: 392, name: 'Multi-Specialty Hospitals' });
  });

  it('/business/bangalore/whitefield/healthcare/multi-specialty-hospitals -> everything', () => {
    const r = resolve('bangalore/whitefield/healthcare/multi-specialty-hospitals', { q: 'mri' });
    expect(r.query).toBe('mri');
    expect(r.location?.nearbyId).toBe(169642);
    expect(r.category?.id).toBe(12);
    expect(r.subCategory?.id).toBe(392);
    expect(r.unresolved).toEqual([]);
  });

  it('reports slugs it cannot match instead of guessing', () => {
    const r = resolve('bangalore/nowhere-land/healthcare');
    expect(r.location?.kind).toBe('city');
    expect(r.category?.id).toBe(12);
    expect(r.unresolved).toEqual(['nowhere-land']);
    expect(resolve('atlantis').location).toBeNull();
  });

  it('uses remembered in-app picks without calling the nearby API', () => {
    service.rememberLocation({
      kind: 'nearby',
      cityId: 13,
      nearbyId: 169642,
      cityName: 'Bangalore',
      nearbyName: 'Whitefield',
      displayName: 'Whitefield, Bangalore',
    });
    const r = resolve('bangalore/whitefield');
    expect(r.location?.nearbyId).toBe(169642);
    expect(location.searchNearby).not.toHaveBeenCalled();
  });

  it('reads category query parameters when there is no city', () => {
    const r = resolve('', { category: 'healthcare', subcategory: 'hospitals' });
    expect(r.location).toBeNull();
    expect(r.category?.id).toBe(12);
    expect(r.subCategory?.id).toBe(391);
  });
});
