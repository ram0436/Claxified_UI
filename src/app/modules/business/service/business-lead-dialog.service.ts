import { Injectable } from '@angular/core';
import { MatDialog, MatDialogRef } from '@angular/material/dialog';
import { BusinessEnquiryComponent } from '../components/business-enquiry/business-enquiry.component';
import {
  BusinessLeadDialogData,
  BusinessLeadDialogResult,
} from '../model/business-enquiry';

/**
 * Opens the Enquiry / Request a Quote dialog with the same settings from
 * every Business Details page (profile, offering, product, service).
 */
@Injectable({ providedIn: 'root' })
export class BusinessLeadDialogService {
  constructor(private dialog: MatDialog) {}

  open(
    data: BusinessLeadDialogData,
  ): MatDialogRef<BusinessEnquiryComponent, BusinessLeadDialogResult> | null {
    const businessId = Number(data?.businessId);
    if (!Number.isFinite(businessId) || businessId <= 0) return null;
    return this.dialog.open<
      BusinessEnquiryComponent,
      BusinessLeadDialogData,
      BusinessLeadDialogResult
    >(BusinessEnquiryComponent, {
      data: { ...data, businessId },
      width: '520px',
      maxWidth: '94vw',
      panelClass: 'business-lead-dialog-container',
      autoFocus: 'first-tabbable',
      restoreFocus: true,
      ariaLabel: data.mode === 'quote' ? 'Request a quote' : 'Send an enquiry',
    });
  }
}
