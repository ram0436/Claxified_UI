import { TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import { Subject } from 'rxjs';
import { BusinessEnquiryComponent } from '../components/business-enquiry/business-enquiry.component';
import { LoginComponent } from '../../user/component/login/login.component';
import { BusinessLeadDialogService } from './business-lead-dialog.service';
import { LeadCustomerService } from './lead-customer.service';

describe('BusinessLeadDialogService (login before Enquiry / Quote)', () => {
  let service: BusinessLeadDialogService;
  let dialog: { open: jasmine.Spy; openDialogs: any[] };
  let customers: jasmine.SpyObj<LeadCustomerService>;
  let loggedIn: boolean;
  let loginClosed: Subject<any>;
  let formClosed: Subject<any>;

  beforeEach(() => {
    loggedIn = false;
    loginClosed = new Subject();
    formClosed = new Subject();
    dialog = {
      openDialogs: [],
      open: jasmine.createSpy('open').and.callFake((component: any) => ({
        afterClosed: () =>
          component === LoginComponent ? loginClosed.asObservable() : formClosed.asObservable(),
      })),
    };
    customers = jasmine.createSpyObj<LeadCustomerService>('LeadCustomerService', ['isLoggedIn']);
    customers.isLoggedIn.and.callFake(() => loggedIn);

    TestBed.configureTestingModule({
      providers: [
        BusinessLeadDialogService,
        { provide: MatDialog, useValue: dialog },
        { provide: LeadCustomerService, useValue: customers },
      ],
    });
    service = TestBed.inject(BusinessLeadDialogService);
  });

  const enquiry = {
    mode: 'enquiry' as const,
    businessId: 188,
    businessName: 'CBC',
    offeringId: 33,
    offeringName: 'Health Plan',
  };

  it('opens the form at once for a logged-in user (no login popup)', () => {
    loggedIn = true;
    expect(service.open(enquiry)).toBeTrue();
    expect(dialog.open).toHaveBeenCalledTimes(1);
    const [component, config] = dialog.open.calls.mostRecent().args;
    expect(component).toBe(BusinessEnquiryComponent);
    expect(config.data).toEqual(enquiry);
  });

  it('shows the login popup first and then opens the requested form with its context', () => {
    expect(service.open(enquiry)).toBeTrue();
    const [first, loginConfig] = dialog.open.calls.mostRecent().args;
    expect(first).toBe(LoginComponent);
    expect(loginConfig.data.stayOnPage).toBeTrue();
    expect(dialog.open).toHaveBeenCalledTimes(1);

    loggedIn = true;
    loginClosed.next({ loggedIn: true, userId: 42 });
    expect(dialog.open).toHaveBeenCalledTimes(2);
    const [component, config] = dialog.open.calls.mostRecent().args;
    expect(component).toBe(BusinessEnquiryComponent);
    expect(config.data).toEqual(enquiry);
    expect(config.data.offeringId).toBe(33);
  });

  it('opens the quote form after login for a quote request', () => {
    service.open({ mode: 'quote', businessId: 9, businessName: 'X' });
    loggedIn = true;
    loginClosed.next({ loggedIn: true, userId: 1 });
    const [, config] = dialog.open.calls.mostRecent().args;
    expect(config.data.mode).toBe('quote');
    expect(config.data.businessId).toBe(9);
  });

  it('opens nothing when the login popup is closed without logging in', () => {
    service.open(enquiry);
    loginClosed.next(undefined);
    expect(dialog.open).toHaveBeenCalledTimes(1);
  });

  it('opens nothing when the popup reports success but no session was stored', () => {
    service.open(enquiry);
    loginClosed.next({ loggedIn: true, userId: 42 }); // loggedIn still false
    expect(dialog.open).toHaveBeenCalledTimes(1);
  });

  it('ignores repeated clicks while the login popup or the form is open', () => {
    service.open(enquiry);
    expect(service.open(enquiry)).toBeFalse();
    expect(dialog.open).toHaveBeenCalledTimes(1);

    loggedIn = true;
    loginClosed.next({ loggedIn: true, userId: 42 });
    expect(service.open(enquiry)).toBeFalse();
    expect(dialog.open).toHaveBeenCalledTimes(2);

    formClosed.next(undefined);
    expect(service.open(enquiry)).toBeTrue();
    expect(dialog.open).toHaveBeenCalledTimes(3);
  });

  it('does not open a second login popup when one is already showing', () => {
    dialog.openDialogs = [{ componentInstance: Object.create(LoginComponent.prototype) }];
    expect(service.open(enquiry)).toBeFalse();
    expect(dialog.open).not.toHaveBeenCalled();
  });

  it('rejects a missing business id', () => {
    loggedIn = true;
    expect(service.open({ ...enquiry, businessId: 0 })).toBeFalse();
    expect(dialog.open).not.toHaveBeenCalled();
  });

  describe('openEnquiry (offeringId = id of the selected item)', () => {
    const data = { businessId: 160, businessName: 'HARNAM EDUZONE', offeringName: 'X' };

    it('passes product 300 through login to the form as offeringId 300', () => {
      const result = service.openEnquiry({ kind: 'product', record: { id: 300 }, routeId: 300 }, data);
      expect(result).toEqual({ opened: true, error: '' });
      expect(dialog.open.calls.mostRecent().args[0]).toBe(LoginComponent);
      loggedIn = true;
      loginClosed.next({ loggedIn: true, userId: 42 });
      const [component, config] = dialog.open.calls.mostRecent().args;
      expect(component).toBe(BusinessEnquiryComponent);
      expect(config.data.mode).toBe('enquiry');
      expect(config.data.offeringId).toBe(300);
    });

    it('uses offering 248 and service 182 as offeringId', () => {
      loggedIn = true;
      service.openEnquiry({ kind: 'offering', record: { id: 248 }, routeId: 248 }, data);
      expect(dialog.open.calls.mostRecent().args[1].data.offeringId).toBe(248);
      formClosed.next(undefined);
      service.openEnquiry({ kind: 'service', record: { id: 182 }, routeId: 182 }, data);
      expect(dialog.open.calls.mostRecent().args[1].data.offeringId).toBe(182);
    });

    it('opens nothing (no login popup, no form) and reports why on a URL / record mismatch', () => {
      spyOn(console, 'warn');
      const result = service.openEnquiry({ kind: 'service', record: { id: 183 }, routeId: 182 }, data);
      expect(result.opened).toBeFalse();
      expect(result.error).toContain('service');
      expect(dialog.open).not.toHaveBeenCalled();
      expect(console.warn).toHaveBeenCalled();
    });
  });
});
