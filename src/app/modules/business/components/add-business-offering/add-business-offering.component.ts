import {
  Component,
  ElementRef,
  EventEmitter,
  Input,
  OnInit,
  Output,
  ViewChild,
} from '@angular/core';
import {
  FormBuilder,
  FormControl,
  FormGroup,
  Validators,
} from '@angular/forms';
import { MatAutocompleteTrigger } from '@angular/material/autocomplete';
import { MatSnackBar } from '@angular/material/snack-bar';
import {
  BusinessService,
  hasOfferingUpdateEndpoint,
} from '../../service/business.service';
import {
  BusinessOfferingDto,
  OfferingCombinedSavePayload,
  OfferingTypeOptionDto,
  SUPPORTED_OFFERING_TYPES,
  OFFERING_FIELD_OPTIONS,
  OfferingFieldOptions,
} from '../../model/Business';
import { OfferingType } from '../../enum/business-offering.enum';
import {
  DETAIL_CONFIG,
  DATE_FIELDS,
  END_OF_DAY_FIELDS,
  TIME_FIELDS,
  GenericDetailConfig,
  LayoutBlock,
  buildLayout,
  defaultFor,
} from '../../model/offering-detail-field';
import {
  DETAIL_WRAPPER_KEY,
  unwrapDetail,
} from '../../utils/offering-detail-view.util';

type SectionId = 'type' | 'basic' | 'details' | 'image';

interface SectionDef {
  id: SectionId;
  label: string;
  icon: string;
  required?: boolean;
}

const DETAIL_LOAD_ERROR =
  'Could not load the existing details. Please close and try again.';

@Component({
  selector: 'app-add-business-offering',
  templateUrl: './add-business-offering.component.html',
  styleUrls: ['./add-business-offering.component.css'],
})
export class AddBusinessOfferingComponent implements OnInit {
  @Input() businessId!: number;

  descriptionEditorRef?: ElementRef<HTMLDivElement>;

  @ViewChild('descriptionEditor')
  set descriptionEditor(ref: ElementRef<HTMLDivElement> | undefined) {
    this.descriptionEditorRef = ref;
    this.syncEditorHtml();
  }

  private syncEditorHtml(): void {
    const el = this.descriptionEditorRef?.nativeElement;
    const html = this.form?.get('description')?.value || '';
    if (el && el.innerHTML !== html) {
      el.innerHTML = html;
    }
  }

  @Input() businessSubCategories: any[] = [];
  @Input() selectedSubCategoryId: number | null = null;
  @Input() offering: BusinessOfferingDto | null = null;
  @Input() presetType: OfferingType | null = null;
  @Input() businessCategoryId!: number;

  @Output() close = new EventEmitter<void>();
  @Output() saved = new EventEmitter<void>();
  /** "Delete" of the edited item; the parent confirms and deletes. */
  @Output() remove = new EventEmitter<void>();

  offeringTypeOptions: OfferingTypeOptionDto[] = [];
  offeringTypesLoading = false;

  @ViewChild('imageInputRef') imageInputRef?: ElementRef<HTMLInputElement>;

  form!: FormGroup;
  courseForm!: FormGroup;
  medicalForm!: FormGroup;
  menuItemForm!: FormGroup;
  accommodationForm!: FormGroup;
  propertyForm!: FormGroup;
  rentalVehicleForm!: FormGroup;
  eventForm!: FormGroup;
  tourPackageForm!: FormGroup;
  membershipPlanForm!: FormGroup;

  loading = false;
  saving = false;
  /** Edit mode only: saving now would overwrite the stored details with blanks. */
  private detailLoadFailed = false;
  errorMessage = '';

  activeSection: SectionId = 'type';

  OfferingType = OfferingType;

  opts: OfferingFieldOptions = OFFERING_FIELD_OPTIONS;

  suggestValues: Record<string, string> = {};
  /** Suggest input being typed in; only its options are filtered. */
  private typingPath: string | null = null;

  private readonly DEBUG = true;

  imagePreviewUrl = '';
  imageFile: File | null = null;
  imageUploading = false;

  get isEditMode(): boolean {
    return !!this.offering?.id;
  }

