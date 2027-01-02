import { Injectable } from '@angular/core';
import {
  HttpClient,
  HttpErrorResponse,
  HttpParameterCodec,
  HttpParams,
} from '@angular/common/http';
import {
  catchError,
  forkJoin,
  map,
  Observable,
  of,
  shareReplay,
  Subject,
  switchMap,
  tap,
  throwError,
} from 'rxjs';
import {
  forgetBusinessSlug,
  getCachedBusinessGuid,
  isFullGuid,
  rememberBusinessGuids,
} from '../utils/business-url.util';
import { environment } from 'src/environments/environment';
import {
  BusinessCityCount,
  BusinessDirectoryItem,
  BusinessSearchQuery,
  BusinessSearchResult,
  BusinessListItem,
  BusinessViewDto,
  BusinessProduct,
  ProductCategoryDto,
  ProductSubCategoryDto,
  BusinessProductDto,
  BusinessOffer,
  BusinessOfferDto,
  BusinessReview,
  BusinessReviewDto,
  BusinessServicePayload,
  BusinessServiceDto,
  AttributeMasterDto,
  AttributeMasterIdDto,
  AttributeMasterListItem,
  CategoryAttributeMappingPayload,
  CategoryAttributeMappingDto,
  BusinessOfferingDto,
  OfferingTypeOptionDto,
  OfferingCombinedSavePayload,
  WishlistBusinessOffering,
  WishlistBusiness,
  SavedBusiness,
} from '../model/Business';
import {
  GooglePlaceSuggestion,
  GoogleInternalRatingResponse,
  GoogleRating,
  GoogleRatingResponse,
  readGoogleRating,
  getListedRating,
  rememberListedRatings,
} from '../model/google-place';
import { EntityType } from '../enum/business-product.enum';
import { OfferingType } from '../enum/business-offering.enum';
import {
  AnalyticsGranularity,
  BusinessAnalyticsEventType,
  BusinessOfferingAnalyticsEventType,
} from '../model/business-analytics';
import { normalizeLocationId } from 'src/app/shared/location/location.model';
import {
  BusinessClaimRequest,
  BusinessClaimResponse,
} from '../model/business-claim';
import {
  BusinessEnquiryPayload,
  BusinessQuoteRequestPayload,
  LeadSubmitOutcome,
  readLeadResponse,
} from '../model/business-enquiry';
import {
  ReceivedEnquiry,
  ReceivedQuote,
  readReceivedEnquiries,
  readReceivedQuotes,
} from '../model/business-lead-inbox';
import {
  RecordNotFoundError,
  firstRecord,
} from 'src/app/shared/utils/record-issue.util';

/**
 * Encodes query values with encodeURIComponent. Angular's default codec leaves
 * characters such as '+' unencoded, which the server would read as a space.
 */
const STRICT_PARAM_CODEC: HttpParameterCodec = {
  encodeKey: (k) => encodeURIComponent(k),
  encodeValue: (v) => encodeURIComponent(v),
  decodeKey: (k) => decodeURIComponent(k),
  decodeValue: (v) => decodeURIComponent(v),
};

const OFFERING_DETAIL_ENDPOINT: Partial<Record<number, string>> = {
  [OfferingType.Course]: 'offering-course',
  [OfferingType.MedicalService]: 'offering-medical-service',
  [OfferingType.MenuItem]: 'offering-menu-item',
  [OfferingType.RoomAccommodation]: 'offering-accommodation',
  [OfferingType.Property]: 'offering-property',
  [OfferingType.RentalVehicle]: 'offering-rental-vehicle',
  [OfferingType.Event]: 'offering-event',
  [OfferingType.TourPackage]: 'offering-tour-package',
  [OfferingType.MembershipPlan]: 'offering-membership-plan',
};

/**
 * PUT Business/{path}: every update endpoint in the API contract. The API uses
 * two styles: the offering id in the URL, or (last four) the create URL with
 * the PUT method and the offering id only in the body (businessOffering.id).
 * The POST endpoints are create only, so a type missing here (Product,
 * Service) cannot be updated until the API provides an endpoint for it.
 */
const OFFERING_UPDATE_PATH: Partial<Record<number, (id: number) => string>> = {
  [OfferingType.Course]: (id) => `UpdateOfferingCourse/${id}`,
  [OfferingType.MedicalService]: (id) => `UpdateOfferingMedicalService/${id}`,
  [OfferingType.MenuItem]: (id) => `UpdateOfferingMenuItem/${id}`,
  [OfferingType.RoomAccommodation]: (id) => `UpdateOfferingAccommodation/${id}`,
  [OfferingType.Property]: (id) => `UpdateOfferingProperty/${id}`,
  [OfferingType.RentalVehicle]: () => 'offering-rental-vehicle',
  [OfferingType.Event]: () => 'offering-event',
  [OfferingType.TourPackage]: () => 'offering-tour-package',
  [OfferingType.MembershipPlan]: () => 'offering-membership-plan',
};

