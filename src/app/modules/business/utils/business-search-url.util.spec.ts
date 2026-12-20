import { convertToParamMap, UrlSegment } from '@angular/router';
import {
  assignSegmentRoles,
  buildBusinessSearchUrl,
  businessProfileMatcher,
  businessSearchMatcher,
  looksLikeBusinessSlug,
  parseBusinessSearchUrl,
  serializeBusinessSearchUrl,
  toSearchSlug,
} from './business-search-url.util';

const HEALTHCARE = { id: 12, name: 'Healthcare' };
const MULTI = { id: 392, name: 'Multi-Specialty Hospitals' };
const seg = (...paths: string[]) => paths.map((p) => new UrlSegment(p, {}));

function url(sel: Partial<Parameters<typeof buildBusinessSearchUrl>[0]>): string {
  return serializeBusinessSearchUrl(
    buildBusinessSearchUrl({
      query: '',
      cityName: null,
      nearbyName: null,
      category: null,
      subCategory: null,
      ...sel,
    }),
  );
}

describe('business-search-url.util', () => {
  describe('toSearchSlug', () => {
    it('lower-cases, trims and hyphenates names', () => {
      expect(toSearchSlug('Bangalore')).toBe('bangalore');
      expect(toSearchSlug('  Whitefield ')).toBe('whitefield');
      expect(toSearchSlug('Multi Speciality Hospitals')).toBe('multi-speciality-hospitals');
      expect(toSearchSlug('Multi--Specialty / Hospitals!!')).toBe('multi-specialty-hospitals');
      expect(toSearchSlug('Food & Restaurants')).toBe('food-and-restaurants');
      expect(toSearchSlug(null)).toBe('');
      expect(toSearchSlug('   ')).toBe('');
    });
  });

  describe('buildBusinessSearchUrl', () => {
    const city = { cityName: 'Bangalore' };
    it('builds every combination in city / nearby / category / subcategory order', () => {
      expect(url(city)).toBe('/business/bangalore');
      expect(url({ ...city, nearbyName: 'Whitefield' })).toBe('/business/bangalore/whitefield');
      expect(url({ ...city, category: HEALTHCARE })).toBe('/business/bangalore/healthcare');
      expect(url({ ...city, nearbyName: 'Whitefield', category: HEALTHCARE })).toBe(
        '/business/bangalore/whitefield/healthcare',
      );
      expect(url({ ...city, category: HEALTHCARE, subCategory: MULTI })).toBe(
        '/business/bangalore/healthcare/multi-specialty-hospitals',
      );
      expect(
        url({ ...city, nearbyName: 'Whitefield', category: HEALTHCARE, subCategory: MULTI }),
      ).toBe('/business/bangalore/whitefield/healthcare/multi-specialty-hospitals');
    });

    it('never creates empty segments and keeps the search text in ?q=', () => {
      const built = url({ ...city, nearbyName: '  ', category: HEALTHCARE, query: ' dentist ' });
      expect(built).toBe('/business/bangalore/healthcare?q=dentist');
      expect(built).not.toContain('//');
    });

    it('skips a subcategory without its category and a nearby equal to the city', () => {
      expect(url({ ...city, subCategory: MULTI })).toBe('/business/bangalore');
      expect(url({ ...city, nearbyName: 'Bangalore' })).toBe('/business/bangalore');
    });

    it('falls back to /business with query parameters when there is no city', () => {
      expect(url({})).toBe('/business');
      expect(url({ query: 'cbc', category: HEALTHCARE, subCategory: MULTI })).toBe(
        '/business?category=healthcare&q=cbc&subcategory=multi-specialty-hospitals',
      );
    });
  });

  describe('route matchers', () => {
    const GUID = '3bfbad28-331f-44a7-9fd3-71f7aef3d521';

    it('recognises business profile slugs only', () => {
      expect(looksLikeBusinessSlug(`alphazed-digital-marketing-whitefield-${GUID}`)).toBeTrue();
      expect(looksLikeBusinessSlug('alphazed-whitefield-3bfbad28')).toBeTrue();
      expect(looksLikeBusinessSlug('whitefield')).toBeFalse();
      expect(looksLikeBusinessSlug('healthcare')).toBeFalse();
      expect(looksLikeBusinessSlug('old-facade')).toBeFalse();
    });

    it('sends /business/{city}/{business-slug} to the profile', () => {
      const r = businessProfileMatcher(seg('bangalore', `alphazed-whitefield-${GUID}`));
      expect(r?.posParams?.['city'].path).toBe('bangalore');
      expect(r?.posParams?.['businessSlug'].path).toBe(`alphazed-whitefield-${GUID}`);
      expect(businessProfileMatcher(seg('bangalore', 'whitefield'))).toBeNull();
    });

    it('matches /business and 1-4 slug segments for search', () => {
      expect(businessSearchMatcher([])).toEqual({ consumed: [] });
      for (const parts of [
        ['bangalore'],
        ['bangalore', 'whitefield'],
        ['bangalore', 'healthcare'],
        ['bangalore', 'whitefield', 'healthcare'],
        ['bangalore', 'healthcare', 'multi-specialty-hospitals'],
        ['bangalore', 'whitefield', 'healthcare', 'multi-specialty-hospitals'],
      ]) {
        const r = businessSearchMatcher(seg(...parts));
        expect(r?.consumed.length).withContext(parts.join('/')).toBe(parts.length);
        expect(r?.posParams?.['searchPath'].path).toBe(parts.join('/'));
      }
    });

    it('leaves other business routes and profile URLs alone', () => {
      expect(businessSearchMatcher(seg('a', 'b', 'c', 'd', 'e'))).toBeNull();
      expect(businessSearchMatcher(seg('profile'))).toBeNull();
      expect(businessSearchMatcher(seg('product'))).toBeNull();
      expect(businessSearchMatcher(seg('bangalore', `x-${GUID}`))).toBeNull();
      expect(businessSearchMatcher(seg('bangalore', 'bad segment'))).toBeNull();
    });
  });

  describe('parseBusinessSearchUrl', () => {
    it('reads path segments and the search text', () => {
      const p = parseBusinessSearchUrl(
        'Bangalore/whitefield',
        convertToParamMap({ q: ' dentist ', category: 'ignored' }),
      );
      expect(p.segments).toEqual(['bangalore', 'whitefield']);
      expect(p.query).toBe('dentist');
      expect(p.categorySlug).toBe(''); // only used without a city
    });

    it('reads category query parameters when there is no city', () => {
      const p = parseBusinessSearchUrl(null, convertToParamMap({ category: 'healthcare', subcategory: 'dentists' }));
      expect(p.segments).toEqual([]);
      expect(p.categorySlug).toBe('healthcare');
      expect(p.subCategorySlug).toBe('dentists');
    });
  });

  describe('assignSegmentRoles', () => {
    const isCategory = (s: string) => s === 'healthcare';
    const isSub = (sub: string, cat: string) => cat === 'healthcare' && sub === 'multi-specialty-hospitals';

    it('resolves 1, 2 and 3 segments after the city', () => {
      expect(assignSegmentRoles(['whitefield'], isCategory, isSub)).toEqual({
        nearbySlug: 'whitefield',
        categorySlug: '',
        subCategorySlug: '',
      });
      expect(assignSegmentRoles(['healthcare'], isCategory, isSub).categorySlug).toBe('healthcare');
      expect(assignSegmentRoles(['healthcare', 'multi-specialty-hospitals'], isCategory, isSub)).toEqual({
        nearbySlug: '',
        categorySlug: 'healthcare',
        subCategorySlug: 'multi-specialty-hospitals',
      });
      expect(assignSegmentRoles(['whitefield', 'healthcare'], isCategory, isSub)).toEqual({
        nearbySlug: 'whitefield',
        categorySlug: 'healthcare',
        subCategorySlug: '',
      });
      expect(
        assignSegmentRoles(['whitefield', 'healthcare', 'multi-specialty-hospitals'], isCategory, isSub),
      ).toEqual({
        nearbySlug: 'whitefield',
        categorySlug: 'healthcare',
        subCategorySlug: 'multi-specialty-hospitals',
      });
    });
  });
});