  /** The API has no update endpoint for this type; POSTing would create a new record. */
  get updateUnsupported(): boolean {
    return (
      this.isEditMode && !hasOfferingUpdateEndpoint(this.selectedOfferingType)
    );
  }

  get selectedOfferingType(): OfferingType | null {
    return this.form?.getRawValue()?.offeringType ?? null;
  }

  get isSupportedType(): boolean {
    return (
      !!this.selectedOfferingType &&
      SUPPORTED_OFFERING_TYPES.includes(this.selectedOfferingType)
    );
  }

  get detailsSectionLabel(): string {
    switch (this.selectedOfferingType) {
      case OfferingType.Course:
        return 'Course Details';
      case OfferingType.MedicalService:
        return 'Medical Service Details';
      case OfferingType.MenuItem:
        return 'Menu Item Details';
      case OfferingType.RoomAccommodation:
        return 'Room / Accommodation Details';
      case OfferingType.Property:
        return 'Property Details';
      case OfferingType.RentalVehicle:
        return 'Rental Vehicle Details';
      case OfferingType.Event:
        return 'Event Details';
      case OfferingType.TourPackage:
        return 'Tour Package Details';
      case OfferingType.MembershipPlan:
        return 'Membership Plan Details';
      default:
        return 'Details';
    }
  }

  // ---------- Dynamic placeholders per offering type ----------

  /** Name field placeholder */
  get namePlaceholder(): string {
    switch (this.selectedOfferingType) {
      case OfferingType.Course:
        return 'e.g. Full Stack Web Development Bootcamp';
      case OfferingType.MedicalService:
        return 'e.g. Cardiology Consultation — Dr. Anita Sharma';
      case OfferingType.MenuItem:
        return 'e.g. Paneer Butter Masala';
      case OfferingType.RoomAccommodation:
        return 'e.g. Deluxe Sea-View Room';
      case OfferingType.Property:
        return 'e.g. 3BHK Apartment in Whitefield';
      case OfferingType.RentalVehicle:
        return 'e.g. Toyota Innova Crysta (7-Seater)';
      case OfferingType.Event:
        return 'e.g. Free Heart & Diabetes Health Screening Camp';
      case OfferingType.TourPackage:
        return 'e.g. 5-Day Goa Beach Getaway';
      case OfferingType.MembershipPlan:
        return 'e.g. Premium Annual Family Membership';
      default:
        return 'e.g. Name of the offering';
    }
  }

  /** Description field placeholder */
  get descriptionPlaceholder(): string {
    switch (this.selectedOfferingType) {
      case OfferingType.Course:
        return 'Describe the course — what students will learn, duration, delivery format, prerequisites…';
      case OfferingType.MedicalService:
        return 'Describe the medical service — conditions treated, procedures, consultation flow, insurance…';
      case OfferingType.MenuItem:
        return 'Describe the dish — main ingredients, spice level, serving size, chef notes…';
      case OfferingType.RoomAccommodation:
        return 'Describe the room — bed type, amenities, view, check-in/check-out, cancellation policy…';
      case OfferingType.Property:
        return 'Describe the property — location, size, amenities, furnishing, nearby landmarks, possession…';
      case OfferingType.RentalVehicle:
        return 'Describe the vehicle — brand, model, seating, transmission, fuel, inclusions, insurance…';
      case OfferingType.Event:
        return 'Describe the event — what attendees will experience, schedule, artists, highlights, rules…';
      case OfferingType.TourPackage:
        return 'Describe the package — itinerary summary, inclusions/exclusions, group size, best season…';
      case OfferingType.MembershipPlan:
        return 'Describe the plan — benefits, validity, who it suits, discounts, terms, renewal options…';
      default:
        return 'Describe this offering';
    }
  }

