import { Component, OnDestroy, OnInit } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { MatDialogRef } from '@angular/material/dialog';
import { Router } from '@angular/router';
import { UserService } from '../../../user/service/user.service';
import { BusinessService } from '../../service/business.service';
import { buildBusinessCommands } from '../../utils/business-url.util';
import {
  BusinessRegisterRequest,
  BusinessSubCategoryMapping,
} from '../../model/Business';
import { MatSnackBar } from '@angular/material/snack-bar';
import { CommonService } from 'src/app/shared/service/common.service';
import {
  LocationSelection,
  emptyLocationSelection,
  normalizeLocationId,
  toApiLocationId,
} from 'src/app/shared/location/location.model';
import { Overlay } from '@angular/cdk/overlay';
import { MAT_SELECT_SCROLL_STRATEGY } from '@angular/material/select';
import { Observable, of, Subject, Subscription } from 'rxjs';
import {
  catchError,
  debounceTime,
  map,
  startWith,
  switchMap,
} from 'rxjs/operators';
import { GooglePlaceSuggestion, splitPlaceText } from '../../model/google-place';

/** Fewest characters that trigger a Google business search. */
export const GOOGLE_PLACES_MIN_CHARS = 2;
/** Wait after the last keystroke before searching. */
export const GOOGLE_PLACES_DEBOUNCE_MS = 300;

/** A dropdown row: Google's text split into name and address. */
export interface GooglePlaceOption {
  googlePlaceId: string;
  name: string;
  address: string;
}

type PlaceSearchState = 'idle' | 'loading' | 'results' | 'empty' | 'error';

interface PlaceSearchOutcome {
  term: string;
  state: PlaceSearchState;
  options: GooglePlaceOption[];
}

export function selectRepositionScrollStrategy(overlay: Overlay) {
  return () => overlay.scrollStrategies.reposition();
}

@Component({
  selector: 'app-business-login',
  templateUrl: './business-login.component.html',
  styleUrls: ['./business-login.component.css'],

  providers: [
    {
      provide: MAT_SELECT_SCROLL_STRATEGY,
      useFactory: selectRepositionScrollStrategy,
      deps: [Overlay],
    },
  ],
})
export class BusinessLoginComponent implements OnInit, OnDestroy {
  // Category and sub category use <app-searchable-select>: it closes on an
  // outside click, Escape or a second click on the field without selecting
  // anything, so the old document-click workaround for mat-select is gone.

  // ===================== BASIC DETAILS =====================

  businessName: string = '';
  /**
   * Set only by picking a Google result, and cleared as soon as the name is
   * edited. Not the Claxified business ID.
   */
  googlePlaceId: string | null = null;
  placeOptions: GooglePlaceOption[] = [];
  placeSearchState: PlaceSearchState = 'idle';
  private placeTerms$ = new Subject<string>();
  private placeSearchSub?: Subscription;
  private placeSessionToken = this.generateGuid();
  /** Text that `placeOptions` belongs to. */
  private searchedTerm = '';
  phoneNumber: string = '';
  userName: string = '';
  loggedInUserId: number = 0;

  // ===================== FORM STEPS =====================

  showAdditionalFields: boolean = false;
  otpSent: boolean = false;

  // ===================== OTP =====================

  otp: string = '';
  otpDigits: string[] = ['', '', '', ''];
  otpMessage: boolean = false;
  otpFailed: boolean = false;
  unauthorizedUser: boolean = false;
  registering: boolean = false;
  resendCountdown: number = 30;
  resendTimer: any;
  resendEnabled: boolean = false;

  // ===================== BASIC VALIDATION =====================

  businessNameErrorMessage: boolean = false;
  phoneNumberErrorMessage: boolean = false;
  otpErrorMessage: boolean = false;
  validBusinessNameMessage: boolean = false;
  validPhoneNumberMessage: boolean = false;
  validOTPMessage: boolean = false;
  validUserNameMessage: boolean = false;
  disableSendOTPButton: boolean = false;

