import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { ConversationScreen } from './ConversationScreen';
import { useMessageAttachments } from '../attachments.hooks';
import {
  useChatList,
  useChatMessages,
  useMarkChatRead,
  useSendChatMessage,
  useSendChatMessageWithImages,
} from '../hooks';
import { useChatListing } from '../listing.hooks';
import type { ChatConversation, ChatMessage } from '../types';

const ME = 'user-me';
const mockRouter = { back: jest.fn(), canGoBack: jest.fn(() => true), replace: jest.fn() };

jest.mock('expo-router', () => ({ useRouter: () => mockRouter }));
jest.mock(
  'react-native-safe-area-context',
  () => jest.requireActual<{ default: object }>('react-native-safe-area-context/jest/mock').default,
);
jest.mock('../../auth', () => ({ useSession: () => ({ session: { user: { id: 'user-me' } } }) }));
jest.mock('../hooks', () => ({
  useChatList: jest.fn(),
  useChatMessages: jest.fn(),
  useMarkChatRead: jest.fn(),
  useSendChatMessage: jest.fn(),
  useSendChatMessageWithImages: jest.fn(),
}));
jest.mock('../listing.hooks', () => ({ useChatListing: jest.fn() }));
jest.mock('../messagePolling.hooks', () => ({ useMessagePolling: jest.fn() }));
jest.mock('../attachments.hooks', () => ({ useMessageAttachments: jest.fn() }));

type Mutation<Input, Result> = {
  saving: boolean;
  success: boolean;
  error: string | null;
  submit: jest.Mock<(input: Input) => Promise<Result | null>>;
};

function mutation<Input, Result>(error: string | null = null): Mutation<Input, Result> {
  return { saving: false, success: false, error, submit: jest.fn() };
}

const person = (userId: string, displayName: string) => ({
  userId,
  username: displayName.toLowerCase(),
  displayName,
  avatar: null,
  wsuVerified: true,
  role: 'member' as const,
  joinedAt: '',
});

const chat: ChatConversation = {
  id: 'chat-1',
  type: 'direct',
  title: null,
  avatar: null,
  createdBy: ME,
  clubId: null,
  listingId: null,
  createdAt: '2026-11-05T10:00:00.000Z',
  updatedAt: '2026-11-05T10:00:00.000Z',
  membership: { role: 'member', joinedAt: '', lastReadMessageId: null },
  participants: [person(ME, 'Demo Shocker'), person('u-emily', 'Emily Nguyen')],
  lastMessage: null,
  unreadCount: 0,
  listing: null,
};

const message = (id: string, content: string, senderId = 'u-emily'): ChatMessage => ({
  id,
  chatId: 'chat-1',
  senderId,
  content,
  media: null,
  createdAt: '2026-11-05T10:05:00.000Z',
  isDeleted: false,
});

let send: Mutation<unknown, ChatMessage>;
let sendWithPhotos: Mutation<unknown, ChatMessage>;
let markRead: Mutation<unknown, true>;
const reload = jest.fn(() => Promise.resolve());
const attachments = {
  attachments: [] as { key: string; uri: string }[],
  canAdd: true,
  error: null as string | null,
  add: jest.fn(() => Promise.resolve()),
  remove: jest.fn(),
  clear: jest.fn(),
  toUploads: jest.fn(() => [{ data: 'bytes', contentType: 'image/jpeg' }]),
};

function mockMessages(state: { messages?: ChatMessage[]; loading?: boolean; error?: string }) {
  jest.mocked(useChatMessages).mockReturnValue({
    messages: state.messages ?? [],
    loading: state.loading ?? false,
    loadingOlder: false,
    hasMore: false,
    error: state.error ?? null,
    liveConnected: true,
    reload,
    loadOlder: jest.fn(() => Promise.resolve()),
  });
}

async function pressLabel(label: string) {
  await act(() => {
    fireEvent.press(screen.getByLabelText(label));
    return Promise.resolve();
  });
}