  /** Price field placeholder */
  get pricePlaceholder(): string {
    switch (this.selectedOfferingType) {
      case OfferingType.Course:
        return 'Total course fee (e.g. 45000)';
      case OfferingType.MedicalService:
        return 'Consultation fee (e.g. 1200)';
      case OfferingType.MenuItem:
        return 'Item price (e.g. 349)';
      case OfferingType.RoomAccommodation:
        return 'Price per night (e.g. 4500)';
      case OfferingType.Property:
        return 'Sale price or monthly rent (e.g. 8500000)';
      case OfferingType.RentalVehicle:
        return 'Price per day (e.g. 2999)';
      case OfferingType.Event:
        return 'Ticket price (e.g. 4999 — enter 0 if free)';
      case OfferingType.TourPackage:
        return 'Price per person (e.g. 24999)';
      case OfferingType.MembershipPlan:
        return 'Plan price (e.g. 14999)';
      default:
        return 'Price';
    }
  }

  private sectionsCache: SectionDef[] = [];
  private sectionsCacheKey = '';

  /**
   * Section nav items. Memoized so the template's *ngFor always receives the
   * same array (and the same objects) until the inputs it depends on change.
   * Returning a fresh array on every change-detection pass made *ngFor destroy
   * and re-create every nav item on each keystroke/blur/mousedown, so a click
   * on a nav item landed on a detached element and never fired.
   */
  get sections(): SectionDef[] {
    const showTypeStep = !this.isEditMode && !this.presetType;
    const detailsLabel = this.detailsSectionLabel;
    const key = `${showTypeStep}|${detailsLabel}`;
    if (key === this.sectionsCacheKey) return this.sectionsCache;

    const rest: SectionDef[] = [
      {
        id: 'basic',
        label: 'Basic Details',
        icon: 'storefront',
        required: true,
      },
      { id: 'details', label: detailsLabel, icon: 'tune' },
      { id: 'image', label: 'Image', icon: 'photo_library', required: true },
    ];

    this.sectionsCache = showTypeStep
      ? [
          {
            id: 'type',
            label: 'Offering Type',
            icon: 'category',
            required: true,
          },
          ...rest,
        ]
      : rest;
    this.sectionsCacheKey = key;
    return this.sectionsCache;
  }

  trackBySection(_index: number, s: SectionDef): SectionId {
    return s.id;
  }

  constructor(
    private fb: FormBuilder,
    private businessService: BusinessService,
    private snackBar: MatSnackBar,
  ) {}

  ngOnInit(): void {
    this.buildForms();
    this.loadOfferingTypeOptions();
    this.syncSuggestValuesFromForms();

    if (this.offering) {
      this.patchFromOffering(this.offering);
    } else {
      const fallbackSubCategoryId =
        this.businessSubCategories && this.businessSubCategories.length > 0
          ? Number(this.businessSubCategories[0]) || 0
          : 0;

      const subCategoryId =
        this.selectedSubCategoryId !== null
          ? this.selectedSubCategoryId
          : fallbackSubCategoryId;

      this.form.patchValue({ subCategoryId });

      if (this.presetType !== null) {
        this.form.patchValue({ offeringType: this.presetType });
        this.form.get('offeringType')?.disable();
        this.activeSection = 'basic';
      }
    }
  }

  // ---------- Debug helpers ----------

  private logError(label: string, err: unknown): void {
    if (!this.DEBUG) return;
    // console.error(`[AddOffering] ${label}`, err);
  }

  // ---------- Inline suggest-input helpers ----------

  /**
   * Resolves a FormControl from a dot-separated path like 'courseForm.courseType'
   * or just 'name' for the parent form.
   */
  private getControlByPath(path: string): any {
    const parts = path.split('.');
    if (parts.length === 1) {
      return this.form.get(parts[0]);
    }
    const [formName, controlName] = parts;
    const form = (this as any)[formName] as FormGroup | undefined;
    return form?.get(controlName);
  }

  /** Returns the current value for a suggest input, falling back to the form control value. */
  getSuggestValue(path: string): string {
    if (this.suggestValues[path] !== undefined) {
      return this.suggestValues[path];
    }
    const control = this.getControlByPath(path);
    return control?.value ?? '';
  }

  /**
   * Filters preset options by the text being typed. A stored or picked value
   * (which may be free text matching no preset) does not filter, so the
   * selection can be changed without clearing it first.
   */
  getFilteredOptions(
    path: string,
    options: readonly string[] | null | undefined,
  ): string[] {
    const v = (this.getSuggestValue(path) || '').toLowerCase();
    const all = [...(options || [])];
    return this.typingPath === path
      ? all.filter((o) => o.toLowerCase().includes(v))
      : all;
  }

