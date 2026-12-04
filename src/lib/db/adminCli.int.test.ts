import { describe, expect, it } from '@jest/globals';

import { ListingReportsRepository } from './listingReports';
import { ListingsRepository } from './listings';
import { formatTerminalValue, runAdminMenu, type AdminTerminal } from '../../../scripts/admin/menu';
import { SEED, signInAs, uniqueSuffix } from '../../test/integration/clients';

function terminalFor(answers: string[]) {
  const output: string[] = [];
  const terminal: AdminTerminal = {
    ask(prompt) {
      const answer = answers.shift();
      if (answer === undefined)
        return Promise.reject(new DOMException(`Unexpected prompt: ${prompt}`, 'AbortError'));
      return Promise.resolve(answer);
    },
    write(text) {
      output.push(text);
    },
  };
  return { terminal, output };
}

describe('admin CLI', () => {
  it('escapes terminal control and bidirectional characters in untrusted values', () => {
    expect(formatTerminalValue('\u001b\u009b\u202e')).toBe('"\\u001b\\u009b\\u202e"');
  });

  it('denies non-admins before showing the menu', async () => {
    const { terminal, output } = terminalFor([]);
    await expect(runAdminMenu(await signInAs('jordan'), terminal)).rejects.toMatchObject({
      code: 'PERMISSION',
    });
    expect(output).toEqual([]);
  });

  it('shows escaped report details and only records a confirmed decision', async () => {
    const admin = await signInAs('moderator');
    const seller = await signInAs('maya');
    const reporter = await signInAs('jordan');
    const listing = await new ListingsRepository(seller).create({
      title: `CLI escape \u001b[31m ${uniqueSuffix()}`,
      description: 'CLI inspection',
      category: 'general',
      price: 10,
    });
    const reportId = await new ListingReportsRepository(reporter).submit(listing.id, 'Spam');
    const answers = [
      '1',
      '1',
      '1',
      '1',
      '2',
      'Needs review',
      'no',
      '1',
      '2',
      'Needs review',
      'yes',
      '0',
      '0',
    ];
    const { terminal, output } = terminalFor(answers);
    await runAdminMenu(admin, terminal);
    expect(answers).toEqual([]);
    expect(output.join('')).toContain('\\u001b[31m');
    expect(output.join('')).not.toContain('\u001b');
    expect(output.join('')).toContain('Cancelled');
    expect(await new ListingReportsRepository(admin).listActions(listing.id)).toEqual([
      expect.objectContaining({ action: 'hide', reportId, reason: 'Needs review' }),
    ]);
  });

  it('forwards confirmed user restrictions and restores', async () => {
    const admin = await signInAs('moderator');
    const id = SEED.users.maya.id;
    const { terminal, output } = terminalFor([
      '3',
      id,
      '',
      'Review',
      'yes',
      '2',
      id,
      '0',
      '4',
      id,
      'Review complete',
      'yes',
      '0',
    ]);
    await runAdminMenu(admin, terminal);
    expect(output.join('')).toContain('Review');
    expect(output.join('')).toContain('Review complete');
  });
});
