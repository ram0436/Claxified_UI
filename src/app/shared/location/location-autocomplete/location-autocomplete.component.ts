import {
  ChangeDetectorRef,
  Component,
  ElementRef,
  EventEmitter,
  HostListener,
  Input,
  OnChanges,
  OnDestroy,
  OnInit,
  Output,
  SimpleChanges,
  ViewChild,
} from '@angular/core';
import { Observable, of, Subject, Subscription } from 'rxjs';
import {
  catchError,
  debounceTime,
  map,
  startWith,
  switchMap,
} from 'rxjs/operators';
import { LocationService } from '../location.service';
import {
  LocationSuggestion,
  SelectedLocation,
  buildLocationSuggestions,
  normalizeLocationId,
  sameSelectedLocation,
  selectedLocationFromSuggestion,
  suggestionLabel,
} from '../location.model';

/** Fewest characters that trigger a nearby search. */
export const LOCATION_MIN_CHARS = 2;
/** Wait after the last keystroke before searching. */
export const LOCATION_DEBOUNCE_MS = 300;

type SearchState = 'idle' | 'loading' | 'results' | 'empty' | 'error';

interface SearchOutcome {
  term: string;
  state: SearchState;
  results: LocationSuggestion[];
}

let nextId = 0;

/**
 * Justdial-style location box: type 2+ characters, pick a whole city
 * ("Bangalore") or an area ("Whitefield, Bangalore") from an API-driven
 * dropdown (GET Common/nearby). A city selection carries only `cityId`
 * (`nearbyId` null); an area selection carries both.
 *
 * `locationChange` emits the picked location (with cityId / nearbyId), and
 * `null` as soon as the text no longer matches it, so a parent never holds
 * IDs that differ from what the input shows. Free text never produces IDs.
 */
