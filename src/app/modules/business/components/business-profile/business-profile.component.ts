import {
  Component,
  ElementRef,
  HostListener,
  Inject,
  OnDestroy,
  OnInit,
} from '@angular/core';
import { DOCUMENT, Location } from '@angular/common';
import {
  RecordIssue,
  recordIssueFromError,
} from 'src/app/shared/utils/record-issue.util';
import { ActivatedRoute, Router } from '@angular/router';
import { BusinessService } from '../../service/business.service';
import { OfferingDeleteService } from '../../service/offering-delete.service';
import {
  BusinessListItem,
  BusinessViewDto,
  BusinessProductDto,
  BusinessServiceDto,
  BusinessOfferDto,
  BusinessReviewDto,
  BusinessOfferingDto,
  OFFERING_TYPE_OPTIONS,
  OfferingTypeOptionDto,
  BusinessReview,
  BusinessDirectoryItem,
} from '../../model/Business';
import {
  GoogleRating,
  readGoogleRating,
} from '../../model/google-place';
import { googleMapsUrl } from '../../utils/google-maps-url.util';
import { yearsInBusinessLabel } from '../../utils/years-in-business.util';
import { externalUrl } from 'src/app/shared/utils/external-url.util';
import { OfferingType } from '../../enum/business-offering.enum';
import { MatDialog, MatDialogRef } from '@angular/material/dialog';
import { BusinessLoginComponent } from '../business-login/business-login.component';
import { forkJoin, of, Subscription } from 'rxjs';
import {
  buildBusinessCommands,
  buildBusinessPath,
  extractUniqueSlug,
  OfferingKind,
  buildOfferingCommands,
  legacyOfferingCommands,
  rememberBusinessGuid,
} from '../../utils/business-url.util';
import { MatSnackBar } from '@angular/material/snack-bar';
import { OfferingWishlistService } from '../../service/offering-wishlist.service';
import { BusinessAnalyticsTracker } from '../../service/business-analytics-tracker.service';
import {
  BusinessAnalyticsEventType,
  BusinessOfferingAnalyticsEventType,
  AnalyticsOfferingItem,
} from '../../model/business-analytics';
import { SeoService } from 'src/app/shared/service/seo.service';
import { businessSeoKey } from 'src/app/shared/enum/SeoEntity';
import { BusinessClaimComponent } from '../business-claim/business-claim.component';
import {
  BusinessLeadDialogService,
  ENQUIRY_ERROR_SNACKBAR,
} from '../../service/business-lead-dialog.service';
import { EnquirySubject } from '../../model/business-enquiry';
import {
  BusinessClaimDialogData,
  BusinessClaimDialogResult,
} from '../../model/business-claim';

interface CatalogItem {
  id: number;
  type: 'product' | 'service';
  name: string;
  category?: string;
  price: number;
  discountPercentage: number;
  priceOnRequest: boolean;
  priceUnit: string;
  imageUrl: string;
  minimumPrice?: number;
  maximumPrice?: number;
  pricingType?: string;
  pricingTypeDisplay?: string;
  subCategoryId: number;
}

/** Unified shape used to render a single card in the offerings grid,
 * regardless of whether it originated from a Product, a Service, or a
 * generic BusinessOfferingDto (Course, MedicalService, Event, etc). */
interface OfferingCard {
  key: string;
  kind: 'product' | 'service' | 'offering';
  refId: number;
  name: string;
  description?: string;
  price: number;
  finalPrice: number;
  discountPercentage: number;
  priceOnRequest: boolean;
  priceUnit: string;
  imageUrl: string;
  icon: string;
  badge: string;
  subCategoryId?: number | null;
  offeringType?: OfferingType;
  sortIndex: number;
}

type SortOption = 'latest' | 'priceLow' | 'priceHigh' | 'name';

@Component({
  selector: 'app-business-profile',
  templateUrl: './business-profile.component.html',
  styleUrls: ['./business-profile.component.css'],
})
export class BusinessProfileComponent implements OnInit, OnDestroy {
  dialogRef!: MatDialogRef<BusinessLoginComponent>;
  mode: 'list' | 'detail' = 'list';
  loading: boolean = true;

  businesses: BusinessListItem[] = [];
  business: BusinessViewDto | null = null;

  // Dropdown for the single "Add Offering" button (lists Product, Service,
  // and every other configured offering type).
  addOfferingMenuOpen: boolean = false;

  // The offering type the user picked from the "Add Offering" dropdown
  // before the (generic) add-offering panel opens. Product/Service picks
  // never set this - they route straight to their own panels.
  addOfferingPresetType: OfferingType | null = null;

  activeTab:
    | 'overview'
    | 'offerings'
    | 'hours'
    | 'gallery'
    | 'offers'
    | 'reviews' = 'offerings';
  tabRefGuid: string = '';

  skeletonItems = [1, 2, 3, 4, 5, 6];

  // Expose the enum to the template
  OfferingType = OfferingType;

  // ---------- Sub-category tabs ----------
  selectedSubCategoryId: number | null = null;

  private subCategoryNameById = new Map<number, string>();

  get subCategoryTabs(): { id: number; name: string }[] {
    const ids = this.business?.businessSubCategoryIds || [];
    const names = this.business?.businessSubCategory || [];
    return ids
      .map((id, i) => ({
        id: Number(id),
        name:
          this.subCategoryNameById.get(Number(id)) ||
          names[i] ||
          `Category ${id}`,
      }))
      .sort((a, b) => a.id - b.id);
  }

  trackBySubCategory(_index: number, sc: { id: number }): number {
    return sc.id;
  }

  /** These lists come from getters that build new objects on every
   * change-detection pass; track by a stable key so the DOM is reused. */
  trackByLabel(_index: number, item: { label: string }): string {
    return item.label;
  }

  trackByTabValue(
    _index: number,
    tab: { value: OfferingType | 'all' },
  ): OfferingType | 'all' {
    return tab.value;
  }

  private loadSubCategoryNames(): void {
    const categoryId = this.business?.businessCategoryId;
    if (!categoryId) return;

    this.businessService.getBusinessSubCategories(categoryId).subscribe(
      (list: any) => {
        this.subCategoryNameById = new Map(
          (list || []).map((s: any) => [Number(s.id), s.name]),
        );
      },
      () => (this.subCategoryNameById = new Map()),
    );
  }

  // ---------- Products & Services (catalog) state ----------
  catalogItems: CatalogItem[] = [];
  catalogLoading: boolean = false;
  private rawProducts: BusinessProductDto[] = [];
  private rawServices: BusinessServiceDto[] = [];

  addProductPanelOpen: boolean = false;
  editingProduct: BusinessProductDto | null = null;

  addServicePanelOpen: boolean = false;
  editingService: BusinessServiceDto | null = null;

  quickViewOpen: boolean = false;
  quickViewProduct: BusinessProductDto | null = null;

  quickViewServiceOpen: boolean = false;
  quickViewService: BusinessServiceDto | null = null;

  quickViewOfferingOpen: boolean = false;
  quickViewOffering: BusinessOfferingDto | null = null;

  private readonly pricingTypeDisplayMap: { [key: string]: string } = {
    FixedPrice: 'Fixed Price',
    StartingFrom: 'Starting From',
    PriceRange: 'Price Range',
    Hourly: 'Hourly',
    Daily: 'Daily',
    CustomQuote: 'Custom Quote',
  };

  private readonly priceUnitMap: { [key: string]: string } = {
    FixedPrice: '',
    StartingFrom: 'Starting',
    PriceRange: 'Range',
    Hourly: '/hr',
    Daily: '/day',
    CustomQuote: 'Quote',
  };

  // ---------- Offerings state ----------
  offerings: BusinessOfferingDto[] = [];
  offeringsLoading: boolean = false;
  offeringFilter: OfferingType | 'all' | null = 'all';
  offeringSearch: string = '';
  sortBy: SortOption = 'latest';
  sortMenuOpen: boolean = false;

  readonly sortOptions: { value: SortOption; label: string }[] = [
    { value: 'latest', label: 'Latest' },
    { value: 'priceLow', label: 'Price: Low to High' },
    { value: 'priceHigh', label: 'Price: High to Low' },
    { value: 'name', label: 'Name (A-Z)' },
  ];

  get sortLabel(): string {
    return (
      this.sortOptions.find((o) => o.value === this.sortBy)?.label || 'Latest'
    );
  }

  toggleSortMenu(): void {
    this.sortMenuOpen = !this.sortMenuOpen;
  }

  selectSort(value: SortOption): void {
    this.sortBy = value;
    this.sortMenuOpen = false;
    this.onSortChange();
  }

  availableOfferingTypes: OfferingTypeOptionDto[] = [];
  offeringTypesLoading: boolean = false;

  get isProductFilter(): boolean {
    return Number(this.offeringFilter) === Number(this.OfferingType.Product);
  }

  get isServiceFilter(): boolean {
    return Number(this.offeringFilter) === Number(this.OfferingType.Service);
  }

  get isProductOrServiceFilter(): boolean {
    return this.isProductFilter || this.isServiceFilter;
  }

  addOfferingPanelOpen: boolean = false;
  editingOffering: BusinessOfferingDto | null = null;

  // Offers & Reviews state
  offers: BusinessOfferDto[] = [];
  reviews: BusinessReviewDto[] = [];
  offersLoading: boolean = false;
  reviewsLoading: boolean = false;