  /** Called on every keystroke in a suggest input. Saves typed text to the form control. */
  onSuggestInput(path: string, value: string): void {
    this.typingPath = path;
    this.suggestValues[path] = value;
    const control = this.getControlByPath(path);
    if (control) {
      control.setValue(value);
      control.markAsDirty();
      control.markAsTouched();
    }
  }

  /** Called when a preset option is selected from the dropdown. */
  onSuggestSelected(path: string, value: string): void {
    this.typingPath = null;
    this.suggestValues[path] = value;
    const control = this.getControlByPath(path);
    if (control) {
      control.setValue(value);
      control.markAsDirty();
      control.markAsTouched();
    }
  }

  /** Toggles the autocomplete panel for a suggest input. */
  toggleSuggestPanel(path: string, trigger: MatAutocompleteTrigger): void {
    if (trigger.panelOpen) {
      trigger.closePanel();
    } else {
      this.typingPath = null;
      trigger.openPanel();
    }
  }

  /** Called when a suggest input loses focus. */
  onSuggestBlur(path: string): void {
    const control = this.getControlByPath(path);
    if (control) {
      control.markAsTouched();
    }
  }

  /**
   * Seeds suggestValues from the current form values.
   * Call this after building forms / patching data so the inputs show existing values.
   */
  private syncSuggestValuesFromForms(): void {
    Object.values(DETAIL_CONFIG).forEach((cfg) => {
      const form = (this as any)[cfg!.formName] as FormGroup | undefined;
      if (!form) return;
      Object.keys(form.controls).forEach((key) => {
        const val = form.get(key)?.value;
        if (typeof val === 'string' || val === null) {
          this.suggestValues[`${cfg!.formName}.${key}`] = val ?? '';
        }
      });
    });
  }

  // ---------- Date / time helpers ----------

  /** "2026-11-20" or ISO -> Date (local midnight) */
  private parseYmd(v: string | null | undefined): Date | null {
    if (!v) return null;
    const ymd = /^(\d{4})-(\d{2})-(\d{2})/.exec(v);
    if (!ymd) return null;
    return new Date(+ymd[1], +ymd[2] - 1, +ymd[3]);
  }

