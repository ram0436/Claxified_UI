import { of, throwError } from 'rxjs';
import { formatLocation } from './location-format.util';
import {
  emptyLocationSelection,
  nearbyDisplayName,
  selectedLocationFromSelection,
  selectionFromSelectedLocation,
} from './location.model';
import {
  CLASSIFIED_LOCATION_FILTER_KEYS,
  applySelectedLocationToFilter,
  locationSearchFromFilter,
  matchesLocationSearch,
} from './location-search';
import { LocationService } from './location.service';

describe('location display', () => {
  it('formats nearby / city without stray or repeated separators', () => {
    expect(formatLocation('Whitefield', 'Bangalore')).toBe('Whitefield, Bangalore');
    expect(formatLocation('', 'Bangalore')).toBe('Bangalore');
    expect(formatLocation('Whitefield', '')).toBe('Whitefield');
    expect(formatLocation('', null)).toBe('');
    expect(formatLocation('Bangalore', 'Bangalore')).toBe('Bangalore');
    expect(formatLocation(' bangalore ', 'Bangalore')).toBe('bangalore');
    expect(nearbyDisplayName('Bangalore ', 'Bangalore')).toBe('Bangalore');
    expect(nearbyDisplayName('Whitefield', 'Bangalore')).toBe('Whitefield, Bangalore');
  });
});

describe('form <-> autocomplete adapters', () => {
  it('turns saved selections into autocomplete values', () => {
    expect(selectedLocationFromSelection(emptyLocationSelection())).toBeNull();
    expect(
      selectedLocationFromSelection({ country: '', state: 'Karnataka', city: 'Bangalore', area: 'Whitefield', cityId: 13, nearById: 169642 }),
    ).toEqual(jasmine.objectContaining({ kind: 'nearby', nearbyId: 169642, displayName: 'Whitefield, Bangalore' }));
    expect(
      selectedLocationFromSelection({ country: '', state: '', city: 'Bangalore', area: '', cityId: 13, nearById: null }),
    ).toEqual(jasmine.objectContaining({ kind: 'city', nearbyId: null, displayName: 'Bangalore' }));
    // older record: names only, IDs stay null
    expect(
      selectedLocationFromSelection({ country: '', state: 'Karnataka', city: 'Bangalore', area: 'Whitefield', cityId: null, nearById: null }),
    ).toEqual(jasmine.objectContaining({ cityId: null, nearbyId: null, displayName: 'Whitefield, Bangalore' }));
  });

  it('keeps the state only while the city is unchanged', () => {
    const prev = { country: 'India', state: 'Karnataka', city: 'Bangalore', area: '', cityId: 13, nearById: null };
    const same = selectionFromSelectedLocation(
      { kind: 'nearby', cityId: 13, nearbyId: 1, cityName: 'Bangalore', nearbyName: 'Whitefield', displayName: '' },
      prev,
    );
    expect(same.state).toBe('Karnataka');
    const other = selectionFromSelectedLocation(
      { kind: 'city', cityId: 99, nearbyId: null, cityName: 'Varanasi', nearbyName: '', displayName: '' },
      prev,
    );
    expect(other.state).toBe('');
    expect(other.country).toBe('India');
    expect(other.nearById).toBeNull();
  });
});

describe('classified filter location', () => {
  const filter = () => ({ state: 'Old', city: null, nearBy: null, cityId: null, nearById: null } as any);

  it('stores city-only and nearby picks with the right IDs', () => {
    const f = filter();
    applySelectedLocationToFilter(f, { kind: 'city', cityId: 13, nearbyId: null, cityName: 'Bangalore', nearbyName: '', displayName: 'Bangalore' });
    expect(f).toEqual({ state: null, city: 'Bangalore', nearBy: null, cityId: 13, nearById: null });
    applySelectedLocationToFilter(f, { kind: 'nearby', cityId: 13, nearbyId: 169642, cityName: 'Bangalore', nearbyName: 'Whitefield', displayName: '' });
    expect(f).toEqual({ state: null, city: 'Bangalore', nearBy: 'Whitefield', cityId: 13, nearById: 169642 });
    applySelectedLocationToFilter(f, null);
    expect(f).toEqual({ state: null, city: null, nearBy: null, cityId: null, nearById: null });
  });

  it('matches ads by IDs when present and by names for older ads', () => {
    const f = filter();
    applySelectedLocationToFilter(f, { kind: 'nearby', cityId: 13, nearbyId: 169642, cityName: 'Bangalore', nearbyName: 'Whitefield', displayName: '' });
    const search = locationSearchFromFilter(f);
    expect(matchesLocationSearch({ cityId: 13, nearById: 169642, city: 'x', nearBy: 'y' }, search)).toBeTrue();
    expect(matchesLocationSearch({ cityId: 13, nearById: 5 }, search)).toBeFalse();
    expect(matchesLocationSearch({ city: 'bangalore', nearBy: 'WHITEFIELD' }, search)).toBeTrue();
    expect(matchesLocationSearch({ city: 'Bangalore', nearBy: 'Kadugodi' }, search)).toBeFalse();
    expect(CLASSIFIED_LOCATION_FILTER_KEYS).toEqual(['city', 'nearBy', 'cityId', 'nearById']);
  });
});

describe('LocationService.findStateForCity', () => {
  it('walks the states until the city is found and caches the answer', () => {
    const common = {
      getCountry: jasmine.createSpy().and.returnValue(of([{ id: 1, name: 'India' }])),
      getStatesByCountry: jasmine.createSpy().and.returnValue(of([{ id: 7, name: 'Delhi' }, { id: 14, name: 'Karnataka' }])),
      getCitiesByState: jasmine.createSpy().and.callFake((id: number) =>
        of(id === 14 ? [{ id: 13, name: 'Bangalore', stateId: 14 }] : [{ id: 2, name: 'New Delhi', stateId: 7 }]),
      ),
    };
    const service = new LocationService(common as any);
    let state: any;
    service.findStateForCity(13).subscribe((s) => (state = s));
    expect(state?.name).toBe('Karnataka');
    const calls = common.getCitiesByState.calls.count();
    service.findStateForCity(13).subscribe((s) => (state = s));
    expect(common.getCitiesByState.calls.count()).toBe(calls);
    let delhi: any;
    service.findStateForCity(2).subscribe((s) => (delhi = s));
    expect(delhi?.name).toBe('Delhi'); // learnt from the lists already loaded
  });

  it('answers null for an unknown city or a failed request', () => {
    const common = {
      getCountry: jasmine.createSpy().and.returnValue(of([{ id: 1, name: 'India' }])),
      getStatesByCountry: jasmine.createSpy().and.returnValue(of([{ id: 14, name: 'Karnataka' }])),
      getCitiesByState: jasmine.createSpy().and.returnValue(throwError(() => new Error('x'))),
    };
    const service = new LocationService(common as any);
    let state: any = 'unset';
    service.findStateForCity(13).subscribe((s) => (state = s));
    expect(state).toBeNull();
    service.findStateForCity(null).subscribe((s) => (state = s));
    expect(state).toBeNull();
  });
});
