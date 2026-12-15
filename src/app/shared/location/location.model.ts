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
