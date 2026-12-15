/**
 * Joins location parts into a display label, skipping empty parts so there is
 * never a leading, trailing or doubled comma.
 *
 *   formatLocation('Whitefield', 'Bangalore') -> 'Whitefield, Bangalore'
 *   formatLocation('', 'Bangalore')           -> 'Bangalore'
 *   formatLocation('Whitefield', null)        -> 'Whitefield'
 *   formatLocation(null, '  ')                -> ''
 */
export function formatLocation(...parts: unknown[]): string {
  return parts
    .map((part) =>
      part === null || part === undefined ? '' : String(part).trim(),
    )
    .filter((part) => part.length > 0)
    .join(', ');
}