export function hasOfferingUpdateEndpoint(
  type: OfferingType | number | null,
): boolean {
  return !!OFFERING_UPDATE_PATH[Number(type)];
}

/** Query parameters accepted by the paginated Business/List endpoint. */
export interface BusinessListQuery {
  pageIndex: number;
  pageSize: number;
  businessCategoryId?: number | null;
  businessTypeId?: number | null;
  sellerTypeId?: number | null;
}

/** Normalized response shape for Business/List. */
export interface BusinessListResponse {
  items: BusinessDirectoryItem[];
  totalCount: number;
  pageIndex: number;
  pageSize: number;
}

@Injectable({
  providedIn: 'root',
})
export class BusinessService {
  private baseUrl = environment.baseUrl;
  private dataSubject = new Subject<any>();

  private businessUpdatedSource = new Subject<{
    businessId: string;
    businessName: string;
    logoUrl: string;
  }>();

  businessUpdated$ = this.businessUpdatedSource.asObservable();

  /** Page size used when getBusinessList() reads the whole directory. */
  private readonly ALL_PAGE_SIZE = 100;

  constructor(private http: HttpClient) {}

  saveSearchHistory(term: string): Observable<boolean> {
    return this.http.post<boolean>(
      `${this.baseUrl}Business/business/search-history`,
      JSON.stringify(term),
      { headers: { 'Content-Type': 'application/json' } },
    );
  }

  // Overload 1: legacy no-args call → flat array (backwards compatible)
  getBusinessList(): Observable<BusinessDirectoryItem[]>;
  // Overload 2: paginated call → envelope
  getBusinessList(query: BusinessListQuery): Observable<BusinessListResponse>;
  // Implementation
  getBusinessList(
    query?: BusinessListQuery,
  ): Observable<BusinessDirectoryItem[] | BusinessListResponse> {
    if (!query) {
      // Business/List is paginated now (without parameters it returns only the
      // first page, as an envelope), so the "all businesses" contract of this
      // overload is kept by reading every page and flattening them.
      return this.getBusinessList({
        pageIndex: 1,
        pageSize: this.ALL_PAGE_SIZE,
      }).pipe(
        switchMap((first) => {
          const pages = Math.ceil((first.totalCount || 0) / this.ALL_PAGE_SIZE);
          if (pages <= 1) return of(first.items);
          const rest = Array.from({ length: pages - 1 }, (_, i) =>
            this.getBusinessList({ pageIndex: i + 2, pageSize: this.ALL_PAGE_SIZE }),
          );
          return forkJoin(rest).pipe(
            map((more) => [...first.items, ...more.flatMap((p) => p.items)]),
          );
        }),
      );
    }

    let params = new HttpParams()
      .set('pageIndex', String(query.pageIndex))
      .set('pageSize', String(query.pageSize));

    if (query.businessCategoryId != null) {
      params = params.set(
        'businessCategoryId',
        String(query.businessCategoryId),
      );
    }
    if (query.businessTypeId != null) {
      params = params.set('businessTypeId', String(query.businessTypeId));
    }
    if (query.sellerTypeId != null) {
      params = params.set('sellerTypeId', String(query.sellerTypeId));
    }

    return this.http
      .get<
        BusinessListResponse | BusinessDirectoryItem[]
      >(`${this.baseUrl}Business/List`, { params })
      .pipe(
        map((res): BusinessListResponse => {
          if (Array.isArray(res)) {
            return {
              items: res,
              totalCount: res.length,
              pageIndex: query.pageIndex,
              pageSize: query.pageSize,
            };
          }
          const anyRes = res as any;
          return {
            items: anyRes.items ?? anyRes.data ?? anyRes.results ?? [],
            totalCount:
              anyRes.totalCount ??
              anyRes.total ??
              anyRes.totalRecords ??
              anyRes.count ??
              0,
            pageIndex: anyRes.pageIndex ?? query.pageIndex,
            pageSize: anyRes.pageSize ?? query.pageSize,
          };
        }),
        tap((res) => {
          rememberBusinessGuids((res.items || []).map((b) => b.tabRefGUID));
          rememberListedRatings(res.items || []);
        }),
      );
  }

