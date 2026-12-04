import { useEffect, useState } from 'react';

import { fetchProfileSummary } from '../../lib/db';
import type { ProfileSummary } from '../../lib/db';

type State = {
  forUser: string | null;
  summary: ProfileSummary | null;
  error: string | null;
};

// Loads the profile's counts and recent posts. Results are tagged with the user they
// belong to, so a different profile never briefly shows the previous one's numbers.
export function useProfileSummary(userId: string) {
  const [state, setState] = useState<State>({ forUser: null, summary: null, error: null });

  useEffect(() => {
    let active = true;
    fetchProfileSummary(userId)
      .then((summary) => {
        if (active) setState({ forUser: userId, summary, error: null });
      })
      .catch((error: unknown) => {
        if (!active) return;
        setState({
          forUser: userId,
          summary: null,
          error: error instanceof Error ? error.message : 'Unable to load profile activity.',
        });
      });
    return () => {
      active = false;
    };
  }, [userId]);

  const current = state.forUser === userId;
  return {
    summary: current ? state.summary : null,
    error: current ? state.error : null,
    loading: !current,
  };
}
