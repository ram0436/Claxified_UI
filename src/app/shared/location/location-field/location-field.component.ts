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
import { Subscription } from 'rxjs';
import { LocationService } from '../location.service';
import {
  LocationSelection,
  SelectedLocation,
  emptyLocationSelection,
  normalizeLocationId,
  sameLocationSelection,
  selectedLocationFromSelection,
  selectionFromSelectedLocation,
} from '../location.model';

/**
 * Form version of the location autocomplete: one box instead of the
 * State -> City -> Near By selects (and the old pincode lookup).
 *
 * It wraps <app-location-autocomplete> (GET Common/nearby, debounced, stale
 * responses dropped, keyboard support) and speaks the same
 * `LocationSelection` language as <app-location-selector>, so a form can
 * swap one for the other without changing its handler:
 *
 *   <app-location-field [value]="locationSelection"
 *                       (selectionChange)="onLocationSelected($event)">
 *
 * - Picking "Whitefield, Bangalore" emits city, area, cityId and nearById.
 * - Picking "Bangalore" (a whole city) emits city and cityId; area and
 *   nearById are empty.
 * - The nearby API has no state, so the state name is looked up in the
 *   background (LocationService.findStateForCity) and a second emission
 *   adds it. Country is kept, or defaults to the API's default country.
 * - Editing or clearing the text emits an empty selection, so a form never
 *   keeps IDs that differ from what the box shows.
 * - A saved value is shown as-is. Older records with names but no IDs are
 *   displayed unchanged and resolved to IDs in the background when they can
 *   be matched; nothing is cleared just by opening a form.
 */
@Component({
  selector: 'app-location-field',
  templateUrl: './location-field.component.html',
  styleUrls: ['./location-field.component.css'],
})
export class LocationFieldComponent implements OnInit, OnChanges, OnDestroy {
  @Input() value: LocationSelection | null = null;
  @Input() placeholder = 'Search your area or city, e.g. Whitefield';
  @Input() ariaLabel = 'Location';
  /** Shows the resolved state / country under the box. */
  @Input() showRegion = true;
  /** Error styling (the parent owns the message). */
  @Input() invalid = false;

  @Output() selectionChange = new EventEmitter<LocationSelection>();

  /** What the autocomplete shows. */
  boxValue: SelectedLocation | null = null;
  /** The current selection: always what was last emitted or hydrated. */
  current: LocationSelection = emptyLocationSelection();
  resolvingState = false;

  private countryName = '';
  private subs = new Subscription();
  private stateSub?: Subscription;
  private legacySub?: Subscription;

  constructor(
    private locationService: LocationService,
    private cdr: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    this.subs.add(
      this.locationService.getCountry().subscribe((country) => {
        this.countryName = country?.name || '';
      }),
    );
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['value']) {
      const incoming = this.value || emptyLocationSelection();
      if (!sameLocationSelection(incoming, this.current)) this.hydrate(incoming);
    }
  }

  ngOnDestroy(): void {
    this.subs.unsubscribe();
    this.stateSub?.unsubscribe();
    this.legacySub?.unsubscribe();
  }

  /** "Karnataka, India" under the box, once a location is chosen. */
  get regionLabel(): string {
    if (!this.current.city) return '';
    return [this.current.state, this.current.country]
      .map((p) => (p || '').trim())
      .filter(Boolean)
      .join(', ');
  }

  onBoxChange(selected: SelectedLocation | null): void {
    this.legacySub?.unsubscribe();
    const next = selectionFromSelectedLocation(selected, this.current, this.countryName);
    this.boxValue = selected ? { ...selected } : null;
    this.update(next);
    if (next.cityId && !next.state) this.resolveState(next.cityId);
    else this.stopStateLookup();
  }

  // ---------------------------------------------------------------------------

  private hydrate(value: LocationSelection): void {
    this.stopStateLookup();
    this.legacySub?.unsubscribe();
    this.current = {
      country: value.country || '',
      state: value.state || '',
      city: value.city || '',
      area: value.area || '',
      cityId: normalizeLocationId(value.cityId),
      nearById: normalizeLocationId(value.nearById),
    };
    this.boxValue = selectedLocationFromSelection(this.current);

    if (this.current.cityId && !this.current.state) {
      this.resolveState(this.current.cityId);
    } else if (!this.current.cityId && this.current.city && this.current.state) {
      this.resolveLegacy();
    }
  }

  /** Older record (names, no IDs): match the names to IDs, keep names otherwise. */
  private resolveLegacy(): void {
    const saved = { ...this.current };
    this.legacySub = this.locationService
      .resolve(saved)
      .subscribe(({ state, city, nearBy }) => {
        if (!state || !city) return;
        if (!sameLocationSelection(saved, this.current)) return; // user moved on
        const resolved: LocationSelection = {
          ...saved,
          state: state.name,
          city: city.name,
          cityId: Number(city.id),
          area: nearBy ? nearBy.name : saved.area,
          nearById: nearBy ? Number(nearBy.id) : null,
        };
        this.boxValue = selectedLocationFromSelection(resolved);
        if (!sameLocationSelection(resolved, this.current)) this.update(resolved);
        this.cdr.markForCheck();
      });
  }

  private resolveState(cityId: number): void {
    this.stateSub?.unsubscribe();
    this.resolvingState = true;
    this.stateSub = this.locationService.findStateForCity(cityId).subscribe((state) => {
      this.resolvingState = false;
      if (normalizeLocationId(this.current.cityId) !== cityId) return; // stale
      if (state && state.name !== this.current.state) {
        this.update({
          ...this.current,
          state: state.name,
          country: this.current.country || this.countryName,
        });
      }
      this.cdr.markForCheck();
    });
  }

  private stopStateLookup(): void {
    this.stateSub?.unsubscribe();
    this.resolvingState = false;
  }

  private update(next: LocationSelection): void {
    this.current = next;
    this.selectionChange.emit({ ...next });
  }
}