  private cityCounts$?: Observable<BusinessCityCount[]>;

  /**
   * Cities that have businesses, with how many, most first. No endpoint
   * returns this, so it is counted over the whole directory, once per session.
   */
  getBusinessCityCounts(): Observable<BusinessCityCount[]> {
    if (!this.cityCounts$) {
      this.cityCounts$ = this.getBusinessList().pipe(
        map((items) => {
          const counts = new Map<string, number>();
          items.forEach((b) => {
            const city = (b.businessAddressDto?.city || '').trim();
            if (city) counts.set(city, (counts.get(city) || 0) + 1);
          });
          return Array.from(counts, ([city, count]) => ({ city, count })).sort(
            (a, b) => b.count - a.count || a.city.localeCompare(b.city),
          );
        }),
        catchError((err) => {
          this.cityCounts$ = undefined; // retried next time
          return throwError(() => err);
        }),
        shareReplay(1),
      );
    }
    return this.cityCounts$;
  }

  // ---------- Claim ----------

  /**
   * POST Business/business-claim?businessId=&mobileNo=&otp=&name=
   * All values travel as query parameters (HttpParams encodes them); the body
   * is empty, as in the API contract. The OTP must have been sent first with
   * UserService.sendLoginOTP. A failed claim comes back as HTTP 400 with
   * { success: false, message }.
   */
  claimBusiness(request: BusinessClaimRequest): Observable<BusinessClaimResponse> {
    const params = new HttpParams({ encoder: STRICT_PARAM_CODEC })
      .set('businessId', String(request.businessId))
      .set('mobileNo', request.mobileNo)
      .set('otp', request.otp)
      .set('name', request.name);
    return this.http.post<BusinessClaimResponse>(
      `${this.baseUrl}Business/business-claim`,
      null,
      { params },
    );
  }

  // ---------- Enquiry / Request a Quote ----------

  /**
   * POST Business/create-business-enquiry (body: BusinessEnquiry).
   * Swagger documents "200 Success" with no response schema, so the body is
   * read as text and interpreted by readLeadResponse(): a plain-text or empty
   * 200 must not be reported as a JSON parse failure.
   */
  createBusinessEnquiry(payload: BusinessEnquiryPayload): Observable<LeadSubmitOutcome> {
    return this.http
      .post(`${this.baseUrl}Business/create-business-enquiry`, payload, {
        responseType: 'text',
      })
      .pipe(map((body) => readLeadResponse(body)));
  }

  /** POST Business/create-business-quote-request (body: BusinessQuoteRequest). */
  createBusinessQuoteRequest(
    payload: BusinessQuoteRequestPayload,
  ): Observable<LeadSubmitOutcome> {
    return this.http
      .post(`${this.baseUrl}Business/create-business-quote-request`, payload, {
        responseType: 'text',
      })
      .pipe(map((body) => readLeadResponse(body)));
  }

  /**
   * GET Business/business-enquiry/{businessId}: enquiries the business
   * received. No response schema is published, so the body is read as text
   * and parsed by readReceivedEnquiries() (newest first).
   */
  getBusinessEnquiries(businessId: number): Observable<ReceivedEnquiry[]> {
    return this.http
      .get(`${this.baseUrl}Business/business-enquiry/${businessId}`, {
        responseType: 'text',
      })
      .pipe(map((body) => readReceivedEnquiries(body, businessId)));
  }

  /** GET Business/business-quote/{businessId}: quote requests the business received. */
  getBusinessQuoteRequests(businessId: number): Observable<ReceivedQuote[]> {
    return this.http
      .get(`${this.baseUrl}Business/business-quote/${businessId}`, {
        responseType: 'text',
      })
      .pipe(map((body) => readReceivedQuotes(body, businessId)));
  }

  // ---------- Search ----------

