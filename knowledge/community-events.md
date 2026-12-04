# Community Events Screen

The Community tab renders the Events view from Figma frame `24:5`. Its search,
calendar, Discover/My Events tabs, and event cards are composed in
`src/features/community/screens/CommunityScreen.tsx`.

## Data and RSVP behavior

Events and RSVPs are loaded through the Community feature API and
`src/lib/db/events.ts`. Events are ordered by start time. The RSVP query first gets
the current Supabase Auth user and filters `event_rsvps.user_id` to that ID; database
RLS remains an additional boundary. Only `going` and `maybe` RSVPs count as active.
The feature API joins those records to events by event ID and removes duplicate
events.

Discover shows all events. My Events filters the same loaded event list to active
RSVPs, including past events. RSVP and cancellation updates persist to
`event_rsvps`; the hook reflects successful changes immediately and retries failed
loads without reloading on tab changes.

The schema has no event image or attendee-count fields. Cards therefore use the
event's title, description, location, and timestamps rather than assigning
unrelated sample images or fabricated attendance counts. Calendar markers come
from event start dates.

## Filters and creation

The filter sheet combines case-insensitive location matching with a date range
mode (any date, upcoming, or past) based on `location` and `start_time`. These
filters apply to the currently loaded list; the screen does not currently paginate
events.

The calendar (`CommunityEventsCalendar`) starts collapsed to the selected day's week,
so events, not a month grid, fill the first screen. **Show month** expands it; while
collapsed the arrows step a week at a time.

The list is split by `splitUpcomingAndPast` (`eventFilters.ts`): **Upcoming events**
soonest first, then **Past events** most recent first. An event that has started but
not ended (per `end_time`, or `start_time` when there is none) counts as upcoming.

The create form uses the required `title`, `description`, `location`, and
`start_time` columns and the optional `end_time`. Dates and times are picked with
`src/components/DateTimeField` (`@react-native-community/datetimepicker`): the
system dialog on Android, a wheel in a bottom sheet with Done on iOS, and the
browser's own date/time inputs on web (`DateTimeField.web.tsx`). The form still
stores local `YYYY-MM-DD` and 24-hour `HH:MM` text and converts it to ISO
timestamps, so validation doesn't depend on the platform picker.
Created events are standalone (`club_id` is null); the optional club relationship
is not exposed because this screen does not offer a club-membership picker. The
repository derives `created_by` from the authenticated Supabase user, and event
insertion remains subject to the existing authenticated insert policy and RLS.

## Organizer edit and delete

An event's creator sees **Edit** and **Delete** on its card; nobody else does. `EventDto`
carries `createdBy` for that check. `EventsRepository.updateEvent` / `deleteEvent` filter on
`created_by = auth.uid()` on top of the `events_update_owner` / `events_delete_owner` RLS
policies, and return `NOT_FOUND` when no owned row matches. Deleting an event removes its
RSVPs through the `event_rsvps.event_id` cascade.

Editing reuses `CreateCommunityEventForm` in `mode="edit"`, prefilled by `toEventFormValues`,
which converts the stored UTC times back to the organizer's local date and time (the reverse
of the create path). `useOrganizerEventActions` (`eventEdits.hooks.ts`) owns the edit/delete
state and reloads the list afterwards, because a new start time can move the event on the
calendar. Delete asks for confirmation first.
