import { convertToParamMap } from '@angular/router';
import { of, throwError } from 'rxjs';

import { BusinessOfferingDetailComponent } from './business-offering-detail.component';
import { OfferingType } from '../../enum/business-offering.enum';

/** Router state can predate an edit (reload, back / forward). */
describe('BusinessOfferingDetailComponent with router state', () => {
  const stale = { id: 31, businessId: 83, subCategoryId: 391, offeringType: OfferingType.Event, name: 'Old name', price: 1 };
  let api: any;

  function open(): BusinessOfferingDetailComponent {
    history.replaceState({ offering: stale }, '');
    const noop = () => {};
    const c = new BusinessOfferingDetailComponent(
      { snapshot: { paramMap: convertToParamMap({ id: '31' }) } } as any,
      {} as any,
      api,
      {} as any,
      { load: noop } as any,
      { trackOffering: noop } as any,
      { resolveBusiness: () => of(null), apply: noop, reset: noop, findOfferingById: () => of(null) } as any,
      {} as any,
      {} as any,
    );
    c.ngOnInit();
    return c;
  }

  beforeEach(() => {
    api = {
      getBusinessOfferingsByBusinessId: jasmine
        .createSpy()
        .and.returnValue(of([{ ...stale, id: 30 }, { ...stale, name: 'New name', price: 2 }])),
      getOfferingDetail: jasmine.createSpy().and.returnValue(of({ id: 7, eventType: 'Seminar' })),
    };
  });
  afterEach(() => history.replaceState(null, ''));

  it('shows the stored record, type and dropdown value rather than the old state', () => {
    const c = open();
    expect(api.getBusinessOfferingsByBusinessId).toHaveBeenCalledOnceWith(83, 391, OfferingType.Event);
    expect(c.offering!.name).toBe('New name');
    expect(c.offering!.price).toBe(2);
    expect(c.typeLabel).toBe('Event');
    expect(c.view.chips).toEqual(['Seminar']);
  });

  it('falls back to the state when the record cannot be read', () => {
    api.getBusinessOfferingsByBusinessId.and.returnValue(throwError(() => new Error('500')));
    const c = open();
    expect(c.offering!.name).toBe('Old name');
    expect(c.loading).toBeFalse();
  });
});