  /**
   * GET Business/search?searchText=&cityId=&nearbyId=&pageIndex=&pageSize=
   * Only meaningful params are sent: no empty / 0 / stale IDs, and never a
   * `nearbyId` without its `cityId`. The endpoint returns a plain array (no
   * total), so callers treat a full page as "maybe more".
   */
  searchBusinesses(query: BusinessSearchQuery): Observable<BusinessSearchResult[]> {
    let params = new HttpParams();

    const text = (query.searchText || '').trim();
    if (text) params = params.set('searchText', text);
    const cityId = normalizeLocationId(query.cityId);
    if (cityId) {
      params = params.set('cityId', String(cityId));
      const nearbyId = normalizeLocationId(query.nearbyId);
      if (nearbyId) params = params.set('nearbyId', String(nearbyId));
    }
    if (query.businessCategoryId != null) {
      params = params.set('businessCategoryId', String(query.businessCategoryId));
    }
    if (query.businessTypeId != null) {
      params = params.set('businessTypeId', String(query.businessTypeId));
    }
    if (query.sellerTypeId != null) {
      params = params.set('sellerTypeId', String(query.sellerTypeId));
    }
    params = params
      .set('pageIndex', String(query.pageIndex))
      .set('pageSize', String(query.pageSize));

    return this.http
      .get<BusinessSearchResult[] | { items?: BusinessSearchResult[] }>(
        `${this.baseUrl}Business/search`,
        { params },
      )
      .pipe(
        map((res) =>
          Array.isArray(res) ? res : ((res as any)?.items ?? []),
        ),
      );
  }

  private directoryCache = new Map<number, BusinessDirectoryItem>();
  private crawlPage = 1;
  private crawlDone = false;
  private readonly CRAWL_PAGE_SIZE = 50;

  /**
   * The search endpoint only returns a numeric businessId (no profile GUID,
   * category, verified flag or contacts). This pages through the same
   * Business/List endpoint the browse cards use until every requested id has
   * been found (or the list is exhausted) and returns the shared cache.
   * Pages are fetched sequentially and remembered, so later searches are free.
   */
  resolveBusinessesByIds(
    ids: number[],
  ): Observable<Map<number, BusinessDirectoryItem>> {
    const missing = ids.some((id) => !this.directoryCache.has(id));
    if (!missing || this.crawlDone) return of(this.directoryCache);

    const page = this.crawlPage;
    return this.getBusinessList({
      pageIndex: page,
      pageSize: this.CRAWL_PAGE_SIZE,
    }).pipe(
      switchMap((res) => {
        const items = res.items || [];
        const before = this.directoryCache.size;
        items.forEach((b) => this.directoryCache.set(b.id, b));
        this.crawlPage = page + 1;

        const addedNew = this.directoryCache.size > before;
        const reachedTotal =
          res.totalCount > 0 && this.directoryCache.size >= res.totalCount;
        // Empty page, a response that ignores paging (nothing new), or all
        // businesses loaded -> stop crawling.
        if (!items.length || !addedNew || reachedTotal) this.crawlDone = true;

        return this.resolveBusinessesByIds(ids);
      }),
      catchError(() => of(this.directoryCache)),
    );
  }

  /** Cached directory entry, if it has already been fetched. */
  getCachedDirectoryItem(id: number): BusinessDirectoryItem | undefined {
    return this.directoryCache.get(id);
  }

  getBusinessCategories() {
    return this.http.get(`${this.baseUrl}Business/business-categories`);
  }

  getBusinessSubCategories(businessCategoryId: number) {
    return this.http.get(
      `${this.baseUrl}Business/business-subcategories?businessCategoryId=${businessCategoryId}`,
    );
  }

  getProductCategories(): Observable<ProductCategoryDto[]> {
    return this.http.get<ProductCategoryDto[]>(
      `${this.baseUrl}Business/business-categories`,
    );
  }

  getProductSubCategories(
    productCategoryId: number,
  ): Observable<ProductSubCategoryDto[]> {
    return this.http.get<ProductSubCategoryDto[]>(
      `${this.baseUrl}Business/business-subcategories?businessCategoryId=${productCategoryId}`,
    );
  }

  getBusinessTypes() {
    return this.http.get(`${this.baseUrl}Business/business-types`);
  }

  getSellerTypes() {
    return this.http.get(`${this.baseUrl}Business/seller-types`);
  }

  getBusinessByGuid(tabRefGUID: string): Observable<BusinessViewDto> {
    return this.http.get<BusinessViewDto>(
      `${this.baseUrl}Business/${tabRefGUID}`,
    );
  }

  getBusinessBySlug(slug: string): Observable<BusinessViewDto> {
    // URL already carries the complete tabRefGuid -> fetch directly (works in incognito)
    if (isFullGuid(slug)) return this.getBusinessByGuid(slug);
    const cached = getCachedBusinessGuid(slug);
    if (cached) {
      return this.getBusinessByGuid(cached).pipe(
        catchError(() => {
          forgetBusinessSlug(slug);
          return this.resolveSlugViaList(slug);
        }),
      );
    }
    return this.resolveSlugViaList(slug);
  }

