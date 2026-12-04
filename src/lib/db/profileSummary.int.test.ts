import { describe, expect, it } from '@jest/globals';

import { BoardPostsRepository } from './board_posts';
import { ClubsRepository } from './clubs';
import { ListingsRepository } from './listings';
import { RECENT_POST_LIMIT, fetchProfileSummary } from './profileSummary';
import { signInAs, signUpNewUser, uniqueSuffix } from '../../test/integration/clients';

describe('profile summary against the local stack', () => {
  it("counts a student's active listings, posts and clubs, with their newest posts", async () => {
    const { client, userId } = await signUpNewUser();
    const suffix = uniqueSuffix();

    const listings = new ListingsRepository(client);
    await listings.create({
      title: `Lamp ${suffix}`,
      description: 'x',
      category: 'general',
      price: 5,
    });
    const sold = await listings.create({
      title: `Desk ${suffix}`,
      description: 'x',
      category: 'general',
      price: 9,
    });
    await listings.updateStatus(sold.id, 'sold');

    const board = new BoardPostsRepository(client);
    for (const index of [1, 2, 3, 4]) {
      await board.createPost({ title: `Post ${index} ${suffix}`, body: `Body ${index}` });
    }
    await new ClubsRepository(client).createClub({ name: `Summary club ${suffix}` });

    const summary = await fetchProfileSummary(userId, client);

    expect(summary).toMatchObject({ listingCount: 1, postCount: 4, clubCount: 1 });
    expect(summary.recentPosts).toHaveLength(RECENT_POST_LIMIT);
    expect(summary.recentPosts[0]).toMatchObject({ title: `Post 4 ${suffix}`, commentCount: 0 });
  });

  it("reads another student's public activity the same way", async () => {
    const { client, userId } = await signUpNewUser();
    await new BoardPostsRepository(client).createPost({
      title: `Visible ${uniqueSuffix()}`,
      body: 'Hi',
    });

    const summary = await fetchProfileSummary(userId, await signInAs('maya'));

    expect(summary.postCount).toBe(1);
  });
});
