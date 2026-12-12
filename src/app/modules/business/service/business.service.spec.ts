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
