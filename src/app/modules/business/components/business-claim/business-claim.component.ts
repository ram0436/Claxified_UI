import {
  Component,
  ElementRef,
  Inject,
  OnDestroy,
  OnInit,
  QueryList,
  ViewChildren,
} from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { Subscription } from 'rxjs';
import { filter, finalize } from 'rxjs/operators';
import { UserService } from 'src/app/modules/user/service/user.service';
import { BusinessService } from '../../service/business.service';
import {
  BusinessClaimDialogData,
  BusinessClaimDialogResult,
  BusinessClaimResponse,
  CLAIM_FALLBACK_ERROR,
  CLAIM_OTP_LENGTH,
  CLAIM_RESEND_SECONDS,
  claimErrorMessage,
  isValidClaimMobile,
  isValidClaimName,
  isValidClaimOtp,
  normalizeClaimMobile,
  normalizeClaimName,
  otpSendErrorMessage,
} from '../../model/business-claim';

/** details: name + mobile. otp: OTP sent, enter it. success: claim confirmed. */
export type ClaimStep = 'details' | 'otp' | 'success';

/**
 * Claim This Business dialog, opened from the Business Profile.
 *
 * 1. The user enters their mobile number and name (business name is fixed).
 * 2. "Verify Mobile Number" sends an OTP with the existing Auth/SendLoginOTP
 *    endpoint (the one Business Login uses). The OTP section appears only
 *    after that request succeeds.
 * 3. "Claim Business" posts Business/business-claim with the business id,
 *    mobile number, OTP and name. The backend verifies the OTP and the
 *    number; its own success or error message is shown.
 *
 * The dialog is opened with disableClose: the backdrop, Escape and the close
 * button all go through requestClose(), which asks before discarding entered
 * details. The OTP is never logged or stored.
 */
@Component({
  selector: 'app-business-claim',
  templateUrl: './business-claim.component.html',
  styleUrls: [
    // Same visual language as Business Login (fields, +91, OTP boxes, buttons).
    '../business-login/business-login.component.css',
    './business-claim.component.css',
  ],
})
export class BusinessClaimComponent implements OnInit, OnDestroy {
  readonly otpLength = CLAIM_OTP_LENGTH;
  readonly businessId: number;
  readonly businessName: string;

  step: ClaimStep = 'details';
  mobile = '';
  name = '';
  otpDigits: string[] = new Array(CLAIM_OTP_LENGTH).fill('');

  mobileError = '';
  nameError = '';
  otpError = '';
  /** Backend / request error shown above the action button. */
  formError = '';
  otpSentMessage = '';
  successMessage = '';

  sendingOtp = false;
  claiming = false;
  resendIn = 0;
  confirmDiscard = false;

  @ViewChildren('otpBox') otpBoxes!: QueryList<ElementRef<HTMLInputElement>>;

  private resendTimer: ReturnType<typeof setInterval> | null = null;
  private subs = new Subscription();

  constructor(
    @Inject(MAT_DIALOG_DATA) data: BusinessClaimDialogData,
    private dialogRef: MatDialogRef<BusinessClaimComponent, BusinessClaimDialogResult>,
    private userService: UserService,
    private businessService: BusinessService,
    private host: ElementRef<HTMLElement>,
  ) {
    this.businessId = Number(data?.businessId) || 0;
    this.businessName = String(data?.businessName ?? '').trim();
  }

  ngOnInit(): void {
    this.subs.add(this.dialogRef.backdropClick().subscribe(() => this.requestClose()));
    this.subs.add(
      this.dialogRef
        .keydownEvents()
        .pipe(filter((e) => e.key === 'Escape'))
        .subscribe((e) => {
          e.preventDefault();
          this.requestClose();
        }),
    );
  }

  ngOnDestroy(): void {
    this.stopResendTimer();
    this.subs.unsubscribe();
  }

  get otp(): string {
    return this.otpDigits.join('');
  }

  /** Anything the user would lose by closing. */
  get hasUnsavedInput(): boolean {
    return this.step === 'otp' || !!this.mobile.trim() || !!this.name.trim();
  }

  // ---------- Step 1: details ----------

  onMobileInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    const digits = normalizeClaimMobile(input.value).slice(0, 10);
    input.value = digits;
    this.mobile = digits;
    this.mobileError = '';
    this.formError = '';
  }

  onNameInput(event: Event): void {
    this.name = (event.target as HTMLInputElement).value;
    this.nameError = '';
    this.formError = '';
  }

  /** Validates the details and sends the OTP. */
  verifyMobile(): void {
    // resendIn > 0: an OTP was sent moments ago (cooldown, as in Business Login).
    if (this.sendingOtp || this.step !== 'details' || this.resendIn > 0) return;
    this.formError = '';
    this.name = normalizeClaimName(this.name);
    this.mobileError = !this.mobile
      ? 'Please enter your mobile number.'
      : isValidClaimMobile(this.mobile)
        ? ''
        : 'Please enter a valid 10-digit mobile number.';
    this.nameError = !this.name
      ? 'Please enter your name.'
      : isValidClaimName(this.name)
        ? ''
        : 'Your name should have at least 2 characters.';
    if (!this.businessId) {
      this.formError = "This business couldn't be identified. Please reload the page.";
      return;
    }
    if (this.mobileError || this.nameError) return;
    this.sendOtp(false);
  }

  /**
   * Back from the OTP step to correct the number or name. The resend
   * cooldown keeps running, so this is not a way around it.
   */
  changeDetails(): void {
    if (this.claiming) return;
    this.step = 'details';
    this.clearOtp();
    this.otpError = '';
    this.formError = '';
    this.otpSentMessage = '';
  }

  // ---------- Step 2: OTP ----------

  resendOtp(): void {
    if (this.resendIn > 0 || this.sendingOtp || this.claiming) return;
    this.sendOtp(true);
  }

  claim(): void {
    if (this.claiming || this.step !== 'otp') return;
    this.formError = '';
    if (!isValidClaimOtp(this.otp)) {
      this.otpError = `Please enter the ${this.otpLength}-digit OTP.`;
      this.focusOtpBox(this.otpDigits.findIndex((d) => !d));
      return;
    }
    this.claiming = true;
    this.businessService
      .claimBusiness({
        businessId: this.businessId,
        mobileNo: this.mobile,
        otp: this.otp,
        name: this.name,
      })
      .pipe(finalize(() => (this.claiming = false)))
      .subscribe({
        next: (res: BusinessClaimResponse) => {
          if (res?.success === true) {
            this.stopResendTimer();
            this.clearOtp();
            this.successMessage = (res.message || '').trim() || 'Business claimed successfully';
            this.step = 'success';
          } else {
            this.showFormError((res?.message || '').trim() || CLAIM_FALLBACK_ERROR);
          }
        },
        error: (err) => this.showFormError(claimErrorMessage(err)),
      });
  }

  /**
   * Each box keeps one digit. Boxes accept two characters so that typing into
   * a filled box works: the digit just typed (left of the caret) replaces the
   * old one.
   */
  onOtpInput(event: Event, index: number): void {
    const input = event.target as HTMLInputElement;
    const value = input.value;
    const caret = input.selectionStart ?? value.length;
    const typed = value.charAt(caret - 1);
    const digit = /\d/.test(typed) ? typed : value.replace(/\D/g, '').slice(-1);
    input.value = digit;
    this.otpDigits[index] = digit;
    this.otpError = '';
    this.formError = '';
    if (digit && index < this.otpLength - 1) this.focusOtpBox(index + 1);
  }

  onOtpKeydown(event: KeyboardEvent, index: number): void {
    const input = event.target as HTMLInputElement;
    if (event.key === 'Backspace' && !input.value && index > 0) {
      this.focusOtpBox(index - 1);
    } else if (event.key === 'ArrowLeft' && index > 0) {
      this.focusOtpBox(index - 1);
    } else if (event.key === 'ArrowRight' && index < this.otpLength - 1) {
      this.focusOtpBox(index + 1);
    }
  }

  onOtpPaste(event: ClipboardEvent): void {
    event.preventDefault();
    const text = (event.clipboardData?.getData('text') || '')
      .replace(/\D/g, '')
      .slice(0, this.otpLength);
    if (!text) return;
    this.otpDigits = this.otpDigits.map((_, i) => text[i] || '');
    this.otpError = '';
    this.formError = '';
    this.focusOtpBox(Math.min(text.length, this.otpLength - 1));
  }

  trackByIndex(index: number): number {
    return index;
  }

  // ---------- Closing ----------

  /**
   * Close button, backdrop and Escape. With entered details this only shows
   * the discard confirmation; just its Discard button closes the dialog, so
   * repeated clicks or key presses never lose the form.
   */
  requestClose(): void {
    if (this.step === 'success') {
      this.done();
      return;
    }
    if (this.claiming) return; // the result of the request would be lost
    if (this.hasUnsavedInput) {
      this.confirmDiscard = true;
      return;
    }
    this.dialogRef.close();
  }

  keepEditing(): void {
    this.confirmDiscard = false;
  }

  discard(): void {
    this.dialogRef.close();
  }

  done(): void {
    this.dialogRef.close({ claimed: true, message: this.successMessage });
  }

  // ---------- Internals ----------

  private sendOtp(isResend: boolean): void {
    this.sendingOtp = true;
    this.formError = '';
    this.otpSentMessage = '';
    this.userService
      .sendLoginOTP(this.mobile, '0.0.0.0', new Date().toISOString())
      .pipe(finalize(() => (this.sendingOtp = false)))
      .subscribe({
        next: () => {
          this.clearOtp();
          this.otpError = '';
          this.step = 'otp';
          this.otpSentMessage = isResend
            ? `A new OTP has been sent to +91 ${this.mobile}.`
            : `OTP has been sent to +91 ${this.mobile}.`;
          this.startResendTimer();
          this.focusOtpBox(0);
        },
        error: (err) => this.showFormError(otpSendErrorMessage(err)),
      });
  }

  /** Shows a request error and scrolls it into view (the form can be taller than the dialog). */
  private showFormError(message: string): void {
    this.formError = message;
    setTimeout(() =>
      this.host.nativeElement
        .querySelector('.claim-error')
        ?.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' }),
    );
  }

  private startResendTimer(): void {
    this.stopResendTimer();
    this.resendIn = CLAIM_RESEND_SECONDS;
    this.resendTimer = setInterval(() => {
      this.resendIn = Math.max(0, this.resendIn - 1);
      if (this.resendIn === 0) this.stopResendTimer();
    }, 1000);
  }

  private stopResendTimer(): void {
    if (this.resendTimer) clearInterval(this.resendTimer);
    this.resendTimer = null;
  }

  private clearOtp(): void {
    this.otpDigits = new Array(this.otpLength).fill('');
  }

  private focusOtpBox(index: number): void {
    if (index < 0) return;
    setTimeout(() => this.otpBoxes?.get(index)?.nativeElement.focus());
  }
}
