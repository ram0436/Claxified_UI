import { formatLocation } from './location-format.util';
import { LocationSelection, normalizeLocationId } from './location.model';

/**
 * Location part of a search (business search, classified ads search).
 *
 * The IDs are kept alongside the names so the ID-based search endpoints can
 * be adopted without touching the UI. Until then requests use the names.
 */
export interface LocationSearchState {
  state: string;
  city: string;
  /** Nearby location / area name. */
  area: string;
  cityId: number | null;
  nearById: number | null;
}

/**
 * Whether the search endpoints accept `cityId` / `nearById`.
 *
 * Verified against Swagger: `GET Business/search` takes searchText, city,
 * area, pincode, businessCategoryId, businessTypeId, sellerTypeId, pageIndex,
 * pageSize; `GET Dashboard/GlobalSearch` takes searchItem and city. Neither
 * accepts location IDs yet, so this stays false and only names are sent.
 * Flip it (and nothing else) once the backend ships ID-based search.
 */
export const LOCATION_ID_SEARCH_SUPPORTED = false;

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

/** Query parameters for the location part of a search request. */
export interface LocationSearchParams {
  city?: string;
  area?: string;
  cityId?: number;
  nearById?: number;
}

/**
 * Builds the location query parameters for a search request.
 * Sends IDs only when the endpoint supports them; otherwise the names the
 * existing endpoints already understand.
 */
export function buildLocationSearchParams(
  search: LocationSearchState | null | undefined,
  idsSupported: boolean = LOCATION_ID_SEARCH_SUPPORTED,
): LocationSearchParams {
  if (!search) return {};
  if (idsSupported && search.cityId) {
    const params: LocationSearchParams = { cityId: search.cityId };
    if (search.nearById) params.nearById = search.nearById;
    return params;
  }
  const params: LocationSearchParams = {};
  if (search.city) params.city = search.city;
  if (search.area) params.area = search.area;
  return params;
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
