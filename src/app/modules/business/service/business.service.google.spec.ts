import { TestBed } from '@angular/core/testing';
import {
  HttpClientTestingModule,
  HttpTestingController,
} from '@angular/common/http/testing';
import { environment } from 'src/environments/environment';
import { BusinessService } from './business.service';
import { getListedRating, readGoogleRating, splitPlaceText } from '../model/google-place';

const base = `${environment.baseUrl}Business/`;

describe('BusinessService Google endpoints', () => {
  let service: BusinessService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [HttpClientTestingModule] });
    service = TestBed.inject(BusinessService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('posts the search body Swagger defines and returns the rows', () => {
    const next = jasmine.createSpy('next');
    service.searchGooglePlaces('Alphazed', 'token').subscribe(next);
    const req = http.expectOne(`${base}google-places/search`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ businessName: 'Alphazed', sessionToken: 'token' });
    const row = { googlePlaceId: 'ChIJ1', businessName: 'AlphaZed Media, India' };
    req.flush([row, { googlePlaceId: null, businessName: 'x' }]);
    expect(next).toHaveBeenCalledOnceWith([row]);
  });

  it('reads rating and userRatingCount for the internal business ID', () => {
    const next = jasmine.createSpy('next');
    service.getGoogleRating(188).subscribe(next);
    const req = http.expectOne(`${base}188/google-rating`);
    expect(req.request.method).toBe('GET');
    req.flush({ googlePlaceId: 'ChIJ1', rating: 4.1, userRatingCount: 34633, googleMapsUri: 'https://maps.google.com/?cid=1', reviews: [] });
    expect(next).toHaveBeenCalledOnceWith({
      rating: 4.1,
      ratingCount: 34633,
      mapsUrl: 'https://maps.google.com/?cid=1',
    });
  });

  it('keeps the ratings returned by Business/List for the profile', () => {
    service.getBusinessList({ pageIndex: 1, pageSize: 2 }).subscribe();
    http.expectOne((r) => r.url === `${base}List`).flush({
      items: [
        { id: 9001, googlePlace: { businessId: 9001, rating: 4.2, userRatingCount: 55338 } },
        { id: 9002, googlePlace: null },
      ],
      totalCount: 2,
    });
    expect(getListedRating(9001)).toEqual({ rating: 4.2, ratingCount: 55338 });
    expect(getListedRating(9002)).toBeNull();
  });

  it('reads the stored rating from the internal endpoint once', () => {
    const next = jasmine.createSpy('next');
    service.getStoredGoogleRating(9010).subscribe(next);
    const req = http.expectOne(`${base}google-internal-rating/9010`);
    expect(req.request.method).toBe('GET');
    req.flush({ statusCode: 200, message: 'ok', data: { businessId: 9010, rating: 4.5, userRatingCount: 725 } });
    service.getStoredGoogleRating(9010).subscribe(next); // no second request
    expect(next.calls.allArgs()).toEqual([
      [{ rating: 4.5, ratingCount: 725 }],
      [{ rating: 4.5, ratingCount: 725 }],
    ]);
  });

  it('reuses a listing rating instead of requesting it', () => {
    service.getBusinessList({ pageIndex: 1, pageSize: 1 }).subscribe();
    http.expectOne((r) => r.url === `${base}List`).flush({
      items: [{ id: 9011, googlePlace: { businessId: 9011, rating: 4.3, userRatingCount: 182 } }],
      totalCount: 1,
    });
    const next = jasmine.createSpy('next');
    service.getStoredGoogleRating(9011).subscribe(next);
    expect(next).toHaveBeenCalledOnceWith({ rating: 4.3, ratingCount: 182 });
  });

  it('has no stored rating on 404 or null values, but passes a server error on', () => {
    const next = jasmine.createSpy('next');
    const error = jasmine.createSpy('error');
    const url = `${base}google-internal-rating/9012`;
    service.getStoredGoogleRating(9012).subscribe(next);
    http.expectOne(url).flush(null, { status: 404, statusText: 'Not Found' });
    service.getStoredGoogleRating(9012).subscribe(next);
    http.expectOne(url).flush({ statusCode: 200, message: 'ok', data: { businessId: 9012, rating: null, userRatingCount: null } });
    expect(next.calls.allArgs()).toEqual([[null], [null]]);
    service.getStoredGoogleRating(9012).subscribe({ next, error });
    http.expectOne(url).flush(null, { status: 500, statusText: 'x' });
    expect(next).toHaveBeenCalledTimes(2);
    expect(error).toHaveBeenCalledTimes(1);
  });

  it('deletes an offering with the business ID before the offering ID', () => {
    const next = jasmine.createSpy('next');
    service.deleteBusinessOffering(83, 31).subscribe(next);
    const req = http.expectOne(`${base}offerings/83/31`);
    expect(req.request.method).toBe('DELETE');
    req.flush('Deleted'); // plain text must not fail as JSON
    expect(next).toHaveBeenCalledTimes(1);
  });

  it('treats 404 as "no Google rating"', () => {
    const next = jasmine.createSpy('next');
    service.getGoogleRating(207).subscribe(next);
    http.expectOne(`${base}207/google-rating`).flush(
      { success: false, message: 'Google Place mapping or place details not found.' },
      { status: 404, statusText: 'Not Found' },
    );
    expect(next).toHaveBeenCalledOnceWith(null);
  });

  it('passes a server error on instead of reporting "no rating"', () => {
    const next = jasmine.createSpy('next');
    const error = jasmine.createSpy('error');
    service.getGoogleRating(188).subscribe({ next, error });
    http.expectOne(`${base}188/google-rating`).flush(null, { status: 500, statusText: 'x' });
    expect(next).not.toHaveBeenCalled();
    expect(error).toHaveBeenCalledTimes(1);
  });
});

describe('google-place helpers', () => {
  it('never turns missing or zero values into a rating', () => {
    for (const body of [
      null,
      undefined,
      {},
      { rating: null, userRatingCount: null },
      { rating: 0, userRatingCount: 0 },
      { rating: 4.5, userRatingCount: null },
      { rating: null, userRatingCount: 12 },
    ]) {
      expect(readGoogleRating(body)).toBeNull();
    }
  });

  it("splits Google's text at the first comma that is not part of the typed name", () => {
    expect(splitPlaceText('Croma - Whitefield, Hobli Road, Bengaluru')).toEqual({
      name: 'Croma - Whitefield',
      address: 'Hobli Road, Bengaluru',
    });
    expect(splitPlaceText('Smith, Jones, Delhi, India', 'smith, jo').name).toBe('Smith, Jones');
    expect(splitPlaceText('Smith, Jones, Delhi', 'smith,').name).toBe('Smith');
    expect(splitPlaceText('Croma')).toEqual({ name: 'Croma', address: '' });
  });
});
