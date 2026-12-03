import { describe, expect, it } from '@jest/globals';

import { describeValue, fromPickerDate, toPickerDate } from './dateTimeValues';

describe('date and time field values', () => {
  const now = new Date(2026, 11, 3, 14, 25);

  it('round-trips the stored text through the picker Date', () => {
    expect(fromPickerDate('date', toPickerDate('date', '2026-12-10', now))).toBe('2026-12-10');
    expect(fromPickerDate('time', toPickerDate('time', '08:05', now))).toBe('08:05');
  });

  it('starts an empty date at today and an empty time at the next hour', () => {
    expect(fromPickerDate('date', toPickerDate('date', '', now))).toBe('2026-12-03');
    expect(fromPickerDate('time', toPickerDate('time', '', now))).toBe('15:00');
  });

  it('describes values the way people read them', () => {
    expect(describeValue('date', '2026-12-10')).toBe('Thu, Dec 10');
    expect(describeValue('time', '18:30')).toBe('6:30 PM');
    expect(describeValue('date', '')).toBeNull();
  });
});
