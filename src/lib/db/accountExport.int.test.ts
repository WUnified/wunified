import { beforeAll, describe, expect, it } from '@jest/globals';

import { exportCurrentUserData } from './accountExport';
import { BoardPostsRepository } from './board_posts';
import { ChatRepository } from './chat';
import { ClubsRepository } from './clubs';
import { EventsRepository } from './events';
import { ListingsRepository } from './listings';
import {
  SEED,
  createAnonClient,
  signInAs,
  signUpNewUser,
  uniqueSuffix,
  type TestClient,
} from '../../test/integration/clients';

const ids = (rows: { id: string }[]) => rows.map((row) => row.id).sort();

describe('personal data export against the local stack', () => {
  let maya: TestClient;

  beforeAll(async () => {
    maya = await signInAs('maya');
  });

  it('refuses a signed-out visitor', async () => {
    await expect(exportCurrentUserData(createAnonClient())).rejects.toThrow(
      'You must be signed in to export your data.',
    );
  });

  it("matches the student's own rows, including archived ones, and nobody else's", async () => {
    const { client, userId } = await signUpNewUser();
    const suffix = uniqueSuffix();

    const listings = new ListingsRepository(client);
    const active = await listings.create({
      title: `Export lamp ${suffix}`,
      description: 'Still for sale.',
      category: 'general',
      price: 10,
    });
    const archived = await listings.create({
      title: `Export desk ${suffix}`,
      description: 'Removed by the seller.',
      category: 'general',
      price: 40,
    });
    await listings.updateStatus(archived.id, 'archived');

    const board = new BoardPostsRepository(client);
    const post = await board.createPost({ title: `Export post ${suffix}`, body: 'Mine.' });
    const comment = await board.createComment({ post_id: post.id, body: 'Also mine.' });
    const events = new EventsRepository(client);
    const event = await events.createEvent({
      title: `Export event ${suffix}`,
      description: 'Mine.',
      location: 'Ablah Library',
      startTime: new Date(Date.now() + 86_400_000).toISOString(),
      endTime: null,
    });
    await events.setMyRsvp(event.id, true);
    const club = await new ClubsRepository(client).createClub({ name: `Export club ${suffix}` });
    const chats = new ChatRepository(client);
    const chat = await chats.createDirectChat({ otherUserId: SEED.users.maya.id });
    const message = await chats.sendMessage({ chatId: chat.id, content: `Hi ${suffix}` });
    // Maya's reply and post must not appear in this student's export.
    await new ChatRepository(maya).sendMessage({ chatId: chat.id, content: 'Not yours.' });
    await new BoardPostsRepository(maya).createComment({ post_id: post.id, body: 'Not yours.' });

    const data = await exportCurrentUserData(client);

    expect(data.account.userId).toBe(userId);
    expect(data.profile?.user_id).toBe(userId);
    expect(ids(data.listings)).toEqual([active.id, archived.id].sort());
    expect(ids(data.posts)).toEqual([post.id]);
    expect(ids(data.comments)).toEqual([comment.id]);
    expect(ids(data.eventsCreated)).toEqual([event.id]);
    expect(data.eventRsvps.map((rsvp) => rsvp.event_id)).toEqual([event.id]);
    expect(ids(data.clubsCreated)).toEqual([club.id]);
    expect(data.clubMemberships).toEqual([
      expect.objectContaining({ club_id: club.id, role: 'owner', status: 'active' }),
    ]);
    expect(data.chatMessagesSent).toEqual([
      expect.objectContaining({ id: message.id, content: `Hi ${suffix}` }),
    ]);
  });
});
