import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Observable, catchError, of } from 'rxjs';
import { GoogleStarsComponent } from 'src/app/shared/component/google-rating/google-stars.component';
import { BusinessViewDto } from '../../model/Business';
import { GoogleRating, readGoogleRating } from '../../model/google-place';
import { BusinessService } from '../../service/business.service';

/**
 * Google rating of the business that owns a product / service / offering, in
 * the style of the business profile's rating card. Uses the rating stored by
 * Claxified (never Google directly) and renders nothing when there is none.
 */
@Component({
  selector: 'app-offering-google-rating',
  standalone: true,
  imports: [CommonModule, GoogleStarsComponent],
  template: `
    <div
      class="google-card"
      *ngIf="rating$ | async as google"
      role="img"
      [attr.aria-label]="
        'Google rating of ' +
        businessName +
        ': ' +
        (google.rating | number: '1.1-1') +
        ' out of 5 from ' +
        (google.ratingCount | number) +
        (google.ratingCount === 1 ? ' rating' : ' ratings')
      "
    >
      <img class="logo" src="assets/google-g.svg" alt="" />
      <div>
        <span class="rating-label">Google Rating</span>
        <span class="score">
          <strong>{{ google.rating | number: '1.1-1' }}</strong>
          <app-google-stars [rating]="google.rating"></app-google-stars>
          <span class="count"
            >({{ google.ratingCount | number }} rating{{
              google.ratingCount === 1 ? '' : 's'
            }})</span
          >
        </span>
      </div>
    </div>
  `,
  styles: [
    `
      .google-card {
        display: flex;
        align-items: center;
        gap: 14px;
        margin-bottom: 18px;
        padding: 12px 14px;
        border: 1.5px solid transparent;
        border-radius: 14px;
        background:
          linear-gradient(160deg, #fff 45%, #f1ebfe) padding-box,
          linear-gradient(135deg, #a46be8, #8f9be0 55%, #4fb98a) border-box;
        color: #1e2138;
      }
      /* The title above the card is hidden here (see the detail pages). */
      @media (max-width: 860px) {
        .google-card {
          margin-top: 14px;
        }
      }
      .logo {
        width: 34px;
        height: 34px;
        flex-shrink: 0;
      }
      .rating-label {
        display: block;
        font-size: 13px;
        font-weight: 600;
        line-height: 1.2;
      }
      .score {
        --google-star: 17px;
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 2px 8px;
      }
      strong {
        font-size: 22px;
        font-weight: 700;
        line-height: 1.3;
      }
      .count {
        font-size: 13px;
        font-weight: 500;
        white-space: nowrap;
      }
    `,
  ],
})
export class OfferingGoogleRatingComponent {
  rating$: Observable<GoogleRating | null> = of(null);
  businessName = '';

  constructor(private businessService: BusinessService) {}

  @Input() set business(value: BusinessViewDto | null) {
    this.businessName = value?.businessName || '';
    const included = readGoogleRating(value?.googlePlace);
    if (included || !value?.id) {
      this.rating$ = of(included);
      return;
    }
    this.rating$ = this.businessService.getStoredGoogleRating(value.id).pipe(
      // A real failure, not "no rating": the page works without it.
      catchError((error) => {
        console.error('Google rating could not be loaded:', error?.status);
        return of(null);
      }),
    );
  }
}
