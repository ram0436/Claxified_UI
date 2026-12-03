import {
  buildOfferingCommands,
  buildOfferingPath,
  extractUniqueSlug,
  legacyOfferingCommands,
  offeringNameSlug,
} from './business-url.util';

describe('business offering URLs', () => {
  const GUID = '3bfbad28-331f-44a7-9fd3-71f7aef3d521';
  const business = {
    tabRefGUID: GUID,
    businessName: 'Alphazed Digital Marketing',
    businessAddressDto: { city: 'Bangalore', area: 'Whitefield' },
  };

  it('builds the SEO URL for services and products', () => {
    expect(buildOfferingPath(business, 'service', 187, 'Email Marketing')).toBe(
      `/business/bangalore/alphazed-digital-marketing-whitefield-${GUID}/service/email-marketing/187`,
    );
    expect(buildOfferingPath(business, 'product', 42, 'Logo Design Pack')).toBe(
      `/business/bangalore/alphazed-digital-marketing-whitefield-${GUID}/product/logo-design-pack/42`,
    );
  });

  it('keeps the business segment resolvable to the full tabRefGUID', () => {
    const cmds = buildOfferingCommands(business, 'service', 187, 'x')!;
    expect(extractUniqueSlug(cmds[2])).toBe(GUID);
  });

  it('slugifies punctuation, accents, case and ampersands safely', () => {
    expect(offeringNameSlug('  SEO & SMM — Café Package (2026)! ', 'service')).toBe(
      'seo-and-smm-cafe-package-2026',
    );
  });

  it('falls back when optional fields are missing', () => {
    expect(offeringNameSlug('', 'product')).toBe('product');
    expect(offeringNameSlug('!!!', 'service')).toBe('service');
    expect(
      buildOfferingPath({ tabRefGUID: GUID, businessName: 'Acme' }, 'offering', 9, null),
    ).toBe(`/business/india/acme-${GUID}/offering/offering/9`);
  });

  it('returns null without a business GUID or offering id', () => {
    expect(buildOfferingCommands({ businessName: 'Acme' }, 'service', 1, 'x')).toBeNull();
    expect(buildOfferingCommands(business, 'service', '', 'x')).toBeNull();
    expect(buildOfferingCommands(null, 'service', 1, 'x')).toBeNull();
  });

  it('provides the legacy id URL', () => {
    expect(legacyOfferingCommands('service', 187)).toEqual(['/business/service', 187]);
  });
});
