import { SeoEntityModule, SeoEntityType } from '../enum/SeoEntity';

/** Raw SeoMetadataDto returned by GET api/Seo/GetByEntity. */
export interface SeoMetadataDto {
  entityType: SeoEntityType;
  entityModule: SeoEntityModule | null;
  entityId: number;
  seoTitle?: string | null;
  seoDescription?: string | null;
  canonicalUrl?: string | null;
  seoSlug?: string | null;
  isIndexable?: boolean | null;
  lastSeoUpdatedAt?: string | null;
}

/**
 * Normalised SEO record. Blank / malformed fields are null, so callers can
 * fall back field by field without re-validating.
 */
export interface SeoMetadata {
  entityType: SeoEntityType;
  entityModule: SeoEntityModule | null;
  entityId: number;
  title: string | null;
  description: string | null;
  /** Absolute http(s) URL, exactly as returned by the API. */
  canonicalUrl: string | null;
  slug: string | null;
  /** null when the API did not send a boolean: indexability is never assumed. */
  isIndexable: boolean | null;
  lastUpdatedAt: string | null;
}

/**
 * Metadata a page already knows, used only where the SEO record is missing
 * or leaves a field blank. Robots is deliberately not part of it: only the
 * API decides indexability (otherwise the site default applies).
 */
export interface SeoFallback {
  title?: string | null;
  description?: string | null;
  /** Absolute http(s) URL, or an app path ("/...") resolved on the current origin. */
  canonicalUrl?: string | null;
}
