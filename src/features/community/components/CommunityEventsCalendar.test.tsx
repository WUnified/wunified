import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';

import { CommunityEventsCalendar, getWeekDays } from './CommunityEventsCalendar';

const thursday = new Date(2026, 11, 3);

describe('CommunityEventsCalendar', () => {
  it('starts as one week, so events fill the first screen', () => {
    render(
      <CommunityEventsCalendar events={[]} onSelectDate={jest.fn()} selectedDate={thursday} />,
    );

    expect(screen.getAllByLabelText(/^Select /)).toHaveLength(7);
    expect(screen.getByLabelText('Select November 29, 2026')).toBeTruthy();
    expect(screen.getByLabelText('Select December 5, 2026')).toBeTruthy();
  });

  it('expands to the whole month and back', () => {
    render(
      <CommunityEventsCalendar events={[]} onSelectDate={jest.fn()} selectedDate={thursday} />,
    );

    fireEvent.press(screen.getByText('Show month'));
    expect(screen.getAllByLabelText(/^Select /)).toHaveLength(35);

    fireEvent.press(screen.getByText('Show week'));
    expect(screen.getAllByLabelText(/^Select /)).toHaveLength(7);
  });

  it('steps a week at a time while collapsed', () => {
    const onSelectDate = jest.fn<(date: Date) => void>();
    render(
      <CommunityEventsCalendar events={[]} onSelectDate={onSelectDate} selectedDate={thursday} />,
    );

    fireEvent.press(screen.getByLabelText('Next week'));

    expect(onSelectDate.mock.calls[0][0]).toEqual(new Date(2026, 11, 10));
  });

  it('builds a Sunday-to-Saturday week across a month boundary', () => {
    expect(getWeekDays(thursday).map((day) => day.getDate())).toEqual([29, 30, 1, 2, 3, 4, 5]);
  });
});
