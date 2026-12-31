import { Component, OnDestroy, OnInit } from '@angular/core';
import { Location } from '@angular/common';
import {
  RecordIssue,
  recordIssueFromError,
} from 'src/app/shared/utils/record-issue.util';
import { ActivatedRoute } from '@angular/router';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Observable, Subscription, catchError, map, of } from 'rxjs';
import { BusinessService } from '../../service/business.service';
import {
  BusinessOfferingDto,
  BusinessViewDto,
  OFFERING_TYPE_OPTIONS,
} from '../../model/Business';
import {
  DETAIL_WRAPPER_KEY,
  EMPTY_DETAIL_VIEW,
  OfferingDetailView,
  buildOfferingDetailView,
  getOfferingIcon,
  unwrapDetail,
} from '../../utils/offering-detail-view.util';
import { OfferingWishlistService } from '../../service/offering-wishlist.service';
import { BusinessAnalyticsTracker } from '../../service/business-analytics-tracker.service';
import { OfferingType } from '../../enum/business-offering.enum';
import { OfferingDeleteService } from '../../service/offering-delete.service';
import { OfferingPageService } from '../../service/offering-page.service';
import {
  BusinessLeadDialogService,
  ENQUIRY_ERROR_SNACKBAR,
} from '../../service/business-lead-dialog.service';
import { itemIdFromRoute } from '../../model/business-enquiry';
import {
  openPhoneCall,
  openWhatsAppChat,
  resolveWhatsAppNumber,
} from '../../utils/business-contact.util';
import {
  BusinessAnalyticsEventType,
  BusinessOfferingAnalyticsEventType,
} from '../../model/business-analytics';

@Component({
  selector: 'app-business-offering-detail',
  templateUrl: './business-offering-detail.component.html',
  styleUrls: ['./business-offering-detail.component.css'],
})
export class BusinessOfferingDetailComponent implements OnInit, OnDestroy {
  loading = true;
  detailLoading = false;
  /** Set when there is nothing to show: no such record, or loading failed. */
  loadIssue: RecordIssue | null = null;

  offering: BusinessOfferingDto | null = null;
  view: OfferingDetailView = EMPTY_DETAIL_VIEW;

  /** Passed through router state from the business profile page. */
  isOwner = false;
  contactMobile = '';
  /** Owning business name, for the Enquiry / Request a Quote dialogs. */
  businessName = '';
  contactWhatsApp = '';

  /** Owning business, once resolved: breadcrumb and Google rating. */
  business: BusinessViewDto | null = null;

  /** Owning business, set only when the logged-in user is its owner. */
  private ownedBusiness: BusinessViewDto | null = null;

  private subs = new Subscription();

  constructor(
    private route: ActivatedRoute,
    private location: Location,
    private businessService: BusinessService,
    private snackBar: MatSnackBar,
    public wishlist: OfferingWishlistService,
    private tracker: BusinessAnalyticsTracker,
    private offeringPage: OfferingPageService,
    private leadDialog: BusinessLeadDialogService,
    private offeringDelete: OfferingDeleteService,
  ) {}

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    const state: any = history.state || {};

    this.isOwner = !!state.isOwner;
    this.contactMobile = state.contactMobile || '';
    this.contactWhatsApp = state.contactWhatsApp || '';

    const fromState: BusinessOfferingDto | null =
      state.offering && Number(state.offering.id) === id
        ? state.offering
        : null;

    // Without router state, load the record whose id is exactly the URL :id
    // (the by-id API call alone can return unrelated rows).
    const parent$: Observable<BusinessOfferingDto | null> = fromState
      ? this.refresh(fromState)
      : this.offeringPage.findOfferingById(id, this.route.snapshot.paramMap);

