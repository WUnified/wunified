# Temporary administration CLI

The CLI is a stopgap for trusted administrators until a dashboard exists. It signs in
with an ordinary admin account and uses the same database permissions as the app. It
does not use a service-role key and does not grant admin access.

## Setup

Apply the moderation migrations first. A trusted Supabase administrator must assign
`app_metadata.role = "admin"` to the account; sign in again after changing the claim.
Install the project's development dependencies (`tsx` runs the TypeScript CLI on Node
20 and later). Configure the Supabase URL and **publishable or legacy anon key**, not
a service-role or secret key. For example, in PowerShell:

```powershell
$env:EXPO_PUBLIC_SUPABASE_URL = 'https://your-project.supabase.co'
$env:EXPO_PUBLIC_SUPABASE_ANON_KEY = 'your-publishable-or-anon-key'
npm run admin
```

Use the correct project and a private, trusted interactive terminal. Remote connections
require HTTPS; HTTP is allowed only for localhost. The CLI prompts for the admin email
and password, does not echo the password, and does not persist the session. It checks
admin access against the backend before showing the menu. Exit with `0` or Ctrl+C.
There is no MFA challenge flow. If the backend enforces MFA, the CLI cannot complete
that challenge; otherwise this tool does not add MFA enforcement of its own.

## Operations

- Browse reports by content type and status, move between pages, inspect a report and
  recent content actions, and dismiss or hide an open report. Listing inspection shows
  the current listing when available; the report retains only its title after deletion.
- Inspect an individual's current restriction and paginated moderation history using
  their user ID. History includes dismissals and restorations, not just violations.
- Restrict or unrestrict a user's writes. A blank expiry is indefinite; a temporary
  expiry must include a timezone (for example `2027-01-01T12:00:00Z`). Restrictions
  do not prevent login or reading, and cannot be imposed on admins.
- Restore a hidden listing, board post, comment, or message by content ID.

Every change requires a reason and explicit `yes` confirmation. Authorization and
validation remain server-side; stale or concurrent decisions may fail and should be
reviewed again. Report text and IDs are untrusted and are escaped in output. The CLI
may display sensitive reports, moderation history, and reported private-message
attachments: avoid terminal recording or sharing output. Attachment links are created
only on request, expire after 60 seconds, and are bearer credentials while valid.
This tool does not provide general access to private conversations.

See [listing moderation](listing-moderation.md), [content moderation](content-moderation.md),
and [user moderation](user-moderation.md) for retention, privacy, access-revocation, and
rollout limitations. The CLI does not solve those limitations or add an appeal route.
