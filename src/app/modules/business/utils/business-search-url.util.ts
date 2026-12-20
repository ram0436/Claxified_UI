import { UrlMatchResult, UrlSegment } from '@angular/router';
import { isFullGuid, slugify } from './business-url.util';

/**
 * SEO-friendly Business Search URLs.
 *
 *   /business/{city}/{nearby}/{category}/{subcategory}
 *
 * Segments are appended in that order and only when selected, so there is
 * never an empty segment:
 *
 *   /business/bangalore
 *   /business/bangalore/whitefield
 *   /business/bangalore/healthcare
 *   /business/bangalore/whitefield/healthcare
 *   /business/bangalore/healthcare/multi-specialty-hospitals
 *   /business/bangalore/whitefield/healthcare/multi-specialty-hospitals
 *
 * Slugs are made from the names the APIs return (no slug field exists on
 * Common/nearby, Business/business-categories or business-subcategories).
 * IDs never appear in the path; they are resolved back from the names.
 *
 * Without a city there is no valid path (a category in the first segment
 * would read as a city), so the existing /business route is used and the
 * selection travels in query parameters instead:
 *
 *   /business?q=dentist&category=healthcare&subcategory=dentists
 *
 * The search text is never part of the path: it is the `q` query parameter
 * on every form of the URL.
 */

/** Query parameter for the search text. */
export const SEARCH_QUERY_PARAM = 'q';
/** Category / subcategory slugs, used only when there is no city in the path. */
export const CATEGORY_QUERY_PARAM = 'category';
export const SUBCATEGORY_QUERY_PARAM = 'subcategory';

/** Most path segments a search URL can have (city, nearby, category, subcategory). */
export const MAX_SEARCH_SEGMENTS = 4;

/** Position param carrying the whole search path (e.g. "bangalore/whitefield"). */
export const SEARCH_PATH_PARAM = 'searchPath';

/**
 * First segments that belong to other /business routes. A search path never
 * starts with them, so e.g. /business/product (without an id) is not read as
 * a city called "product".
 */
export const RESERVED_FIRST_SEGMENTS: readonly string[] = [
  'directories',
  'profile',
  'product',
  'service',
  'offering',
  'page',
];

const SLUG_SEGMENT = /^[a-z0-9]+(?:-[a-z0-9]+)*$/i;
/** Legacy short profile id: the first 8 hex characters of the tabRefGUID. */
const SHORT_GUID_AT_END = /(?:^|-)[0-9a-f]{8}$/i;
const FULL_GUID_AT_END =
  /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export { slugify };

/** A name turned into a URL segment ('' when nothing usable is left). */
export function toSearchSlug(value: string | null | undefined): string {
  return slugify(value);
}

/**
 * True for the business part of a profile URL,
 * "{business-name}-{area}-{tabRefGUID}" (or a legacy short id), as built by
 * buildBusinessCommands(). Search slugs never end in a GUID.
 */
export function looksLikeBusinessSlug(segment: string | null | undefined): boolean {
  const value = (segment || '').trim();
  if (!value) return false;
  if (isFullGuid(value) || FULL_GUID_AT_END.test(value)) return true;
  // Short form needs a name in front and at least one digit, so ordinary
  // words made of a-f letters ("facade") are not mistaken for an id.
  const short = value.match(SHORT_GUID_AT_END);
  return !!short && value.includes('-') && /\d/.test(short[0]);
}

/**
 * Route matcher for business profiles: /business/{city}/{business-slug}.
 * Only matches when the second segment carries the business id, so search
 * URLs like /business/bangalore/whitefield are left to the search route.
 */
export function businessProfileMatcher(segments: UrlSegment[]): UrlMatchResult | null {
  if (segments.length !== 2) return null;
  const [city, business] = segments;
  if (!looksLikeBusinessSlug(business.path)) return null;
  return { consumed: segments, posParams: { city, businessSlug: business } };
}

/**
 * Route matcher for the Business Search page: /business and
 * /business/{1-4 slug segments}. Declared after the specific routes, so
 * anything they match (profile, offering, directories, page/...) wins.
 */
export function businessSearchMatcher(segments: UrlSegment[]): UrlMatchResult | null {
  if (segments.length > MAX_SEARCH_SEGMENTS) return null;
  if (segments.length === 0) return { consumed: [] };
  const paths = segments.map((s) => s.path);
  if (RESERVED_FIRST_SEGMENTS.includes(paths[0].toLowerCase())) return null;
  if (!paths.every((p) => SLUG_SEGMENT.test(p))) return null;
  if (paths.some((p) => looksLikeBusinessSlug(p))) return null;
  return {
    consumed: segments,
    posParams: {
      [SEARCH_PATH_PARAM]: new UrlSegment(paths.join('/').toLowerCase(), {}),
    },
  };
}

// ---------------------------------------------------------------------------
// Building
// ---------------------------------------------------------------------------