  /** Date -> "yyyy-MM-dd" (local, no timezone shift) */
  private formatYmd(d: Date | null | undefined): string | null {
    if (!d) return null;
    const y = d.getFullYear();
    const m = (d.getMonth() + 1).toString().padStart(2, '0');
    const day = d.getDate().toString().padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  /** "9:00 AM" -> "09:00"; "09:00:00" -> "09:00"; "09:00" -> "09:00"; null -> "" */
  private normalizeTimeForInput(value: string | null | undefined): string {
    if (!value) return '';

    // Already "HH:mm" or "HH:mm:ss"
    const hhmm = /^(\d{1,2}):(\d{2})(?::\d{2})?$/.exec(value);
    if (hhmm) {
      const h = hhmm[1].padStart(2, '0');
      const m = hhmm[2];
      return `${h}:${m}`;
    }

    // "9:00 AM" / "9:00 PM"
    const ampm = /^(\d{1,2}):(\d{2})\s*(AM|PM)$/i.exec(value);
    if (ampm) {
      let h = parseInt(ampm[1], 10);
      const m = ampm[2];
      const meridiem = ampm[3].toUpperCase();
      if (meridiem === 'PM' && h !== 12) h += 12;
      if (meridiem === 'AM' && h === 12) h = 0;
      return `${h.toString().padStart(2, '0')}:${m}`;
    }

    return value;
  }

  /** "09:00" -> "09:00:00"; "" -> null */
  private normalizeTimeForPayload(
    value: string | null | undefined,
  ): string | null {
    if (!value || !value.trim()) return null;
    // value from <input type="time"> is "HH:mm"
    if (/^\d{2}:\d{2}$/.test(value)) return `${value}:00`;
    // already "HH:mm:ss"
    if (/^\d{2}:\d{2}:\d{2}$/.test(value)) return value;
    return value;
  }

  // ---------- Offering type options ----------

  private loadOfferingTypeOptions(): void {
    if (!this.businessCategoryId) return;
    this.offeringTypesLoading = true;

    this.businessService
      .getOfferingTypesByBusinessCategory(this.businessCategoryId)
      .subscribe(
        (types) => {
          this.offeringTypeOptions = (types || []).filter(
            (t) =>
              t.value !== OfferingType.Product &&
              t.value !== OfferingType.Service,
          );
          this.offeringTypesLoading = false;
        },
        () => {
          this.offeringTypeOptions = [];
          this.offeringTypesLoading = false;
        },
      );
  }

  private buildForms(): void {
    this.form = this.fb.group({
      id: [0],
      offeringType: [null, Validators.required],
      subCategoryId: [0, Validators.required],
      name: ['', [Validators.required, Validators.maxLength(150)]],
      description: [''],
      price: [null, [Validators.required, Validators.min(0)]],
      isActive: [true],
      displayOrder: [0],
    });

    this.courseForm = this.genericFormFor(OfferingType.Course);
    this.medicalForm = this.genericFormFor(OfferingType.MedicalService);
    this.menuItemForm = this.genericFormFor(OfferingType.MenuItem);
    this.accommodationForm = this.genericFormFor(
      OfferingType.RoomAccommodation,
    );
    this.propertyForm = this.genericFormFor(OfferingType.Property);
    this.rentalVehicleForm = this.genericFormFor(OfferingType.RentalVehicle);
    this.eventForm = this.genericFormFor(OfferingType.Event);
    this.tourPackageForm = this.genericFormFor(OfferingType.TourPackage);
    this.membershipPlanForm = this.genericFormFor(OfferingType.MembershipPlan);
  }

  setSection(id: SectionId): void {
    this.activeSection = id;

    if (id === 'basic') {
      setTimeout(() => this.syncEditorHtml());
    }
  }

  get isLastSection(): boolean {
    return this.activeSection === 'image';
  }

  goToNextSection(): void {
    const order: SectionId[] = this.sections.map((s) => s.id);
    const current = this.sections.find((s) => s.id === this.activeSection);

    if (current?.required && !this.isSectionFilled(this.activeSection)) {
      this.errorMessage = `Please complete the ${current.label} section`;
      return;
    }

    this.errorMessage = '';

    const idx = order.indexOf(this.activeSection);
    if (idx > -1 && idx < order.length - 1) {
      this.setSection(order[idx + 1]);
    }
  }

  exec(command: string, value: string = ''): void {
    document.execCommand(command, false, value);
    this.descriptionEditorRef?.nativeElement.focus();
    if (this.descriptionEditorRef) {
      this.onDescriptionInput(this.descriptionEditorRef.nativeElement);
    }
  }

  insertLink(): void {
    const url = window.prompt('Enter a URL');
    if (url) {
      this.exec('createLink', url);
    }
  }

  onDescriptionInput(el: HTMLDivElement): void {
    this.form.patchValue({ description: el.innerHTML }, { emitEvent: false });
  }

  isSectionFilled(id: SectionId): boolean {
    switch (id) {
      case 'type':
        return !!this.form.get('offeringType')?.valid;
      case 'basic':
        return (
          !!this.form.get('name')?.valid && !!this.form.get('price')?.valid
        );
      case 'details':
        return true;
      case 'image':
        return !!this.imagePreviewUrl;
      default:
        return false;
    }
  }

  // ---------- Image ----------

  selectImage(): void {
    this.imageInputRef?.nativeElement.click();
  }

  onImageSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (!input.files || input.files.length === 0) return;

    this.imageFile = input.files[0];
    const reader = new FileReader();
    reader.onload = () => {
      this.imagePreviewUrl = reader.result as string;
    };
    reader.readAsDataURL(this.imageFile);
    input.value = '';
  }

  removeImage(): void {
    this.imageFile = null;
    this.imagePreviewUrl = '';
  }

