import { beforeEach, describe, expect, it, jest } from '@jest/globals';

import { deleteCommunityEvent, loadCommunityEvents, updateCommunityEvent } from './events.api';
import { eventsRepository } from '../../lib/db';

jest.mock('../../lib/db', () => ({
  eventsRepository: {
    createEvent: jest.fn(),
    deleteEvent: jest.fn(),
    updateEvent: jest.fn(),
    listEvents: jest.fn(),
    listMyRsvps: jest.fn(),
    setMyRsvp: jest.fn(),
  },
}));

describe('loadCommunityEvents', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('joins active RSVPs to unique events and retains past RSVP events', async () => {
    jest.mocked(eventsRepository).listEvents.mockResolvedValue([
      {
        id: 'past',
        createdBy: 'organizer-1',
        title: 'Past event',
        description: 'Completed',
        location: 'Campus',
        startTime: '2020-01-01T10:00:00.000Z',
        endTime: null,
      },
      {
        id: 'past',
        createdBy: 'organizer-1',
        title: 'Duplicate event',
        description: 'Duplicate',
        location: 'Campus',
        startTime: '2020-01-01T10:00:00.000Z',
        endTime: null,
      },
      {
        id: 'not-rsvped',
        createdBy: 'organizer-1',
        title: 'Discover event',
        description: 'No RSVP',
        location: 'Campus',
        startTime: '2099-01-01T10:00:00.000Z',
        endTime: null,
      },
    ]);
    jest
      .mocked(eventsRepository)
      .listMyRsvps.mockResolvedValue([{ eventId: 'past', status: 'maybe' }]);

    await expect(loadCommunityEvents()).resolves.toEqual([
      {
        id: 'past',
        createdBy: 'organizer-1',
        title: 'Past event',
        description: 'Completed',
        location: 'Campus',
        startTime: '2020-01-01T10:00:00.000Z',
        endTime: null,
        rsvpStatus: 'maybe',
      },
      {
        id: 'not-rsvped',
        createdBy: 'organizer-1',
        title: 'Discover event',
        description: 'No RSVP',
        location: 'Campus',
        startTime: '2099-01-01T10:00:00.000Z',
        endTime: null,
        rsvpStatus: null,
      },
    ]);
  });
});

describe('organizer edits', () => {
  const repository = jest.mocked(eventsRepository);
  const input = {
    title: 'Study night',
    description: 'Bring snacks',
    location: 'Ablah Library',
    startTime: '2099-01-01T18:00:00.000Z',
    endTime: null,
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('passes an update through and returns the saved event', async () => {
    const saved = { id: 'event-1', createdBy: 'organizer-1', ...input };
    repository.updateEvent.mockResolvedValue(saved);

    await expect(updateCommunityEvent('event-1', input)).resolves.toBe(saved);
    expect(repository.updateEvent.mock.calls).toEqual([['event-1', input]]);
  });

  it('names the operation when an update or delete fails', async () => {
    repository.updateEvent.mockRejectedValue(new Error('not yours to change'));
    repository.deleteEvent.mockRejectedValue(new Error('not yours to delete'));

    await expect(updateCommunityEvent('event-1', input)).rejects.toThrow(
      'Failed to update event: not yours to change',
    );
    await expect(deleteCommunityEvent('event-1')).rejects.toThrow(
      'Failed to delete event: not yours to delete',
    );
  });
});
