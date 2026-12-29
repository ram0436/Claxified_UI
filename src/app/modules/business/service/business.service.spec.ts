import { TestBed } from '@angular/core/testing';
import {
  HttpClientTestingModule,
  HttpTestingController,
} from '@angular/common/http/testing';
import { environment } from 'src/environments/environment';
import { BusinessService, hasOfferingUpdateEndpoint } from './business.service';
import { BusinessDirectoryItem } from '../model/Business';
import { OfferingType } from '../enum/business-offering.enum';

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

describe('BusinessService.claimBusiness() (POST Business/business-claim)', () => {
  const CLAIM = `${environment.baseUrl}Business/business-claim`;
  let service: BusinessService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [HttpClientTestingModule] });
    service = TestBed.inject(BusinessService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('posts an empty body with businessId, mobileNo, otp and name as query params', () => {
    let response: any;
    service
      .claimBusiness({ businessId: 78, mobileNo: '9876543210', otp: '1181', name: 'Owner Name' })
      .subscribe((r) => (response = r));
    const req = http.expectOne((r) => r.url === CLAIM);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toBeNull();
    expect(req.request.params.get('businessId')).toBe('78');
    expect(req.request.params.get('mobileNo')).toBe('9876543210');
    expect(req.request.params.get('otp')).toBe('1181');
    expect(req.request.params.get('name')).toBe('Owner Name');
    req.flush({ success: true, message: 'Business claimed successfully' });
    expect(response).toEqual({ success: true, message: 'Business claimed successfully' });
  });

  it('fully encodes query values ("+" and "&" stay part of the name)', () => {
    service
      .claimBusiness({ businessId: 5, mobileNo: '9876543210', otp: '0042', name: 'A+B & Sons' })
      .subscribe();
    const req = http.expectOne((r) => r.url === CLAIM);
    expect(req.request.urlWithParams).toContain('name=A%2BB%20%26%20Sons');
    expect(req.request.urlWithParams).toContain('otp=0042');
    req.flush({ success: true });
  });
});

describe('BusinessService offering create / update endpoints', () => {
  let service: BusinessService;
  let http: HttpTestingController;
  const base = `${environment.baseUrl}Business/`;
  const payload = { businessOffering: { id: 31 } } as any;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [HttpClientTestingModule] });
    service = TestBed.inject(BusinessService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  const updates: [OfferingType, string][] = [
    [OfferingType.Course, 'UpdateOfferingCourse/31'],
    [OfferingType.MedicalService, 'UpdateOfferingMedicalService/31'],
    [OfferingType.MenuItem, 'UpdateOfferingMenuItem/31'],
    [OfferingType.RoomAccommodation, 'UpdateOfferingAccommodation/31'],
    [OfferingType.Property, 'UpdateOfferingProperty/31'],
    // No id in the URL (Swagger): the body's businessOffering.id identifies it.
    [OfferingType.RentalVehicle, 'offering-rental-vehicle'],
    [OfferingType.Event, 'offering-event'],
    [OfferingType.TourPackage, 'offering-tour-package'],
    [OfferingType.MembershipPlan, 'offering-membership-plan'],
  ];
  updates.forEach(([type, path]) => {
    it(`updates ${OfferingType[type]} with PUT ${path} and accepts a plain-text 200`, () => {
      const done = jasmine.createSpy('done');
      service.updateOfferingDetail(type, 31, payload).subscribe(done);
      const req = http.expectOne(`${base}${path}`);
      expect(req.request.method).toBe('PUT');
      expect(req.request.body.businessOffering.id).toBe(31);
      expect(req.request.body).toBe(payload);
      req.flush('Updated');
      expect(done).toHaveBeenCalledTimes(1);
    });
  });

  const creates: [OfferingType, string][] = [
    [OfferingType.Course, 'offering-course'],
    [OfferingType.MedicalService, 'offering-medical-service'],
    [OfferingType.RoomAccommodation, 'offering-accommodation'],
    [OfferingType.MenuItem, 'offering-menu-item'],
    [OfferingType.Property, 'offering-property'],
    [OfferingType.RentalVehicle, 'offering-rental-vehicle'],
    [OfferingType.Event, 'offering-event'],
    [OfferingType.TourPackage, 'offering-tour-package'],
    [OfferingType.MembershipPlan, 'offering-membership-plan'],
  ];
  creates.forEach(([type, endpoint]) => {
    it(`creates ${OfferingType[type]} with POST ${endpoint}`, () => {
      service.saveOfferingDetail(type, payload).subscribe();
      const req = http.expectOne(`${base}${endpoint}`);
      expect(req.request.method).toBe('POST');
      expect(req.request.body).toBe(payload);
      req.flush({});
    });
  });

  [OfferingType.Product, OfferingType.Service].forEach((type) => {
    it(`sends nothing when updating ${OfferingType[type]}, which has no update endpoint`, () => {
      const failed = jasmine.createSpy('failed');
      service.updateOfferingDetail(type, 31, payload).subscribe({ error: failed });
      expect(failed).toHaveBeenCalledTimes(1);
      expect(hasOfferingUpdateEndpoint(type)).toBeFalse();
      // afterEach http.verify() proves no POST/PUT went out
    });
  });

  it('keeps saving products and services through their POST endpoints', () => {
    service.saveProduct({ id: 5 } as any).subscribe();
    service.saveService({ id: 6 } as any).subscribe();
    const product = http.expectOne(`${base}Product`);
    const svc = http.expectOne(`${base}service`);
    expect(product.request.method).toBe('POST');
    expect(svc.request.method).toBe('POST');
    product.flush({});
    svc.flush({});
  });
});
