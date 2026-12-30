import { externalUrl } from 'src/app/shared/utils/external-url.util';

export interface GoogleMapsTarget {
  /** Google's own link to the place (googleMapsUri of the rating response). */
  placeUrl?: string | null;
  /** Link saved in the business address (googleMapURL). */
  savedUrl?: string | null;
  name?: string | null;
  address?: string | null;
}

const MAPS_HOST = /(^|\.)(google(\.[a-z]{2,3}){1,2}|goo\.gl)$/i;

function mapsUrl(raw: string | null | undefined): string {
  const url = externalUrl(raw);
  return url && MAPS_HOST.test(new URL(url).hostname) ? url : '';
}

/**
 * Google Maps page of a business: the exact Google place, else the saved
 * Google link, else a search for its name and address. '' without any data.
 */
export function googleMapsUrl(target: GoogleMapsTarget): string {
  const direct = mapsUrl(target.placeUrl) || mapsUrl(target.savedUrl);
  if (direct) return direct;
  const query = [target.name, target.address]
    .map((part) => (part || '').trim())
    .filter(Boolean)
    .join(', ');
  return query
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`
    : '';
}
