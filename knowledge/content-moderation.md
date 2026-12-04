# Board and chat moderation

The backend supports reports on board posts, comments, and individual chat messages.
`src/lib/db/contentReports.ts` provides `submit`, `listReports`, `listActions`,
`resolve`, and `restore`; the listing-specific backend is documented in
[listing-moderation.md](listing-moderation.md). There is no reporting or admin UI yet.
User write restrictions and cross-content history are described in
[user-moderation.md](user-moderation.md).

## Reports and decisions

- Signed-in users can report visible board posts or comments. Only a current chat member
  can report a non-deleted, non-hidden message in that conversation.
- Reports contain an immutable snapshot of the content, author, optional media references,
  reporter, reason, and optional details. A reporter may have one open report per target.
  Admins can filter the queue by content type and status, dismiss or hide an open report,
  and restore hidden content. Decisions and restorations are recorded atomically.
- Report and action tables are admin-only; direct client writes are denied. Reports
  preserve their target ID and snapshot even if the original content is deleted.
- The same trusted `app_metadata.role = "admin"` claim and token-refresh limitations
  apply as for listings. Club admin roles do not confer app-wide access.

## Visibility and private messages

Hidden board rows are readable only by their author or an admin; normal feeds exclude
them for everyone. Comments under a hidden post are unavailable to the public and other
users, and new comments on it are rejected. Board post images are in a public bucket:
hiding the row does not revoke a known image URL.

Admins do **not** receive general chat or message access. A report snapshot contains
only the specific reported message, and admins can obtain signed URLs only for its
reported chat-media objects. The sender's other messages and unreported files remain
membership-scoped.

Hiding a message replaces its visible text with `Message removed by moderation` and
removes its media references. The original is held in an inaccessible table for restore;
updating the message row also permits the existing chat Realtime subscription to receive
the tombstone. Restore puts the original back unless the sender deleted the message
while it was hidden. Already delivered content cannot be recalled from a device.

Members cannot obtain fresh signed URLs for media referenced only by hidden messages.
If another visible message references the same object, it remains accessible through
that message. Already-issued signed URLs can remain usable until they expire (one hour).

## Attachment retention and review

At report time, each existing reported chat-media object is pinned to the report using
a foreign key. Its owner cannot delete it through Supabase Storage while the report
exists, even after the message is deleted or the report is dismissed. Files already
missing when reported cannot be recovered; attempts to open them return a storage error.
Snapshots, pinned attachments, and moderation records also survive account deletion.
This does not protect against privileged deletion outside the Storage API or external
backups. Direct writes to the evidence tables are denied to client roles.

There is **no automatic retention period or evidence-deletion workflow** yet. Agree on
retention, access oversight, and an approved deletion process before production rollout.
The new private-message and Storage access rules also require security review before
deployment. Supabase Realtime is not available in the local Compose stack, so actual
live delivery of tombstones must also be verified on a Realtime-enabled environment.
