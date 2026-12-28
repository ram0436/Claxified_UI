import { NO_ERRORS_SCHEMA } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { ActivatedRoute, convertToParamMap, Router } from '@angular/router';
import { RouterTestingModule } from '@angular/router/testing';
import { BehaviorSubject, of, Subject, throwError } from 'rxjs';
import { IstDatePipe } from 'src/app/shared/pipes/ist-date.pipe';
import { RelativeTimePipe } from 'src/app/shared/pipes/relative-time.pipe';
import { SeoService } from 'src/app/shared/service/seo.service';
import { BusinessAnalyticsTracker } from '../../service/business-analytics-tracker.service';
import { BusinessLeadDialogService } from '../../service/business-lead-dialog.service';
import { BusinessService } from '../../service/business.service';
import { OfferingWishlistService } from '../../service/offering-wishlist.service';
import { BusinessProfileComponent } from './business-profile.component';

/** Service double: listed members, and an empty list for every other call. */
const stub = (members: any = {}) =>
  new Proxy(members, {
    get: (t, k) => (k in t ? t[k] : k === 'ngOnDestroy' ? undefined : () => of([])),
  });

const business = (id: number) => ({
  id,
  tabRefGUID: `guid-${id}`,
  businessName: `Business ${id}`,
  businessSubCategoryIds: [],
  businessSubCategory: [],
  businessAddressDto: { city: 'Bengaluru', state: 'Karnataka' },
});

describe('BusinessProfileComponent Google rating', () => {
  let fixture: ComponentFixture<BusinessProfileComponent>;
  let params: BehaviorSubject<any>;
  let getGoogleRating: jasmine.Spy;

  beforeEach(() => {
    params = new BehaviorSubject(convertToParamMap({ tabRefGuid: '1' }));
    getGoogleRating = jasmine.createSpy('getGoogleRating');
    TestBed.configureTestingModule({
      declarations: [BusinessProfileComponent],
      imports: [RouterTestingModule, IstDatePipe, RelativeTimePipe],
      providers: [
        {
          provide: BusinessService,
          useValue: stub({
            getBusinessByGuid: (guid: string) => of(business(Number(guid))),
            getBusinessReviews: () =>
              of([
                { id: 1, rating: 5, title: 'Asha', comment: 'Great work' },
                { id: 2, rating: 4, title: 'Ravi', comment: 'Good' },
              ]),
            getGoogleRating,
          }),
        },
        { provide: ActivatedRoute, useValue: { paramMap: params } },
        { provide: MatDialog, useValue: {} },
        { provide: MatSnackBar, useValue: {} },
        { provide: OfferingWishlistService, useValue: stub() },
        { provide: BusinessAnalyticsTracker, useValue: stub() },
        { provide: SeoService, useValue: stub({ siteUrl: (p: string) => p }) },
        { provide: BusinessLeadDialogService, useValue: {} },
      ],
      schemas: [NO_ERRORS_SCHEMA],
    });
    TestBed.inject(Router);
    fixture = TestBed.createComponent(BusinessProfileComponent);
  });

  const open = (id: number) => {
    params.next(convertToParamMap({ tabRefGuid: String(id) }));
    fixture.detectChanges();
  };
  const el = (selector: string) =>
    fixture.nativeElement.querySelector(selector) as HTMLElement | null;
  const text = (selector: string) =>
    (el(selector)?.textContent || '').replace(/\s+/g, ' ').trim();

  it('shows the actual rating and count beside the location', () => {
    getGoogleRating.and.returnValue(of({ rating: 4.1, ratingCount: 34633 }));
    fixture.detectChanges();
    expect(getGoogleRating).toHaveBeenCalledOnceWith(1);
    expect(text('.hero-meta')).toContain('Bengaluru, Karnataka');
    expect(text('.google-rating-source')).toBe('Google Maps');
    expect(text('.google-rating strong')).toBe('4.1');
    expect(text('.google-rating-count')).toBe('(34,633 ratings)');
    expect(parseFloat(el('.google-stars-fill')!.style.width)).toBeCloseTo(82, 3);
  });

  it('hides the rating but keeps the location when Google has none', () => {
    getGoogleRating.and.returnValue(of(null));
    fixture.detectChanges();
    expect(el('.google-rating')).toBeNull();
    expect(text('.hero-meta')).toContain('Bengaluru, Karnataka');
  });

  it('keeps the profile on a server error and asks again on the next load', () => {
    const log = spyOn(console, 'error');
    getGoogleRating.and.returnValue(throwError(() => ({ status: 500 })));
    fixture.detectChanges();
    expect(el('.google-rating')).toBeNull();
    expect(text('.business-name-text')).toBe('Business 1');
    expect(log).toHaveBeenCalled();
    open(1);
    expect(getGoogleRating).toHaveBeenCalledTimes(2);
  });

  it('does not ask again when tabs change or the same business reloads', () => {
    getGoogleRating.and.returnValue(of({ rating: 4.1, ratingCount: 10 }));
    fixture.detectChanges();
    fixture.componentInstance.setTab('reviews');
    fixture.componentInstance.setTab('overview');
    open(1);
    expect(getGoogleRating).toHaveBeenCalledTimes(1);
    expect(el('.google-rating')).not.toBeNull();
  });

  it("never shows one business's rating on another", () => {
    const slow = new Subject<any>();
    getGoogleRating.and.callFake((id: number) =>
      id === 1 ? of({ rating: 4.1, ratingCount: 10 }) : id === 2 ? of(null) : slow,
    );
    fixture.detectChanges();
    open(2);
    expect(el('.google-rating')).toBeNull();
    open(3);
    open(2);
    expect(slow.observed).toBeFalse(); // cancelled, cannot arrive late
    expect(el('.google-rating')).toBeNull();
  });

  it('shows Claxified reviews only in the Reviews tab', () => {
    getGoogleRating.and.returnValue(of(null));
    fixture.detectChanges();
    expect(text('.hero-meta')).not.toContain('review');
    fixture.componentInstance.setTab('reviews');
    fixture.detectChanges();
    expect(text('.reviews-average')).toContain('4.5');
    expect(text('.reviews-count')).toBe('2 reviews');
    expect(fixture.nativeElement.querySelectorAll('.review-card').length).toBe(2);
    expect(text('.review-comment')).toBe('Great work');
  });
});
