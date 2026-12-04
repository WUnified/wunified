import { beforeAll, describe, expect, it } from '@jest/globals';

import { deleteCurrentAccount } from './account';
import { BoardPostsRepository } from './board_posts';
import { ChatRepository } from './chat';
import { ClubMembershipsRepository } from './club_memberships';
import { ClubsRepository } from './clubs';
import { ContentReportsRepository } from './contentReports';
import { EventsRepository } from './events';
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

// Returns a new user with one of everything, plus the IDs needed to check what
// survives: a listing another student messaged about, a post, an event, a club only
// they own, and a club they founded but now co-own with Maya.
async function userWithContent(maya: TestClient) {
  const { client, userId } = await signUpNewUser();
  const suffix = uniqueSuffix();

  const listing = await new ListingsRepository(client).create({
    title: `Account deletion lamp ${suffix}`,
    description: 'Deleted with its seller.',
    category: 'general',
    price: 12,
  });
  const buyerChat = await new ChatRepository(maya).createMarketplaceChat({
    listingId: listing.id,
  });
  const post = await new BoardPostsRepository(client).createPost({
    title: `Account deletion post ${suffix}`,
    body: 'Deleted with its author.',
  });
  const event = await new EventsRepository(client).createEvent({
    title: `Account deletion event ${suffix}`,
    description: 'Deleted with its organizer.',
    location: 'Rhatigan Student Center',
    startTime: new Date(Date.now() + 86_400_000).toISOString(),
    endTime: null,
  });

  const clubs = new ClubsRepository(client);
  const soloClub = await clubs.createClub({ name: `Solo club ${suffix}` });
  const sharedClub = await clubs.createClub({ name: `Shared club ${suffix}` });
  const request = await new ClubMembershipsRepository(maya).requestToJoin(sharedClub.id);
  const founderMemberships = new ClubMembershipsRepository(client);
  await founderMemberships.approveRequest(request.id);
  await founderMemberships.updateMemberRole(request.id, 'owner');

  return { client, userId, listing, buyerChat, post, event, soloClub, sharedClub };
}