  // ===================== BUSINESS DETAILS =====================

  businessCategoryId: number = 0;
  selectedBusinessSubCategoryIds: number[] = [];
  businessTypeId: number = 0;
  sellerTypeId: number = 0;
  pincode: string = '';
  state: string = '';
  city: string = '';
  nearBy: string = '';
  country: string = 'India';
  // ID-based location captured by <app-location-selector>.
  cityId: number | null = null;
  nearById: number | null = null;
  locationSelection: LocationSelection = emptyLocationSelection();

  // ===================== BUSINESS VALIDATION =====================

  businessCategoryErrorMessage: boolean = false;
  businessSubCategoryErrorMessage: boolean = false;
  businessTypeErrorMessage: boolean = false;
  sellerTypeErrorMessage: boolean = false;
  pincodeErrorMessage: boolean = false;
  stateErrorMessage: boolean = false;
  cityErrorMessage: boolean = false;
  nearByErrorMessage: boolean = false;

  // ===================== DROPDOWN DATA =====================

  businessCategories: any[] = [];
  businessSubCategories: any[] = [];
  businessTypes: any[] = [];
  sellerTypes: any[] = [];
  dropdownDataLoading: boolean = true;
  categoriesLoading: boolean = false;
  categoriesError: string = '';
  subCategoriesLoading: boolean = false;
  subCategoriesError: string = '';
  private subCategoriesSub?: Subscription;

  // ===================== PINCODE DATA =====================

  postOffices: any[] = [];

  constructor(
    private httpClient: HttpClient,
    private userService: UserService,
    private businessService: BusinessService,
    private commonService: CommonService,
    private router: Router,
    private snackBar: MatSnackBar,
    private dialogRef: MatDialogRef<BusinessLoginComponent>,
  ) {}

  ngOnInit() {
    this.userName = localStorage.getItem('firstName') || '';
    this.loggedInUserId = Number(localStorage.getItem('id')) || 0;
    this.loadDropdownData();
    this.placeSearchSub = this.placeTerms$
      .pipe(
        debounceTime(GOOGLE_PLACES_DEBOUNCE_MS),
        // switchMap cancels the previous request, so an older response can
        // never replace newer results.
        switchMap((term) => this.searchPlaces(term)),
      )
      .subscribe((outcome) => this.applyPlaceOutcome(outcome));
  }

  loadDropdownData() {
    this.dropdownDataLoading = true;

    let pending = 3;

    const done = () => {
      pending--;

      if (pending === 0) {
        this.dropdownDataLoading = false;
      }
    };

    this.loadBusinessCategories(done);

    this.businessService.getBusinessTypes().subscribe({
      next: (data: any) => {
        this.businessTypes = data;
        done();
      },
      error: () => done(),
    });

    this.businessService.getSellerTypes().subscribe({
      next: (data: any) => {
        this.sellerTypes = data;
        done();
      },
      error: () => done(),
    });
  }

  /** GET business categories (also the category dropdown's Retry). */
  loadBusinessCategories(done?: () => void) {
    this.categoriesLoading = true;
    this.categoriesError = '';
    this.businessService.getBusinessCategories().subscribe({
      next: (data: any) => {
        this.businessCategories = Array.isArray(data) ? data : [];
        this.categoriesLoading = false;
        done?.();
      },
      error: () => {
        this.businessCategories = [];
        this.categoriesLoading = false;
        this.categoriesError = "Couldn't load categories.";
        done?.();
      },
    });
  }

  ngOnDestroy() {
    clearInterval(this.resendTimer);
    this.subCategoriesSub?.unsubscribe();
    this.placeSearchSub?.unsubscribe();
  }

  // ===================== GOOGLE PLACES SEARCH =====================

  /** The text typed into Business Name, or the Google result picked for it. */
  onBusinessNameChange(value: string | GooglePlaceOption): void {
    if (typeof value === 'string') {
      this.onBusinessNameTyped(value);
    } else {
      this.selectGooglePlace(value);
    }
  }

