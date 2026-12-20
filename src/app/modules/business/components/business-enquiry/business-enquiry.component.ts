import { Component, Inject, OnDestroy } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { Observable, Subscription } from 'rxjs';
import { finalize } from 'rxjs/operators';
import { BusinessService } from '../../service/business.service';
import {
  BusinessLeadDialogData,
  BusinessLeadDialogResult,
  BusinessLeadErrors,
  BusinessLeadField,
  BusinessLeadFormValue,
  BusinessLeadMode,
  LEAD_MESSAGE_MAX_LENGTH,
  LeadSubmitOutcome,
  buildBusinessEnquiryPayload,
  buildBusinessQuoteRequestPayload,
  currentLeadUserId,
  emptyLeadForm,
  leadErrorMessage,
  leadSuccessFallback,
  normalizeLeadMobile,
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
 * Success is shown only after the API answers 2xx (and does not say
 * `success: false`). On failure the entered values are kept so the user can
 * retry. Submissions are blocked while one is in flight.
 */
@Component({
  selector: 'app-business-enquiry',
  templateUrl: './business-enquiry.component.html',
  styleUrls: ['./business-enquiry.component.css'],
})
export class BusinessEnquiryComponent implements OnDestroy {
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
  /** Fields the user has left at least once (errors show after that). */
  private touched = new Set<BusinessLeadField>();
  private submitted = false;
  private sub?: Subscription;

  constructor(
    @Inject(MAT_DIALOG_DATA) public data: BusinessLeadDialogData,
    private dialogRef: MatDialogRef<BusinessEnquiryComponent, BusinessLeadDialogResult>,
    private businessService: BusinessService,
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

  ngOnDestroy(): void {
    this.sub?.unsubscribe();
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

  /** Mobile box: digits only, at most 10 (the +91 prefix is shown separately). */
  onMobileInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    const digits = normalizeLeadMobile(input.value).slice(0, 10);
    if (input.value !== digits) input.value = digits;
    this.form.mobileNo = digits;
    this.onChange();
  }

  submit(): void {
    if (this.submitting || this.sent) return; // no duplicate submissions
    this.submitted = true;
    this.formError = '';
    if (!this.validate()) {
      this.focusFirstError();
      return;
    }

    const ctx = {
      businessId: Number(this.data.businessId),
      userId: currentLeadUserId(this.storage()),
      offeringId: this.data.offeringId ?? null,
    };
    const request$: Observable<LeadSubmitOutcome> = this.isQuote
      ? this.businessService.createBusinessQuoteRequest(
          buildBusinessQuoteRequestPayload(this.form, ctx),
        )
      : this.businessService.createBusinessEnquiry(
          buildBusinessEnquiryPayload(this.form, ctx),
        );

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
    const order: BusinessLeadField[] = [
      'customerName',
      'mobileNo',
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