describe('account deletion against the local stack', () => {
  let maya: TestClient;

  beforeAll(async () => {
    maya = await signInAs('maya');
  });

  it('refuses a signed-out visitor', async () => {
    await expect(deleteCurrentAccount(createAnonClient())).rejects.toThrow(
      'You must be signed in to delete your account.',
    );
    const { error } = await createAnonClient().rpc('delete_my_account');
    expect(error).not.toBeNull();
  });

  it('removes the user and everything they own, but keeps a club they co-own', async () => {
    const created = await userWithContent(maya);

    await expect(deleteCurrentAccount(created.client)).resolves.toMatchObject({
      avatars: [],
      'listing-images': [],
    });

    const [profile, listing, chat, post, event, soloClub, sharedClub] = await Promise.all([
      maya.from('public_profiles').select('user_id').eq('user_id', created.userId),
      maya.from('market_listings').select('id').eq('id', created.listing.id),
      maya.from('chats').select('id').eq('id', created.buyerChat.id),
      maya.from('board_posts').select('id').eq('id', created.post.id),
      maya.from('events').select('id').eq('id', created.event.id),
      maya.from('clubs').select('id').eq('id', created.soloClub.id),
      maya.from('clubs').select('id, created_by').eq('id', created.sharedClub.id),
    ]);
    expect(profile.data).toEqual([]);
    expect(listing.data).toEqual([]);
    expect(chat.data).toEqual([]);
    expect(post.data).toEqual([]);
    expect(event.data).toEqual([]);
    expect(soloClub.data).toEqual([]);
    expect(sharedClub.data).toEqual([{ id: created.sharedClub.id, created_by: null }]);
  });

  it('stops the deleted user from signing in again', async () => {
    const { client } = await signUpNewUser();
    const {
      data: { user },
    } = await client.auth.getUser();

    await deleteCurrentAccount(client);

    const { error } = await createAnonClient().auth.signInWithPassword({
      email: user?.email ?? '',
      password: SEED.password,
    });
    expect(error?.message).toMatch(/invalid login credentials/i);
  });

  it('lets a restricted user delete their account while retaining reported evidence', async () => {
    const created = await userWithContent(maya);
    const { client, userId } = created;
    const admin = await signInAs('moderator');
    const chat = await new ChatRepository(client).createGroupChat({
      title: `Deletion report ${uniqueSuffix()}`,
      initialMemberIds: [SEED.users.maya.id],
    });
    const [image] = await new StorageRepository(client).uploadChatMedia(chat.id, [
      { data: new Uint8Array([0xff, 0xd8, 0xff, 0xd9]).buffer, contentType: 'image/jpeg' },
    ]);
    const message = await new ChatRepository(client).sendMessage({
      chatId: chat.id,
      content: 'Evidence retained after account deletion',
      media: [image],
    });
    const reportId = await new ContentReportsRepository(maya).submit(
      'chat_message',
      message.id,
      'Abuse',
    );
    const restrictions = new UserModerationRepository(admin);
    await restrictions.restrict(userId, 'Repeated violations');

    const blocked = await client.from('board_posts').delete().eq('author_id', userId);
    expect(blocked.error?.code).toBe('42501');
    const { data: session, error: sessionError } = await client.auth.getSession();
    expect(sessionError).toBeNull();
    if (!session.session) throw new Error('The restricted test session is missing.');
    const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
    const anonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
    if (!url || !anonKey) throw new Error('Supabase test environment is missing.');
    const internalCall = await fetch(`${url}/rest/v1/rpc/delete_my_account`, {
      method: 'POST',
      headers: {
        apikey: anonKey,
        Authorization: `Bearer ${session.session.access_token}`,
        'Content-Type': 'application/json',
        'Content-Profile': 'moderation_private',
      },
      body: '{}',
    });
    expect(internalCall.ok).toBe(false);
    expect((await client.auth.getUser()).data.user?.id).toBe(userId);
    await expect(deleteCurrentAccount(client)).resolves.toMatchObject({
      'chat-media': [image.path],
    });

    const { data: reports, error: reportsError } = await admin
      .from('content_reports')
      .select('id, chat_message_id, author_id, snapshot_body, snapshot_media')
      .eq('id', reportId);
    expect(reportsError).toBeNull();
    expect(reports).toEqual([
      expect.objectContaining({
        chat_message_id: null,
        author_id: null,
        snapshot_body: 'Evidence retained after account deletion',
        snapshot_media: [image],
      }),
    ]);
    const signed = await new StorageRepository(admin).createChatMediaUrl(image.path);
    expect((await fetch(signed)).status).toBe(200);
    expect(await restrictions.listHistory(userId)).toEqual(
      expect.arrayContaining([expect.objectContaining({ action: 'restrict' })]),
    );
    expect(
      (await maya.from('public_profiles').select('user_id').eq('user_id', userId)).data,
    ).toEqual([]);
    expect(
      (await maya.from('market_listings').select('id').eq('id', created.listing.id)).data,
    ).toEqual([]);
    expect(
      (await maya.from('clubs').select('id, created_by').eq('id', created.sharedClub.id)).data,
    ).toEqual([{ id: created.sharedClub.id, created_by: null }]);
  });

  it('still forbids a club owner from clearing or changing the creator', async () => {
    const club = await new ClubsRepository(maya).createClub({
      name: `Creator guard ${uniqueSuffix()}`,
    });

    for (const createdBy of [null, SEED.users.jordan.id]) {
      const { error } = await maya
        .from('clubs')
        .update({ created_by: createdBy })
        .eq('id', club.id);
      expect(error?.message).toMatch(/club creator cannot be changed/);
    }
  });
});
