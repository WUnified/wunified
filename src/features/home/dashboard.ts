import type { ChatConversation } from '../chat';
import type { MyClubMembership } from '../clubs';
import type { CommunityEvent } from '../community';

// Turns real data (chats, events, club memberships) into the three Home dashboard
// sections. Pure functions, so the rules live here and are tested without a database.

/** Where tapping a notification goes. */
export type HomeNotificationTarget = { kind: 'chat'; chatId: string } | { kind: 'events' };

export interface HomeDashboardNotification {
  id: string;
  target: HomeNotificationTarget;
  title: string;
  detail: string;
  timeLabel: string;
  unread: boolean;
}

export interface HomeDashboardEvent {
  id: string;
  title: string;
  dateLabel: string;
  timeLabel: string;
  location: string;
  attendeeLabel: string;
}

export interface HomeOrganizationActivity {
  id: string;
  clubId: string;
  organization: string;
  activity: string;
  timeLabel: string;
  initials: string;
}

const DAY_MS = 24 * 60 * 60 * 1000;
const REMINDER_WINDOW_DAYS = 7;
const MAX_UPCOMING = 5;

const isUpcoming = (event: CommunityEvent, now: Date) =>
  new Date(event.endTime ?? event.startTime).getTime() >= now.getTime();

const byStart = (first: CommunityEvent, second: CommunityEvent) =>
  first.startTime.localeCompare(second.startTime);

function timeOfDay(iso: string): string {
  return new Date(iso).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
}

/** "now", "12m ago", "3h ago", "2d ago", or a short date for anything older. */
export function relativeTime(iso: string, now = new Date()): string {
  const ms = now.getTime() - new Date(iso).getTime();
  const minutes = Math.floor(ms / 60_000);
  if (minutes < 1) return 'now';
  if (minutes < 60) return `${minutes}m ago`;
  if (minutes < 24 * 60) return `${Math.floor(minutes / 60)}h ago`;
  if (ms < 7 * DAY_MS) return `${Math.floor(ms / DAY_MS)}d ago`;
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

/** "Today", "Tomorrow", or "Wed" for the rest of the week; else "Dec 18". */
function dayLabel(iso: string, now: Date): string {
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const days = Math.floor((new Date(iso).getTime() - start) / DAY_MS);
  if (days === 0) return 'Today';
  if (days === 1) return 'Tomorrow';
  return new Date(iso).toLocaleDateString(
    'en-US',
    days < 7 ? { weekday: 'long' } : { month: 'short', day: 'numeric' },
  );
}

// There is no notifications table, so "notifications" are what a student would want
// to be told about from data we already have: unread chats, then events they're going
// to this week. Newest unread chat first, then the soonest event.
export function buildNotifications(
  chats: ChatConversation[],
  events: CommunityEvent[],
  chatName: (chat: ChatConversation) => string,
  now = new Date(),
): HomeDashboardNotification[] {
  const unread = chats
    .filter((chat) => chat.unreadCount > 0)
    .sort((first, second) => second.updatedAt.localeCompare(first.updatedAt))
    .map((chat) => {
      const preview = chat.lastMessage?.isDeleted
        ? 'Message deleted'
        : (chat.lastMessage?.content ?? (chat.lastMessage?.hasMedia ? 'Sent a photo' : ''));
      return {
        id: `chat-${chat.id}`,
        target: { kind: 'chat' as const, chatId: chat.id },
        title: `${chat.unreadCount} new ${chat.unreadCount === 1 ? 'message' : 'messages'} from ${chatName(chat)}`,
        detail: preview,
        timeLabel: relativeTime(chat.lastMessage?.createdAt ?? chat.updatedAt, now),
        unread: true,
      };
    });

  const horizon = now.getTime() + REMINDER_WINDOW_DAYS * DAY_MS;
  const reminders = events
    .filter(
      (event) =>
        event.rsvpStatus === 'going' &&
        isUpcoming(event, now) &&
        new Date(event.startTime).getTime() <= horizon,
    )
    .sort(byStart)
    .map((event) => ({
      id: `event-${event.id}`,
      target: { kind: 'events' as const },
      title: `You're going: ${event.title}`,
      detail: `${dayLabel(event.startTime, now)} at ${timeOfDay(event.startTime)} · ${event.location}`,
      timeLabel: dayLabel(event.startTime, now),
      unread: false,
    }));

  return [...unread, ...reminders];
}

export function buildUpcomingEvents(
  events: CommunityEvent[],
  now = new Date(),
): HomeDashboardEvent[] {
  return events
    .filter((event) => isUpcoming(event, now))
    .sort(byStart)
    .slice(0, MAX_UPCOMING)
    .map((event) => ({
      id: event.id,
      title: event.title,
      dateLabel: new Date(event.startTime)
        .toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
        .toUpperCase(),
      timeLabel: timeOfDay(event.startTime),
      location: event.location,
      attendeeLabel: event.rsvpStatus === 'going' ? "You're going" : 'Open to everyone',
    }));
}

const ROLE_LABEL = { owner: 'You run this club', admin: 'Admin', member: 'Member' } as const;

function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  return (
    words.length > 1 ? `${words[0][0]}${words[1][0]}` : (words[0] ?? '?').slice(0, 2)
  ).toUpperCase();
}

// "Your clubs": pending requests first (the student is waiting on them), then clubs
// they run, then the rest by name. Suspended memberships aren't shown.
export function buildClubRows(
  memberships: MyClubMembership[],
  now = new Date(),
): HomeOrganizationActivity[] {
  const rank = (membership: MyClubMembership) =>
    membership.status === 'pending' ? 0 : membership.role === 'owner' ? 1 : 2;

  return memberships
    .filter((membership) => membership.status !== 'suspended')
    .sort(
      (first, second) =>
        rank(first) - rank(second) || first.club.name.localeCompare(second.club.name),
    )
    .map((membership) => ({
      id: membership.id,
      clubId: membership.clubId,
      organization: membership.club.name,
      activity:
        membership.status === 'pending' ? 'Join request pending' : ROLE_LABEL[membership.role],
      timeLabel:
        membership.status === 'pending'
          ? `Asked ${relativeTime(membership.createdAt, now)}`
          : `Joined ${new Date(membership.createdAt).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}`,
      initials: initials(membership.club.name),
    }));
}