@Component({
  selector: 'app-location-autocomplete',
  templateUrl: './location-autocomplete.component.html',
  styleUrls: ['./location-autocomplete.component.css'],
})
export class LocationAutocompleteComponent
  implements OnInit, OnChanges, OnDestroy
{
  /** The selected location; set to null from the parent to clear the box. */
  @Input() value: SelectedLocation | null = null;
  /**
   * Restricts the search to one city when the page already has one. Left
   * empty, the API searches every city (cityId is optional in its contract).
   */
  @Input() cityId: number | null = null;
  @Input() placeholder = 'Enter location';
  @Input() ariaLabel = 'Location';

  /** The new selection, or null once it is cleared or the text is edited. */
  @Output() locationChange = new EventEmitter<SelectedLocation | null>();
  /** The clear (x) button was used. Emitted after `locationChange(null)`. */
  @Output() cleared = new EventEmitter<void>();
  /** Enter pressed with no option highlighted (e.g. to run the search). */
  @Output() enterPressed = new EventEmitter<void>();

  @ViewChild('input', { static: true }) inputRef!: ElementRef<HTMLInputElement>;

  readonly listboxId = `loc-ac-list-${++nextId}`;
  readonly minChars = LOCATION_MIN_CHARS;

  text = '';
  results: LocationSuggestion[] = [];
  state: SearchState = 'idle';
  open = false;
  activeIndex = -1;

  private selected: SelectedLocation | null = null;
  private terms$ = new Subject<string>();
  private retry$ = new Subject<void>();
  private sub?: Subscription;
  /** Text the dropdown currently shows results for. */
  private shownTerm = '';

  constructor(
    private locationService: LocationService,
    private host: ElementRef<HTMLElement>,
    private cdr: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    this.sub = this.terms$
      .pipe(
        map((t) => t.trim()),
        debounceTime(LOCATION_DEBOUNCE_MS),
        // Repeated terms are answered from LocationService's cache.
        // switchMap unsubscribes the previous request, which cancels it, so
        // an older response can never replace newer results.
        switchMap((term) => this.search(term)),
      )
      .subscribe((outcome) => this.applyOutcome(outcome));

    this.retry$
      .pipe(switchMap(() => this.search(this.text.trim())))
      .subscribe((outcome) => this.applyOutcome(outcome));
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['value'] && !sameSelectedLocation(this.value, this.selected)) {
      this.selected = this.value ? { ...this.value } : null;
      this.text = this.selected?.displayName || '';
      this.resetResults();
    } else if (changes['value'] && this.value && !this.text) {
      this.text = this.value.displayName;
    }
    if (changes['cityId'] && !changes['cityId'].firstChange) {
      // A different city makes the shown results wrong: search again.
      this.resetResults();
      if (!this.selected) this.terms$.next(this.text);
    }
  }

  ngOnDestroy(): void {
    this.sub?.unsubscribe();
    this.retry$.complete();
    this.terms$.complete();
  }

  // ---------- Template handlers ----------

  onInput(event: Event): void {
    this.text = (event.target as HTMLInputElement).value;
    this.activeIndex = -1;

    // Editing the text invalidates the selection and its IDs.
    if (this.selected && this.text.trim() !== this.selected.displayName) {
      this.selected = null;
      this.locationChange.emit(null);
    }

    const term = this.text.trim();
    if (term.length < LOCATION_MIN_CHARS) {
      this.resetResults();
      this.terms$.next(term); // drops any pending search
      return;
    }
    this.open = true;
    if (term === this.shownTerm && this.state !== 'error') return; // e.g. a trailing space
    // Show the spinner right away; the old rows stay until new ones arrive,
    // so the list does not jump.
    this.state = 'loading';
    this.terms$.next(term);
  }

  onFocus(): void {
    if (this.selected) {
      // Ready to type over the picked location.
      setTimeout(() => this.inputRef.nativeElement.select());
      return;
    }
    // Re-open the last results for unselected text the user comes back to.
    if (this.text.trim().length >= LOCATION_MIN_CHARS && this.state !== 'idle') {
      this.open = true;
    }
  }

  /** Text is typed but no location from the list was picked for it. */
  get hasUnselectedText(): boolean {
    return !this.selected && !!this.text.trim();
  }

  onKeydown(event: KeyboardEvent): void {
    const count = this.results.length;
    switch (event.key) {
      case 'ArrowDown':
        if (!count) return;
        event.preventDefault();
        this.open = true;
        this.activeIndex = (this.activeIndex + 1) % count;
        this.scrollActiveIntoView();
        break;
      case 'ArrowUp':
        if (!count) return;
        event.preventDefault();
        this.open = true;
        this.activeIndex = this.activeIndex <= 0 ? count - 1 : this.activeIndex - 1;
        this.scrollActiveIntoView();
        break;
      case 'Enter':
        if (this.open && this.activeIndex >= 0 && this.results[this.activeIndex]) {
          event.preventDefault();
          this.select(this.results[this.activeIndex]);
        } else if (this.open && this.state === 'results' && count === 1) {
          // A single match: Enter picks it, like most autocompletes.
          event.preventDefault();
          this.select(this.results[0]);
        } else {
          this.close();
          this.enterPressed.emit();
        }
        break;
      case 'Escape':
        if (this.open) {
          event.preventDefault();
          event.stopPropagation();
          this.close();
        }
        break;
      case 'Tab':
        this.close();
        break;
    }
  }

  /** Keeps focus in the input while an option is clicked. */
  onOptionMousedown(event: MouseEvent): void {
    event.preventDefault();
  }

  select(option: LocationSuggestion): void {
    const next = selectedLocationFromSuggestion(option);
    this.text = next.displayName;
    this.close();
    this.resetResults();
    if (sameSelectedLocation(next, this.selected)) return; // already picked
    this.selected = next;
    this.locationService.rememberPreferredCity(next.cityId);
    this.locationChange.emit({ ...next });
  }

  clear(): void {
    const had = !!this.selected;
    this.text = '';
    this.selected = null;
    this.resetResults();
    if (had) this.locationChange.emit(null);
    this.cleared.emit();
    this.inputRef.nativeElement.focus();
  }

  retry(): void {
    this.state = 'loading';
    this.retry$.next();
  }

  label(option: LocationSuggestion): string {
    return suggestionLabel(option);
  }

  /** Screen-reader label: says when an option covers a whole city. */
  ariaOptionLabel(option: LocationSuggestion): string {
    return option.kind === 'city'
      ? `${suggestionLabel(option)}, all areas`
      : suggestionLabel(option);
  }

  optionId(index: number): string {
    return `${this.listboxId}-opt-${index}`;
  }

  trackByKey(_: number, option: LocationSuggestion): string {
    return option.key;
  }

  get activeDescendant(): string | null {
    return this.open && this.activeIndex >= 0 ? this.optionId(this.activeIndex) : null;
  }

  /** Screen-reader announcement for the dropdown state. */
  get statusMessage(): string {
    if (!this.open) return '';
    switch (this.state) {
      case 'loading':
        return 'Searching locations';
      case 'empty':
        return 'No matching locations';
      case 'error':
        return 'Could not load locations';
      case 'results':
        return `${this.results.length} location${this.results.length === 1 ? '' : 's'} found`;
      default:
        return '';
    }
  }

  @HostListener('document:pointerdown', ['$event'])
  onDocumentPointerDown(event: Event): void {
    if (!this.open) return;
    if (!this.host.nativeElement.contains(event.target as Node)) this.close();
  }

  // ---------- Internals ----------

  private search(term: string): Observable<SearchOutcome> {
    if (this.selected || term.length < LOCATION_MIN_CHARS) {
      return of({ term, state: 'idle' as SearchState, results: [] });
    }
    return this.locationService
      .searchNearbyForInput(term, normalizeLocationId(this.cityId))
      .pipe(
        map((rows) => buildLocationSuggestions(rows, term)),
        map((results) => ({
          term,
          state: (results.length ? 'results' : 'empty') as SearchState,
          results,
        })),
        catchError(() => of({ term, state: 'error' as SearchState, results: [] })),
        startWith({ term, state: 'loading' as SearchState, results: this.results }),
      );
  }

  private applyOutcome(outcome: SearchOutcome): void {
    // Only results for the text currently in the box are shown.
    if (this.selected || outcome.term !== this.text.trim()) return;
    if (outcome.state === 'idle') {
      this.resetResults();
      return;
    }
    this.state = outcome.state;
    if (outcome.state !== 'loading') {
      this.results = outcome.results;
      this.shownTerm = outcome.term;
      this.activeIndex = -1;
    }
    this.open = this.isFocused();
    this.cdr.markForCheck();
  }

  private resetResults(): void {
    this.results = [];
    this.state = 'idle';
    this.shownTerm = '';
    this.activeIndex = -1;
    this.open = false;
  }

  private close(): void {
    this.open = false;
    this.activeIndex = -1;
  }

  private isFocused(): boolean {
    return document.activeElement === this.inputRef.nativeElement;
  }

  private scrollActiveIntoView(): void {
    setTimeout(() => {
      document
        .getElementById(this.optionId(this.activeIndex))
        ?.scrollIntoView({ block: 'nearest' });
    });
  }
}
