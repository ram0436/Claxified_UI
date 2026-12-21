import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormsModule } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { Router } from '@angular/router';
import { Observable, Subject, of, throwError } from 'rxjs';
import { BusinessService } from '../../service/business.service';
import { LeadCustomerService } from '../../service/lead-customer.service';
import {
  BusinessLeadDialogData,
  LeadCustomer,
  LeadSubmitOutcome,
} from '../../model/business-enquiry';
import { BusinessEnquiryComponent } from './business-enquiry.component';

describe('BusinessEnquiryComponent', () => {
  let fixture: ComponentFixture<BusinessEnquiryComponent>;
  let component: BusinessEnquiryComponent;
  let service: jasmine.SpyObj<BusinessService>;
  let customers: jasmine.SpyObj<LeadCustomerService>;
  let router: jasmine.SpyObj<Router>;
  let dialogRef: jasmine.SpyObj<MatDialogRef<BusinessEnquiryComponent>>;

  const ASHA: LeadCustomer = {
    userId: 42,
    name: 'Asha Rao',
    mobileNo: '9876543210',
    email: '',
    missing: [],
  };

  function create(
    data: BusinessLeadDialogData,
    customer$: Observable<LeadCustomer> = of(ASHA),
  ): void {
    service = jasmine.createSpyObj<BusinessService>('BusinessService', [
      'createBusinessEnquiry',
      'createBusinessQuoteRequest',
    ]);
    customers = jasmine.createSpyObj<LeadCustomerService>('LeadCustomerService', [
      'isLoggedIn',
      'loadCustomer',
    ]);
    customers.isLoggedIn.and.returnValue(true);
    customers.loadCustomer.and.returnValue(customer$);
    router = jasmine.createSpyObj<Router>('Router', ['navigate']);
    dialogRef = jasmine.createSpyObj('MatDialogRef', ['close']);
    TestBed.configureTestingModule({
      imports: [FormsModule],
      declarations: [BusinessEnquiryComponent],
      providers: [
        { provide: MAT_DIALOG_DATA, useValue: data },
        { provide: MatDialogRef, useValue: dialogRef },
        { provide: BusinessService, useValue: service },
        { provide: LeadCustomerService, useValue: customers },
        { provide: Router, useValue: router },
      ],
    });
    fixture = TestBed.createComponent(BusinessEnquiryComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  }

  function input(name: string): HTMLInputElement {
    return fixture.nativeElement.querySelector(`input[name="${name}"]`);
  }

  beforeEach(() => localStorage.setItem('id', '42'));
  afterEach(() => localStorage.removeItem('id'));

  it('fills name and mobile from the logged-in profile as read-only fields', () => {
    create({ mode: 'enquiry', businessId: 188, businessName: 'CBC' });
    expect(component.form.customerName).toBe('Asha Rao');
    expect(component.form.mobileNo).toBe('9876543210');
    expect(input('customerName').readOnly).toBeTrue();
    expect(input('mobileNo').readOnly).toBeTrue();
    expect(input('customerName').value).toBe('Asha Rao');
    expect(input('mobileNo').value).toBe('9876543210');
    // Email stays editable.
    expect(input('email').readOnly).toBeFalse();
    expect(component.canSubmit).toBeTrue();
  });

  it('pre-fills the editable email from the profile', () => {
    create(
      { mode: 'enquiry', businessId: 188, businessName: 'CBC' },
      of({ ...ASHA, email: 'asha@example.com' }),
    );
    expect(component.form.email).toBe('asha@example.com');
  });

  it('blocks submission and links to the profile when name or mobile is missing', () => {
    create(
      { mode: 'enquiry', businessId: 188, businessName: 'CBC' },
      of({ ...ASHA, mobileNo: '', missing: ['mobileNo'] }),
    );
    component.form.details = 'Please share your prices for a full check-up.';
    component.submit();
    fixture.detectChanges();
    expect(service.createBusinessEnquiry).not.toHaveBeenCalled();
    expect(component.canSubmit).toBeFalse();
    expect(component.profileMessage).toContain('mobile number');
    const submit: HTMLButtonElement = fixture.nativeElement.querySelector('button[type="submit"]');
    expect(submit.disabled).toBeTrue();
    component.completeProfile();
    expect(dialogRef.close).toHaveBeenCalled();
    expect(router.navigate).toHaveBeenCalledWith(['/my-claxified/settings']);
  });

  it('shows a retry when the profile cannot be loaded, and does not submit', () => {
    create(
      { mode: 'enquiry', businessId: 188, businessName: 'CBC' },
      throwError(() => ({ status: 0 })),
    );
    expect(component.profileError).toBeTruthy();
    expect(component.canSubmit).toBeFalse();
    component.form.details = 'Please share your prices for a full check-up.';
    component.submit();
    expect(service.createBusinessEnquiry).not.toHaveBeenCalled();
    customers.loadCustomer.and.returnValue(of(ASHA));
    component.loadCustomer();
    expect(component.canSubmit).toBeTrue();
  });

  it('blocks submission and shows the message error when the message is missing', () => {
    create({ mode: 'enquiry', businessId: 188, businessName: 'CBC Hospital' });
    component.form.details = '';
    component.submit();
    fixture.detectChanges();
    expect(service.createBusinessEnquiry).not.toHaveBeenCalled();
    expect(component.errorFor('details')).toBeTruthy();
    expect(component.errorFor('email')).toBe('');
    expect(fixture.nativeElement.querySelectorAll('.lead-error').length).toBe(1);
  });

  it('pre-fills the message with the offering name', () => {
    create({ mode: 'enquiry', businessId: 188, businessName: 'CBC', offeringId: 33, offeringName: 'Health Plan' });
    expect(component.form.details).toContain('Health Plan');
  });

  it('sends businessId, offeringId, the logged-in userId and profile details', () => {
    create({ mode: 'enquiry', businessId: 188, businessName: 'CBC', offeringId: 33 });
    service.createBusinessEnquiry.and.returnValue(of({ ok: true, message: 'Enquiry saved' }));
    component.form.details = 'Please share your prices for a full check-up.';
    component.submit();
    const payload = service.createBusinessEnquiry.calls.mostRecent().args[0];
    expect(payload.businessId).toBe(188);
    expect(payload.offeringId).toBe(33);
    expect(payload.userId).toBe(42);
    expect(payload.customerName).toBe('Asha Rao');
    expect(payload.mobileNo).toBe('9876543210');
    expect('email' in payload).toBeFalse();
    expect(component.sent).toBeTrue();
    expect(component.successMessage).toBe('Enquiry saved');
    component.close();
    expect(dialogRef.close).toHaveBeenCalledWith({ sent: true, mode: 'enquiry', message: 'Enquiry saved' });
  });

  it('cannot send values typed over the read-only profile fields', () => {
    create({ mode: 'enquiry', businessId: 188, businessName: 'CBC' });
    service.createBusinessEnquiry.and.returnValue(of({ ok: true, message: '' }));
    component.form.customerName = 'Someone Else';
    component.form.mobileNo = '9000000000';
    component.form.details = 'Please share your prices for a full check-up.';
    component.submit();
    const payload = service.createBusinessEnquiry.calls.mostRecent().args[0];
    expect(payload.customerName).toBe('Asha Rao');
    expect(payload.mobileNo).toBe('9876543210');
  });

  it('refuses to submit when the session changed to another user', () => {
    create({ mode: 'enquiry', businessId: 188, businessName: 'CBC' });
    localStorage.setItem('id', '77');
    component.form.details = 'Please share your prices for a full check-up.';
    component.submit();
    expect(service.createBusinessEnquiry).not.toHaveBeenCalled();
    expect(component.formError).toContain('login has changed');
  });

  it('prevents duplicate submissions while a request is in flight', () => {
    create({ mode: 'enquiry', businessId: 188, businessName: 'CBC' });
    const pending = new Subject<LeadSubmitOutcome>();
    service.createBusinessEnquiry.and.returnValue(pending);
    component.form.details = 'Please share your prices for a full check-up.';
    component.submit();
    component.submit();
    expect(service.createBusinessEnquiry).toHaveBeenCalledTimes(1);
    expect(component.submitting).toBeTrue();
    component.close(); // ignored while sending
    expect(dialogRef.close).not.toHaveBeenCalled();
    pending.next({ ok: true, message: '' });
    pending.complete();
    expect(component.submitting).toBeFalse();
    expect(component.successMessage).toContain('CBC');
  });

  it('keeps the entered data and shows the error when the API fails', () => {
    create({ mode: 'quote', businessId: 188, businessName: 'CBC' });
    service.createBusinessQuoteRequest.and.returnValue(
      throwError(() => ({ status: 400, error: { message: 'Business not found' } })),
    );
    component.form.details = 'Need 5 units of the standard model.';
    component.form.quantity = '5';
    component.submit();
    expect(component.sent).toBeFalse();
    expect(component.formError).toBe('Business not found');
    expect(component.form.details).toBe('Need 5 units of the standard model.');
    expect(component.form.quantity).toBe('5');
  });

  it('does not report success when the API answers success:false', () => {
    create({ mode: 'quote', businessId: 188, businessName: 'CBC' });
    service.createBusinessQuoteRequest.and.returnValue(of({ ok: false, message: 'Try later' }));
    component.form.details = 'Need 5 units of the standard model.';
    component.submit();
    expect(component.sent).toBeFalse();
    expect(component.formError).toBe('Try later');
  });

  it('sends a quote with the logged-in user and optional fields only when valid', () => {
    create({ mode: 'quote', businessId: 188, businessName: 'CBC' });
    service.createBusinessQuoteRequest.and.returnValue(of({ ok: true, message: '' }));
    component.form.details = 'Need 5 units of the standard model.';
    component.form.expectedBudget = 25000;
    component.form.requiredBy = '2099-01-15';
    component.submit();
    const payload = service.createBusinessQuoteRequest.calls.mostRecent().args[0] as any;
    expect(payload.businessId).toBe(188);
    expect(payload.userId).toBe(42);
    expect(payload.customerName).toBe('Asha Rao');
    expect(payload.mobileNo).toBe('9876543210');
    expect(payload.expectedBudget).toBe(25000);
    expect(payload.requiredBy).toBe('2099-01-15T00:00:00');
    expect('quantity' in payload).toBeFalse();
    expect(service.createBusinessEnquiry).not.toHaveBeenCalled();
  });
});
