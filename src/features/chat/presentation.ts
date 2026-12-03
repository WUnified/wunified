import type { ChatConversation, ChatMessage, ChatParticipant } from './types';
import { storageRepository } from '../../lib/db';
import { formatPrice } from '../../lib/formatPrice';

export type ChatInbox = {
  channels: ChatConversation[];
  messages: ChatConversation[];
  marketplace: ChatConversation[];
};

// Direct and marketplace chats are named after the other person; the current user's own
// membership row is never the interesting one.
function getOtherParticipant(
  chat: ChatConversation,
  currentUserId: string | null,
): ChatParticipant | null {
  return chat.participants.find((participant) => participant.userId !== currentUserId) ?? null;
}

export function getChatDisplayName(chat: ChatConversation, currentUserId: string | null): string {
  const title = chat.title?.trim();
  if (chat.type === 'direct') {
    return getOtherParticipant(chat, currentUserId)?.displayName ?? title ?? 'Direct message';
  }
  if (title) {
    return title;
  }
  if (chat.type === 'marketplace') {
    return getOtherParticipant(chat, currentUserId)?.displayName ?? 'Marketplace chat';
  }
  return chat.type === 'club' ? 'Club chat' : 'Group chat';
}

// Inbox rows show who and what for marketplace chats ("Priya · Mini fridge"); the
// conversation header keeps getChatDisplayName so it names just the person.
export function getChatRowName(chat: ChatConversation, currentUserId: string | null): string {
  const name = getChatDisplayName(chat, currentUserId);
  const listingTitle = chat.type === 'marketplace' ? chat.listing?.title.trim() : '';
  return listingTitle ? `${name} · ${listingTitle}` : name;
}

// First listing photo for marketplace rows; null falls back to the store tile.
export function getChatListingImage(chat: ChatConversation): string | null {
  if (chat.type !== 'marketplace' || !chat.listing) {
    return null;
  }
  return storageRepository.resolvePublicUrls('listing-images', chat.listing.images)[0] ?? null;
}

export function formatUnreadCount(count: number): string {
  return count > 99 ? '99+' : String(count);
}

// Profile avatars are stored as bucket paths (older rows may hold https URLs), so any
// avatar shown outside a chat row is resolved the same way getChatAvatar does.
export function getUserAvatarUrl(avatar: string | null | undefined): string | null {
  return storageRepository.resolvePublicUrl('avatars', avatar);
}

// Avatars are stored as bucket-relative paths (legacy rows may hold https URLs), so they
// are resolved here, at the point the UI needs an image URI.
export function getChatAvatar(chat: ChatConversation, currentUserId: string | null): string | null {
  if (chat.avatar) {
    return storageRepository.resolvePublicUrl('avatars', chat.avatar);
  }
  if (chat.type === 'direct' || chat.type === 'marketplace') {
    return storageRepository.resolvePublicUrl(
      'avatars',
      getOtherParticipant(chat, currentUserId)?.avatar,
    );
  }
  return null;
}

// Static description of the conversation; used by the conversation header, which must
// not change as messages arrive.
export function getChatSubtitle(chat: ChatConversation, currentUserId: string | null): string {
  if (chat.type === 'direct') {
    const other = getOtherParticipant(chat, currentUserId);
    return other ? `@${other.username}` : 'Direct message';
  }
  if (chat.type === 'marketplace') {
    // Only buyers can start a marketplace chat (get_or_create_marketplace_chat), so the
    // creator is the buyer and everyone else in it is selling.
    const other = getOtherParticipant(chat, currentUserId);
    if (!other) return 'Marketplace listing';
    return chat.createdBy === currentUserId
      ? `Buying from @${other.username}`
      : `Selling to @${other.username}`;
  }
  const count = chat.participants.length;
  return `${count} ${count === 1 ? 'member' : 'members'}`;
}

// Inbox row text: previews the latest message, falling back to the static subtitle when
// there is none (new chat, or the preview failed to load).
export function getChatPreview(chat: ChatConversation, currentUserId: string | null): string {
  const last = chat.lastMessage;
  if (last) {
    const body = last.isDeleted
      ? 'Message deleted'
      : last.content?.trim() || (last.hasMedia ? 'Sent a photo' : '');
    if (body) {
      return last.senderId === currentUserId ? `You: ${body}` : body;
    }
  }
  return getChatSubtitle(chat, currentUserId);
}

export function countUnread(chats: ChatConversation[]): number {
  return chats.reduce((total, chat) => total + chat.unreadCount, 0);
}

// The folder row stands in for every marketplace chat, so it reports what needs
// attention rather than a single preview.
export function getMarketplaceFolderSubtitle(chats: ChatConversation[]): string {
  const unread = countUnread(chats);
  if (unread > 0)
    return `${formatUnreadCount(unread)} new ${unread === 1 ? 'message' : 'messages'}`;
  return `${chats.length} ${chats.length === 1 ? 'conversation' : 'conversations'}`;
}

export function getInitials(name: string): string {
  const initials = name
    .trim()
    .split(/\s+/)
    // Skip "&" and other symbols, so "Jordan & Grace" becomes "JG", not "J&".
    .filter((word) => /^[\p{L}\p{N}]/u.test(word))
    .slice(0, 2)
    .map((word) => word.charAt(0).toUpperCase())
    .join('');
  return initials || '?';
}

const DAY_MS = 24 * 60 * 60 * 1000;

function startOfDay(date: Date): number {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
}

