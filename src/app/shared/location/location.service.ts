import { Injectable } from '@angular/core';
import { forkJoin, merge, Observable, of, throwError } from 'rxjs';
import {
  catchError,
  filter,
  map,
  shareReplay,
  switchMap,
  tap,
} from 'rxjs/operators';
import { CommonService } from '../service/common.service';
import {
  LocationOption,
  LocationSelection,
  NearbyLocation,
  normalizeLocationId,
  normalizeNearbyResults,
} from './location.model';

/** localStorage key for the city of the last location the user picked. */
const PREFERRED_CITY_KEY = 'claxified.location.preferredCityId';
const NEARBY_CACHE_LIMIT = 60;

/**
 * Orders nearby matches the way people expect from an autocomplete:
 * names starting with the text first, then names with a word starting with
 * it, then any other match. Stable within each group (keeps API order).
 */
export function rankNearbyResults(
  results: NearbyLocation[],
  term: string,
): NearbyLocation[] {
  const q = term.trim().toLowerCase();
  if (!q) return results;
  const rank = (r: NearbyLocation): number => {
    const name = r.name.toLowerCase();
    if (name.startsWith(q)) return 0;
    if (name.split(/[\s(\-/]+/).some((w) => w.startsWith(q))) return 1;
    return 2;
  };
  return results
    .map((r, i) => ({ r, i, k: rank(r) }))
    .sort((a, b) => a.k - b.k || a.i - b.i)
    .map((x) => x.r);
}

interface CountryOption {
  id: number;
  name: string;
}

/**
 * Cached access to the existing location endpoints:
 *   Common/GetCountry, Common/GetAllState, Common/GetAllCity, Common/GetAllNearBy
 *
 * Every list is requested once per app session and shared between all
 * location selectors, so opening several forms does not repeat requests.
 * Failed requests are not cached and are retried on the next call.
 */
@Injectable({ providedIn: 'root' })
export class LocationService {
  private country$?: Observable<CountryOption | null>;
  private states = new Map<number, Observable<LocationOption[]>>();
  private cities = new Map<number, Observable<LocationOption[]>>();
  private nearBy = new Map<number, Observable<LocationOption[]>>();

  /** Successful Common/nearby responses, keyed by "cityId|term". */
  private nearbyCache = new Map<string, NearbyLocation[]>();

  constructor(private commonService: CommonService) {}

  // ---------- Nearby autocomplete (GET Common/nearby) ----------

  /**
   * Nearby locations matching `term`, optionally limited to one city.
   * Without a city id the API searches every city. Successful responses are
   * cached, so retyping the same text does not repeat the request. Errors
   * are passed on (and not cached) so the caller can show an error state.
   */
  searchNearby(
    term: string,
    cityId?: number | null,
  ): Observable<NearbyLocation[]> {
    const search = (term || '').trim();
    if (!search) return of([]);
    const city = normalizeLocationId(cityId);
    const key = `${city ?? ''}|${search.toLowerCase()}`;
    const cached = this.nearbyCache.get(key);
    if (cached) return of(cached);

    return this.commonService.searchNearbyLocations(search, city).pipe(
      map((data) => rankNearbyResults(normalizeNearbyResults(data), search)),
      tap((results) => {
        if (this.nearbyCache.size >= NEARBY_CACHE_LIMIT) {
          const oldest = this.nearbyCache.keys().next().value;
          if (oldest !== undefined) this.nearbyCache.delete(oldest);
        }
        this.nearbyCache.set(key, results);
      }),
    );
  }

  /**
   * Nearby search for an input that is not tied to one city.
   * - `cityId` given: only that city is searched.
   * - otherwise, when the user picked a location before, matches in that
   *   city are listed first and matches from other cities follow. Two
   *   requests run in parallel: the city one is fast (~0.4s) and is emitted
   *   as soon as it has matches; the all-cities one is slow (~3s) and is
   *   appended when it arrives. Either one failing still shows the other.
   * - otherwise: every city.
   *
   * May emit more than once; the last emission is the complete list.
   */
  searchNearbyForInput(
    term: string,
    cityId?: number | null,
  ): Observable<NearbyLocation[]> {
    const strictCity = normalizeLocationId(cityId);
    if (strictCity) return this.searchNearby(term, strictCity);

    const preferred = this.getPreferredCityId();
    if (!preferred) return this.searchNearby(term);

    const soft = (o: Observable<NearbyLocation[]>) =>
      o.pipe(catchError(() => of(null as NearbyLocation[] | null)));
    const local$ = soft(this.searchNearby(term, preferred)).pipe(shareReplay(1));
    const all$ = soft(this.searchNearby(term));

    const early$ = local$.pipe(
      filter((local): local is NearbyLocation[] => !!local && local.length > 0),
    );
    const complete$ = forkJoin([local$, all$]).pipe(
      switchMap(([local, all]) =>
        local === null && all === null
          ? throwError(() => new Error('Nearby search failed'))
          : of(normalizeNearbyResults([...(local || []), ...(all || [])])),
      ),
    );
    return merge(early$, complete$);
  }

  /** City of the last location the user picked (used to rank results). */
  getPreferredCityId(): number | null {
    try {
      return normalizeLocationId(localStorage.getItem(PREFERRED_CITY_KEY));
    } catch {
      return null;
    }
  }

  rememberPreferredCity(cityId: number | null | undefined): void {
    const id = normalizeLocationId(cityId);
    if (!id) return;
    try {
      localStorage.setItem(PREFERRED_CITY_KEY, String(id));
    } catch {
      // Storage unavailable (private mode): ranking simply stays neutral.
    }
  }

  /** The default country (the API returns a list; the app uses the first). */
  getCountry(): Observable<CountryOption | null> {
    if (!this.country$) {
      this.country$ = this.commonService.getCountry().pipe(
        map((data: any) => (Array.isArray(data) && data.length ? data[0] : null)),
        tap((country) => {
          if (!country) this.country$ = undefined;
        }),
        catchError(() => {
          this.country$ = undefined;
          return of(null);
        }),
        shareReplay(1),
      );
    }
    return this.country$;
  }

  /** States of the default country. */
  getStates(): Observable<LocationOption[]> {
    return this.getCountry().pipe(
      switchMap((country) =>
        country ? this.getStatesByCountry(country.id) : of([]),
      ),
    );
  }

  getStatesByCountry(countryId: number): Observable<LocationOption[]> {
    return this.cached(this.states, countryId, () =>
      this.commonService.getStatesByCountry(countryId),
    );
  }

  getCitiesByState(stateId: number): Observable<LocationOption[]> {
    return this.cached(this.cities, stateId, () =>
      this.commonService.getCitiesByState(stateId),
    );
  }

  getNearByByCity(cityId: number): Observable<LocationOption[]> {
    return this.cached(this.nearBy, cityId, () =>
      this.commonService.getNearPlacesByCity(cityId),
    );
  }

  /** Case- and space-insensitive name match. */
  static findByName(
    options: LocationOption[],
    name: string | null | undefined,
  ): LocationOption | undefined {
    const wanted = (name || '').trim().toLowerCase();
    if (!wanted) return undefined;
    return options.find((o) => (o.name || '').trim().toLowerCase() === wanted);
  }

  static findById(
    options: LocationOption[],
    id: number | null | undefined,
  ): LocationOption | undefined {
    const wanted = normalizeLocationId(id);
    if (wanted === null) return undefined;
    return options.find((o) => Number(o.id) === wanted);
  }

  /**
   * Resolves a saved location (IDs and/or strings) to the matching options.
   * IDs win when present; names are the fallback for records saved before
   * the ID-based strategy. Anything that cannot be matched is left undefined.
   */
  resolve(saved: LocationSelection): Observable<{
    state?: LocationOption;
    city?: LocationOption;
    nearBy?: LocationOption;
  }> {
    return this.getStates().pipe(
      switchMap((states) => {
        const state = LocationService.findByName(states, saved.state);
        if (!state) return of({});
        return this.getCitiesByState(state.id).pipe(
          switchMap((cities) => {
            const city =
              LocationService.findById(cities, saved.cityId) ||
              LocationService.findByName(cities, saved.city);
            if (!city) return of({ state });
            return this.getNearByByCity(city.id).pipe(
              map((places) => {
                const nearBy =
                  LocationService.findById(places, saved.nearById) ||
                  LocationService.findByName(places, saved.area);
                return { state, city, nearBy };
              }),
            );
          }),
        );
      }),
      catchError(() => of({})),
    );
  }

  private cached(
    cache: Map<number, Observable<LocationOption[]>>,
    key: number,
    load: () => Observable<any>,
  ): Observable<LocationOption[]> {
    let request = cache.get(key);
    if (!request) {
      request = load().pipe(
        map((data: any) =>
          (Array.isArray(data) ? data : [])
            .filter((o: any) => o && o.id != null && o.name)
            .map((o: any) => ({ ...o, id: Number(o.id) }) as LocationOption),
        ),
        catchError(() => {
          cache.delete(key);
          return of([] as LocationOption[]);
        }),
        shareReplay(1),
      );
      cache.set(key, request);
    }
    return request;
  }
}
