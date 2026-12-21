import { ApplicationRef } from '@angular/core';
import { TestBed, fakeAsync, flush } from '@angular/core/testing';
import { FormsModule } from '@angular/forms';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { Router } from '@angular/router';
import {
  HttpClientTestingModule,
  HttpTestingController,
} from '@angular/common/http/testing';
import { AnalyticsService } from 'src/app/services/analytics.service';
import { LoginComponent } from '../../user/component/login/login.component';
import { BusinessEnquiryComponent } from '../components/business-enquiry/business-enquiry.component';
import { BusinessLeadDialogService } from './business-lead-dialog.service';

/**
 * End-to-end within the app: offering card click -> login popup -> OTP login
 * -> Enquiry / Quote form -> profile -> POST. Real dialog service, real
 * LoginComponent / BusinessEnquiryComponent and real HTTP services; only the
 * network is replaced by HttpTestingController, so the exact outgoing
 * requests are asserted and nothing reaches the API. The login popup's
 * template is replaced (its Material form fields are irrelevant here); its
 * code - storing the session and closing - is the real one.
 */
describe('Lead flow: login -> form -> POST (integration)', () => {
  let http: HttpTestingController;
  let dialog: MatDialog;
  let leads: BusinessLeadDialogService;
  let appRef: ApplicationRef;
  let router: jasmine.SpyObj<Router>;

  const SESSION_KEYS = ['authToken', 'id', 'role', 'firstName'];

  beforeEach(() => {
    SESSION_KEYS.forEach((k) => localStorage.removeItem(k));
    router = jasmine.createSpyObj<Router>('Router', ['navigate']);
    TestBed.configureTestingModule({
      imports: [MatDialogModule, NoopAnimationsModule, HttpClientTestingModule, FormsModule],
      declarations: [LoginComponent, BusinessEnquiryComponent],
      providers: [
        { provide: Router, useValue: router },
        { provide: MatSnackBar, useValue: jasmine.createSpyObj('MatSnackBar', ['open']) },
        { provide: AnalyticsService, useValue: jasmine.createSpyObj('AnalyticsService', ['identify']) },
      ],
    });
    TestBed.overrideTemplate(LoginComponent, '<div class="login-stub"></div>');
    http = TestBed.inject(HttpTestingController);
    dialog = TestBed.inject(MatDialog);
    leads = TestBed.inject(BusinessLeadDialogService);
    appRef = TestBed.inject(ApplicationRef);
  });

  afterEach(() => {
    dialog.closeAll();
    SESSION_KEYS.forEach((k) => localStorage.removeItem(k));
  });

  function settle(): void {
    appRef.tick();
    flush();
    appRef.tick();
  }

  function openDialogsOf(type: any): any[] {
    return dialog.openDialogs.filter((d) => d.componentInstance instanceof type);
  }

  /** Completes the real LoginComponent.loginWithOTP with the API's answer. */
  function loginWithOtp(): void {
    const [loginRef] = openDialogsOf(LoginComponent);
    const login = loginRef.componentInstance as LoginComponent;
    expect(login.dialogData?.stayOnPage).toBeTrue();
    login.phoneNumber = '9876543210';
    login.firstName = 'Asha';
    login.otp = '1234';
    login.loginWithOTP();
    const req = http.expectOne((r) => r.url.includes('Auth/OTPLogin'));
    req.flush({ id: 42, role: 'User', authToken: 'jwt-token', firstName: 'Asha' });
    settle();
  }

  function answerProfile(user: any): void {
    const req = http.expectOne((r) => r.method === 'GET' && r.url.endsWith('User/42'));
    req.flush([user]);
    settle();
  }

  function input(name: string): HTMLInputElement {
    return document.querySelector(`app-business-enquiry input[name="${name}"]`) as HTMLInputElement;
  }

  it('offering detail enquiry: keeps the BusinessOffering id from click to POST body', fakeAsync(() => {
    // 1. Enquiry on .../offering/spoken-english-classes/248 while logged out.
    expect(
      leads.openEnquiry(
        { kind: 'offering', record: { id: 248, businessId: 160 }, routeId: 248 },
        { businessId: 160, businessName: 'HARNAM EDUZONE', offeringName: 'Spoken English Classes' },
      ).opened,
    ).toBeTrue();
    settle();
    expect(openDialogsOf(LoginComponent).length).toBe(1);
    expect(openDialogsOf(BusinessEnquiryComponent).length).toBe(0);

    // 2. Successful OTP login: session stored, no redirect.
    loginWithOtp();
    expect(localStorage.getItem('authToken')).toBe('jwt-token');
    expect(localStorage.getItem('id')).toBe('42');
    expect(router.navigate).not.toHaveBeenCalled();

    // 3. The requested form opens exactly once, with the original context.
    expect(openDialogsOf(LoginComponent).length).toBe(0);
    const forms = openDialogsOf(BusinessEnquiryComponent);
    expect(forms.length).toBe(1);
    const form = forms[0].componentInstance as BusinessEnquiryComponent;
    expect(form.data).toEqual(
      jasmine.objectContaining({ mode: 'enquiry', businessId: 160, offeringId: 248 }),
    );

    // 4. Profile of the logged-in user fills name / mobile, read-only.
    answerProfile({ firstName: 'Asha', lastName: 'Rao', mobileNo: '+91 98765 43210', email: 'asha@example.com' });
    expect(input('customerName').value).toBe('Asha Rao');
    expect(input('mobileNo').value).toBe('9876543210');
    expect(input('customerName').readOnly).toBeTrue();
    expect(input('mobileNo').readOnly).toBeTrue();
    expect(input('email').readOnly).toBeFalse();

    // Extra clicks while the form is open open nothing.
    expect(leads.open({ mode: 'enquiry', businessId: 160, businessName: 'X' })).toBeFalse();

    // 5. Submit: the exact request body.
    form.submit();
    const post = http.expectOne((r) => r.url.endsWith('Business/create-business-enquiry'));
    expect(post.request.method).toBe('POST');
    const body = post.request.body;
    expect(body).toEqual({
      id: 0,
      businessId: 160,
      offeringId: 248,
      userId: 42,
      customerName: 'Asha Rao',
      mobileNo: '9876543210',
      email: 'asha@example.com',
      message: 'Hi, I\'m interested in "Spoken English Classes". Please share more details.',
      status: 1,
      isRead: false,
      createdOn: jasmine.any(String),
    });
    post.flush('Enquiry submitted');
    settle();
    expect(form.sent).toBeTrue();
    http.verify();
  }));

  it('quote: opens the quote form once after login and posts for the same business', fakeAsync(() => {
    leads.open({ mode: 'quote', businessId: 188, businessName: 'Alphazed' });
    settle();
    loginWithOtp();
    const forms = openDialogsOf(BusinessEnquiryComponent);
    expect(forms.length).toBe(1);
    const form = forms[0].componentInstance as BusinessEnquiryComponent;
    expect(form.isQuote).toBeTrue();
    answerProfile({ firstName: 'Asha', lastName: '', mobileNo: '9876543210' });
    form.form.details = 'Need a website for my clinic.';
    form.submit();
    const post = http.expectOne((r) => r.url.endsWith('Business/create-business-quote-request'));
    expect(post.request.body.businessId).toBe(188);
    expect(post.request.body.userId).toBe(42);
    expect(post.request.body.customerName).toBe('Asha');
    expect('offeringId' in post.request.body).toBeFalse(); // not in BusinessQuoteRequest
    post.flush('');
    settle();
    http.verify();
  }));

  it('profile without a mobile number: form opens but nothing can be sent', fakeAsync(() => {
    leads.open({ mode: 'enquiry', businessId: 160, businessName: 'X', offeringId: 248 });
    settle();
    loginWithOtp();
    const form = openDialogsOf(BusinessEnquiryComponent)[0].componentInstance as BusinessEnquiryComponent;
    answerProfile({ firstName: 'Asha', lastName: 'Rao', mobileNo: null });
    expect(form.canSubmit).toBeFalse();
    expect(document.querySelector('app-business-enquiry .lead-notice')!.textContent).toContain(
      'Complete your profile',
    );
    form.form.details = 'Please share the batch timings.';
    form.submit();
    http.expectNone((r) => r.url.includes('create-business-enquiry'));
    http.verify();
  }));

  it('cancelled login: no form and no profile request', fakeAsync(() => {
    leads.open({ mode: 'enquiry', businessId: 160, businessName: 'X', offeringId: 248 });
    settle();
    (openDialogsOf(LoginComponent)[0].componentInstance as LoginComponent).closeDialog();
    settle();
    expect(dialog.openDialogs.length).toBe(0);
    http.expectNone((r) => r.url.includes('User/'));
    http.verify();
  }));

  /** Logs in, answers the profile, submits and returns the POST body. */
  function loginAndSubmit(details: string): any {
    settle();
    loginWithOtp();
    const forms = openDialogsOf(BusinessEnquiryComponent);
    expect(forms.length).toBe(1);
    const form = forms[0].componentInstance as BusinessEnquiryComponent;
    answerProfile({ firstName: 'Asha', lastName: 'Rao', mobileNo: '9876543210' });
    form.form.details = details;
    form.submit();
    const post = http.expectOne((r) => r.url.endsWith('Business/create-business-enquiry'));
    const body = post.request.body;
    post.flush('');
    settle();
    http.verify();
    return body;
  }

  it('product detail enquiry (.../product/example-product/300): offeringId 300', fakeAsync(() => {
    // The product as GET Business/product/300 returns it (no businessOfferingId).
    const product = { id: 300, businessId: 156, name: 'Example Product' };
    leads.openEnquiry(
      { kind: 'product', record: product, routeId: 300 },
      { businessId: 156, businessName: 'Shop', offeringName: 'Example Product' },
    );
    const body = loginAndSubmit('Is this available in 55 inch?');
    expect(body).toEqual({
      id: 0,
      businessId: 156,
      offeringId: 300,
      userId: 42,
      customerName: 'Asha Rao',
      mobileNo: '9876543210',
      message: 'Is this available in 55 inch?',
      status: 1,
      isRead: false,
      createdOn: jasmine.any(String),
    });
  }));

  it('service detail enquiry (.../service/example-service/182): offeringId 182', fakeAsync(() => {
    // The service as GET Business/services/182 returns it (no businessOfferingId).
    const service = { id: 182, businessId: 188, serviceName: 'Example Service' };
    leads.openEnquiry(
      { kind: 'service', record: service, routeId: 182 },
      { businessId: 188, businessName: 'Alphazed', offeringName: 'Example Service' },
    );
    const body = loginAndSubmit('What is your monthly package?');
    expect(body).toEqual({
      id: 0,
      businessId: 188,
      offeringId: 182,
      userId: 42,
      customerName: 'Asha Rao',
      mobileNo: '9876543210',
      message: 'What is your monthly package?',
      status: 1,
      isRead: false,
      createdOn: jasmine.any(String),
    });
  }));

  it('URL / record mismatch: no login, no form, no request', fakeAsync(() => {
    spyOn(console, 'warn');
    const result = leads.openEnquiry(
      { kind: 'service', record: { id: 183, businessId: 188 }, routeId: 182 },
      { businessId: 188, businessName: 'Alphazed', offeringName: 'Example Service' },
    );
    settle();
    expect(result.opened).toBeFalse();
    expect(result.error).toContain('service');
    expect(dialog.openDialogs.length).toBe(0);
    http.verify();
  }));
});
