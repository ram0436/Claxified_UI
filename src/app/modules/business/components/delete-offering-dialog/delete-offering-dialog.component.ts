import { Component, Inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { BusinessService } from '../../service/business.service';

export interface DeleteOfferingData {
  businessId: number;
  /** Id of the record itself: product id, service id or BusinessOffering id. */
  offeringId: number;
  name: string;
  /** "Product", "Service", "Course"... */
  typeLabel: string;
}

/** Confirmation and DELETE request; closes with true once deleted. */
@Component({
  selector: 'app-delete-offering-dialog',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './delete-offering-dialog.component.html',
  styleUrls: ['./delete-offering-dialog.component.css'],
})
export class DeleteOfferingDialogComponent {
  deleting = false;
  error = '';

  constructor(
    @Inject(MAT_DIALOG_DATA) public data: DeleteOfferingData,
    private ref: MatDialogRef<DeleteOfferingDialogComponent, boolean>,
    private businessService: BusinessService,
  ) {}

  cancel(): void {
    if (!this.deleting) this.ref.close(false);
  }

  confirm(): void {
    if (this.deleting) return;
    this.deleting = true;
    this.error = '';
    this.ref.disableClose = true;
    this.businessService
      .deleteBusinessOffering(this.data.businessId, this.data.offeringId)
      .subscribe({
        next: () => this.ref.close(true),
        error: () => {
          this.deleting = false;
          this.ref.disableClose = false;
          this.error = `The ${this.data.typeLabel.toLowerCase()} could not be deleted. Please try again.`;
        },
      });
  }
}
