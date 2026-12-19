/**
 * Joins location parts into a display label, skipping empty parts so there is
 * never a leading, trailing or doubled comma.
 *
 *   formatLocation('Whitefield', 'Bangalore') -> 'Whitefield, Bangalore'
 *   formatLocation('', 'Bangalore')           -> 'Bangalore'
 *   formatLocation('Whitefield', null)        -> 'Whitefield'
 *   formatLocation(null, '  ')                -> ''
 *   formatLocation('Bangalore', 'bangalore')  -> 'Bangalore' (repeats dropped)
 */
export function formatLocation(...parts: unknown[]): string {
  const seen = new Set<string>();
  return parts
    .map((part) =>
      part === null || part === undefined ? '' : String(part).trim(),
    )
    .filter((part) => {
      if (!part.length) return false;
      // "Bangalore, Bangalore": a nearby row named like its city is shown once.
      const key = part.replace(/\s+/g, ' ').toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .join(', ');
}
