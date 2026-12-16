import {
  ChangeDetectorRef,
  Component,
  EventEmitter,
  Input,
  OnChanges,
  OnDestroy,
  OnInit,
  Output,
  SimpleChanges,
} from '@angular/core';
import { FormControl } from '@angular/forms';
import { MatAutocompleteSelectedEvent } from '@angular/material/autocomplete';
import { Subscription } from 'rxjs';
import {
  LocationOption,
  LocationSelection,
  emptyLocationSelection,
  normalizeLocationId,
  sameLocationSelection,
} from '../location.model';
import { LocationService } from '../location.service';

type Level = 'state' | 'city' | 'nearBy';

/**
 * Cascading State -> City -> Near By selector backed by the existing
 * Common/GetAllState, GetAllCity and GetAllNearBy endpoints.
 *
 * - `value` initialises the selector (new form, saved record, older record
 *   without IDs). Saved strings are shown as-is and resolved to IDs in the
 *   background; a value that cannot be resolved is kept, never cleared.
 * - `selectionChange` emits the full `LocationSelection` after every change.
 * - Changing the state clears city and near by; changing the city clears
 *   near by. IDs from a previous state/city are never kept.
 * - Near by is optional: a city alone is a complete selection.
 */
@Component({
  selector: 'app-location-selector',
  templateUrl: './location-selector.component.html',
  styleUrls: ['./location-selector.component.css'],
})
export class LocationSelectorComponent implements OnInit, OnChanges, OnDestroy {
  @Input() value: LocationSelection | null = null;
  @Input() appearance: 'fill' | 'outline' = 'fill';
  /** 'stack' puts one field per row, 'row' lays the fields side by side. */
  @Input() layout: 'stack' | 'row' = 'stack';
  @Input() stateLabel = 'State';
  @Input() cityLabel = 'City';
  @Input() nearByLabel = 'Near By';
  /** Show the City/Near By fields before their parent is chosen (disabled). */
  @Input() showAllFields = false;

  @Output() selectionChange = new EventEmitter<LocationSelection>();

  stateCtrl = new FormControl<LocationOption | string>('', { nonNullable: true });
  cityCtrl = new FormControl<LocationOption | string>('', { nonNullable: true });
  nearByCtrl = new FormControl<LocationOption | string>('', { nonNullable: true });

  states: LocationOption[] = [];
  cities: LocationOption[] = [];
  nearByPlaces: LocationOption[] = [];

  loadingStates = false;
  loadingCities = false;
  loadingNearBy = false;

  /** The current selection, always what was last emitted or hydrated. */
  current: LocationSelection = emptyLocationSelection();

  private stateOption?: LocationOption;
  private cityOption?: LocationOption;
  private countryName = '';

  private subs = new Subscription();
  private citiesSub?: Subscription;
  private nearBySub?: Subscription;
  private resolveSub?: Subscription;

