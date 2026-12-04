import { describe, expect, it } from '@jest/globals';

import { buildClubRows, buildNotifications, buildUpcomingEvents, relativeTime } from './dashboard';
import type { ChatConversation } from '../chat';
import type { MyClubMembership } from '../clubs';
import type { CommunityEvent } from '../community';

const NOW = new Date(2026, 11, 3, 18, 0);
const at = (days: number, hour = 18) => new Date(2026, 11, 3 + days, hour, 0).toISOString();

const event = (
  id: string,
  startTime: string,
  rsvpStatus: CommunityEvent['rsvpStatus'] = null,
): CommunityEvent =>
  ({
    id,
    title: `Event ${id}`,
    location: 'RSC',
    startTime,
    endTime: null,
    rsvpStatus,
  }) as CommunityEvent;

const chat = (id: string, unreadCount: number, updatedAt: string, content: string | null) =>
  ({
    id,
    unreadCount,
    updatedAt,
    lastMessage: {
      id: `m-${id}`,
      senderId: 'other',
      content,
      hasMedia: content === null,
      createdAt: updatedAt,
      isDeleted: false,
    },
  }) as ChatConversation;

describe('buildNotifications', () => {
  const name = (c: ChatConversation) => `Chat ${c.id}`;

  it('lists unread chats newest first, then events the student is going to this week', () => {
    const notifications = buildNotifications(
      [
        chat('old', 1, at(-1), 'Still selling?'),
        chat('read', 0, at(0, 17), 'Thanks!'),
        chat('new', 3, at(0, 17), null),
      ],
      [
        event('soon', at(2), 'going'),
        event('later', at(10), 'going'),
        event('not-going', at(1)),
        event('past', at(-2), 'going'),
      ],
      name,
      NOW,
    );

    expect(notifications.map((item) => item.title)).toEqual([
      '3 new messages from Chat new',
      '1 new message from Chat old',
      "You're going: Event soon",
    ]);
    expect(notifications[0]).toMatchObject({
      detail: 'Sent a photo',
      timeLabel: '1h ago',
      unread: true,
    });
    expect(notifications[2]).toMatchObject({ detail: 'Saturday at 6:00 PM · RSC', unread: false });
  });

  it('is empty when nothing needs attention', () => {
    expect(buildNotifications([chat('read', 0, at(0), 'hi')], [], name, NOW)).toEqual([]);
  });
});

describe('buildUpcomingEvents', () => {
  it('shows at most five upcoming events, soonest first, marking ones the student joined', () => {
    const events = buildUpcomingEvents(
      [
        event('past', at(-1)),
        ...[6, 2, 4, 3, 5, 1].map((day) => event(`d${day}`, at(day), day === 1 ? 'going' : null)),
      ],
      NOW,
    );

    expect(events.map((item) => item.id)).toEqual(['d1', 'd2', 'd3', 'd4', 'd5']);
    expect(events[0]).toMatchObject({
      dateLabel: 'DEC 4',
      timeLabel: '6:00 PM',
      attendeeLabel: "You're going",
    });
    expect(events[1].attendeeLabel).toBe('Open to everyone');
  });
});

describe('buildClubRows', () => {
  const membership = (
    id: string,
    name: string,
    role: MyClubMembership['role'],
    status: MyClubMembership['status'],
  ) => ({ id, role, status, createdAt: at(-3), club: { name } }) as MyClubMembership;

  it('puts pending requests first, then clubs the student runs, and hides suspended ones', () => {
    const rows = buildClubRows(
      [
        membership('1', 'Chess Club', 'member', 'active'),
        membership('2', 'ACM at WSU', 'owner', 'active'),
        membership('3', 'Robotics', 'member', 'pending'),
        membership('4', 'Banned Club', 'member', 'suspended'),
      ],
      NOW,
    );

    expect(rows.map((row) => [row.organization, row.activity, row.initials])).toEqual([
      ['Robotics', 'Join request pending', 'RO'],
      ['ACM at WSU', 'You run this club', 'AA'],
      ['Chess Club', 'Member', 'CC'],
    ]);
    expect(rows[0].timeLabel).toBe('Asked 3d ago');
    expect(rows[2].timeLabel).toBe('Joined Nov 2026');
  });
});

describe('relativeTime', () => {
  it('reads like a feed timestamp', () => {
    expect(relativeTime(new Date(NOW.getTime() - 30_000).toISOString(), NOW)).toBe('now');
    expect(relativeTime(new Date(NOW.getTime() - 12 * 60_000).toISOString(), NOW)).toBe('12m ago');
    expect(relativeTime(at(-2), NOW)).toBe('2d ago');
    expect(relativeTime(at(-20), NOW)).toBe('Nov 13');
  });
});