  // ---------- Allowed offering types (from business category) ----------
  allowedOfferingTypes: Set<OfferingType> = new Set();

  get hasProductOffering(): boolean {
    return this.availableOfferingTypes.some(
      (t) => Number(t.value) === Number(OfferingType.Product),
    );
  }

  get hasServiceOffering(): boolean {
    return this.availableOfferingTypes.some(
      (t) => Number(t.value) === Number(OfferingType.Service),
    );
  }

  get offeringTypeFilterOptions(): { value: OfferingType; label: string }[] {
    if (!this.allowedOfferingTypes.size) return [];
    return OFFERING_TYPE_OPTIONS.filter((opt) =>
      this.allowedOfferingTypes.has(opt.value),
    );
  }

  get otherOfferingTypeOptions(): OfferingTypeOptionDto[] {
    return this.availableOfferingTypes.filter(
      (t) =>
        Number(t.value) !== Number(this.OfferingType.Product) &&
        Number(t.value) !== Number(this.OfferingType.Service),
    );
  }

  addOfferPanelOpen: boolean = false;
  editingOffer: BusinessOfferDto | null = null;

  addReviewPanelOpen: boolean = false;
  editingReview: BusinessReviewDto | null = null;

  replyingToReview: BusinessReviewDto | null = null;
  replyText: string = '';

  private readonly avatarPalette: string[] = [
    '#5b31e0',
    '#e5194f',
    '#0f3b5f',
    '#1fa971',
    '#e5194f',
    '#1c1f3f',
  ];

  private readonly dayNames = [
    'Sunday',
    'Monday',
    'Tuesday',
    'Wednesday',
    'Thursday',
    'Friday',
    'Saturday',
  ];

  editPanelOpen: boolean = false;
  analyticsPanelOpen: boolean = false;

  lightboxOpen: boolean = false;
  lightboxSrc: string = '';
  lightboxCaption: string = '';

  viewingAsPublic: boolean = false;

  moreOfferingMenuOpen: boolean = false;

  private readonly maxVisibleOfferingTabs = 5; // includes "All"

  quickHover = 0;
  quickRated = 0;
  quickSaving = false;

  private readonly quickRatingLabels = [
    'Rate this business',
    'Poor',
    'Fair',
    'Good',
    'Very Good',
    'Excellent',
  ];

  get visibleOfferingTypeTabs(): {
    value: OfferingType | 'all';
    name: string;
  }[] {
    return this.offeringTypeTabs.slice(0, this.maxVisibleOfferingTabs);
  }

  get overflowOfferingTypeTabs(): {
    value: OfferingType | 'all';
    name: string;
  }[] {
    return this.offeringTypeTabs.slice(this.maxVisibleOfferingTabs);
  }

  get hasOverflowOfferingTabs(): boolean {
    return this.overflowOfferingTypeTabs.length > 0;
  }

  get isMoreTabActive(): boolean {
    return this.overflowOfferingTypeTabs.some((t) =>
      this.isOfferingTypeActive(t.value),
    );
  }

  toggleMoreOfferingMenu(): void {
    this.moreOfferingMenuOpen = !this.moreOfferingMenuOpen;
  }

  openLightbox(src?: string, caption?: string) {
    if (!src) return;
    this.lightboxSrc = src;
    this.lightboxCaption = caption || '';
    this.lightboxOpen = true;
  }

  closeLightbox() {
    this.lightboxOpen = false;
    this.lightboxSrc = '';
    this.lightboxCaption = '';
  }

  @HostListener('document:keydown.escape')
  onEscapeKey() {
    if (this.lightboxOpen) {
      this.closeLightbox();
    }
    this.shareMenuOpen = false;
  }

  @HostListener('document:click', ['$event'])
  onDocumentClickForOfferingFilter(_event: MouseEvent): void {
    if (
      !this.addOfferingMenuOpen &&
      !this.moreOfferingMenuOpen &&
      !this.sortMenuOpen &&
      !this.shareMenuOpen
    ) {
      return;
    }
    this.shareMenuOpen = false;
    this.addOfferingMenuOpen = false;
    this.moreOfferingMenuOpen = false;
    this.sortMenuOpen = false;
  }

  constructor(
    private businessService: BusinessService,
    private route: ActivatedRoute,
    private router: Router,
    private dialog: MatDialog,
    private elRef: ElementRef,
    private snackBar: MatSnackBar,
    private location: Location,
    private wishlist: OfferingWishlistService,
    private tracker: BusinessAnalyticsTracker,
    private seo: SeoService,
    @Inject(DOCUMENT) private document: Document,
    private leadDialog: BusinessLeadDialogService,
    private offeringDelete: OfferingDeleteService,
  ) {}

  readonly yearsInBusinessLabel = yearsInBusinessLabel;

  ngOnDestroy(): void {
    this.googleRatingSub?.unsubscribe();
  }

  ngOnInit(): void {
    this.route.paramMap.subscribe((params) => {
      const guid = params.get('tabRefGuid');
      const businessSlug = params.get('businessSlug');

      if (businessSlug) {
        // New format: /business/{city}/{business-name}-{area}-{unique-slug}
        this.mode = 'detail';
        this.loadBusinessBySlug(extractUniqueSlug(businessSlug));
      } else if (guid) {
        // Legacy format: /business/profile/{tabRefGUID}
        this.mode = 'detail';
        this.tabRefGuid = guid;
        this.loadBusinessDetail(guid);
      } else {
        this.mode = 'list';
        this.loadUserBusinesses();
      }
    });
  }

  get businessSubCategoryNames(): string {
    if (!this.business?.businessSubCategory?.length) {
      return '';
    }

    return this.business.businessSubCategory
      .filter((name) => !!name && name.trim())
      .join(', ');
  }

  get businessSubCategories(): number[] {
    return this.business?.businessSubCategoryIds || [];
  }

  toggleViewAsPublic(): void {
    this.viewingAsPublic = !this.viewingAsPublic;
  }

  registerNewBusiness() {
    if (this.dialogRef) {
      this.dialogRef.close();
    }

    this.dialogRef = this.dialog.open(BusinessLoginComponent, {
      width: '800px',
      maxWidth: '95vw',
      panelClass: 'business-login-dialog-container',
      autoFocus: false,
    });

    this.dialogRef.afterClosed().subscribe(() => {});
  }

  loadUserBusinesses() {
    const userId = Number(localStorage.getItem('id'));
    this.loading = true;

    if (!userId) {
      this.loading = false;
      return;
    }

    this.businessService.getUserBusinesses(userId).subscribe(
      (data) => {
        this.businesses = data || [];
        this.loading = false;
      },
      () => (this.loading = false),
    );
  }

  /**
   * Businesses the backend confirmed as claimed during this visit
   * (business-claim returned success: true). Kept in memory only, so a
   * reload shows whatever the API reports.
   */
  private claimedBusinessIds = new Set<number>();

  /**
   * Claim This Business is offered to visitors, not to the owner (who has
   * Manage Profile), and only when GET Business/{tabRefGUID} reports
   * `isClaimed: false`. A missing / null status shows neither the button nor
   * the Claimed badge. Never shown while a business is (re)loading.
   */
  get canClaimBusiness(): boolean {
    const b = this.business;
    if (this.loading || !b?.id || this.isOwner) return false;
    if (b.isClaimed !== false) return false;
    // Hidden right after a confirmed claim until the refreshed status arrives.
    return !this.claimedBusinessIds.has(Number(b.id));
  }

  /**
   * Green "Claimed" badge: only when the API itself reports `isClaimed: true`
   * for the business on screen (no local or cached flag is used).
   */
  get isBusinessClaimed(): boolean {
    const b = this.business;
    return !this.loading && !!b?.id && b.isClaimed === true;
  }

  openClaimBusiness(): void {
    const b = this.business;
    if (!b?.id || !this.canClaimBusiness) return;
    const businessId = Number(b.id);
    const ref = this.dialog.open<
      BusinessClaimComponent,
      BusinessClaimDialogData,
      BusinessClaimDialogResult
    >(BusinessClaimComponent, {
      data: { businessId, businessName: b.businessName || '' },
      width: '1000px',
      maxWidth: '95vw',
      panelClass: 'business-claim-dialog-container',
      autoFocus: 'first-tabbable',
      restoreFocus: true,
      // Backdrop clicks and Escape are handled inside the dialog, which asks
      // before discarding entered details.
      disableClose: true,
      ariaLabel: 'Claim this business',
    });
    ref.afterClosed().subscribe((result) => {
      if (!result?.claimed) return;
      this.claimedBusinessIds.add(businessId);
      this.refreshOwnership(businessId);
    });
  }

  /**
   * Re-reads the business after a confirmed claim so ownership-dependent UI
   * (Manage Profile, isClaimed) reflects what the backend now reports.
   * Only ownership fields are taken over; the rest of the page is untouched.
   */
  private refreshOwnership(businessId: number): void {
    const guid = this.business?.tabRefGUID;
    if (!guid) return;
    this.businessService.getBusinessByGuid(guid).subscribe({
      next: (fresh) => {
        if (!fresh || Number(fresh.id) !== businessId) return;
        if (Number(this.business?.id) !== businessId) return; // navigated away
        this.business = {
          ...(this.business as BusinessViewDto),
          userId: fresh.userId,
          isClaimed: fresh.isClaimed,
        };
      },
      error: () => {},
    });
  }

