import { convertToParamMap } from '@angular/router';
import { BusinessOfferingDetailComponent } from './business-offering-detail/business-offering-detail.component';
import { BusinessProductDetailComponent } from './business-product-detail/business-product-detail.component';
import { BusinessServiceDetailComponent } from './business-service-detail/business-service-detail.component';
import { BusinessProfileComponent } from './business-profile/business-profile.component';

/**
 * The four Enquiry entry points, run on plain component state: what subject
 * (and so which BusinessOffering id) each hands to BusinessLeadDialogService,
 * and that a missing parent id is shown to the user instead of sent.
 */
describe('Enquiry entry points: offeringId = id of the viewed / clicked item', () => {
  function deps(result = { opened: true, error: '' }) {
    const leadDialog = jasmine.createSpyObj('BusinessLeadDialogService', ['openEnquiry']);
    leadDialog.openEnquiry.and.returnValue(result);
    return {
      leadDialog,
      snackBar: jasmine.createSpyObj('MatSnackBar', ['open']),
      tracker: jasmine.createSpyObj('BusinessAnalyticsTracker', ['trackOffering', 'trackBusiness']),
    };
  }

  function make<T extends object>(type: { prototype: T }, state: Record<string, unknown>): T {
    return Object.assign(Object.create(type.prototype), state);
  }

  it('offering detail page: URL :id 248 checked against the loaded offering 248', () => {
    const d = deps();
    const page = make(BusinessOfferingDetailComponent, {
      ...d,
      isOwner: false,
      businessName: 'HARNAM EDUZONE',
      offering: { id: 248, businessId: 160, name: 'Spoken English Classes' },
      route: {
        snapshot: {
          paramMap: convertToParamMap({
            city: 'bangalore',
            businessSlug: 'harnam-eduzone-whitefield-6f4386e3-bd95-40a0-b822-bc13bd2d4c0d',
            offeringSlug: 'spoken-english-classes',
            id: '248',
          }),
        },
      },
    });
    page.openEnquiry();
    const [subject, data] = d.leadDialog.openEnquiry.calls.mostRecent().args;
    expect(subject).toEqual({
      kind: 'offering',
      record: jasmine.objectContaining({ id: 248 }),
      routeId: 248,
    });
    expect(data).toEqual({
      businessId: 160,
      businessName: 'HARNAM EDUZONE',
      offeringName: 'Spoken English Classes',
    });
    expect(d.snackBar.open).not.toHaveBeenCalled();
  });

  it('product detail page .../product/example-product/300: product 300 with URL id 300', () => {
    const d = deps();
    const product = { id: 300, businessId: 156, name: 'Example Product' };
    const page = make(BusinessProductDetailComponent, {
      ...d,
      isOwner: false,
      businessName: 'Shop',
      product,
      params: convertToParamMap({ city: 'bangalore', businessSlug: 'shop-x', offeringSlug: 'example-product', productId: '300' }),
    });
    page.openEnquiry();
    const [subject, data] = d.leadDialog.openEnquiry.calls.mostRecent().args;
    expect(subject).toEqual({ kind: 'product', record: product, routeId: 300 });
    expect(data).toEqual({ businessId: 156, businessName: 'Shop', offeringName: 'Example Product' });
  });

  it('service detail page .../service/example-service/182: service 182 with URL id 182', () => {
    const d = deps();
    const service = { id: 182, businessId: 188, serviceName: 'Example Service' };
    const page = make(BusinessServiceDetailComponent, {
      ...d,
      isOwner: false,
      businessName: 'Alphazed',
      service,
      params: convertToParamMap({ city: 'bangalore', businessSlug: 'alphazed-x', offeringSlug: 'example-service', serviceId: '182' }),
    });
    page.openEnquiry();
    const [subject, data] = d.leadDialog.openEnquiry.calls.mostRecent().args;
    expect(subject).toEqual({ kind: 'service', record: service, routeId: 182 });
    expect(data.offeringName).toBe('Example Service');
  });

  it('shows the reason when the URL and the loaded record disagree', () => {
    const d = deps({ opened: false, error: "We couldn't identify this service. Please reload the page and try again." });
    const page = make(BusinessServiceDetailComponent, {
      ...d,
      isOwner: false,
      businessName: 'Alphazed',
      service: { id: 183, businessId: 188, serviceName: 'Other' },
      params: convertToParamMap({ serviceId: '182' }),
    });
    page.openEnquiry();
    expect(d.snackBar.open).toHaveBeenCalledWith(
      "We couldn't identify this service. Please reload the page and try again.",
      'Close',
      jasmine.any(Object),
    );
  });

  describe('business profile cards', () => {
    function profile(d: ReturnType<typeof deps>) {
      const page = make(BusinessProfileComponent, {
        ...d,
        business: { id: 160, businessName: 'HARNAM EDUZONE' },
        offerings: [{ id: 248, businessId: 160, name: 'Spoken English Classes' }],
        rawProducts: [{ id: 300, businessId: 160, name: 'Book' }],
        rawServices: [{ id: 182, businessId: 160, serviceName: 'Tutoring' }],
        trackBusiness: () => {},
      }) as any;
      // isOwner is a getter on the profile; a visitor is not the owner.
      Object.defineProperty(page, 'isOwner', { value: false });
      return page;
    }

    it('generic offering card: the BusinessOffering record (id 248)', () => {
      const d = deps();
      profile(d).inquireAbout({ kind: 'offering', refId: 248, name: 'Spoken English Classes' });
      const [subject] = d.leadDialog.openEnquiry.calls.mostRecent().args;
      expect(subject).toEqual({ kind: 'offering', record: jasmine.objectContaining({ id: 248 }) });
    });

    it('product / service cards: the product / service record, matched by its own id', () => {
      const d = deps();
      const p = profile(d);
      p.inquireAbout({ kind: 'product', refId: 300, name: 'Book' });
      expect(d.leadDialog.openEnquiry.calls.mostRecent().args[0]).toEqual({
        kind: 'product',
        record: jasmine.objectContaining({ id: 300 }),
      });
      p.inquireAbout({ kind: 'service', refId: 182, name: 'Tutoring' });
      expect(d.leadDialog.openEnquiry.calls.mostRecent().args[0]).toEqual({
        kind: 'service',
        record: jasmine.objectContaining({ id: 182 }),
      });
    });
  });
});
