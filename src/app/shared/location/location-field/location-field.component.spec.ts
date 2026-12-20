import { NO_ERRORS_SCHEMA } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Subject, of } from 'rxjs';
import { LocationService } from '../location.service';
import {
  LocationOption,
  LocationSelection,
  SelectedLocation,
  emptyLocationSelection,
} from '../location.model';
import { LocationFieldComponent } from './location-field.component';

const WHITEFIELD: SelectedLocation = {
  kind: 'nearby',
  cityId: 13,
  nearbyId: 169642,
  cityName: 'Bangalore',
  nearbyName: 'Whitefield',
  displayName: 'Whitefield, Bangalore',
};
const BANGALORE: SelectedLocation = {
  kind: 'city',
  cityId: 13,
  nearbyId: null,
  cityName: 'Bangalore',
  nearbyName: '',
  displayName: 'Bangalore',
};
const KARNATAKA: LocationOption = { id: 14, name: 'Karnataka' };

describe('LocationFieldComponent', () => {
  let fixture: ComponentFixture<LocationFieldComponent>;
  let component: LocationFieldComponent;
  let service: jasmine.SpyObj<LocationService>;
  let emitted: LocationSelection[];
  let stateLookup: Subject<LocationOption | null>;

  beforeEach(() => {
    stateLookup = new Subject();
    service = jasmine.createSpyObj<LocationService>('LocationService', [
      'getCountry',
      'findStateForCity',
      'resolve',
    ]);
    service.getCountry.and.returnValue(of({ id: 1, name: 'India' }));
    service.findStateForCity.and.returnValue(stateLookup);
    service.resolve.and.returnValue(of({}));
    TestBed.configureTestingModule({
      declarations: [LocationFieldComponent],
      providers: [{ provide: LocationService, useValue: service }],
      schemas: [NO_ERRORS_SCHEMA], // the inner autocomplete has its own spec
    });
    fixture = TestBed.createComponent(LocationFieldComponent);
    component = fixture.componentInstance;
    emitted = [];
    component.selectionChange.subscribe((s) => emitted.push(s));
    fixture.detectChanges();
  });

  it('emits city, area and both IDs for a nearby pick, then adds the state', () => {
    component.onBoxChange(WHITEFIELD);
    expect(emitted[0]).toEqual({
      country: 'India',
      state: '',
      city: 'Bangalore',
      area: 'Whitefield',
      cityId: 13,
      nearById: 169642,
    });
    expect(service.findStateForCity).toHaveBeenCalledWith(13);
    stateLookup.next(KARNATAKA);
    expect(emitted[1].state).toBe('Karnataka');
    expect(emitted[1].nearById).toBe(169642);
  });

  it('emits only the city and cityId for a whole-city pick', () => {
    component.onBoxChange(BANGALORE);
    expect(emitted[0]).toEqual(
      jasmine.objectContaining({ city: 'Bangalore', area: '', cityId: 13, nearById: null }),
    );
  });

  it('keeps the known state when the city does not change', () => {
    component.value = { country: 'India', state: 'Karnataka', city: 'Bangalore', area: '', cityId: 13, nearById: null };
    component.ngOnChanges({ value: {} as any });
    component.onBoxChange(WHITEFIELD);
    expect(emitted[0].state).toBe('Karnataka');
    expect(service.findStateForCity).not.toHaveBeenCalled();
  });

  it('clears everything (keeping the country) when the text is edited or cleared', () => {
    component.onBoxChange(WHITEFIELD);
    component.onBoxChange(null);
    expect(emitted[emitted.length - 1]).toEqual({ ...emptyLocationSelection(), country: 'India' });
  });

  it('ignores a late state answer for a city the user already replaced', () => {
    component.onBoxChange(WHITEFIELD);
    component.onBoxChange(null);
    const count = emitted.length;
    stateLookup.next(KARNATAKA);
    expect(emitted.length).toBe(count);
  });

  it('shows an older record without IDs as text and never clears it', () => {
    component.value = { country: 'India', state: 'Karnataka', city: 'Bangalore', area: 'Whitefield', cityId: null, nearById: null };
    component.ngOnChanges({ value: {} as any });
    expect(component.boxValue?.displayName).toBe('Whitefield, Bangalore');
    expect(service.resolve).toHaveBeenCalled();
    expect(emitted.length).toBe(0); // nothing resolved -> nothing changed
  });

  it('upgrades an older record with the IDs it resolves to', () => {
    service.resolve.and.returnValue(
      of({ state: KARNATAKA, city: { id: 13, name: 'Bangalore' }, nearBy: { id: 169642, name: 'Whitefield' } }),
    );
    component.value = { country: 'India', state: 'Karnataka', city: 'Bangalore', area: 'Whitefield', cityId: null, nearById: null };
    component.ngOnChanges({ value: {} as any });
    expect(emitted[0]).toEqual(jasmine.objectContaining({ cityId: 13, nearById: 169642, area: 'Whitefield' }));
    expect(component.boxValue?.nearbyId).toBe(169642);
  });
});
