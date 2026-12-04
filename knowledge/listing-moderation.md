# Listing reports and moderation

The listing backend supports manual marketplace reports. Board posts, comments, and
individual chat messages use the separate backend in [content-moderation.md](content-moderation.md).
There is no reporting UI or administrator screen yet; trusted admins can use the
temporary [administration CLI](admin-cli.md). Temporary or indefinite
user write restrictions are described in [user-moderation.md](user-moderation.md).
Automated moderation, notifications, and appeals are not implemented.

## Contract

`src/lib/db/listingReports.ts` exposes `submit`, `listReports`, `getListing`, `listActions`,
`resolve` and `restore`. All calls require a signed-in user; listing reports and action history are
visible only to app admins. Queue and action reads accept an offset and a limit of 1–100;
`listReports` also accepts an optional `open`, `dismissed`, or `hidden` status filter.

- Any signed-in user can report an active, non-hidden listing with a 1–100 character
  reason and optional details of up to 2,000 characters. The database supplies the
  reporter identity and listing title. A reporter may have only one open report for the
  same listing; after resolution they may report it again.
- An admin resolves an open report by dismissing it or hiding its listing, supplying a
  1–1,000 character reason. Hiding an already hidden or deleted listing fails; other
  open reports can still be dismissed. Restoring a hidden listing is a separate action.
- The database writes each decision and restoration to an admin-only audit table in the
  same transaction. The original listing ID and report title survive listing deletion,
  but the report does not preserve the full listing content or images.
- Hide decisions lock the listing before the report, matching owner deletion and avoiding
  a listing/report lock-order deadlock. A concurrent deletion can still make a hide fail
  with not found; the report can then be dismissed.
- Hidden listings are unreadable to the public and other students. Their seller and
  admins can still read them by ID; the marketplace `listActive` feed excludes them for
  everyone. Moderation is independent of the seller's `active`/`sold`/`reserved`/
  `archived` status, so restoring a sold or archived listing does not reactivate it.
- The database controls `moderation_hidden` with column grants. New listing columns
  that clients must write need explicit grants; never grant clients write access to
  `moderation_hidden`. Direct writes to reports and audit records are denied.

## Admin access

The app-wide admin role is the trusted JWT `app_metadata.role = "admin"` claim, not a
club admin role or user-editable `user_metadata`. A trusted Supabase administrator must
grant and revoke it using a server-side admin workflow; do not put a service-role key in
the app. Granting or revoking a claim is reflected when a new token is issued. An
already-issued token can retain admin access until it expires, so this is not immediate
revocation.

For local integration tests, the seed includes `moderator@example.test` with this claim.
An existing local database seeded before this fixture will not have the account; use
the fresh integration stack or deliberately rebuild local data after backing up anything
needed. Never promote a real account through the local seed.

## Limitations and operations

Listing images are in a **public** bucket and some legacy listings contain external URLs.
Hiding a row does not revoke a known image URL, remove an object, or purge caches. Do not
represent a hidden listing as having its media made inaccessible; a separate reviewed
removal or private-storage design is needed for that guarantee.

There is no report rate limiting or retention policy yet. Before wider rollout, decide
how to handle report spam, evidence retention, and administrator escalation.

The migration is additive and existing listings default to visible. If rollback is
necessary, first decide how to preserve reports and audit history and how to keep hidden
content hidden; simply dropping the migration's policies or column would expose it.
Test a reviewed rollback on a disposable database before applying it anywhere else.
