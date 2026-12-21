import { Component, Inject, OnDestroy, OnInit } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { Router } from '@angular/router';
import { Observable, Subscription } from 'rxjs';
import { finalize } from 'rxjs/operators';
import { BusinessService } from '../../service/business.service';
import { LeadCustomerService } from '../../service/lead-customer.service';
import {
  BusinessLeadDialogData,
  BusinessLeadDialogResult,
  BusinessLeadErrors,
  BusinessLeadField,
  BusinessLeadFormValue,
  BusinessLeadMode,
  LEAD_MESSAGE_MAX_LENGTH,
  LeadCustomer,
  LeadSubmitOutcome,
  buildBusinessEnquiryPayload,
  buildBusinessQuoteRequestPayload,
  currentLeadUserId,
  emptyLeadForm,
  leadErrorMessage,
  leadSuccessFallback,
  missingProfileMessage,
  normalizeLeadText,
  todayIsoDate,
  validateLeadForm,
} from '../../model/business-enquiry';

/**
 * Compact Enquiry / Request a Quote dialog for Business Details pages.
 *
 * One component, two modes sharing the contact fields; each mode builds its
 * own payload and calls its own endpoint:
 *   enquiry -> POST Business/create-business-enquiry
 *   quote   -> POST Business/create-business-quote-request
 *
 * The dialog is opened only for a logged-in user (BusinessLeadDialogService
 * shows the login popup first). Name and mobile number are read from that
 * user's Claxified profile and are read-only; `userId` is the logged-in
 * user's id. When the profile lacks a name or a valid mobile number the form
 * says so and links to My Claxified Settings instead of sending empty values.
 *
 * Success is shown only after the API answers 2xx (and does not say
 * `success: false`). On failure the entered values are kept so the user can
 * retry. Submissions are blocked while one is in flight.
 */
@Component({
  selector: 'app-business-enquiry',
  templateUrl: './business-enquiry.component.html',
  styleUrls: ['./business-enquiry.component.css'],
})
export class BusinessEnquiryComponent implements OnInit, OnDestroy {
  readonly mode: BusinessLeadMode;
  readonly businessName: string;
  readonly offeringName: string;
  readonly today = todayIsoDate();
  readonly messageMax = LEAD_MESSAGE_MAX_LENGTH;
  readonly idPrefix = `lead-${Math.random().toString(36).slice(2, 8)}`;

  form: BusinessLeadFormValue = emptyLeadForm();
  errors: BusinessLeadErrors = {};
  /** Backend / network error shown above the buttons. */
  formError = '';
  submitting = false;
  sent = false;
  successMessage = '';
  /** The logged-in customer (name / mobile / user id), once loaded. */
  customer: LeadCustomer | null = null;
  profileLoading = false;
  /** Loading the profile failed (network / server). */
  profileError = '';
  /** The profile lacks the name and / or a valid mobile number. */
  profileMessage = '';
  /** Fields the user has left at least once (errors show after that). */
  private touched = new Set<BusinessLeadField>();
  private submitted = false;
  private sub?: Subscription;
  private profileSub?: Subscription;

  constructor(
    @Inject(MAT_DIALOG_DATA) public data: BusinessLeadDialogData,
    private dialogRef: MatDialogRef<BusinessEnquiryComponent, BusinessLeadDialogResult>,
    private businessService: BusinessService,
    private customerService: LeadCustomerService,
    private router: Router,
  ) {
    this.mode = data.mode === 'quote' ? 'quote' : 'enquiry';
    this.businessName = normalizeLeadText(data.businessName);
    this.offeringName = normalizeLeadText(data.offeringName);
    if (this.mode === 'enquiry' && this.offeringName) {
      // A starting point the user can edit; it tells the business what the
      // enquiry is about even when there is no offering id to send.
      this.form.details = `Hi, I'm interested in "${this.offeringName}". Please share more details.`;
    }
  }

  ngOnInit(): void {
    this.loadCustomer();
  }

  ngOnDestroy(): void {
    this.sub?.unsubscribe();
    this.profileSub?.unsubscribe();
  }

  /** Reads the logged-in user's profile and fills name / mobile (/ email). */
  loadCustomer(): void {
    this.profileSub?.unsubscribe();
    this.profileError = '';
    this.profileMessage = '';
    if (!this.customerService.isLoggedIn()) {
      this.customer = null;
      this.profileError = 'Your login has expired. Please close this form and log in again.';
      return;
    }
    this.profileLoading = true;
    this.profileSub = this.customerService
      .loadCustomer()
      .pipe(finalize(() => (this.profileLoading = false)))
      .subscribe({
        next: (customer) => {
          this.customer = customer;
          this.form.customerName = customer.name;
          this.form.mobileNo = customer.mobileNo;
          // Email stays editable; the profile's email is only a starting point.
          if (!String(this.form.email || '').trim() && customer.email) {
            this.form.email = customer.email;
          }
          this.profileMessage = missingProfileMessage(customer.missing);
        },
        error: () => {
          this.customer = null;
          this.profileError =
            "We couldn't load your profile details. Please check your connection and try again.";
        },
      });
  }

