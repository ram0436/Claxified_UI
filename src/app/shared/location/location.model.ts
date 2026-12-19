/**
 * Shared location types for the ID-based location strategy.
 *
 * Every screen that captures a location (classified Post Ad, business
 * registration, business profile editing, search) works with the same
 * `LocationSelection` shape. The display strings are still kept because the
 * backend and older records rely on them; the IDs are captured alongside.
 *
 *   state:    "Karnataka"
 *   city:     "Bangalore"   cityId:   id from Common/GetAllCity
 *   area:     "Whitefield"  nearById: id from Common/GetAllNearBy
 *
 * `area` is the nearby location. Classified ads store it as `nearBy`, business
 * addresses store it as `area`.
 */

/** One option returned by Common/GetAllState, GetAllCity or GetAllNearBy. */
export interface LocationOption {
  id: number;
  name: string;
  countryId?: number;
  stateId?: number;
  cityId?: number;
}

export interface LocationSelection {
  country: string;
  state: string;
  city: string;
  /** The nearby location / area name. */
  area: string;
  cityId: number | null;
  nearById: number | null;
}

export function emptyLocationSelection(): LocationSelection {
  return {
    country: '',
    state: '',
    city: '',
    area: '',
    cityId: null,
    nearById: null,
  };
}

/**
 * Normalises an ID coming from an API response or form state.
 * Older records have no IDs: the API returns 0, null or omits the field.
 * All of those mean "not set" and become null.
 */
export function normalizeLocationId(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null;
  const id = Number(value);
  return Number.isFinite(id) && id > 0 ? id : null;
}

/**
 * Converts an ID to the value the API expects.
 * Swagger declares cityId / nearById as non-nullable int32 on every
 * classified schema and on BusinessAddress, so "not selected" is sent as 0.
 */
export function toApiLocationId(value: unknown): number {
  return normalizeLocationId(value) ?? 0;
}

function text(value: unknown): string {
  return value === null || value === undefined ? '' : String(value).trim();
}

/** Builds a selection from a classified ad record (uses `nearBy`). */
export function locationFromClassified(record: any): LocationSelection {
  return {
    country: '',
    state: text(record?.state),
    city: text(record?.city),
    area: text(record?.nearBy),
    cityId: normalizeLocationId(record?.cityId),
    nearById: normalizeLocationId(record?.nearById),
  };
}

/** Builds a selection from a business address (uses `area`). */
export function locationFromBusinessAddress(address: any): LocationSelection {
  return {
    country: text(address?.country),
    state: text(address?.state),
    city: text(address?.city),
    area: text(address?.area),
    cityId: normalizeLocationId(address?.cityId),
    nearById: normalizeLocationId(address?.nearById),
  };
}

/**
 * Writes a selection onto a classified ad payload. Keeps the existing string
 * fields and adds the IDs in the form the API accepts.
 */
export function applyLocationToClassifiedPayload(
  payload: any,
  selection: LocationSelection,
): any {
  payload.state = selection.state || '';
  payload.city = selection.city || '';
  payload.nearBy = selection.area || '';
  payload.cityId = toApiLocationId(selection.cityId);
  payload.nearById = toApiLocationId(selection.nearById);
  return payload;
}

export function sameLocationSelection(
  a: LocationSelection | null | undefined,
  b: LocationSelection | null | undefined,
): boolean {
  if (!a || !b) return a === b;
  return (
    text(a.country) === text(b.country) &&
    text(a.state) === text(b.state) &&
    text(a.city) === text(b.city) &&
    text(a.area) === text(b.area) &&
    normalizeLocationId(a.cityId) === normalizeLocationId(b.cityId) &&
    normalizeLocationId(a.nearById) === normalizeLocationId(b.nearById)
  );
}

// ---------------------------------------------------------------------------
// Nearby location autocomplete (GET Common/nearby?search=&cityId=)
// ---------------------------------------------------------------------------

/** One row of GET Common/nearby. */
export interface NearbyLocation {
  /** The nearby location id (`nearbyId` in Business/search). */
  id: number;
  /** The nearby area name, e.g. "Whitefield". */
  name: string;
  cityId: number;
  /** e.g. "Bangalore". */
  cityName: string;
}

/**
 * What a location selection covers:
 * - 'city':   the whole city. Only `cityId` is set; `nearbyId` is null.
 * - 'nearby': one area of a city. Both `cityId` and `nearbyId` are set.
 */
export type LocationKind = 'city' | 'nearby';

/**
 * The location picked in the autocomplete. IDs are only ever set from an API
 * result the user selected, never from free text.
 */
export interface SelectedLocation {
  kind: LocationKind;
  cityId: number | null;
  /** Always null for a city selection. */
  nearbyId: number | null;
  cityName: string;
  /** '' for a city selection. */
  nearbyName: string;
  /** What the input shows: "Whitefield, Bangalore", or "Bangalore" for a city. */
  displayName: string;
}

/**
 * One option in the location dropdown: a whole city or one nearby area.
 * Built from Common/nearby rows (see `buildLocationSuggestions`).
 */
