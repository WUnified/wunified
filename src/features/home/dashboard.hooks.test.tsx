import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { renderHook, waitFor } from '@testing-library/react-native';

import { useHomeDashboard } from './dashboard.hooks';
import { loadChats } from '../chat';
import { loadMyMemberships } from '../clubs';
import { loadCommunityEvents } from '../community';
import type { CommunityEvent } from '../community';

jest.mock('../auth', () => ({ useSession: () => ({ session: { user: { id: 'me' } } }) }));
jest.mock('../chat', () => ({ loadChats: jest.fn(), getChatDisplayName: () => 'Kevin' }));
jest.mock('../clubs', () => ({ loadMyMemberships: jest.fn() }));
jest.mock('../community', () => ({ loadCommunityEvents: jest.fn() }));

const nextWeek = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString();
const upcoming = {
  id: 'event-1',
  title: 'Senior Countdown Social',
  location: 'RSC',
  startTime: nextWeek,
  endTime: null,
  rsvpStatus: null,
} as CommunityEvent;

describe('useHomeDashboard', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.mocked(loadCommunityEvents).mockResolvedValue([upcoming]);
    jest.mocked(loadMyMemberships).mockResolvedValue([]);
  });

  it('starts loading, then fills each section from real data', async () => {
    jest.mocked(loadChats).mockResolvedValue([]);
    const { result } = renderHook(() => useHomeDashboard());
    expect(result.current.loading).toBe(true);

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.events.map((item) => item.title)).toEqual(['Senior Countdown Social']);
    expect(result.current.error).toBeNull();
  });

  it('keeps the other sections when one source fails, and says so', async () => {
    jest.mocked(loadChats).mockRejectedValue(new Error('offline'));
    const { result } = renderHook(() => useHomeDashboard());

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.notifications).toEqual([]);
    expect(result.current.events).toHaveLength(1);
    expect(result.current.error).toBe("Some of Home couldn't load. Pull down to try again.");
  });
});