  private resolveSlugViaList(slug: string): Observable<BusinessViewDto> {
    const prefix = (slug || '').toLowerCase() + '-';
    const matches = (guid?: string | null) =>
      !!guid && guid.toLowerCase().startsWith(prefix);

    // A failed list does not prove that the business does not exist.
    let listError: unknown = null;
    const onError = (error: unknown) => {
      listError = error;
      return of([] as string[]);
    };

    const userId = Number(localStorage.getItem('id'));
    const publicGuids$ = this.getBusinessList({
      pageIndex: 1,
      pageSize: 1000,
    }).pipe(
      map((res) => (res.items || []).map((b) => b.tabRefGUID)),
      catchError(onError),
    );
    const ownGuids$ = userId
      ? this.getUserBusinesses(userId).pipe(
          map((list) => (list || []).map((b) => b.businessId)),
          catchError(onError),
        )
      : of([] as string[]);

    return forkJoin([publicGuids$, ownGuids$]).pipe(
      map(([pub, own]) => {
        const all = [...pub, ...own].filter(Boolean);
        rememberBusinessGuids(all);
        return all.find((g) => matches(g)) ?? null;
      }),
      switchMap((guid) =>
        guid
          ? this.getBusinessByGuid(guid)
          : throwError(
              () => listError ?? new RecordNotFoundError('Business not found'),
            ),
      ),
    );
  }

  getUserBusinesses(userId: number): Observable<BusinessListItem[]> {
    return this.http.get<BusinessListItem[]>(
      `${this.baseUrl}Business/businesses?userId=${userId}`,
    );
  }

  uploadLogo(formData: FormData): Observable<string> {
    return this.http.post(`${this.baseUrl}Business/UploadLogo`, formData, {
      responseType: 'text',
    }) as Observable<string>;
  }

  uploadCoverImage(formData: FormData): Observable<string> {
    return this.http.post(
      `${this.baseUrl}Business/UploadCoverImage`,
      formData,
      { responseType: 'text' },
    ) as Observable<string>;
  }

  uploadGalleryImages(formData: any) {
    return this.http.post(
      `${this.baseUrl}Business/UploadGalleryImages`,
      formData,
    );
  }

  uploadProductImages(formData: FormData): Observable<string[]> {
    return this.http.post<string[]>(
      `${this.baseUrl}Business/UploadProductImages`,
      formData,
    );
  }

  saveBusiness(payload: any) {
    return this.http.post(`${this.baseUrl}Business/Register`, payload);
  }

  // ---------- Google ----------

  /**
   * POST Business/google-places/search: Google businesses matching a typed
   * name. `sessionToken` groups the calls of one search for Google.
   */
  searchGooglePlaces(
    businessName: string,
    sessionToken: string | null = null,
  ): Observable<GooglePlaceSuggestion[]> {
    return this.http
      .post<GooglePlaceSuggestion[]>(
        `${this.baseUrl}Business/google-places/search`,
        { businessName, sessionToken },
      )
      .pipe(
        map((rows) =>
          (Array.isArray(rows) ? rows : []).filter(
            (p) => !!p?.googlePlaceId && !!p.businessName,
          ),
        ),
      );
  }

  /**
   * Google rating of a business as stored in the Claxified database: the data
   * the listing cards show. Makes no Google request. A rating already received
   * (Business/List or an earlier call) is reused; otherwise it is read with
   * GET Business/google-internal-rating/{businessId}, because Business/List
   * cannot be asked for one business. Emits null when none is stored (404, or
   * null values); any other failure is passed on as an error.
   */
  getStoredGoogleRating(businessId: number): Observable<GoogleRating | null> {
    const known = getListedRating(businessId);
    if (known) return of(known);
    return this.http
      .get<GoogleInternalRatingResponse | null>(
        `${this.baseUrl}Business/google-internal-rating/${businessId}`,
      )
      .pipe(
        map((body) => {
          rememberListedRatings([{ id: businessId, googlePlace: body?.data }]);
          return readGoogleRating(body?.data);
        }),
        catchError((error: HttpErrorResponse) =>
          error?.status === 404 ? of(null) : throwError(() => error),
        ),
      );
  }

  /**
   * Not used by any page: the backend may query Google for this one, which
   * counts against the Google rate limit. Use getStoredGoogleRating().
   *
   * GET Business/{businessId}/google-rating (internal Claxified ID). Emits
   * null when there is no Google rating: the API answers 404 for a business
   * without a Google Place. Any other failure is passed on as an error.
   */
  getGoogleRating(businessId: number): Observable<GoogleRating | null> {
    return this.http
      .get<GoogleRatingResponse | null>(
        `${this.baseUrl}Business/${businessId}/google-rating`,
      )
      .pipe(
        map((body) => readGoogleRating(body)),
        catchError((error: HttpErrorResponse) =>
          error?.status === 404 ? of(null) : throwError(() => error),
        ),
      );
  }

