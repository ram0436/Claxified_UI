import { externalUrl } from 'src/app/shared/utils/external-url.util';
import { googleMapsUrl } from './google-maps-url.util';
import { yearsInBusinessLabel } from './years-in-business.util';

describe('externalUrl', () => {
  it('keeps web links and completes links typed without a scheme', () => {
    expect(externalUrl(' https://x.com/shop ')).toBe('https://x.com/shop');
    expect(externalUrl('http://shop.in')).toBe('http://shop.in');
    expect(externalUrl('www.facebook.com/shop')).toBe('https://www.facebook.com/shop');
    expect(externalUrl('//instagram.com/shop')).toBe('https://instagram.com/shop');
  });

  it('rejects everything that is not a web link', () => {
    for (const raw of [null, undefined, '', ' ', 'LINK', '@shop', 'a@b.com', 'my shop',
      'javascript:alert(1)', 'data:text/html,x', 'https://']) {
      expect(externalUrl(raw)).withContext(String(raw)).toBe('');
    }
  });
});

describe('googleMapsUrl', () => {
  const savedUrl = 'https://www.google.com/maps/place/Shop';

  it('prefers the Google place, then the saved Google link', () => {
    const placeUrl = 'https://maps.google.com/?cid=1';
    expect(googleMapsUrl({ placeUrl, savedUrl, name: 'Shop' })).toBe(placeUrl);
    expect(googleMapsUrl({ savedUrl, name: 'Shop' })).toBe(savedUrl);
    expect(googleMapsUrl({ savedUrl: 'maps.app.goo.gl/x' })).toBe('https://maps.app.goo.gl/x');
    expect(googleMapsUrl({ savedUrl: 'https://maps.google.co.in/x' })).toBe('https://maps.google.co.in/x');
  });

  it('searches for the name and address when there is no Google link', () => {
    const search = 'https://www.google.com/maps/search/?api=1&query=A%20%26%20B%2C%20Pune';
    expect(googleMapsUrl({ name: 'A & B', address: 'Pune' })).toBe(search);
    expect(googleMapsUrl({ savedUrl: 'https://example.com', name: 'A & B', address: 'Pune' })).toBe(search);
    expect(googleMapsUrl({})).toBe('');
  });
});

describe('yearsInBusinessLabel', () => {
  it('uses the singular only for one year', () => {
    expect(yearsInBusinessLabel(2026, 2026)).toBe('1 year in business');
    expect(yearsInBusinessLabel(2025, 2026)).toBe('1 year in business');
    expect(yearsInBusinessLabel(2024, 2026)).toBe('2 years in business');
    expect(yearsInBusinessLabel(2010, 2026)).toBe('16 years in business');
  });
});
