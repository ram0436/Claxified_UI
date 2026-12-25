import { Component } from '@angular/core';
import { PropertyService } from '../../service/property.service';
import { ActivatedRoute, Router } from '@angular/router';
import { SeoService } from 'src/app/shared/service/seo.service';
import { SeoEntityModule } from 'src/app/shared/enum/SeoEntity';
import * as moment from 'moment';
import { ConstructionStatus } from 'src/app/shared/enum/ConstructionStatus';
import { FacingType } from 'src/app/shared/enum/FacingType';
import { FurnishingStatus } from 'src/app/shared/enum/FurnishingStatus';
import { HouseType } from 'src/app/shared/enum/HouseType';
import { ListedBy } from 'src/app/shared/enum/ListBy';
import { PGType } from 'src/app/shared/enum/PGType';
import { ServiceType } from 'src/app/shared/enum/ServiceType';
import { PropertyType } from 'src/app/shared/enum/PropertyType';
import { MatDialog, MatDialogRef } from '@angular/material/dialog';
import { LoginComponent } from '../../../user/component/login/login.component';
import { SignupComponent } from '../../../user/component/signup/signup.component';
import { CommonService } from 'src/app/shared/service/common.service';
import { Location } from '@angular/common';
import { UserService } from 'src/app/modules/user/service/user.service';
import { MatSnackBar } from '@angular/material/snack-bar';
import { AdsReportType } from 'src/app/shared/enum/AdsReportType';
import { AdminDashboardService } from './../../../admin/service/admin-dashboard.service';
import { CategoryNavigationService } from 'src/app/shared/service/category-navigation.service';
import { formatRelativeTime } from '../../../../shared/utils/date-time.util';
import { formatLocation } from 'src/app/shared/location/location-format.util';
import { map } from 'rxjs/operators';
import {
  RecordIssue,
  firstRecord,
  recordIssueFromError,
} from 'src/app/shared/utils/record-issue.util';

