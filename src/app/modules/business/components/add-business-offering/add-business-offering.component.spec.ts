import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { ReactiveFormsModule, FormsModule } from '@angular/forms';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { MatAutocompleteModule } from '@angular/material/autocomplete';
import { MatCardModule } from '@angular/material/card';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatNativeDateModule } from '@angular/material/core';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSelectModule } from '@angular/material/select';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { Subject, of, throwError } from 'rxjs';

import { AddBusinessOfferingComponent } from './add-business-offering.component';
import { BusinessService } from '../../service/business.service';
import { OfferingType } from '../../enum/business-offering.enum';
import { DETAIL_CONFIG } from '../../model/offering-detail-field';
import {
  DETAIL_WRAPPER_KEY,
  buildOfferingDetailView,
} from '../../utils/offering-detail-view.util';

/** Every offering type handled by this component (Product and Service have their own panels). */
const GENERIC_TYPES: { type: OfferingType; label: string; wrapper: string }[] = [
  { type: OfferingType.Course, label: 'Course Details', wrapper: 'businessOfferingCourse' },
  { type: OfferingType.MedicalService, label: 'Medical Service Details', wrapper: 'businessOfferingMedicalService' },
  { type: OfferingType.RoomAccommodation, label: 'Room / Accommodation Details', wrapper: 'businessOfferingAccommodation' },
  { type: OfferingType.MenuItem, label: 'Menu Item Details', wrapper: 'businessOfferingMenuItem' },
  { type: OfferingType.Property, label: 'Property Details', wrapper: 'businessOfferingProperty' },
  { type: OfferingType.RentalVehicle, label: 'Rental Vehicle Details', wrapper: 'businessOfferingRentalVehicle' },
  { type: OfferingType.Event, label: 'Event Details', wrapper: 'businessOfferingEvent' },
  { type: OfferingType.TourPackage, label: 'Tour Package Details', wrapper: 'businessOfferingTourPackage' },
  { type: OfferingType.MembershipPlan, label: 'Membership Plan Details', wrapper: 'businessOfferingMembershipPlan' },
];