  updateBusiness(payload: any) {
    return this.http.put(`${this.baseUrl}Business/Edit`, payload);
  }

  deleteBusiness(id: number) {
    return this.http.delete(`${this.baseUrl}Business/${id}`);
  }

  // ---------- Products ----------

  getBusinessProducts(businessId: number): Observable<BusinessProductDto[]> {
    return this.http.get<BusinessProductDto[]>(
      `${this.baseUrl}Business/products?businessId=${businessId}`,
    );
  }

  saveProduct(payload: BusinessProduct) {
    return this.http.post(`${this.baseUrl}Business/Product`, payload);
  }

  notifyBusinessUpdated(
    businessId: string,
    businessName: string,
    logoUrl: string,
  ): void {
    this.businessUpdatedSource.next({ businessId, businessName, logoUrl });
  }

  /** Emits null when the product does not exist (the API answers []). */
  getBusinessProductDetails(productId: number): Observable<BusinessProductDto> {
    return this.http
      .get<BusinessProductDto[]>(`${this.baseUrl}Business/product/${productId}`)
      .pipe(map((res) => firstRecord(res) as BusinessProductDto));
  }

  // ---------- Offers ----------

  getBusinessOffers(businessId: number): Observable<BusinessOfferDto[]> {
    return this.http.get<BusinessOfferDto[]>(
      `${this.baseUrl}Business/offers?businessId=${businessId}`,
    );
  }

  saveOffer(payload: BusinessOffer) {
    return this.http.post(`${this.baseUrl}Business/offer`, payload);
  }

  // ---------- Reviews ----------

  getBusinessReviews(businessId: number): Observable<BusinessReviewDto[]> {
    return this.http.get<BusinessReviewDto[]>(
      `${this.baseUrl}Business/reviews?businessId=${businessId}`,
    );
  }

  saveReview(payload: BusinessReview) {
    return this.http.post(`${this.baseUrl}Business/review`, payload);
  }

  // ---------- Services ----------

  getBusinessServices(businessId: number): Observable<BusinessServiceDto[]> {
    return this.http.get<BusinessServiceDto[]>(
      `${this.baseUrl}Business/services?businessId=${businessId}`,
    );
  }

  /** Emits null when the service does not exist (the API answers []). */
  getBusinessServiceDetails(serviceId: number): Observable<BusinessServiceDto> {
    return this.http
      .get<
        BusinessServiceDto[]
      >(`${this.baseUrl}Business/services/${serviceId}`)
      .pipe(map((res) => firstRecord(res) as BusinessServiceDto));
  }

  saveService(payload: BusinessServicePayload) {
    return this.http.post(`${this.baseUrl}Business/service`, payload);
  }

  uploadServiceImages(formData: FormData): Observable<string[]> {
    return this.http.post<string[]>(
      `${this.baseUrl}Business/UploadServiceImages`,
      formData,
    );
  }

  // ---------- Attribute resolution (internal, silent) ----------

  getAttributeMasterIds(
    businessSubCategoryId: number,
    entityType: EntityType,
  ): Observable<AttributeMasterIdDto[]> {
    return this.http
      .get<
        AttributeMasterIdDto[]
      >(`${this.baseUrl}Business/attribute-masterids?businessSubCategoryId=${businessSubCategoryId}`)
      .pipe(
        map((res) =>
          (res || []).filter((a) => a.entityType === entityType && a.isActive),
        ),
      );
  }

  getAttributeDetails(
    attributeMasterIds: number[],
  ): Observable<AttributeMasterDto[]> {
    let params = new HttpParams();
    attributeMasterIds.forEach((id) => {
      params = params.append('attributeMasterIds', id.toString());
    });

    return this.http.get<AttributeMasterDto[]>(
      `${this.baseUrl}Business/attributes-detail`,
      { params },
    );
  }

  // ---------- Admin: Attribute Master ----------

  getAttributeMasterList(): Observable<AttributeMasterListItem[]> {
    return this.http.get<AttributeMasterListItem[]>(
      `${this.baseUrl}Business/attribute-master`,
    );
  }

  saveCategoryAttributeMapping(
    payload: CategoryAttributeMappingPayload,
  ): Observable<any> {
    return this.http.post(
      `${this.baseUrl}Business/category-attribute-mapping`,
      payload,
    );
  }