// Mirrors common messaging apps: time today, weekday this week, date otherwise.
export function formatChatTimestamp(iso: string, now: Date = new Date()): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return '';
  }

  const daysAgo = Math.round((startOfDay(now) - startOfDay(date)) / DAY_MS);
  if (daysAgo <= 0) {
    return date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  }
  if (daysAgo < 7) {
    return date.toLocaleDateString('en-US', { weekday: 'short' });
  }
  if (date.getFullYear() === now.getFullYear()) {
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  }
  return date.toLocaleDateString('en-US', { month: 'numeric', day: 'numeric', year: '2-digit' });
}

function matchesQuery(chat: ChatConversation, query: string, currentUserId: string | null) {
  const names = [
    getChatRowName(chat, currentUserId),
    ...chat.participants.flatMap((participant) => [participant.displayName, participant.username]),
  ];
  return names.some((name) => name.toLowerCase().includes(query));
}

// Splits the activity-ordered list into the inbox sections, preserving that order.
// Channels are club chats only; groups sit with direct messages. Like Messenger,
// marketplace chats live in their own folder, except while searching, when they are
// mixed into the results so a search finds every conversation.
export function groupInbox(
  chats: ChatConversation[],
  query: string,
  currentUserId: string | null,
): ChatInbox {
  const normalizedQuery = query.trim().toLowerCase();
  const visible = normalizedQuery
    ? chats.filter((chat) => matchesQuery(chat, normalizedQuery, currentUserId))
    : chats;

  const isPersonal = (chat: ChatConversation) => chat.type === 'direct' || chat.type === 'group';
  return {
    channels: visible.filter((chat) => chat.type === 'club'),
    messages: visible.filter(
      (chat) => isPersonal(chat) || (normalizedQuery !== '' && chat.type === 'marketplace'),
    ),
    marketplace: normalizedQuery ? [] : visible.filter((chat) => chat.type === 'marketplace'),
  };
}

// The message hook has no setter, so the conversation screen keeps messages it sent
// locally until a reload returns them; ids dedupe the overlap.
export function mergeMessages(loaded: ChatMessage[], sent: ChatMessage[]): ChatMessage[] {
  const byId = new Map<string, ChatMessage>();
  for (const message of [...loaded, ...sent]) {
    byId.set(message.id, message);
  }
  return [...byId.values()].sort(
    (a, b) => a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id),
  );
}

// Back-to-back messages from one person within this gap read as one burst, like iMessage.
export const MESSAGE_GROUP_GAP_MS = 5 * 60 * 1000;

export type ConversationItem =
  | { kind: 'day'; key: string; label: string }
  | {
      kind: 'message';
      key: string;
      message: ChatMessage;
      // First message of a burst: shows the sender's name in group chats.
      startsGroup: boolean;
      // Last message of a burst: shows the time.
      endsGroup: boolean;
    };

function localDayKey(date: Date): string {
  return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
}

export function formatDaySeparator(iso: string, now: Date = new Date()): string {
  const date = new Date(iso);
  const daysAgo = Math.round((startOfDay(now) - startOfDay(date)) / DAY_MS);
  if (daysAgo <= 0) return 'Today';
  if (daysAgo === 1) return 'Yesterday';
  if (daysAgo < 7) return date.toLocaleDateString('en-US', { weekday: 'long' });
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    ...(date.getFullYear() === now.getFullYear() ? {} : { year: 'numeric' }),
  });
}

// The day separator already says which day, so bubbles show only the time.
export function formatMessageTime(iso: string): string {
  return new Date(iso).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
}

// Oldest-first messages become day separators plus messages flagged with where each
// burst starts and ends.
export function buildConversationItems(
  messages: ChatMessage[],
  now: Date = new Date(),
): ConversationItem[] {
  const items: ConversationItem[] = [];
  messages.forEach((message, index) => {
    const date = new Date(message.createdAt);
    const previous = messages[index - 1];
    const next = messages[index + 1];
    const sameBurst = (a: ChatMessage | undefined, b: ChatMessage | undefined) =>
      a !== undefined &&
      b !== undefined &&
      a.senderId === b.senderId &&
      localDayKey(new Date(a.createdAt)) === localDayKey(new Date(b.createdAt)) &&
      Math.abs(new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()) <=
        MESSAGE_GROUP_GAP_MS;

    if (!previous || localDayKey(new Date(previous.createdAt)) !== localDayKey(date)) {
      items.push({
        kind: 'day',
        key: `day-${localDayKey(date)}`,
        label: formatDaySeparator(message.createdAt, now),
      });
    }
    items.push({
      kind: 'message',
      key: message.id,
      message,
      startsGroup: !sameBurst(previous, message),
      endsGroup: !sameBurst(message, next),
    });
  });
  return items;
}

// Same format as Marketplace's listing cards ($48.5, $0), so a listing reads the same in
// chat. Defined here because chat cannot import from the Marketplace feature.
export function formatListingPrice(price: number): string {
  return formatPrice(price);
}

// Groups created without a name would show as "Group chat" in everyone's inbox, so a
// name is built from the members' first names. The database caps titles at 160.
export function defaultGroupTitle(displayNames: string[]): string {
  const firstNames = displayNames.map((name) => name.trim().split(/\s+/)[0]).filter(Boolean);
  let title: string;
  if (firstNames.length <= 2) {
    title = firstNames.join(' & ');
  } else if (firstNames.length === 3) {
    title = `${firstNames[0]}, ${firstNames[1]} & ${firstNames[2]}`;
  } else {
    title = `${firstNames[0]}, ${firstNames[1]} & ${firstNames.length - 2} others`;
  }
  return title.slice(0, 160) || 'Group chat';
}