describe('AddBusinessOfferingComponent', () => {
  let fixture: ComponentFixture<AddBusinessOfferingComponent>;
  let component: AddBusinessOfferingComponent;
  let service: jasmine.SpyObj<BusinessService>;
  let snackBar: jasmine.SpyObj<MatSnackBar>;

  beforeEach(async () => {
    service = jasmine.createSpyObj<BusinessService>('BusinessService', [
      'getOfferingTypesByBusinessCategory',
      'getOfferingDetail',
      'saveOfferingDetail',
      'updateOfferingDetail',
      'uploadProductImages',
    ]);
    service.getOfferingTypesByBusinessCategory.and.returnValue(
      of([
        { value: OfferingType.Product, name: 'Product' },
        { value: OfferingType.Service, name: 'Service' },
        { value: OfferingType.MedicalService, name: 'MedicalService' },
        { value: OfferingType.Event, name: 'Event' },
      ]),
    );
    service.getOfferingDetail.and.returnValue(of(null));
    service.saveOfferingDetail.and.returnValue(of({}));
    service.updateOfferingDetail.and.returnValue(of(''));
    service.uploadProductImages.and.returnValue(of(['https://cdn.example/test.jpg']));
    snackBar = jasmine.createSpyObj<MatSnackBar>('MatSnackBar', ['open']);

    await TestBed.configureTestingModule({
      declarations: [AddBusinessOfferingComponent],
      imports: [
        NoopAnimationsModule,
        FormsModule,
        ReactiveFormsModule,
        MatAutocompleteModule,
        MatCardModule,
        MatCheckboxModule,
        MatDatepickerModule,
        MatNativeDateModule,
        MatFormFieldModule,
        MatIconModule,
        MatInputModule,
        MatProgressBarModule,
        MatSelectModule,
        MatSnackBarModule,
      ],
      providers: [
        { provide: BusinessService, useValue: service },
        { provide: MatSnackBar, useValue: snackBar },
      ],
    }).compileComponents();
  });

  function create(presetType: OfferingType | null): void {
    fixture = TestBed.createComponent(AddBusinessOfferingComponent);
    component = fixture.componentInstance;
    component.businessId = 81;
    component.businessCategoryId = 12;
    component.businessSubCategories = [55];
    component.presetType = presetType;
    fixture.detectChanges();
  }

  const el = (): HTMLElement => fixture.nativeElement;
  const navItems = (): HTMLElement[] => Array.from(el().querySelectorAll('.edit-tab-item'));
  const navItem = (label: string): HTMLElement => navItems().find((n) => n.textContent!.includes(label))!;
  const nameInput = (): HTMLInputElement => el().querySelector('input[formcontrolname=name]')!;
  const priceInput = (): HTMLInputElement => el().querySelector('input[formcontrolname=price]')!;
  const footerButton = (): HTMLButtonElement =>
    Array.from(el().querySelectorAll<HTMLButtonElement>('.edit-panel-footer button')).find((b) =>
      /Save & Continue|Add Offering|Save Changes/.test(b.textContent!),
    )!;

  function typeInto(input: HTMLInputElement, text: string): void {
    for (const ch of text) {
      input.dispatchEvent(new KeyboardEvent('keydown', { key: ch }));
      input.value += ch;
      input.dispatchEvent(new Event('input'));
      input.dispatchEvent(new KeyboardEvent('keyup', { key: ch }));
      fixture.detectChanges();
    }
  }

  /** Mimics a real click: mousedown blurs the focused input, Angular runs CD, then click. */
  function realisticClick(target: HTMLElement, focused?: HTMLElement): void {
    target.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
    focused?.dispatchEvent(new FocusEvent('blur'));
    fixture.detectChanges();
    target.dispatchEvent(new MouseEvent('mouseup', { bubbles: true }));
    target.click();
    fixture.detectChanges();
  }

  function fillBasic(name = 'QA Offering', price = '499'): void {
    nameInput().value = '';
    typeInto(nameInput(), name);
    priceInput().value = price;
    priceInput().dispatchEvent(new Event('input'));
    fixture.detectChanges();
  }

  // ---------------------------------------------------------------------------
  // Freeze regression: the section nav must not be re-rendered while typing
  // ---------------------------------------------------------------------------

  describe('typing the offering name (freeze regression)', () => {
    it('returns the same sections array across change-detection passes', () => {
      create(OfferingType.MedicalService);
      const first = component.sections;
      fixture.detectChanges();
      component.form.patchValue({ name: 'abc' });
      fixture.detectChanges();
      expect(component.sections).toBe(first);
    });

    it('keeps the same nav DOM nodes while typing character by character and blurring', () => {
      create(OfferingType.MedicalService);
      const before = navItems();
      expect(before.length).toBe(3);

      const input = nameInput();
      input.focus();
      typeInto(input, 'Cardiology Consultation');
      input.dispatchEvent(new FocusEvent('blur'));
      fixture.detectChanges();

      const after = navItems();
      after.forEach((n, i) => expect(n).toBe(before[i]));
      before.forEach((n) => expect(n.isConnected).toBeTrue());
      expect(component.form.value.name).toBe('Cardiology Consultation');
    });

    it('lets a nav item be clicked right after typing in Name (mousedown -> blur -> CD -> click)', () => {
      create(OfferingType.Event);
      typeInto(nameInput(), 'Health Camp');

      const target = navItem('Event Details');
      realisticClick(target, nameInput());

      expect(target.isConnected).toBeTrue();
      expect(component.activeSection).toBe('details');
    });

    it('does not call any API while typing', () => {
      create(OfferingType.Course);
      const loadCalls = service.getOfferingTypesByBusinessCategory.calls.count();
      typeInto(nameInput(), 'Full Stack Bootcamp');
      expect(service.getOfferingTypesByBusinessCategory.calls.count()).toBe(loadCalls);
      expect(service.getOfferingDetail).not.toHaveBeenCalled();
      expect(service.saveOfferingDetail).not.toHaveBeenCalled();
      expect(service.uploadProductImages).not.toHaveBeenCalled();
    });

    it('rebuilds sections only when the selected offering type changes (no preset)', () => {
      create(null);
      const initial = component.sections;
      expect(initial.map((s) => s.id)).toEqual(['type', 'basic', 'details', 'image']);
      expect(initial[2].label).toBe('Details');

      component.form.patchValue({ offeringType: OfferingType.Event });
      fixture.detectChanges();
      const withEvent = component.sections;
      expect(withEvent).not.toBe(initial);
      expect(withEvent[2].label).toBe('Event Details');
      fixture.detectChanges();
      expect(component.sections).toBe(withEvent);
      expect(navItem('Event Details')).toBeTruthy();
    });

    it('lists only the non Product/Service types in the type step', () => {
      create(null);
      expect(component.offeringTypeOptions.map((o) => o.value)).toEqual([
        OfferingType.MedicalService,
        OfferingType.Event,
      ]);
    });
  });

  // ---------------------------------------------------------------------------
  // Every offering type handled by this component
  // ---------------------------------------------------------------------------

  GENERIC_TYPES.forEach(({ type, label, wrapper }) => {
    describe(`offering type ${OfferingType[type]} (${type})`, () => {
      beforeEach(() => create(type));

      it('opens on Basic Details with the type preset and the right sections', () => {
        expect(component.activeSection).toBe('basic');
        expect(component.selectedOfferingType).toBe(type);
        expect(component.form.get('offeringType')!.disabled).toBeTrue();
        expect(component.sections.map((s) => s.label)).toEqual(['Basic Details', label, 'Image']);
        expect(nameInput().placeholder).toBe(component.namePlaceholder);
      });

      it('keeps the nav stable while typing and navigates via the nav', () => {
        const before = navItems();
        nameInput().focus();
        typeInto(nameInput(), `QA ${label}`);
        navItems().forEach((n, i) => expect(n).toBe(before[i]));

        realisticClick(navItem(label), nameInput());
        expect(component.activeSection).toBe('details');
      });

      it('renders every type-specific field from its config', () => {
        component.setSection('details');
        fixture.detectChanges();
        const cfg = DETAIL_CONFIG[type]!;
        const text = el().querySelector('.edit-tabs-content')!.textContent!;
        expect(el().querySelector('.section-title')!.textContent!.trim()).toBe(label);
        cfg.fields.forEach((f) => expect(text).withContext(f.key).toContain(f.label));
      });

      it('blocks Save & Continue until the required basic fields are valid', () => {
        footerButton().click();
        fixture.detectChanges();
        expect(component.activeSection).toBe('basic');
        expect(component.errorMessage).toBe('Please complete the Basic Details section');

        fillBasic();
        footerButton().click();
        fixture.detectChanges();
        expect(component.activeSection).toBe('details');
        expect(component.errorMessage).toBe('');
      });

      it('preserves basic and detail values when moving between steps', fakeAsync(() => {
        fillBasic('Kept Name', '1200');
        const editor = el().querySelector<HTMLDivElement>('.rte-content')!;
        editor.innerHTML = '<b>kept</b> description';
        editor.dispatchEvent(new Event('input'));

        footerButton().click();
        fixture.detectChanges();
        const cfg = DETAIL_CONFIG[type]!;
        const textField = cfg.fields.find((f) => f.type === 'text' || f.type === 'textarea')!;
        component.ctrl(textField.key).setValue('kept detail');
        fixture.detectChanges();

        realisticClick(navItem('Basic Details'));
        tick();
        fixture.detectChanges();
        expect(nameInput().value).toBe('Kept Name');
        expect(component.form.value.price).toBe(1200);
        expect(el().querySelector('.rte-content')!.innerHTML).toBe('<b>kept</b> description');

        realisticClick(navItem(label));
        expect(component.ctrl(textField.key).value).toBe('kept detail');
      }));

      it('submits the existing combined payload to the type endpoint', fakeAsync(() => {
        const saved = jasmine.createSpy('saved');
        component.saved.subscribe(saved);
        fillBasic('QA Save', '999');
        const cfg = DETAIL_CONFIG[type]!;
        const textField = cfg.fields.find((f) => f.type === 'text')!;
        component.ctrl(textField.key).setValue('  padded  ');
        component.imageFile = new File([new Uint8Array([1])], 'a.png', { type: 'image/png' });
        component.imagePreviewUrl = 'data:image/png;base64,AA==';

        component.onSave();
        tick();

        expect(service.uploadProductImages).toHaveBeenCalledTimes(1);
        expect(service.saveOfferingDetail).toHaveBeenCalledTimes(1);
        const [sentType, payload] = service.saveOfferingDetail.calls.mostRecent().args;
        expect(sentType).toBe(type);
        expect(Object.keys(payload).sort()).toEqual(['businessOffering', wrapper].sort());
        expect(DETAIL_WRAPPER_KEY[type]).toBe(wrapper);
        expect(payload.businessOffering).toEqual({
          id: 0,
          businessId: 81,
          subCategoryId: 55,
          offeringType: type,
          name: 'QA Save',
          description: '',
          price: 999,
          imageUrl: 'https://cdn.example/test.jpg',
          isActive: true,
          displayOrder: 0,
        });
        const detail = (payload as any)[wrapper];
        expect(detail.businessId).toBe(81);
        expect(detail.businessOfferingId).toBe(0);
        expect(detail[textField.key]).toBe('padded');
        cfg.fields.forEach((f) => expect(f.key in detail).withContext(f.key).toBeTrue());

        expect(saved).toHaveBeenCalledTimes(1);
        expect(component.saving).toBeFalse();
        expect(snackBar.open).toHaveBeenCalledWith('Offering added successfully', 'Close', jasmine.any(Object));
      }));
    });
  });

  // ---------------------------------------------------------------------------
  // Submission edge cases
  // ---------------------------------------------------------------------------

  describe('submission', () => {
    beforeEach(() => create(OfferingType.MedicalService));

    it('does not submit without required basic fields', fakeAsync(() => {
      component.onSave();
      tick();
      expect(component.errorMessage).toBe('Please fill in all required fields.');
      expect(component.activeSection).toBe('basic');
      expect(service.saveOfferingDetail).not.toHaveBeenCalled();
    }));

    it('does not submit without an image', fakeAsync(() => {
      fillBasic();
      component.onSave();
      tick();
      expect(component.errorMessage).toBe('Please add an image for this offering.');
      expect(component.activeSection).toBe('image');
      expect(service.saveOfferingDetail).not.toHaveBeenCalled();
    }));

    it('shows an error and stays open when the save API fails', fakeAsync(() => {
      const saved = jasmine.createSpy('saved');
      component.saved.subscribe(saved);
      service.saveOfferingDetail.and.returnValue(throwError(() => new Error('500')));
      fillBasic();
      component.imagePreviewUrl = 'https://cdn.example/existing.jpg';

      component.onSave();
      tick();

      expect(component.errorMessage).toBe('Failed to save offering. Please try again.');
      expect(component.saving).toBeFalse();
      expect(saved).not.toHaveBeenCalled();
    }));

    it('shows an error and does not save when the image upload fails', fakeAsync(() => {
      service.uploadProductImages.and.returnValue(throwError(() => new Error('upload')));
      fillBasic();
      component.imageFile = new File([new Uint8Array([1])], 'a.png', { type: 'image/png' });
      component.imagePreviewUrl = 'data:image/png;base64,AA==';

      component.onSave();
      tick();

      expect(component.errorMessage).toBe('Image upload failed. Please try again.');
      expect(service.saveOfferingDetail).not.toHaveBeenCalled();
      expect(component.saving).toBeFalse();
    }));

    it('normalizes date and time fields in the event payload', fakeAsync(() => {
      fixture.destroy();
      create(OfferingType.Event);
      fillBasic();
      component.imagePreviewUrl = 'https://cdn.example/existing.jpg';
      component.eventForm.patchValue({
        eventDate: new Date(2026, 11, 31),
        registrationDeadline: new Date(2026, 11, 30),
        startTime: '09:30',
      });

      component.onSave();
      tick();

      const payload = service.saveOfferingDetail.calls.mostRecent().args[1] as any;
      expect(payload.businessOffering.imageUrl).toBe('https://cdn.example/existing.jpg');
      expect(payload.businessOfferingEvent.eventDate).toBe('2026-12-31T00:00:00Z');
      expect(payload.businessOfferingEvent.registrationDeadline).toBe('2026-12-30T23:59:59Z');
      expect(payload.businessOfferingEvent.startTime).toBe('09:30:00');
    }));
  });

  // ---------------------------------------------------------------------------
  // Editing an existing offering
  // ---------------------------------------------------------------------------

  describe('editing an existing offering', () => {
    const CASES = [
      {
        type: OfferingType.Course,
        wrapper: 'businessOfferingCourse',
        detail: {
          id: 10,
          businessOfferingId: 31,
          businessId: 83,
          courseType: 'Nursing Training',
          courseLevel: 'Certificate',
          feeFrequency: 'Annual',
          duration: 1,
          startDate: '2026-06-01T00:00:00',
          examIncluded: true,
        },
        dropdown: 'courseLevel',
        picked: 'Beginner',
      },
      {
        type: OfferingType.MedicalService,
        wrapper: 'businessOfferingMedicalService',
        detail: {
          id: 3,
          businessOfferingId: 31,
          businessId: 83,
          serviceType: 'Consultation',
          department: 'OPD',
          gender: '',
          experience: 0,
        },
        dropdown: 'department',
        picked: 'Radiology',
      },
      {
        type: OfferingType.MenuItem,
        wrapper: 'businessOfferingMenuItem',
        detail: {
          id: 5,
          businessOfferingId: 31,
          businessId: 83,
          itemName: 'Chole Poori Meal',
          itemCategory: 'Main Course',
          cuisine: 'North Indian',
          foodType: 'Vegetarian',
          mealType: 'Lunch',
          servingSize: '1 Person',
          currency: 'INR',
          spiceLevel: 'Mild',
          price: 222,
          vegetarian: true,
        },
        dropdown: 'spiceLevel',
        picked: 'Medium',
      },
      {
        type: OfferingType.RoomAccommodation,
        wrapper: 'businessOfferingAccommodation',
        detail: {
          id: 3,
          businessOfferingId: 31,
          businessId: 83,
          propertyName: 'Sea-View Villas',
          accommodationType: 'Hotel',
          roomType: 'Deluxe Room',
          roomSizeUnit: 'Sq Ft',
          bedType: 'Single Bed',
          bathroomType: 'Attached Bathroom',
          checkInTime: '09:00:00',
          checkOutTime: '12:00:00',
          wiFi: true,
          tv: true,
        },
        dropdown: 'bedType',
        picked: 'King Bed',
      },
      {
        type: OfferingType.Property,
        wrapper: 'businessOfferingProperty',
        detail: {
          id: 4,
          businessOfferingId: 31,
          businessId: 83,
          propertyType: 'Apartment',
          listingType: 'Residential',
          transactionType: 'Sale',
          propertyStatus: 'Ready to Move',
          areaUnit: 'Sq Ft',
          facing: 'West',
          currency: 'INR',
          furnishedStatus: 'Unfurnished',
          roadWidthUnit: 'Feet',
          ownershipType: 'Freehold',
          price: 6000000,
          possessionDate: '2026-12-05T00:00:00',
          negotiable: true,
        },
        dropdown: 'facing',
        picked: 'North',
      },
      {
        type: OfferingType.RentalVehicle,
        wrapper: 'businessOfferingRentalVehicle',
        detail: {
          id: 1,
          businessOfferingId: 31,
          businessId: 83,
          vehicleName: 'Innova Crysta',
          vehicleType: 'Car',
          vehicleCategory: 'MUV',
          brand: 'Toyota',
          fuelType: 'Diesel',
          transmission: 'Manual',
          vehicleCondition: 'Good',
          rentalType: 'Daily',
          rentalDurationUnit: 'Day',
          minimumRentalDurationUnit: 'Day',
          maximumRentalDurationUnit: 'Week',
          currency: 'INR',
          extraKMCharge: 12.5,
          availability: false,
          driverIncluded: true,
        },
        dropdown: 'transmission',
        picked: 'Automatic',
      },
      {
        type: OfferingType.Event,
        wrapper: 'businessOfferingEvent',
        detail: {
          id: 7,
          businessOfferingId: 31,
          businessId: 83,
          eventName: 'Free Health Checkup Camp',
          eventType: 'Health Camp',
          eventCategory: 'Business',
          venueType: '',
          currency: 'INR',
          eventDate: '2026-10-06T00:00:00',
          eventEndDate: '2026-10-07T00:00:00',
          startTime: '09:00:00',
          endTime: '17:00:00',
          registrationDeadline: null,
          registrationURL: 'https://example.com/r',
          registrationRequired: true,
        },
        dropdown: 'eventType',
        picked: 'Seminar',
      },
      {
        type: OfferingType.TourPackage,
        wrapper: 'businessOfferingTourPackage',
        detail: {
          id: 9,
          businessOfferingId: 31,
          businessId: 83,
          packageName: 'Goa Getaway',
          packageType: 'Family',
          durationUnit: 'Days',
          travelMode: null,
          currency: 'USD',
          hotelCategory: '3 Star',
          roomType: '',
          departureDate: '2026-10-09T00:00:00',
          bookingDeadline: '2026-09-24T23:59:59',
          pricePerPerson: 24999,
          childPrice: null,
          guideIncluded: true,
        },
        dropdown: 'packageType',
        picked: 'Adventure',
      },
      {
        type: OfferingType.MembershipPlan,
        wrapper: 'businessOfferingMembershipPlan',
        detail: {
          id: 12,
          businessOfferingId: 31,
          businessId: 83,
          planName: 'Family Health Membership',
          planType: 'Family Plan',
          fitnessCategory: null,
          membershipType: '',
          durationUnit: 'Months',
          currency: null,
          fitnessLevel: 'Beginner',
          gender: 'Any',
          accessType: '',
          availableTime: '6-8am',
          price: 1500,
          gymAccess: null,
          freeTrial: true,
        },
        dropdown: 'fitnessLevel',
        picked: 'Advanced',
      },
    ];

    function edit(type: OfferingType): void {
      fixture = TestBed.createComponent(AddBusinessOfferingComponent);
      component = fixture.componentInstance;
      component.businessId = 83;
      component.businessCategoryId = 12;
      component.offering = {
        id: 31,
        businessId: 83,
        subCategoryId: 391,
        offeringType: type,
        name: 'Existing',
        description: 'd',
        price: 100,
        imageUrl: 'https://cdn.example/existing.jpg',
        isActive: true,
        displayOrder: 0,
      };
      fixture.detectChanges();
    }

    /** The "Select or type" input rendered for a dropdown field. */
    function dropdownInput(type: OfferingType, key: string): HTMLInputElement {
      const label = DETAIL_CONFIG[type]!.fields.find((f) => f.key === key)!.label;
      const labelEl = Array.from(el().querySelectorAll('.field-label')).find(
        (l) => l.textContent!.trim() === label,
      )!;
      return labelEl.nextElementSibling!.querySelector('input')!;
    }

    CASES.forEach(({ type, wrapper, detail, dropdown, picked }) => {
      it(`${OfferingType[type]}: prefills dropdowns and sends the picked option as a string`, fakeAsync(() => {
        service.getOfferingDetail.and.returnValue(of(detail));
        edit(type);
        component.setSection('details');
        fixture.detectChanges();

        const input = dropdownInput(type, dropdown);
        expect(input.value).toBe((detail as any)[dropdown]);

        // Pick an option through the real autocomplete panel.
        input.dispatchEvent(new Event('focusin'));
        input.value = picked;
        input.dispatchEvent(new Event('input'));
        fixture.detectChanges();
        tick();
        const option = Array.from(document.querySelectorAll<HTMLElement>('mat-option')).find(
          (o) => o.textContent!.trim() === picked,
        )!;
        option.click();
        fixture.detectChanges();
        tick();

        component.onSave();
        tick();

        expect(service.saveOfferingDetail).not.toHaveBeenCalled();
        const [sentType, id, payload] = service.updateOfferingDetail.calls.mostRecent().args;
        expect(sentType).toBe(type);
        expect(id).toBe(31);
        expect(payload.businessOffering.id).toBe(31);

        const sent = payload[wrapper];
        expect(sent.id).toBe(detail.id);
        expect(sent.businessOfferingId).toBe(31);
        expect(sent[dropdown]).toBe(picked);
        DETAIL_CONFIG[type]!.fields
          .filter((f) => f.type === 'select')
          .forEach((f) => {
            const stored = (detail as any)[f.key];
            if (stored !== null) expect(typeof sent[f.key]).withContext(f.key).toBe('string');
            if (f.key !== dropdown && stored !== null) {
              expect(sent[f.key]).withContext(f.key).toBe(stored ?? f.def ?? '');
            }
          });
        // Every other stored value survives; dates only gain the "Z" suffix.
        Object.entries(detail)
          .filter(([k]) => k !== dropdown && k !== 'businessId')
          .forEach(([k, v]) => {
            const want = v && /(Date|Deadline)$/.test(k) ? `${v}Z` : v;
            expect(sent[k]).withContext(k).toBe(want);
          });
      }));
    });

    /** A stored record with a distinct value in every field of the type. */
    function fullRecord(type: OfferingType): any {
      const record: any = { id: 77, businessOfferingId: 31, businessId: 83 };
      DETAIL_CONFIG[type]!.fields.forEach((f, i) => {
        record[f.key] = {
          select: f.options?.[1],
          number: i + 1,
          checkbox: i % 2 === 0,
          date: '2026-10-09T00:00:00',
          time: '09:30:00',
          text: `text ${i}`,
          textarea: `long text ${i}`,
        }[f.type];
      });
      return record;
    }

    const sentDetail = (wrapper: string): any =>
      service.updateOfferingDetail.calls.mostRecent().args[2][wrapper];

    GENERIC_TYPES.forEach(({ type, wrapper }) => {
      const dropdowns = DETAIL_CONFIG[type]!.fields.filter((f) => f.type === 'select');

      it(`${OfferingType[type]}: every dropdown shows its stored value, and changing all of them touches nothing else`, fakeAsync(() => {
        const stored = fullRecord(type);
        service.getOfferingDetail.and.returnValue(of(stored));
        edit(type);
        component.setSection('details');
        fixture.detectChanges();

        dropdowns.forEach((f) => {
          expect(dropdownInput(type, f.key).value).withContext(f.key).toBe(f.options![1]);
          component.onSuggestSelected(component.genericPath(f.key), f.options![0]);
        });
        component.onSave();
        tick();

        const sent = sentDetail(wrapper);
        expect(Object.keys(sent).sort()).toEqual(Object.keys(stored).sort());
        DETAIL_CONFIG[type]!.fields.forEach((f) => {
          let want = f.type === 'select' ? f.options![0] : stored[f.key];
          if (f.type === 'date') want = `2026-10-09T${/Deadline$/.test(f.key) ? '23:59:59' : '00:00:00'}Z`;
          expect(sent[f.key]).withContext(f.key).toBe(want);
        });
        expect(sent.id).toBe(77);
        expect(sent.businessOfferingId).toBe(31);
        expect(service.saveOfferingDetail).not.toHaveBeenCalled();
      }));

      it(`${OfferingType[type]}: stored nulls stay null instead of turning into form defaults`, fakeAsync(() => {
        const stored: any = { id: 77, businessOfferingId: 31, businessId: 83 };
        DETAIL_CONFIG[type]!.fields.forEach((f) => (stored[f.key] = null));
        service.getOfferingDetail.and.returnValue(of(stored));
        edit(type);
        component.setSection('details');
        fixture.detectChanges();
        dropdowns.forEach((f) =>
          expect(dropdownInput(type, f.key).value).withContext(f.key).toBe(''),
        );

        component.onSuggestSelected(component.genericPath(dropdowns[0].key), dropdowns[0].options![0]);
        component.onSave();
        tick();

        expect(sentDetail(wrapper)).toEqual({ ...stored, [dropdowns[0].key]: dropdowns[0].options![0] });
      }));

      it(`${OfferingType[type]}: a cleared dropdown is sent as an empty string`, fakeAsync(() => {
        service.getOfferingDetail.and.returnValue(of(fullRecord(type)));
        edit(type);
        component.setSection('details');
        fixture.detectChanges();
        const input = dropdownInput(type, dropdowns[0].key);
        input.value = '';
        input.dispatchEvent(new Event('input'));

        component.onSave();
        tick();
        const sent = sentDetail(wrapper);
        expect(sent[dropdowns[0].key]).toBe('');
        expect(sent[dropdowns[1].key]).toBe(dropdowns[1].options![1]);
      }));

      it(`${OfferingType[type]}: reopening after an update shows the saved values in the form and on the detail view`, fakeAsync(() => {
        // Stands in for the API: GET returns whatever the last PUT stored.
        let stored = fullRecord(type);
        service.getOfferingDetail.and.callFake(() => of(stored));
        service.updateOfferingDetail.and.callFake((_t, _id, body) => {
          stored = body[wrapper];
          return of('');
        });
        const chip = buildOfferingDetailView(type, stored).chips[0];
        const field = dropdowns.find((f) => f.options![1] === chip)!;

        edit(type);
        component.onSuggestSelected(component.genericPath(field.key), field.options![2] ?? field.options![0]);
        component.onSave();
        tick();
        fixture.destroy();

        edit(type);
        component.setSection('details');
        fixture.detectChanges();
        const saved = field.options![2] ?? field.options![0];
        expect(dropdownInput(type, field.key).value).toBe(saved);
        expect(buildOfferingDetailView(type, stored).chips).toContain(saved);
      }));

      it(`${OfferingType[type]}: a failed detail load blocks the update`, fakeAsync(() => {
        service.getOfferingDetail.and.returnValue(throwError(() => ({ status: 500 })));
        edit(type);
        component.onSave();
        tick();
        expect(component.errorMessage).toContain('Could not load the existing details');
        expect(service.updateOfferingDetail).not.toHaveBeenCalled();
        expect(service.saveOfferingDetail).not.toHaveBeenCalled();
      }));
    });

    it('lists every option for a stored value (even free text), and filters while typing', () => {
      service.getOfferingDetail.and.returnValue(of({ ...CASES[2].detail, spiceLevel: 'Extra mild' }));
      edit(OfferingType.MenuItem);
      const levels = component.opts.menuItem.spiceLevel;
      const path = 'menuItemForm.spiceLevel';
      expect(component.getFilteredOptions(path, levels)).toEqual([...levels]);
      component.onSuggestInput(path, 'spi');
      expect(component.getFilteredOptions(path, levels)).toEqual(['Spicy', 'Extra Spicy']);
      component.onSuggestSelected(path, 'Spicy');
      expect(component.getFilteredOptions(path, levels)).toEqual([...levels]);
    });

    it('hands the stored creation date back on update', fakeAsync(() => {
      service.getOfferingDetail.and.returnValue(of(CASES[0].detail));
      edit(OfferingType.Course);
      component.offering!.createdAt = '2026-09-13T06:33:20.753174';
      component.onSave();
      tick();
      const sent = service.updateOfferingDetail.calls.mostRecent().args[2].businessOffering;
      expect(sent.createdAt).toBe('2026-09-13T06:33:20.753174');
    }));

    it('explains that a type without an update endpoint cannot be saved and never calls the API', fakeAsync(() => {
      edit(OfferingType.Product);
      expect(el().textContent).toContain("Editing this offering type isn't supported yet");
      component.setSection('image');
      fixture.detectChanges();
      expect(footerButton().disabled).toBeTrue();

      component.onSave();
      tick();
      expect(service.saveOfferingDetail).not.toHaveBeenCalled();
      expect(service.updateOfferingDetail).not.toHaveBeenCalled();
    }));

    it('does not show the form until the stored details have loaded', () => {
      const pending = new Subject<any>();
      service.getOfferingDetail.and.returnValue(pending);
      edit(OfferingType.Course);
      expect(component.loading).toBeTrue();
      expect(nameInput()).toBeNull();

      pending.next(CASES[0].detail);
      fixture.detectChanges();
      expect(component.loading).toBeFalse();
      expect(nameInput().value).toBe('Existing');
    });

    it('refuses to save when the stored details failed to load', fakeAsync(() => {
      service.getOfferingDetail.and.returnValue(throwError(() => ({ status: 500 })));
      edit(OfferingType.Course);
      component.onSave();
      tick();
      expect(component.errorMessage).toContain('Could not load the existing details');
      expect(service.updateOfferingDetail).not.toHaveBeenCalled();
    }));

    it('still saves when no detail record exists yet (404)', fakeAsync(() => {
      service.getOfferingDetail.and.returnValue(throwError(() => ({ status: 404 })));
      edit(OfferingType.Course);
      component.onSave();
      tick();
      expect(service.updateOfferingDetail).toHaveBeenCalledTimes(1);
    }));

    it('Membership Plan without a detail record: sends the real offering id and reports a failed update', fakeAsync(() => {
      service.getOfferingDetail.and.returnValue(throwError(() => ({ status: 404 })));
      service.updateOfferingDetail.and.returnValue(throwError(() => ({ status: 500 })));
      const saved = spyOn(component.saved, 'emit');
      edit(OfferingType.MembershipPlan);
      component.onSave();
      tick();

      const [type, id, body] = service.updateOfferingDetail.calls.mostRecent().args;
      expect(type).toBe(OfferingType.MembershipPlan);
      expect(id).toBe(component.offering!.id);
      expect(body.businessOffering.id).toBe(id);
      expect(body['businessOfferingMembershipPlan'].businessOfferingId).toBe(id);
      // No stored record, so there is no detail id to send.
      expect(body['businessOfferingMembershipPlan'].id).toBe(0);
      expect(service.saveOfferingDetail).not.toHaveBeenCalled();
      expect(component.errorMessage).toContain('Failed to save offering');
      expect(component.saving).toBeFalse();
      expect(saved).not.toHaveBeenCalled();
    }));
  });
});
