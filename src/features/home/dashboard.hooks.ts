import { useCallback, useEffect, useRef, useState } from 'react';

import { buildClubRows, buildNotifications, buildUpcomingEvents } from './dashboard';
import type {
  HomeDashboardEvent,
  HomeDashboardNotification,
  HomeOrganizationActivity,
} from './dashboard';
import { useSession } from '../auth';
import { getChatDisplayName, loadChats } from '../chat';
import { loadMyMemberships } from '../clubs';
import { loadCommunityEvents } from '../community';

export type HomeDashboard = {
  notifications: HomeDashboardNotification[];
  events: HomeDashboardEvent[];
  clubs: HomeOrganizationActivity[];
  loading: boolean;
  error: string | null;
};

const EMPTY: HomeDashboard = {
  notifications: [],
  events: [],
  clubs: [],
  loading: true,
  error: null,
};

// Loads the three sources side by side. One failing source empties only its own
// section, so a chat outage doesn't hide your events; the error invites a retry.
export function useHomeDashboard() {
  const { session } = useSession();
  const userId = session?.user.id ?? null;
  // Remembers whose data this is, so switching accounts shows the empty state at once
  // instead of the previous student's chats and clubs.
  const [dashboard, setDashboard] = useState<HomeDashboard & { forUser: string | null }>({
    ...EMPTY,
    forUser: null,
  });
  const requestRef = useRef(0);

  // State changes only after the data arrives, so the effect below can call this.
  const load = useCallback(async () => {
    const request = ++requestRef.current;
    const [chats, events, memberships] = await Promise.allSettled([
      loadChats(),
      loadCommunityEvents(),
      loadMyMemberships(),
    ]);
    // A newer reload (or an account switch) has started; this result is stale.
    if (request !== requestRef.current) return;

    const chatList = chats.status === 'fulfilled' ? chats.value : [];
    const eventList = events.status === 'fulfilled' ? events.value : [];
    const failed = [chats, events, memberships].some((result) => result.status === 'rejected');

    setDashboard({
      forUser: userId,
      notifications: buildNotifications(chatList, eventList, (chat) =>
        getChatDisplayName(chat, userId),
      ),
      events: buildUpcomingEvents(eventList),
      clubs: memberships.status === 'fulfilled' ? buildClubRows(memberships.value) : [],
      loading: false,
      error: failed ? "Some of Home couldn't load. Pull down to try again." : null,
    });
  }, [userId]);

  // Pull-to-refresh: keep what's on screen but show that it's refreshing.
  const reload = useCallback(() => {
    setDashboard((current) => ({ ...current, loading: true }));
    return load();
  }, [load]);

  useEffect(() => {
    void load();
    return () => {
      // Invalidates any request still in flight when the screen unmounts.
      requestRef.current += 1;
    };
  }, [load]);

  const { forUser, ...current } = dashboard;
  return { ...(forUser === userId ? current : EMPTY), reload };
}
