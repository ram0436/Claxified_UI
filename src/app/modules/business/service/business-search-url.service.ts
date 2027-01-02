import { Injectable } from '@angular/core';
import { Observable, forkJoin, of } from 'rxjs';
import { catchError, map, shareReplay, switchMap, tap } from 'rxjs/operators';
import { LocationService } from 'src/app/shared/location/location.service';
import {
  NearbyLocation,
  SelectedLocation,
  isCityLevelNearby,
  nearbyDisplayName,
} from 'src/app/shared/location/location.model';
import { BusinessService } from './business.service';
import {
  NamedRef,
  ParsedBusinessSearchUrl,
  assignSegmentRoles,
  toSearchSlug,
} from '../utils/business-search-url.util';

/** A search URL resolved back to the IDs the search APIs need. */
export interface ResolvedBusinessSearch {
  query: string;
  location: SelectedLocation | null;
  category: NamedRef | null;
  subCategory: NamedRef | null;
  /** Slugs that could not be matched to a city / area / category. */
  unresolved: string[];
}

interface CityRef {
  /** Null for a city known only from business addresses. */
  cityId: number | null;
  cityName: string;
}

/**
 * Turns the slugs of a Business Search URL back into IDs, using only the
 * existing endpoints:
 *
 * - city:        GET Common/nearby?search={words}   (row whose cityName
 *                slug matches; city-level rows carry the city itself)
 * - nearby:      GET Common/nearby?search={words}&cityId={cityId}
 * - category:    GET Business/business-categories
 * - subcategory: GET Business/business-subcategories?businessCategoryId=
 *
 * Every pick made in the app is remembered first (`rememberLocation`), so
 * in-app navigation, refresh-free back / forward and shared links opened in
 * the same session resolve without requests. Lists are cached per session.
 */
@Injectable({ providedIn: 'root' })
export class BusinessSearchUrlService {
  private categories$?: Observable<NamedRef[]>;
  private subCategories = new Map<number, Observable<NamedRef[]>>();
  /** citySlug -> city. */
  private cities = new Map<string, CityRef>();
  /** "cityId|nearbySlug" -> nearby selection. */
  private nearbys = new Map<string, SelectedLocation>();

  constructor(
    private businessService: BusinessService,
    private locationService: LocationService,
  ) {}

  // ---------- Lists ----------

  getCategories(): Observable<NamedRef[]> {
    if (!this.categories$) {
      this.categories$ = this.businessService.getBusinessCategories().pipe(
        map((data: any) => toRefs(data)),
        tap((list) => {
          if (!list.length) this.categories$ = undefined;
        }),
        catchError(() => {
          this.categories$ = undefined;
          return of([] as NamedRef[]);
        }),
        shareReplay(1),
      );
    }
    return this.categories$;
  }

  getSubCategories(categoryId: number | null | undefined): Observable<NamedRef[]> {
    const id = Number(categoryId);
    if (!Number.isFinite(id) || id <= 0) return of([]);
    let list$ = this.subCategories.get(id);
    if (!list$) {
      list$ = this.businessService.getBusinessSubCategories(id).pipe(
        map((data: any) => toRefs(data)),
        catchError(() => {
          this.subCategories.delete(id);
          return of([] as NamedRef[]);
        }),
        shareReplay(1),
      );
      this.subCategories.set(id, list$);
    }
    return list$;
  }

  // ---------- Remembering in-app picks ----------

  rememberLocation(location: SelectedLocation | null | undefined): void {
    if (!location?.cityId || !location.cityName) return;
    const citySlug = toSearchSlug(location.cityName);
    if (citySlug) {
      this.cities.set(citySlug, { cityId: location.cityId, cityName: location.cityName });
    }
    if (location.kind === 'nearby' && location.nearbyId && location.nearbyName) {
      const key = `${location.cityId}|${toSearchSlug(location.nearbyName)}`;
      this.nearbys.set(key, { ...location });
    }
  }

  // ---------- Resolving ----------

  resolve(parsed: ParsedBusinessSearchUrl): Observable<ResolvedBusinessSearch> {
    const base: ResolvedBusinessSearch = {
      query: parsed.query,
      location: null,
      category: null,
      subCategory: null,
      unresolved: [],
    };

    // No city in the path: category / subcategory come from the query string.
    if (!parsed.segments.length) {
      return this.resolveCategoryPair(parsed.categorySlug, parsed.subCategorySlug).pipe(
        map((cat) => ({
          ...base,
          category: cat.category,
          subCategory: cat.subCategory,
          unresolved: cat.unresolved,
        })),
      );
    }

    const [citySlug, ...rest] = parsed.segments;
    const city$ = this.resolveCity(citySlug).pipe(
      // Business/search needs a cityId, so this applies to browsing only.
      switchMap((city) =>
        city || parsed.query ? of(city) : this.cityFromBusinesses(citySlug),
      ),
    );
    return forkJoin([city$, this.getCategories()]).pipe(
      switchMap(([city, categories]) => {
        if (!city) {
          return of({ ...base, unresolved: [...parsed.segments] });
        }
        const categoryBySlug = (slug: string) =>
          categories.find((c) => toSearchSlug(c.name) === slug) || null;

        // Two segments may be category + subcategory: that needs the
        // candidate category's subcategories before roles can be assigned.
        const candidate = rest.length === 2 ? categoryBySlug(rest[0]) : null;
        const candidateSubs$ = candidate ? this.getSubCategories(candidate.id) : of([]);

        return candidateSubs$.pipe(
          switchMap((candidateSubs) => {
            const roles = assignSegmentRoles(
              rest,
              (slug) => !!categoryBySlug(slug),
              (sub, cat) =>
                !!candidate &&
                toSearchSlug(candidate.name) === cat &&
                candidateSubs.some((s) => toSearchSlug(s.name) === sub),
            );
            return forkJoin([
              roles.nearbySlug ? this.resolveNearby(roles.nearbySlug, city) : of(null),
              this.resolveCategoryPair(roles.categorySlug, roles.subCategorySlug, categories),
            ]).pipe(
              map(([nearby, cat]) => {
                const unresolved = [...cat.unresolved];
                if (roles.nearbySlug && !nearby) unresolved.push(roles.nearbySlug);
                const location: SelectedLocation =
                  nearby ?? {
                    kind: 'city',
                    cityId: city.cityId,
                    nearbyId: null,
                    cityName: city.cityName,
                    nearbyName: '',
                    displayName: city.cityName,
                  };
                this.rememberLocation(location);
                return {
                  ...base,
                  location,
                  category: cat.category,
                  subCategory: cat.subCategory,
                  unresolved,
                };
              }),
            );
          }),
        );
      }),
    );
  }

