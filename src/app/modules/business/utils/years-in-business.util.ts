/** "1 year in business", "16 years in business". The first year counts as 1. */
export function yearsInBusinessLabel(
  establishedYear: number,
  currentYear = new Date().getFullYear(),
): string {
  const years = Math.max(1, currentYear - establishedYear);
  return `${years} ${years === 1 ? 'year' : 'years'} in business`;
}
