import { ComponentFixture, TestBed } from '@angular/core/testing';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, convertToParamMap } from '@angular/router';
import { RouterTestingModule } from '@angular/router/testing';
import { of, throwError } from 'rxjs';
import { BusinessService } from 'src/app/modules/business/service/business.service';
import {
  ReceivedEnquiry,
  ReceivedQuote,
} from 'src/app/modules/business/model/business-lead-inbox';
import { IstDatePipe } from 'src/app/shared/pipes/ist-date.pipe';
import { RelativeTimePipe } from 'src/app/shared/pipes/relative-time.pipe';
import { EnquiriesLeadsComponent } from './enquiries-leads.component';

const ENQUIRY: ReceivedEnquiry = {
  id: 11,
  businessId: 188,
  offeringId: 33,
  offeringName: '',
  offeringType: '',
  userId: 42,
  customerName: 'Asha Rao',
  mobileNo: '9876543210',
  email: 'asha@example.com',
  message: 'Do you deliver to Whitefield?',
  status: 1,
  isRead: false,
  createdOn: '2026-12-19T18:20:36',
};

const QUOTE: ReceivedQuote = {
  id: 7,
  businessId: 188,
  userId: 42,
  customerName: 'Ravi',
  mobileNo: '9876543210',
  email: '',
  requirementDetails: 'Need 10 chairs',
  quantity: 10,
  expectedBudget: 25000,
  requiredBy: '2027-01-15T00:00:00',
  status: 2,
  businessResponse: 'We can do it',
  respondedOn: '2026-12-20T10:00:00',
  isRead: true,
  createdOn: '2026-12-20T09:00:00',
};

