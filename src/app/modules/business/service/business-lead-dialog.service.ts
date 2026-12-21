import { Injectable } from '@angular/core';
import { MatDialog, MatDialogRef } from '@angular/material/dialog';
import { MatSnackBarConfig } from '@angular/material/snack-bar';
import { BusinessEnquiryComponent } from '../components/business-enquiry/business-enquiry.component';
import {
  LoginComponent,
  LoginDialogData,
  LoginDialogResult,
} from '../../user/component/login/login.component';
import {
  BusinessLeadDialogData,
  BusinessLeadDialogResult,
  EnquirySubject,
  resolveEnquiryOfferingId,
} from '../model/business-enquiry';
import { LeadCustomerService } from './lead-customer.service';

/** Result of openEnquiry: `error` is a message for the user when nothing opened. */
export interface EnquiryOpenResult {
  opened: boolean;
  error: string;
}

/** Snack bar settings for an enquiry that could not be opened (app convention). */
export const ENQUIRY_ERROR_SNACKBAR: MatSnackBarConfig = {
  duration: 7000,
  horizontalPosition: 'end',
  verticalPosition: 'top',
};

/**
 * Opens the Enquiry / Request a Quote dialog with the same settings from
 * every Business Details page (profile, offering cards, offering, product,
 * service).
 *
 * Both forms need a logged-in user:
 * - Logged in: the form opens straight away.
 * - Not logged in: the existing Claxified login popup (LoginComponent) opens
 *   first, in its "stay on page" mode. The requested form - with the same
 *   business, offering and mode - opens only when the popup closes with a
 *   successful login and the session is really stored. Closing the popup
 *   (or a failed login, which keeps it open) opens nothing.
 * - While a login or a form is already open, further clicks are ignored, so
 *   there is never a second popup.
 */
@Injectable({ providedIn: 'root' })
export class BusinessLeadDialogService {
  private formRef: MatDialogRef<
    BusinessEnquiryComponent,
    BusinessLeadDialogResult
  > | null = null;
  private loginRef: MatDialogRef<LoginComponent, LoginDialogResult> | null =
    null;

  constructor(
    private dialog: MatDialog,
    private customer: LeadCustomerService,
  ) {}

  /**
   * Enquiry about `subject` (the business, a generic offering, a product or
   * a service). `offeringId` is worked out first (resolveEnquiryOfferingId:
   * the item's own id, checked against the detail URL). Only when the item
   * has no valid id, or the URL and the loaded record disagree, nothing
   * opens and `error` says why (the page shows it). Otherwise the usual flow
   * (login gate, form) runs.
   */
  openEnquiry(
    subject: EnquirySubject,
    data: Omit<BusinessLeadDialogData, 'mode' | 'offeringId'>,
  ): EnquiryOpenResult {
    const resolved = resolveEnquiryOfferingId(subject);
    if (!resolved.ok) {
      console.warn(`[Enquiry] Not opened: ${resolved.detail}`);
      return { opened: false, error: resolved.message };
    }
    const opened = this.open({ ...data, mode: 'enquiry', offeringId: resolved.offeringId });
    return { opened, error: '' };
  }

  /**
   * Opens the requested form, behind the login popup when needed.
   * Returns false when nothing was opened (bad business id, or a login /
   * form popup is already showing).
   */
  open(data: BusinessLeadDialogData): boolean {
    const businessId = Number(data?.businessId);
    if (!Number.isFinite(businessId) || businessId <= 0) return false;
    if (this.formRef || this.loginRef || this.loginPopupOpen()) return false;

    // Copy the request now: the caller's objects may change while the user
    // logs in, but the form must open for what was clicked.
    const request: BusinessLeadDialogData = { ...data, businessId };

    if (this.customer.isLoggedIn()) {
      this.openForm(request);
      return true;
    }

    this.loginRef = this.dialog.open<
      LoginComponent,
      LoginDialogData,
      LoginDialogResult
    >(LoginComponent, {
      panelClass: 'login-dialog-container',
      autoFocus: false,
      data: {
        stayOnPage: true,
        reason:
          request.mode === 'quote'
            ? 'Please log in to request a quote. Your form will open right after.'
            : 'Please log in to send your enquiry. Your form will open right after.',
      },
    });
    this.loginRef.afterClosed().subscribe((result) => {
      this.loginRef = null;
      if (result?.loggedIn && this.customer.isLoggedIn()) {
        this.openForm(request);
      }
    });
    return true;
  }

  private openForm(data: BusinessLeadDialogData): void {
    if (this.formRef) return;
    this.formRef = this.dialog.open<
      BusinessEnquiryComponent,
      BusinessLeadDialogData,
      BusinessLeadDialogResult
    >(BusinessEnquiryComponent, {
      data,
      width: '520px',
      maxWidth: '94vw',
      panelClass: 'business-lead-dialog-container',
      autoFocus: 'first-tabbable',
      restoreFocus: true,
      ariaLabel: data.mode === 'quote' ? 'Request a quote' : 'Send an enquiry',
    });
    this.formRef.afterClosed().subscribe(() => {
      this.formRef = null;
    });
  }

  /** A login popup opened elsewhere (e.g. the header) is already showing. */
  private loginPopupOpen(): boolean {
    return this.dialog.openDialogs.some(
      (ref) => ref.componentInstance instanceof LoginComponent,
    );
  }
}