  /** Text shown in the box for a picked option. */
  placeDisplayName = (value: string | GooglePlaceOption | null): string =>
    typeof value === 'string' ? value : value?.name || '';

  trackByPlaceId(_: number, option: GooglePlaceOption): string {
    return option.googlePlaceId;
  }

  /** Screen-reader announcement for the dropdown state. */
  get placeSearchStatus(): string {
    switch (this.placeSearchState) {
      case 'loading':
        return 'Searching Google';
      case 'empty':
        return 'No Google businesses found';
      case 'error':
        return 'Could not search Google';
      case 'results':
        return `${this.placeOptions.length} Google business${this.placeOptions.length === 1 ? '' : 'es'} found`;
      default:
        return '';
    }
  }

  private onBusinessNameTyped(name: string): void {
    const sameName = name.trim() === this.businessName.trim();
    this.businessName = name;
    if (this.googlePlaceId) {
      if (sameName) return; // e.g. a trailing space: still the picked business
      this.googlePlaceId = null;
    }
    this.validBusinessNameMessage = !this.validateBusinessName();

    const term = name.trim();
    if (term.length < GOOGLE_PLACES_MIN_CHARS) {
      this.resetPlaceSearch();
    } else if (term !== this.searchedTerm || this.placeSearchState === 'error') {
      this.placeSearchState = 'loading';
    }
    this.placeTerms$.next(term); // also drops a pending search
  }

  private selectGooglePlace(place: GooglePlaceOption): void {
    this.businessName = place.name;
    this.googlePlaceId = place.googlePlaceId;
    this.validBusinessNameMessage = false;
    this.businessNameErrorMessage = false;
    this.resetPlaceSearch();
    this.placeTerms$.next(''); // drops a pending search
    this.placeSessionToken = this.generateGuid(); // a pick ends the session
  }

  private searchPlaces(term: string): Observable<PlaceSearchOutcome> {
    if (this.googlePlaceId || term.length < GOOGLE_PLACES_MIN_CHARS) {
      return of({ term, state: 'idle' as PlaceSearchState, options: [] });
    }
    if (term === this.searchedTerm && this.placeSearchState !== 'error') {
      return of({
        term,
        state: (this.placeOptions.length ? 'results' : 'empty') as PlaceSearchState,
        options: this.placeOptions,
      });
    }
    return this.businessService
      .searchGooglePlaces(term, this.placeSessionToken)
      .pipe(
        map((rows) => ({
          term,
          state: (rows.length ? 'results' : 'empty') as PlaceSearchState,
          options: rows.map((row) => ({
            googlePlaceId: row.googlePlaceId,
            ...splitPlaceText(row.businessName, term),
          })),
        })),
        catchError(() =>
          of({ term, state: 'error' as PlaceSearchState, options: [] }),
        ),
        startWith({
          term,
          state: 'loading' as PlaceSearchState,
          options: this.placeOptions,
        }),
      );
  }

  private applyPlaceOutcome(outcome: PlaceSearchOutcome): void {
    // Only results for the text currently in the box are shown.
    if (this.googlePlaceId || outcome.term !== this.businessName.trim()) return;
    this.placeSearchState = outcome.state;
    this.placeOptions = outcome.options;
    if (outcome.state !== 'loading') {
      this.searchedTerm = outcome.state === 'idle' ? '' : outcome.term;
    }
  }

  private resetPlaceSearch(): void {
    this.placeSearchState = 'idle';
    this.placeOptions = [];
    this.searchedTerm = '';
  }

  // ===================== VALIDATORS =====================

  // validateUserName(): boolean {
  //   const regex = /^[a-zA-Z][a-zA-Z ]*$/;
  //   const isValid = regex.test(this.userName);
  //   this.validUserNameMessage = !isValid;
  //   return isValid;
  // }

