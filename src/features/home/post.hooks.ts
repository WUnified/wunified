import { useCallback, useEffect, useState } from 'react';

import { loadCommunityPost } from './api';
import type { CommunityPost } from './types';

type State = { forId: string | null; post: CommunityPost | null; error: string | null };

// Loads one post for its screen, tagged with its ID so another post never flashes in.
export function useCommunityPost(postId: string) {
  const [state, setState] = useState<State>({ forId: null, post: null, error: null });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    loadCommunityPost(postId)
      .then((post) => {
        if (active) setState({ forId: postId, post, error: null });
      })
      .catch((error: unknown) => {
        if (!active) return;
        setState({
          forId: postId,
          post: null,
          error: error instanceof Error ? error.message : 'Unable to load this post.',
        });
      });
    return () => {
      active = false;
    };
  }, [postId, attempt]);

  const reload = useCallback(() => {
    setState({ forId: null, post: null, error: null });
    setAttempt((current) => current + 1);
  }, []);

  const current = state.forId === postId;
  return {
    post: current ? state.post : null,
    error: current ? state.error : null,
    loading: !current,
    reload,
  };
}