export interface LocationSuggestion {
  kind: LocationKind;
  /** Unique within one list: "city:13", "nearby:169642". */
  key: string;
  cityId: number;
  cityName: string;
  /** null for a city. */
  nearbyId: number | null;
  /** '' for a city. */
  nearbyName: string;
}

/**
 * "Whitefield, Bangalore" (or just the part that is present). A nearby name
 * equal to its city is shown once ("Bangalore", never "Bangalore, Bangalore").
 */
export function nearbyDisplayName(name: string, cityName: string): string {
  const area = text(name);
  const city = text(cityName);
  if (area && city && area.replace(/\s+/g, ' ').toLowerCase() === city.replace(/\s+/g, ' ').toLowerCase()) {
    return city;
  }
  return [area, city].filter(Boolean).join(', ');
}

/**
 * Cleans a Common/nearby response: keeps rows with a valid id, cityId and
 * name, trims names (the API returns e.g. "Bangalore ") and drops rows whose
 * visible label repeats an earlier one, so the dropdown never shows
 * duplicates.
 */
export function normalizeNearbyResults(data: unknown): NearbyLocation[] {
  const rows = Array.isArray(data) ? data : [];
  const seenIds = new Set<number>();
  const seenLabels = new Set<string>();
  const out: NearbyLocation[] = [];
  for (const row of rows as any[]) {
    const id = normalizeLocationId(row?.id);
    const cityId = normalizeLocationId(row?.cityId);
    const name = text(row?.name);
    const cityName = text(row?.cityName);
    if (id === null || cityId === null || !name) continue;
    const label = nearbyDisplayName(name, cityName).toLowerCase();
    if (seenIds.has(id) || seenLabels.has(label)) continue;
    seenIds.add(id);
    seenLabels.add(label);
    out.push({ id, name, cityId, cityName });
  }
  return out;
}

function comparableName(value: unknown): string {
  return text(value).replace(/\s+/g, ' ').toLowerCase();
}

/**
 * True for a Common/nearby row that stands for the city itself rather than
 * an area in it, e.g. `{ id: 169600, name: "Bangalore ", cityId: 13,
 * cityName: "Bangalore" }`.
 *
 * Common/nearby has no location-type field and there is no city search
 * endpoint (Common/GetAllCity only lists the cities of one state), so the
 * row's own `cityName` (the name of the city record `cityId` points to) is
 * the reference: a row whose name is exactly that name is the city.
 * Business/search with that row's nearbyId returns nothing, because
 * businesses are tagged with real areas, so it must be searched as a city.
 * Rows that only contain the city name ("Bangalore City",
 * "Bangalore International Airport") remain areas.
 */
export function isCityLevelNearby(nearby: NearbyLocation): boolean {
  const name = comparableName(nearby.name);
  return !!name && name === comparableName(nearby.cityName);
}