  private uploadImageIfNeeded(): Promise<string> {
    return new Promise((resolve, reject) => {
      if (!this.imageFile) {
        resolve(
          this.imagePreviewUrl && !this.imagePreviewUrl.startsWith('data:')
            ? this.imagePreviewUrl
            : '',
        );
        return;
      }

      const formData = new FormData();
      formData.append('files', this.imageFile);
      this.imageUploading = true;

      this.businessService.uploadProductImages(formData).subscribe(
        (urls: string[]) => {
          this.imageUploading = false;
          resolve(urls[0] || '');
        },
        (err) => {
          this.imageUploading = false;
          reject(err);
        },
      );
    });
  }

  // ---------- Patch (edit mode) ----------

  private patchFromOffering(o: BusinessOfferingDto): void {
    this.loading = true;

    this.activeSection = 'basic';

    this.form.patchValue({
      id: o.id,
      offeringType: o.offeringType,
      subCategoryId: o.subCategoryId,
      name: o.name,
      description: o.description,
      price: o.price,
      isActive: o.isActive,
      displayOrder: o.displayOrder,
    });

    this.form.get('offeringType')?.disable();
    this.imagePreviewUrl = o.imageUrl || '';

    const form = this.detailForm(o.offeringType);
    const wrapperKey = DETAIL_WRAPPER_KEY[Number(o.offeringType)];
    if (form && wrapperKey) {
      this.businessService.getOfferingDetail(o.offeringType, o.id).subscribe(
        (res) => {
          this.loading = false;
          const detail = unwrapDetail(res, wrapperKey);
          if (!detail) return;

          const aligned = this.alignKeys(detail, form);
          form.patchValue(this.normalizeDatesForInput(aligned));
          this.syncSuggestValuesFromForms();
        },
        (err) => {
          this.loading = false;
          this.logError('Failed to load detail', err);
          // 404 = no detail record stored yet, so there is nothing to lose.
          if (err?.status !== 404) {
            this.detailLoadFailed = true;
            this.errorMessage = DETAIL_LOAD_ERROR;
          }
        },
      );
    } else {
      this.loading = false;
    }
  }

  /** Normalizes dates to Date objects (for mat-datepicker) and times to "HH:mm". */
  private normalizeDatesForInput(detail: any): any {
    const copy = { ...detail };
    DATE_FIELDS.forEach((f) => {
      if (typeof copy[f] === 'string' && copy[f].length >= 10) {
        copy[f] = this.parseYmd(copy[f]);
      } else if (!copy[f]) {
        copy[f] = null;
      }
    });
    TIME_FIELDS.forEach((f) => {
      if (typeof copy[f] === 'string') {
        copy[f] = this.normalizeTimeForInput(copy[f]);
      }
    });
    return copy;
  }

  private normalizeDatesForPayload(payload: any): any {
    const copy = { ...payload };
    DATE_FIELDS.forEach((f) => {
      if (!(f in copy)) return;
      const v = copy[f];
      let ymd: string | null = null;
      if (v instanceof Date) ymd = this.formatYmd(v);
      else if (typeof v === 'string' && v) ymd = v.substring(0, 10);

      copy[f] = ymd
        ? `${ymd}T${END_OF_DAY_FIELDS.includes(f) ? '23:59:59' : '00:00:00'}Z`
        : null;
    });
    TIME_FIELDS.forEach((f) => {
      if (f in copy) copy[f] = this.normalizeTimeForPayload(copy[f]);
    });
    return copy;
  }

  private buildDetailInner(form: FormGroup, businessOfferingId: number): any {
    const trimmed = Object.fromEntries(
      Object.entries(form.getRawValue()).map(([k, v]) => [
        k,
        typeof v === 'string' ? v.trim() : v,
      ]),
    );

    return this.normalizeDatesForPayload({
      ...trimmed,
      businessOfferingId,
      businessId: this.businessId,
    });
  }

  // ---------- Save ----------

  async onSave(): Promise<void> {
    if (this.updateUnsupported) return;

    if (this.detailLoadFailed) {
      this.errorMessage = DETAIL_LOAD_ERROR;
      return;
    }

    this.errorMessage = '';

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.errorMessage = 'Please fill in all required fields.';
      this.activeSection = 'basic';
      return;
    }

    if (!this.imagePreviewUrl) {
      this.errorMessage = 'Please add an image for this offering.';
      this.activeSection = 'image';
      return;
    }

    this.saving = true;

