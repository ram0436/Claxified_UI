import { formatLocation } from './location-format.util';
import {
  applyLocationToClassifiedPayload,
  emptyLocationSelection,
  locationFromBusinessAddress,
  locationFromClassified,
  normalizeLocationId,
  sameLocationSelection,
  toApiLocationId,
} from './location.model';
import {
  buildLocationSearchParams,
  locationSearchFromSelection,
  locationSearchLabel,
  matchesLocationSearch,
} from './location-search';

describe('formatLocation', () => {
  it('joins near by and city', () => {
    expect(formatLocation('Whitefield', 'Bangalore')).toBe(
      'Whitefield, Bangalore',
    );
  });

  it('has no leading comma when near by is missing', () => {
    expect(formatLocation('', 'Bangalore')).toBe('Bangalore');
    expect(formatLocation(null, 'Bangalore')).toBe('Bangalore');
    expect(formatLocation(undefined, ' Bangalore ')).toBe('Bangalore');
  });

  it('shows only the near by when the city is missing', () => {
    expect(formatLocation('Whitefield', '')).toBe('Whitefield');
  });

  it('is empty when nothing is set', () => {
    expect(formatLocation(null, undefined, '  ')).toBe('');
  });
});

describe('location ids', () => {
  it('treats 0, null, undefined and invalid values as not set', () => {
    expect(normalizeLocationId(0)).toBeNull();
    expect(normalizeLocationId(null)).toBeNull();
    expect(normalizeLocationId(undefined)).toBeNull();
    expect(normalizeLocationId('')).toBeNull();
    expect(normalizeLocationId('abc')).toBeNull();
    expect(normalizeLocationId('123')).toBe(123);
  });

  it('sends 0 to the API when an id is not set', () => {
    expect(toApiLocationId(null)).toBe(0);
    expect(toApiLocationId(456)).toBe(456);
  });
});

describe('classified payload', () => {
  it('writes names and ids, keeping other fields', () => {
    const payload: any = { title: 'Phone', pincode: '560066' };
    applyLocationToClassifiedPayload(payload, {
      country: 'India',
      state: 'Karnataka',
      city: 'Bangalore',
      area: 'Whitefield',
      cityId: 123,
      nearById: 456,
    });
    expect(payload).toEqual({
      title: 'Phone',
      pincode: '560066',
      state: 'Karnataka',
      city: 'Bangalore',
      nearBy: 'Whitefield',
      cityId: 123,
      nearById: 456,
    });
  });

  it('sends nearById 0 when only a city is chosen', () => {
    const payload: any = {};
    applyLocationToClassifiedPayload(payload, {
      ...emptyLocationSelection(),
      state: 'Karnataka',
      city: 'Bangalore',
      cityId: 123,
    });
    expect(payload.cityId).toBe(123);
    expect(payload.nearById).toBe(0);
    expect(payload.nearBy).toBe('');
  });

  it('reads older records without ids', () => {
    const selection = locationFromClassified({
      state: 'Karnataka',
      city: 'Bangalore',
      nearBy: 'Whitefield',
    });
    expect(selection.cityId).toBeNull();
    expect(selection.nearById).toBeNull();
    expect(selection.area).toBe('Whitefield');
  });

  it('reads business addresses (area -> area)', () => {
    const selection = locationFromBusinessAddress({
      country: 'India',
      state: 'Karnataka',
      city: 'Bangalore',
      area: 'Whitefield',
      cityId: 0,
    });
    expect(selection.area).toBe('Whitefield');
    expect(selection.cityId).toBeNull();
  });

  it('compares selections by value', () => {
    const a = { ...emptyLocationSelection(), city: 'Bangalore', cityId: 1 };
    expect(sameLocationSelection(a, { ...a })).toBeTrue();
    expect(sameLocationSelection(a, { ...a, cityId: 2 })).toBeFalse();
  });
});

describe('location search', () => {
  const search = locationSearchFromSelection({
    country: 'India',
    state: 'Karnataka',
    city: 'Bangalore',
    area: 'Whitefield',
    cityId: 123,
    nearById: 456,
  });

  it('keeps ids in the search state', () => {
    expect(search.cityId).toBe(123);
    expect(search.nearById).toBe(456);
    expect(locationSearchLabel(search)).toBe('Whitefield, Bangalore');
  });

  it('sends names, not ids, while the endpoints do not support ids', () => {
    expect(buildLocationSearchParams(search)).toEqual({
      city: 'Bangalore',
      area: 'Whitefield',
    });
  });

  it('sends ids once the endpoints support them', () => {
    expect(buildLocationSearchParams(search, true)).toEqual({
      cityId: 123,
      nearById: 456,
    });
  });

  it('matches by id when both sides have ids, else by name', () => {
    expect(
      matchesLocationSearch({ cityId: 123, nearById: 456 }, search),
    ).toBeTrue();
    expect(
      matchesLocationSearch({ cityId: 999, nearById: 456 }, search),
    ).toBeFalse();
    expect(
      matchesLocationSearch({ city: 'bangalore', nearBy: 'WHITEFIELD' }, search),
    ).toBeTrue();
    expect(
      matchesLocationSearch({ city: 'Bangalore', nearBy: 'Koramangala' }, search),
    ).toBeFalse();
  });

  it('matches any area of the city when no near by is chosen', () => {
    const cityOnly = { ...search, area: '', nearById: null };
    expect(
      matchesLocationSearch({ city: 'Bangalore', nearBy: 'Koramangala' }, cityOnly),
    ).toBeTrue();
  });
});
