import {
  chooseCanonicalUrl,
  staticPageCanonicalUrl,
  toCanonicalUrl,
} from './canonical-url.util';

const SITE = 'https://claxified.com';
const GUID = '55dad2ed-efea-475c-a4d8-12c157aa3620';
const OTHER = 'c3c90468-4763-408e-8229-f14499c3db44';

describe('canonical URLs', () => {
  it('always use https://claxified.com without www, query, fragment or trailing slash', () => {
    expect(toCanonicalUrl('/news')).toBe(`${SITE}/news`);
    expect(toCanonicalUrl('/')).toBe(`${SITE}/`);
    expect(toCanonicalUrl('https://www.claxified.com/news/?page=2#x')).toBe(`${SITE}/news`);
    expect(toCanonicalUrl('http://claxified.com/news')).toBe(`${SITE}/news`);
  });

  it('are never built for localhost, the API or other hosts', () => {
    for (const v of ['http://localhost:4200/news', 'http://127.0.0.1:8100/news', '//evil.example/x',
      'https://claxified-api.azurewebsites.net/news', 'https://claxified.com.evil.example/', 'nonsense', '', null]) {
      expect(toCanonicalUrl(v)).withContext(String(v)).toBeNull();
    }
  });

  describe('chooseCanonicalUrl', () => {
    const ad = `/classified-ads/gadgets/mysore/iphone-${GUID}`;
    const offering = `/business/bangalore/dreams-realty-${GUID}/offering/brigade-woods/282`;

    it('keeps the SEO record URL when it opens the same page', () => {
      const record = `${SITE}/classified-ads/Gadgets/mysore/iphone-13-${GUID}`;
      expect(chooseCanonicalUrl(record, ad)).toBe(record);
      expect(chooseCanonicalUrl(`https://www.claxified.com/news/article/x`, '/news/article/x')).toBe(
        `${SITE}/news/article/x`,
      );
    });

    it('uses the page URL when the record is missing or opens something else', () => {
      const cases: [string | null, string][] = [
        [null, ad],
        ['http://localhost:4200/x', ad],
        [`${SITE}/classified-ads/CommercialServices/v/t-${GUID}`, `/classified-ads/commercial-services/v/t-${GUID}`],
        [`${SITE}/classified-ads/Gadgets/gautam buddha nagar/iphone-${GUID}`, ad],
        [`${SITE}/classified-ads/Gadgets/mysore/iphone-${OTHER}`, ad],
        [`${SITE}/jobs/some-job`, `/classified-ads/jobs/x/y-${GUID}`],
        [`${SITE}/events/founder-pitches`, '/events/event/founder-pitches'],
        [`${SITE}/news/article/other`, '/news/article/x'],
        [`${SITE}/business/bangalore/dreams-realty-${GUID}/offering/brigade woods/282`, offering],
        [`${SITE}/business/bangalore/dreams-realty-${GUID}/course/brigade-woods/282`, offering],
        [`${SITE}/business/bangalore/dreams-realty-${GUID}/offering/brigade-woods/283`, offering],
        [`${SITE}/business/bangalore/x-${OTHER}`, `/business/bangalore/x-${GUID}`],
      ];
      for (const [record, page] of cases) {
        expect(chooseCanonicalUrl(record, page)).withContext(String(record)).toBe(SITE + page);
      }
    });

    it('is null when neither URL is usable', () => {
      expect(chooseCanonicalUrl(null, null)).toBeNull();
      expect(chooseCanonicalUrl('http://localhost/x', null)).toBeNull();
    });
  });

  describe('staticPageCanonicalUrl', () => {
    it('gives listing and static pages their own URL', () => {
      for (const p of ['/', '/news', '/news/headlines', '/events', '/events/all', '/classified-ads',
        '/business', '/page/terms', '/business/page/about', '/help']) {
        expect(staticPageCanonicalUrl(`${p}?sub=1&type=x`)).withContext(p).toBe(SITE + p);
      }
    });

    it('collapses the spellings of an ad listing onto one URL', () => {
      for (const c of ['Jobs', 'jobs']) {
        expect(staticPageCanonicalUrl(`/classified-ads/${c}/view-posts?sub=18`)).toBe(
          `${SITE}/classified-ads/jobs/view-posts`,
        );
      }
      expect(staticPageCanonicalUrl('/classified-ads/Electronics%20&%20Appliances/view-posts')).toBe(
        `${SITE}/classified-ads/electronics/view-posts`,
      );
      expect(staticPageCanonicalUrl('/classified-ads/unknown/view-posts')).toBeNull();
    });

    it('is null where the path alone does not define the page', () => {
      for (const p of [ad404(), '/events/event/x', '/news/article/x', '/news/categories/x', '/business/bangalore',
        `/business/bangalore/x-${GUID}`, '/my-claxified/dashboard', '/user/account',
        '/classified-ads/jobs/add-post', '/business/profile/edit', '/anything']) {
        expect(staticPageCanonicalUrl(p)).withContext(p).toBeNull();
      }
    });

    function ad404(): string {
      return `/classified-ads/jobs/bangalore/x-${GUID}`;
    }
  });
});
