import { describe, expect, it } from '@jest/globals';

import { filterCommunityEvents, splitUpcomingAndPast } from './eventFilters';
import type { CommunityEvent } from './events.types';

const events: CommunityEvent[] = [
  {
    id: 'past',
    createdBy: 'organizer-1',
    title: 'Past event',
    description: 'Completed event',
    location: 'Student center',
    startTime: '2020-01-01T10:00:00.000Z',
    endTime: null,
    rsvpStatus: 'going',
  },
  {
    id: 'upcoming-campus',
    createdBy: 'organizer-1',
    title: 'Campus event',
    description: 'Upcoming event',
    location: 'Campus lawn',
    startTime: '2099-01-01T10:00:00.000Z',
    endTime: null,
    rsvpStatus: null,
  },
];

describe('filterCommunityEvents', () => {
  it('combines location and date filters using event schema fields', () => {
    expect(
      filterCommunityEvents(
        events,
        { location: 'campus', date: 'upcoming' },
        new Date('2026-01-01T00:00:00.000Z'),
      ).map((event) => event.id),
    ).toEqual(['upcoming-campus']);
  });

  it('matches location case-insensitively and supports past/all dates', () => {
    expect(
      filterCommunityEvents(events, { location: 'STUDENT', date: 'past' }).map((event) => event.id),
    ).toEqual(['past']);
    expect(filterCommunityEvents(events, { location: '', date: 'all' })).toHaveLength(2);
  });
});

describe('splitUpcomingAndPast', () => {
  const now = new Date('2026-12-03T18:00:00.000Z');
  const event = (id: string, startTime: string, endTime: string | null = null) =>
    ({ id, startTime, endTime }) as CommunityEvent;

  it('lists upcoming events soonest first and past events most recent first', () => {
    const { upcoming, past } = splitUpcomingAndPast(
      [
        event('oct', '2026-10-31T14:00:00.000Z'),
        event('dec-10', '2026-12-10T18:00:00.000Z'),
        event('nov', '2026-11-20T18:00:00.000Z'),
        event('dec-5', '2026-12-05T18:00:00.000Z'),
      ],
      now,
    );

    expect(upcoming.map((item) => item.id)).toEqual(['dec-5', 'dec-10']);
    expect(past.map((item) => item.id)).toEqual(['nov', 'oct']);
  });

  it('keeps an event that is happening right now in upcoming', () => {
    const { upcoming, past } = splitUpcomingAndPast(
      [event('now', '2026-12-03T17:00:00.000Z', '2026-12-03T19:00:00.000Z')],
      now,
    );

    expect(upcoming.map((item) => item.id)).toEqual(['now']);
    expect(past).toEqual([]);
  });
});
