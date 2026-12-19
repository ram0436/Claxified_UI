import {
  ComponentFixture,
  TestBed,
  discardPeriodicTasks,
  fakeAsync,
  flush,
  tick,
} from '@angular/core/testing';
import { Subject, of, throwError } from 'rxjs';
import { LocationService } from '../location.service';
import {
  LocationSuggestion,
  NearbyLocation,
  SelectedLocation,
} from '../location.model';
import {
  LOCATION_DEBOUNCE_MS,
  LocationAutocompleteComponent,
} from './location-autocomplete.component';

const WHITEFIELD: NearbyLocation = {
  id: 169642,
  name: 'Whitefield',
  cityId: 13,
  cityName: 'Bangalore',
};
const WHITEFIELD_OPTION: LocationSuggestion = {
  kind: 'nearby',
  key: 'nearby:169642',
  cityId: 13,
  cityName: 'Bangalore',
  nearbyId: 169642,
  nearbyName: 'Whitefield',
};
const BANGALORE_CITY_ROW: NearbyLocation = {
  id: 169600,
  name: 'Bangalore',
  cityId: 13,
  cityName: 'Bangalore',
};
const BANGALORE_BAZAAR: NearbyLocation = {
  id: 169601,
  name: 'Bangalore Bazaar',
  cityId: 13,
  cityName: 'Bangalore',
};
const WHITE_GANJ: NearbyLocation = {
  id: 14272,
  name: 'White Ganj',
  cityId: 45,
  cityName: 'Mathura',
};