  getCategoryAttributeMapping(
    subCategoryId: number,
    entityType: EntityType,
  ): Observable<CategoryAttributeMappingDto> {
    return this.http.get<CategoryAttributeMappingDto>(
      `${this.baseUrl}Business/category-attribute-mapping?subCategoryId=${subCategoryId}&entityType=${entityType}`,
    );
  }

  // ---------- Business Offerings ----------

  getBusinessOfferingsByBusinessId(
    businessId: number,
    subCategoryId?: number | null,
    offeringType?: OfferingType | number | null,
  ): Observable<BusinessOfferingDto[]> {
    let params = new HttpParams().set('businessId', businessId.toString());

    if (subCategoryId !== null && subCategoryId !== undefined) {
      params = params.set('subCategoryId', subCategoryId.toString());
    }

    if (offeringType !== null && offeringType !== undefined) {
      params = params.set('offeringType', offeringType.toString());
    }

    return this.http
      .get<
        BusinessOfferingDto | BusinessOfferingDto[]
      >(`${this.baseUrl}Business/business-offering`, { params })
      .pipe(
        map((res) => (Array.isArray(res) ? res : res ? [res] : [])),
        catchError((err: HttpErrorResponse) =>
          err.status === 404 ? of([]) : throwError(() => err),
        ),
      );
  }

  getBusinessOfferingById(id: number): Observable<BusinessOfferingDto> {
    return this.http.get<BusinessOfferingDto>(
      `${this.baseUrl}Business/business-offering?id=${id}`,
    );
  }

  getOfferingTypesByBusinessCategory(
    businessCategoryId: number,
  ): Observable<OfferingTypeOptionDto[]> {
    return this.http.get<OfferingTypeOptionDto[]>(
      `${this.baseUrl}Business/offeringType?businessCategoryId=${businessCategoryId}`,
    );
  }

  /**
   * DELETE Business/offerings/{businessId}/{offeringId}. `offeringId` is the
   * item's own id: the product id, the service id, or the BusinessOffering id
   * for every other type. Swagger documents "200 Success" without a schema,
   * so the body is read as text.
   */
  deleteBusinessOffering(
    businessId: number,
    offeringId: number,
  ): Observable<unknown> {
    return this.http.delete(
      `${this.baseUrl}Business/offerings/${businessId}/${offeringId}`,
      { responseType: 'text' },
    );
  }

  // ---------- Offering detail (all types) ----------

  getOfferingDetail(
    type: OfferingType | number,
    businessOfferingId: number,
  ): Observable<any> {
    const endpoint = OFFERING_DETAIL_ENDPOINT[Number(type)];
    if (!endpoint) return of(null);
    return this.http.get<any>(
      `${this.baseUrl}Business/${endpoint}/id?businessOfferingId=${businessOfferingId}`,
    );
  }

  saveOfferingDetail(
    type: OfferingType | number,
    payload: OfferingCombinedSavePayload,
  ): Observable<any> {
    const endpoint = OFFERING_DETAIL_ENDPOINT[Number(type)];
    if (!endpoint) {
      return throwError(() => new Error('Unsupported offering type'));
    }
    return this.http.post<any>(`${this.baseUrl}Business/${endpoint}`, payload);
  }

  /** Same body as saveOfferingDetail(), sent to the type's update endpoint. */
  updateOfferingDetail(
    type: OfferingType | number,
    offeringId: number,
    payload: OfferingCombinedSavePayload,
  ): Observable<any> {
    const path = OFFERING_UPDATE_PATH[Number(type)];
    if (!path) {
      return throwError(
        () => new Error('No update endpoint for this offering type'),
      );
    }
    // Swagger documents "200 Success" without a response schema, so read text:
    // an empty or plain-text 200 must not surface as a JSON parse failure.
    return this.http.put(
      `${this.baseUrl}Business/${path(offeringId)}`,
      payload,
      { responseType: 'text' },
    );
  }

  // ---------- Saved Business ----------

  getSavedBusinesses(userId: number): Observable<SavedBusiness[]> {
    return this.http.get<SavedBusiness[]>(
      `${this.baseUrl}Business/saved-businesses/${userId}`,
    );
  }

  isBusinessSaved(userId: number, businessId: number): Observable<boolean> {
    return this.http.get<boolean>(
      `${this.baseUrl}Business/saved-business/${userId}/${businessId}/exists`,
    );
  }

  saveBusinessForUser(userId: number, businessId: number) {
    const body = new SavedBusiness();
    body.userId = userId;
    body.businessId = businessId;
    body.createdBy = userId;
    body.modifiedBy = userId;
    body.isDeleted = false;
    return this.http.post(`${this.baseUrl}Business/saved-business`, body);
  }