  validateBusinessName(): boolean {
    // A name picked from Google may hold characters the manual rule rejects
    // ("Empire Restaurant | Kammanahalli"); editing it would drop the Place ID.
    if (this.googlePlaceId) return true;
    const regex = /^[a-zA-Z0-9][a-zA-Z0-9 &.'-]*$/;
    return regex.test(this.businessName);
  }

  validatePhoneNumber(): boolean {
    const regex = /^[0-9]*$/;
    return regex.test(this.phoneNumber);
  }

  validateOTP(): boolean {
    const regex = /^[0-9]*$/;
    return regex.test(this.otp);
  }

  // ===================== LOCATION =====================

  /** Receives every change from <app-location-field> (location autocomplete). */
  onLocationSelected(selection: LocationSelection): void {
    this.locationSelection = selection;
    this.state = selection.state;
    this.city = selection.city;
    this.nearBy = selection.area;
    this.cityId = normalizeLocationId(selection.cityId);
    this.nearById = normalizeLocationId(selection.nearById);
    if (selection.country) this.country = selection.country;
    if (this.state || this.cityId) this.stateErrorMessage = false;
    if (this.city) this.cityErrorMessage = false;
  }

  // ===================== PINCODE =====================
  // PIN code lookup (getAddress) is no longer wired in the template: the
  // location now comes from the State -> City -> Near By selector. Kept for
  // possible future use. Pincode itself is still an optional plain field.

  allowOnlyNumbersPincode(event: any) {
    event.target.value = event.target.value.replace(/[^0-9]/g, '');
    this.pincode = event.target.value;
  }

  getAddress(event: any) {
    const pincode = event.target.value;

    // Clear old address when user changes pincode
    if (pincode.length !== 6) {
      this.state = '';
      this.city = '';
      this.postOffices = [];
      this.nearBy = '';
      return;
    }

    this.commonService.getAddress(pincode).subscribe((data: any) => {
      if (data && data.length > 0 && data[0].PostOffice != null) {
        const address = data[0].PostOffice[0];

        this.state = address.State;
        this.city = address.District;
        this.country = address.Country || 'India';
        this.postOffices = data[0].PostOffice;

        if (this.postOffices.length > 1) {
          this.nearBy = this.postOffices[0].Name;
        } else {
          this.nearBy = address.Name;
        }
      } else {
        this.state = '';
        this.city = '';
        this.postOffices = [];
        this.nearBy = '';
      }
    });
  }

  // ===================== CATEGORY / SUB CATEGORY =====================

  /**
   * Runs only when the user picks a different category (closing the
   * dropdown without a pick changes nothing). Sub categories belong to one
   * category, so the previous picks no longer apply and are cleared.
   */
  onBusinessCategoryChange() {
    this.selectedBusinessSubCategoryIds = [];
    this.businessSubCategories = [];
    this.businessSubCategoryErrorMessage = false;
    if (this.businessCategoryId) this.businessCategoryErrorMessage = false;
    this.loadSubCategories();
  }

  /** GET sub categories of the selected category (also the dropdown's Retry). */
  loadSubCategories() {
    this.subCategoriesSub?.unsubscribe();
    this.subCategoriesError = '';
    this.subCategoriesLoading = false;

    const categoryId = this.businessCategoryId;
    if (!categoryId) {
      return;
    }

    this.subCategoriesLoading = true;
    this.subCategoriesSub = this.businessService
      .getBusinessSubCategories(categoryId)
      .subscribe({
        next: (data: any) => {
          // Ignore a late answer for a category that is no longer selected.
          if (categoryId !== this.businessCategoryId) return;
          this.businessSubCategories = Array.isArray(data) ? data : [];
          this.subCategoriesLoading = false;
        },
        error: () => {
          if (categoryId !== this.businessCategoryId) return;
          this.businessSubCategories = [];
          this.subCategoriesLoading = false;
          this.subCategoriesError = "Couldn't load sub categories.";
        },
      });
  }

  /**
   * Picks changed. A required-field error is cleared once something is
   * picked; an empty selection is reported when the form is submitted
   * (sendOTP), not while the user is still choosing.
   */
  onBusinessSubCategoryChange(selectedIds: number[]): void {
    this.selectedBusinessSubCategoryIds = selectedIds || [];
    if (this.selectedBusinessSubCategoryIds.length) {
      this.businessSubCategoryErrorMessage = false;
    }
  }

  // ===================== STEP 1 -> STEP 2 =====================

  goToAdditionalFields() {
    this.businessNameErrorMessage = false;
    this.validBusinessNameMessage = false;
    this.validUserNameMessage = false;
    this.phoneNumberErrorMessage = false;
    this.validPhoneNumberMessage = false;

    if (!this.businessName || this.businessName.trim().length < 2) {
      this.businessNameErrorMessage = true;
      return;
    }

    if (!this.validateBusinessName()) {
      this.validBusinessNameMessage = true;
      return;
    }

    if (!this.userName || this.userName.trim().length < 2) {
      this.validUserNameMessage = true;
      return;
    }

    // if (!this.validateUserName()) {
    //   this.validUserNameMessage = true;
    //   return;
    // }

    const phoneNumberRegex = /^[0-9]{10}$/;

    if (!phoneNumberRegex.test(this.phoneNumber)) {
      this.phoneNumberErrorMessage = true;
      return;
    }

    this.showAdditionalFields = true;
    this.scrollFormToTop();
  }

  // ===================== STEP 2 -> STEP 1 =====================

  goBackToBasicDetails() {
    this.showAdditionalFields = false;

    this.businessCategoryErrorMessage = false;
    this.businessSubCategoryErrorMessage = false;
    this.businessTypeErrorMessage = false;
    this.sellerTypeErrorMessage = false;
    this.pincodeErrorMessage = false;
    this.stateErrorMessage = false;
    this.cityErrorMessage = false;
    this.nearByErrorMessage = false;

    this.scrollFormToTop();
  }

  // ===================== OTP STEP -> STEP 2 =====================

  goBackFromOtp(): void {
    clearInterval(this.resendTimer);
    this.otpSent = false;
    this.otpMessage = false;
    this.otpFailed = false;
    this.clearOtp();
  }

  private scrollFormToTop(): void {
    setTimeout(() => {
      const element = document.querySelector('.business-login-form-scroll');

      if (element) {
        element.scrollTop = 0;
      }
    });
  }

  // ===================== SEND OTP =====================

  sendOTP() {
    this.businessCategoryErrorMessage = false;
    this.businessSubCategoryErrorMessage = false;
    this.businessTypeErrorMessage = false;
    this.sellerTypeErrorMessage = false;
    this.pincodeErrorMessage = false;
    this.stateErrorMessage = false;
    this.cityErrorMessage = false;
    this.nearByErrorMessage = false;
    this.phoneNumberErrorMessage = false;
    this.businessNameErrorMessage = false;

    if (!this.businessName || this.businessName.trim().length < 2) {
      this.businessNameErrorMessage = true;
      this.showAdditionalFields = false;
      return;
    }

    if (
      !this.userName ||
      this.userName.trim().length < 2
      // || !this.validateUserName()
    ) {
      this.validUserNameMessage = true;
      this.showAdditionalFields = false;
      return;
    }

    const phoneNumberRegex = /^[0-9]{10}$/;

    if (!phoneNumberRegex.test(this.phoneNumber)) {
      this.phoneNumberErrorMessage = true;
      this.showAdditionalFields = false;
      return;
    }

    if (!this.businessCategoryId) {
      this.businessCategoryErrorMessage = true;
      return;
    }

    if (
      !this.selectedBusinessSubCategoryIds ||
      this.selectedBusinessSubCategoryIds.length === 0
    ) {
      this.businessSubCategoryErrorMessage = true;
      return;
    }

    // Pincode is optional now; validate it only when entered.
    const pincodeRegex = /^[0-9]{6}$/;

    if (this.pincode && !pincodeRegex.test(this.pincode)) {
      this.pincodeErrorMessage = true;
      return;
    }

    // The location autocomplete gives a city id; the state name is looked up
    // from it and may still be loading, so it is required only without an id.
    if (!this.cityId && (!this.state || this.state.trim().length < 2)) {
      this.stateErrorMessage = true;
      return;
    }

    if (!this.city || this.city.trim().length < 2) {
      this.cityErrorMessage = true;
      return;
    }

    // Near by is optional: a city alone is a valid location.

    const createdOn = new Date().toISOString();

    this.userService
      .sendLoginOTP(this.phoneNumber, '0.0.0.0', createdOn)
      .subscribe(
        () => {
          this.otpSent = true;
          this.otpMessage = true;
          this.startResendCountdown();

          setTimeout(() => {
            this.otpMessage = false;
          }, 5000);
        },

        () => {
          this.otpFailed = true;

          setTimeout(() => {
            this.otpFailed = false;
          }, 5000);
        },
      );
  }

  // ===================== REGISTER BUSINESS =====================

  registerBusiness() {
    this.otpErrorMessage = false;
    this.unauthorizedUser = false;

    if (!this.otp || this.otp.trim().length === 0) {
      this.otpErrorMessage = true;
      return;
    }

    const otpRegex = /^[0-9]{4,6}$/;

    if (!otpRegex.test(this.otp)) {
      this.otpErrorMessage = true;
      return;
    }

    const now = new Date().toISOString();
    const nowShort = now.slice(0, 23);

    const payload = new BusinessRegisterRequest();

    // ----- USERS -----
    payload.users.otp = Number(this.otp);
    payload.users.mobileNo = this.phoneNumber;
    payload.users.name = this.userName || this.businessName;

    // ----- GOOGLE PLACE (null unless a Google result was picked) -----
    payload.googlePlaceId = this.googlePlaceId;

    // ----- BUSINESS -----
    payload.business.businessName = this.businessName;
    payload.business.tabRefGUID = this.generateGuid();
    payload.business.userId = this.loggedInUserId;
    payload.business.createdBy = this.loggedInUserId;
    payload.business.createdOn = nowShort;
    payload.business.modifiedBy = this.loggedInUserId;
    payload.business.modifiedOn = nowShort;
    payload.business.isDeleted = false;
    payload.business.deletedBy = 0;

    // ----- CATEGORY -----
    payload.business.businessCategoryId = this.businessCategoryId;
    payload.business.businessTypeId = this.businessTypeId;
    payload.business.sellerTypeId = this.sellerTypeId;

    // ----- SUB CATEGORY MAPPINGS -----
    payload.business.businessSubCategoryMappings =
      this.selectedBusinessSubCategoryIds.map((subCategoryId: number) => {
        const mapping = new BusinessSubCategoryMapping();

        mapping.id = 0;
        mapping.businessId = 0;

        mapping.businessSubCategoryId = subCategoryId;
        mapping.businessCategoryId = this.businessCategoryId;

        mapping.createdBy = this.loggedInUserId;
        mapping.createdOn = nowShort;

        mapping.modifiedBy = this.loggedInUserId;
        mapping.modifiedOn = nowShort;

        mapping.isDeleted = false;
        mapping.deletedBy = 0;

        return mapping;
      });

    // ----- CONTACT -----
    payload.business.businessContact.contactPerson =
      this.userName || this.businessName;
    payload.business.businessContact.mobile = this.phoneNumber;
    payload.business.businessContact.createdBy = this.loggedInUserId;
    payload.business.businessContact.createdOn = nowShort;
    payload.business.businessContact.modifiedBy = this.loggedInUserId;
    payload.business.businessContact.modifiedOn = nowShort;
    payload.business.businessContact.isDeleted = false;
    payload.business.businessContact.deletedBy = 0;

    // ----- VERIFICATION -----
    payload.business.businessVerification.createdBy = this.loggedInUserId;
    payload.business.businessVerification.createdOn = nowShort;
    payload.business.businessVerification.modifiedBy = this.loggedInUserId;
    payload.business.businessVerification.modifiedOn = nowShort;
    payload.business.businessVerification.isDeleted = false;
    payload.business.businessVerification.deletedBy = 0;

    // ----- SOCIAL MEDIA -----
    payload.business.businessSocialMedia.createdBy = this.loggedInUserId;
    payload.business.businessSocialMedia.createdOn = nowShort;
    payload.business.businessSocialMedia.modifiedBy = this.loggedInUserId;
    payload.business.businessSocialMedia.modifiedOn = nowShort;
    payload.business.businessSocialMedia.isDeleted = false;
    payload.business.businessSocialMedia.deletedBy = 0;

    // ----- ADDRESS -----
    payload.business.businessAddress.createdBy = this.loggedInUserId;
    payload.business.businessAddress.createdOn = nowShort;
    payload.business.businessAddress.modifiedBy = this.loggedInUserId;
    payload.business.businessAddress.modifiedOn = nowShort;
    payload.business.businessAddress.isDeleted = false;
    payload.business.businessAddress.deletedBy = 0;
    payload.business.businessAddress.pincode = this.pincode;
    payload.business.businessAddress.state = this.state;
    payload.business.businessAddress.city = this.city;
    payload.business.businessAddress.country = this.country;
    payload.business.businessAddress.area = this.nearBy;
    payload.business.businessAddress.cityId = toApiLocationId(this.cityId);
    payload.business.businessAddress.nearById = toApiLocationId(this.nearById);

    // ----- WORKING HOURS -----
    const days = [1, 2, 3, 4, 5, 6, 7];

    payload.business.businessWorkingHoursList = days.map((day) => ({
      createdBy: this.loggedInUserId,
      createdOn: nowShort,
      modifiedBy: this.loggedInUserId,
      modifiedOn: nowShort,
      isDeleted: false,
      deletedDate: nowShort,
      deletedBy: 0,
      id: 0,
      businessId: 0,
      dayOfWeek: day,
      openTime: '09:00',
      closeTime: '18:00',
      isClosed: day === 7,
    }));

    // ----- GALLERY -----
    payload.business.businessGalleryList = [
      {
        createdBy: this.loggedInUserId,
        createdOn: nowShort,
        modifiedBy: this.loggedInUserId,
        modifiedOn: nowShort,
        isDeleted: false,
        deletedDate: nowShort,
        deletedBy: 0,
        id: 0,
        businessId: 0,
        imageUrl: '',
        thumbnailUrl: '',
        caption: '',
        displayOrder: 0,
      },
    ];

    // ----- SAVE -----
    this.registering = true;

    console.log('Business register request payload:', payload);

    this.businessService.saveBusiness(payload).subscribe(
      (data: any) => {
        console.log('Business register API response:', data);

        this.registering = false;

        // Log the user in with the credentials returned by the register API
        // (same keys the normal user login stores)
        if (data?.authToken) {
          localStorage.setItem('authToken', data.authToken);
          localStorage.setItem('role', data.role);
          localStorage.setItem('id', data.id);
          localStorage.setItem('firstName', data.firstName || this.userName);

          if (data.businessId) {
            localStorage.setItem('businessId', data.businessId);
          }

          // Notify headers etc. that the user is now logged in
          this.userService.setData('login');
        }

        this.dialogRef.close();
        this.showNotification('Business Registered Successfully');
        // The backend generates its own tabRefGUID (it ignores the one sent),
        // so look the new business up in the user's list to get the real one.
        this.navigateToNewBusiness(Number(data?.id) || this.loggedInUserId);
      },

      (error) => {
        console.error('Business register API error:', error);
        console.error('Status:', error?.status);
        console.error('Error body:', error?.error);

        this.registering = false;
        this.unauthorizedUser = true;

        setTimeout(() => {
          this.unauthorizedUser = false;
        }, 5000);
      },
    );
  }

  private navigateToNewBusiness(userId: number): void {
    const fallback = () => this.router.navigate(['/business/profile']);

    this.businessService.getUserBusinesses(userId).subscribe(
      (list: any[]) => {
        const name = this.businessName.trim().toLowerCase();
        const matches = (list || []).filter(
          (b) => (b.businessName || '').trim().toLowerCase() === name,
        );
        // newest registration with this name = last one in the list
        const created = matches[matches.length - 1];

        const commands = created
          ? buildBusinessCommands({
              tabRefGUID: created.businessId,
              businessName: created.businessName,
              city: created.city || this.city,
              area: created.area || this.nearBy,
            })
          : null;

        if (commands) {
          this.router.navigate(commands);
        } else {
          fallback();
        }
      },
      () => fallback(),
    );
  }

  // ===================== UTILITIES =====================

  generateGuid(): string {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
      const r = (Math.random() * 16) | 0;
      const v = c === 'x' ? r : (r & 0x3) | 0x8;
      return v.toString(16);
    });
  }

  showNotification(message: string): void {
    this.snackBar.open(message, 'Close', {
      duration: 5000,
      horizontalPosition: 'end',
      verticalPosition: 'top',
    });
  }

  closeDialog() {
    this.dialogRef.close();
  }

  // ===================== OTP COUNTDOWN / RESEND =====================

  startResendCountdown() {
    this.resendEnabled = false;
    this.resendCountdown = 30;

    clearInterval(this.resendTimer);

    this.resendTimer = setInterval(() => {
      this.resendCountdown--;

      if (this.resendCountdown <= 0) {
        clearInterval(this.resendTimer);
        this.resendEnabled = true;
      }
    }, 1000);
  }

  resendOTP() {
    if (this.resendEnabled) {
      this.clearOtp();
      this.sendOTP();
    }
  }

  // ===================== OTP BOXES =====================

  trackByIndex(index: number): number {
    return index;
  }

  onOtpInput(event: Event, index: number): void {
    const input = event.target as HTMLInputElement;
    const digit = input.value.replace(/\D/g, '').slice(-1);
    input.value = digit;
    this.otpDigits[index] = digit;
    this.syncOtp();
    if (digit && index < this.otpDigits.length - 1) {
      this.focusOtpBox(input, index + 1);
    }
  }

  onOtpKeydown(event: KeyboardEvent, index: number): void {
    const input = event.target as HTMLInputElement;
    if (event.key === 'Backspace' && !input.value && index > 0) {
      this.focusOtpBox(input, index - 1);
    } else if (event.key === 'ArrowLeft' && index > 0) {
      this.focusOtpBox(input, index - 1);
    } else if (
      event.key === 'ArrowRight' &&
      index < this.otpDigits.length - 1
    ) {
      this.focusOtpBox(input, index + 1);
    }
  }

  onOtpPaste(event: ClipboardEvent): void {
    event.preventDefault();
    const text = (event.clipboardData?.getData('text') || '')
      .replace(/\D/g, '')
      .slice(0, this.otpDigits.length);
    if (!text) return;
    this.otpDigits = this.otpDigits.map((_, i) => text[i] || '');
    this.syncOtp();
    this.focusOtpBox(
      event.target as HTMLInputElement,
      Math.min(text.length, this.otpDigits.length - 1),
    );
  }

  private syncOtp(): void {
    this.otp = this.otpDigits.join('');
    this.validOTPMessage = false;
    this.otpErrorMessage = false;
  }

  private focusOtpBox(from: HTMLInputElement, index: number): void {
    const boxes = from.parentElement?.querySelectorAll('input');
    (boxes?.[index] as HTMLInputElement | undefined)?.focus();
  }

  private clearOtp(): void {
    this.otpDigits = ['', '', '', ''];
    this.otp = '';
  }
}
