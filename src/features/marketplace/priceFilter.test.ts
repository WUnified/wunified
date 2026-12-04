import { describe, expect, it } from '@jest/globals';

import {
  NO_PRICE_RANGE,
  formatPriceRange,
  hasPriceRange,
  isInPriceRange,
  parsePriceRange,
} from './priceFilter';

const NOT_A_PRICE = 'Enter prices as numbers, like 15 or 15.99.';

describe('parsePriceRange', () => {
  it('reads both ends, allowing a leading $ and cents', () => {
    expect(parsePriceRange('$10', '49.99')).toEqual({
      range: { min: 10, max: 49.99 },
      error: null,
    });
  });

  it('treats a blank box as no limit on that side', () => {
    expect(parsePriceRange('', ' 20 ').range).toEqual({ min: null, max: 20 });
    expect(parsePriceRange('100', '').range).toEqual({ min: 100, max: null });
    expect(parsePriceRange('', '').range).toEqual(NO_PRICE_RANGE);
  });

  it('rejects text that is not a price', () => {
    expect(parsePriceRange('ten', '').error).toBe(NOT_A_PRICE);
    expect(parsePriceRange('', 'minus five').error).toBe(NOT_A_PRICE);
    expect(parsePriceRange('1.999', '').error).toBe(NOT_A_PRICE);
  });

  it('rejects a minimum above the maximum', () => {
    expect(parsePriceRange('50', '10').error).toBe(
      'The minimum price must not be above the maximum.',
    );
  });
});

describe('isInPriceRange', () => {
  it('includes both ends of the range', () => {
    const range = { min: 10, max: 50 };
    expect(isInPriceRange(10, range)).toBe(true);
    expect(isInPriceRange(50, range)).toBe(true);
    expect(isInPriceRange(9.99, range)).toBe(false);
    expect(isInPriceRange(50.01, range)).toBe(false);
  });

  it('keeps everything when there is no range, including free items', () => {
    expect(isInPriceRange(0, NO_PRICE_RANGE)).toBe(true);
    expect(hasPriceRange(NO_PRICE_RANGE)).toBe(false);
  });
});

describe('formatPriceRange', () => {
  it('describes each kind of range briefly', () => {
    expect(formatPriceRange({ min: 10, max: 50 })).toBe('$10–$50');
    expect(formatPriceRange({ min: null, max: 20 })).toBe('Under $20');
    expect(formatPriceRange({ min: 100, max: null })).toBe('$100+');
  });
});
