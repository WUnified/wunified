import { afterEach, beforeAll, describe, expect, it, jest } from '@jest/globals';

import { ListingsRepository, type CreateListingInput } from './listings';
import {
  SEED,
  createAnonClient,
  createClientWithRejectedToken,
  createClientWithStoredSession,
  signInAs,
  uniqueSuffix,
  type TestClient,
} from '../../test/integration/clients';

// Without the optional image fields, so tests can also spread this into a raw insert.
type ListingFields = Omit<CreateListingInput, 'id' | 'images'>;

function buildListingInput(overrides: Partial<ListingFields> = {}): ListingFields {
  return {
    title: `Integration lamp ${uniqueSuffix()}`,
    description: 'Created by an API integration test.',
    category: 'general',
    price: 10,
    condition: 'Good',
    ...overrides,
  };
}

describe('ListingsRepository against the local stack', () => {
  let maya: TestClient;
  let jordan: TestClient;

  beforeAll(async () => {
    maya = await signInAs('maya');
    jordan = await signInAs('jordan');
  });

  describe('listActive', () => {
    it('lets a signed-out visitor browse active listings with seller identity', async () => {
      const listings = await new ListingsRepository(createAnonClient()).listActive();

      const textbooks = listings.find((listing) => listing.id === SEED.listings.mayaTextbooks);
      expect(textbooks?.seller).toMatchObject({ userId: SEED.users.maya.id, username: 'maya_t' });
    });

    it('returns newest listings first', async () => {
      const listings = await new ListingsRepository(createAnonClient()).listActive();

      const timestamps = listings.map((listing) => listing.createdAt);
      expect(timestamps).toEqual([...timestamps].sort().reverse());
    });
  });

  describe('create', () => {
    it('creates an active listing owned by the signed-in user', async () => {
      const input = buildListingInput();

      const created = await new ListingsRepository(maya).create(input);

      expect(created).toMatchObject({
        title: input.title,
        sellerId: SEED.users.maya.id,
        status: 'active',
        seller: { username: 'maya_t' },
      });
      const listed = await new ListingsRepository(jordan).listActive();
      expect(listed.map((listing) => listing.id)).toContain(created.id);
    });

    it('rejects a signed-out user', async () => {
      await expect(
        new ListingsRepository(createAnonClient()).create(buildListingInput()),
      ).rejects.toMatchObject({ code: 'UNAUTHENTICATED' });
    });

    it('maps a category the database rejects to a VALIDATION error', async () => {
      await expect(
        new ListingsRepository(maya).create(buildListingInput({ category: 'electronics' })),
      ).rejects.toMatchObject({ code: 'VALIDATION' });
    });
  });

  describe('getById', () => {
    it('reads a listing with its seller', async () => {
      const listing = await new ListingsRepository(createAnonClient()).getById(
        SEED.listings.mayaTextbooks,
      );

      expect(listing).toMatchObject({
        id: SEED.listings.mayaTextbooks,
        seller: { username: 'maya_t' },
      });
    });

    it('returns null for a listing that does not exist', async () => {
      await expect(
        new ListingsRepository(maya).getById('20000000-0000-0000-0000-00000000dead'),
      ).resolves.toBeNull();
    });
  });

  describe('listMine', () => {
    it("returns only the signed-in seller's listings, newest first", async () => {
      const repository = new ListingsRepository(maya);
      const older = await repository.create(buildListingInput());
      const newer = await repository.create(buildListingInput());
      const othersListing = await new ListingsRepository(jordan).create(buildListingInput());

      const mine = await repository.listMine();
      const ids = mine.map((listing) => listing.id);

      expect(mine.every((listing) => listing.sellerId === SEED.users.maya.id)).toBe(true);
      expect(ids).not.toContain(othersListing.id);
      expect(ids.indexOf(newer.id)).toBeLessThan(ids.indexOf(older.id));
    });

    it('keeps sold listings but leaves out archived ones', async () => {
      const repository = new ListingsRepository(maya);
      const sold = await repository.create(buildListingInput());
      const archived = await repository.create(buildListingInput());
      await repository.updateStatus(sold.id, 'sold');
      await repository.updateStatus(archived.id, 'archived');

      const ids = (await repository.listMine()).map((listing) => listing.id);

      expect(ids).toContain(sold.id);
      expect(ids).not.toContain(archived.id);
    });

    it('rejects a signed-out user', async () => {
      await expect(new ListingsRepository(createAnonClient()).listMine()).rejects.toMatchObject({
        code: 'UNAUTHENTICATED',
      });
    });
  });

  describe('updateStatus', () => {
    it('lets a seller mark their listing sold, which removes it from browsing', async () => {
      const repository = new ListingsRepository(maya);
      const created = await repository.create(buildListingInput());

      const updated = await repository.updateStatus(created.id, 'sold');

      const active = await repository.listActive();
      expect(updated.status).toBe('sold');
      expect(active.map((listing) => listing.id)).not.toContain(created.id);
    });

    it('keeps a sold listing readable by ID', async () => {
      const repository = new ListingsRepository(maya);
      const created = await repository.create(buildListingInput());
      await repository.updateStatus(created.id, 'sold');

      await expect(repository.getById(created.id)).resolves.toMatchObject({ status: 'sold' });
    });

    it("reports another seller's listing as NOT_FOUND and leaves it unchanged", async () => {
      const created = await new ListingsRepository(maya).create(buildListingInput());

      await expect(
        new ListingsRepository(jordan).updateStatus(created.id, 'archived'),
      ).rejects.toMatchObject({ code: 'NOT_FOUND' });

      await expect(new ListingsRepository(maya).getById(created.id)).resolves.toMatchObject({
        status: 'active',
      });
    });

    it('rejects a signed-out user', async () => {
      await expect(
        new ListingsRepository(createAnonClient()).updateStatus(
          SEED.listings.mayaTextbooks,
          'sold',
        ),
      ).rejects.toMatchObject({ code: 'UNAUTHENTICATED' });
    });
  });

  describe('sessions that are no longer valid', () => {
    afterEach(() => {
      jest.restoreAllMocks();
    });

    it('treats a token the auth service rejects as signed out', async () => {
      await expect(
        new ListingsRepository(createClientWithRejectedToken()).create(buildListingInput()),
      ).rejects.toMatchObject({ code: 'UNAUTHENTICATED' });
    });

    it('treats an expired session with a dead refresh token as signed out', async () => {
      // auth-js logs failed refreshes itself; that's expected here, not test noise to read.
      jest.spyOn(console, 'error').mockImplementation(() => undefined);
      const client = createClientWithStoredSession({
        accessToken: 'not.a.jwt',
        refreshToken: 'no-such-refresh-token',
        expiresAt: Math.floor(Date.now() / 1000) - 3600,
      });

      await expect(
        new ListingsRepository(client).create(buildListingInput()),
      ).rejects.toMatchObject({ code: 'UNAUTHENTICATED' });
    });
  });

  describe('text limits', () => {
    it('rejects an over-long title or description before it reaches the database', async () => {
      const repository = new ListingsRepository(maya);

      await expect(
        repository.create(buildListingInput({ title: 'a'.repeat(101) })),
      ).rejects.toMatchObject({ code: 'VALIDATION' });
      await expect(
        repository.create(buildListingInput({ description: 'b'.repeat(2001) })),
      ).rejects.toMatchObject({ code: 'VALIDATION' });
    });

    it('enforces the limits in the database for clients that skip the app', async () => {
      const longTitle = await maya.from('market_listings').insert({
        ...buildListingInput({ title: 'a'.repeat(101) }),
        seller_id: SEED.users.maya.id,
      });
      const longDescription = await maya.from('market_listings').insert({
        ...buildListingInput({ description: 'b'.repeat(2001) }),
        seller_id: SEED.users.maya.id,
      });

      expect(longTitle.error?.code).toBe('23514');
      expect(longDescription.error?.code).toBe('23514');
    });

    it('accepts text exactly at the limits', async () => {
      const created = await new ListingsRepository(maya).create(
        buildListingInput({ title: `Limit ${'a'.repeat(94)}`, description: 'b'.repeat(2000) }),
      );

      expect(created.title).toHaveLength(100);
      expect(created.description).toHaveLength(2000);
    });
  });

  describe('row-level security', () => {
    it('blocks inserting a listing on behalf of another seller', async () => {
      const { error } = await maya.from('market_listings').insert({
        ...buildListingInput(),
        seller_id: SEED.users.jordan.id,
      });

      expect(error?.code).toBe('42501');
    });

    it("silently skips updates to another seller's listing", async () => {
      const { data } = await maya
        .from('market_listings')
        .update({ title: 'Hijacked' })
        .eq('id', SEED.listings.jordanDeskLamp)
        .select('id');

      // RLS filters the target row out, so PostgREST updates nothing.
      expect(data).toEqual([]);
    });

    it('lets a seller update their own listing', async () => {
      const created = await new ListingsRepository(maya).create(buildListingInput());

      const { data, error } = await maya
        .from('market_listings')
        .update({ status: 'sold' })
        .eq('id', created.id)
        .select('status')
        .single();

      expect(error).toBeNull();
      expect(data?.status).toBe('sold');
    });
  });
});
