import { Component, OnDestroy, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { forkJoin, Observable, of, Subscription } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { BusinessService } from 'src/app/modules/business/service/business.service';
import { BusinessOfferingDto } from 'src/app/modules/business/model/Business';
import {
  ReceivedEnquiry,
  ReceivedQuote,
  formatLeadBudget,
  formatLeadMobile,
  leadTelHref,
} from 'src/app/modules/business/model/business-lead-inbox';

export type LeadTab = 'enquiries' | 'quotes';

interface OwnedBusiness {
  id: number;
  name: string;
  logoUrl: string;
  location: string;
  /** Used to list the business's offerings (per sub category, as Analytics does). */
  subCategoryIds: number[];
}

/** One loaded (or loading) list, cached per business and tab. */
interface LeadList<T> {
  status: 'loading' | 'ready' | 'error';
  items: T[];
}

type ReadFilter = 'all' | 'unread';

/**
 * My Claxified > Enquiries & Leads.
 *
 * Shows the enquiries and quote requests received by the logged-in user's
 * businesses, in two tabs:
 *   Business Enquiries -> GET Business/business-enquiry/{businessId}
 *   Quote Requests     -> GET Business/business-quote/{businessId}
 *
 * Ownership: the businesses come from GET Business/businesses?userId= for
 * the logged-in user (the list My Businesses and Analytics use), and leads
 * are requested only for a business in that list; a `?business=` query
 * value that is not one of them is ignored. The API itself must still
 * check that the caller owns the business (see the final report).
 *
 * Requests: each tab loads on first view of a business and is cached for
 * the visit; switching tabs or businesses back does not reload. "Refresh"
 * reloads the open tab.
 *
 * Offering names: an enquiry carries only `offeringId` (a BusinessOffering
 * id). When some enquiry has one and the response gave no name, the
 * business's own BusinessOffering rows are loaded once per visit
 * (GET Business/business-offering?businessId=&subCategoryId=, the calls the
 * Analytics page makes) and ids are matched exactly. An id that is not
 * found stays "offering #id"; names are never guessed.
 */
@Component({
  selector: 'app-enquiries-leads',
  templateUrl: './enquiries-leads.component.html',
  styleUrls: ['./enquiries-leads.component.css'],
})
export class EnquiriesLeadsComponent implements OnInit, OnDestroy {
  loading = true;
  loadFailed = false;
  businesses: OwnedBusiness[] = [];
  selectedId: number | null = null;
  tab: LeadTab = 'enquiries';

  search = '';
  readFilter: ReadFilter = 'all';
  /** Cards whose long text is expanded. */
  expanded = new Set<string>();

  private enquiries = new Map<number, LeadList<ReceivedEnquiry>>();
  /** businessId -> (BusinessOffering id -> name), loaded at most once per visit. */
  private offeringNames = new Map<number, Map<number, string>>();
  private quotes = new Map<number, LeadList<ReceivedQuote>>();
  private subs = new Map<string, Subscription>();
  private listSub?: Subscription;

  readonly formatMobile = formatLeadMobile;
  readonly telHref = leadTelHref;
  readonly formatBudget = formatLeadBudget;

  constructor(
    private businessService: BusinessService,
    private route: ActivatedRoute,
    private router: Router,
  ) {}

  ngOnInit(): void {
    const tab = this.route.snapshot.queryParamMap.get('tab');
    this.tab = tab === 'quotes' ? 'quotes' : 'enquiries';
    this.loadBusinesses();
  }

  ngOnDestroy(): void {
    this.listSub?.unsubscribe();
    this.subs.forEach((s) => s.unsubscribe());
  }

  // ------------------------------------------------------------------
  // Businesses owned by the logged-in user
  // ------------------------------------------------------------------

  loadBusinesses(): void {
    const userId = Number(localStorage.getItem('id')) || 0;
    this.loading = true;
    this.loadFailed = false;
    this.listSub?.unsubscribe();

    if (!userId) {
      this.businesses = [];
      this.loading = false;
      return;
    }

    this.listSub = this.businessService.getUserBusinesses(userId).subscribe({
      next: (list) => {
        const items = list || [];
        if (!items.length) {
          this.businesses = [];
          this.loading = false;
          return;
        }
        // The list has only the business GUID; the lead APIs take the
        // numeric id, read from the business itself.
        this.listSub = forkJoin(
          items.map((b) =>
            this.businessService
              .getBusinessByGuid(b.businessId)
              .pipe(catchError(() => of(null))),
          ),
        ).subscribe((details) => {
          this.businesses = items
            .map((b, i) => {
              const d: any = details[i];
              const addr = d?.businessAddressDto;
              return {
                id: Number(d?.id) || 0,
                name: d?.businessName || b.businessName,
                logoUrl: (d?.logoUrl || b.logoUrl || '').trim(),
                location: addr
                  ? [addr.city, addr.state].filter((v: any) => !!v).join(', ')
                  : [b.area, b.city].filter((v) => !!v).join(', '),
                subCategoryIds: ((d?.businessSubCategoryIds || []) as any[])
                  .map(Number)
                  .filter((n) => n > 0),
              } as OwnedBusiness;
            })
            .filter((b) => b.id > 0)
            .sort((a, b) => b.id - a.id); // newest first
          this.loading = false;
          this.loadFailed = !this.businesses.length && details.every((d) => !d);

          const wanted = Number(this.route.snapshot.queryParamMap.get('business'));
          const first =
            this.businesses.find((b) => b.id === wanted) || this.businesses[0];
          if (first) this.selectBusiness(first, false);
        });
      },
      error: () => {
        this.businesses = [];
        this.loading = false;
        this.loadFailed = true;
      },
    });
  }

  get selected(): OwnedBusiness | null {
    return this.businesses.find((b) => b.id === this.selectedId) || null;
  }

  selectBusiness(business: OwnedBusiness, syncUrl = true): void {
    // Only a business from the owner's own list can be selected.
    if (!this.businesses.some((b) => b.id === business.id)) return;
    if (this.selectedId !== business.id) {
      this.selectedId = business.id;
      this.search = '';
      this.readFilter = 'all';
      this.expanded.clear();
    }
    this.ensureLoaded(this.tab);
    if (syncUrl) this.syncUrl();
  }

  onBusinessPicked(value: string | number): void {
    const b = this.businesses.find((x) => x.id === Number(value));
    if (b) this.selectBusiness(b);
  }

  // ------------------------------------------------------------------
  // Tabs and loading
  // ------------------------------------------------------------------

  setTab(tab: LeadTab): void {
    if (this.tab === tab) return;
    this.tab = tab;
    this.readFilter = 'all';
    this.ensureLoaded(tab);
    this.syncUrl();
  }

  /** Arrow keys move between the two tabs (WAI-ARIA tabs pattern). */
  onTabKeydown(event: KeyboardEvent): void {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    const next: LeadTab =
      event.key === 'Home'
        ? 'enquiries'
        : event.key === 'End'
          ? 'quotes'
          : this.tab === 'enquiries'
            ? 'quotes'
            : 'enquiries';
    this.setTab(next);
    setTimeout(() => document.getElementById(`el-tab-${next}`)?.focus());
  }

  refresh(): void {
    this.ensureLoaded(this.tab, true);
  }

  /** Loads a tab for the selected business unless it is cached. */
  ensureLoaded(tab: LeadTab, force = false): void {
    const id = this.selectedId;
    if (!id) return;
    if (tab === 'enquiries') {
      this.fetch(tab, id, this.enquiries, force, () =>
        this.businessService.getBusinessEnquiries(id),
        (items) => this.ensureOfferingNames(id, items),
      );
    } else {
      this.fetch(tab, id, this.quotes, force, () =>
        this.businessService.getBusinessQuoteRequests(id),
      );
    }
  }

  private fetch<T>(
    tab: LeadTab,
    id: number,
    cache: Map<number, LeadList<T>>,
    force: boolean,
    request: () => Observable<T[]>,
    onLoaded?: (items: T[]) => void,
  ): void {
    const current = cache.get(id);
    // Cached, or already on its way: no second request.
    if (!force && current && current.status !== 'error') return;

    const key = `${tab}:${id}`;
    this.subs.get(key)?.unsubscribe();
    const previous = current?.items || [];
    // Old items stay visible while a refresh runs.
    cache.set(id, { status: 'loading', items: previous });
    this.subs.set(
      key,
      request().subscribe({
        next: (items) => {
          cache.set(id, { status: 'ready', items });
          onLoaded?.(items);
        },
        error: () => cache.set(id, { status: 'error', items: previous }),
      }),
    );
  }

  /**
   * Loads the business's BusinessOffering names once, only when an enquiry
   * has an offeringId the response did not name.
   */
  private ensureOfferingNames(businessId: number, items: ReceivedEnquiry[]): void {
    if (this.offeringNames.has(businessId)) return;
    const needed = items.some((e) => e.offeringId !== null && !e.offeringName);
    if (!needed) return;
    const business = this.businesses.find((b) => b.id === businessId);
    if (!business) return;

    const names = new Map<number, string>();
    this.offeringNames.set(businessId, names); // marks it as requested
    const queries: (number | null)[] = [null, ...business.subCategoryIds];
    const key = `names:${businessId}`;
    this.subs.get(key)?.unsubscribe();
    this.subs.set(
      key,
      forkJoin(
        queries.map((subCategoryId) =>
          this.businessService
            .getBusinessOfferingsByBusinessId(businessId, subCategoryId, null)
            .pipe(catchError(() => of([] as BusinessOfferingDto[]))),
        ),
      ).subscribe((lists) => {
        lists.forEach((list) =>
          (list || []).forEach((o) => {
            const id = Number(o?.id);
            const name = String(o?.name ?? '').trim();
            // Only this business's own rows; exact id match only.
            if (id > 0 && name && Number(o.businessId) === businessId) {
              names.set(id, name);
            }
          }),
        );
      }),
    );
  }

  /** The offering's name from the response or the business's offerings, or ''. */
  offeringNameFor(e: ReceivedEnquiry): string {
    if (e.offeringName) return e.offeringName;
    if (e.offeringId === null || !this.selectedId) return '';
    return this.offeringNames.get(this.selectedId)?.get(e.offeringId) || '';
  }

  private syncUrl(): void {
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { business: this.selectedId, tab: this.tab },
      queryParamsHandling: 'merge',
      replaceUrl: true,
    });
  }

  // ------------------------------------------------------------------
  // View state
  // ------------------------------------------------------------------

  private enquiryList(): LeadList<ReceivedEnquiry> | undefined {
    return this.selectedId ? this.enquiries.get(this.selectedId) : undefined;
  }

  private quoteList(): LeadList<ReceivedQuote> | undefined {
    return this.selectedId ? this.quotes.get(this.selectedId) : undefined;
  }

  get activeStatus(): LeadList<unknown>['status'] | 'idle' {
    const list = this.tab === 'enquiries' ? this.enquiryList() : this.quoteList();
    return list?.status ?? 'idle';
  }

  /** All items of the open tab (before search / filter). */
  get activeCount(): number {
    const list = this.tab === 'enquiries' ? this.enquiryList() : this.quoteList();
    return list?.items.length ?? 0;
  }

  /** Count for a tab label, or null until that tab has loaded. */
  tabCount(tab: LeadTab): number | null {
    const list = tab === 'enquiries' ? this.enquiryList() : this.quoteList();
    return list && list.status === 'ready' ? list.items.length : null;
  }

  /** Unread count for a tab, or 0 when the API does not report isRead. */
  unreadCount(tab: LeadTab): number {
    const items: { isRead: boolean | null }[] =
      (tab === 'enquiries' ? this.enquiryList() : this.quoteList())?.items || [];
    return items.filter((i) => i.isRead === false).length;
  }

  /** The read filter is offered only when the records report isRead. */
  get supportsReadFilter(): boolean {
    const items: { isRead: boolean | null }[] =
      (this.tab === 'enquiries' ? this.enquiryList() : this.quoteList())?.items || [];
    return items.some((i) => i.isRead !== null);
  }

  get visibleEnquiries(): ReceivedEnquiry[] {
    return this.applyFilters(this.enquiryList()?.items || [], (e) => [
      e.customerName,
      e.mobileNo,
      e.email,
      e.message,
      this.offeringNameFor(e),
    ]);
  }

  get visibleQuotes(): ReceivedQuote[] {
    return this.applyFilters(this.quoteList()?.items || [], (q) => [
      q.customerName,
      q.mobileNo,
      q.email,
      q.requirementDetails,
      q.businessResponse,
    ]);
  }

  private applyFilters<T extends { isRead: boolean | null }>(
    items: T[],
    fields: (item: T) => string[],
  ): T[] {
    const term = this.search.trim().toLowerCase();
    const digits = term.replace(/\D/g, '');
    return items.filter((item) => {
      if (this.readFilter === 'unread' && item.isRead !== false) return false;
      if (!term) return true;
      return fields(item).some((v) => {
        const value = (v || '').toLowerCase();
        if (value.includes(term)) return true;
        // "98765 43210" still finds a stored "9876543210".
        return digits.length >= 3 && value.replace(/\D/g, '').includes(digits);
      });
    });
  }

  clearSearch(): void {
    this.search = '';
  }

  toggleExpanded(key: string): void {
    if (this.expanded.has(key)) this.expanded.delete(key);
    else this.expanded.add(key);
  }

  isLong(textValue: string): boolean {
    return (textValue || '').length > 220 || (textValue || '').split('\n').length > 4;
  }

  initials(name: string): string {
    const letters = (name || '')
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase())
      .join('');
    return letters || '?';
  }

  mailHref(email: string): string {
    return email ? `mailto:${email}` : '';
  }

  trackByBusiness(_: number, b: OwnedBusiness): number {
    return b.id;
  }

  trackByLead(_: number, item: { id: number }): number {
    return item.id;
  }
}
