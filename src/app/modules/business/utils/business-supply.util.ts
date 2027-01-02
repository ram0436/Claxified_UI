/**
 * "Products / Services / Both" filter of the Business listing.
 *
 * Business/List has no such field. What a business supplies is read from the
 * business type its owner declared (Retailer, Service Provider, ...) and, where
 * that does not settle the question, from its own published products / services.
 */
export type SupplyFilter = 'products' | 'services' | 'both';

export const SUPPLY_FILTERS: { value: SupplyFilter; label: string }[] = [
  { value: 'products', label: 'Products' },
  { value: 'services', label: 'Services' },
  { value: 'both', label: 'Both' },
];

/** undefined = not known (yet). */
export interface BusinessSupply {
  products?: boolean;
  services?: boolean;
}

/** Names from Business/business-types. Types not listed say nothing either way. */
const PRODUCT_TYPES = new Set([
  'manufacturer',
  'wholesaler',
  'distributor',
  'dealer',
  'retailer',
  'importer',
  'exporter',
  'e-commerce seller',
  'supplier',
  'trading company',
  'stockist',
]);
const SERVICE_TYPES = new Set([
  'service provider',
  'consultant',
  'contractor',
  'freelancer',
]);

export function declaredSupply(
  businessType: string | null | undefined,
): BusinessSupply {
  const type = (businessType || '').trim().toLowerCase();
  if (PRODUCT_TYPES.has(type)) return { products: true };
  if (SERVICE_TYPES.has(type)) return { services: true };
  return {};
}

/** The sides the filter asks about: a business must supply all of them. */
export function requiredSupply(
  filter: SupplyFilter,
): ('products' | 'services')[] {
  return filter === 'both' ? ['products', 'services'] : [filter];
}

export function matchesSupply(
  supply: BusinessSupply,
  filter: SupplyFilter | null,
): boolean {
  return !filter || requiredSupply(filter).every((side) => !!supply[side]);
}
