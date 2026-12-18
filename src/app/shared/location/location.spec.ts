import { formatLocation } from './location-format.util';
import {
  applyLocationToClassifiedPayload,
  buildLocationSuggestions,
  emptyLocationSelection,
  isCityLevelNearby,
  locationFromBusinessAddress,
  locationFromClassified,
  nearbyDisplayName,
  normalizeLocationId,
  normalizeNearbyResults,
  sameLocationSelection,
  sameSelectedLocation,
  selectedLocationFromNearby,
  selectedLocationFromSuggestion,
  suggestionLabel,
  toApiLocationId,
} from './location.model';
import { rankNearbyResults } from './location.service';
import {
  locationSearchFromSelected,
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

  it('builds the client-side filter from an autocomplete selection', () => {
    const fromAc = locationSearchFromSelected({
      kind: 'nearby',
      cityId: 13,
      nearbyId: 169642,
      cityName: 'Bangalore',
      nearbyName: 'Whitefield',
      displayName: 'Whitefield, Bangalore',
    });
    expect(fromAc.cityId).toBe(13);
    expect(fromAc.nearById).toBe(169642);
    expect(locationSearchLabel(fromAc)).toBe('Whitefield, Bangalore');
    expect(locationSearchFromSelected(null).cityId).toBeNull();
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

describe('nearby autocomplete helpers', () => {
  it('maps a Common/nearby row to the selected location', () => {
    const selected = selectedLocationFromNearby({
      id: 169642,
      name: 'Whitefield',
      cityId: 13,
      cityName: 'Bangalore',
    });
    expect(selected).toEqual({
      kind: 'nearby',
      cityId: 13,
      nearbyId: 169642,
      cityName: 'Bangalore',
      nearbyName: 'Whitefield',
      displayName: 'Whitefield, Bangalore',
    });
  });

  it('cleans the response: trims, drops invalid rows and duplicates', () => {
    const rows = normalizeNearbyResults([
      { id: 1, name: 'Bangalore ', cityId: 13, cityName: 'Bangalore' },
      { id: 2, name: 'Hullegowdanahalli', cityId: 13, cityName: 'Bangalore' },
      { id: 3, name: 'Hullegowdanahalli', cityId: 13, cityName: 'Bangalore' },
      { id: 2, name: 'Repeat id', cityId: 13, cityName: 'Bangalore' },
      { id: 0, name: 'No id', cityId: 13, cityName: 'Bangalore' },
      { id: 4, name: 'No city', cityId: 0, cityName: '' },
      { id: 5, name: '', cityId: 13, cityName: 'Bangalore' },
    ]);
    expect(rows.map((r) => r.id)).toEqual([1, 2]);
    expect(rows[0].name).toBe('Bangalore');
    expect(normalizeNearbyResults('not an array')).toEqual([]);
  });

  it('formats "Area, City"', () => {
    expect(nearbyDisplayName('Whitefield', 'Bangalore')).toBe(
      'Whitefield, Bangalore',
    );
    expect(nearbyDisplayName('Whitefield', '')).toBe('Whitefield');
  });

  it('compares selections by ids', () => {
    const a = selectedLocationFromNearby({
      id: 1,
      name: 'A',
      cityId: 2,
      cityName: 'B',
    });
    expect(sameSelectedLocation(a, { ...a })).toBeTrue();
    expect(sameSelectedLocation(a, { ...a, nearbyId: 9 })).toBeFalse();
    expect(sameSelectedLocation(null, null)).toBeTrue();
    expect(sameSelectedLocation(a, null)).toBeFalse();
  });

  it('ranks names starting with the text first', () => {
    const r = (id: number, name: string) => ({
      id,
      name,
      cityId: 1,
      cityName: 'X',
    });
    const ranked = rankNearbyResults(
      [r(1, 'Awha Yunuspur'), r(2, 'Old White Town'), r(3, 'Whitefield')],
      'wh',
    );
    expect(ranked.map((x) => x.id)).toEqual([3, 2, 1]);
  });
});

describe('city vs nearby selections', () => {
  // Shapes taken from GET Common/nearby?search=Bangalore.
  const CITY_ROW = { id: 169600, name: 'Bangalore', cityId: 13, cityName: 'Bangalore' };
  const BANGALORE_CITY_AREA = {
    id: 169723,
    name: 'Bangalore City',
    cityId: 13,
    cityName: 'Bangalore',
  };
  const BAZAAR = { id: 169601, name: 'Bangalore Bazaar', cityId: 13, cityName: 'Bangalore' };
  const WHITEFIELD = { id: 169642, name: 'Whitefield', cityId: 13, cityName: 'Bangalore' };

  it('recognises the city-level row of Common/nearby', () => {
    expect(isCityLevelNearby(CITY_ROW)).toBeTrue();
    expect(isCityLevelNearby({ ...CITY_ROW, name: '  bangalore ' })).toBeTrue();
    expect(isCityLevelNearby(BANGALORE_CITY_AREA)).toBeFalse();
    expect(isCityLevelNearby(WHITEFIELD)).toBeFalse();
  });

  it('a city-level row becomes a city-only selection', () => {
    expect(selectedLocationFromNearby(CITY_ROW)).toEqual({
      kind: 'city',
      cityId: 13,
      nearbyId: null,
      cityName: 'Bangalore',
      nearbyName: '',
      displayName: 'Bangalore',
    });
  });

  it('lists the whole city first, once, and keeps real areas', () => {
    const options = buildLocationSuggestions(
      [BAZAAR, CITY_ROW, BANGALORE_CITY_AREA],
      'Bangalore',
    );
    expect(options.map(suggestionLabel)).toEqual([
      'Bangalore',
      'Bangalore Bazaar, Bangalore',
      'Bangalore City, Bangalore',
    ]);
    expect(options[0].kind).toBe('city');
    expect(options[0].nearbyId).toBeNull();
    expect(options.filter((o) => o.kind === 'city').length).toBe(1);
  });

  it('offers the city when its name matches, even without a city-level row', () => {
    const options = buildLocationSuggestions(
      [{ id: 5, name: 'Connaught Place', cityId: 251, cityName: 'New Delhi' }],
      'delhi',
    );
    expect(options.map((o) => [o.kind, suggestionLabel(o)])).toEqual([
      ['city', 'New Delhi'],
      ['nearby', 'Connaught Place, New Delhi'],
    ]);
  });

  it('does not offer a city when only an area matches', () => {
    const options = buildLocationSuggestions([WHITEFIELD], 'white');
    expect(options.map((o) => o.kind)).toEqual(['nearby']);
    expect(selectedLocationFromSuggestion(options[0])).toEqual({
      kind: 'nearby',
      cityId: 13,
      nearbyId: 169642,
      cityName: 'Bangalore',
      nearbyName: 'Whitefield',
      displayName: 'Whitefield, Bangalore',
    });
  });

  it('a city selection filters by city only', () => {
    const city = selectedLocationFromNearby(CITY_ROW);
    const search = locationSearchFromSelected(city);
    expect(search.cityId).toBe(13);
    expect(search.nearById).toBeNull();
    expect(search.area).toBe('');
    expect(locationSearchLabel(search)).toBe('Bangalore');
  });

  it('city and area of the same city are different selections', () => {
    expect(
      sameSelectedLocation(
        selectedLocationFromNearby(CITY_ROW),
        selectedLocationFromNearby(WHITEFIELD),
      ),
    ).toBeFalse();
  });
});
