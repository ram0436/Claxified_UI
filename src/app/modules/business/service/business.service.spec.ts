import { TestBed } from '@angular/core/testing';
import {
  HttpClientTestingModule,
  HttpTestingController,
} from '@angular/common/http/testing';
import { environment } from 'src/environments/environment';
import { BusinessService } from './business.service';
import { BusinessDirectoryItem } from '../model/Business';

const LIST = `${environment.baseUrl}Business/List`;
const biz = (id: number) => ({ id, businessName: `B${id}`, tabRefGUID: `guid-${id}` }) as any;
const range = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => biz(from + i));

describe('BusinessService.getBusinessList() (all businesses)', () => {
  let service: BusinessService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [HttpClientTestingModule] });
    service = TestBed.inject(BusinessService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  const page = (n: number) =>
    http.expectOne((r) => r.url === LIST && r.params.get('pageIndex') === String(n) && r.params.get('pageSize') === '100');

  it('flattens every page of the paginated envelope into one array', () => {
    let result: BusinessDirectoryItem[] = [];
    service.getBusinessList().subscribe((r) => (result = r));
    page(1).flush({ pageIndex: 1, pageSize: 100, totalCount: 250, items: range(1, 100) });
    page(2).flush({ pageIndex: 2, pageSize: 100, totalCount: 250, items: range(101, 200) });
    page(3).flush({ pageIndex: 3, pageSize: 100, totalCount: 250, items: range(201, 250) });
    expect(result.length).toBe(250);
    expect(result[0].id).toBe(1);
    expect(result[249].id).toBe(250);
  });

  it('makes a single request when everything fits on the first page', () => {
    let result: BusinessDirectoryItem[] = [];
    service.getBusinessList().subscribe((r) => (result = r));
    page(1).flush({ pageIndex: 1, pageSize: 100, totalCount: 84, items: range(1, 84) });
    expect(result.length).toBe(84);
  });

  it('still accepts a plain array response', () => {
    let result: BusinessDirectoryItem[] = [];
    service.getBusinessList().subscribe((r) => (result = r));
    page(1).flush(range(1, 3));
    expect(result.map((b) => b.id)).toEqual([1, 2, 3]);
  });

  it('paginated call keeps returning the envelope', () => {
    let total = 0;
    service.getBusinessList({ pageIndex: 2, pageSize: 15 }).subscribe((r) => (total = r.totalCount));
    http
      .expectOne((r) => r.url === LIST && r.params.get('pageIndex') === '2' && r.params.get('pageSize') === '15')
      .flush({ pageIndex: 2, pageSize: 15, totalCount: 84, items: range(16, 30) });
    expect(total).toBe(84);
  });
});

describe('BusinessService.searchBusinesses() (GET Business/search)', () => {
  const SEARCH = `${environment.baseUrl}Business/search`;
  let service: BusinessService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [HttpClientTestingModule] });
    service = TestBed.inject(BusinessService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  const sent = () => {
    const req = http.expectOne((r) => r.url === SEARCH);
    req.flush([]);
    return req.request.params;
  };

  it('sends searchText, cityId, nearbyId and paging', () => {
    service
      .searchBusinesses({
        searchText: ' car ',
        cityId: 13,
        nearbyId: 169642,
        pageIndex: 2,
        pageSize: 10,
      })
      .subscribe();
    const p = sent();
    expect(p.get('searchText')).toBe('car');
    expect(p.get('cityId')).toBe('13');
    expect(p.get('nearbyId')).toBe('169642');
    expect(p.get('pageIndex')).toBe('2');
    expect(p.get('pageSize')).toBe('10');
    expect(p.has('nearById')).toBeFalse();
  });

  it('sends cityId alone for a city-only location', () => {
    service
      .searchBusinesses({ searchText: 'car', cityId: 13, pageIndex: 1, pageSize: 10 })
      .subscribe();
    const p = sent();
    expect(p.get('cityId')).toBe('13');
    expect(p.has('nearbyId')).toBeFalse();
  });

  it('never sends nearbyId without a valid cityId, nor empty / 0 ids', () => {
    service
      .searchBusinesses({
        searchText: 'car',
        cityId: 0,
        nearbyId: 169642,
        pageIndex: 1,
        pageSize: 10,
      })
      .subscribe();
    let p = sent();
    expect(p.has('cityId')).toBeFalse();
    expect(p.has('nearbyId')).toBeFalse();

    service
      .searchBusinesses({
        searchText: 'car',
        cityId: null,
        nearbyId: null,
        pageIndex: 1,
        pageSize: 10,
      })
      .subscribe();
    p = sent();
    expect(p.keys().sort()).toEqual(['pageIndex', 'pageSize', 'searchText']);
  });

  it('keeps the category / type / seller filters', () => {
    service
      .searchBusinesses({
        searchText: 'car',
        businessCategoryId: 3,
        businessTypeId: 4,
        sellerTypeId: 5,
        pageIndex: 1,
        pageSize: 10,
      })
      .subscribe();
    const p = sent();
    expect(p.get('businessCategoryId')).toBe('3');
    expect(p.get('businessTypeId')).toBe('4');
    expect(p.get('sellerTypeId')).toBe('5');
  });
});
