import { useCallback, useEffect, useState } from 'react';

import { loadListing } from './api';
import type { MarketplaceListing } from './types';

type State = {
  forId: string | null;
  listing: MarketplaceListing | null;
  error: string | null;
};

// Loads one listing for its screen. Results are tagged with the ID they belong to, so
// opening a different listing never flashes the previous one.
export function useListing(listingId: string) {
  const [state, setState] = useState<State>({ forId: null, listing: null, error: null });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    loadListing(listingId)
      .then((listing) => {
        if (active) setState({ forId: listingId, listing, error: null });
      })
      .catch((error: unknown) => {
        if (!active) return;
        setState({
          forId: listingId,
          listing: null,
          error: error instanceof Error ? error.message : 'Unable to load this listing.',
        });
      });
    return () => {
      active = false;
    };
  }, [listingId, attempt]);

  const reload = useCallback(() => {
    setState({ forId: null, listing: null, error: null });
    setAttempt((current) => current + 1);
  }, []);

  const current = state.forId === listingId;
  return {
    listing: current ? state.listing : null,
    error: current ? state.error : null,
    loading: !current,
    reload,
  };
}
