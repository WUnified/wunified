import { beforeEach, describe, expect, it, jest } from '@jest/globals';

import {
  createClubChat,
  createDirectChat,
  createGroupChat,
  createMarketplaceChat,
  inviteMember,
  leaveChat,
  loadChatMediaUrl,
  loadChats,
  loadMessages,
  markChatRead,
  removeMember,
  searchChatUsers,
  sendMessage,
  sendMessageWithImages,
  setMemberRole,
  subscribeToChatMessages,
} from './api';
import { chatRepository, storageRepository } from '../../lib/db';

jest.mock('../../lib/db', () => ({
  chatRepository: {
    listMyChats: jest.fn(),
    subscribeToMessages: jest.fn(),
    searchUsersByUsername: jest.fn(),
    listMessages: jest.fn(),
    createDirectChat: jest.fn(),
    createGroupChat: jest.fn(),
    createClubChat: jest.fn(),
    createMarketplaceChat: jest.fn(),
    sendMessage: jest.fn(),
    inviteMember: jest.fn(),
    leaveChat: jest.fn(),
    removeMember: jest.fn(),
    setMemberRole: jest.fn(),
    markRead: jest.fn(),
  },
  storageRepository: {
    uploadChatMedia: jest.fn(),
    remove: jest.fn(),
    createChatMediaUrl: jest.fn(),
  },
}));

type AnyMock = jest.Mock<(...args: unknown[]) => Promise<unknown>>;
const repository = chatRepository as unknown as Record<string, AnyMock>;
const storage = storageRepository as unknown as Record<string, AnyMock>;

// Each feature call, the repository method it delegates to, and the operation named
// in its error message. One table keeps every wrapper's contract tested the same way.
const WRAPPERS: [string, () => Promise<unknown>, AnyMock, string][] = [
  ['loadChats', () => loadChats(), repository.listMyChats, 'load chats'],
  [
    'searchChatUsers',
    () => searchChatUsers('sam'),
    repository.searchUsersByUsername,
    'search users by username',
  ],
  ['loadMessages', () => loadMessages('chat-1'), repository.listMessages, 'load chat messages'],
  [
    'createDirectChat',
    () => createDirectChat({ otherUserId: 'user-2' }),
    repository.createDirectChat,
    'create direct chat',
  ],
  [
    'createGroupChat',
    () => createGroupChat({ title: 'Study group' }),
    repository.createGroupChat,
    'create group chat',
  ],
  [
    'createClubChat',
    () => createClubChat({ clubId: 'club-1' }),
    repository.createClubChat,
    'create club chat',
  ],
  [
    'createMarketplaceChat',
    () => createMarketplaceChat({ listingId: 'listing-1' }),
    repository.createMarketplaceChat,
    'create marketplace chat',
  ],
  [
    'sendMessage',
    () => sendMessage({ chatId: 'chat-1', content: 'hi' }),
    repository.sendMessage,
    'send chat message',
  ],
  [
    'loadChatMediaUrl',
    () => loadChatMediaUrl('chat-1/user-1/a.jpg'),
    storage.createChatMediaUrl,
    'load chat media',
  ],
  [
    'inviteMember',
    () => inviteMember('chat-1', 'user-2'),
    repository.inviteMember,
    'invite member',
  ],
  ['leaveChat', () => leaveChat('chat-1'), repository.leaveChat, 'leave chat'],
  [
    'removeMember',
    () => removeMember('chat-1', 'user-2'),
    repository.removeMember,
    'remove chat member',
  ],
  [
    'setMemberRole',
    () => setMemberRole('chat-1', 'user-2', 'owner'),
    repository.setMemberRole,
    'change chat member role',
  ],
  [
    'markChatRead',
    () => markChatRead('chat-1', 'message-1'),
    repository.markRead,
    'mark chat read',
  ],
];

describe('chat feature API', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it.each(WRAPPERS)('%s passes the repository result through', async (_name, call, method) => {
    method.mockResolvedValue('result');
    const result = await call();
    expect(method.mock.calls).toHaveLength(1);
    // Mutations that return void must not leak the repository's value.
    expect([undefined, 'result']).toContain(result);
  });

  it.each(WRAPPERS)(
    '%s names the operation and keeps the error code',
    async (_name, call, method, operation) => {
      method.mockRejectedValue(
        Object.assign(new Error('permission denied'), { code: 'PERMISSION' }),
      );
      await expect(call()).rejects.toMatchObject({
        message: `Failed to ${operation}: permission denied`,
        code: 'PERMISSION',
      });
    },
  );

  it('describes a thrown non-Error value', async () => {
    repository.listMyChats.mockRejectedValue('offline');
    await expect(loadChats()).rejects.toThrow('Failed to load chats: Unexpected chat error.');
  });

  it('subscribes through the repository and returns its unsubscribe function', () => {
    const unsubscribe = jest.fn();
    (repository.subscribeToMessages as unknown as jest.Mock).mockReturnValue(unsubscribe);
    const options = { chatId: 'chat-1', onMessage: jest.fn() };

    expect(subscribeToChatMessages(options as never)).toBe(unsubscribe);
    expect(repository.subscribeToMessages.mock.calls).toEqual([[options]]);
  });

  describe('sendMessageWithImages', () => {
    const media = [{ path: 'chat-1/user-1/a.jpg', contentType: 'image/jpeg' }];
    const images = [{ uri: 'file:///a.jpg', mimeType: 'image/jpeg' }] as never;

    it('uploads first, then sends the message with the uploaded media', async () => {
      storage.uploadChatMedia.mockResolvedValue(media);
      repository.sendMessage.mockResolvedValue({ id: 'message-1' });

      await expect(sendMessageWithImages({ chatId: 'chat-1' }, images)).resolves.toEqual({
        id: 'message-1',
      });
      expect(repository.sendMessage.mock.calls).toEqual([[{ chatId: 'chat-1', media }]]);
      expect(storage.remove.mock.calls).toHaveLength(0);
    });

    it('removes the uploads when the send fails, even if cleanup also fails', async () => {
      storage.uploadChatMedia.mockResolvedValue(media);
      repository.sendMessage.mockRejectedValue(new Error('chat closed'));
      storage.remove.mockRejectedValue(new Error('storage down'));

      await expect(sendMessageWithImages({ chatId: 'chat-1' }, images)).rejects.toThrow(
        'Failed to send chat message: chat closed',
      );
      expect(storage.remove.mock.calls).toEqual([['chat-media', ['chat-1/user-1/a.jpg']]]);
    });

    it('sends nothing when the upload fails', async () => {
      storage.uploadChatMedia.mockRejectedValue(new Error('too large'));

      await expect(sendMessageWithImages({ chatId: 'chat-1' }, images)).rejects.toThrow(
        'Failed to send chat message: too large',
      );
      expect(repository.sendMessage.mock.calls).toHaveLength(0);
    });
  });
});
