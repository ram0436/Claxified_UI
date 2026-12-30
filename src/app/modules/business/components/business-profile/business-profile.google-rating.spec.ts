import { NO_ERRORS_SCHEMA } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { ActivatedRoute, convertToParamMap, Router } from '@angular/router';
import { RouterTestingModule } from '@angular/router/testing';
import { BehaviorSubject, of, Subject, throwError } from 'rxjs';
import { IstDatePipe } from 'src/app/shared/pipes/ist-date.pipe';
import { RelativeTimePipe } from 'src/app/shared/pipes/relative-time.pipe';
import { GoogleStarsComponent } from 'src/app/shared/component/google-rating/google-stars.component';
import { SeoService } from 'src/app/shared/service/seo.service';
import { BusinessAnalyticsTracker } from '../../service/business-analytics-tracker.service';
import { BusinessLeadDialogService } from '../../service/business-lead-dialog.service';
import { BusinessService } from '../../service/business.service';
import { OfferingWishlistService } from '../../service/offering-wishlist.service';
import { rememberListedRatings } from '../../model/google-place';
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
      imports: [RouterTestingModule, IstDatePipe, RelativeTimePipe, GoogleStarsComponent],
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

  it('shows the actual rating, count and Maps link in the header and the sidebar', () => {
    const mapsUrl = 'https://maps.google.com/?cid=1';
    getGoogleRating.and.returnValue(of({ rating: 4.1, ratingCount: 34633, mapsUrl }));
    fixture.detectChanges();
    expect(getGoogleRating).toHaveBeenCalledOnceWith(1);
    expect(text('.hero-meta')).toContain('Bengaluru, Karnataka');
    expect(text('.google-strip-label')).toBe('Google Rating');
    expect(text('.google-strip strong')).toBe('4.1');
    expect(text('.google-strip-count')).toBe('(34,633 ratings)');
    expect(parseFloat(el('.google-strip .fill')!.style.width)).toBeCloseTo(82, 3);
    expect(text('.google-card-title')).toBe('Google Business Rating');
    expect(text('.google-card strong')).toBe('4.1');
    expect(text('.google-card-count')).toContain('34,633 ratings');
    const links = fixture.nativeElement.querySelectorAll('.google-maps-link');
    expect(links.length).toBe(2);
    expect(text('.action-bar')).not.toContain('Google Maps');
    links.forEach((a: HTMLAnchorElement) => {
      expect(a.textContent).toContain('View on Google');
      expect(a.href).toBe(mapsUrl);
      expect(a.target).toBe('_blank');
    });
  });

  it('shows the Business/List rating at once and keeps it if the request fails', () => {
    spyOn(console, 'error');
    rememberListedRatings([
      { id: 77, googlePlace: { businessId: 77, rating: 4.9, userRatingCount: 1 } },
    ]);
    const live = new Subject<any>();
    getGoogleRating.and.returnValue(live);
    open(77);
    expect(text('.google-strip strong')).toBe('4.9');
    expect(text('.google-strip-count')).toBe('(1 rating)');
    live.error({ status: 500 });
    fixture.detectChanges();
    expect(text('.google-strip strong')).toBe('4.9');
  });

  it('keeps the social links in place across change detection and drops invalid ones', () => {
    getGoogleRating.and.returnValue(of(null));
    fixture.detectChanges();
    fixture.componentInstance.business!.businessSocialMediaDto = {
      facebook: 'facebook.com/shop',
      instagram: 'https://www.instagram.com/shop',
      linkedIn: 'LINK',
      youTube: '',
      twitter: 'javascript:alert(1)',
    } as any;
    fixture.detectChanges();
    const links = () =>
      Array.from<HTMLAnchorElement>(fixture.nativeElement.querySelectorAll('.follow-btn'));
    const before = links();
    expect(before.map((a) => a.href)).toEqual([
      'https://facebook.com/shop',
      'https://www.instagram.com/shop',
    ]);
    expect(before.every((a) => a.target === '_blank')).toBeTrue();
    fixture.detectChanges();
    links().forEach((a, i) => expect(a).toBe(before[i]));
  });

  it('hides the rating but keeps the location when Google has none', () => {
    getGoogleRating.and.returnValue(of(null));
    fixture.detectChanges();
    expect(el('.google-strip')).toBeNull();
    expect(el('.google-card')).toBeNull();
    expect(text('.hero-meta')).toContain('Bengaluru, Karnataka');
  });

  it('keeps the profile on a server error and asks again on the next load', () => {
    const log = spyOn(console, 'error');
    getGoogleRating.and.returnValue(throwError(() => ({ status: 500 })));
    fixture.detectChanges();
    expect(el('.google-strip')).toBeNull();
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
    expect(el('.google-strip')).not.toBeNull();
  });

  it("never shows one business's rating on another", () => {
    const slow = new Subject<any>();
    getGoogleRating.and.callFake((id: number) =>
      id === 1 ? of({ rating: 4.1, ratingCount: 10 }) : id === 2 ? of(null) : slow,
    );
    fixture.detectChanges();
    open(2);
    expect(el('.google-strip')).toBeNull();
    open(3);
    open(2);
    expect(slow.observed).toBeFalse(); // cancelled, cannot arrive late
    expect(el('.google-strip')).toBeNull();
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