  get isOwner(): boolean {
    if (!this.business) return false;
    const loggedInUserId = Number(localStorage.getItem('id'));
    const ownerUserId = Number((this.business as any).userId);
    return !!loggedInUserId && !!ownerUserId && loggedInUserId === ownerUserId;
  }

  openBusiness(item: BusinessListItem) {
    const cmds = buildBusinessCommands(item);
    this.router.navigate(cmds ?? ['/business/profile', item.businessId]);
  }

  get quickRateLabel(): string {
    if (this.quickSaving) return 'Submitting...';
    if (this.quickRated) return 'Thanks for rating!';
    return this.quickRatingLabels[this.quickHover] || this.quickRatingLabels[0];
  }

  quickRate(rating: number): void {
    if (this.quickSaving || this.quickRated) return;
    if (!this.business) return;

    const userId = Number(localStorage.getItem('id')) || 0;
    if (!userId) {
      this.showNotification('Please log in to rate this business.');
      return;
    }

    const review = new BusinessReview();
    review.businessId = this.business.id;
    review.userId = userId;
    review.rating = rating;

    this.quickSaving = true;
    this.quickRated = rating;

    this.businessService.saveReview(review).subscribe(
      () => {
        this.quickSaving = false;
        this.showNotification('Thanks for your rating!');
        this.loadReviews();
      },
      () => {
        this.quickSaving = false;
        this.quickRated = 0;
        this.quickHover = 0;
        this.showNotification('Failed to save rating. Please try again.');
      },
    );
  }
  showNotification(message: string): void {
    this.snackBar.open(message, 'Close', {
      duration: 5000,
      horizontalPosition: 'end',
      verticalPosition: 'top',
    });
  }

  /**
   * The business request in flight. Navigating to another profile cancels it,
   * so a slower response for the previous business can never replace the new
   * one (and its claim status).
   */
  private businessLoadSub?: Subscription;
  /** Set when there is no business to show: it does not exist, or loading failed. */
  loadIssue: RecordIssue | null = null;

  loadBusinessBySlug(slug: string) {
    this.startBusinessLoad();
    this.businessLoadSub = this.businessService.getBusinessBySlug(slug).subscribe(
      (data) => this.onBusinessLoaded(data),
      (error) => this.onBusinessLoadFailed(recordIssueFromError(error)),
    );
  }

  loadBusinessDetail(tabRefGuid: string) {
    this.startBusinessLoad();
    this.businessLoadSub = this.businessService
      .getBusinessByGuid(tabRefGuid)
      .subscribe(
        (data) => this.onBusinessLoaded(data),
        (error) => this.onBusinessLoadFailed(recordIssueFromError(error)),
      );
  }

  private startBusinessLoad(): void {
    this.businessLoadSub?.unsubscribe();
    this.loading = true;
    this.loadIssue = null;
  }

  /**
   * A failed load must not leave the previous business (and its claim
   * status) on screen under the new URL.
   */
  private onBusinessLoadFailed(issue: RecordIssue): void {
    this.business = null;
    this.loading = false;
    this.loadIssue = issue;
  }

  private onBusinessLoaded(data: BusinessViewDto | null) {
    if (!data) {
      this.onBusinessLoadFailed('missing'); // empty response
      return;
    }
    this.business = data;
    this.loading = false;
    this.tabRefGuid = data?.tabRefGUID || this.tabRefGuid;
    rememberBusinessGuid(data?.tabRefGUID);

    const canonical = buildBusinessPath(data as any);
    if (canonical && this.router.url.split('?')[0] !== canonical) {
      this.location.replaceState(canonical);
    }
    // SEO record of the business profile; its city URL is the canonical fallback.
    if (data?.id) {
      this.seo.applyEntitySeo(
        businessSeoKey(Number(data.id)),
        { canonicalUrl: this.seo.siteUrl(canonical) },
        this.route,
      );
    }

    const ids = (data?.businessSubCategoryIds || []).map((x) => Number(x));
    const stillValid =
      this.selectedSubCategoryId !== null &&
      ids.includes(Number(this.selectedSubCategoryId));

    if (!stillValid) {
      this.selectedSubCategoryId = ids.length > 0 ? Math.min(...ids) : null;
    }
    this.loadSubCategoryNames();
    this.loadOfferingTypes();
    this.loadOffers();
    this.loadReviews();
    this.loadGoogleRating();
    this.loadUserFlags();
    this.trackBusiness(BusinessAnalyticsEventType.ProfileView, true);
  }

  loadAllowedOfferingTypes(businessCategoryId: number): void {
    if (!businessCategoryId) {
      this.allowedOfferingTypes = new Set();
      return;
    }

    this.businessService
      .getOfferingTypesByBusinessCategory(businessCategoryId)
      .subscribe(
        (data) => {
          this.allowedOfferingTypes = new Set(
            (data || []).map((t) => t.value as OfferingType),
          );
        },
        () => (this.allowedOfferingTypes = new Set()),
      );
  }

  // ================== Add Offering dropdown ==================

  toggleAddOfferingMenu(): void {
    this.addOfferingMenuOpen = !this.addOfferingMenuOpen;
  }

  closeAddOfferingMenu(): void {
    this.addOfferingMenuOpen = false;
  }

  /** Handles a pick from the "Add Offering" dropdown and routes it to the
   * right panel: Product -> product panel, Service -> service panel,
   * everything else -> the generic offering panel, pre-set to that type. */
  selectAddOfferingType(type: OfferingType, event?: Event): void {
    event?.stopPropagation();
    this.addOfferingMenuOpen = false;

    if (Number(type) === Number(this.OfferingType.Product)) {
      this.addProduct();
    } else if (Number(type) === Number(this.OfferingType.Service)) {
      this.addService();
    } else {
      this.addOffering(type);
    }
  }

  getOfferingTabIcon(value: OfferingType | 'all'): string {
    if (value === 'all') return 'apps';
    return this.getOfferingTypeIcon(value as OfferingType);
  }

  getOfferingTypeIcon(type: OfferingType): string {
    switch (Number(type)) {
      case Number(this.OfferingType.Product):
        return 'inventory_2';
      case Number(this.OfferingType.Service):
        return 'design_services';
      case Number(this.OfferingType.Course):
        return 'school';
      case Number(this.OfferingType.MedicalService):
        return 'medical_services';
      case Number(this.OfferingType.MenuItem):
        return 'restaurant_menu';
      case Number(this.OfferingType.RoomAccommodation):
        return 'hotel';
      case Number(this.OfferingType.Property):
        return 'home_work';
      case Number(this.OfferingType.RentalVehicle):
        return 'directions_car';
      case Number(this.OfferingType.Event):
        return 'event';
      case Number(this.OfferingType.TourPackage):
        return 'flight_takeoff';
      case Number(this.OfferingType.MembershipPlan):
        return 'card_membership';
      default:
        return 'category';
    }
  }

  // ================== Offering type tabs ==================

  /** "All" plus every offering type configured for this business category,
   * used to render the offering-type tab strip. */

  get offeringTypeTabs(): { value: OfferingType | 'all'; name: string }[] {
    const typeTabs = this.availableOfferingTypes
      .filter(
        (t) =>
          this.getOfferingTypeCount(t.value) > 0 ||
          this.isOfferingTypeActive(t.value),
      )
      .map((t) => ({ value: t.value, name: t.name }));

    return [{ value: 'all' as const, name: 'All' }, ...typeTabs];
  }

  selectOfferingFilter(filter: OfferingType | 'all', event?: Event): void {
    event?.stopPropagation();
    this.moreOfferingMenuOpen = false;
    if (this.offeringFilter === filter) return;
    this.offeringFilter = filter;
    this.currentPage = 1;
  }

  selectSubCategoryTab(id: number | null): void {
    if (this.selectedSubCategoryId === id) return;
    this.selectedSubCategoryId = id;
    this.currentPage = 1;
    this.loadAllOfferings();
  }

  setTab(
    tab: 'overview' | 'offerings' | 'hours' | 'gallery' | 'offers' | 'reviews',
  ) {
    this.activeTab = tab;

    if (tab === 'gallery') {
      this.trackBusiness(BusinessAnalyticsEventType.GalleryView, true);
    } else if (tab === 'reviews') {
      this.trackBusiness(BusinessAnalyticsEventType.ReviewView, true);
    } else if (tab === 'offers') {
      this.trackBusiness(BusinessAnalyticsEventType.OfferView, true);
    }
  }

  editProfile() {
    this.editPanelOpen = true;
  }

  openAnalytics(): void {
    if (!this.isOwner) return;
    this.analyticsPanelOpen = true;
  }

  // ================== Analytics tracking ==================

  /** Records an analytics event for this business. The owner's own activity is
   * never counted, and a failed request never affects the page. */
  private trackBusiness(type: BusinessAnalyticsEventType, once = false): void {
    if (!this.business?.id || this.isOwner) return;
    this.tracker.trackBusiness(this.business.id, type, { once });
  }

  /** Contact / outbound link clicks (called from the template). */
  trackContact(
    kind: 'call' | 'whatsapp' | 'website' | 'directions' | 'mail',
  ): void {
    const types = {
      call: BusinessAnalyticsEventType.Call,
      whatsapp: BusinessAnalyticsEventType.WhatsAppClick,
      website: BusinessAnalyticsEventType.WebsiteClick,
      directions: BusinessAnalyticsEventType.DirectionClick,
      mail: BusinessAnalyticsEventType.Enquiry,
    };
    this.trackBusiness(types[kind]);
  }

