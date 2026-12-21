import {
  ChangeDetectorRef,
  Component,
  ElementRef,
  EventEmitter,
  Input,
  OnChanges,
  Output,
  SimpleChanges,
  ViewChild,
  forwardRef,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import {
  ConnectedPosition,
  Overlay,
  OverlayModule,
  ScrollStrategy,
} from '@angular/cdk/overlay';

let nextId = 0;

/** Lower-case, accents removed, single spaces: for matching typed text. */
export function normalizeSearchText(value: unknown): string {
  return String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Options whose label contains every typed word (in any order), keeping the
 * API's order. An empty query returns all options.
 */
export function filterOptionsByLabel<T>(
  options: T[],
  query: string,
  labelOf: (option: T) => string,
): T[] {
  const words = normalizeSearchText(query).split(' ').filter(Boolean);
  if (!words.length) return options;
  return options.filter((o) => {
    const label = normalizeSearchText(labelOf(o));
    return words.every((w) => label.includes(w));
  });
}

/**
 * A dropdown with a search box, for long API-driven lists (Business
 * Registration category / sub category). Works with [(ngModel)] and emits
 * (selectionChange) only when the user changes the selection.
 *
 * Opening and closing:
 * - Clicking the field toggles the panel.
 * - Clicking anywhere outside the field and the panel closes it, without
 *   selecting or clearing anything.
 * - Escape closes it (and does not close a surrounding dialog).
 * - Clicks and typing inside the panel (search box, list) keep it open.
 * - Single mode: picking an option selects it and closes the panel.
 *   Multiple mode: options toggle and the panel stays open until "Done",
 *   Escape or an outside click.
 *
 * Keyboard: ArrowDown / ArrowUp / Home / End move through the matches,
 * Enter picks, Tab or Escape closes. Closing never validates: the form
 * checks a required value when it is submitted.
 *
 * The panel is a CDK overlay, so it is not clipped by a scrolling dialog
 * and repositions on scroll.
 */
@Component({
  selector: 'app-searchable-select',
  standalone: true,
  imports: [CommonModule, OverlayModule],
  templateUrl: './searchable-select.component.html',
  styleUrls: ['./searchable-select.component.css'],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => SearchableSelectComponent),
      multi: true,
    },
  ],
})
export class SearchableSelectComponent implements ControlValueAccessor, OnChanges {
  @Input() options: any[] | null = [];
  @Input() valueKey = 'id';
  @Input() labelKey = 'name';
  @Input() multiple = false;
  @Input() placeholder = 'Select';
  @Input() searchPlaceholder = 'Search';
  /** Shown when the search matches nothing; "{query}" is replaced. */
  @Input() noResultsText = 'No matches for "{query}"';
  /** Shown when there are no options at all. */
  @Input() emptyText = 'No options available';
  @Input() loading = false;
  @Input() loadingText = 'Loading…';
  /** An error loading the options; a Retry button emits (retry). */
  @Input() error = '';
  /** Material icon shown at the start of the field. */
  @Input() icon = '';
  /** Error styling (the parent owns the message). */
  @Input() invalid = false;
  @Input() disabled = false;
  @Input() ariaLabel = '';
  /** id of a visible label element. */
  @Input() ariaLabelledby = '';

  /** The new value (an id, or an array of ids in multiple mode). */
  @Output() selectionChange = new EventEmitter<any>();
  @Output() retry = new EventEmitter<void>();

  @ViewChild('trigger', { static: true }) trigger!: ElementRef<HTMLButtonElement>;
  @ViewChild('searchInput') searchInput?: ElementRef<HTMLInputElement>;

  readonly uid = `ss-${++nextId}`;
  readonly scrollStrategy: ScrollStrategy;
  readonly positions: ConnectedPosition[] = [
    { originX: 'start', originY: 'bottom', overlayX: 'start', overlayY: 'top', offsetY: 6 },
    { originX: 'start', originY: 'top', overlayX: 'start', overlayY: 'bottom', offsetY: -6 },
  ];

  isOpen = false;
  query = '';
  activeIndex = -1;
  panelWidth = 0;
  value: any = null;

  private formDisabled = false;
  private onChange: (value: any) => void = () => {};
  private onTouched: () => void = () => {};