  unsaveBusiness(userId: number, businessId: number) {
    return this.http.delete(
      `${this.baseUrl}Business/saved-business/${userId}/${businessId}`,
    );
  }

  // ---------- Wishlist Business ----------

  getWishlistBusinesses(userId: number): Observable<WishlistBusiness[]> {
    return this.http.get<WishlistBusiness[]>(
      `${this.baseUrl}Business/wishlist-businesses/${userId}`,
    );
  }

  isBusinessWishlisted(
    userId: number,
    businessId: number,
  ): Observable<boolean> {
    return this.http.get<boolean>(
      `${this.baseUrl}Business/wishlist-business/${userId}/${businessId}/exists`,
    );
  }

  addBusinessToWishlist(userId: number, businessId: number) {
    const body = new WishlistBusiness();
    body.userId = userId;
    body.businessId = businessId;
    body.createdBy = userId;
    body.modifiedBy = userId;
    body.isDeleted = false;
    return this.http.post(`${this.baseUrl}Business/wishlist-business`, body);
  }

  removeBusinessFromWishlist(userId: number, businessId: number) {
    return this.http.delete(
      `${this.baseUrl}Business/wishlist-business/${userId}/${businessId}`,
    );
  }

  // ---------- Wishlist Business Offering ----------

  getWishlistOfferings(userId: number): Observable<WishlistBusinessOffering[]> {
    return this.http.get<WishlistBusinessOffering[]>(
      `${this.baseUrl}Business/wishlist-business-offerings/${userId}`,
    );
  }

  isOfferingWishlisted(
    userId: number,
    businessOfferingId: number,
  ): Observable<boolean> {
    return this.http.get<boolean>(
      `${this.baseUrl}Business/wishlist-business-offering/${userId}/${businessOfferingId}/exists`,
    );
  }

  addOfferingToWishlist(userId: number, businessOfferingId: number) {
    const body = new WishlistBusinessOffering();
    body.userId = userId;
    body.businessOfferingId = businessOfferingId;
    body.createdBy = userId;
    body.modifiedBy = userId;
    body.isDeleted = false;
    return this.http.post(
      `${this.baseUrl}Business/wishlist-business-offering`,
      body,
    );
  }

  removeOfferingFromWishlist(userId: number, businessOfferingId: number) {
    return this.http.delete(
      `${this.baseUrl}Business/wishlist-business-offering/${userId}/${businessOfferingId}`,
    );
  }

  private range(from: Date, to: Date): HttpParams {
    return new HttpParams()
      .set('fromDate', from.toISOString())
      .set('toDate', to.toISOString());
  }

  trackBusinessEvent(
    businessId: number,
    eventType: BusinessAnalyticsEventType,
  ): Observable<any> {
    return this.http.post(
      `${this.baseUrl}Business/analytics/${businessId}/track`,
      { eventType },
    );
  }

  trackOfferingEvent(
    businessId: number,
    offeringId: number,
    eventType: BusinessOfferingAnalyticsEventType,
  ): Observable<any> {
    return this.http.post(
      `${this.baseUrl}Business/analytics/business/${businessId}/offering/${offeringId}/track`,
      { eventType },
    );
  }

  getBusinessSummary(
    businessId: number,
    from: Date,
    to: Date,
  ): Observable<any> {
    return this.http.get(`${this.baseUrl}Business/analytics/${businessId}`, {
      params: this.range(from, to),
    });
  }

  getBusinessSeries(
    businessId: number,
    granularity: AnalyticsGranularity,
    from: Date,
    to: Date,
  ): Observable<any> {
    return this.http.get(
      `${this.baseUrl}Business/analytics/${businessId}/${granularity}`,
      {
        params: this.range(from, to),
      },
    );
  }

  getOfferingSeries(
    businessId: number,
    offeringId: number,
    granularity: AnalyticsGranularity,
    from: Date,
    to: Date,
  ): Observable<any> {
    return this.http.get(
      `${this.baseUrl}Business/analytics/business/${businessId}/offering/${offeringId}/${granularity}`,
      { params: this.range(from, to) },
    );
  }

  getEntitySeries(
    businessId: number,
    kind: 'offering' | 'product' | 'service',
    entityId: number,
    granularity: AnalyticsGranularity,
    from: Date,
    to: Date,
  ): Observable<any> {
    return this.getOfferingSeries(businessId, entityId, granularity, from, to);
  }
}