  /** Enquiry about one specific card: counts for the business and, when the
   * card is a tracked offering, for that offering too. */
  inquireAbout(card: OfferingCard): void {
    if (card.kind === 'offering' && this.business?.id && !this.isOwner) {
      this.tracker.trackOffering(
        this.business.id,
        card.refId,
        BusinessOfferingAnalyticsEventType.Enquiry,
      );
    }
    this.trackBusiness(BusinessAnalyticsEventType.Enquiry);
    const result = this.leadDialog.openEnquiry(this.enquirySubject(card), {
      businessId: Number(this.business?.id),
      businessName: this.business?.businessName || '',
      offeringName: card.name,
    });
    if (result.error) this.snackBar.open(result.error, 'Close', ENQUIRY_ERROR_SNACKBAR);
  }

  /**
   * What an enquiry from a card is about, with the card's loaded record; the
   * record's own id (offering, product or service id) becomes offeringId.
   * See resolveEnquiryOfferingId.
   */
  private enquirySubject(card: OfferingCard): EnquirySubject {
    if (card.kind === 'offering') {
      return {
        kind: 'offering',
        record: this.offerings.find((o) => o.id === card.refId) ?? null,
      };
    }
    return {
      kind: card.kind,
      record:
        card.kind === 'product'
          ? this.rawProducts.find((p) => p.id === card.refId) ?? null
          : this.rawServices.find((s) => s.id === card.refId) ?? null,
    };
  }

  closeAnalytics(): void {
    this.analyticsPanelOpen = false;
  }

  closeEditPanel() {
    this.editPanelOpen = false;
  }

  onProfileSaved() {
    this.editPanelOpen = false;
    this.loadBusinessDetail(this.tabRefGuid);
  }

  // ================== Share / Copy link ==================

  shareMenuOpen = false;
  linkCopied = false;
  private linkCopiedTimer: any;

  readonly shareTargets: {
    key: string;
    label: string;
    color: string;
    icon?: string;
    glyph?: string;
  }[] = [
    { key: 'whatsapp', label: 'WhatsApp', color: '#25D366', icon: 'chat' },
    { key: 'facebook', label: 'Facebook', color: '#1877F2', glyph: 'f' },
    {
      key: 'instagram',
      label: 'Instagram',
      color: '#C13584',
      icon: 'photo_camera',
    },
    { key: 'twitter', label: 'X', color: '#111111', glyph: 'X' },
    { key: 'linkedin', label: 'LinkedIn', color: '#0A66C2', glyph: 'in' },
    { key: 'telegram', label: 'Telegram', color: '#229ED9', icon: 'send' },
    { key: 'email', label: 'Email', color: '#6b7280', icon: 'mail' },
    { key: 'sms', label: 'Message', color: '#16a34a', icon: 'sms' },
  ];

  /** Share targets, plus a "More" tile that opens the device's native share
   * sheet when the browser supports it (mostly phones / tablets). */
  get shareTargetList(): {
    key: string;
    label: string;
    color: string;
    icon?: string;
    glyph?: string;
  }[] {
    const canNative = typeof (navigator as any).share === 'function';
    return canNative
      ? [
          ...this.shareTargets,
          {
            key: 'native',
            label: 'More',
            color: '#374151',
            icon: 'more_horiz',
          },
        ]
      : this.shareTargets;
  }

  /** Public URL of this business profile (the canonical city/slug URL). */
  get shareUrl(): string {
    const path = this.business ? buildBusinessPath(this.business as any) : '';
    return path
      ? `${this.document.location.origin}${path}`
      : this.document.location.href.split('?')[0];
  }

  private get shareText(): string {
    const name = this.business?.businessName || 'this business';
    return `Check out ${name} on Claxified`;
  }

  shareProfile(event?: Event): void {
    event?.stopPropagation();

    this.shareMenuOpen = !this.shareMenuOpen;
  }

  closeShareMenu(): void {
    this.shareMenuOpen = false;
  }

  shareTo(key: string): void {
    this.trackBusiness(BusinessAnalyticsEventType.Share);
    const url = encodeURIComponent(this.shareUrl);
    const text = encodeURIComponent(this.shareText);
    let target = '';

    switch (key) {
      case 'native':
        (navigator as any)
          .share({
            title: this.business?.businessName,
            text: this.shareText,
            url: this.shareUrl,
          })
          .catch(() => {
            /* user cancelled */
          });
        this.shareMenuOpen = false;
        return;
      case 'whatsapp':
        target = `https://wa.me/?text=${encodeURIComponent(
          `${this.shareText} ${this.shareUrl}`,
        )}`;
        break;
      case 'facebook':
        target = `https://www.facebook.com/sharer/sharer.php?u=${url}`;
        break;
      case 'twitter':
        target = `https://twitter.com/intent/tweet?text=${text}&url=${url}`;
        break;
      case 'linkedin':
        target = `https://www.linkedin.com/sharing/share-offsite/?url=${url}`;
        break;
      case 'telegram':
        target = `https://t.me/share/url?url=${url}&text=${text}`;
        break;
      case 'email':
        target = `mailto:?subject=${text}&body=${encodeURIComponent(
          `${this.shareText}\n${this.shareUrl}`,
        )}`;
        break;
      case 'sms':
        target = `sms:?&body=${encodeURIComponent(
          `${this.shareText} ${this.shareUrl}`,
        )}`;
        break;
      case 'instagram':
        // Instagram has no web share link: copy the URL, then open Instagram
        // so the user can paste it in a story, bio or DM.
        this.copyProfileLink(true);
        window.open('https://www.instagram.com/', '_blank', 'noopener');
        this.shareMenuOpen = false;
        return;
    }

    if (!target) return;

    if (key === 'email' || key === 'sms') {
      window.location.href = target;
    } else {
      window.open(target, '_blank', 'noopener,noreferrer,width=640,height=560');
    }
    this.shareMenuOpen = false;
  }