  /** True once the profile is loaded and has a name and mobile number. */
  get canSubmit(): boolean {
    return (
      !!this.customer &&
      !this.profileLoading &&
      !this.profileError &&
      this.customer.missing.length === 0
    );
  }

  /** Opens My Claxified Settings, where name and mobile number are edited. */
  completeProfile(): void {
    if (this.submitting) return;
    this.dialogRef.close();
    this.router.navigate(['/my-claxified/settings']);
  }

  get isQuote(): boolean {
    return this.mode === 'quote';
  }

  get title(): string {
    return this.isQuote ? 'Request a Quote' : 'Send an Enquiry';
  }

  get submitLabel(): string {
    if (this.submitting) return 'Sending…';
    return this.isQuote ? 'Request Quote' : 'Submit Enquiry';
  }

  get detailsLength(): number {
    return (this.form.details || '').length;
  }

  /** Error for a field, once it was touched or the form was submitted. */
  errorFor(field: BusinessLeadField): string {
    if (!this.submitted && !this.touched.has(field)) return '';
    return this.errors[field] || '';
  }

  fieldId(field: string): string {
    return `${this.idPrefix}-${field}`;
  }

  onBlur(field: BusinessLeadField): void {
    this.touched.add(field);
    this.validate();
  }

  onChange(): void {
    this.formError = '';
    if (this.submitted || this.touched.size) this.validate();
  }

  submit(): void {
    if (this.submitting || this.sent) return; // no duplicate submissions
    this.submitted = true;
    this.formError = '';

    // Name / mobile / user id must come from the logged-in profile: never
    // send empty or typed-in values.
    const customer = this.customer;
    if (!customer || !this.canSubmit) {
      this.formError =
        this.profileMessage ||
        this.profileError ||
        'Please wait while we load your profile details.';
      return;
    }
    // The session must still be the one the profile was loaded for.
    const sessionUserId = currentLeadUserId(this.storage());
    if (!this.customerService.isLoggedIn() || sessionUserId !== customer.userId) {
      this.formError = 'Your login has changed. Please close this form and try again.';
      return;
    }
    this.form.customerName = customer.name;
    this.form.mobileNo = customer.mobileNo;

    if (!this.validate()) {
      this.focusFirstError();
      return;
    }

    const ctx = {
      businessId: Number(this.data.businessId),
      userId: customer.userId,
      offeringId: this.data.offeringId ?? null,
    };
    let request$: Observable<LeadSubmitOutcome>;
    if (this.isQuote) {
      const payload = buildBusinessQuoteRequestPayload(this.form, ctx);
      request$ = this.businessService.createBusinessQuoteRequest(payload);
    } else {
      const payload = buildBusinessEnquiryPayload(this.form, ctx);
      request$ = this.businessService.createBusinessEnquiry(payload);
    }

    this.submitting = true;
    this.dialogRef.disableClose = true;
    this.sub = request$
      .pipe(
        finalize(() => {
          this.submitting = false;
          this.dialogRef.disableClose = false;
        }),
      )
      .subscribe({
        next: (outcome) => {
          if (!outcome.ok) {
            this.formError = outcome.message || leadErrorMessage(null, this.mode);
            return;
          }
          this.sent = true;
          this.successMessage =
            outcome.message || leadSuccessFallback(this.mode, this.businessName);
        },
        error: (err) => {
          this.formError = leadErrorMessage(err, this.mode);
        },
      });
  }

  close(): void {
    if (this.submitting) return;
    this.dialogRef.close(
      this.sent
        ? { sent: true, mode: this.mode, message: this.successMessage }
        : undefined,
    );
  }

  private validate(): boolean {
    this.errors = validateLeadForm(this.mode, this.form, this.today);
    return Object.keys(this.errors).length === 0;
  }

  private focusFirstError(): void {
    // Name and mobile are read-only (profile), so focus starts at email.
    const order: BusinessLeadField[] = [
      'email',
      'details',
      'quantity',
      'expectedBudget',
      'requiredBy',
    ];
    const first = order.find((f) => this.errors[f]);
    if (!first) return;
    setTimeout(() => document.getElementById(this.fieldId(first))?.focus());
  }

  private storage(): Storage | null {
    try {
      return localStorage;
    } catch {
      return null;
    }
  }
}
