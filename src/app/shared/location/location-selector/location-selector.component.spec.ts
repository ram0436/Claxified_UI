import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { of } from 'rxjs';
import { LocationModule } from '../location.module';
import { LocationOption, LocationSelection } from '../location.model';
import { LocationService } from '../location.service';
import { LocationSelectorComponent } from './location-selector.component';

const STATES: LocationOption[] = [
  { id: 1, name: 'Karnataka' },
  { id: 2, name: 'Telangana' },
];
const CITIES: Record<number, LocationOption[]> = {
  1: [{ id: 123, name: 'Bangalore', stateId: 1 }],
  2: [{ id: 200, name: 'Hyderabad', stateId: 2 }],
};
const NEAR_BY: Record<number, LocationOption[]> = {
  123: [
    { id: 456, name: 'Whitefield', cityId: 123 },
    { id: 457, name: 'Koramangala', cityId: 123 },
  ],
  200: [{ id: 300, name: 'Ameerpet', cityId: 200 }],
};

class FakeLocationService {
  getCountry = () => of({ id: 1, name: 'India' });
  getStates = () => of(STATES);
  getCitiesByState = (id: number) => of(CITIES[id] || []);
  getNearByByCity = (id: number) => of(NEAR_BY[id] || []);
  resolve(saved: LocationSelection) {
    const state = LocationService.findByName(STATES, saved.state);
    if (!state) return of({});
    const cities = CITIES[state.id] || [];
    const city =
      LocationService.findById(cities, saved.cityId) ||
      LocationService.findByName(cities, saved.city);
    if (!city) return of({ state });
    const places = NEAR_BY[city.id] || [];
    const nearBy =
      LocationService.findById(places, saved.nearById) ||
      LocationService.findByName(places, saved.area);
    return of({ state, city, nearBy });
  }
}

function option(value: LocationOption): any {
  return { option: { value } };
}

describe('LocationSelectorComponent', () => {
  let fixture: ComponentFixture<LocationSelectorComponent>;
  let component: LocationSelectorComponent;
  let emitted: LocationSelection[];

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [LocationModule, NoopAnimationsModule],
      providers: [{ provide: LocationService, useClass: FakeLocationService }],
    }).compileComponents();

    fixture = TestBed.createComponent(LocationSelectorComponent);
    component = fixture.componentInstance;
    emitted = [];
    component.selectionChange.subscribe((s) => emitted.push(s));
    fixture.detectChanges();
  });

  const last = () => emitted[emitted.length - 1];

  it('captures state, city and near by with their ids', () => {
    component.onStateSelected(option(STATES[0]));
    expect(component.cities).toEqual(CITIES[1]);
    component.onCitySelected(option(CITIES[1][0]));
    expect(component.nearByPlaces).toEqual(NEAR_BY[123]);
    component.onNearBySelected(option(NEAR_BY[123][0]));

    expect(last()).toEqual({
      country: 'India',
      state: 'Karnataka',
      city: 'Bangalore',
      area: 'Whitefield',
      cityId: 123,
      nearById: 456,
    });
  });

  it('allows a city without a near by location', () => {
    component.onStateSelected(option(STATES[0]));
    component.onCitySelected(option(CITIES[1][0]));
    expect(last().cityId).toBe(123);
    expect(last().nearById).toBeNull();
    expect(last().area).toBe('');
  });

  it('resets city and near by (and their ids) when the state changes', () => {
    component.onStateSelected(option(STATES[0]));
    component.onCitySelected(option(CITIES[1][0]));
    component.onNearBySelected(option(NEAR_BY[123][0]));

    component.clear('state');
    component.onStateSelected(option(STATES[1]));

    expect(last()).toEqual({
      country: 'India',
      state: 'Telangana',
      city: '',
      area: '',
      cityId: null,
      nearById: null,
    });
    expect(component.cities).toEqual(CITIES[2]);
    expect(component.nearByPlaces).toEqual([]);
  });

  it('resets near by (and nearById) when the city changes', () => {
    component.onStateSelected(option(STATES[0]));
    component.onCitySelected(option(CITIES[1][0]));
    component.onNearBySelected(option(NEAR_BY[123][1]));

    component.clear('city');
    expect(last().cityId).toBeNull();
    expect(last().nearById).toBeNull();
    expect(last().area).toBe('');
    expect(last().state).toBe('Karnataka');
  });

  it('restores a saved record from its ids', () => {
    component.value = {
      country: 'India',
      state: 'Karnataka',
      city: 'Bangalore',
      area: 'Whitefield',
      cityId: 123,
      nearById: 456,
    };
    component.ngOnChanges({ value: {} as any });
    // Already consistent: nothing to emit, nothing cleared.
    expect(emitted.length).toBe(0);
    expect(component.current.nearById).toBe(456);
    expect(component.nearByPlaces).toEqual(NEAR_BY[123]);
  });

  it('resolves ids for older records that only have names', () => {
    component.value = {
      country: '',
      state: 'Karnataka',
      city: 'bangalore',
      area: 'Whitefield',
      cityId: null,
      nearById: null,
    };
    component.ngOnChanges({ value: {} as any });
    expect(last().cityId).toBe(123);
    expect(last().nearById).toBe(456);
    expect(last().city).toBe('Bangalore');
  });

  it('keeps an older address that cannot be resolved', () => {
    component.value = {
      country: 'India',
      state: 'Karnataka',
      city: 'Bangalore Urban',
      area: 'Some Post Office',
      cityId: null,
      nearById: null,
    };
    component.ngOnChanges({ value: {} as any });
    expect(emitted.length).toBe(0);
    expect(component.current.city).toBe('Bangalore Urban');
    expect(component.current.area).toBe('Some Post Office');
  });

  it('selects an exact typed match and discards other typed text', fakeAsync(() => {
    component.stateCtrl.setValue('karnataka');
    component.onBlur('state');
    tick(250);
    expect(last().state).toBe('Karnataka');

    component.cityCtrl.setValue('Nowhere');
    component.onBlur('city');
    tick(250);
    expect(component.cityCtrl.value).toBe('');
    expect(last().cityId).toBeNull();
  }));
});