/** How well `name` matches the typed text: 0 best, -1 no match. */
function nameMatchRank(name: string, term: string): number {
  const n = comparableName(name);
  const q = comparableName(term);
  if (!n || !q) return -1;
  if (n === q) return 0;
  if (n.startsWith(q)) return 1;
  if (n.split(/[\s(\-/]+/).some((w) => w.startsWith(q))) return 2;
  return -1;
}

/** Most whole-city options listed above the areas. */
export const MAX_CITY_SUGGESTIONS = 3;

/**
 * Turns Common/nearby rows into dropdown options.
 *
 * - City-level rows (see `isCityLevelNearby`) become whole-city options.
 * - A city whose name matches the typed text also gets a whole-city option,
 *   using the `cityId` / `cityName` the API returned for its areas, so a city
 *   can be searched even when the API has no city-level row for it.
 * - Every other row is an area option, in API (ranked) order.
 *
 * Whole-city options come first, best name match first. Nothing is
 * hardcoded: every id comes from the API response.
 */
export function buildLocationSuggestions(
  rows: NearbyLocation[],
  term: string,
): LocationSuggestion[] {
  const cities = new Map<number, { cityName: string; rank: number; order: number }>();
  const areas: LocationSuggestion[] = [];

  const addCity = (cityId: number, cityName: string, rank: number) => {
    const existing = cities.get(cityId);
    if (existing) {
      existing.rank = Math.min(existing.rank, rank);
      return;
    }
    cities.set(cityId, { cityName, rank, order: cities.size });
  };

  for (const row of rows || []) {
    const cityId = normalizeLocationId(row?.cityId);
    const nearbyId = normalizeLocationId(row?.id);
    const cityName = text(row?.cityName);
    if (cityId === null) continue;

    if (isCityLevelNearby(row)) {
      const rank = nameMatchRank(cityName, term);
      addCity(cityId, cityName, rank < 0 ? 3 : rank);
      continue;
    }

    const cityRank = nameMatchRank(cityName, term);
    if (cityRank >= 0 && cityName) addCity(cityId, cityName, cityRank);

    if (nearbyId === null || !text(row.name)) continue;
    areas.push({
      kind: 'nearby',
      key: `nearby:${nearbyId}`,
      cityId,
      cityName,
      nearbyId,
      nearbyName: text(row.name),
    });
  }

  const cityOptions: LocationSuggestion[] = Array.from(cities.entries())
    .sort(([, a], [, b]) => a.rank - b.rank || a.order - b.order)
    .slice(0, MAX_CITY_SUGGESTIONS)
    .map(([cityId, c]) => ({
      kind: 'city' as LocationKind,
      key: `city:${cityId}`,
      cityId,
      cityName: c.cityName,
      nearbyId: null,
      nearbyName: '',
    }));

  return [...cityOptions, ...areas];
}

/** The selection for a dropdown option. */
export function selectedLocationFromSuggestion(
  option: LocationSuggestion,
): SelectedLocation {
  if (option.kind === 'city' || normalizeLocationId(option.nearbyId) === null) {
    return {
      kind: 'city',
      cityId: option.cityId,
      nearbyId: null,
      cityName: option.cityName,
      nearbyName: '',
      displayName: text(option.cityName),
    };
  }
  return {
    kind: 'nearby',
    cityId: option.cityId,
    nearbyId: option.nearbyId,
    cityName: option.cityName,
    nearbyName: option.nearbyName,
    displayName: nearbyDisplayName(option.nearbyName, option.cityName),
  };
}

/** Dropdown / input label: "Whitefield, Bangalore" or "Bangalore". */
export function suggestionLabel(option: LocationSuggestion): string {
  return option.kind === 'city'
    ? text(option.cityName)
    : nearbyDisplayName(option.nearbyName, option.cityName);
}

/**
 * The selection for a Common/nearby row. A city-level row is normalised to a
 * whole-city selection (nearbyId null).
 */
export function selectedLocationFromNearby(
  nearby: NearbyLocation,
): SelectedLocation {
  if (isCityLevelNearby(nearby)) {
    return selectedLocationFromSuggestion({
      kind: 'city',
      key: `city:${nearby.cityId}`,
      cityId: nearby.cityId,
      cityName: nearby.cityName,
      nearbyId: null,
      nearbyName: '',
    });
  }
  return {
    kind: 'nearby',
    cityId: nearby.cityId,
    nearbyId: nearby.id,
    cityName: nearby.cityName,
    nearbyName: nearby.name,
    displayName: nearbyDisplayName(nearby.name, nearby.cityName),
  };
}

export function sameSelectedLocation(
  a: SelectedLocation | null | undefined,
  b: SelectedLocation | null | undefined,
): boolean {
  if (!a || !b) return !a && !b;
  return (
    normalizeLocationId(a.cityId) === normalizeLocationId(b.cityId) &&
    normalizeLocationId(a.nearbyId) === normalizeLocationId(b.nearbyId)
  );
}

// ---------------------------------------------------------------------------
// Form adapters: LocationSelection (forms, payloads) <-> SelectedLocation
// (autocomplete). Used by <app-location-field>.
// ---------------------------------------------------------------------------

/**
 * The autocomplete value for a saved / current form location.
 * - IDs present: a real city or nearby selection.
 * - Older records with names but no IDs: shown as text (IDs stay null), so
 *   an existing address is displayed and never wiped by opening a form.
 * - Nothing saved: null (empty box).
 */
export function selectedLocationFromSelection(
  selection: LocationSelection | null | undefined,
): SelectedLocation | null {
  if (!selection) return null;
  const city = text(selection.city);
  const area = text(selection.area);
  if (!city && !area) return null;
  const cityId = normalizeLocationId(selection.cityId);
  const nearbyId = normalizeLocationId(selection.nearById);
  const isNearby = !!nearbyId || (!!area && !cityId);
  return {
    kind: isNearby && area ? 'nearby' : 'city',
    cityId,
    nearbyId: isNearby ? nearbyId : null,
    cityName: city,
    nearbyName: isNearby ? area : '',
    displayName: nearbyDisplayName(isNearby ? area : '', city),
  };
}

/**
 * The form location for an autocomplete pick. The nearby API does not return
 * a state, so `state` is taken from `previous` when the city is unchanged and
 * is otherwise left empty for the caller to resolve
 * (LocationService.findStateForCity). Country is kept from `previous`.
 */
export function selectionFromSelectedLocation(
  selected: SelectedLocation | null,
  previous: LocationSelection | null | undefined,
  defaultCountry: string = '',
): LocationSelection {
  const prev = previous || emptyLocationSelection();
  if (!selected) {
    return { ...emptyLocationSelection(), country: text(prev.country) };
  }
  const cityId = normalizeLocationId(selected.cityId);
  const sameCity = !!cityId && cityId === normalizeLocationId(prev.cityId);
  const isNearby = selected.kind === 'nearby' && !!normalizeLocationId(selected.nearbyId);
  return {
    country: text(prev.country) || text(defaultCountry),
    state: sameCity ? text(prev.state) : '',
    city: text(selected.cityName),
    area: isNearby ? text(selected.nearbyName) : '',
    cityId,
    nearById: isNearby ? normalizeLocationId(selected.nearbyId) : null,
  };
}
