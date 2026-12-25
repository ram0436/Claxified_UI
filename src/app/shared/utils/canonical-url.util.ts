import { CATEGORY_ID_TO_SLUG, categorySlugFromName } from './post-url.util';
import { slugify } from '../../modules/business/utils/business-url.util';

/** The one public origin used in canonical URLs, whatever host serves the app. */
export const SITE_ORIGIN = 'https://claxified.com';

const SITE_HOSTS = ['claxified.com', 'www.claxified.com'];
const GUID_AT_END =
  /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * An app path or a Claxified URL as a canonical URL: https, no "www", no
 * query string, fragment or trailing slash. Null for any other host
 * (localhost, the API host, ...) and for invalid values.
 */
export function toCanonicalUrl(value: string | null | undefined): string | null {
  const v = (value || '').trim();
  if (!v) return null;
  const isPath = v.startsWith('/') && !v.startsWith('//');
  let url: URL;
  try {
    url = isPath ? new URL(v, SITE_ORIGIN) : new URL(v);
  } catch {
    return null;
  }
  if (!/^https?:$/.test(url.protocol) || !SITE_HOSTS.includes(url.hostname)) {
    return null;
  }
  return SITE_ORIGIN + (url.pathname.replace(/\/+$/, '') || '/');
}

/**
 * The canonical URL of a detail page. The SEO record's URL is used when it
 * opens this very page. When it does not (wrong route, other record, foreign
 * host, spaces in the path) the page's own URL is used instead.
 */
export function chooseCanonicalUrl(
  recordUrl: string | null | undefined,
  pageUrl: string | null | undefined,
): string | null {
  const own = toCanonicalUrl(pageUrl);
  const record = toCanonicalUrl(recordUrl);
  if (!record || /\s/.test(segmentsOf(record).join('/'))) return own;
  if (!own) return record;
  return isSamePage(record, own) ? record : own;
}

function segmentsOf(url: string): string[] {
  return new URL(url).pathname
    .split('/')
    .filter(Boolean)
    .map((segment) => {
      try {
        return decodeURIComponent(segment);
      } catch {
        return segment;
      }
    });
}

/**
 * Compares what identifies the page. Names and cities are only descriptive:
 *   /classified-ads/{category}/{city}/{title}-{guid}
 *   /business/{city}/{name}-{guid}[/{kind}/{offering-name}/{id}]
 * Everything else (events, news) must be equal.
 */
function isSamePage(a: string, b: string): boolean {
  const x = segmentsOf(a);
  const y = segmentsOf(b);
  if (x.length !== y.length || x[0] !== y[0]) return false;
  const guid = (s: string) => (s.match(GUID_AT_END)?.[0] || s).toLowerCase();

  if (x[0] === 'classified-ads' && x.length === 4) {
    return slugify(x[1]) === slugify(y[1]) && guid(x[3]) === guid(y[3]);
  }
  if (x[0] === 'business' && (x.length === 3 || x.length === 6)) {
    return guid(x[2]) === guid(y[2]) && x[3] === y[3] && x[5] === y[5];
  }
  return x.every((segment, i) => segment === y[i]);
}

const STATIC_PAGES = [
  '/',
  '/business',
  '/business/directories',
  '/classified-ads',
  '/events',
  '/events/all',
  '/events/categories',
  '/help',
  '/news',
  '/news/categories',
  '/news/editors-picks',
  '/news/headlines',
  '/vacancy-opening',
];

/**
 * Canonical URL of a page that is fully described by its path, or null.
 * Null covers detail and search pages (they set their own once the record,
 * location or category is known) and private pages, forms and unknown URLs.
 */
export function staticPageCanonicalUrl(path: string): string | null {
  const clean = path.split(/[?#]/)[0].replace(/\/+$/, '') || '/';
  if (STATIC_PAGES.includes(clean)) return toCanonicalUrl(clean);
  if (/^(\/business)?\/page\/[^/]+$/.test(clean)) return toCanonicalUrl(clean);

  // Ad listings are reachable as /Jobs/view-posts and /jobs/view-posts.
  const listing = clean.match(/^\/classified-ads\/([^/]+)\/view-posts$/);
  if (listing) {
    const slug = categorySlugFromName(decodeSegment(listing[1]));
    if (Object.values(CATEGORY_ID_TO_SLUG).includes(slug)) {
      return toCanonicalUrl(`/classified-ads/${slug}/view-posts`);
    }
  }
  return null;
}

function decodeSegment(segment: string): string {
  try {
    return decodeURIComponent(segment);
  } catch {
    return segment;
  }
}