  constructor(
    overlay: Overlay,
    private host: ElementRef<HTMLElement>,
    private cdr: ChangeDetectorRef,
  ) {
    this.scrollStrategy = overlay.scrollStrategies.reposition();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['options'] && this.isOpen) {
      this.activeIndex = Math.min(this.activeIndex, this.filtered.length - 1);
    }
    if (changes['disabled'] && this.isDisabled && this.isOpen) {
      this.close(false);
    }
  }

  // ------------------------------------------------------------------
  // ControlValueAccessor
  // ------------------------------------------------------------------

  writeValue(value: any): void {
    this.value = this.multiple
      ? Array.isArray(value)
        ? [...value]
        : []
      : value ?? null;
    this.cdr.markForCheck();
  }

  registerOnChange(fn: (value: any) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.formDisabled = isDisabled;
    if (isDisabled && this.isOpen) this.close(false);
    this.cdr.markForCheck();
  }

  // ------------------------------------------------------------------
  // View helpers
  // ------------------------------------------------------------------

  get isDisabled(): boolean {
    return this.disabled || this.formDisabled;
  }

  get allOptions(): any[] {
    return this.options || [];
  }

  get filtered(): any[] {
    return filterOptionsByLabel(this.allOptions, this.query, (o) => this.labelOf(o));
  }

  labelOf(option: any): string {
    return String(option?.[this.labelKey] ?? '');
  }

  valueOf(option: any): any {
    return option?.[this.valueKey];
  }

  isSelected(option: any): boolean {
    const v = this.valueOf(option);
    return this.multiple
      ? Array.isArray(this.value) && this.value.includes(v)
      : this.value !== null && this.value !== undefined && this.value === v;
  }

  /** Labels of the selected options that exist in the list. */
  get selectedLabels(): string[] {
    return this.allOptions.filter((o) => this.isSelected(o)).map((o) => this.labelOf(o));
  }

  get displayText(): string {
    const labels = this.selectedLabels;
    if (!labels.length) return '';
    if (!this.multiple || labels.length <= 2) return labels.join(', ');
    return `${labels.slice(0, 2).join(', ')} +${labels.length - 2} more`;
  }

  get noResultsMessage(): string {
    return this.noResultsText.replace('{query}', this.query.trim());
  }

  optionId(index: number): string {
    return `${this.uid}-opt-${index}`;
  }

  get activeOptionId(): string | null {
    return this.activeIndex >= 0 && this.activeIndex < this.filtered.length
      ? this.optionId(this.activeIndex)
      : null;
  }

  trackByValue = (_: number, option: any) => this.valueOf(option);

  // ------------------------------------------------------------------
  // Open / close
  // ------------------------------------------------------------------

  toggle(): void {
    if (this.isOpen) this.close(true);
    else this.open();
  }

  open(): void {
    if (this.isDisabled || this.isOpen) return;
    this.panelWidth = this.trigger.nativeElement.getBoundingClientRect().width;
    this.query = '';
    const list = this.filtered;
    const selected = list.findIndex((o) => this.isSelected(o));
    this.activeIndex = selected >= 0 ? selected : list.length ? 0 : -1;
    this.isOpen = true;
  }

  /** Closes the panel. Never changes or validates the selection. */
  close(restoreFocus: boolean): void {
    if (!this.isOpen) return;
    this.isOpen = false;
    this.query = '';
    this.activeIndex = -1;
    this.onTouched();
    if (restoreFocus) {
      setTimeout(() => this.trigger.nativeElement.focus());
    }
  }

  /** The overlay is attached: focus its search box and show the active option. */
  onAttached(): void {
    setTimeout(() => {
      this.searchInput?.nativeElement.focus();
      this.scrollActiveIntoView();
    });
  }

  /** The overlay went away by itself (e.g. scrolled out): keep state in sync. */
  onDetached(): void {
    if (this.isOpen) this.close(false);
  }

  /**
   * A click outside the panel. Clicks on this field's own trigger are left
   * to toggle(), so clicking the field closes the panel instead of closing
   * and re-opening it.
   */
  onOutsideClick(event: MouseEvent): void {
    const target = event.target as Node | null;
    if (target && this.host.nativeElement.contains(target)) return;
    this.close(false);
  }

  /**
   * Keys while the panel is open. Escape is handled here (the overlay is on
   * top), so a surrounding dialog does not close as well.
   */
  onOverlayKeydown(event: KeyboardEvent): void {
    if (event.key === 'Escape' || event.key === 'Esc') {
      event.preventDefault();
      event.stopPropagation();
      this.close(true);
    }
  }

  onTriggerKeydown(event: KeyboardEvent): void {
    if (this.isOpen) return;
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      this.open();
    }
  }

  // ------------------------------------------------------------------
  // Search and keyboard navigation
  // ------------------------------------------------------------------

  onQueryInput(value: string): void {
    this.query = value;
    this.activeIndex = this.filtered.length ? 0 : -1;
    this.scrollActiveIntoView();
  }

  clearQuery(): void {
    this.onQueryInput('');
    this.searchInput?.nativeElement.focus();
  }

  onSearchKeydown(event: KeyboardEvent): void {
    const count = this.filtered.length;
    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault();
        if (count) this.activeIndex = (this.activeIndex + 1) % count;
        break;
      case 'ArrowUp':
        event.preventDefault();
        if (count) this.activeIndex = this.activeIndex <= 0 ? count - 1 : this.activeIndex - 1;
        break;
      case 'Home':
        if (count && !this.query) {
          event.preventDefault();
          this.activeIndex = 0;
        }
        break;
      case 'End':
        if (count && !this.query) {
          event.preventDefault();
          this.activeIndex = count - 1;
        }
        break;
      case 'Enter':
        // Never submits the surrounding form.
        event.preventDefault();
        if (this.activeIndex >= 0 && this.activeIndex < count) {
          this.choose(this.filtered[this.activeIndex]);
        }
        break;
      case 'Tab':
        event.preventDefault();
        this.close(true);
        return;
      default:
        return;
    }
    this.scrollActiveIntoView();
  }

  // ------------------------------------------------------------------
  // Selection
  // ------------------------------------------------------------------

  choose(option: any): void {
    if (option === undefined || option === null) return;
    const v = this.valueOf(option);

    if (this.multiple) {
      const current: any[] = Array.isArray(this.value) ? this.value : [];
      const next = current.includes(v) ? current.filter((x) => x !== v) : [...current, v];
      this.value = next;
      this.onChange(next);
      this.selectionChange.emit(next);
      const index = this.filtered.indexOf(option);
      if (index >= 0) this.activeIndex = index;
      this.searchInput?.nativeElement.focus();
      return;
    }

    if (this.value !== v) {
      this.value = v;
      this.onChange(v);
      this.selectionChange.emit(v);
    }
    this.close(true);
  }

  /** Keeps focus in the search box while an option is clicked. */
  keepFocus(event: MouseEvent): void {
    event.preventDefault();
  }

  private scrollActiveIntoView(): void {
    const id = this.activeOptionId;
    if (!id) return;
    setTimeout(() => {
      const el = document.getElementById(id);
      if (el && typeof el.scrollIntoView === 'function') {
        el.scrollIntoView({ block: 'nearest' });
      }
    });
  }
}