    let uploadedImageUrl = '';
    try {
      uploadedImageUrl = await this.uploadImageIfNeeded();
    } catch (err) {
      this.saving = false;
      this.errorMessage = 'Image upload failed. Please try again.';
      return;
    }

    const raw = this.form.getRawValue();

    const offeringPayload: BusinessOfferingDto = {
      id: raw.id,
      businessId: this.businessId,
      subCategoryId: raw.subCategoryId,
      offeringType: raw.offeringType,
      name: raw.name,
      description: raw.description,
      price: raw.price,
      imageUrl: uploadedImageUrl,
      isActive: raw.isActive,
      displayOrder: raw.displayOrder,
      // Returned unchanged, so an update cannot reset the creation date.
      ...(this.isEditMode && this.offering?.createdAt
        ? { createdAt: this.offering.createdAt }
        : {}),
    };

    const type = Number(raw.offeringType);
    const form = this.detailForm(type);
    const wrapperKey = DETAIL_WRAPPER_KEY[type];

    if (!form || !wrapperKey) {
      this.saving = false;
      this.errorMessage = 'This offering type cannot be saved yet.';
      return;
    }

    const payload: OfferingCombinedSavePayload = {
      businessOffering: offeringPayload,
      [wrapperKey]: this.buildDetailInner(form, offeringPayload.id),
    };

    const save$ = this.isEditMode
      ? this.businessService.updateOfferingDetail(
          type,
          offeringPayload.id,
          payload,
        )
      : this.businessService.saveOfferingDetail(type, payload);

    save$.subscribe(
      () => this.finishSave(),
      () => {
        this.saving = false;
        this.errorMessage = 'Failed to save offering. Please try again.';
      },
    );
  }

  private finishSave(): void {
    this.saving = false;
    this.showNotification(
      this.isEditMode
        ? 'Offering updated successfully'
        : 'Offering added successfully',
    );
    this.saved.emit();
  }

  dismiss(): void {
    this.close.emit();
  }

  showNotification(message: string): void {
    this.snackBar.open(message, 'Close', {
      duration: 5000,
      horizontalPosition: 'end',
      verticalPosition: 'top',
    });
  }

  // ---------- Config-driven detail forms ----------

  private layoutCache = new Map<number, LayoutBlock[]>();

  private detailForm(type: OfferingType | number | null): FormGroup | null {
    const c = type != null ? DETAIL_CONFIG[Number(type)] : null;
    return c ? ((this as any)[c.formName] as FormGroup) : null;
  }

  get genericConfig(): GenericDetailConfig | null {
    const t = this.selectedOfferingType;
    return t != null ? (DETAIL_CONFIG[t] ?? null) : null;
  }

  get genericForm(): FormGroup | null {
    return this.detailForm(this.selectedOfferingType);
  }

  get genericLayout(): LayoutBlock[] {
    const t = this.selectedOfferingType as number;
    const c = this.genericConfig;
    if (!c) return [];
    if (!this.layoutCache.has(t)) {
      this.layoutCache.set(t, buildLayout(c.fields));
    }
    return this.layoutCache.get(t)!;
  }

  ctrl(key: string): FormControl {
    return this.genericForm!.get(key) as FormControl;
  }

  genericPath(key: string): string {
    return `${this.genericConfig!.formName}.${key}`;
  }

  private genericFormFor(type: OfferingType): FormGroup {
    const controls: Record<string, any> = { id: [0] };
    DETAIL_CONFIG[type]!.fields.forEach(
      (f) => (controls[f.key] = [defaultFor(f)]),
    );
    return this.fb.group(controls);
  }

  /**
   * Matches API keys to form control names case-insensitively. Stored nulls are
   * kept, otherwise the form defaults (0, false, 'INR', available) would
   * replace them on the next save.
   */
  private alignKeys(detail: any, form: FormGroup): any {
    const controlNames = new Map(
      Object.keys(form.controls).map((k) => [k.toLowerCase(), k]),
    );
    const out: any = {};
    Object.entries(detail).forEach(([k, v]) => {
      const target = controlNames.get(k.toLowerCase());
      if (target && v !== undefined) out[target] = v;
    });
    return out;
  }
}
