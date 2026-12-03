export interface BusinessUrlSource {
  tabRefGUID?: string | null;
  businessId?: string | null;
  businessName?: string | null;
  city?: string | null;
  area?: string | null;
  businessAddressDto?: { city?: string | null; area?: string | null } | null;
}

const FALLBACK_CITY = 'india';

export function slugify(value: string | null | undefined): string {
  return (value || '')
    .toString()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/** First few letters of the GUID, till the first "-" */
export function getUniqueSlug(guid: string | null | undefined): string {
  return ((guid || '').trim().split('-')[0] || '').toLowerCase();
}

const FULL_GUID_AT_END =
  /([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i;

/** True when the value is a complete GUID (xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx). */
export function isFullGuid(value: string | null | undefined): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
    (value || '').trim(),
  );
}

/**
 * Identifier placed at the end of public URLs.
 * TEMPORARY: the complete tabRefGuid is used (instead of the short getUniqueSlug())
 * so links work in a fresh browser / incognito, where the slug -> GUID cache is empty.
 * Switch back to getUniqueSlug() once the backend can resolve short slugs.
 */
export function getUrlGuidSlug(guid: string | null | undefined): string {
  return (guid || '').trim().toLowerCase();
}

/**
 * Identifier from the end of "{business-name}-{area}-{guid}".
 * Returns the full GUID when the URL carries one, otherwise (legacy short links)
 * the last "-" separated part.
 */
export function extractUniqueSlug(
  businessSlug: string | null | undefined,
): string {
  const value = (businessSlug || '').trim();
  const full = value.match(FULL_GUID_AT_END);
  if (full) return full[1].toLowerCase();
  const parts = value.split('-');
  return (parts[parts.length - 1] || '').toLowerCase();
}

// ---- slug -> full GUID cache (persisted, so refresh / new tab is instant) ----
const CACHE_KEY = 'biz_slug_guid_map';
const CACHE_LIMIT = 500;

function readCache(): Record<string, string> {
  try {
    return JSON.parse(localStorage.getItem(CACHE_KEY) || '{}') || {};
  } catch {
    return {};
  }
}

export function rememberBusinessGuid(guid: string | null | undefined): void {
  const slug = getUniqueSlug(guid);
  if (!slug || !guid) return;
  try {
    const map = readCache();
    if (map[slug] === guid) return;
    delete map[slug];
    map[slug] = guid;
    const keys = Object.keys(map);
    if (keys.length > CACHE_LIMIT) {
      keys.slice(0, keys.length - CACHE_LIMIT).forEach((k) => delete map[k]);
    }
    localStorage.setItem(CACHE_KEY, JSON.stringify(map));
  } catch {}
}

/** Batch version: a single localStorage read/write for many GUIDs */
export function rememberBusinessGuids(
  guids: (string | null | undefined)[],
): void {
  try {
    const map = readCache();
    for (const guid of guids) {
      const slug = getUniqueSlug(guid);
      if (!slug || !guid) continue;
      delete map[slug];
      map[slug] = guid;
    }
    const keys = Object.keys(map);
    if (keys.length > CACHE_LIMIT) {
      keys.slice(0, keys.length - CACHE_LIMIT).forEach((k) => delete map[k]);
    }
    localStorage.setItem(CACHE_KEY, JSON.stringify(map));
  } catch {}
}

export function getCachedBusinessGuid(slug: string): string | null {
  return readCache()[(slug || '').toLowerCase()] || null;
}

export function forgetBusinessSlug(slug: string): void {
  try {
    const map = readCache();
    delete map[(slug || '').toLowerCase()];
    localStorage.setItem(CACHE_KEY, JSON.stringify(map));
  } catch {}
}

/** Returns router commands: ['/business', city, 'name-area-slug'] or null if no GUID */
export function buildBusinessCommands(b: BusinessUrlSource): string[] | null {
  const guid = b.tabRefGUID || b.businessId || '';
  const uniqueSlug = getUrlGuidSlug(guid);
  if (!uniqueSlug) return null;
  rememberBusinessGuid(guid);

  const city =
    slugify(b.businessAddressDto?.city) || slugify(b.city) || FALLBACK_CITY;
  const area = slugify(b.businessAddressDto?.area) || slugify(b.area);
  const name = slugify(b.businessName) || 'business';

  const last = [name, area, uniqueSlug].filter(Boolean).join('-');
  return ['/business', city, last];
}

export function buildBusinessPath(b: BusinessUrlSource): string {
  const cmds = buildBusinessCommands(b);
  return cmds ? cmds.join('/').replace('//', '/') : '';
}

// ---------------------------------------------------------------------------
// Business offering (product / service / other offering) URLs
//
//   /business/{city}/{business-name}-{area}-{tabRefGUID}/{type}/{offering-name}/{offering-id}
//   e.g. /business/bangalore/alphazed-digital-marketing-whitefield-3bfbad28-.../service/seo-services/187
//
// - The business segment is exactly the business profile slug (buildBusinessCommands),
//   so it carries the same stable tabRefGUID the profile page resolves.
// - {type} is the API family the id belongs to: product ids, service ids and
//   generic offering ids are separate sequences, so the type is part of identity.
// - The offering id at the end is what loads the record; the name slugs are
//   descriptive only. Detail pages rewrite stale slugs to the canonical URL.
// ---------------------------------------------------------------------------

export type OfferingKind = 'product' | 'service' | 'offering';

export const OFFERING_KINDS: OfferingKind[] = ['product', 'service', 'offering'];

const MAX_OFFERING_SLUG = 80;

export function offeringNameSlug(
  name: string | null | undefined,
  kind: OfferingKind,
): string {
  const slug = slugify(name).slice(0, MAX_OFFERING_SLUG).replace(/-+$/g, '');
  return slug || kind;
}

/**
 * Router commands for an offering's SEO URL, or null when the business GUID is
 * unknown (callers then fall back to the legacy /business/{kind}/{id} URL,
 * which redirects once the business is resolved).
 */
export function buildOfferingCommands(
  business: BusinessUrlSource | null | undefined,
  kind: OfferingKind,
  offeringId: number | string,
  offeringName: string | null | undefined,
): string[] | null {
  const id = String(offeringId ?? '').trim();
  if (!business || !id) return null;
  const biz = buildBusinessCommands(business);
  if (!biz) return null;
  return [...biz, kind, offeringNameSlug(offeringName, kind), id];
}

export function buildOfferingPath(
  business: BusinessUrlSource | null | undefined,
  kind: OfferingKind,
  offeringId: number | string,
  offeringName: string | null | undefined,
): string {
  const cmds = buildOfferingCommands(business, kind, offeringId, offeringName);
  return cmds ? cmds.join('/') : '';
}

/** Legacy URL; still routed, and redirected to the SEO URL once resolvable. */
export function legacyOfferingCommands(
  kind: OfferingKind,
  offeringId: number | string,
): (string | number)[] {
  return [`/business/${kind}`, offeringId];
}
