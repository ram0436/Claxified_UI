/**
 * Google data served by the Claxified API. Swagger publishes no response
 * schema for these endpoints; the shapes below are the observed responses.
 */

/** One row of POST Business/google-places/search. */
export interface GooglePlaceSuggestion {
  googlePlaceId: string;
  /** Google's full text: "Name, street, area, city, state, country". */
  businessName: string;
}

/** Body of a 200 from GET Business/{businessId}/google-rating (used fields). */
export interface GoogleRatingResponse {
  rating: number | null;
  userRatingCount: number | null;
  /** Google Maps page of the place. */
  googleMapsUri?: string | null;
}

/**
 * `googlePlace` of a business in Business/List (Swagger: the same DTO). Null
 * for a business that is not linked to a Google place.
 */
export interface BusinessGooglePlaceDto {
  businessId: number;
  rating: number | null;
  userRatingCount: number | null;
}

/**
 * Body of a 200 from GET Business/google-internal-rating/{businessId}: the
 * same stored DTO as `googlePlace` in Business/List, inside an envelope.
 */
export interface GoogleInternalRatingResponse {
  statusCode: number;
  message: string;
  data: BusinessGooglePlaceDto | null;
}

/** A rating that can be shown: both values are real. */
export interface GoogleRating {
  rating: number;
  ratingCount: number;
  /** Google Maps page of the rated place, when the API returned it. */
  mapsUrl?: string;
}

/** Null when the response holds no usable rating (never a fake 0). */
export function readGoogleRating(
  body: Partial<GoogleRatingResponse> | null | undefined,
): GoogleRating | null {
  const rating = body?.rating;
  const ratingCount = body?.userRatingCount;
  if (typeof rating !== 'number' || !(rating > 0 && rating <= 5)) return null;
  if (typeof ratingCount !== 'number' || !(ratingCount > 0)) return null;
  const mapsUrl = body?.googleMapsUri;
  return mapsUrl ? { rating, ratingCount, mapsUrl } : { rating, ratingCount };
}

const listedRatings = new Map<number, GoogleRating>();

/** Keeps stored ratings already received, so other pages need no request. */
export function rememberListedRatings(
  items: { id: number; googlePlace?: BusinessGooglePlaceDto | null }[],
): void {
  items.forEach((item) => {
    const rating = readGoogleRating(item.googlePlace);
    if (rating) listedRatings.set(Number(item.id), rating);
  });
}

/** Stored rating of a business already received, without a request. */
export function getListedRating(businessId: number): GoogleRating | null {
  return listedRatings.get(Number(businessId)) ?? null;
}

/**
 * Splits Google's text into the business name and its address. The API has no
 * separate name field, so the name ends at the first comma, except for commas
 * the user typed as part of the name ("Smith, Jones").
 */
export function splitPlaceText(
  text: string,
  typed = '',
): { name: string; address: string } {
  const full = (text || '').trim();
  const query = typed.trim();
  const from = full.toLowerCase().startsWith(query.toLowerCase())
    ? query.replace(/[,\s]+$/, '').length
    : 0;
  const comma = full.indexOf(',', from);
  if (comma <= 0) return { name: full, address: '' };
  return {
    name: full.slice(0, comma).trim(),
    address: full.slice(comma + 1).trim(),
  };
}
