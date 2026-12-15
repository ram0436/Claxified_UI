import { Injectable } from '@angular/core';
import { Observable, of } from 'rxjs';
import { catchError, map, shareReplay, switchMap, tap } from 'rxjs/operators';
import { CommonService } from '../service/common.service';
import {
  LocationOption,
  LocationSelection,
  normalizeLocationId,
} from './location.model';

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

  constructor(private commonService: CommonService) {}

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
