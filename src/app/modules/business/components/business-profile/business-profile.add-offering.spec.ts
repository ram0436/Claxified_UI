import { BusinessProfileComponent } from './business-profile.component';
import { OfferingType } from '../../enum/business-offering.enum';
import { OFFERING_TYPE_OPTIONS } from '../../model/Business';

/**
 * The "Add Offering" menu routing and the list trackBy helpers, run against
 * plain component state: Product and Service open their own panels, every
 * other offering type opens the generic offering panel preset to that type.
 */
describe('BusinessProfileComponent add offering menu', () => {
  function make(): BusinessProfileComponent {
    return Object.assign(Object.create(BusinessProfileComponent.prototype), {
      OfferingType,
      addOfferingMenuOpen: true,
      addProductPanelOpen: false,
      addServicePanelOpen: false,
      addOfferingPanelOpen: false,
      addOfferingPresetType: null,
      editingProduct: { id: 1 },
      editingService: { id: 2 },
      editingOffering: { id: 3 },
    });
  }

  it('Product opens the product panel only', () => {
    const p = make();
    const event = jasmine.createSpyObj<Event>('Event', ['stopPropagation']);
    p.selectAddOfferingType(OfferingType.Product, event);
    expect(event.stopPropagation).toHaveBeenCalled();
    expect(p.addOfferingMenuOpen).toBeFalse();
    expect(p.addProductPanelOpen).toBeTrue();
    expect(p.editingProduct).toBeNull();
    expect(p.addServicePanelOpen).toBeFalse();
    expect(p.addOfferingPanelOpen).toBeFalse();
  });

  it('Service opens the service panel only', () => {
    const p = make();
    p.selectAddOfferingType(OfferingType.Service);
    expect(p.addServicePanelOpen).toBeTrue();
    expect(p.editingService).toBeNull();
    expect(p.addProductPanelOpen).toBeFalse();
    expect(p.addOfferingPanelOpen).toBeFalse();
  });

  const generic = Object.values(OfferingType).filter(
    (v): v is OfferingType =>
      typeof v === 'number' && v !== OfferingType.Product && v !== OfferingType.Service,
  );

  it('covers all nine non Product/Service types', () => {
    expect(generic.length).toBe(9);
  });

  generic.forEach((type) => {
    it(`${OfferingType[type]} (${type}) opens the offering panel preset to that type`, () => {
      const p = make();
      p.selectAddOfferingType(type);
      expect(p.addOfferingPanelOpen).toBeTrue();
      expect(p.addOfferingPresetType).toBe(type);
      expect(p.editingOffering).toBeNull();
      expect(p.addProductPanelOpen).toBeFalse();
      expect(p.addServicePanelOpen).toBeFalse();
    });
  });

  it('closing the offering panel clears the preset and edit state', () => {
    const p = make();
    p.selectAddOfferingType(OfferingType.Event);
    p.closeAddOfferingPanel();
    expect(p.addOfferingPanelOpen).toBeFalse();
    expect(p.addOfferingPresetType).toBeNull();
    expect(p.editingOffering).toBeNull();
  });

  describe('offering type badge', () => {
    // Healthcare (category 12) as returned by GET Business/offeringType
    const withHealthcareTypes = () =>
      Object.assign(make(), {
        availableOfferingTypes: [
          { value: 1, name: 'Product' },
          { value: 2, name: 'Service' },
          { value: 4, name: 'MedicalService' },
          { value: 9, name: 'Event' },
        ],
      });

    it('keeps the API name for types configured for the category', () => {
      const p = withHealthcareTypes();
      expect(p.getOfferingTypeLabel(4)).toBe('MedicalService');
      expect(p.getOfferingTypeLabel(9)).toBe('Event');
    });

    it('resolves types that are not configured for the category', () => {
      const p = withHealthcareTypes();
      expect(p.getOfferingTypeLabel(OfferingType.Course)).toBe('Course');
      expect(p.getOfferingTypeLabel(OfferingType.MembershipPlan)).toBe('Membership / Plan');
    });

    it('never falls back to "Offering" for any known type, number or numeric string', () => {
      const p = Object.assign(make(), { availableOfferingTypes: [] });
      [...generic, OfferingType.Product, OfferingType.Service].forEach((t) => {
        expect(p.getOfferingTypeLabel(t)).withContext(OfferingType[t]).not.toBe('Offering');
        expect(p.getOfferingTypeLabel(String(t) as any)).toBe(p.getOfferingTypeLabel(t));
      });
    });

    it('only knows the types in the backend OfferingType enum (Swagger: 1-11)', () => {
      expect(OFFERING_TYPE_OPTIONS.map((o) => Number(o.value)).sort((a, b) => a - b)).toEqual([
        1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11,
      ]);
    });

    it('stays generic when the type is missing or unknown', () => {
      const p = withHealthcareTypes();
      [null, undefined, 0, 99].forEach((t) =>
        expect(p.getOfferingTypeLabel(t as any)).toBe('Offering'),
      );
    });
  });

  it('tracks getter-built lists by a stable key', () => {
    const p = make();
    expect(p.trackByLabel(0, { label: 'Mobile' })).toBe('Mobile');
    expect(p.trackByTabValue(0, { value: 'all' })).toBe('all');
    expect(p.trackByTabValue(3, { value: OfferingType.Event })).toBe(OfferingType.Event);
  });
});