export interface NamedRef {
  id: number;
  name: string;
}

/** What a search URL is built from. */
export interface BusinessSearchSelection {
  query: string;
  cityName: string | null;
  /** Null for a whole-city (or no) location. */
  nearbyName: string | null;
  category: NamedRef | null;
  subCategory: NamedRef | null;
}

export interface BusinessSearchUrl {
  commands: string[];
  queryParams: Record<string, string>;
}

export function buildBusinessSearchUrl(sel: BusinessSearchSelection): BusinessSearchUrl {
  const queryParams: Record<string, string> = {};
  const query = (sel.query || '').trim();
  if (query) queryParams[SEARCH_QUERY_PARAM] = query;

  const city = toSearchSlug(sel.cityName);
  const nearby = toSearchSlug(sel.nearbyName);
  const category = sel.category ? toSearchSlug(sel.category.name) : '';
  // A subcategory only makes sense inside its category.
  const subCategory = category && sel.subCategory ? toSearchSlug(sel.subCategory.name) : '';

  if (!city) {
    if (category) queryParams[CATEGORY_QUERY_PARAM] = category;
    if (subCategory) queryParams[SUBCATEGORY_QUERY_PARAM] = subCategory;
    return { commands: ['/business'], queryParams };
  }

  const commands = ['/business', city];
  if (nearby && nearby !== city) commands.push(nearby);
  if (category) commands.push(category);
  if (subCategory) commands.push(subCategory);
  return { commands, queryParams };
}

/** "/business/bangalore/healthcare?q=x" (keys sorted, for comparisons). */
export function serializeBusinessSearchUrl(url: BusinessSearchUrl): string {
  const path = url.commands.join('/').replace(/\/{2,}/g, '/');
  const qs = Object.keys(url.queryParams)
    .sort()
    .map((k) => `${encodeURIComponent(k)}=${encodeURIComponent(url.queryParams[k])}`)
    .join('&');
  return qs ? `${path}?${qs}` : path;
}

// ---------------------------------------------------------------------------
// Parsing
// ---------------------------------------------------------------------------

/** The slugs read from a search URL, before they are resolved to IDs. */
export interface ParsedBusinessSearchUrl {
  query: string;
  /** Path segments after /business, lower-cased (0-4). */
  segments: string[];
  /** From the query string; only used when there is no city in the path. */
  categorySlug: string;
  subCategorySlug: string;
}

export function parseBusinessSearchUrl(
  searchPath: string | null | undefined,
  params: { get(name: string): string | null },
): ParsedBusinessSearchUrl {
  const segments = (searchPath || '')
    .split('/')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean)
    .slice(0, MAX_SEARCH_SEGMENTS);
  return {
    query: (params.get(SEARCH_QUERY_PARAM) || '').trim(),
    segments,
    categorySlug: segments.length ? '' : toSearchSlug(params.get(CATEGORY_QUERY_PARAM)),
    subCategorySlug: segments.length ? '' : toSearchSlug(params.get(SUBCATEGORY_QUERY_PARAM)),
  };
}

/** Stable key of a parsed URL: equal keys describe the same search. */
export function parsedSearchKey(p: ParsedBusinessSearchUrl): string {
  return [p.segments.join('/'), p.categorySlug, p.subCategorySlug, p.query].join('|');
}

/**
 * How the segments after the city map to nearby / category / subcategory.
 * Order is fixed (nearby, category, subcategory) and every part is optional,
 * so 1 or 2 segments are ambiguous; category names are known up front, so:
 *
 *   1 segment:  a category if it names one, otherwise a nearby area
 *   2 segments: category + subcategory if they name a category and one of
 *               its subcategories, otherwise nearby + category
 *   3 segments: nearby + category + subcategory
 *
 * `isCategory` / `isSubCategoryOf` answer from the loaded category lists.
 */
export interface SearchSegmentRoles {
  nearbySlug: string;
  categorySlug: string;
  subCategorySlug: string;
}

export function assignSegmentRoles(
  rest: string[],
  isCategory: (slug: string) => boolean,
  isSubCategoryOf: (subSlug: string, categorySlug: string) => boolean,
): SearchSegmentRoles {
  const roles: SearchSegmentRoles = { nearbySlug: '', categorySlug: '', subCategorySlug: '' };
  if (rest.length >= 3) {
    [roles.nearbySlug, roles.categorySlug, roles.subCategorySlug] = rest;
  } else if (rest.length === 2) {
    if (isCategory(rest[0]) && isSubCategoryOf(rest[1], rest[0])) {
      [roles.categorySlug, roles.subCategorySlug] = rest;
    } else {
      [roles.nearbySlug, roles.categorySlug] = rest;
    }
  } else if (rest.length === 1) {
    if (isCategory(rest[0])) roles.categorySlug = rest[0];
    else roles.nearbySlug = rest[0];
  }
  return roles;
}