@Component({
  selector: 'app-post-details',
  templateUrl: './post-details.component.html',
  styleUrls: ['./post-details.component.css', '../../../module.component.css'],
})
export class PostDetailsComponent {
  postDetails: any;
  isPhoneNumberHidden = true;
  isUserLogedIn: boolean = false;
  dialogRef: MatDialogRef<any> | null = null;
  post: any;
  imagesList: any = [];
  isLoading: boolean = true;
  /** Set when there is no ad to show: it does not exist, or loading failed. */
  loadIssue: RecordIssue | null = null;
  currentDate: Date = new Date();
  imageIndex: number = 0;
  relatedPosts: any = [
    {
      title: 'Iphonr 10',
      price: 15000,
      state: 'Telangana',
      city: 'Hyderabad',
      nearBy: 'Erragadda',
      imageUrl:
        'https://m.media-amazon.com/images/I/61bK6PMOC3L._AC_UF1000,1000_QL80_.jpg',
    },
    {
      title: 'Iphonr 11',
      price: 25000,
      state: 'Telangana',
      city: 'Hyderabad',
      nearBy: 'Moosapet',
      imageUrl:
        'https://m.media-amazon.com/images/I/61bK6PMOC3L._AC_UF1000,1000_QL80_.jpg',
    },
    {
      title: 'Iphonr 12',
      price: 35000,
      state: 'Telangana',
      city: 'Hyderabad',
      nearBy: 'Ameerpet',
      imageUrl:
        'https://m.media-amazon.com/images/I/61bK6PMOC3L._AC_UF1000,1000_QL80_.jpg',
    },
    {
      title: 'Iphonr 13',
      price: 45000,
      state: 'Telangana',
      city: 'Hyderabad',
      nearBy: 'Punjagutta',
      imageUrl:
        'https://m.media-amazon.com/images/I/61bK6PMOC3L._AC_UF1000,1000_QL80_.jpg',
    },
    {
      title: 'Iphonr 14',
      price: 55000,
      state: 'Telangana',
      city: 'Hyderabad',
      nearBy: 'Ameerpet',
      imageUrl:
        'https://m.media-amazon.com/images/I/61bK6PMOC3L._AC_UF1000,1000_QL80_.jpg',
    },
    {
      title: 'Iphonr 15',
      price: 65000,
      state: 'Telangana',
      city: 'Hyderabad',
      nearBy: 'Punjagutta',
      imageUrl:
        'https://m.media-amazon.com/images/I/61bK6PMOC3L._AC_UF1000,1000_QL80_.jpg',
    },
  ];
  itemsPerPage = 4;
  currentPage = 0;
  houseTypes = Object.keys(HouseType).map((key: any) => ({
    label: key,
    id: HouseType[key],
  }));
  furnishingStatus = Object.keys(FurnishingStatus).map((key: any) => ({
    label: key,
    id: FurnishingStatus[key],
  }));
  constructionStatus = Object.keys(ConstructionStatus).map((key: any) => ({
    label: key,
    id: ConstructionStatus[key],
  }));
  listedBy = Object.keys(ListedBy).map((key: any) => ({
    label: key,
    id: ListedBy[key],
  }));
  facingTypes = Object.keys(FacingType).map((key: any) => ({
    label: key,
    id: FacingType[key],
  }));
  serviceTypes = Object.keys(ServiceType).map((key: any) => ({
    label: key,
    id: ServiceType[key],
  }));
  pgTypes = Object.keys(PGType).map((key: any) => ({
    label: key,
    id: PGType[key],
  }));
  bachelorsAllowed = [
    { label: 'No', value: false },
    { label: 'Yes', value: true },
  ];
  mealsIncluded = [
    { label: 'No', value: false },
    { label: 'Yes', value: true },
  ];
  numberOfBedRooms = [1, 2, 3, 4];
  numberOfBathRooms = [1, 2, 3, 4];
  carParking = [1, 2, 3, 4];
  houeseType: { label: any; id: string }[] = [];
  furnishing: { label: any; id: string }[] = [];
  listed_By: { label: any; id: string }[] = [];
  facingType: { label: any; id: string }[] = [];
  serviceType: { label: any; id: string }[] = [];
  pgType: { label: any; id: string }[] = [];
  construction_status: { label: any; id: string }[] = [];
  propertyData: any = {
    houseType: 0,
    serviceType: 0,
    bedrooms: 0,
    bathrooms: 0,
    furnishingStatus: 0,
    constructionStatus: 0,
    listedBy: 0,
    superBuildUpArea: 0,
    carpetArea: 0,
    bachelorAllowed: true,
    maintenanceCharge: 0,
    totalFloors: 0,
    floorNumber: 0,
    carParking: 0,
    facingType: 0,
    projectName: '',
    plotArea: 0,
    lenght: 0, // spll misatake
    breadth: 0,
    isMealIncluded: true,
    pgType: 0,
  };
  houseApartmentsSale = [
    'houseType',
    'bedrooms',
    'bathrooms',
    'furnishingStatus',
    'constructionStatus',
    'listedBy',
    'superBuildUpArea',
    'carpetArea',
    'maintenanceCharge',
    'totalFloors',
    'floorNumber',
    'carParking',
    'facingType',
    'projectName',
  ];
  houseApartmentsRent = [
    'houseType',
    'bedrooms',
    'bathrooms',
    'furnishingStatus',
    'constructionStatus',
    'listedBy',
    'superBuildUpArea',
    'carpetArea',
    'bachelorAllowed',
    'maintenanceCharge',
    'totalFloors',
    'floorNumber',
    'carParking',
    'facingType',
    'projectName',
  ];
  landsAndPlots = [
    'serviceType',
    'listedBy',
    'plotArea',
    'lenght',
    'breadth',
    'facingType',
    'projectName',
  ];
  shopsAndOfcRent = [
    'furnishingStatus',
    'listedBy',
    'superBuildUpArea',
    'carpetArea',
    'maintenanceCharge',
    'carParking',
    'bathrooms',
    'projectName',
  ];
  shopsAndOfcSale = [
    'furnishingStatus',
    'constructionStatus',
    'listedBy',
    'superBuiltupArea',
    'carpetArea',
    'maintenanceCharge',
    'carParking',
    'bathrooms',
    'projectName',
  ];
  pgAndGuestHouses = [
    'subType',
    'furnishingStatus',
    'listedBy',
    'carParking',
    'mealsIncluded',
  ];
  isZoomed: boolean = false;

  reporterClicked = false;

  iconName = 'arrow_drop_down';

  isFavorite: boolean = false;

  showReportOptions: boolean = false;
  currentSlideIndex = 0;
  carouselItems = [
    "Beware of buyers asking to use 'Claxified delivery' or 'Payments on Claxified' for anything",
    'Access Claxified portal from claxified.com and do not follow links sent by other users',
    'Share photos and ask lots of questions about the items you are buying and selling',
    "Don't reply to email addresses hidden in text and pictures",
    "Use the 'Report ad' button if something found illegal/unethical",
  ];
  mainCategories: any = [];
  subCategories: any = [];

