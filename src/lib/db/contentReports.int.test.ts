import { beforeAll, describe, expect, it } from '@jest/globals';

import { BoardPostsRepository } from './board_posts';
import { ChatRepository } from './chat';
import { ContentReportsRepository } from './contentReports';
import { StorageRepository } from './storage';
import {
  SEED,
  createAnonClient,
  signInAs,
  uniqueSuffix,
  type TestClient,
} from '../../test/integration/clients';

describe('board and message reports', () => {
  let author: TestClient;
  let participant: TestClient;
  let outsider: TestClient;
  let admin: TestClient;

  beforeAll(async () => {
    author = await signInAs('maya');
    participant = await signInAs('jordan');
    outsider = await signInAs('samir');
    admin = await signInAs('moderator');
  });

  async function createPost() {
    return new BoardPostsRepository(author).createPost({
      title: `Report test ${uniqueSuffix()}`,
      body: 'Original post body',
    });
  }

  async function createChat() {
    return new ChatRepository(author).createGroupChat({
      title: `Report chat ${uniqueSuffix()}`,
      initialMemberIds: [SEED.users.jordan.id],
    });
  }

  async function createMessageWithImage() {
    const chat = await createChat();
    const storage = new StorageRepository(author);
    const [image] = await storage.uploadChatMedia(chat.id, [
      { data: new Uint8Array([0xff, 0xd8, 0xff, 0xd9]).buffer, contentType: 'image/jpeg' },
    ]);
    const message = await new ChatRepository(author).sendMessage({
      chatId: chat.id,
      content: 'Private reported text',
      media: [image],
    });
    return { chat, image, message };
  }

  it('reports a post and lets only an admin inspect and act on the snapshot', async () => {
    const post = await createPost();
    const comment = await new BoardPostsRepository(participant).createComment({
      post_id: post.id,
      body: 'A reply',
    });
    const reportId = await new ContentReportsRepository(participant).submit(
      'board_post',
      post.id,
      'Spam',
      'Details',
    );
    const moderation = new ContentReportsRepository(admin);

    expect(
      (await moderation.listReports({ targetType: 'board_post', status: 'open' })).find(
        (report) => report.id === reportId,
      ),
    ).toMatchObject({
      targetId: post.id,
      authorId: SEED.users.maya.id,
      reporterId: SEED.users.jordan.id,
      snapshotTitle: post.title,
      snapshotBody: 'Original post body',
      details: 'Details',
    });
    await expect(new ContentReportsRepository(participant).listReports()).rejects.toMatchObject({
      code: 'PERMISSION',
    });
    await expect(
      new ContentReportsRepository(participant).resolve(reportId, 'hide', 'No'),
    ).rejects.toMatchObject({
      code: 'PERMISSION',
    });

    await moderation.resolve(reportId, 'hide', 'Violation');
    expect(
      (await createAnonClient().from('board_posts').select('id').eq('id', post.id)).data,
    ).toEqual([]);
    expect(
      (await createAnonClient().from('board_comments').select('id').eq('id', comment.id)).data,
    ).toEqual([]);
    expect(
      (await participant.from('board_comments').select('id').eq('id', comment.id)).data,
    ).toEqual([]);
    expect(
      (await author.from('board_comments').select('id').eq('id', comment.id)).data,
    ).toHaveLength(1);
    expect((await author.from('board_posts').select('id').eq('id', post.id)).data).toHaveLength(1);
    expect(
      (await new BoardPostsRepository(author).listPosts()).items.map((item) => item.id),
    ).not.toContain(post.id);
    await expect(
      new BoardPostsRepository(participant).createComment({ post_id: post.id, body: 'No' }),
    ).rejects.toMatchObject({
      code: 'PERMISSION',
    });
    await expect(
      new BoardPostsRepository(author).createComment({ post_id: post.id, body: 'No' }),
    ).rejects.toMatchObject({ code: 'PERMISSION' });
    await moderation.restore('board_post', post.id, 'Reconsidered');
    expect(
      (await createAnonClient().from('board_comments').select('id').eq('id', comment.id)).data,
    ).toHaveLength(1);
    expect(await moderation.listActions('board_post', post.id)).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ action: 'hide', reportId }),
        expect.objectContaining({ action: 'restore' }),
      ]),
    );
  });

  it('hides and restores individual comments without affecting the post', async () => {
    const post = await createPost();
    const comment = await new BoardPostsRepository(participant).createComment({
      post_id: post.id,
      body: 'Reported comment',
    });
    const reportId = await new ContentReportsRepository(author).submit(
      'board_comment',
      comment.id,
      'Abuse',
    );
    const moderation = new ContentReportsRepository(admin);

    await moderation.resolve(reportId, 'hide', 'Violation');
    expect(
      (await new BoardPostsRepository(createAnonClient()).listComments(post.id)).items,
    ).toEqual([]);
    expect(
      (await participant.from('board_comments').select('id').eq('id', comment.id)).data,
    ).toHaveLength(1);
    expect((await new BoardPostsRepository(participant).listComments(post.id)).items).toEqual([]);
    expect(
      (await createAnonClient().from('board_posts').select('id').eq('id', post.id)).data,
    ).toHaveLength(1);
    const attemptedUnhide = await participant
      .from('board_comments')
      .update({ moderation_hidden: false })
      .eq('id', comment.id);
    expect(attemptedUnhide.error?.code).toBe('42501');
    await moderation.restore('board_comment', comment.id, 'Reconsidered');
    expect(
      (await new BoardPostsRepository(createAnonClient()).listComments(post.id)).items.map(
        (item) => item.id,
      ),
    ).toContain(comment.id);
  });

  it('prevents forging moderation flags and reports, and rejects duplicate or invalid reports', async () => {
    const post = await createPost();
    const reports = new ContentReportsRepository(participant);
    await reports.submit('board_post', post.id, 'Spam');

    await expect(reports.submit('board_post', post.id, 'Spam')).rejects.toMatchObject({
      code: 'VALIDATION',
    });
    await expect(reports.submit('board_post', post.id, ' ')).rejects.toMatchObject({
      code: 'VALIDATION',
    });
    await expect(
      new ContentReportsRepository(createAnonClient()).submit('board_post', post.id, 'Spam'),
    ).rejects.toMatchObject({
      code: 'UNAUTHENTICATED',
    });
    const update = await author
      .from('board_posts')
      .update({ moderation_hidden: true })
      .eq('id', post.id);
    expect(update.error?.code).toBe('42501');
    const insert = await author.from('board_posts').insert({
      author_id: SEED.users.maya.id,
      title: 'Spoof',
      body: 'Spoof',
      moderation_hidden: true,
    });
    expect(insert.error?.code).toBe('42501');
    const forged = await admin.from('content_moderation_actions').insert({
      target_type: 'board_post',
      target_id: post.id,
      action: 'hide',
      reason: 'Forged',
    });
    expect(forged.error?.code).toBe('42501');
  });

  it('keeps post evidence after deletion and permits dismissing the report', async () => {
    const post = await createPost();
    const reportId = await new ContentReportsRepository(participant).submit(
      'board_post',
      post.id,
      'Spam',
    );
    const { error } = await author.from('board_posts').delete().eq('id', post.id);
    expect(error).toBeNull();
    const moderation = new ContentReportsRepository(admin);

    expect((await moderation.listReports()).find((report) => report.id === reportId)).toMatchObject(
      {
        targetId: post.id,
        snapshotTitle: post.title,
        snapshotBody: post.body,
      },
    );
    await expect(moderation.resolve(reportId, 'hide', 'Gone')).rejects.toMatchObject({
      code: 'NOT_FOUND',
    });
    await moderation.resolve(reportId, 'dismiss', 'Deleted by author');
    expect(await moderation.listActions('board_post', post.id)).toEqual([
      expect.objectContaining({ action: 'dismiss', reportId }),
    ]);
  });

  it('restricts message reports to chat members and admin access to the reported message only', async () => {
    const { chat, image, message } = await createMessageWithImage();
    const [otherImage] = await new StorageRepository(author).uploadChatMedia(chat.id, [
      { data: new Uint8Array([0xff, 0xd8, 0xff, 0xd9]).buffer, contentType: 'image/jpeg' },
    ]);
    const otherMessage = await new ChatRepository(author).sendMessage({
      chatId: chat.id,
      content: 'Not reported',
      media: [otherImage],
    });
    await expect(
      new ContentReportsRepository(outsider).submit('chat_message', message.id, 'Abuse'),
    ).rejects.toMatchObject({
      code: 'NOT_FOUND',
    });
    const reportId = await new ContentReportsRepository(participant).submit(
      'chat_message',
      message.id,
      'Abuse',
    );
    const moderation = new ContentReportsRepository(admin);

    expect(
      (await moderation.listReports({ targetType: 'chat_message' })).find(
        (report) => report.id === reportId,
      ),
    ).toMatchObject({
      targetId: message.id,
      snapshotBody: 'Private reported text',
      snapshotMedia: [image],
    });
    expect((await new ChatRepository(admin).listMessages(chat.id)).messages).toEqual([]);
    expect((await admin.from('chat_messages').select('id').eq('id', otherMessage.id)).data).toEqual(
      [],
    );
    expect((await admin.from('content_reports').select('id').eq('id', reportId)).data).toHaveLength(
      1,
    );
    expect(
      (await participant.from('content_reports').select('id').eq('id', reportId)).data,
    ).toEqual([]);
    const signed = await new StorageRepository(admin).createChatMediaUrl(image.path);
    expect((await fetch(signed)).status).toBe(200);
    await expect(
      new StorageRepository(admin).createChatMediaUrl(otherImage.path),
    ).rejects.toMatchObject({ code: 'STORAGE' });
  });

  it('tombstones a message and blocks fresh member media access until restoration', async () => {
    const { chat, image, message } = await createMessageWithImage();
    const reportId = await new ContentReportsRepository(participant).submit(
      'chat_message',
      message.id,
      'Abuse',
    );
    const moderation = new ContentReportsRepository(admin);

    await moderation.resolve(reportId, 'hide', 'Violation');
    expect((await new ChatRepository(participant).listMessages(chat.id)).messages).toEqual([
      expect.objectContaining({
        id: message.id,
        content: 'Message removed by moderation',
        media: null,
      }),
    ]);
    const raw = await participant
      .from('chat_messages')
      .select('content,media')
      .eq('id', message.id)
      .single();
    expect(raw.data).toMatchObject({ content: 'Message removed by moderation', media: null });
    await expect(
      new StorageRepository(participant).createChatMediaUrl(image.path),
    ).rejects.toMatchObject({ code: 'STORAGE' });
    expect(
      (await fetch(await new StorageRepository(admin).createChatMediaUrl(image.path))).status,
    ).toBe(200);
    const attemptedUnhide = await author
      .from('chat_messages')
      .update({ moderation_hidden: false })
      .eq('id', message.id);
    expect(attemptedUnhide.error?.code).toBe('42501');

    await moderation.restore('chat_message', message.id, 'Reconsidered');
    expect((await new ChatRepository(participant).listMessages(chat.id)).messages).toEqual([
      expect.objectContaining({ id: message.id, content: 'Private reported text', media: [image] }),
    ]);
    expect(
      (await fetch(await new StorageRepository(participant).createChatMediaUrl(image.path))).status,
    ).toBe(200);
    expect(await moderation.listActions('chat_message', message.id)).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ action: 'hide', reportId }),
        expect.objectContaining({ action: 'restore' }),
      ]),
    );
  });

  it('keeps an image accessible when a different visible message also references it', async () => {
    const { chat, image, message } = await createMessageWithImage();
    await new ChatRepository(author).sendMessage({ chatId: chat.id, media: [image] });
    const reportId = await new ContentReportsRepository(participant).submit(
      'chat_message',
      message.id,
      'Abuse',
    );

    await new ContentReportsRepository(admin).resolve(reportId, 'hide', 'Violation');

    const url = await new StorageRepository(participant).createChatMediaUrl(image.path);
    expect((await fetch(url)).status).toBe(200);
  });

  it('serializes competing decisions and records only one action', async () => {
    const post = await createPost();
    const reports = new ContentReportsRepository(participant);
    const reportId = await reports.submit('board_post', post.id, 'Spam');
    const moderation = new ContentReportsRepository(admin);

    const outcomes = await Promise.allSettled([
      moderation.resolve(reportId, 'hide', 'First'),
      moderation.resolve(reportId, 'dismiss', 'Second'),
    ]);

    expect(outcomes.filter((outcome) => outcome.status === 'fulfilled')).toHaveLength(1);
    expect(outcomes.filter((outcome) => outcome.status === 'rejected')).toHaveLength(1);
    expect(await moderation.listActions('board_post', post.id)).toHaveLength(1);
  });

  it('does not deadlock a duplicate report racing a hide decision', async () => {
    const { message } = await createMessageWithImage();
    const reports = new ContentReportsRepository(participant);
    const reportId = await reports.submit('chat_message', message.id, 'Abuse');
    const moderation = new ContentReportsRepository(admin);

    const [decision, duplicate] = await Promise.allSettled([
      moderation.resolve(reportId, 'hide', 'Violation'),
      reports.submit('chat_message', message.id, 'Abuse'),
    ]);

    expect(decision.status).toBe('fulfilled');
    expect(duplicate.status).toBe('rejected');
    if (duplicate.status === 'rejected') {
      expect(duplicate.reason).toMatchObject({
        code: expect.stringMatching(/^(VALIDATION|NOT_FOUND)$/),
      });
    }
    expect(await moderation.listActions('chat_message', message.id)).toHaveLength(1);
  });

  it('preserves reported evidence when the sender deletes the message or its image', async () => {
    const { image, message } = await createMessageWithImage();
    const reportId = await new ContentReportsRepository(participant).submit(
      'chat_message',
      message.id,
      'Abuse',
    );
    const deleted = await author
      .from('chat_messages')
      .update({ is_deleted: true })
      .eq('id', message.id);
    expect(deleted.error).toBeNull();
    const { error } = await author.storage.from('chat-media').remove([image.path]);
    expect(error).not.toBeNull();

    const moderation = new ContentReportsRepository(admin);
    expect((await moderation.listReports()).find((report) => report.id === reportId)).toMatchObject(
      {
        snapshotBody: 'Private reported text',
        snapshotMedia: [image],
      },
    );
    expect(
      (await fetch(await new StorageRepository(admin).createChatMediaUrl(image.path))).status,
    ).toBe(200);
    await expect(moderation.resolve(reportId, 'hide', 'Already deleted')).rejects.toMatchObject({
      code: 'NOT_FOUND',
    });
    await moderation.resolve(reportId, 'dismiss', 'Already deleted');
  });

  it('does not undo a sender deletion when restoring a hidden message', async () => {
    const { chat, message } = await createMessageWithImage();
    const reportId = await new ContentReportsRepository(participant).submit(
      'chat_message',
      message.id,
      'Abuse',
    );
    const moderation = new ContentReportsRepository(admin);
    await moderation.resolve(reportId, 'hide', 'Violation');
    const deleted = await author
      .from('chat_messages')
      .update({ is_deleted: true })
      .eq('id', message.id);
    expect(deleted.error).toBeNull();

    await moderation.restore('chat_message', message.id, 'Reconsidered');
    expect((await new ChatRepository(participant).listMessages(chat.id)).messages).toEqual([
      expect.objectContaining({ id: message.id, isDeleted: true, content: null, media: null }),
    ]);
    const raw = await participant
      .from('chat_messages')
      .select('content,media')
      .eq('id', message.id)
      .single();
    expect(raw.data).toMatchObject({ content: 'Message removed by moderation', media: null });
  });
});
