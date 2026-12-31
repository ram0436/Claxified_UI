import { Component, OnDestroy, OnInit } from '@angular/core';
import {
  RecordIssue,
  recordIssueFromError,
} from 'src/app/shared/utils/record-issue.util';
import { ActivatedRoute, ParamMap, Router } from '@angular/router';
import { Subscription } from 'rxjs';
import { BusinessService } from '../../service/business.service';
import { OfferingDeleteService } from '../../service/offering-delete.service';
import {
  BusinessViewDto,
  BusinessServiceDto,
  BusinessServiceImageDto,
} from '../../model/Business';
import { OfferingWishlistService } from '../../service/offering-wishlist.service';
import { BusinessAnalyticsTracker } from '../../service/business-analytics-tracker.service';
import {
  BusinessAnalyticsEventType,
  BusinessOfferingAnalyticsEventType,
} from '../../model/business-analytics';
import { OfferingPageService } from '../../service/offering-page.service';
import {
  BusinessLeadDialogService,
  ENQUIRY_ERROR_SNACKBAR,
} from '../../service/business-lead-dialog.service';
import { MatSnackBar } from '@angular/material/snack-bar';
import { itemIdFromRoute } from '../../model/business-enquiry';
import {
  openPhoneCall,
  openWhatsAppChat,
  resolveWhatsAppNumber,
} from '../../utils/business-contact.util';

@Component({
  selector: 'app-business-service-detail',
  templateUrl: './business-service-detail.component.html',
  styleUrls: ['./business-service-detail.component.css'],
})
export class BusinessServiceDetailComponent implements OnInit, OnDestroy {
  loading = true;
  /** Set when there is nothing to show: no such record, or loading failed. */
  loadIssue: RecordIssue | null = null;
  service: BusinessServiceDto | null = null;
  isOwner = false;
  contactMobile = '';
  /** Owning business name, for the Enquiry / Request a Quote dialogs. */
  businessName = '';
  contactWhatsApp = '';
  activeImageIndex = 0;

  /** Owning business, once resolved: breadcrumb and Google rating. */
  business: BusinessViewDto | null = null;

  /** Owning business, set only when the logged-in user is its owner. */
  private ownedBusiness: BusinessViewDto | null = null;

  private params: ParamMap | null = null;
  private subs = new Subscription();
  private pageSub?: Subscription;

  private readonly pricingTypeDisplayMap: { [key: string]: string } = {
    FixedPrice: 'Fixed Price',
    StartingFrom: 'Starting From',
    PriceRange: 'Price Range',
    Hourly: 'Hourly',
    Daily: 'Daily',
    CustomQuote: 'Custom Quote',
  };

  private readonly serviceModeDisplayMap: { [key: string]: string } = {
    AtBusiness: 'At Business',
    AtCustomerLocation: 'At Customer Location',
    Remote: 'Remote',
  };

  private readonly availabilityDisplayMap: { [key: string]: string } = {
    Available: 'Available',
    TemporarilyUnavailable: 'Temporarily Unavailable',
    NotAvailable: 'Not Available',
  };

