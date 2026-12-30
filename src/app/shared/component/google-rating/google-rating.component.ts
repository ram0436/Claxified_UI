import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  BusinessGooglePlaceDto,
  GoogleRating,
  readGoogleRating,
} from 'src/app/modules/business/model/google-place';
import { GoogleStarsComponent } from './google-stars.component';

/**
 * One-line Google rating of a business listing card, from the `googlePlace`
 * already returned by Business/List. Renders nothing without a real rating.
 */
@Component({
  selector: 'app-google-rating',
  standalone: true,
  imports: [CommonModule, GoogleStarsComponent],
  template: `
    <span
      class="google-rating"
      *ngIf="rating as r"
      role="img"
      title="Google Rating"
      [attr.aria-label]="
        'Google rating: ' +
        (r.rating | number: '1.1-1') +
        ' out of 5 from ' +
        (r.ratingCount | number) +
        (r.ratingCount === 1 ? ' rating' : ' ratings')
      "
    >
      <img class="icon" src="assets/google-g.svg" alt="" />
      <strong>{{ r.rating | number: '1.1-1' }}</strong>
      <app-google-stars [rating]="r.rating"></app-google-stars>
      <span class="count">({{ r.ratingCount | number }})</span>
    </span>
  `,
  styles: [
    `
      :host {
        --google-star: 12px;
        display: block;
        min-width: 0;
      }
      .google-rating {
        display: flex;
        align-items: center;
        gap: 4px;
        font-size: 11px;
        line-height: 16px;
        white-space: nowrap;
      }
      /* Outranks the global ".business-card img" rule of the listing pages. */
      .google-rating .icon {
        width: 13px;
        height: 13px;
        background: none;
        flex-shrink: 0;
      }
      strong {
        font-weight: 700;
      }
    `,
  ],
})
export class GoogleRatingComponent {
  rating: GoogleRating | null = null;

  @Input() set place(value: BusinessGooglePlaceDto | null | undefined) {
    this.rating = readGoogleRating(value);
  }
}
