import { Injectable } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Router } from '@angular/router';
import {
  DeleteOfferingData,
  DeleteOfferingDialogComponent,
} from '../components/delete-offering-dialog/delete-offering-dialog.component';
import { BusinessViewDto } from '../model/Business';
import { buildBusinessCommands } from '../utils/business-url.util';

/** "Delete" of the product, service and offering detail pages (owner only). */
@Injectable({ providedIn: 'root' })
export class OfferingDeleteService {
  constructor(
    private dialog: MatDialog,
    private snackBar: MatSnackBar,
    private router: Router,
  ) {}

  /** Asks, deletes, then replaces the deleted item's page by the profile. */
  open(business: BusinessViewDto, item: Omit<DeleteOfferingData, 'businessId'>): void {
    this.dialog
      .open<DeleteOfferingDialogComponent, DeleteOfferingData, boolean>(
        DeleteOfferingDialogComponent,
        {
          data: { ...item, businessId: Number(business.id) },
          width: '380px',
          maxWidth: '90vw',
          panelClass: 'delete-offering-dialog-container', // centred in styles.css
          role: 'alertdialog',
          ariaLabel: `Delete ${item.name}`,
        },
      )
      .afterClosed()
      .subscribe((deleted) => {
        if (!deleted) return;
        this.snackBar.open(`${item.typeLabel} deleted`, 'Close', {
          duration: 4000,
          horizontalPosition: 'end',
          verticalPosition: 'top',
        });
        this.router.navigate(buildBusinessCommands(business as any) ?? ['/business'], {
          replaceUrl: true,
        });
      });
  }
}
