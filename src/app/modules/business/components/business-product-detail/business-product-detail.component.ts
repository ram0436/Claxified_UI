import { Component, OnDestroy, OnInit } from '@angular/core';
import {
  RecordIssue,
  recordIssueFromError,
} from 'src/app/shared/utils/record-issue.util';
import { ActivatedRoute, ParamMap, Router } from '@angular/router';
import { Subscription } from 'rxjs';
import { BusinessService } from '../../service/business.service';
import {
  BusinessProductDto,
  BusinessProductImageDto,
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
  selector: 'app-business-product-detail',
  templateUrl: './business-product-detail.component.html',
  styleUrls: ['./business-product-detail.component.css'],
})
export class BusinessProductDetailComponent implements OnInit, OnDestroy {
  loading = true;
  /** Set when there is nothing to show: no such record, or loading failed. */
  loadIssue: RecordIssue | null = null;
  product: BusinessProductDto | null = null;
  isOwner = false;
  contactMobile = '';
  /** Owning business name, for the Enquiry / Request a Quote dialogs. */
  businessName = '';
  contactWhatsApp = '';
  activeImageIndex = 0;

  private params: ParamMap | null = null;
  private subs = new Subscription();
  private pageSub?: Subscription;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private businessService: BusinessService,
    public wishlist: OfferingWishlistService,
    private tracker: BusinessAnalyticsTracker,
    private offeringPage: OfferingPageService,
    private leadDialog: BusinessLeadDialogService,
    private snackBar: MatSnackBar,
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
        const id = Number(params.get('productId'));
        if (id) this.loadProduct(id);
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
    if (this.product) this.wishlist.toggle(this.product.id, 'Product');
  }

  private showLoadIssue(issue: RecordIssue): void {
    this.product = null;
    this.loading = false;
    this.loadIssue = issue;
  }

  loadProduct(id: number): void {
    this.loading = true;
    this.loadIssue = null;
    this.businessService.getBusinessProductDetails(id).subscribe({
      next: (product) => {
        if (!product) {
          this.showLoadIssue('missing');
          return;
        }
        this.product = product;
        this.loading = false;
        this.resolveBusiness(product);
      },
      error: (error) => this.showLoadIssue(recordIssueFromError(error)),
    });
  }

  /** Owning business -> canonical SEO URL, metadata, contact + owner info
   * (so a refreshed / directly opened page works without router state). */
  private resolveBusiness(product: BusinessProductDto): void {
    this.pageSub?.unsubscribe();
    this.pageSub = this.offeringPage
      .resolveBusiness(this.params ?? this.route.snapshot.paramMap, product.businessId)
      .subscribe((business) => {
        if (business) {
          this.isOwner = this.isOwner || this.offeringPage.isOwner(business);
          this.businessName = business.businessName || '';
          this.contactMobile ||= business.businessContactDto?.mobile || '';
          this.contactWhatsApp ||= business.businessContactDto?.whatsApp || '';
        }
        const image =
          product.images?.find((i) => i.isPrimary) || product.images?.[0];
        this.offeringPage.apply(
          {
            kind: 'product',
            id: product.id,
            name: product.name,
            description: product.shortDescription || product.about,
            imageUrl: image?.imageUrl,
          },
          business,
          this.route,
        );
        if (!this.isOwner && product.businessId) {
          this.tracker.trackOffering(
            product.businessId,
            product.id,
            BusinessOfferingAnalyticsEventType.View,
            { once: true },
            'product',
          );
        }
      });
  }

  get sortedImages() {
    return [...(this.product?.images || [])].sort(
      (a, b) => (a.sortOrder || 0) - (b.sortOrder || 0),
    );
  }

  get activeImage(): BusinessProductImageDto | undefined {
    return this.sortedImages[this.activeImageIndex];
  }

  setActiveImage(i: number) {
    this.activeImageIndex = i;
  }

  get discountedPrice(): number {
    if (!this.product) return 0;
    if (!this.product.discountPercentage) return this.product.price;
    return Math.round(
      this.product.price -
        (this.product.price * this.product.discountPercentage) / 100,
    );
  }

  goBack(): void {
    window.history.back();
  }

  editProduct(): void {
    if (!this.product) return;
    this.router.navigate(['/business/product', this.product.id, 'edit']);
  }

  get whatsAppNumber(): string {
    return resolveWhatsAppNumber(this.contactWhatsApp, this.contactMobile);
  }

  onCall(): void {
    if (!this.isOwner && this.product?.businessId) {
      this.tracker.trackOffering(
        this.product.businessId,
        this.product.id,
        BusinessOfferingAnalyticsEventType.Call,
        undefined,
        'product',
      );
      this.tracker.trackBusiness(
        this.product.businessId,
        BusinessAnalyticsEventType.Call,
      );
    }
    openPhoneCall(this.contactMobile);
  }

  onWhatsApp(): void {
    if (!this.isOwner && this.product?.businessId) {
      this.tracker.trackOffering(
        this.product.businessId,
        this.product.id,
        BusinessOfferingAnalyticsEventType.WhatsAppClick,
        undefined,
        'product',
      );
      this.tracker.trackBusiness(
        this.product.businessId,
        BusinessAnalyticsEventType.WhatsAppClick,
      );
    }
    openWhatsAppChat(this.whatsAppNumber);
  }

  /** Enquiry dialog (POST Business/create-business-enquiry). */
  openEnquiry(): void {
    if (!this.product?.businessId) return;
    if (!this.isOwner) {
      this.tracker.trackOffering(
        this.product.businessId,
        this.product.id,
        BusinessOfferingAnalyticsEventType.Enquiry,
        undefined,
        'product',
      );
      this.tracker.trackBusiness(
        this.product.businessId,
        BusinessAnalyticsEventType.Enquiry,
      );
    }
    // offeringId = this product's id: the URL's :productId, checked against
    // the loaded product.
    const result = this.leadDialog.openEnquiry(
      {
        kind: 'product',
        record: this.product,
        routeId: itemIdFromRoute('product', this.params ?? this.route.snapshot.paramMap),
      },
      {
        businessId: Number(this.product.businessId),
        businessName: this.businessName,
        offeringName: this.product.name,
      },
    );
    if (result.error) this.snackBar.open(result.error, 'Close', ENQUIRY_ERROR_SNACKBAR);
  }

  /** Request a Quote dialog (POST Business/create-business-quote-request). */
  openQuote(): void {
    if (!this.product?.businessId) return;
    this.leadDialog.open({
      mode: 'quote',
      businessId: Number(this.product.businessId),
      businessName: this.businessName,
    });
  }

  onShare(): void {}
}