  reportDetail: string = '';
  adsReportType: AdsReportType = AdsReportType.Others;
  adTabRefGuid: string = '';
  showSuccessMessage: boolean = false;
  selectedRadioValue: number | null = null;
  showOptionWarning: boolean = false;

  productId: string = '';
  categoryId: string = '';
  favoriteStatus: { [key: string]: boolean } = {};

  isAdmin: boolean = false;
  constructor(
    private propertyService: PropertyService,
    private route: ActivatedRoute,
    private seo: SeoService,
    private router: Router,
    private dialog: MatDialog,
    private AdminDashboardService: AdminDashboardService,
    private commonService: CommonService,
    private location: Location,
    private UserService: UserService,
    private snackBar: MatSnackBar,
    private categoryNav: CategoryNavigationService,
  ) {
    this.route.paramMap.subscribe((params) => {
      this.adTabRefGuid =
        params.get('id') || this.route.snapshot.data['postGuid'] || '';
    });
  }

  verifyAdd(categoryId: number, tableRefGuid: string): void {
    if (this.isAdmin) {
      this.route.queryParams.subscribe((params) => {
        this.AdminDashboardService.verifyAd(categoryId, tableRefGuid).subscribe(
          (response: any) => {
            this.adVerifiedNotification('Ad verified successfully');
          },
          (error: any) => {
            this.adVerifiedNotification('Cannot verify this ad');
          },
        );
      });
    }
  }

  adVerifiedNotification(message: string): void {
    this.snackBar.open(message, 'Close', {
      duration: 5000,
      horizontalPosition: 'end',
      verticalPosition: 'top',
    });
    this.router.navigateByUrl('/my-claxified/admin-overview');
  }

  ngOnInit() {
    var role = localStorage.getItem('role');
    if (role != null && role == 'Admin') this.isAdmin = true;
    else this.isAdmin = false;
    this.getMainCategories();
    var tableRefGuid;
    this.route.paramMap.subscribe((params) => {
      tableRefGuid =
        params.get('id') || this.route.snapshot.data['postGuid'] || null;
    });
    if (tableRefGuid != null) {
      this.getPropertyPost(tableRefGuid);
    } else {
      // The link names no known ad ('') or it could not be looked up (null).
      this.showLoadIssue(
        this.route.snapshot.data['postGuid'] === null ? 'error' : 'missing',
      );
    }
  }

  setAdsReportType(value: number) {
    this.adsReportType = value;
    this.handleRadioSelection(value);
  }

  handleRadioSelection(value: number) {
    if (this.selectedRadioValue === value) {
      this.selectedRadioValue = null;
    } else {
      this.selectedRadioValue = value;
    }
  }

