import { useEffect, useRef, useState } from 'react';

import { loadMyListings } from './api';
import { useUpdateListingStatus, type SellerListingAction } from './hooks';
import type { MarketplaceListing } from './types';

// The seller's own listings plus the sold/remove actions on them. A successful action
// updates the list in place, so the seller sees the result without a reload.
export function useMyListings() {
  const [listings, setListings] = useState<MarketplaceListing[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const requestIdRef = useRef(0);
  const mountedRef = useRef(true);
  const statusUpdate = useUpdateListingStatus();

  async function loadForRequest(requestId: number) {
    try {
      const nextListings = await loadMyListings();
      if (!mountedRef.current || requestId !== requestIdRef.current) return;
      setListings(nextListings);
      setError(null);
    } catch (loadError: unknown) {
      if (!mountedRef.current || requestId !== requestIdRef.current) return;
      setError(loadError instanceof Error ? loadError.message : 'Unable to load your listings.');
    } finally {
      if (mountedRef.current && requestId === requestIdRef.current) {
        setLoading(false);
      }
    }
  }

  async function reload() {
    const requestId = ++requestIdRef.current;
    setLoading(true);
    setError(null);
    await loadForRequest(requestId);
  }

  async function changeStatus(listingId: string, action: SellerListingAction): Promise<boolean> {
    const updated = await statusUpdate.update(listingId, action);
    if (!updated || !mountedRef.current) return false;

    // Archived listings leave this screen (listMine skips them); sold ones stay, relabeled.
    setListings((current) =>
      action === 'archived'
        ? current.filter((listing) => listing.id !== listingId)
        : current.map((listing) => (listing.id === listingId ? updated : listing)),
    );
    return true;
  }

  useEffect(() => {
    mountedRef.current = true;
    const requestId = ++requestIdRef.current;
    void loadForRequest(requestId);

    return () => {
      mountedRef.current = false;
      requestIdRef.current += 1;
    };
  }, []);

  return {
    listings,
    loading,
    error,
    reload,
    changeStatus,
    saving: statusUpdate.saving,
    actionError: statusUpdate.error,
    clearActionError: statusUpdate.clearError,
  };
}
