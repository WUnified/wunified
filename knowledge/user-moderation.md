# User write restrictions and moderation history

The backend supports temporary or indefinite **write restrictions**, not Supabase Auth
login bans. Restricted users can sign in and read content they are otherwise authorized
to see. They cannot post, message, change profiles, delete their own content, submit
reports, upload or delete files, or perform other application writes. There is no
moderation UI, notification, or appeal workflow yet.
Trusted admins can use the temporary [administration CLI](admin-cli.md).

`src/lib/db/userModeration.ts` exposes:

- `restrict(userId, reason, expiresAt?)` and `unrestrict(userId, reason)` for app admins.
  An omitted expiry is indefinite; a temporary restriction expires automatically.
  Both actions require a reason and are recorded. Admins cannot restrict themselves or
  another account whose current trusted `app_metadata.role` is `admin`.
- `getRestriction(userId)` for admins, and `getMyRestriction()` for a signed-in user
  to discover their own active restriction and expiry. The latter does not expose
  the administrator's reason.
- `listHistory(userId, { offset, limit })` for admins. It combines listing, board,
  comment, message, and account-restriction actions, including actor, outcome, reason,
  date, and related IDs. A dismissal is not a violation; restore and unrestrict actions
  must also be shown as distinct outcomes. History is ordered newest first.

## Enforcement and limitations

The restriction is checked against the database on each write, so it applies to an
already-issued token without waiting for refresh. Statement triggers on the existing
application tables and `storage.objects` also protect mutations performed by
security-definer functions and return a permission error for zero-row writes. Future
client-writable tables or write-capable functions that mutate other tables must be
covered explicitly and tested; RLS and client-side UI checks alone are not sufficient.
Trusted server/service-role operations without an end-user JWT are outside this rule.
GoTrue account operations such as password or email changes are also outside this rule.
Writes already in flight when a restriction starts may complete.

An active restriction blocks reporting and individual content deletion, but a user can
still delete their own account. The deletion RPC authorizes only its current transaction
and user through a private, client-inaccessible table; the original deletion function
is also private. A failure rolls back the authorization together with the deletion.
Users still need an external way to report abuse; establish one before deployment.
Existing signed URLs may remain valid, and public content can be
read without signing in. Restrictions do not retroactively hide a user's content or
prevent them from creating a separate account.

Listing reports now capture the seller at report time; action records capture their
subject at decision time, so history survives later content deletion. The migration
backfills existing actions where their author can still be determined. Historical
listing actions whose listings had already been deleted cannot be attributed
retroactively. Subject IDs and restriction history have no automatic retention policy.

Security-review the enforcement and privacy implications before rollout. Verify the
live Supabase Storage behavior as well as the local integration tests, and design an
approved retention/deletion process. Rolling back enforcement removes restrictions;
preserve the action history and decide how existing restrictions will be enforced first.
