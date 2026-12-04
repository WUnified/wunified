import { beforeAll, describe, expect, it } from '@jest/globals';

import { ListingReportsRepository } from './listingReports';
import { ListingsRepository } from './listings';
import {
  SEED,
  createAnonClient,
  signInAs,
  signUpNewUser,
  uniqueSuffix,
  type TestClient,
} from '../../test/integration/clients';

describe('listing reports and moderation', () => {
  let seller: TestClient;
  let reporter: TestClient;
  let admin: TestClient;

  beforeAll(async () => {
    seller = await signInAs('maya');
    reporter = await signInAs('jordan');
    admin = await signInAs('moderator');
  });

  async function createListing() {
    return new ListingsRepository(seller).create({
      title: `Reported listing ${uniqueSuffix()}`,
      description: 'Integration test listing',
      category: 'general',
      price: 10,
    });
  }

  async function createReport() {
    const listing = await createListing();
    const reportId = await new ListingReportsRepository(reporter).submit(
      listing.id,
      'Spam',
      'Repeated advertisement',
    );
    return { listing, reportId };
  }

  it('creates a report with server-assigned reporter and shows it only to admins', async () => {
    const { listing, reportId } = await createReport();

    const reports = await new ListingReportsRepository(admin).listReports();
    expect(reports.find((report) => report.id === reportId)).toMatchObject({
      listingId: listing.id,
      originalListingId: listing.id,
      listingTitle: listing.title,
      reporterId: SEED.users.jordan.id,
      reason: 'Spam',
      details: 'Repeated advertisement',
      status: 'open',
    });

    await expect(new ListingReportsRepository(reporter).listReports()).rejects.toMatchObject({
      code: 'PERMISSION',
    });
    const { data } = await reporter.from('listing_reports').select('id').eq('id', reportId);
    expect(data).toEqual([]);
    await expect(
      new ListingReportsRepository(createAnonClient()).listReports(),
    ).rejects.toMatchObject({
      code: 'UNAUTHENTICATED',
    });
  });

  it('lets an admin inspect a reported listing and handles its deletion', async () => {
    const { listing } = await createReport();
    const reports = new ListingReportsRepository(admin);
    expect(await reports.getListing(listing.id)).toMatchObject({
      id: listing.id,
      title: listing.title,
      description: 'Integration test listing',
      sellerId: SEED.users.maya.id,
    });
    const { error } = await seller.from('market_listings').delete().eq('id', listing.id);
    expect(error).toBeNull();
    expect(await reports.getListing(listing.id)).toBeNull();
  });

  it('rejects duplicate open reports, invalid reasons and inaccessible targets', async () => {
    const { listing } = await createReport();
    const reports = new ListingReportsRepository(reporter);

    await expect(reports.submit(listing.id, 'Spam')).rejects.toMatchObject({ code: 'VALIDATION' });
    await expect(reports.submit(listing.id, '  ')).rejects.toMatchObject({ code: 'VALIDATION' });
    await expect(
      reports.submit('20000000-0000-0000-0000-00000000dead', 'Spam'),
    ).rejects.toMatchObject({
      code: 'NOT_FOUND',
    });
    await expect(
      new ListingReportsRepository(createAnonClient()).submit(listing.id, 'Spam'),
    ).rejects.toMatchObject({
      code: 'UNAUTHENTICATED',
    });
    const anonymousRpc = await createAnonClient().rpc('submit_listing_report', {
      target_listing_id: listing.id,
      report_reason: 'Spam',
    });
    expect(anonymousRpc.error?.code).toBe('42501');
  });

  it('hides and restores a listing without changing its seller status and audits both actions', async () => {
    const { listing, reportId } = await createReport();
    const moderation = new ListingReportsRepository(admin);

    await moderation.resolve(reportId, 'hide', 'Violates marketplace rules');

    expect(await new ListingsRepository(createAnonClient()).getById(listing.id)).toBeNull();
    expect(await new ListingsRepository(reporter).getById(listing.id)).toBeNull();
    expect(await new ListingsRepository(seller).getById(listing.id)).toMatchObject({
      status: 'active',
    });
    expect(
      (await new ListingsRepository(seller).listActive()).map((item) => item.id),
    ).not.toContain(listing.id);
    expect(await new ListingsRepository(admin).getById(listing.id)).toMatchObject({
      id: listing.id,
    });
    const attemptedUnhide = await seller
      .from('market_listings')
      .update({ moderation_hidden: false })
      .eq('id', listing.id);
    expect(attemptedUnhide.error?.code).toBe('42501');
    await expect(
      new ListingReportsRepository(reporter).submit(listing.id, 'Spam'),
    ).rejects.toMatchObject({
      code: 'NOT_FOUND',
    });
    expect((await moderation.listReports()).find((report) => report.id === reportId)).toMatchObject(
      {
        status: 'hidden',
        resolvedBy: SEED.users.moderator.id,
        resolvedAt: expect.any(String),
      },
    );

    await moderation.restore(listing.id, 'Reviewed again');
    expect(await new ListingsRepository(reporter).getById(listing.id)).toMatchObject({
      status: 'active',
    });
    expect(await moderation.listActions(listing.id)).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          action: 'hide',
          reportId,
          actorId: SEED.users.moderator.id,
          reason: 'Violates marketplace rules',
        }),
        expect.objectContaining({
          action: 'restore',
          actorId: SEED.users.moderator.id,
          reason: 'Reviewed again',
        }),
      ]),
    );
  });

  it('dismisses a report without hiding the listing and prevents a second decision', async () => {
    const { listing, reportId } = await createReport();
    const moderation = new ListingReportsRepository(admin);

    await moderation.resolve(reportId, 'dismiss', 'Does not violate policy');

    expect(await new ListingsRepository(reporter).getById(listing.id)).not.toBeNull();
    expect((await moderation.listReports()).find((report) => report.id === reportId)?.status).toBe(
      'dismissed',
    );
    expect(
      (await moderation.listReports({ status: 'dismissed' })).some(
        (report) => report.id === reportId,
      ),
    ).toBe(true);
    expect(
      (await moderation.listReports({ status: 'open' })).some((report) => report.id === reportId),
    ).toBe(false);
    expect(await moderation.listActions(listing.id)).toEqual([
      expect.objectContaining({ action: 'dismiss', reportId, reason: 'Does not violate policy' }),
    ]);
    await expect(moderation.resolve(reportId, 'hide', 'Second decision')).rejects.toMatchObject({
      code: 'NOT_FOUND',
    });
    await expect(moderation.restore(listing.id, 'Not hidden')).rejects.toMatchObject({
      code: 'NOT_FOUND',
    });
  });

  it('rejects invalid decision reasons without changing the report or listing', async () => {
    const { listing, reportId } = await createReport();
    const moderation = new ListingReportsRepository(admin);

    await expect(moderation.resolve(reportId, 'hide', '  ')).rejects.toMatchObject({
      code: 'VALIDATION',
    });
    await expect(moderation.restore(listing.id, '')).rejects.toMatchObject({ code: 'VALIDATION' });
    expect((await moderation.listReports()).find((report) => report.id === reportId)?.status).toBe(
      'open',
    );
    expect(await moderation.listActions(listing.id)).toEqual([]);
    expect(await new ListingsRepository(reporter).getById(listing.id)).not.toBeNull();
  });

  it('restores visibility without reactivating a sold listing', async () => {
    const { listing, reportId } = await createReport();
    const moderation = new ListingReportsRepository(admin);
    await new ListingsRepository(seller).updateStatus(listing.id, 'sold');

    await moderation.resolve(reportId, 'hide', 'Needs review');
    await moderation.restore(listing.id, 'Review complete');

    expect(await new ListingsRepository(reporter).getById(listing.id)).toMatchObject({
      status: 'sold',
    });
    expect(
      (await new ListingsRepository(reporter).listActive()).map((item) => item.id),
    ).not.toContain(listing.id);
  });

  it('denies non-admin decisions and direct changes to moderation state and audit records', async () => {
    const { listing, reportId } = await createReport();
    const reports = new ListingReportsRepository(reporter);

    await expect(reports.resolve(reportId, 'hide', 'No permission')).rejects.toMatchObject({
      code: 'PERMISSION',
    });
    await expect(reports.restore(listing.id, 'No permission')).rejects.toMatchObject({
      code: 'PERMISSION',
    });
    await expect(reports.listActions(listing.id)).rejects.toMatchObject({ code: 'PERMISSION' });
    const hidden = await seller
      .from('market_listings')
      .update({ moderation_hidden: true })
      .eq('id', listing.id);
    expect(hidden.error?.code).toBe('42501');
    const adminDirect = await admin
      .from('market_listings')
      .update({ moderation_hidden: true })
      .eq('id', listing.id);
    expect(adminDirect.error?.code).toBe('42501');
    const hiddenInsert = await seller.from('market_listings').insert({
      seller_id: SEED.users.maya.id,
      title: 'Hidden on insert',
      description: 'Untrusted moderation flag',
      category: 'general',
      price: 1,
      moderation_hidden: true,
    });
    expect(hiddenInsert.error?.code).toBe('42501');
    const forgedReport = await reporter.from('listing_reports').insert({
      listing_id: listing.id,
      original_listing_id: listing.id,
      listing_title: listing.title,
      reporter_id: SEED.users.maya.id,
      reason: 'Spoofed',
    });
    expect(forgedReport.error?.code).toBe('42501');
    const forgedAudit = await admin.from('listing_moderation_actions').insert({
      listing_id: listing.id,
      actor_id: SEED.users.moderator.id,
      action: 'hide',
      reason: 'Spoofed',
    });
    expect(forgedAudit.error?.code).toBe('42501');
    expect(await new ListingsRepository(reporter).getById(listing.id)).not.toBeNull();
  });

  it('does not trust client-editable user metadata as an admin claim', async () => {
    const { client } = await signUpNewUser();
    const { error } = await client.auth.updateUser({ data: { role: 'admin' } });
    expect(error).toBeNull();

    await expect(new ListingReportsRepository(client).listReports()).rejects.toMatchObject({
      code: 'PERMISSION',
    });
  });

  it('retains the report and audit identity if the seller deletes the listing', async () => {
    const { listing, reportId } = await createReport();
    const { error } = await seller.from('market_listings').delete().eq('id', listing.id);
    expect(error).toBeNull();

    const moderation = new ListingReportsRepository(admin);
    expect((await moderation.listReports()).find((report) => report.id === reportId)).toMatchObject(
      {
        listingId: null,
        originalListingId: listing.id,
        listingTitle: listing.title,
      },
    );
    await expect(moderation.resolve(reportId, 'hide', 'Missing listing')).rejects.toMatchObject({
      code: 'NOT_FOUND',
    });
    await moderation.resolve(reportId, 'dismiss', 'Listing removed by seller');
    expect(await moderation.listActions(listing.id)).toEqual([
      expect.objectContaining({ action: 'dismiss', reportId }),
    ]);
  });

  it('serializes competing report decisions and records only the winner', async () => {
    const { listing, reportId } = await createReport();
    const moderation = new ListingReportsRepository(admin);
    const outcomes = await Promise.allSettled([
      moderation.resolve(reportId, 'hide', 'First decision'),
      moderation.resolve(reportId, 'dismiss', 'Second decision'),
    ]);

    expect(outcomes.filter((outcome) => outcome.status === 'fulfilled')).toHaveLength(1);
    expect(outcomes.filter((outcome) => outcome.status === 'rejected')).toHaveLength(1);
    expect(await moderation.listActions(listing.id)).toHaveLength(1);
  });

  it('handles a listing deletion racing a hide decision without deadlocking', async () => {
    const { listing, reportId } = await createReport();
    const moderation = new ListingReportsRepository(admin);
    const [deletion, decision] = await Promise.allSettled([
      seller
        .from('market_listings')
        .delete()
        .eq('id', listing.id)
        .then(({ error }) => {
          if (error) throw error;
        }),
      moderation.resolve(reportId, 'hide', 'Needs review'),
    ]);

    expect(deletion.status).toBe('fulfilled');
    if (decision.status === 'rejected') {
      expect(decision.reason).toMatchObject({ code: 'NOT_FOUND' });
    } else {
      expect(await moderation.listActions(listing.id)).toEqual([
        expect.objectContaining({ action: 'hide', reportId }),
      ]);
    }
  });
});