    const sub = parent$.subscribe(
      (offering) => {
        if (!offering) {
          this.loading = false;
          this.loadIssue = 'missing';
          return;
        }
        this.offering = offering;
        this.loading = false;
        this.loadDetail(offering);
        this.resolveBusiness(offering);
      },
      (error) => {
        this.loading = false;
        this.loadIssue = recordIssueFromError(error);
      },
    );
    this.subs.add(sub);
    this.wishlist.load();
  }

  /**
   * Router state survives reloads and back / forward, so it can predate an
   * edit: prefer the stored record, and keep the state if it cannot be read.
   */
  private refresh(known: BusinessOfferingDto): Observable<BusinessOfferingDto> {
    return this.businessService
      .getBusinessOfferingsByBusinessId(
        known.businessId,
        known.subCategoryId,
        known.offeringType,
      )
      .pipe(
        map((rows) => rows.find((o) => Number(o.id) === Number(known.id)) ?? known),
        catchError(() => of(known)),
      );
  }

  ngOnDestroy(): void {
    this.subs.unsubscribe();
    this.offeringPage.reset();
  }

  /** Owning business -> canonical SEO URL, metadata, contact + owner info
   * (so a refreshed / directly opened page works without router state). */
  private resolveBusiness(offering: BusinessOfferingDto): void {
    this.subs.add(
      this.offeringPage
        .resolveBusiness(this.route.snapshot.paramMap, offering.businessId)
        .subscribe((business) => {
          this.business = business;
          if (business) {
            const owner = this.offeringPage.isOwner(business);
            this.isOwner = this.isOwner || owner;
            this.ownedBusiness = owner ? business : null;
          this.businessName = business.businessName || '';
            this.contactMobile ||= business.businessContactDto?.mobile || '';
            this.contactWhatsApp ||=
              business.businessContactDto?.whatsApp || '';
          }
          this.offeringPage.apply(
            {
              kind: 'offering',
              id: offering.id,
              name: offering.name,
              description: offering.description,
              imageUrl: offering.imageUrl,
              offeringType: offering.offeringType,
            },
            business,
            this.route,
          );
          if (!this.isOwner) {
            this.tracker.trackOffering(
              offering.businessId,
              offering.id,
              BusinessOfferingAnalyticsEventType.View,
              { once: true },
            );
          }
        }),
    );
  }

  toggleWishlist(): void {
    if (this.offering) this.wishlist.toggle(this.offering.id, this.typeLabel);
  }

  get typeLabel(): string {
    if (!this.offering) return 'Offering';
    return (
      OFFERING_TYPE_OPTIONS.find(
        (o) => Number(o.value) === Number(this.offering!.offeringType),
      )?.label || 'Offering'
    );
  }

  get placeholderIcon(): string {
    return this.offering
      ? getOfferingIcon(this.offering.offeringType)
      : 'category';
  }

  private loadDetail(offering: BusinessOfferingDto): void {
    const type = Number(offering.offeringType);
    const wrapperKey = DETAIL_WRAPPER_KEY[type];
    if (!wrapperKey) return;

    this.detailLoading = true;
    this.businessService.getOfferingDetail(type, offering.id).subscribe(
      (res) => {
        this.view = buildOfferingDetailView(
          type,
          unwrapDetail(res, wrapperKey),
        );
        this.detailLoading = false;
      },
      () => {
        this.view = EMPTY_DETAIL_VIEW;
        this.detailLoading = false;
      },
    );
  }

  goBack(): void {
    this.location.back();
  }

  get whatsAppNumber(): string {
    return resolveWhatsAppNumber(this.contactWhatsApp, this.contactMobile);
  }

  onCall(): void {
    if (!this.isOwner && this.offering) {
      this.tracker.trackOffering(
        this.offering.businessId,
        this.offering.id,
        BusinessOfferingAnalyticsEventType.Call,
      );
      this.tracker.trackBusiness(
        this.offering.businessId,
        BusinessAnalyticsEventType.Call,
      );
    }
    openPhoneCall(this.contactMobile);
  }

  onWhatsApp(): void {
    if (!this.isOwner && this.offering) {
      this.tracker.trackOffering(
        this.offering.businessId,
        this.offering.id,
        BusinessOfferingAnalyticsEventType.WhatsAppClick,
      );
      this.tracker.trackBusiness(
        this.offering.businessId,
        BusinessAnalyticsEventType.WhatsAppClick,
      );
    }
    openWhatsAppChat(this.whatsAppNumber);
  }

  /** Enquiry dialog (POST Business/create-business-enquiry). */
  openEnquiry(): void {
    if (!this.offering?.businessId) return;
    if (!this.isOwner) {
      this.tracker.trackOffering(
        this.offering.businessId,
        this.offering.id,
        BusinessOfferingAnalyticsEventType.Enquiry,
      );
      this.tracker.trackBusiness(
        this.offering.businessId,
        BusinessAnalyticsEventType.Enquiry,
      );
    }
    // The URL's :id is the BusinessOffering id; it must match the record.
    const result = this.leadDialog.openEnquiry(
      {
        kind: 'offering',
        record: this.offering,
        routeId: itemIdFromRoute('offering', this.route.snapshot.paramMap),
      },
      {
        businessId: Number(this.offering.businessId),
        businessName: this.businessName,
        offeringName: this.offering.name,
      },
    );
    if (result.error) this.snackBar.open(result.error, 'Close', ENQUIRY_ERROR_SNACKBAR);
  }

  /** Request a Quote dialog (POST Business/create-business-quote-request). */
  openQuote(): void {
    if (!this.offering?.businessId) return;
    this.leadDialog.open({
      mode: 'quote',
      businessId: Number(this.offering.businessId),
      businessName: this.businessName,
    });
  }

  /**
   * `isOwner` can come from stale router state; deleting needs the ownership
   * of the loaded business, which must also be the offering's own business.
   * A row typed Product / Service only mirrors a product / service under
   * another id: those are deleted from their own page, with their own id.
   */
  get canDelete(): boolean {
    const type = Number(this.offering?.offeringType);
    return (
      !!this.offering &&
      type !== OfferingType.Product &&
      type !== OfferingType.Service &&
      Number(this.ownedBusiness?.id) === Number(this.offering.businessId)
    );
  }

  deleteOffering(): void {
    if (!this.canDelete) return;
    this.offeringDelete.open(this.ownedBusiness!, {
      offeringId: this.offering!.id,
      name: this.offering!.name,
      typeLabel: this.typeLabel,
    });
  }

  onShare(): void {
    const url = window.location.href;
    const title = this.offering?.name || 'Offering';

    if (navigator.share) {
      navigator.share({ title, url }).catch(() => {});
      return;
    }

    navigator.clipboard
      ?.writeText(url)
      .then(() => this.notify('Link copied to clipboard'))
      .catch(() => this.notify('Could not copy the link'));
  }

  private notify(message: string): void {
    this.snackBar.open(message, 'Close', {
      duration: 4000,
      horizontalPosition: 'end',
      verticalPosition: 'top',
    });
  }
}
