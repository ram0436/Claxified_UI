import { formatLocation } from './location-format.util';
import {
  LocationSelection,
  SelectedLocation,
  normalizeLocationId,
} from './location.model';

/**
 * Location part of a client-side search (classified ads home filters the ads
 * it has loaded). Business search sends the autocomplete's IDs straight to
 * GET Business/search instead.
 */
export interface LocationSearchState {
  state: string;
  city: string;
  /** Nearby location / area name. */
  area: string;
  cityId: number | null;
  nearById: number | null;
}

export function emptyLocationSearch(): LocationSearchState {
  return { state: '', city: '', area: '', cityId: null, nearById: null };
}

export function locationSearchFromSelection(
  selection: LocationSelection,
): LocationSearchState {
  return {
    state: selection.state || '',
    city: selection.city || '',
    area: selection.area || '',
    cityId: normalizeLocationId(selection.cityId),
    nearById: normalizeLocationId(selection.nearById),
  };
}

/** From the location autocomplete's selection (null: no location). */
export function locationSearchFromSelected(
  selected: SelectedLocation | null | undefined,
): LocationSearchState {
  if (!selected) return emptyLocationSearch();
  return {
    state: '',
    city: selected.cityName || '',
    area: selected.kind === 'city' ? '' : selected.nearbyName || '',
    cityId: normalizeLocationId(selected.cityId),
    nearById:
      selected.kind === 'city' ? null : normalizeLocationId(selected.nearbyId),
  };
}

export function hasLocationSearch(
  search: LocationSearchState | null | undefined,
): boolean {
  return !!(search && (search.cityId || search.city));
}

/** "Whitefield, Bangalore", "Bangalore" or "". */
export function locationSearchLabel(
  search: LocationSearchState | null | undefined,
): string {
  return search ? formatLocation(search.area, search.city) : '';
}

function sameName(a: unknown, b: unknown): boolean {
  return (
    String(a ?? '').trim().toLowerCase() === String(b ?? '').trim().toLowerCase()
  );
}

/**
 * Client-side location match for lists that are filtered in the browser.
 * Compares IDs when both sides have them (records created with the new
 * location selector), otherwise falls back to names (older records).
 *
 * @param record any object with city / cityId and an area or nearBy field.
 */
export function matchesLocationSearch(
  record: {
    city?: unknown;
    cityId?: unknown;
    area?: unknown;
    nearBy?: unknown;
    nearById?: unknown;
  },
  search: LocationSearchState | null | undefined,
): boolean {
  if (!hasLocationSearch(search)) return true;
  const s = search as LocationSearchState;

  const recordCityId = normalizeLocationId(record.cityId);
  const cityMatches =
    s.cityId && recordCityId
      ? recordCityId === s.cityId
      : sameName(record.city, s.city);
  if (!cityMatches) return false;

  if (!s.nearById && !s.area) return true;
  const recordNearById = normalizeLocationId(record.nearById);
  const recordArea = record.nearBy ?? record.area;
  return s.nearById && recordNearById
    ? recordNearById === s.nearById
    : sameName(recordArea, s.area);
}