  copyProfileLink(forInstagram = false): void {
    const url = this.shareUrl;

    const done = () => {
      // Instagram goes through shareTo(), which has already counted the share.
      if (!forInstagram) this.trackBusiness(BusinessAnalyticsEventType.Share);
      this.linkCopied = true;
      clearTimeout(this.linkCopiedTimer);
      this.linkCopiedTimer = setTimeout(() => (this.linkCopied = false), 2000);
      this.showNotification(
        forInstagram
          ? 'Link copied - paste it in Instagram'
          : 'Link copied to clipboard',
      );
    };

    const fallback = () => {
      const ta = this.document.createElement('textarea');
      ta.value = url;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      this.document.body.appendChild(ta);
      ta.select();
      try {
        this.document.execCommand('copy');
        done();
      } catch {
        this.showNotification(
          'Could not copy the link. Please copy it manually.',
        );
      }
      this.document.body.removeChild(ta);
    };

    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(url).then(done, fallback);
    } else {
      fallback();
    }
  }

  advertiseProfile(): void {}

  openBusinessDashboard(): void {}

  viewPhotos(): void {
    this.setTab('gallery');
  }

  backToList() {
    this.router.navigateByUrl('/business/profile');
  }

  get coverImageSrc(): string {
    return this.business?.coverImageUrl?.trim() || '';
  }

  get logoImageSrc(): string {
    return this.business?.logoUrl?.trim() || '';
  }

  get videoUrl(): string {
    return (this.business as any)?.videoUrl?.trim() || '';
  }

  get fullAddress(): string {
    const addr = this.business?.businessAddressDto;
    if (!addr) return '';
    return [addr.area, addr.city, addr.state, addr.country, addr.pincode]
      .filter((v) => !!v)
      .join(', ');
  }

  /** Short "City, State" line used in the hero meta row. */
  get shortLocation(): string {
    const addr = this.business?.businessAddressDto;
    if (!addr) return '';
    return [addr.city, addr.state].filter((v) => !!v).join(', ');
  }

  /** "Category · Sub Category · Business Type" line under the business name
   * in the hero, mirroring the target design's subtitle. */
  get heroCategories(): string {
    const parts = [
      this.business?.businessCategory,
      this.businessSubCategoryNames,
    ].filter((v) => !!v && v.trim());
    return parts.join(', ');
  }

  get averageRating(): string {
    if (!this.reviews.length) return '0.0';
    const total = this.reviews.reduce((sum, r) => sum + (r.rating || 0), 0);
    return (total / this.reviews.length).toFixed(1);
  }

  get isBusinessVerified(): boolean {
    return this.business?.businessVerificationDto?.isBusinessVerified === 1;
  }

  /**
   * New objects on every read, so the templates need trackBy: otherwise each
   * change detection replaces the <a> elements, and one that is replaced
   * between mouse down and mouse up never receives its click.
   */
  get socialLinks(): {
    key: string;
    label: string;
    color: string;
    url: string;
  }[] {
    const s: any = this.business?.businessSocialMediaDto;
    if (!s) return [];
    const map = [
      { key: 'facebook', label: 'Facebook', color: '#1877F2' },
      { key: 'instagram', label: 'Instagram', color: '#C13584' },
      { key: 'linkedIn', label: 'LinkedIn', color: '#0A66C2' },
      { key: 'youTube', label: 'YouTube', color: '#FF0000' },
      { key: 'twitter', label: 'Twitter / X', color: '#111111' },
    ];
    return map
      .map((m) => ({ ...m, url: externalUrl(s[m.key]) }))
      .filter((m) => !!m.url);
  }

  get workingHours(): { day: string; isClosed: boolean; hours: string }[] {
    const list = this.business?.businessWorkingHoursDtoList || [];
    return [...list]
      .sort((a, b) => a.dayOfWeek - b.dayOfWeek)
      .map((d) => ({
        day: this.dayNames[d.dayOfWeek] || '-',
        isClosed: d.isClosed,
        hours: d.isClosed
          ? 'Closed'
          : `${this.formatTime(d.openTime)} - ${this.formatTime(d.closeTime)}`,
      }));
  }

  get galleryItems() {
    return [...(this.business?.businessGalleryDtoList || [])].sort(
      (a, b) => (a.displayOrder || 0) - (b.displayOrder || 0),
    );
  }

  formatTime(time?: string): string {
    if (!time) return '-';
    const [hStr, mStr] = time.split(':');
    let h = parseInt(hStr, 10);
    const period = h >= 12 ? 'PM' : 'AM';
    h = h % 12;
    if (h === 0) h = 12;
    return `${h}:${mStr} ${period}`;
  }

  getInitials(name?: string | null): string {
    if (!name || !name.trim()) return '?';
    const parts = name.trim().split(/\s+/);
    return parts
      .slice(0, 2)
      .map((p) => p.charAt(0).toUpperCase())
      .join('');
  }

  avatarGradient(name?: string | null): string {
    const str = name || '?';
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      hash = str.charCodeAt(i) + ((hash << 5) - hash);
    }
    const idx = Math.abs(hash) % this.avatarPalette.length;
    const c1 = this.avatarPalette[idx];
    const c2 = this.avatarPalette[(idx + 2) % this.avatarPalette.length];
    return `linear-gradient(135deg, ${c1}, ${c2})`;
  }

  deleteBusiness(item: BusinessListItem, event: Event) {
    event.stopPropagation();

    const confirmDelete = confirm(
      `Are you sure you want to delete "${item.businessName}"?`,
    );

    if (!confirmDelete) return;

    this.businessService.deleteBusiness(Number(item.businessId)).subscribe(
      () => {
        this.businesses = this.businesses.filter(
          (b) => b.businessId !== item.businessId,
        );
      },
      (error) => {
        alert('Failed to delete business');
      },
    );
  }

  // ================== Contact / CTA helpers ==================

  get callHref(): string {
    const mobile = this.business?.businessContactDto?.mobile;
    return mobile ? `tel:${mobile}` : '';
  }

  get whatsappHref(): string {
    const wa = this.business?.businessContactDto?.whatsApp;
    if (!wa) return '';
    const digits = String(wa).replace(/[^\d]/g, '');
    return `https://wa.me/${digits}`;
  }

  get mailHref(): string {
    const email = this.business?.businessContactDto?.email;
    return email ? `mailto:${email}` : '';
  }

  /** "View on Google Maps" (rating strip and sidebar card). */
  get googleMapsHref(): string {
    const address = this.business?.businessAddressDto;
    return googleMapsUrl({
      placeUrl: this.googleRating?.mapsUrl,
      savedUrl: address?.googleMapURL,
      name: this.business?.businessName,
      address: address?.address?.trim() || this.fullAddress,
    });
  }

  // ---------- Saved / Wishlist state ----------
  savedBusiness = false;
  savingBusiness = false;

  wishlistedBusiness = false;
  wishlistingBusiness = false;

  /** businessOfferingIds the user has wishlisted (API-backed). */
  private wishlistedOfferingIds = new Set<number>();
  private wishlistBusy = new Set<number>();

  private get currentUserId(): number {
    return Number(localStorage.getItem('id')) || 0;
  }

  private requireLogin(action: string): number | null {
    const uid = this.currentUserId;
    if (!uid) {
      this.showNotification(`Please log in to ${action}.`);
      return null;
    }
    return uid;
  }

  private loadUserFlags(): void {
    const uid = this.currentUserId;
    if (!uid || !this.business?.id) return;

    this.businessService.isBusinessSaved(uid, this.business.id).subscribe(
      (v) => (this.savedBusiness = !!v),
      () => (this.savedBusiness = false),
    );

    this.businessService.isBusinessWishlisted(uid, this.business.id).subscribe(
      (v) => (this.wishlistedBusiness = !!v),
      () => (this.wishlistedBusiness = false),
    );

    this.wishlist.load(true);
  }

  toggleSaved(): void {
    if (!this.business || this.savingBusiness) return;
    const uid = this.requireLogin('save this business');
    if (!uid) return;

    const wasSaved = this.savedBusiness;
    this.savedBusiness = !wasSaved; // optimistic
    this.savingBusiness = true;

    const call$ = wasSaved
      ? this.businessService.unsaveBusiness(uid, this.business.id)
      : this.businessService.saveBusinessForUser(uid, this.business.id);

    call$.subscribe(
      () => {
        this.savingBusiness = false;
        this.showNotification(
          wasSaved ? 'Removed from saved businesses' : 'Business saved',
        );
        if (!wasSaved) {
          this.trackBusiness(BusinessAnalyticsEventType.SavedBusiness);
        }
      },
      () => {
        this.savedBusiness = wasSaved; // revert
        this.savingBusiness = false;
        this.showNotification('Something went wrong. Please try again.');
      },
    );
  }

  toggleBusinessWishlist(): void {
    if (!this.business || this.wishlistingBusiness) return;
    const uid = this.requireLogin('use your wishlist');
    if (!uid) return;

    const was = this.wishlistedBusiness;
    this.wishlistedBusiness = !was;
    this.wishlistingBusiness = true;

    const call$ = was
      ? this.businessService.removeBusinessFromWishlist(uid, this.business.id)
      : this.businessService.addBusinessToWishlist(uid, this.business.id);

    call$.subscribe(
      () => {
        this.wishlistingBusiness = false;
        this.showNotification(
          was ? 'Removed from wishlist' : 'Added to wishlist',
        );
        if (!was) this.trackBusiness(BusinessAnalyticsEventType.Wishlist);
      },
      () => {
        this.wishlistedBusiness = was;
        this.wishlistingBusiness = false;
        this.showNotification('Something went wrong. Please try again.');
      },
    );
  }

  /** Quick highlight chips shown in the left sidebar while browsing
   * offerings - trust signals pulled from data already on the business. */
  get highlights(): { icon: string; label: string }[] {
    const items: { icon: string; label: string }[] = [];
    if (this.isBusinessVerified) {
      items.push({ icon: 'verified', label: 'Verified Business' });
    }
    if (this.business?.establishedYear) {
      items.push({
        icon: 'schedule',
        label: `Trusted since ${this.business.establishedYear}`,
      });
    }
    if (this.reviews.length > 0) {
      items.push({
        icon: 'star',
        label: `${this.averageRating} rated by customers`,
      });
    }
    if (this.business?.businessContactDto?.whatsApp) {
      items.push({ icon: 'support_agent', label: 'Quick support' });
    }
    return items;
  }

  /**
   * Opens the Enquiry dialog for the business (POST
   * Business/create-business-enquiry). `context` is an optional offering
   * name the enquiry relates to.
   */
  inquire(context?: string): void {
    this.trackBusiness(BusinessAnalyticsEventType.Enquiry);
    // this.addOffer();
    if (!this.business?.id) return;
    this.leadDialog.open({
      mode: 'enquiry',
      businessId: Number(this.business.id),
      businessName: this.business.businessName || '',
      offeringName: context || null,
    });
  }

  /** Opens the Request a Quote dialog (POST Business/create-business-quote-request). */
  requestQuote(): void {
    this.trackBusiness(BusinessAnalyticsEventType.Enquiry);
    if (!this.business?.id) return;
    this.leadDialog.open({
      mode: 'quote',
      businessId: Number(this.business.id),
      businessName: this.business.businessName || '',
    });
  }

  get websiteHref(): string {
    const raw = (this.business as any)?.website?.trim();
    if (!raw) return '';
    return /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
  }

  // ================== Offering Types ==================

  loadOfferingTypes(): void {
    if (!this.business?.businessCategoryId) return;

    this.offeringTypesLoading = true;
    this.availableOfferingTypes = [];

    this.businessService
      .getOfferingTypesByBusinessCategory(this.business.businessCategoryId)
      .subscribe(
        (types) => {
          this.availableOfferingTypes = types || [];
          this.offeringTypesLoading = false;
          this.offeringFilter = 'all';
          // Every offering type is loaded together so the tab strip can
          // show an accurate count next to each tab.
          this.loadAllOfferings();
        },
        () => {
          this.availableOfferingTypes = [];
          this.offeringTypesLoading = false;
        },
      );
  }

  loadAllOfferings(): void {
    if (!this.business?.id) return;

    this.catalogLoading = true;
    this.offeringsLoading = true;
    this.catalogItems = [];
    this.offerings = [];

    const hasProduct = this.availableOfferingTypes.some(
      (t) => Number(t.value) === Number(OfferingType.Product),
    );
    const hasService = this.availableOfferingTypes.some(
      (t) => Number(t.value) === Number(OfferingType.Service),
    );
    const hasOther = this.availableOfferingTypes.some(
      (t) =>
        Number(t.value) !== Number(OfferingType.Product) &&
        Number(t.value) !== Number(OfferingType.Service),
    );

    forkJoin({
      products: hasProduct
        ? this.businessService.getBusinessProducts(this.business.id)
        : of([]),
      services: hasService
        ? this.businessService.getBusinessServices(this.business.id)
        : of([]),
      offerings: hasOther
        ? this.businessService.getBusinessOfferingsByBusinessId(
            this.business.id,
            this.selectedSubCategoryId,
            null,
          )
        : of([]),
    }).subscribe(
      ({ products, services, offerings }) => {
        this.rawProducts = products || [];
        this.rawServices = services || [];
        this.catalogItems = [
          ...this.rawProducts.map((p) => this.mapProductToCatalogItem(p)),
          ...this.rawServices.map((s) => this.mapServiceToCatalogItem(s)),
        ];
        this.offerings = (offerings || []).filter(
          (o) =>
            Number(o.offeringType) !== Number(OfferingType.Product) &&
            Number(o.offeringType) !== Number(OfferingType.Service),
        );
        this.catalogLoading = false;
        this.offeringsLoading = false;
        this.currentPage = 1;
        this.resetFilterIfEmpty();
      },
      () => {
        this.catalogItems = [];
        this.offerings = [];
        this.catalogLoading = false;
        this.offeringsLoading = false;
      },
    );
  }

  get analyticsOfferings(): AnalyticsOfferingItem[] {
    const products: AnalyticsOfferingItem[] = this.rawProducts.map((p) => ({
      id: p.id,
      name: p.name,
      imageUrl:
        (p.images?.find((i) => i.isPrimary) || p.images?.[0])?.imageUrl || '',
      isActive: p.availabilityStatus === 'InStock',
      kind: 'product' as const,
    }));

    const services: AnalyticsOfferingItem[] = this.rawServices.map((s) => {
      const imgs: any[] = (s as any).images || [];
      const primary = imgs.find((i) => i.isPrimary) || imgs[0];
      return {
        id: s.id,
        name: s.serviceName,
        imageUrl: primary?.imageUrl || '',
        isActive: s.availabilityStatus === 'Available',
        kind: 'service' as const,
      };
    });

    const offerings: AnalyticsOfferingItem[] = this.offerings.map((o) => ({
      id: o.id,
      name: o.name,
      imageUrl: (o as any).imageUrl || '',
      isActive: o.isActive,
      kind: 'offering' as const,
    }));

    return [...products, ...services, ...offerings];
  }

  // ================== Products (catalog) ==================

  private mapProductToCatalogItem(p: BusinessProductDto): CatalogItem {
    const primaryImage =
      p.images?.find((img) => img.isPrimary) || p.images?.[0];

    return {
      id: p.id,
      type: 'product',
      name: p.name,
      category: '',
      price: p.price,
      discountPercentage: p.discountPercentage || 0,
      priceOnRequest: p.priceOnRequest === 'Yes',
      priceUnit: p.priceUnit || '',
      imageUrl: primaryImage?.imageUrl || '',
      subCategoryId: p.productSubCategoryId,
    };
  }

  private mapServiceToCatalogItem(s: BusinessServiceDto): CatalogItem {
    const primaryImage: any =
      (s as any).images?.find((img: any) => img.isPrimary) ||
      (s as any).images?.[0];

    const displayPrice = s.minimumPrice || 0;
    const priceOnRequest = s.pricingType === 'CustomQuote' || false;

    return {
      id: s.id,
      type: 'service',
      name: s.serviceName,
      category: '',
      price: displayPrice,
      discountPercentage: 0,
      priceOnRequest: priceOnRequest,
      priceUnit: this.getServicePriceUnit(s.pricingType),
      imageUrl: primaryImage?.imageUrl || '',
      minimumPrice: s.minimumPrice,
      maximumPrice: s.maximumPrice,
      pricingType: s.pricingType,
      pricingTypeDisplay:
        this.pricingTypeDisplayMap[s.pricingType] || s.pricingType,
      subCategoryId: s.serviceSubCategoryId,
    };
  }

  get displayMobile(): string {
    const raw = String(this.business?.businessContactDto?.mobile ?? '').trim();
    if (!raw) return '';

    const digits = raw.replace(/[^\d]/g, '');
    if (raw.startsWith('+')) return raw;
    if (raw.startsWith('00')) return '+' + raw.slice(2);
    if (digits.length > 10 && digits.startsWith('91')) return '+' + digits;

    return `+91 ${raw}`;
  }

  private getServicePriceUnit(pricingType: string): string {
    return this.priceUnitMap[pricingType] || '';
  }

  discountedPrice(item: CatalogItem): number {
    if (!item.discountPercentage) return item.price;
    return Math.round(
      item.price - (item.price * item.discountPercentage) / 100,
    );
  }

  addProduct(): void {
    this.editingProduct = null;
    this.addProductPanelOpen = true;
  }

  addService(): void {
    this.editingService = null;
    this.addServicePanelOpen = true;
  }

  editProduct(item: CatalogItem): void {
    this.businessService.getBusinessProductDetails(item.id).subscribe(
      (full) => {
        this.editingProduct = full;
        this.addProductPanelOpen = true;
      },
      () => {
        const product = this.rawProducts.find((p) => p.id === item.id);
        if (product) {
          this.editingProduct = product;
          this.addProductPanelOpen = true;
        }
      },
    );
  }

  editService(item: CatalogItem): void {
    this.businessService.getBusinessServiceDetails(item.id).subscribe(
      (full) => {
        this.editingService = full;
        this.addServicePanelOpen = true;
      },
      () => {
        const service = this.rawServices.find((s) => s.id === item.id);
        if (service) {
          this.editingService = service;
          this.addServicePanelOpen = true;
        }
      },
    );
  }

  closeAddProductPanel(): void {
    this.addProductPanelOpen = false;
    this.editingProduct = null;
  }

  closeAddServicePanel(): void {
    this.addServicePanelOpen = false;
    this.editingService = null;
  }

  onProductSaved(): void {
    this.closeAddProductPanel();
    this.loadAllOfferings();
  }

  onServiceSaved(): void {
    this.closeAddServicePanel();
    this.loadAllOfferings();
  }

  viewCatalogItem(item: CatalogItem): void {
    if (item.type === 'product') {
      const product = this.rawProducts.find((p) => p.id === item.id);
      if (product) {
        this.quickViewProduct = product;
        this.quickViewOpen = true;
      }
    } else {
      const service = this.rawServices.find((s) => s.id === item.id);
      if (service) {
        this.quickViewService = service;
        this.quickViewServiceOpen = true;
      }
    }
  }

  closeQuickView(): void {
    this.quickViewOpen = false;
    this.quickViewProduct = null;
  }

  closeServiceQuickView(): void {
    this.quickViewServiceOpen = false;
    this.quickViewService = null;
  }

  viewFullProductDetails(): void {
    if (!this.quickViewProduct) return;
    const { id, name } = this.quickViewProduct;
    this.closeQuickView();
    this.openOfferingPage('product', id, name);
  }

  viewFullServiceDetails(): void {
    if (!this.quickViewService) return;
    const { id, serviceName } = this.quickViewService;
    this.closeServiceQuickView();
    this.openOfferingPage('service', id, serviceName);
  }

  /** Navigates to an offering's SEO URL (legacy URL only if the business
   * GUID is somehow unknown), passing contact / owner info as router state. */
  private openOfferingPage(
    kind: OfferingKind,
    id: number,
    name: string,
    extraState: Record<string, unknown> = {},
  ): void {
    const cmds =
      buildOfferingCommands(this.business as any, kind, id, name) ??
      legacyOfferingCommands(kind, id);
    this.router.navigate(cmds, {
      state: {
        isOwner: this.isOwner,
        contactMobile: this.business?.businessContactDto?.mobile || '',
        contactWhatsApp: this.business?.businessContactDto?.whatsApp || '',
        ...extraState,
      },
    });
  }

  closeOfferingQuickView(): void {
    this.quickViewOfferingOpen = false;
    this.quickViewOffering = null;
  }

  viewFullOfferingDetails(): void {
    if (!this.quickViewOffering) return;
    const offering = this.quickViewOffering;
    this.closeOfferingQuickView();
    this.openOfferingPage('offering', offering.id, offering.name, { offering });
  }

  // ================== Offerings (generic types: Course, MedicalService, etc.) ==================

  /** Offerings/catalog items narrowed by sub-category + search only (not by
   * offering-type tab) - the base set the tab counts and the type filter
   * both draw from. */
  private get searchedCatalogItems(): CatalogItem[] {
    const term = this.offeringSearch.trim().toLowerCase();
    return this.catalogItems.filter((item) => {
      const matchesSubCategory =
        this.selectedSubCategoryId === null ||
        Number(item.subCategoryId) === Number(this.selectedSubCategoryId);

      const matchesSearch =
        !term ||
        item.name.toLowerCase().includes(term) ||
        (item.category || '').toLowerCase().includes(term);

      return matchesSubCategory && matchesSearch;
    });
  }

  private get searchedOfferings(): BusinessOfferingDto[] {
    const term = this.offeringSearch.trim().toLowerCase();
    return this.offerings.filter((item) => {
      const matchesSub =
        this.selectedSubCategoryId === null ||
        Number(item.subCategoryId) === Number(this.selectedSubCategoryId);
      return matchesSub && (!term || item.name.toLowerCase().includes(term));
    });
  }

  get filteredOfferings(): BusinessOfferingDto[] {
    const items = this.searchedOfferings;
    if (this.offeringFilter === 'all') return items;
    return items.filter(
      (item) => Number(item.offeringType) === Number(this.offeringFilter),
    );
  }

  get filteredCatalogItems(): CatalogItem[] {
    const items = this.searchedCatalogItems;
    if (this.offeringFilter === 'all') return items;

    const wantType: 'product' | 'service' | null = this.isProductFilter
      ? 'product'
      : this.isServiceFilter
        ? 'service'
        : null;

    if (!wantType) return [];
    return items.filter((item) => item.type === wantType);
  }

  /** Count of listings for a given offering-type tab (or 'all'), respecting
   * the current sub-category and search filters but not the tab itself -
   * this is what's rendered as the badge on each tab. */
  getOfferingTypeCount(value: OfferingType | 'all'): number {
    if (value === 'all') {
      return this.searchedCatalogItems.length + this.searchedOfferings.length;
    }
    if (Number(value) === Number(this.OfferingType.Product)) {
      return this.searchedCatalogItems.filter((i) => i.type === 'product')
        .length;
    }
    if (Number(value) === Number(this.OfferingType.Service)) {
      return this.searchedCatalogItems.filter((i) => i.type === 'service')
        .length;
    }
    return this.searchedOfferings.filter(
      (o) => Number(o.offeringType) === Number(value),
    ).length;
  }

  get catalogHeading(): string {
    if (this.offeringFilter === OfferingType.Product) return 'Products';
    if (this.offeringFilter === OfferingType.Service) return 'Services';
    return 'Offerings';
  }

  get currentFilterLabel(): string {
    if (this.offeringFilter === 'all') return 'Offerings';
    const match = this.availableOfferingTypes.find(
      (t) => Number(t.value) === Number(this.offeringFilter),
    );
    return match?.name || 'Offerings';
  }

  /**
   * availableOfferingTypes only lists the types configured for the business
   * category, but a business can hold offerings of other types, so those are
   * resolved from the full type list.
   */
  getOfferingTypeLabel(type: OfferingType): string {
    const match = this.availableOfferingTypes.find(
      (t) => Number(t.value) === Number(type),
    );
    return (
      match?.name ||
      OFFERING_TYPE_OPTIONS.find((o) => Number(o.value) === Number(type))
        ?.label ||
      'Offering'
    );
  }

  private resetFilterIfEmpty(): void {
    if (
      this.offeringFilter !== 'all' &&
      this.getOfferingTypeCount(this.offeringFilter as OfferingType) === 0
    ) {
      this.offeringFilter = 'all';
    }
  }

  addOffering(type?: OfferingType): void {
    this.editingOffering = null;
    this.addOfferingPresetType = type ?? null;
    this.addOfferingPanelOpen = true;
  }

  editOffering(item: BusinessOfferingDto): void {
    this.editingOffering = { ...item };
    this.addOfferingPresetType = item.offeringType;
    this.addOfferingPanelOpen = true;
  }

  isOfferingTypeActive(value: OfferingType | 'all'): boolean {
    if (value === 'all') return this.offeringFilter === 'all';
    return Number(this.offeringFilter) === Number(value);
  }

  viewOffering(item: BusinessOfferingDto): void {
    if (this.isOwner && !this.viewingAsPublic) {
      this.editOffering(item);
    }
  }

  closeAddOfferingPanel(): void {
    this.addOfferingPanelOpen = false;
    this.editingOffering = null;
    this.addOfferingPresetType = null;
  }

  onOfferingSaved(): void {
    this.closeAddOfferingPanel();
    this.loadAllOfferings();
  }

  // ---------- "Delete" in the edit panels: always the edited item's own id ----------

  deleteEditedProduct(): void {
    const p = this.editingProduct;
    if (p) this.deleteEdited(p.id, p.name, 'Product', () => this.onProductSaved());
  }

  deleteEditedService(): void {
    const s = this.editingService;
    if (s) this.deleteEdited(s.id, s.serviceName, 'Service', () => this.onServiceSaved());
  }

  deleteEditedOffering(): void {
    const o = this.editingOffering;
    if (!o) return;
    const type = OFFERING_TYPE_OPTIONS.find(
      (t) => Number(t.value) === Number(o.offeringType),
    );
    this.deleteEdited(o.id, o.name, type?.label || 'Offering', () => this.onOfferingSaved());
  }

  private deleteEdited(
    offeringId: number,
    name: string,
    typeLabel: string,
    onDeleted: () => void,
  ): void {
    if (!this.business || !this.isOwner) return;
    this.offeringDelete.open(this.business, { offeringId, name, typeLabel }, onDeleted);
  }

  // ================== Unified offering cards + pagination ==================

  readonly pageSize = 6;
  currentPage = 1;

  onOfferingSearchChange(): void {
    this.currentPage = 1;
    this.resetFilterIfEmpty();
  }
  onSortChange(): void {
    this.currentPage = 1;
  }

  private cardKey(kind: OfferingCard['kind'], id: number): string {
    return `${kind}:${id}`;
  }

  /** Maps a card to its OfferingType (Product/Service come from the enum). */
  private offeringTypeOfCard(card: OfferingCard): OfferingType {
    if (card.kind === 'product') return OfferingType.Product;
    if (card.kind === 'service') return OfferingType.Service;
    return card.offeringType as OfferingType;
  }

  isWishlisted(card: OfferingCard): boolean {
    return this.wishlist.has(card.refId);
  }

  toggleWishlist(card: OfferingCard, event: Event): void {
    event.stopPropagation();
    const label =
      card.kind === 'product'
        ? 'Product'
        : card.kind === 'service'
          ? 'Service'
          : this.getOfferingTypeLabel(card.offeringType as OfferingType);
    this.wishlist.toggle(card.refId, label);
  }

  /** All catalog items + generic offerings, narrowed by sub-category,
   * search and the active offering-type tab, normalized into one shape so
   * they can share a single grid, sort and pagination. */
  get allCards(): OfferingCard[] {
    const cards: OfferingCard[] = [];

    this.visibleCatalogItems.forEach((item, i) => {
      cards.push({
        key: this.cardKey(item.type, item.id),
        kind: item.type,
        refId: item.id,
        name: item.name,
        description:
          item.type === 'service' && item.pricingTypeDisplay
            ? item.pricingTypeDisplay
            : undefined,
        price: item.price,
        finalPrice: this.discountedPrice(item),
        discountPercentage: item.discountPercentage,
        priceOnRequest: item.priceOnRequest,
        priceUnit: item.priceUnit,
        imageUrl: item.imageUrl,
        icon: item.type === 'product' ? 'inventory_2' : 'design_services',
        badge: item.type === 'product' ? 'Product' : 'Service',
        subCategoryId: item.subCategoryId,
        sortIndex: i,
      });
    });

    this.visibleOfferingItems.forEach((item, i) => {
      cards.push({
        key: this.cardKey('offering', item.id),
        kind: 'offering',
        refId: item.id,
        name: item.name,
        description: (item as any).description,
        price: item.price,
        finalPrice: item.price,
        discountPercentage: 0,
        priceOnRequest: false,
        priceUnit: '',
        imageUrl: (item as any).imageUrl || '',
        icon: this.getOfferingTypeIcon(item.offeringType),
        badge: this.getOfferingTypeLabel(item.offeringType),
        offeringType: item.offeringType,
        sortIndex: this.visibleCatalogItems.length + i,
      });
    });

    return this.sortCards(cards);
  }

  private sortCards(cards: OfferingCard[]): OfferingCard[] {
    const list = [...cards];
    switch (this.sortBy) {
      case 'priceLow':
        return list.sort((a, b) => a.finalPrice - b.finalPrice);
      case 'priceHigh':
        return list.sort((a, b) => b.finalPrice - a.finalPrice);
      case 'name':
        return list.sort((a, b) => a.name.localeCompare(b.name));
      case 'latest':
      default:
        return list.sort((a, b) => b.sortIndex - a.sortIndex);
    }
  }

  get totalCards(): number {
    return this.allCards.length;
  }

  get totalPages(): number {
    return Math.max(1, Math.ceil(this.totalCards / this.pageSize));
  }

  get currentPageSafe(): number {
    return Math.min(Math.max(1, this.currentPage), this.totalPages);
  }

  get pagedCards(): OfferingCard[] {
    const start = (this.currentPageSafe - 1) * this.pageSize;
    return this.allCards.slice(start, start + this.pageSize);
  }

  get pageStart(): number {
    return this.totalCards === 0
      ? 0
      : (this.currentPageSafe - 1) * this.pageSize + 1;
  }

  get pageEnd(): number {
    return Math.min(this.currentPageSafe * this.pageSize, this.totalCards);
  }

  /** Compact page-number list with ellipses for large page counts, e.g.
   * [1, 2, 3, -1, 9, 10] where -1 renders as "…". */
  get pageNumbers(): number[] {
    const total = this.totalPages;
    const current = this.currentPageSafe;
    if (total <= 7) {
      return Array.from({ length: total }, (_, i) => i + 1);
    }

    const pages = new Set<number>([1, total, current]);
    if (current - 1 > 1) pages.add(current - 1);
    if (current + 1 < total) pages.add(current + 1);

    const sorted = Array.from(pages).sort((a, b) => a - b);
    const result: number[] = [];
    for (let i = 0; i < sorted.length; i++) {
      if (i > 0 && sorted[i] - sorted[i - 1] > 1) {
        result.push(-1);
      }
      result.push(sorted[i]);
    }
    return result;
  }

  goToPage(page: number): void {
    if (page < 1 || page > this.totalPages) return;
    this.currentPage = page;
  }

  trackByCard(_index: number, card: OfferingCard): string {
    return card.key;
  }

  viewCard(card: OfferingCard): void {
    if (card.kind === 'product') {
      const product = this.rawProducts.find((p) => p.id === card.refId);
      if (product) {
        this.quickViewProduct = product;
        this.quickViewOpen = true;
      }
    } else if (card.kind === 'service') {
      const service = this.rawServices.find((s) => s.id === card.refId);
      if (service) {
        this.quickViewService = service;
        this.quickViewServiceOpen = true;
      }
    } else {
      const offering = this.offerings.find((o) => o.id === card.refId);
      if (offering) {
        this.quickViewOffering = offering;
        this.quickViewOfferingOpen = true;
      }
    }
  }

  editCard(card: OfferingCard): void {
    if (card.kind === 'product') {
      this.businessService.getBusinessProductDetails(card.refId).subscribe(
        (full) => {
          this.editingProduct = full;
          this.addProductPanelOpen = true;
        },
        () => {
          const product = this.rawProducts.find((p) => p.id === card.refId);
          if (product) {
            this.editingProduct = product;
            this.addProductPanelOpen = true;
          }
        },
      );
    } else if (card.kind === 'service') {
      this.businessService.getBusinessServiceDetails(card.refId).subscribe(
        (full) => {
          this.editingService = full;
          this.addServicePanelOpen = true;
        },
        () => {
          const service = this.rawServices.find((s) => s.id === card.refId);
          if (service) {
            this.editingService = service;
            this.addServicePanelOpen = true;
          }
        },
      );
    } else {
      const offering = this.offerings.find((o) => o.id === card.refId);
      if (offering) {
        this.editOffering(offering);
      }
    }
  }

  // ================== Offers ==================

  loadOffers(): void {
    if (!this.business?.id) return;
    this.offersLoading = true;

    this.businessService.getBusinessOffers(this.business.id).subscribe(
      (data) => {
        this.offers = data || [];
        this.offersLoading = false;
      },
      (error) => {
        this.offers = [];
        this.offersLoading = false;
      },
    );
  }

  addOffer(): void {
    this.editingOffer = null;
    this.addOfferPanelOpen = true;
  }

  editOffer(offer: BusinessOfferDto): void {
    this.editingOffer = { ...offer };
    this.addOfferPanelOpen = true;
  }

  closeAddOfferPanel(): void {
    this.addOfferPanelOpen = false;
    this.editingOffer = null;
  }

  onOfferSaved(): void {
    this.closeAddOfferPanel();
    this.loadOffers();
  }

  deleteOffer(offerId: number, event: Event): void {
    event.stopPropagation();
    if (confirm('Are you sure you want to delete this offer?')) {
      this.loadOffers();
    }
  }

  isOfferActive(offer: BusinessOfferDto): boolean {
    if (!offer.isActive) return false;
    const now = new Date();
    const startDate = new Date(offer.startDate);
    const endDate = new Date(offer.endDate);
    return now >= startDate && now <= endDate;
  }

  getDaysLeft(offer: BusinessOfferDto): number {
    const now = new Date();
    const endDate = new Date(offer.endDate);
    const diffTime = endDate.getTime() - now.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return Math.max(0, diffDays);
  }

  // ================== Google rating ==================

  /** Google's rating of this business; null hides it. Not Claxified reviews. */
  googleRating: GoogleRating | null = null;
  /** Business whose answer (a rating, or "none") `googleRating` holds. */
  private googleRatingFor: number | null = null;
  private googleRatingSub?: Subscription;

  private loadGoogleRating(): void {
    const businessId = Number(this.business?.id) || null;
    // Same business loaded again (e.g. after editing it): keep the answer.
    if (businessId && businessId === this.googleRatingFor) return;

    // Cancels the previous business's request and drops its rating.
    this.googleRatingSub?.unsubscribe();
    this.googleRating = null;
    this.googleRatingFor = null;
    if (!businessId) return;

    // Previous implementation: GET Business/{id}/google-rating on every
    // profile view, which ran into Google's rate limit. Replaced by the stored
    // rating below (same data as the listing cards).
    //
    // // Rating already received with the business or the listing page. The
    // // request below refreshes it and adds the Google Maps link of the place.
    // const known =
    //   readGoogleRating(this.business?.googlePlace) ??
    //   getListedRating(businessId);
    // this.googleRating = known;
    //
    // this.googleRatingSub = this.businessService
    //   .getGoogleRating(businessId)
    //   .subscribe({
    //     next: (rating) => {
    //       this.googleRating = rating ?? known;
    //       this.googleRatingFor = businessId;
    //     },
    //     error: (error) =>
    //       console.error('Google rating could not be loaded:', error?.status),
    //   });

    const included = readGoogleRating(this.business?.googlePlace);
    if (included) {
      this.googleRating = included;
      this.googleRatingFor = businessId;
      return;
    }

    this.googleRatingSub = this.businessService
      .getStoredGoogleRating(businessId)
      .subscribe({
        next: (rating) => {
          this.googleRating = rating;
          this.googleRatingFor = businessId;
        },
        // A real failure, not "no Google rating": the profile stays usable
        // and the next load of this business asks again.
        error: (error) =>
          console.error('Google rating could not be loaded:', error?.status),
      });
  }

  // ================== Reviews ==================

  loadReviews(): void {
    if (!this.business?.id) return;
    this.reviewsLoading = true;

    this.businessService.getBusinessReviews(this.business.id).subscribe(
      (data) => {
        this.reviews = data || [];
        this.reviewsLoading = false;
      },
      (error) => {
        this.reviews = [];
        this.reviewsLoading = false;
      },
    );
  }

  addReview(): void {
    this.editingReview = null;
    this.addReviewPanelOpen = true;
  }

  closeAddReviewPanel(): void {
    this.addReviewPanelOpen = false;
    this.editingReview = null;
  }

  onReviewSaved(): void {
    this.closeAddReviewPanel();
    this.loadReviews();
  }

  replyToReview(review: BusinessReviewDto): void {
    this.replyingToReview = review;
    this.replyText = review.businessReply || '';
    const reply = prompt('Enter your reply:', review.businessReply || '');
    if (reply !== null) {
      review.businessReply = reply;
      review.businessReplyDate = new Date().toISOString();
      this.loadReviews();
    }
  }

  getStarArray(rating: number): number[] {
    return Array(Math.min(5, Math.floor(rating))).fill(0);
  }

  getEmptyStarArray(rating: number): number[] {
    return Array(Math.min(5, 5 - Math.floor(rating))).fill(0);
  }

  get isOtherOfferingFilter(): boolean {
    // true for 'all' minus product/service is handled separately;
    // this is specifically "a concrete non-product/non-service type is selected"
    return this.offeringFilter !== 'all' && !this.isProductOrServiceFilter;
  }

  get showCatalogSection(): boolean {
    // Product/Service grid should show for 'all' or when explicitly filtered to Product/Service
    return this.offeringFilter === 'all' || this.isProductOrServiceFilter;
  }

  get showGenericOfferingsSection(): boolean {
    // Generic offerings (Course, MedicalService, Event, etc.) should show for 'all'
    // OR when the selected filter is anything other than Product/Service.
    return this.offeringFilter === 'all' || this.isOtherOfferingFilter;
  }

  get isOfferingsSectionLoading(): boolean {
    return this.catalogLoading || this.offeringsLoading;
  }

  get visibleCatalogItems(): CatalogItem[] {
    return this.showCatalogSection ? this.filteredCatalogItems : [];
  }

  get visibleOfferingItems(): BusinessOfferingDto[] {
    return this.showGenericOfferingsSection ? this.filteredOfferings : [];
  }

  get hasAnyOfferingResults(): boolean {
    return this.totalCards > 0;
  }

  get emptyOfferingsMessage(): string {
    if (this.offeringSearch) return 'No results match your search.';
    if (this.isProductFilter) return 'No products listed yet.';
    if (this.isServiceFilter) return 'No services listed yet.';
    if (this.isOtherOfferingFilter) {
      return `No ${this.currentFilterLabel.toLowerCase()} listed yet.`;
    }
    return 'No products or services listed yet.';
  }

  get verificationItems(): {
    label: string;
    verified: boolean;
    weight: number;
  }[] {
    if (!this.business) return [];

    const v = this.business.businessVerificationDto;
    const c = this.business.businessContactDto;
    const has = (val: unknown) => !!val?.toString().trim();

    return [
      { label: 'Mobile', verified: has(c?.mobile), weight: 25 },
      { label: 'WhatsApp', verified: has(c?.whatsApp), weight: 25 },
      { label: 'Business', verified: true, weight: 25 },
      { label: 'Email', verified: has(c?.email), weight: 15 },
      { label: 'GST', verified: v?.isGSTVerified === 1, weight: 10 },
    ];
  }

  get trustScore(): number {
    return this.verificationItems
      .filter((i) => i.verified)
      .reduce((sum, i) => sum + i.weight, 0);
  }

  get heroGalleryTiles() {
    return this.galleryItems.slice(0, 3);
  }

  get heroGalleryLayout(): number {
    const n = this.galleryItems.length;
    return n > 3 ? 4 : n;
  }

  get heroMoreBg(): string {
    const img = this.galleryItems[3];
    return img ? img.thumbnailUrl || img.imageUrl : '';
  }

  get galleryTotal(): number {
    return this.galleryItems.length;
  }
}
