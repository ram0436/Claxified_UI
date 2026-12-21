import { convertToParamMap } from '@angular/router';
import { itemIdFromRoute, resolveEnquiryOfferingId } from './business-enquiry';

const BUSINESS_SLUG = 'harnam-eduzone-whitefield-6f4386e3-bd95-40a0-b822-bc13bd2d4c0d';

describe('business-enquiry: offeringId = id of the viewed / clicked item', () => {
  describe('itemIdFromRoute', () => {
    it('offering: :id of .../offering/spoken-english-classes/248', () => {
      const params = convertToParamMap({
        city: 'bangalore',
        businessSlug: BUSINESS_SLUG,
        offeringSlug: 'spoken-english-classes',
        id: '248',
      });
      expect(itemIdFromRoute('offering', params)).toBe(248);
    });

    it('product: :productId of .../product/example-product/300', () => {
      const params = convertToParamMap({
        city: 'bangalore',
        businessSlug: BUSINESS_SLUG,
        offeringSlug: 'example-product',
        productId: '300',
      });
      expect(itemIdFromRoute('product', params)).toBe(300);
    });

    it('service: :serviceId of .../service/example-service/182', () => {
      const params = convertToParamMap({
        city: 'bangalore',
        businessSlug: BUSINESS_SLUG,
        offeringSlug: 'example-service',
        serviceId: '182',
      });
      expect(itemIdFromRoute('service', params)).toBe(182);
    });

    it('legacy URLs: /business/offering/:id, /product/:productId, /service/:serviceId', () => {
      expect(itemIdFromRoute('offering', convertToParamMap({ id: '248' }))).toBe(248);
      expect(itemIdFromRoute('product', convertToParamMap({ productId: '300' }))).toBe(300);
      expect(itemIdFromRoute('service', convertToParamMap({ serviceId: '182' }))).toBe(182);
    });

    it('reads only the parameter of its own page type, never the slug', () => {
      expect(itemIdFromRoute('product', convertToParamMap({ id: '248' }))).toBeNull();
      expect(itemIdFromRoute('offering', convertToParamMap({ productId: '300' }))).toBeNull();
      expect(itemIdFromRoute('service', convertToParamMap({ offeringSlug: '182' }))).toBeNull();
    });

    it('rejects ids that are not positive whole numbers', () => {
      for (const id of ['', 'abc', '0', '-3', '24.8', '248abc']) {
        expect(itemIdFromRoute('offering', convertToParamMap({ id }))).withContext(id).toBeNull();
      }
      expect(itemIdFromRoute('product', null)).toBeNull();
    });
  });

  describe('resolveEnquiryOfferingId', () => {
    it('business (Contact Us): no item', () => {
      expect(resolveEnquiryOfferingId({ kind: 'business' })).toEqual({ ok: true, offeringId: null });
    });

    it('offering 248, product 300, service 182: their own ids, matched against the URL', () => {
      expect(
        resolveEnquiryOfferingId({ kind: 'offering', record: { id: 248 }, routeId: 248 }),
      ).toEqual({ ok: true, offeringId: 248 });
      expect(
        resolveEnquiryOfferingId({ kind: 'product', record: { id: 300, name: 'Example' }, routeId: 300 }),
      ).toEqual({ ok: true, offeringId: 300 });
      expect(
        resolveEnquiryOfferingId({ kind: 'service', record: { id: 182, serviceName: 'Example' }, routeId: 182 }),
      ).toEqual({ ok: true, offeringId: 182 });
    });

    it('cards (no URL id): the record id', () => {
      expect(resolveEnquiryOfferingId({ kind: 'product', record: { id: 300 } })).toEqual({
        ok: true,
        offeringId: 300,
      });
    });

    it('does not need a parent businessOfferingId', () => {
      expect(
        resolveEnquiryOfferingId({ kind: 'service', record: { id: 182, businessOfferingId: null } }),
      ).toEqual({ ok: true, offeringId: 182 });
    });

    it('refuses a URL / record mismatch instead of sending either id', () => {
      for (const kind of ['offering', 'product', 'service'] as const) {
        const r = resolveEnquiryOfferingId({ kind, record: { id: 301 }, routeId: 300 });
        expect(r.ok).withContext(kind).toBeFalse();
        if (!r.ok) {
          expect(r.message).toContain(kind);
          expect(r.detail).toContain('300');
          expect(r.detail).toContain('301');
        }
      }
    });

    it('refuses a record without a valid id (never sends 0)', () => {
      for (const record of [null, {}, { id: 0 }, { id: -1 }, { id: 'x' }]) {
        expect(resolveEnquiryOfferingId({ kind: 'product', record }).ok)
          .withContext(JSON.stringify(record))
          .toBeFalse();
      }
    });
  });
});