describe('ConversationScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    send = mutation();
    sendWithPhotos = mutation();
    markRead = mutation();
    attachments.attachments = [];
    attachments.error = null;
    jest.mocked(useChatList).mockReturnValue({ chats: [chat] } as never);
    jest.mocked(useChatListing).mockReturnValue({ listing: null } as never);
    jest.mocked(useSendChatMessage).mockImplementation(() => send);
    jest.mocked(useSendChatMessageWithImages).mockImplementation(() => sendWithPhotos);
    jest.mocked(useMarkChatRead).mockImplementation(() => markRead as never);
    jest.mocked(useMessageAttachments).mockImplementation(() => attachments as never);
    mockMessages({ messages: [message('m-1', 'Is the lamp still available?')] });
  });

  it("shows the other person's name and the messages, and marks the newest read", () => {
    render(<ConversationScreen chatId="chat-1" />);

    expect(screen.getByRole('header', { name: 'Emily Nguyen' })).toBeTruthy();
    expect(screen.getByText('Is the lamp still available?')).toBeTruthy();
    expect(markRead.submit.mock.calls).toEqual([[{ chatId: 'chat-1', messageId: 'm-1' }]]);
  });

  it('falls back to a generic title before the chat details load', () => {
    jest.mocked(useChatList).mockReturnValue({ chats: [] } as never);
    mockMessages({});
    render(<ConversationScreen chatId="chat-1" />);

    expect(screen.getByRole('header', { name: 'Chat' })).toBeTruthy();
    expect(screen.getByText('No messages yet. Say hello!')).toBeTruthy();
    expect(markRead.submit.mock.calls).toHaveLength(0);
  });

  it('prompts a buyer to ask the seller in an empty marketplace chat', () => {
    jest
      .mocked(useChatList)
      .mockReturnValue({ chats: [{ ...chat, type: 'marketplace', listingId: 'l-1' }] } as never);
    mockMessages({});
    render(<ConversationScreen chatId="chat-1" />);

    expect(screen.getByText('Ask the seller about this listing.')).toBeTruthy();
    expect(jest.mocked(useChatListing).mock.calls.at(-1)).toEqual(['l-1']);
  });

  it('offers a retry when messages fail to load', async () => {
    mockMessages({ error: 'Failed to load chat messages: offline' });
    render(<ConversationScreen chatId="chat-1" />);

    expect(screen.getByRole('alert').props.children).toBe('Failed to load chat messages: offline');
    await pressLabel('Retry loading messages');
    expect(reload.mock.calls).toHaveLength(1);
  });

  it('sends a trimmed text message and clears the draft', async () => {
    send.submit.mockResolvedValue(message('m-2', 'Yes!', ME));
    render(<ConversationScreen chatId="chat-1" />);

    fireEvent.changeText(screen.getByLabelText('Message'), '  Yes!  ');
    await pressLabel('Send message');

    expect(send.submit.mock.calls).toEqual([[{ chatId: 'chat-1', content: 'Yes!' }]]);
    expect(screen.getByText('Yes!')).toBeTruthy();
    expect(screen.getByLabelText('Message').props.value).toBe('');
    expect(attachments.clear.mock.calls).toHaveLength(1);
  });

  it('does not send an empty message', async () => {
    render(<ConversationScreen chatId="chat-1" />);

    fireEvent.changeText(screen.getByLabelText('Message'), '   ');
    await pressLabel('Send message');

    expect(send.submit.mock.calls).toHaveLength(0);
  });

  it('sends attached photos with an optional caption', async () => {
    attachments.attachments = [{ key: 'p-1', uri: 'file:///p.jpg' }];
    sendWithPhotos.submit.mockResolvedValue(message('m-3', '', ME));
    render(<ConversationScreen chatId="chat-1" />);

    await pressLabel('Send message');

    expect(sendWithPhotos.submit.mock.calls).toEqual([
      [
        {
          message: { chatId: 'chat-1', content: null },
          images: [{ data: 'bytes', contentType: 'image/jpeg' }],
        },
      ],
    ]);
  });

  it('keeps the draft and shows the error when sending fails', async () => {
    send = mutation('Failed to send chat message: offline');
    send.submit.mockResolvedValue(null);
    render(<ConversationScreen chatId="chat-1" />);

    fireEvent.changeText(screen.getByLabelText('Message'), 'Still there?');
    await pressLabel('Send message');

    expect(screen.getByRole('alert').props.children).toBe('Failed to send chat message: offline');
    expect(screen.getByLabelText('Message').props.value).toBe('Still there?');
  });

  it('goes back, or to the inbox when opened from a link', () => {
    render(<ConversationScreen chatId="chat-1" />);
    fireEvent.press(screen.getByLabelText('Back'));
    expect(mockRouter.back.mock.calls).toHaveLength(1);

    mockRouter.canGoBack.mockReturnValue(false);
    fireEvent.press(screen.getByLabelText('Back'));
    expect(mockRouter.replace.mock.calls).toEqual([['/chat']]);
  });
});
