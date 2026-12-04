import { beforeAll, describe, expect, it } from '@jest/globals';

import { BoardPostsRepository } from './board_posts';
import { ChatRepository } from './chat';
import { ContentReportsRepository } from './contentReports';
import { ListingReportsRepository } from './listingReports';
import { ListingsRepository } from './listings';
import { StorageRepository } from './storage';
import { UserModerationRepository } from './userModeration';
import {
  SEED,
  createAnonClient,
  signInAs,
  signUpNewUser,
  uniqueSuffix,
  type TestClient,
} from '../../test/integration/clients';

describe('user write restrictions and moderation history', () => {
  let admin: TestClient;
  let reporter: TestClient;

  beforeAll(async () => {
    admin = await signInAs('moderator');
    reporter = await signInAs('jordan');
  });

  it('enforces a restriction on existing sessions, direct writes, RPCs, reports, and storage', async () => {
    const { client, userId } = await signUpNewUser();
    const board = new BoardPostsRepository(client);
    const chat = new ChatRepository(client);
    const storage = new StorageRepository(client);
    const post = await board.createPost({ title: `Before ${uniqueSuffix()}`, body: 'Visible' });
    const conversation = await chat.createGroupChat({
      title: 'Restriction test',
      initialMemberIds: [SEED.users.jordan.id],
    });
    const image = await storage.uploadAvatar({
      data: new Uint8Array([0xff, 0xd8, 0xff, 0xd9]).buffer,
      contentType: 'image/jpeg',
    });
    const moderation = new UserModerationRepository(admin);

    await moderation.restrict(userId, 'Repeated violations');
    expect(await moderation.getRestriction(userId)).toMatchObject({
      userId,
      reason: 'Repeated violations',
      expiresAt: null,
    });
    expect(await new UserModerationRepository(client).getMyRestriction()).toEqual({
      expiresAt: null,
    });
    expect((await board.listPosts()).items.some((item) => item.id === post.id)).toBe(true);
    expect((await chat.listMessages(conversation.id)).messages).toEqual([]);
    await expect(board.createPost({ title: 'Blocked', body: 'Blocked' })).rejects.toMatchObject({
      code: 'PERMISSION',
    });
    const deletePost = await client.from('board_posts').delete().eq('id', post.id);
    expect(deletePost.error?.code).toBe('42501');
    await expect(
      chat.sendMessage({ chatId: conversation.id, content: 'Blocked' }),
    ).rejects.toMatchObject({
      code: 'PERMISSION',
    });
    await expect(
      chat.createGroupChat({ title: 'Blocked RPC', initialMemberIds: [SEED.users.jordan.id] }),
    ).rejects.toMatchObject({ code: 'PERMISSION' });
    await expect(
      new ContentReportsRepository(client).submit(
        'board_post',
        SEED.boardPosts.mayaStudyGroup,
        'Spam',
      ),
    ).rejects.toMatchObject({ code: 'PERMISSION' });
    await expect(
      storage.uploadAvatar({
        data: new Uint8Array([0xff, 0xd8, 0xff, 0xd9]).buffer,
        contentType: 'image/jpeg',
      }),
    ).rejects.toThrow();
    await expect(storage.remove('avatars', [image.path])).rejects.toThrow();
    expect((await fetch(storage.getPublicUrl('avatars', image.path))).status).toBe(200);

    await moderation.unrestrict(userId, 'Review complete');
    expect(await moderation.getRestriction(userId)).toBeNull();
    expect(await new UserModerationRepository(client).getMyRestriction()).toBeNull();
    await expect(
      board.createPost({ title: 'Allowed again', body: 'Allowed' }),
    ).resolves.toMatchObject({
      authorId: userId,
    });
    expect(await moderation.listHistory(userId)).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ action: 'restrict', reason: 'Repeated violations' }),
        expect.objectContaining({ action: 'unrestrict', reason: 'Review complete' }),
      ]),
    );
  });

  it('automatically expires temporary restrictions and permits a later restriction', async () => {
    const { client, userId } = await signUpNewUser();
    const moderation = new UserModerationRepository(admin);
    const expiresAt = new Date(Date.now() + 3000).toISOString();
    await moderation.restrict(userId, 'Temporary', expiresAt);
    expect(await new UserModerationRepository(client).getMyRestriction()).toEqual({
      expiresAt: expect.any(String),
    });
    const remaining = Date.parse(expiresAt) - Date.now();
    if (remaining > 0) await new Promise((resolve) => setTimeout(resolve, remaining + 200));
    expect(await new UserModerationRepository(client).getMyRestriction()).toBeNull();
    await expect(
      new BoardPostsRepository(client).createPost({ title: 'After expiry', body: 'Allowed' }),
    ).resolves.toMatchObject({ authorId: userId });
    await moderation.restrict(userId, 'New restriction');
    expect(await moderation.getRestriction(userId)).toMatchObject({ expiresAt: null });
  }, 10000);

  it('limits restriction controls and history to admins and protects administrators', async () => {
    const { client, userId } = await signUpNewUser();
    const moderation = new UserModerationRepository(admin);
    await expect(new UserModerationRepository(client).restrict(userId, 'No')).rejects.toMatchObject(
      {
        code: 'PERMISSION',
      },
    );
    await expect(new UserModerationRepository(client).listHistory(userId)).rejects.toMatchObject({
      code: 'PERMISSION',
    });
    await expect(new UserModerationRepository(client).getRestriction(userId)).rejects.toMatchObject(
      {
        code: 'PERMISSION',
      },
    );
    await expect(
      new UserModerationRepository(createAnonClient()).listHistory(userId),
    ).rejects.toMatchObject({
      code: 'UNAUTHENTICATED',
    });
    await expect(moderation.restrict(SEED.users.moderator.id, 'No')).rejects.toMatchObject({
      code: 'PERMISSION',
    });
    await expect(moderation.restrict(SEED.users.moderator2.id, 'No')).rejects.toMatchObject({
      code: 'PERMISSION',
    });
    await expect(moderation.restrict(userId, ' ')).rejects.toMatchObject({ code: 'VALIDATION' });
    const { data: sessionData, error: sessionError } = await admin.auth.getSession();
    expect(sessionError).toBeNull();
    if (!sessionData.session) throw new Error('The admin test session is missing.');
    const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
    const anonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
    if (!url || !anonKey) throw new Error('Supabase test environment is missing.');
    for (const rpc of ['get_user_write_restriction', 'list_user_moderation_history']) {
      const response = await fetch(`${url}/rest/v1/rpc/${rpc}`, {
        method: 'POST',
        headers: {
          apikey: anonKey,
          Authorization: `Bearer ${sessionData.session.access_token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ target_user_id: null }),
      });
      expect(response.status).toBe(400);
      expect(await response.json()).toMatchObject({ code: '22023' });
    }
    await expect(
      moderation.restrict(userId, 'Expired', '2000-01-01T00:00:00.000Z'),
    ).rejects.toMatchObject({ code: 'VALIDATION' });
    await expect(moderation.restrict(userId, 'Invalid date', 'not-a-date')).rejects.toMatchObject({
      code: 'VALIDATION',
    });
    await moderation.restrict(userId, 'Valid');
    await expect(moderation.restrict(userId, 'Duplicate')).rejects.toMatchObject({
      code: 'VALIDATION',
    });
    const hiddenRestrictions = await client
      .from('user_write_restrictions')
      .select('user_id')
      .eq('user_id', userId);
    expect(hiddenRestrictions.error).toBeNull();
    expect(hiddenRestrictions.data).toEqual([]);
    const forged = await admin.from('user_restriction_actions').insert({
      subject_user_id: userId,
      action: 'unrestrict',
      reason: 'Forged',
    });
    expect(forged.error?.code).toBe('42501');
    await moderation.unrestrict(userId, 'Done');
    await expect(moderation.unrestrict(userId, 'Already removed')).rejects.toMatchObject({
      code: 'NOT_FOUND',
    });
  });

  it('attributes content decisions and deleted-listing decisions to the correct user', async () => {
    const { client, userId } = await signUpNewUser();
    const post = await new BoardPostsRepository(client).createPost({
      title: `History ${uniqueSuffix()}`,
      body: 'Reported post',
    });
    const listing = await new ListingsRepository(client).create({
      title: `History ${uniqueSuffix()}`,
      description: 'Reported listing',
      category: 'general',
      price: 10,
    });
    const contentReport = await new ContentReportsRepository(reporter).submit(
      'board_post',
      post.id,
      'Spam',
    );
    const listingReport = await new ListingReportsRepository(reporter).submit(listing.id, 'Spam');
    const contentModeration = new ContentReportsRepository(admin);
    await contentModeration.resolve(contentReport, 'hide', 'Removed');
    await contentModeration.restore('board_post', post.id, 'Restored');
    const deleted = await client.from('market_listings').delete().eq('id', listing.id);
    expect(deleted.error).toBeNull();
    await new ListingReportsRepository(admin).resolve(listingReport, 'dismiss', 'Already deleted');

    const history = await new UserModerationRepository(admin).listHistory(userId);
    expect(history).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ action: 'hide', targetType: 'board_post', targetId: post.id }),
        expect.objectContaining({ action: 'restore', targetType: 'board_post', targetId: post.id }),
        expect.objectContaining({
          action: 'dismiss',
          targetType: 'listing',
          targetId: listing.id,
          reportId: listingReport,
        }),
      ]),
    );
    expect(
      (await new UserModerationRepository(admin).listHistory(SEED.users.jordan.id)).some(
        (item) => item.targetId === post.id || item.targetId === listing.id,
      ),
    ).toBe(false);
  });

  it('records comment and message decisions against their author, not their reporter', async () => {
    const { client, userId } = await signUpNewUser();
    const post = await new BoardPostsRepository(reporter).createPost({
      title: `Parent ${uniqueSuffix()}`,
      body: 'Discussion',
    });
    const comment = await new BoardPostsRepository(client).createComment({
      post_id: post.id,
      body: 'Reported comment',
    });
    const chat = await new ChatRepository(client).createGroupChat({
      title: 'Reported message',
      initialMemberIds: [SEED.users.jordan.id],
    });
    const message = await new ChatRepository(client).sendMessage({
      chatId: chat.id,
      content: 'Reported message',
    });
    const reports = new ContentReportsRepository(reporter);
    const commentReport = await reports.submit('board_comment', comment.id, 'Abuse');
    const messageReport = await reports.submit('chat_message', message.id, 'Abuse');
    const moderation = new ContentReportsRepository(admin);
    await moderation.resolve(commentReport, 'hide', 'Comment violation');
    await moderation.resolve(messageReport, 'hide', 'Message violation');
    await moderation.restore('chat_message', message.id, 'Reconsidered');

    const history = await new UserModerationRepository(admin).listHistory(userId);
    expect(history).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          action: 'hide',
          targetType: 'board_comment',
          targetId: comment.id,
        }),
        expect.objectContaining({
          action: 'hide',
          targetType: 'chat_message',
          targetId: message.id,
        }),
        expect.objectContaining({
          action: 'restore',
          targetType: 'chat_message',
          targetId: message.id,
        }),
      ]),
    );
    expect(
      await new UserModerationRepository(admin).listHistory(userId, { limit: 1, offset: 1 }),
    ).toHaveLength(1);
    expect(
      (await new UserModerationRepository(admin).listHistory(SEED.users.jordan.id)).some(
        (item) => item.targetId === comment.id || item.targetId === message.id,
      ),
    ).toBe(false);
  });

  it('serializes competing restrictions without duplicating audit actions', async () => {
    const { userId } = await signUpNewUser();
    const moderation = new UserModerationRepository(admin);
    const results = await Promise.allSettled([
      moderation.restrict(userId, 'First'),
      moderation.restrict(userId, 'Second'),
    ]);
    expect(results.filter((result) => result.status === 'fulfilled')).toHaveLength(1);
    expect(results.filter((result) => result.status === 'rejected')).toHaveLength(1);
    expect(
      (await moderation.listHistory(userId)).filter((item) => item.action === 'restrict'),
    ).toHaveLength(1);
  });
});
