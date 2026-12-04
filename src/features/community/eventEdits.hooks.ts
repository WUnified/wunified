import { useCallback, useEffect, useRef, useState } from 'react';

import { deleteCommunityEvent, updateCommunityEvent } from './events.api';
import type { CommunityEvent } from './events.types';
import type { CreateEventInput } from '../../lib/db';

// Organizer-only edit and delete. Both reload the event list afterwards, the same as
// creating an event, because a changed start time can move the event on the calendar.
export function useOrganizerEventActions(reloadEvents: () => Promise<void>) {
  const [editingEvent, setEditingEvent] = useState<CommunityEvent | null>(null);
  const [saving, setSaving] = useState(false);
  const [deletingEventId, setDeletingEventId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const busyRef = useRef(false);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const startEditing = useCallback((event: CommunityEvent) => {
    setError(null);
    setEditingEvent(event);
  }, []);

  const stopEditing = useCallback(() => {
    if (!busyRef.current) setEditingEvent(null);
  }, []);

  const saveEdit = useCallback(
    async (input: CreateEventInput): Promise<boolean> => {
      if (!editingEvent || busyRef.current) return false;

      busyRef.current = true;
      setSaving(true);
      setError(null);
      try {
        await updateCommunityEvent(editingEvent.id, input);
        if (!mountedRef.current) return false;
        await reloadEvents();
        return true;
      } catch (caught: unknown) {
        if (mountedRef.current) {
          setError(caught instanceof Error ? caught.message : 'Unable to update the event.');
        }
        return false;
      } finally {
        busyRef.current = false;
        if (mountedRef.current) setSaving(false);
      }
    },
    [editingEvent, reloadEvents],
  );

  const deleteEvent = useCallback(
    async (eventId: string): Promise<boolean> => {
      if (busyRef.current) return false;

      busyRef.current = true;
      setDeletingEventId(eventId);
      setError(null);
      try {
        await deleteCommunityEvent(eventId);
        if (!mountedRef.current) return false;
        await reloadEvents();
        return true;
      } catch (caught: unknown) {
        if (mountedRef.current) {
          setError(caught instanceof Error ? caught.message : 'Unable to delete the event.');
        }
        return false;
      } finally {
        busyRef.current = false;
        if (mountedRef.current) setDeletingEventId(null);
      }
    },
    [reloadEvents],
  );

  return {
    editingEvent,
    startEditing,
    stopEditing,
    saveEdit,
    saving,
    deleteEvent,
    deletingEventId,
    error,
  };
}
