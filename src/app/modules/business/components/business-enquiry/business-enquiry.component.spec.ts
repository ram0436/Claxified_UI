import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormsModule } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { Subject, of, throwError } from 'rxjs';
import { BusinessService } from '../../service/business.service';
import {
  BusinessLeadDialogData,
  LeadSubmitOutcome,
} from '../../model/business-enquiry';
import { BusinessEnquiryComponent } from './business-enquiry.component';

describe('BusinessEnquiryComponent', () => {
  let fixture: ComponentFixture<BusinessEnquiryComponent>;
  let component: BusinessEnquiryComponent;
  let service: jasmine.SpyObj<BusinessService>;
  let dialogRef: jasmine.SpyObj<MatDialogRef<BusinessEnquiryComponent>>;

  function create(data: BusinessLeadDialogData): void {
    service = jasmine.createSpyObj<BusinessService>('BusinessService', [
      'createBusinessEnquiry',
      'createBusinessQuoteRequest',
    ]);
    dialogRef = jasmine.createSpyObj('MatDialogRef', ['close']);
    TestBed.configureTestingModule({
      imports: [FormsModule],
      declarations: [BusinessEnquiryComponent],
      providers: [
        { provide: MAT_DIALOG_DATA, useValue: data },
        { provide: MatDialogRef, useValue: dialogRef },
        { provide: BusinessService, useValue: service },
      ],
    });
    fixture = TestBed.createComponent(BusinessEnquiryComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  }

  function fillValid(): void {
    component.form.customerName = 'Asha Rao';
    component.form.mobileNo = '9876543210';
    component.form.details = 'Please share your prices for a full check-up.';
  }

  beforeEach(() => localStorage.removeItem('id'));

  it('blocks submission and shows errors when required fields are missing', () => {
    create({ mode: 'enquiry', businessId: 188, businessName: 'CBC Hospital' });
    component.form.details = '';
    component.submit();
    fixture.detectChanges();
    expect(service.createBusinessEnquiry).not.toHaveBeenCalled();
    expect(component.errorFor('customerName')).toBeTruthy();
    expect(component.errorFor('mobileNo')).toBeTruthy();
    expect(component.errorFor('details')).toBeTruthy();
    expect(component.errorFor('email')).toBe('');
    expect(fixture.nativeElement.querySelectorAll('.lead-error').length).toBe(3);
  });

  it('pre-fills the message with the offering name', () => {
    create({ mode: 'enquiry', businessId: 188, businessName: 'CBC', offeringId: 33, offeringName: 'Health Plan' });
    expect(component.form.details).toContain('Health Plan');
  });

  it('submits an enquiry without email and shows the backend message on success', () => {
    create({ mode: 'enquiry', businessId: 188, businessName: 'CBC', offeringId: 33 });
    localStorage.setItem('id', '42');
    service.createBusinessEnquiry.and.returnValue(of({ ok: true, message: 'Enquiry saved' }));
    fillValid();
    component.submit();
    const payload = service.createBusinessEnquiry.calls.mostRecent().args[0];
    expect(payload.businessId).toBe(188);
    expect(payload.offeringId).toBe(33);
    expect(payload.userId).toBe(42);
    expect('email' in payload).toBeFalse();
    expect(component.sent).toBeTrue();
    expect(component.successMessage).toBe('Enquiry saved');
    component.close();
    expect(dialogRef.close).toHaveBeenCalledWith({ sent: true, mode: 'enquiry', message: 'Enquiry saved' });
  });

  it('prevents duplicate submissions while a request is in flight', () => {
    create({ mode: 'enquiry', businessId: 188, businessName: 'CBC' });
    const pending = new Subject<LeadSubmitOutcome>();
    service.createBusinessEnquiry.and.returnValue(pending);
    fillValid();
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
    fillValid();
    component.form.quantity = '5';
    component.submit();
    expect(component.sent).toBeFalse();
    expect(component.formError).toBe('Business not found');
    expect(component.form.customerName).toBe('Asha Rao');
    expect(component.form.quantity).toBe('5');
  });

  it('does not report success when the API answers success:false', () => {
    create({ mode: 'quote', businessId: 188, businessName: 'CBC' });
    service.createBusinessQuoteRequest.and.returnValue(of({ ok: false, message: 'Try later' }));
    fillValid();
    component.submit();
    expect(component.sent).toBeFalse();
    expect(component.formError).toBe('Try later');
  });

  it('sends a quote with optional fields only when they are valid', () => {
    create({ mode: 'quote', businessId: 188, businessName: 'CBC' });
    service.createBusinessQuoteRequest.and.returnValue(of({ ok: true, message: '' }));
    fillValid();
    component.form.expectedBudget = 25000;
    component.form.requiredBy = '2099-01-15';
    component.submit();
    const payload = service.createBusinessQuoteRequest.calls.mostRecent().args[0] as any;
    expect(payload.businessId).toBe(188);
    expect(payload.userId).toBeNull();
    expect(payload.expectedBudget).toBe(25000);
    expect(payload.requiredBy).toBe('2099-01-15T00:00:00');
    expect('quantity' in payload).toBeFalse();
    expect(service.createBusinessEnquiry).not.toHaveBeenCalled();
  });

  it('keeps only digits in the mobile box', () => {
    create({ mode: 'enquiry', businessId: 1, businessName: 'X' });
    const input = document.createElement('input');
    input.value = '98a76-54 32109';
    component.onMobileInput({ target: input } as any);
    expect(component.form.mobileNo).toBe('9876543210');
    expect(input.value).toBe('9876543210');
  });
});
