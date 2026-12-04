import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { Platform, Share } from 'react-native';

import { REVOKE_DELAY_MS, exportFileName, saveDataExport, serializeExport } from './dataExport';
import { exportCurrentUserData, type PersonalDataExport } from '../../lib/db';

jest.mock('../../lib/db', () => ({
  ...jest.requireActual<Record<string, unknown>>('../../lib/db'),
  exportCurrentUserData: jest.fn(),
}));

const exportData = jest.mocked(exportCurrentUserData);

const data: PersonalDataExport = {
  exportVersion: 1,
  exportedAt: '2026-12-03T18:30:00.000Z',
  account: { userId: 'user-1', email: 'shocker@wichita.edu', createdAt: '2026-01-01' },
  profile: null,
  listings: [],
  posts: [],
  comments: [],
  eventsCreated: [],
  eventRsvps: [],
  clubsCreated: [],
  clubMemberships: [],
  chatMessagesSent: [],
};

describe('data export formatting', () => {
  it('names the file after the export date', () => {
    expect(exportFileName(data.exportedAt)).toBe('wunified-data-2026-12-03.json');
  });

  it('writes readable JSON that round-trips', () => {
    const text = serializeExport(data);
    expect(text).toContain('\n  "exportVersion": 1');
    expect(JSON.parse(text)).toEqual(data);
  });
});

describe('saveDataExport on a phone', () => {
  let share: jest.SpiedFunction<typeof Share.share>;

  beforeEach(() => {
    jest.clearAllMocks();
    share = jest
      .spyOn(Share, 'share')
      .mockResolvedValue({ action: 'sharedAction', activityType: undefined });
  });

  it('opens the share sheet with the JSON', async () => {
    exportData.mockResolvedValue(data);

    await saveDataExport();

    expect(share.mock.calls).toEqual([
      [{ title: 'wunified-data-2026-12-03.json', message: serializeExport(data) }],
    ]);
  });

  it('shares nothing when the export fails', async () => {
    exportData.mockRejectedValue(new Error('Failed to export your data: offline'));

    await expect(saveDataExport()).rejects.toThrow('Failed to export your data: offline');
    expect(share.mock.calls).toHaveLength(0);
  });
});

describe('saving the export on the web', () => {
  const link = { href: '', download: '', click: jest.fn(), remove: jest.fn() };
  const appendChild = jest.fn();
  const realDocument = (globalThis as { document?: unknown }).document;
  let revoke: ReturnType<typeof jest.spyOn>;

  beforeEach(() => {
    jest.useFakeTimers();
    jest.replaceProperty(Platform, 'OS', 'web');
    Object.defineProperty(globalThis, 'document', {
      configurable: true,
      value: { body: { appendChild }, createElement: () => link },
    });
    jest.spyOn(URL, 'createObjectURL').mockReturnValue('blob:export');
    revoke = jest.spyOn(URL, 'revokeObjectURL').mockImplementation(() => undefined);
    exportData.mockResolvedValue(data);
  });

  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
    Object.defineProperty(globalThis, 'document', { configurable: true, value: realDocument });
  });

  it('downloads a named file and keeps the blob URL alive until the browser has read it', async () => {
    await saveDataExport();

    expect(appendChild).toHaveBeenCalledWith(link);
    expect(link.download).toBe('wunified-data-2026-12-03.json');
    expect(link.href).toBe('blob:export');
    expect(link.click).toHaveBeenCalledTimes(1);
    expect(link.remove).toHaveBeenCalledTimes(1);
    // Revoking in the same tick can cancel the download in Firefox and Safari.
    expect(revoke).not.toHaveBeenCalled();

    jest.advanceTimersByTime(REVOKE_DELAY_MS);
    expect(revoke).toHaveBeenCalledWith('blob:export');
  });
});
