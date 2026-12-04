import { describe, expect, it } from '@jest/globals';

import { formatPrice } from './formatPrice';

describe('formatPrice', () => {
  it('shows cents only when there are some, always as two digits', () => {
    expect(formatPrice(50)).toBe('$50');
    expect(formatPrice(48.5)).toBe('$48.50');
    expect(formatPrice(9.99)).toBe('$9.99');
  });

  it('groups thousands and calls a $0 listing free', () => {
    expect(formatPrice(1200)).toBe('$1,200');
    expect(formatPrice(0)).toBe('Free');
  });
});