describe('LocationAutocompleteComponent', () => {
  let fixture: ComponentFixture<LocationAutocompleteComponent>;
  let component: LocationAutocompleteComponent;
  let service: jasmine.SpyObj<LocationService>;
  let input: HTMLInputElement;
  let emitted: (SelectedLocation | null)[];

  function type(text: string): void {
    input.value = text;
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();
  }

  function key(k: string): void {
    input.dispatchEvent(new KeyboardEvent('keydown', { key: k }));
    fixture.detectChanges();
  }

  function optionTexts(): string[] {
    return Array.from(
      fixture.nativeElement.querySelectorAll('.loc-ac-option-text') as NodeListOf<HTMLElement>,
    ).map((el) => el.textContent!.replace(/\s+/g, ' ').trim());
  }

  beforeEach(async () => {
    service = jasmine.createSpyObj<LocationService>('LocationService', [
      'searchNearbyForInput',
      'rememberPreferredCity',
    ]);
    service.searchNearbyForInput.and.returnValue(of([WHITEFIELD]));

    await TestBed.configureTestingModule({
      declarations: [LocationAutocompleteComponent],
      providers: [{ provide: LocationService, useValue: service }],
    }).compileComponents();

    fixture = TestBed.createComponent(LocationAutocompleteComponent);
    component = fixture.componentInstance;
    emitted = [];
    component.locationChange.subscribe((v) => emitted.push(v));
    fixture.detectChanges();
    input = fixture.nativeElement.querySelector('input');
    document.body.appendChild(fixture.nativeElement);
    input.focus();
  });

  afterEach(() => fixture.nativeElement.remove());

  it('shows the "Enter location" placeholder', () => {
    expect(input.placeholder).toBe('Enter location');
    expect(input.getAttribute('role')).toBe('combobox');
  });

  it('does not search for fewer than 2 characters', fakeAsync(() => {
    type('w');
    tick(LOCATION_DEBOUNCE_MS + 50);
    expect(service.searchNearbyForInput).not.toHaveBeenCalled();
    expect(component.open).toBeFalse();
  }));

  it('debounces typing and searches once with the latest text', fakeAsync(() => {
    type('wh');
    tick(100);
    type('whi');
    tick(100);
    type('whit');
    expect(service.searchNearbyForInput).not.toHaveBeenCalled();
    tick(LOCATION_DEBOUNCE_MS);
    expect(service.searchNearbyForInput).toHaveBeenCalledTimes(1);
    expect(service.searchNearbyForInput).toHaveBeenCalledWith('whit', null);
    fixture.detectChanges();
    expect(optionTexts()).toEqual(['Whitefield, Bangalore']);
  }));

  it('passes the page city id when one is set', fakeAsync(() => {
    component.cityId = 13;
    type('wh');
    tick(LOCATION_DEBOUNCE_MS);
    expect(service.searchNearbyForInput).toHaveBeenCalledWith('wh', 13);
  }));

  it('selecting a result fills the input and emits both ids', fakeAsync(() => {
    type('wh');
    tick(LOCATION_DEBOUNCE_MS);
    fixture.detectChanges();
    (fixture.nativeElement.querySelector('.loc-ac-option') as HTMLElement).click();
    fixture.detectChanges();

    expect(input.value).toBe('Whitefield, Bangalore');
    expect(emitted).toEqual([
      {
        kind: 'nearby',
        cityId: 13,
        nearbyId: 169642,
        cityName: 'Bangalore',
        nearbyName: 'Whitefield',
        displayName: 'Whitefield, Bangalore',
      },
    ]);
    expect(component.open).toBeFalse();
    expect(service.rememberPreferredCity).toHaveBeenCalledWith(13);
    flush();
  }));

  it('editing the text after selecting clears the ids', fakeAsync(() => {
    type('wh');
    tick(LOCATION_DEBOUNCE_MS);
    fixture.detectChanges();
    key('ArrowDown');
    key('Enter');
    expect(emitted.length).toBe(1);

    type('Whitefield, Bangalor');
    expect(emitted[1]).toBeNull();
    expect(component.hasUnselectedText).toBeTrue();
    tick(LOCATION_DEBOUNCE_MS);
    discardPeriodicTasks();
  }));

  it('ignores stale responses that arrive after newer text', fakeAsync(() => {
    const first = new Subject<NearbyLocation[]>();
    const second = new Subject<NearbyLocation[]>();
    service.searchNearbyForInput.and.returnValues(first, second);

    type('wh');
    tick(LOCATION_DEBOUNCE_MS); // request 1 in flight
    type('white g');
    tick(LOCATION_DEBOUNCE_MS); // request 2 replaces request 1

    second.next([WHITE_GANJ]);
    first.next([WHITEFIELD]); // late answer for "wh"
    fixture.detectChanges();

    expect(first.observed).toBeFalse(); // cancelled by switchMap
    expect(optionTexts()).toEqual(['White Ganj, Mathura']);
  }));

  it('shows loading, then the empty state', fakeAsync(() => {
    const pending = new Subject<NearbyLocation[]>();
    service.searchNearbyForInput.and.returnValue(pending);
    type('zzz');
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Searching locations');

    tick(LOCATION_DEBOUNCE_MS);
    pending.next([]);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('No matching locations');
    discardPeriodicTasks();
  }));

  it('shows an error state with a retry', fakeAsync(() => {
    service.searchNearbyForInput.and.returnValue(throwError(() => new Error('500')));
    type('wh');
    tick(LOCATION_DEBOUNCE_MS);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain("Couldn't load locations");

    service.searchNearbyForInput.and.returnValue(of([WHITEFIELD]));
    (fixture.nativeElement.querySelector('.loc-ac-retry') as HTMLElement).click();
    fixture.detectChanges();
    expect(optionTexts()).toEqual(['Whitefield, Bangalore']);
  }));

  it('Escape closes the dropdown; Enter without a highlight asks to search', fakeAsync(() => {
    service.searchNearbyForInput.and.returnValue(of([WHITEFIELD, WHITE_GANJ]));
    const enter = jasmine.createSpy('enter');
    component.enterPressed.subscribe(enter);
    type('wh');
    tick(LOCATION_DEBOUNCE_MS);
    fixture.detectChanges();
    expect(component.open).toBeTrue();

    key('Escape');
    expect(component.open).toBeFalse();

    key('Enter');
    expect(enter).toHaveBeenCalled();
    expect(emitted.length).toBe(0); // free text never becomes a location
  }));

  it('re-selecting the same location does not emit again', fakeAsync(() => {
    type('wh');
    tick(LOCATION_DEBOUNCE_MS);
    fixture.detectChanges();
    key('ArrowDown');
    key('Enter');
    component.select(WHITEFIELD_OPTION);
    expect(emitted.length).toBe(1);
    flush();
  }));

  it('the clear button empties the box and emits null', fakeAsync(() => {
    const cleared = jasmine.createSpy('cleared');
    component.cleared.subscribe(cleared);
    component.select(WHITEFIELD_OPTION);
    fixture.detectChanges();
    (fixture.nativeElement.querySelector('.loc-ac-clear') as HTMLElement).click();
    fixture.detectChanges();
    expect(input.value).toBe('');
    expect(emitted).toEqual([jasmine.any(Object), null]);
    expect(cleared).toHaveBeenCalled();
    flush();
  }));

  it('closes on a click outside', fakeAsync(() => {
    type('wh');
    tick(LOCATION_DEBOUNCE_MS);
    fixture.detectChanges();
    expect(component.open).toBeTrue();
    document.body.dispatchEvent(new Event('pointerdown', { bubbles: true }));
    expect(component.open).toBeFalse();
  }));

  it('a value set by the parent shows its label; null clears it', () => {
    const value: SelectedLocation = {
      kind: 'nearby',
      cityId: 13,
      nearbyId: 169642,
      cityName: 'Bangalore',
      nearbyName: 'Whitefield',
      displayName: 'Whitefield, Bangalore',
    };
    component.value = value;
    component.ngOnChanges({
      value: { currentValue: value, previousValue: null, firstChange: false, isFirstChange: () => false },
    });
    fixture.detectChanges();
    expect(input.value).toBe('Whitefield, Bangalore');

    component.value = null;
    component.ngOnChanges({
      value: { currentValue: null, previousValue: value, firstChange: false, isFirstChange: () => false },
    });
    fixture.detectChanges();
    expect(input.value).toBe('');
  });
  it('shows the whole city as "Bangalore", not "Bangalore, Bangalore"', fakeAsync(() => {
    service.searchNearbyForInput.and.returnValue(
      of([BANGALORE_CITY_ROW, BANGALORE_BAZAAR]),
    );
    type('bangalore');
    tick(LOCATION_DEBOUNCE_MS);
    fixture.detectChanges();
    expect(optionTexts()).toEqual(['Bangalore', 'Bangalore Bazaar, Bangalore']);
    expect(fixture.nativeElement.textContent).not.toContain('Bangalore, Bangalore');
  }));

  it('selecting the city emits cityId only', fakeAsync(() => {
    service.searchNearbyForInput.and.returnValue(
      of([BANGALORE_CITY_ROW, BANGALORE_BAZAAR]),
    );
    type('bangalore');
    tick(LOCATION_DEBOUNCE_MS);
    fixture.detectChanges();
    (fixture.nativeElement.querySelector('.loc-ac-option') as HTMLElement).click();
    fixture.detectChanges();

    expect(input.value).toBe('Bangalore');
    expect(emitted).toEqual([
      {
        kind: 'city',
        cityId: 13,
        nearbyId: null,
        cityName: 'Bangalore',
        nearbyName: '',
        displayName: 'Bangalore',
      },
    ]);
    flush();
  }));

  it('switching from an area to the city drops the nearby id', fakeAsync(() => {
    component.select(WHITEFIELD_OPTION);
    expect(emitted[0]?.nearbyId).toBe(169642);

    service.searchNearbyForInput.and.returnValue(of([BANGALORE_CITY_ROW]));
    type('bangalore'); // editing clears the area selection first
    expect(emitted[1]).toBeNull();
    tick(LOCATION_DEBOUNCE_MS);
    fixture.detectChanges();
    (fixture.nativeElement.querySelector('.loc-ac-option') as HTMLElement).click();

    expect(emitted[2]).toEqual(
      jasmine.objectContaining({ kind: 'city', cityId: 13, nearbyId: null }),
    );
    flush();
  }));
});