  sendReport() {
    const isRadioButtonSelected = this.selectedRadioValue !== null;
    // const isReportDetailProvided = this.reportDetail && this.reportDetail.trim().length > 0;

    this.showOptionWarning = false;
    // this.showDetailWarning = false;

    if (!isRadioButtonSelected) {
      this.showOptionWarning = true;
      return;
    }

    const userId = localStorage.getItem('id');

    const reportPayload = {
      id: 0,
      adTabRefGuid: this.adTabRefGuid,
      adsReportType: this.adsReportType,
      reportDetail: this.reportDetail,
      createdBy: localStorage.getItem('id'),
      createdOn: new Date().toISOString(),
    };

    this.UserService.AdReportByUser(reportPayload).subscribe(
      (response: any) => {
        this.reportDetail = '';
        this.selectedRadioValue = null;
        this.toggleReportOptions();

        // this.showSuccessMessage = true;
        // setTimeout(() => {
        //   this.showSuccessMessage = false;
        // }, 3000);
        this.showNotification('Your report has been successfully submitted.');
      },
      (error: any) => {
        // Handle error response, if needed
        // console.error('Error sending report:', error);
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

  toggleReportOptions() {
    if (localStorage.getItem('id') != null) {
      this.showReportOptions = !this.showReportOptions;
      this.reporterClicked = !this.reporterClicked;
      this.iconName = this.showReportOptions
        ? 'arrow_drop_up'
        : 'arrow_drop_down';
      this.showOptionWarning = false;
      // this.showDetailWarning = false;
      this.selectedRadioValue = null;
      this.reportDetail = '';
    } else {
      this.openLoginModal();
    }
  }

  // toggleFavorite(event: Event) {
  //   event.preventDefault();
  //   event.stopPropagation();
  //   this.isFavorite = !this.isFavorite;
  // }

  toggleFavorite(event: Event, productId: string, categoryId: string) {
    event.preventDefault();
    event.stopPropagation();

    if (localStorage.getItem('id') != null) {
      // Check if the card has a favorite status, if not, set it to false
      this.favoriteStatus[productId] = this.favoriteStatus[productId] || false;

      // Toggle the favorite status for the specific card
      this.favoriteStatus[productId] = !this.favoriteStatus[productId];

      if (this.favoriteStatus[productId]) {
        this.addToWishlist(productId, categoryId);
      } else {
        // Remove from wishlist API call (if applicable)
        // Implement this method if you have a remove from wishlist functionality
      }
    } else {
      this.openLoginModal();
    }
  }

  addToWishlist(productId: string, categoryId: string) {
    const wishlistItem = {
      id: 0,
      productId: productId,
      categoryId: categoryId,
      createdBy: localStorage.getItem('id'),
      createdOn: new Date().toISOString(),
    };

    this.UserService.AddWishList(wishlistItem).subscribe(
      (response: any) => {
        // Handle success response, if needed
      },
      (error: any) => {
        // console.error('Error adding to Wishlist:', error);
      },
    );
  }

  formatPrice(price: number): string {
    const roundedPrice = Math.round(price);

    const formattedPrice = roundedPrice.toLocaleString('en-IN');

    return formattedPrice;
  }

  prevItem() {
    this.currentSlideIndex =
      (this.currentSlideIndex - 1 + this.carouselItems.length) %
      this.carouselItems.length;
    this.updateButtonState();
  }

  nextItem() {
    this.currentSlideIndex =
      (this.currentSlideIndex + 1) % this.carouselItems.length;
    this.updateButtonState();
  }

  updateButtonState() {
    const isFirstItem = this.currentSlideIndex === 0;
    const isLastItem = this.currentSlideIndex === this.carouselItems.length - 1;

    const prevButton = document.querySelector('.prev');
    const nextButton = document.querySelector('.next');

    if (prevButton) {
      prevButton.classList.toggle('disabled', isFirstItem);
    }

    if (nextButton) {
      nextButton.classList.toggle('disabled', isLastItem);
    }
  }

  // toggleReportOptions() {
  //   this.showReportOptions = !this.showReportOptions;
  //   this.reporterClicked = !this.reporterClicked;
  //   this.iconName = this.showReportOptions ? 'arrow_drop_up' : 'arrow_drop_down';
  // }

  zoomIn() {
    this.isZoomed = !this.isZoomed;

    // Toggle a class to style the expanded image
    const imgElement = document.querySelector('.postImgCont');
    if (imgElement) {
      imgElement.classList.toggle('zoomed');
    }
  }

  closeZoom() {
    this.isZoomed = false;
    const imgElement = document.querySelector('.postImgCont');
    if (imgElement) {
      imgElement.classList.remove('zoomed');
    }
  }

  goBack() {
    // this.router.navigate(['/Properties/view-posts'], {
    //   queryParams: {
    //     type: 'Property',
    //     sub: 11
    //   }
    // });
    this.location.back();
  }

  private showLoadIssue(issue: RecordIssue): void {
    this.isLoading = false;
    this.loadIssue = issue;
  }

  getPropertyPost(guid: any) {
    this.propertyService.getPropertyPostById(guid).pipe(map((data) => firstRecord<any>(data))).subscribe({
      next: (post) => {
        if (!post) {
          this.showLoadIssue('missing');
          return;
        }
        this.postDetails = post;
        this.seo.applyClassifiedAdSeo(SeoEntityModule.Properties, this.postDetails, this.route, guid);
        this.getSubCategory(this.postDetails.categoryId);
        this.isLoading = false;
        this.imagesList = this.postDetails.propertyImageList;
        this.houeseType = this.houseTypes.filter(
          (houseType) => houseType.id == this.postDetails.houseType,
        );
        if (this.houeseType.length > 0)
          this.postDetails.houseType = this.houeseType[0].label;
        this.furnishing = this.furnishingStatus.filter(
          (furnishing) => furnishing.id == this.postDetails.furnishingStatus,
        );
        if (this.furnishing.length > 0)
          this.postDetails.furnishingStatus = this.furnishing[0].label;
        this.listed_By = this.listedBy.filter(
          (listedBy) => listedBy.id == this.postDetails.listedBy,
        );
        if (this.listed_By.length > 0)
          this.postDetails.listedBy = this.listed_By[0].label;
        this.facingType = this.facingTypes.filter(
          (facingType) => facingType.id == this.postDetails.facingType,
        );
        if (this.facingType.length > 0)
          this.postDetails.facingType = this.facingType[0].label;
        this.serviceType = this.serviceTypes.filter(
          (serviceType) => serviceType.id == this.postDetails.serviceType,
        );
        if (this.serviceType.length > 0)
          this.postDetails.serviceType = this.serviceType[0].label;
        this.pgType = this.pgTypes.filter(
          (pgType) => pgType.id == this.postDetails.pgType,
        );
        if (this.pgType.length > 0)
          this.postDetails.pgType = this.pgType[0].label;
        this.construction_status = this.constructionStatus.filter(
          (status) => status.id == this.postDetails.constructionStatus,
        );
        if (this.construction_status.length > 0)
          this.postDetails.constructionStatus = this.construction_status[0].label;
      },
      error: (error) => this.showLoadIssue(recordIssueFromError(error)),
    });
  }
  /** Posted time, e.g. "5 minutes ago" (server UTC timestamp, see date-time.util). */
  formatDate(date: any): string {
    return formatRelativeTime(date);
  }
  setActiveImage(index: number) {
    this.imageIndex = index;
  }

  showPrevious() {
    if (this.imageIndex > 0) this.imageIndex--;
  }

  showNext() {
    if (this.imageIndex < this.imagesList.length - 1) this.imageIndex++;
  }
  handleNext(): void {
    if (
      this.currentPage <
      Math.ceil(this.relatedPosts.length / this.itemsPerPage) - 1
    ) {
      this.currentPage++;
    }
  }

  handlePrev(): void {
    if (this.currentPage > 0) {
      this.currentPage--;
    }
  }
  get displayedItems(): any[] {
    const start = this.currentPage * this.itemsPerPage;
    const end = start + this.itemsPerPage;
    return this.relatedPosts.slice(start, end);
  }
  getProperties(dataItem: any) {
    var properties: any = [];
    var propertiesToShow: any = [];
    switch (dataItem.subCategoryId) {
      case PropertyType.ForRentHousesApartments: {
        propertiesToShow = this.houseApartmentsRent;
        break;
      }
      case PropertyType.ForSaleHousesApartments: {
        propertiesToShow = this.houseApartmentsSale;
        break;
      }
      case PropertyType.LandsAndPlot: {
        propertiesToShow = this.landsAndPlots;
        break;
      }
      case PropertyType.ForRentShopOffices: {
        propertiesToShow = this.shopsAndOfcRent;
        break;
      }
      case PropertyType.ForSaleShopsOffices: {
        propertiesToShow = this.shopsAndOfcSale;
        break;
      }
      case PropertyType.PGAndGuestHouses: {
        propertiesToShow = this.pgAndGuestHouses;
        break;
      }
    }
    Object.keys(dataItem).forEach((key) => {
      if (propertiesToShow.includes(key)) {
        properties.push({ label: key, value: dataItem[key] });
      }
    });
    return properties;
  }

  capitalizeFirstWord(inputString: string): string {
    if (!inputString) return '';
    const words = inputString.split(' ');
    for (let i = 0; i < words.length; i++) {
      words[i] = words[i].charAt(0).toUpperCase() + words[i].slice(1);
    }
    return words.join(' ');
  }

  openLoginModal() {
    if (this.dialogRef) {
      this.dialogRef.close();
    }

    this.dialogRef = this.dialog.open(LoginComponent, {
      panelClass: 'login-dialog-container',
      autoFocus: false,
    });

    const dialogRefElement = document.querySelector('.custom-dialog-container');
    if (dialogRefElement) {
      dialogRefElement.setAttribute('style', 'margin-top: 85px');
    }

    this.dialogRef.afterClosed().subscribe((result) => {
      if (localStorage.getItem('authToken') != null) this.isUserLogedIn = true;
    });
  }

  revealPhoneNumber() {
    if (localStorage.getItem('id') != null)
      this.isPhoneNumberHidden = !this.isPhoneNumberHidden;
    else this.openLoginModal();
  }
  getMainCategoryName(id: number) {
    let mainCategory = this.mainCategories.find((cat: any) => cat.id == id);
    return mainCategory != null ? mainCategory.categoryName : '';
  }
  getSubCategoryName(id: number) {
    let subCategory = this.subCategories.find((cat: any) => cat.id == id);
    return subCategory != null ? subCategory.subCategoryName : '';
  }
  getMainCategories() {
    this.commonService.getAllCategory().subscribe((res) => {
      this.mainCategories = res;
    });
  }
  getSubCategory(id: number) {
    this.commonService.getSubCategoryByCategoryId(id).subscribe((res) => {
      this.subCategories = res;
    });
  }

  formatDetailLabel(label: string): string {
    if (!label) return '';
    return label.replace(/([a-z0-9])([A-Z])/g, '$1 $2');
  }

  formatDetailValue(value: any): string {
    if (value === null || value === undefined) return '—';
    const v = String(value).trim();
    if (!v || v.toLowerCase() === 'string') return '—';

    if (!isNaN(Number(v))) return v;

    return v
      .replace(/([A-Z])([A-Z][a-z])/g, '$1 $2')
      .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
      .replace(/([a-zA-Z])([0-9])/g, '$1 $2')
      .replace(/_/g, ' ')
      .trim();
  }

  getDetailIcon(label: string): string {
    const key = (label || '').toLowerCase();

    if (key.includes('bed')) return 'king_bed';
    if (key.includes('bath') || key.includes('toilet')) return 'bathtub';
    if (key.includes('furnish')) return 'chair';
    if (key.includes('listed') || key.includes('postedby')) return 'badge';
    if (
      key.includes('super') ||
      key.includes('builtup') ||
      key.includes('area')
    )
      return 'square_foot';
    if (key.includes('carpet')) return 'crop_square';
    if (key.includes('maintenance')) return 'build_circle';
    if (key.includes('parking')) return 'local_parking';
    if (key.includes('project')) return 'apartment';
    if (key.includes('floor')) return 'layers';
    if (key.includes('facing')) return 'explore';
    if (key.includes('age')) return 'schedule';
    if (key.includes('water')) return 'water_drop';
    if (key.includes('power') || key.includes('backup')) return 'power';
    if (key.includes('lift')) return 'elevator';
    if (key.includes('security')) return 'security';
    if (key.includes('gym')) return 'fitness_center';
    if (key.includes('pool') || key.includes('swim')) return 'pool';
    if (key.includes('garden') || key.includes('park')) return 'park';
    if (key.includes('price') || key.includes('rent')) return 'sell';
    if (key.includes('type')) return 'category';
    if (key.includes('size')) return 'straighten';
    if (key.includes('year')) return 'event';

    return 'info';
  }

  /** Returns '—' for empty values and for the placeholder "string" the API sometimes sends. */
  displayValue(value: any): string {
    if (value === null || value === undefined) return '—';
    const v = String(value).trim();
    return !v || v.toLowerCase() === 'string' ? '—' : v;
  }

  /** Splits the mobile field into individual numbers (handles , / ; | separators). */
  get phoneNumbers(): string[] {
    return String(this.postDetails?.mobile || '')
      .split(/[,/;|]+/)
      .map((n) => n.trim())
      .filter((n) => n && n.toLowerCase() !== 'string');
  }

  private maskPhone(num: string): string {
    return num.length > 4 ? num.slice(0, -4) + 'XXXX' : 'XXXX';
  }

  /** Every number is masked until Reveal is clicked. */
  get displayPhone(): string {
    if (!this.phoneNumbers.length) return 'Not Available';
    return this.phoneNumbers
      .map((n) => (this.isPhoneNumberHidden ? this.maskPhone(n) : n))
      .join(', ');
  }

  goToPostsListing(subCategoryId?: number): void {
    const mainCategory = this.mainCategories.find(
      (cat: any) => cat.id == this.postDetails?.categoryId,
    );

    if (!mainCategory) {
      this.router.navigate(['/classified-ads']);
      return;
    }

    this.categoryNav.goToPostsListing(mainCategory.categoryName, subCategoryId);
  }

  get formattedLocation(): string {
    if (!this.postDetails) return '';
    return formatLocation(
      this.postDetails.nearBy,
      this.postDetails.city,
      this.postDetails.state,
    );
  }
}
