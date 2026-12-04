# Home Dashboard and Profile Activity

Before December 2026, the top of Home and the Profile stats were hard-coded samples
(`homeDashboardMockData.ts`, "0 Connections / 0 Posts / 0 Saved"). They now come from
real data, with no new tables.

## Home (`src/features/home/dashboard.ts`, `dashboard.hooks.ts`)

`useHomeDashboard` loads three existing sources in parallel (`Promise.allSettled`), and
pure builders in `dashboard.ts` shape them:

| Section | Source | Rules |
|---|---|---|
| Notifications | `loadChats()` + `loadCommunityEvents()` | Unread chats, newest first ("3 new messages from Kevin"), then events the student is **going** to within 7 days. There is no notifications table; these are derived. Tapping one opens the chat, or Community for an event. The bell's dot shows only when something is unread. |
| Discover clubs | `useClubs({ pageSize: 8 })` | A horizontal preview below Notifications; View all opens the searchable directory, and cards open club profiles. |
| Upcoming events | `loadCommunityEvents()` | Next 5 events that haven't ended, soonest first, labeled "You're going" when RSVP'd. |
| Your clubs | `loadMyMemberships()` | Pending requests first, then clubs the student owns, then the rest by name; suspended memberships are hidden. Rows open the corresponding club profile. |

One failing source empties only its own section and shows "Some of Home couldn't load.
Pull down to try again." Pull-to-refresh reloads both the dashboard and the board.
The dashboard and Discover preview also reload on returning to Home from a club screen.

**Demo data:** seed events are relative to the time the database was seeded. A local
database seeded weeks ago has only past events, so "Upcoming events" is empty until
`npm run dev:reset`.

## Board comment counts

`board_posts` reads select `board_comments(count)`, so every `BoardPostDto` carries a
`commentCount` from the same request. Cards show "3 comments", or "Comment" when there
are none.

## Profile (`src/lib/db/profileSummary.ts`, `features/profile/summary.hooks.ts`)

`fetchProfileSummary(userId)` returns active listing, post, and active club counts
(head-only count queries) and the 3 newest posts with comment counts. `ProfileStats` and
`ProfileRecentPosts` render them; while loading the stats show "–", never a fake 0.

## Listing and post screens

Listings and board posts open as their own screens instead of popups:
`app/listings/[listingId].tsx` (`ListingDetailScreen`) and `app/posts/[postId].tsx`
(`PostDetailScreen`). Both use the shared `src/components/ScreenHeader` (Back, with a
fallback route when opened from a link). The grid, the Saved dropdown, and a chat's
listing card all open the listing screen. The post screen reuses `CommunityBoardPostCard`
with `expanded` (comments open); in the feed the card gets `onOpen` instead. Event,
profile and Settings screens are still to do (UI review items 15–17).
