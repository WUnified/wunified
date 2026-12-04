import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { renderHook, waitFor } from '@testing-library/react-native';

import { useProfileSummary } from './summary.hooks';
import { fetchProfileSummary } from '../../lib/db';
import type { ProfileSummary } from '../../lib/db';

jest.mock('../../lib/db', () => ({ fetchProfileSummary: jest.fn() }));

const fetchSummary = jest.mocked(fetchProfileSummary);
const summary: ProfileSummary = { listingCount: 1, postCount: 2, clubCount: 3, recentPosts: [] };

describe('useProfileSummary', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('loads the summary for the profile being shown', async () => {
    fetchSummary.mockResolvedValue(summary);
    const { result } = renderHook(() => useProfileSummary('user-1'));
    expect(result.current.loading).toBe(true);

    await waitFor(() => expect(result.current.summary).toEqual(summary));
    expect(fetchSummary.mock.calls).toEqual([['user-1']]);
  });

  it("never shows one profile's numbers on another while the next one loads", async () => {
    fetchSummary.mockResolvedValueOnce(summary);
    const { result, rerender } = renderHook(({ id }: { id: string }) => useProfileSummary(id), {
      initialProps: { id: 'user-1' },
    });
    await waitFor(() => expect(result.current.summary).toEqual(summary));

    fetchSummary.mockReturnValueOnce(new Promise(() => undefined));
    rerender({ id: 'user-2' });

    expect(result.current).toMatchObject({ summary: null, loading: true });
  });

  it('reports a failure', async () => {
    fetchSummary.mockRejectedValue(new Error('Failed to load profile activity: offline'));
    const { result } = renderHook(() => useProfileSummary('user-1'));

    await waitFor(() =>
      expect(result.current.error).toBe('Failed to load profile activity: offline'),
    );
  });
});