  private readonly durationUnitMap: { [key: string]: string } = {
    Minute: 'Minute(s)',
    Hour: 'Hour(s)',
    Day: 'Day(s)',
    Week: 'Week(s)',
    Month: 'Month(s)',
  };

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private businessService: BusinessService,
    public wishlist: OfferingWishlistService,
    private tracker: BusinessAnalyticsTracker,
    private offeringPage: OfferingPageService,
    private leadDialog: BusinessLeadDialogService,
    private snackBar: MatSnackBar,
    private offeringDelete: OfferingDeleteService,
  ) {}

  ngOnInit(): void {
    const navState = window.history.state as
      | { isOwner?: boolean; contactMobile?: string; contactWhatsApp?: string }
      | undefined;
    this.isOwner = navState?.isOwner === true;
    this.contactMobile = navState?.contactMobile || '';
    this.contactWhatsApp = navState?.contactWhatsApp || '';

    this.subs.add(
      this.route.paramMap.subscribe((params) => {
        this.params = params;
        const id = Number(params.get('serviceId'));
        if (id) this.loadService(id);
        else this.showLoadIssue('missing');
      }),
    );
    this.wishlist.load();
  }

  ngOnDestroy(): void {
    this.subs.unsubscribe();
    this.pageSub?.unsubscribe();
    this.offeringPage.reset();
  }

  toggleWishlist(): void {
    if (this.service) this.wishlist.toggle(this.service.id, 'Service');
  }

  private showLoadIssue(issue: RecordIssue): void {
    this.service = null;
    this.loading = false;
    this.loadIssue = issue;
  }

  loadService(id: number): void {
    this.loading = true;
    this.loadIssue = null;
    this.business = null;
    this.businessService.getBusinessServiceDetails(id).subscribe({
      next: (service) => {
        if (!service) {
          this.showLoadIssue('missing');
          return;
        }
        this.service = service;
        this.loading = false;
        this.resolveBusiness(service);
      },
      error: (error) => this.showLoadIssue(recordIssueFromError(error)),
    });
  }

  /** Owning business -> canonical SEO URL, metadata, contact + owner info
   * (so a refreshed / directly opened page works without router state). */
  private resolveBusiness(service: BusinessServiceDto): void {
    this.pageSub?.unsubscribe();
    this.pageSub = this.offeringPage
      .resolveBusiness(this.params ?? this.route.snapshot.paramMap, service.businessId)
      .subscribe((business) => {
        this.business = business;
        const owner = this.offeringPage.isOwner(business);
        this.ownedBusiness = owner ? business : null;
        if (business) {
          this.isOwner = this.isOwner || owner;
          this.businessName = business.businessName || '';
          this.contactMobile ||= business.businessContactDto?.mobile || '';
          this.contactWhatsApp ||= business.businessContactDto?.whatsApp || '';
        }
        const image =
          service.images?.find((i) => i.isPrimary) || service.images?.[0];
        this.offeringPage.apply(
          {
            kind: 'service',
            id: service.id,
            name: service.serviceName,
            description: service.shortDescription || service.about,
            imageUrl: image?.imageUrl,
          },
          business,
          this.route,
        );
        if (!this.isOwner && service.businessId) {
          this.tracker.trackOffering(
            service.businessId,
            service.id,
            BusinessOfferingAnalyticsEventType.View,
            { once: true },
            'service',
          );
        }
      });
  }

  get sortedImages() {
    return [...(this.service?.images || [])].sort(
      (a, b) => (a.sortOrder || 0) - (b.sortOrder || 0),
    );
  }

  get activeImage(): BusinessServiceImageDto | undefined {
    return this.sortedImages[this.activeImageIndex];
  }

  setActiveImage(i: number) {
    this.activeImageIndex = i;
  }

  get priceDisplay(): string {
    if (!this.service) return '0';
    if (this.service.pricingType === 'PriceRange') {
      return `₹${this.service.minimumPrice} - ₹${this.service.maximumPrice}`;
    } else if (this.service.pricingType === 'CustomQuote') {
      return 'Custom Quote';
    } else {
      return `₹${this.service.minimumPrice}`;
    }
  }

  get pricingTypeDisplay(): string {
    return (
      this.pricingTypeDisplayMap[this.service?.pricingType || ''] ||
      this.service?.pricingType ||
      ''
    );
  }

  get serviceModeDisplay(): string {
    return (
      this.serviceModeDisplayMap[this.service?.serviceMode || ''] ||
      this.service?.serviceMode ||
      ''
    );
  }

  get availabilityDisplay(): string {
    return (
      this.availabilityDisplayMap[this.service?.availabilityStatus || ''] ||
      this.service?.availabilityStatus ||
      ''
    );
  }

  get durationDisplay(): string {
    if (!this.service?.duration) return 'Not specified';
    const unit =
      this.durationUnitMap[this.service.durationUnit] ||
      this.service.durationUnit;
    return `${this.service.duration} ${unit}`;
  }

  get isPriceOnRequest(): boolean {
    return this.service?.pricingType === 'CustomQuote';
  }

  get gstIncludedDisplay(): string {
    return this.service?.gstIncluded === 'Yes'
      ? 'GST Included'
      : 'GST Not Included';
  }

  get bookingRequiredDisplay(): string {
    return this.service?.isBookingRequired === 'Yes'
      ? 'Booking Required'
      : 'Booking Not Required';
  }

  get isAvailable(): boolean {
    return this.service?.availabilityStatus === 'Available';
  }

  get formattedMinimumPrice(): number {
    return this.service?.minimumPrice || 0;
  }

  get formattedMaximumPrice(): number {
    return this.service?.maximumPrice || 0;
  }

  goBack(): void {
    window.history.back();
  }

  editService(): void {
    if (!this.service) return;
    this.router.navigate(['/business/service', this.service.id, 'edit']);
  }

  /** `isOwner` can come from stale router state; deleting needs proof. */
  get canDelete(): boolean {
    return (
      !!this.service &&
      Number(this.ownedBusiness?.id) === Number(this.service.businessId)
    );
  }

  /** The API's offeringId is this service's own id, not its mirror offering row's. */
  deleteService(): void {
    if (!this.canDelete) return;
    this.offeringDelete.open(this.ownedBusiness!, {
      offeringId: this.service!.id,
      name: this.service!.serviceName,
      typeLabel: 'Service',
    });
  }

  get whatsAppNumber(): string {
    return resolveWhatsAppNumber(this.contactWhatsApp, this.contactMobile);
  }

  onCall(): void {
    if (!this.isOwner && this.service?.businessId) {
      this.tracker.trackOffering(
        this.service.businessId,
        this.service.id,
        BusinessOfferingAnalyticsEventType.Call,
        undefined,
        'service',
      );
      this.tracker.trackBusiness(
        this.service.businessId,
        BusinessAnalyticsEventType.Call,
      );
    }
    openPhoneCall(this.contactMobile);
  }

  onWhatsApp(): void {
    if (!this.isOwner && this.service?.businessId) {
      this.tracker.trackOffering(
        this.service.businessId,
        this.service.id,
        BusinessOfferingAnalyticsEventType.WhatsAppClick,
        undefined,
        'service',
      );
      this.tracker.trackBusiness(
        this.service.businessId,
        BusinessAnalyticsEventType.WhatsAppClick,
      );
    }
    openWhatsAppChat(this.whatsAppNumber);
  }

  /** Enquiry dialog (POST Business/create-business-enquiry). */
  openEnquiry(): void {
    if (!this.service?.businessId) return;
    if (!this.isOwner) {
      this.tracker.trackOffering(
        this.service.businessId,
        this.service.id,
        BusinessOfferingAnalyticsEventType.Enquiry,
        undefined,
        'service',
      );
      this.tracker.trackBusiness(
        this.service.businessId,
        BusinessAnalyticsEventType.Enquiry,
      );
    }
    // offeringId = this service's id: the URL's :serviceId, checked against
    // the loaded service.
    const result = this.leadDialog.openEnquiry(
      {
        kind: 'service',
        record: this.service,
        routeId: itemIdFromRoute('service', this.params ?? this.route.snapshot.paramMap),
      },
      {
        businessId: Number(this.service.businessId),
        businessName: this.businessName,
        offeringName: this.service.serviceName,
      },
    );
    if (result.error) this.snackBar.open(result.error, 'Close', ENQUIRY_ERROR_SNACKBAR);
  }

  /** Request a Quote dialog (POST Business/create-business-quote-request). */
  openQuote(): void {
    if (!this.service?.businessId) return;
    this.leadDialog.open({
      mode: 'quote',
      businessId: Number(this.service.businessId),
      businessName: this.businessName,
    });
  }

  onShare(): void {}

  onBookService(): void {
    if (!this.isOwner && this.service?.businessId) {
      this.tracker.trackOffering(
        this.service.businessId,
        this.service.id,
        BusinessOfferingAnalyticsEventType.Enquiry,
        undefined,
        'service',
      );
      this.tracker.trackBusiness(
        this.service.businessId,
        BusinessAnalyticsEventType.Enquiry,
      );
    }
    // ...existing booking flow
  }
}