  constructor(
    private locationService: LocationService,
    private cdr: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    this.loadingStates = true;
    this.subs.add(
      this.locationService.getCountry().subscribe((country) => {
        this.countryName = country?.name || '';
      }),
    );
    this.subs.add(
      this.locationService.getStates().subscribe((states) => {
        this.states = states;
        this.loadingStates = false;
        this.cdr.markForCheck();
      }),
    );
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['value']) {
      const incoming = this.value || emptyLocationSelection();
      if (!sameLocationSelection(incoming, this.current)) {
        this.hydrate(incoming);
      }
    }
  }

  ngOnDestroy(): void {
    this.subs.unsubscribe();
    this.citiesSub?.unsubscribe();
    this.nearBySub?.unsubscribe();
    this.resolveSub?.unsubscribe();
  }

  // ---------------------------------------------------------------------------
  // Template helpers
  // ---------------------------------------------------------------------------

  displayOption = (value: LocationOption | string | null): string =>
    typeof value === 'string' ? value : value?.name || '';

  get showCity(): boolean {
    return this.showAllFields || !!this.current.state;
  }

  get showNearBy(): boolean {
    return this.showAllFields || !!this.current.city;
  }

  get noNearByOptions(): boolean {
    return (
      !!this.cityOption && !this.loadingNearBy && this.nearByPlaces.length === 0
    );
  }

  // ---------------------------------------------------------------------------
  // Selection
  // ---------------------------------------------------------------------------

  onStateSelected(event: MatAutocompleteSelectedEvent): void {
    this.selectState(event.option.value as LocationOption);
  }

  onCitySelected(event: MatAutocompleteSelectedEvent): void {
    this.selectCity(event.option.value as LocationOption);
  }

  onNearBySelected(event: MatAutocompleteSelectedEvent): void {
    this.selectNearBy(event.option.value as LocationOption);
  }

  clear(level: Level): void {
    if (level === 'state') {
      this.stateOption = undefined;
      this.resetBelow('state');
      this.stateCtrl.setValue('');
      this.update({ ...emptyLocationSelection() });
    } else if (level === 'city') {
      this.resetBelow('city');
      this.cityCtrl.setValue('');
      this.update({
        ...this.current,
        city: '',
        cityId: null,
        area: '',
        nearById: null,
      });
      this.ensureCitiesLoaded();
    } else {
      this.nearByCtrl.setValue('');
      this.update({ ...this.current, area: '', nearById: null });
      this.ensureNearByLoaded();
    }
  }

  /**
   * Called when an input loses focus or its panel closes: typed text that
   * exactly matches an option selects it, anything else is discarded so the
   * form never holds a name without its ID.
   */
  commitTyped(level: Level): void {
    const ctrl = this.control(level);
    const typed = ctrl.value;
    if (typeof typed !== 'string' || this.isSet(level)) return;
    const match = LocationService.findByName(this.options(level), typed);
    if (match) {
      if (level === 'state') this.selectState(match);
      else if (level === 'city') this.selectCity(match);
      else this.selectNearBy(match);
    } else if (typed) {
      ctrl.setValue('');
    }
  }

  onBlur(level: Level): void {
    // Give a click on an option time to register before committing.
    setTimeout(() => this.commitTyped(level), 200);
  }

  isSet(level: Level): boolean {
    if (level === 'state') return !!this.current.state;
    if (level === 'city') return !!this.current.city;
    return !!this.current.area;
  }

  private selectState(option: LocationOption): void {
    if (this.stateOption && this.stateOption.id === option.id && this.current.state) {
      return;
    }
    this.stateOption = option;
    this.stateCtrl.setValue(option);
    this.resetBelow('state');
    this.update({
      country: this.countryName || this.current.country,
      state: option.name,
      city: '',
      area: '',
      cityId: null,
      nearById: null,
    });
    this.loadCities(option.id);
  }

  private selectCity(option: LocationOption): void {
    if (this.cityOption && this.cityOption.id === option.id && this.current.city) {
      return;
    }
    this.cityOption = option;
    this.cityCtrl.setValue(option);
    this.resetBelow('city');
    this.update({
      ...this.current,
      city: option.name,
      cityId: Number(option.id),
      area: '',
      nearById: null,
    });
    this.loadNearBy(option.id);
  }

  private selectNearBy(option: LocationOption): void {
    this.nearByCtrl.setValue(option);
    this.update({
      ...this.current,
      area: option.name,
      nearById: Number(option.id),
    });
  }

  /** Clears everything that depends on `level`. */
  private resetBelow(level: 'state' | 'city'): void {
    if (level === 'state') {
      this.citiesSub?.unsubscribe();
      this.cityOption = undefined;
      this.cities = [];
      this.cityCtrl.setValue('');
      this.loadingCities = false;
    }
    this.nearBySub?.unsubscribe();
    this.nearByPlaces = [];
    this.nearByCtrl.setValue('');
    this.loadingNearBy = false;
  }

  private update(next: LocationSelection): void {
    this.current = next;
    this.selectionChange.emit({ ...next });
  }

  // ---------------------------------------------------------------------------
  // Loading
  // ---------------------------------------------------------------------------

  private loadCities(stateId: number): void {
    this.citiesSub?.unsubscribe();
    this.loadingCities = true;
    this.citiesSub = this.locationService
      .getCitiesByState(stateId)
      .subscribe((cities) => {
        this.cities = cities;
        this.loadingCities = false;
        this.cdr.markForCheck();
      });
  }

  private loadNearBy(cityId: number): void {
    this.nearBySub?.unsubscribe();
    this.loadingNearBy = true;
    this.nearBySub = this.locationService
      .getNearByByCity(cityId)
      .subscribe((places) => {
        this.nearByPlaces = places;
        this.loadingNearBy = false;
        this.cdr.markForCheck();
      });
  }

  /** After clearing the city of a record whose state was never resolved. */
  private ensureCitiesLoaded(): void {
    if (this.stateOption) {
      if (!this.cities.length) this.loadCities(this.stateOption.id);
      return;
    }
    const state = LocationService.findByName(this.states, this.current.state);
    if (state) {
      this.stateOption = state;
      this.loadCities(state.id);
    }
  }

  private ensureNearByLoaded(): void {
    if (this.cityOption) {
      if (!this.nearByPlaces.length) this.loadNearBy(this.cityOption.id);
    }
  }

  /**
   * Shows a saved value and resolves it to options/IDs in the background.
   * Strings are kept even when they cannot be matched (older records), so an
   * existing address is never wiped just by opening a form.
   */
  private hydrate(value: LocationSelection): void {
    this.resolveSub?.unsubscribe();
    this.citiesSub?.unsubscribe();
    this.nearBySub?.unsubscribe();
    this.stateOption = undefined;
    this.cityOption = undefined;
    this.cities = [];
    this.nearByPlaces = [];

    this.current = {
      country: value.country || '',
      state: value.state || '',
      city: value.city || '',
      area: value.area || '',
      cityId: normalizeLocationId(value.cityId),
      nearById: normalizeLocationId(value.nearById),
    };
    this.stateCtrl.setValue(this.current.state);
    this.cityCtrl.setValue(this.current.city);
    this.nearByCtrl.setValue(this.current.area);

    if (!this.current.state) return;

    this.resolveSub = this.locationService
      .resolve(this.current)
      .subscribe(({ state, city, nearBy }) => {
        if (!state) return;
        this.stateOption = state;
        this.stateCtrl.setValue(state);
        this.loadCities(state.id);

        const resolved: LocationSelection = { ...this.current };
        resolved.state = state.name;

        if (city) {
          this.cityOption = city;
          this.cityCtrl.setValue(city);
          this.loadNearBy(city.id);
          resolved.city = city.name;
          resolved.cityId = Number(city.id);
          if (nearBy) {
            this.nearByCtrl.setValue(nearBy);
            resolved.area = nearBy.name;
            resolved.nearById = Number(nearBy.id);
          }
        }

        if (!sameLocationSelection(resolved, this.current)) {
          this.update(resolved);
        }
        this.cdr.markForCheck();
      });
  }

  private control(level: Level): FormControl<LocationOption | string> {
    if (level === 'state') return this.stateCtrl;
    if (level === 'city') return this.cityCtrl;
    return this.nearByCtrl;
  }

  private options(level: Level): LocationOption[] {
    if (level === 'state') return this.states;
    if (level === 'city') return this.cities;
    return this.nearByPlaces;
  }
}
