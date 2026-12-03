/** An inclusive price range; null on either end means no limit on that side. */
export type PriceRange = { min: number | null; max: number | null };

export const NO_PRICE_RANGE: PriceRange = { min: null, max: null };

type ParsedPriceRange = { range: PriceRange; error: null } | { range: null; error: string };

function parseBound(text: string): number | null | undefined {
  const trimmed = text.trim().replace(/^\$/, '');
  if (!trimmed) return null;
  if (!/^\d+(\.\d{1,2})?$/.test(trimmed)) return undefined;
  return Number(trimmed);
}

// Turns the two text boxes into a range. Blank boxes mean "no limit", so a student
// can ask for "under $20" or "$100 and up" without filling in both.
export function parsePriceRange(minText: string, maxText: string): ParsedPriceRange {
  const min = parseBound(minText);
  const max = parseBound(maxText);
  if (min === undefined || max === undefined) {
    return { range: null, error: 'Enter prices as numbers, like 15 or 15.99.' };
  }
  if (min !== null && max !== null && min > max) {
    return { range: null, error: 'The minimum price must not be above the maximum.' };
  }
  return { range: { min, max }, error: null };
}

export function isInPriceRange(price: number, range: PriceRange): boolean {
  return (range.min === null || price >= range.min) && (range.max === null || price <= range.max);
}

export function hasPriceRange(range: PriceRange): boolean {
  return range.min !== null || range.max !== null;
}

// The short label shown on the active-filter chip, e.g. "$10–$50", "Under $20", "$100+".
export function formatPriceRange(range: PriceRange): string {
  if (range.min !== null && range.max !== null) return `$${range.min}–$${range.max}`;
  if (range.max !== null) return `Under $${range.max}`;
  if (range.min !== null) return `$${range.min}+`;
  return 'Any price';
}