  private resolveCategoryPair(
    categorySlug: string,
    subCategorySlug: string,
    known?: NamedRef[],
  ): Observable<{ category: NamedRef | null; subCategory: NamedRef | null; unresolved: string[] }> {
    if (!categorySlug) {
      return of({ category: null, subCategory: null, unresolved: subCategorySlug ? [subCategorySlug] : [] });
    }
    const categories$ = known ? of(known) : this.getCategories();
    return categories$.pipe(
      switchMap((categories) => {
        const category = categories.find((c) => toSearchSlug(c.name) === categorySlug) || null;
        if (!category) {
          return of({
            category: null,
            subCategory: null,
            unresolved: [categorySlug, subCategorySlug].filter(Boolean),
          });
        }
        if (!subCategorySlug) return of({ category, subCategory: null, unresolved: [] });
        return this.getSubCategories(category.id).pipe(
          map((subs) => {
            const subCategory = subs.find((s) => toSearchSlug(s.name) === subCategorySlug) || null;
            return { category, subCategory, unresolved: subCategory ? [] : [subCategorySlug] };
          }),
        );
      }),
    );
  }

  /** City slug -> cityId via Common/nearby (rows carry cityId + cityName). */
  private resolveCity(slug: string): Observable<CityRef | null> {
    const known = this.cities.get(slug);
    if (known) return of(known);
    const find = (rows: NearbyLocation[]): CityRef | null => {
      const row = rows.find((r) => toSearchSlug(r.cityName) === slug);
      return row ? { cityId: row.cityId, cityName: row.cityName } : null;
    };
    return this.searchTerms(slug, null, find).pipe(
      tap((city) => {
        if (city) this.cities.set(slug, city);
      }),
    );
  }

  /**
   * Some businesses carry a city name the location list does not have (e.g.
   * "North West Delhi"). The directory is matched by name, so the name is enough.
   */
  private cityFromBusinesses(slug: string): Observable<CityRef | null> {
    return this.businessService.getBusinessCityCounts().pipe(
      map((rows) => {
        const row = rows.find((r) => toSearchSlug(r.city) === slug);
        return row ? { cityId: null, cityName: row.city } : null;
      }),
      catchError(() => of(null)),
    );
  }

  /** Nearby slug -> nearby location inside the resolved city. */
  private resolveNearby(slug: string, city: CityRef): Observable<SelectedLocation | null> {
    if (slug === toSearchSlug(city.cityName)) return of(null);
    const key = `${city.cityId}|${slug}`;
    const known = this.nearbys.get(key);
    if (known) return of(known);
    const find = (rows: NearbyLocation[]): SelectedLocation | null => {
      const row = rows.find(
        (r) => r.cityId === city.cityId && toSearchSlug(r.name) === slug && !isCityLevelNearby(r),
      );
      if (!row) return null;
      return {
        kind: 'nearby',
        cityId: row.cityId,
        nearbyId: row.id,
        cityName: row.cityName || city.cityName,
        nearbyName: row.name,
        displayName: nearbyDisplayName(row.name, row.cityName || city.cityName),
      };
    };
    return this.searchTerms(slug, city.cityId, find).pipe(
      tap((nearby) => {
        if (nearby) this.nearbys.set(key, nearby);
      }),
    );
  }

  /**
   * Searches Common/nearby with the slug's words (whole phrase first, then
   * the longest word, for names with punctuation such as "K.V.Rangareddy")
   * and returns the first exact slug match. Errors count as "not found".
   */
  private searchTerms<T>(
    slug: string,
    cityId: number | null,
    find: (rows: NearbyLocation[]) => T | null,
  ): Observable<T | null> {
    const words = slug.split('-').filter(Boolean);
    const phrase = words.join(' ');
    const longest = [...words].sort((a, b) => b.length - a.length)[0] || '';
    const terms = [phrase, longest].filter((t, i, all) => t.length >= 2 && all.indexOf(t) === i);
    const attempt = (i: number): Observable<T | null> => {
      if (i >= terms.length) return of(null);
      return this.locationService.searchNearby(terms[i], cityId).pipe(
        catchError(() => of([] as NearbyLocation[])),
        switchMap((rows) => {
          const hit = find(rows);
          return hit ? of(hit) : attempt(i + 1);
        }),
      );
    };
    return attempt(0);
  }
}

function toRefs(data: unknown): NamedRef[] {
  return (Array.isArray(data) ? data : [])
    .map((c: any) => ({
      id: Number(c?.id),
      name: String(c?.name ?? c?.categoryName ?? '').trim(),
    }))
    .filter((c) => Number.isFinite(c.id) && c.id > 0 && !!c.name);
}
