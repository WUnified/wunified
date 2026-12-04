import type { SupabaseClient } from '@supabase/supabase-js';

import {
  ContentReportsRepository,
  type ContentReportDto,
  type ReportableContentType,
} from '../../src/lib/db/contentReportsCore';
import {
  ListingReportsRepository,
  type ListingReportDto,
  type ListingReportStatus,
} from '../../src/lib/db/listingReportsCore';
import { UserModerationRepository } from '../../src/lib/db/userModerationCore';
import type { Database } from '../../src/types/database';

export type AdminTerminal = {
  ask(prompt: string): Promise<string>;
  write(text: string): void;
};

const PAGE_SIZE = 20;
type Report = ListingReportDto | ContentReportDto;
type TargetType = 'listing' | ReportableContentType;
const TYPES: TargetType[] = ['listing', 'board_post', 'board_comment', 'chat_message'];

export function formatTerminalValue(value: unknown): string {
  const json = JSON.stringify(value, null, 2);
  return json.replace(
    /[\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g,
    (char) => `\\u${char.charCodeAt(0).toString(16).padStart(4, '0')}`,
  );
}

function show(terminal: AdminTerminal, value: unknown): void {
  terminal.write(`${formatTerminalValue(value)}\n`);
}

async function targetType(terminal: AdminTerminal): Promise<TargetType> {
  const choice = await terminal.ask('Type: 1 listing, 2 board post, 3 comment, 4 message: ');
  const type = TYPES[Number(choice) - 1];
  if (!type || !/^[1-4]$/.test(choice)) throw new Error('Invalid content type.');
  return type;
}

async function confirm(terminal: AdminTerminal, description: string): Promise<string | null> {
  const reason = (await terminal.ask('Reason (required, up to 1000 characters): ')).trim();
  if (!reason || reason.length > 1000)
    throw new Error('A reason of 1 to 1000 characters is required.');
  show(terminal, { action: description, reason });
  if ((await terminal.ask('Type yes to confirm: ')) !== 'yes') {
    terminal.write('Cancelled; no changes made.\n');
    return null;
  }
  return reason;
}

async function details(
  terminal: AdminTerminal,
  client: SupabaseClient<Database>,
  listing: ListingReportsRepository,
  content: ContentReportsRepository,
  report: Report,
): Promise<void> {
  show(terminal, report);
  if ('originalListingId' in report) {
    show(terminal, {
      currentListing: report.listingId ? await listing.getListing(report.listingId) : null,
    });
    show(terminal, { actions: await listing.listActions(report.originalListingId) });
  } else {
    show(terminal, { actions: await content.listActions(report.targetType, report.targetId) });
    if (
      report.targetType === 'chat_message' &&
      Array.isArray(report.snapshotMedia) &&
      report.snapshotMedia.length
    ) {
      if (
        (await terminal.ask('Create short-lived links for reported attachments? (yes/no): ')) ===
        'yes'
      ) {
        for (const media of report.snapshotMedia) {
          if (
            !media ||
            typeof media !== 'object' ||
            Array.isArray(media) ||
            typeof media.path !== 'string'
          ) {
            throw new Error('Invalid reported attachment reference.');
          }
          const { data, error } = await client.storage
            .from('chat-media')
            .createSignedUrl(media.path, 60);
          if (error) throw new Error(`Could not create attachment link: ${error.message}`);
          show(terminal, { path: media.path, signedUrl: data.signedUrl, expiresInSeconds: 60 });
        }
      }
    }
  }
  if (report.status !== 'open') return;
  const decision = await terminal.ask('Decision: 1 dismiss, 2 hide, 0 back: ');
  if (decision === '0') return;
  if (decision !== '1' && decision !== '2') throw new Error('Invalid decision.');
  const action = decision === '1' ? 'dismiss' : 'hide';
  const reason = await confirm(terminal, `${action} report ${report.id}`);
  if (reason === null) return;
  if ('originalListingId' in report) await listing.resolve(report.id, action, reason);
  else await content.resolve(report.id, action, reason);
  terminal.write('Decision recorded.\n');
}

async function reports(
  terminal: AdminTerminal,
  client: SupabaseClient<Database>,
  listing: ListingReportsRepository,
  content: ContentReportsRepository,
): Promise<void> {
  const type = await targetType(terminal);
  const input = await terminal.ask('Status: 1 open, 2 dismissed, 3 hidden, 4 all: ');
  const statuses: (ListingReportStatus | undefined)[] = ['open', 'dismissed', 'hidden', undefined];
  if (!/^[1-4]$/.test(input)) throw new Error('Invalid report status.');
  const status = statuses[Number(input) - 1];
  let offset = 0;
  while (true) {
    const options = { status, offset, limit: PAGE_SIZE };
    const page: Report[] =
      type === 'listing'
        ? await listing.listReports(options)
        : await content.listReports({ ...options, targetType: type });
    show(terminal, {
      offset,
      reports: page.map((report, index) => ({
        number: index + 1,
        id: report.id,
        status: report.status,
        createdAt: report.createdAt,
        title: 'listingTitle' in report ? report.listingTitle : report.snapshotTitle,
        reason: report.reason,
      })),
    });
    const selection = await terminal.ask('Select number for details, n next, p previous, 0 back: ');
    if (selection === '0') return;
    if (selection === 'n') {
      if (page.length < PAGE_SIZE) terminal.write('No next page.\n');
      else offset += PAGE_SIZE;
    } else if (selection === 'p') {
      offset = Math.max(0, offset - PAGE_SIZE);
    } else {
      const index = Number(selection) - 1;
      if (!/^[1-9]\d*$/.test(selection) || !page[index])
        throw new Error('Invalid report selection.');
      await details(terminal, client, listing, content, page[index]);
    }
  }
}

async function history(terminal: AdminTerminal, users: UserModerationRepository): Promise<void> {
  const id = (await terminal.ask('User ID: ')).trim();
  if (!id) throw new Error('A user ID is required.');
  show(terminal, { restriction: await users.getRestriction(id) });
  let offset = 0;
  while (true) {
    const page = await users.listHistory(id, { offset, limit: PAGE_SIZE });
    show(terminal, { offset, history: page });
    const choice = await terminal.ask('n next, p previous, 0 back: ');
    if (choice === '0') return;
    if (choice === 'n' && page.length === PAGE_SIZE) offset += PAGE_SIZE;
    else if (choice === 'n') terminal.write('No next page.\n');
    else if (choice === 'p') offset = Math.max(0, offset - PAGE_SIZE);
    else throw new Error('Invalid page selection.');
  }
}

export async function runAdminMenu(
  client: SupabaseClient<Database>,
  terminal: AdminTerminal,
): Promise<void> {
  const listing = new ListingReportsRepository(client);
  const content = new ContentReportsRepository(client);
  const users = new UserModerationRepository(client);
  await listing.listReports({ limit: 1 });
  terminal.write('Admin access verified. Restrictions block writes, not sign-in or reading.\n');
  while (true) {
    try {
      const choice = await terminal.ask(
        '\n1 reports, 2 user history, 3 restrict user, 4 unrestrict user, 5 restore content, 0 exit: ',
      );
      if (choice === '0') return;
      if (choice === '1') await reports(terminal, client, listing, content);
      else if (choice === '2') await history(terminal, users);
      else if (choice === '3' || choice === '4') {
        const id = (await terminal.ask('User ID: ')).trim();
        if (!id) throw new Error('A user ID is required.');
        let expiry: string | undefined;
        if (choice === '3') {
          const input = (
            await terminal.ask('Expiry (ISO 8601 with timezone, blank for indefinite): ')
          ).trim();
          if (input) {
            if (
              !/^\d{4}-\d\d-\d\dT\d\d:\d\d(?::\d\d(?:\.\d+)?)?(?:Z|[+-]\d\d:\d\d)$/i.test(input) ||
              Number.isNaN(Date.parse(input)) ||
              Date.parse(input) <= Date.now()
            ) {
              throw new Error('Expiry must be a future ISO 8601 timestamp with timezone.');
            }
            expiry = input;
          }
        }
        const reason = await confirm(
          terminal,
          `${choice === '3' ? 'restrict' : 'unrestrict'} user ${id}${expiry ? ` until ${expiry}` : ''}`,
        );
        if (reason === null) continue;
        if (choice === '3') await users.restrict(id, reason, expiry);
        else await users.unrestrict(id, reason);
        terminal.write('User moderation action recorded.\n');
      } else if (choice === '5') {
        const type = await targetType(terminal);
        const id = (await terminal.ask('Content ID: ')).trim();
        if (!id) throw new Error('A content ID is required.');
        const reason = await confirm(terminal, `restore ${type} ${id}`);
        if (reason === null) continue;
        if (type === 'listing') await listing.restore(id, reason);
        else await content.restore(type, id, reason);
        terminal.write('Content restored.\n');
      } else terminal.write('Invalid menu choice.\n');
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') throw error;
      show(terminal, { error: error instanceof Error ? error.message : String(error) });
    }
  }
}