describe('EnquiriesLeadsComponent', () => {
  let fixture: ComponentFixture<EnquiriesLeadsComponent>;
  let component: EnquiriesLeadsComponent;
  let api: jasmine.SpyObj<BusinessService>;
  let router: Router;

  function setup(query: Record<string, string> = {}) {
    api = jasmine.createSpyObj<BusinessService>('BusinessService', [
      'getUserBusinesses',
      'getBusinessByGuid',
      'getBusinessEnquiries',
      'getBusinessQuoteRequests',
      'getBusinessOfferingsByBusinessId',
    ]);
    // The logged-in user owns two businesses (GUID list -> numeric ids).
    api.getUserBusinesses.and.returnValue(
      of([
        { businessId: 'guid-a', businessName: 'CBC Hospital', logoUrl: '' },
        { businessId: 'guid-b', businessName: 'CBC Pharmacy', logoUrl: '' },
      ]),
    );
    api.getBusinessByGuid.and.callFake((guid: string) =>
      of({
        id: guid === 'guid-a' ? 188 : 200,
        businessName: guid,
        businessSubCategoryIds: [671],
      } as any),
    );
    api.getBusinessOfferingsByBusinessId.and.returnValue(of([]));
    api.getBusinessEnquiries.and.returnValue(of([ENQUIRY]));
    api.getBusinessQuoteRequests.and.returnValue(of([QUOTE]));

    TestBed.configureTestingModule({
      imports: [CommonModule, FormsModule, IstDatePipe, RelativeTimePipe, RouterTestingModule],
      declarations: [EnquiriesLeadsComponent],
      providers: [{ provide: BusinessService, useValue: api }],
    });
    router = TestBed.inject(Router);
    spyOn(router, 'navigate').and.returnValue(Promise.resolve(true));
    const route = TestBed.inject(ActivatedRoute);
    Object.defineProperty(route.snapshot, 'queryParamMap', {
      value: convertToParamMap(query),
    });
    fixture = TestBed.createComponent(EnquiriesLeadsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  }

  beforeEach(() => localStorage.setItem('id', '42'));
  afterEach(() => localStorage.removeItem('id'));

  it('loads enquiries for the newest business the user owns, and only that tab', () => {
    setup();
    expect(api.getUserBusinesses).toHaveBeenCalledWith(42);
    expect(component.selectedId).toBe(200);
    expect(api.getBusinessEnquiries).toHaveBeenCalledOnceWith(200);
    expect(api.getBusinessQuoteRequests).not.toHaveBeenCalled();
  });

  it('ignores a ?business= id the user does not own', () => {
    setup({ business: '999' });
    expect(component.selectedId).toBe(200);
    expect(api.getBusinessEnquiries).not.toHaveBeenCalledWith(999);
    component.onBusinessPicked(999);
    expect(component.selectedId).toBe(200);
  });

  it('opens a business owned by the user from ?business= and ?tab=quotes', () => {
    setup({ business: '188', tab: 'quotes' });
    expect(component.selectedId).toBe(188);
    expect(component.tab).toBe('quotes');
    expect(api.getBusinessQuoteRequests).toHaveBeenCalledOnceWith(188);
  });

  it('loads each tab once per business and reloads only on Refresh', () => {
    setup();
    component.setTab('quotes');
    component.setTab('enquiries');
    component.setTab('quotes');
    expect(api.getBusinessEnquiries).toHaveBeenCalledTimes(1);
    expect(api.getBusinessQuoteRequests).toHaveBeenCalledTimes(1);
    component.refresh();
    expect(api.getBusinessQuoteRequests).toHaveBeenCalledTimes(2);
  });

  it('renders enquiry cards from the API fields', () => {
    setup();
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;
    const card = el.querySelector('.el-card') as HTMLElement;
    expect(card.textContent).toContain('Asha Rao');
    expect(card.textContent).toContain('Do you deliver to Whitefield?');
    expect(card.textContent).toContain('offering #33');
    expect(card.textContent).toContain('Unread');
    expect(card.textContent).toContain('Status 1');
    expect(card.querySelector('a[href="tel:+919876543210"]')).not.toBeNull();
    expect(card.querySelector('a[href="mailto:asha@example.com"]')).not.toBeNull();
    expect(el.querySelector('#el-tab-enquiries .el-count')!.textContent).toContain('1');
  });

  it('shows the real offering name from the business offerings, loaded once', () => {
    setup();
    api.getBusinessOfferingsByBusinessId.calls.reset();
    api.getBusinessOfferingsByBusinessId.and.returnValue(
      of([
        { id: 33, businessId: 200, name: 'Health Check Plan' },
        { id: 34, businessId: 999, name: 'Not this business' },
      ] as any),
    );
    component['offeringNames'].clear(); // as on a fresh visit
    component.refresh();
    fixture.detectChanges();
    const card = fixture.nativeElement.querySelector('.el-card') as HTMLElement;
    expect(card.textContent).toContain('Health Check Plan');
    expect(card.textContent).not.toContain('offering #33');
    // GET Business/business-offering for business 200: no sub category, then 671.
    expect(api.getBusinessOfferingsByBusinessId.calls.allArgs()).toEqual([
      [200, null, null],
      [200, 671, null],
    ]);
    component.refresh();
    expect(api.getBusinessOfferingsByBusinessId).toHaveBeenCalledTimes(2);
  });

  it('shows the offering name and type the API returns, without extra requests', () => {
    setup();
    api.getBusinessOfferingsByBusinessId.calls.reset();
    api.getBusinessEnquiries.and.returnValue(
      of([{ ...ENQUIRY, offeringId: null, offeringName: 'Facebook Marketing', offeringType: 'Service' }]),
    );
    component['offeringNames'].clear();
    component.refresh();
    fixture.detectChanges();
    const about = fixture.nativeElement.querySelector('.el-about') as HTMLElement;
    expect(about.textContent).toContain('Facebook Marketing');
    expect(about.querySelector('.el-type')!.textContent).toContain('Service');
    expect(api.getBusinessOfferingsByBusinessId).not.toHaveBeenCalled();
  });

  it('keeps "offering #id" when the id is not among the business offerings', () => {
    setup();
    api.getBusinessOfferingsByBusinessId.and.returnValue(
      of([{ id: 34, businessId: 999, name: 'Other business' }] as any),
    );
    component['offeringNames'].clear();
    component.refresh();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.el-card').textContent).toContain('offering #33');
  });

  it('does not load offering names when no enquiry has an offering', () => {
    setup();
    api.getBusinessOfferingsByBusinessId.calls.reset();
    api.getBusinessEnquiries.and.returnValue(of([{ ...ENQUIRY, offeringId: null }]));
    component['offeringNames'].clear();
    component.refresh();
    expect(api.getBusinessOfferingsByBusinessId).not.toHaveBeenCalled();
  });

  it('renders quote facts and the business response', () => {
    setup();
    component.setTab('quotes');
    fixture.detectChanges();
    const card = fixture.nativeElement.querySelector('.el-card') as HTMLElement;
    expect(card.textContent).toContain('Need 10 chairs');
    expect(card.textContent).toContain('₹25,000');
    expect(card.textContent).toContain('15 Jan 2027');
    expect(card.textContent).toContain('We can do it');
    expect(card.textContent).toContain('Responded');
  });

  it('shows an empty state', () => {
    setup();
    api.getBusinessEnquiries.and.returnValue(of([]));
    component.refresh();
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('No enquiries yet');
  });

  it('shows an error with a working Retry', () => {
    setup();
    api.getBusinessEnquiries.and.returnValue(throwError(() => ({ status: 500 })));
    component.refresh();
    fixture.detectChanges();
    expect(component.activeStatus).toBe('error');
    expect(fixture.nativeElement.textContent).toContain("Couldn't load enquiries");
    api.getBusinessEnquiries.and.returnValue(of([ENQUIRY]));
    (fixture.nativeElement.querySelector('.el-state-inline .el-btn') as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(component.activeStatus).toBe('ready');
  });

  it('filters by search text and unread', () => {
    setup();
    api.getBusinessEnquiries.and.returnValue(
      of([ENQUIRY, { ...ENQUIRY, id: 12, customerName: 'Ravi', isRead: true, message: 'Price?' }]),
    );
    component.refresh();
    component.search = 'ravi';
    expect(component.visibleEnquiries.map((e) => e.id)).toEqual([12]);
    component.search = '98765 43210';
    expect(component.visibleEnquiries.length).toBe(2);
    component.search = '';
    component.readFilter = 'unread';
    expect(component.visibleEnquiries.map((e) => e.id)).toEqual([11]);
  });

  it('asks nothing when there is no logged-in user', () => {
    localStorage.removeItem('id');
    setup();
    expect(api.getUserBusinesses).not.toHaveBeenCalled();
    expect(component.businesses).toEqual([]);
  });
});
