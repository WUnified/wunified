# Production Deployment Runbook

How to take WUnified from this repository to a live, public URL with a custom domain,
TLS, health probes, and monitoring, and how to cut the release artifacts. Written for the
v1.0.0 launch; every step uses a free tier except the domain name.

**Time needed:** about 2 to 3 hours the first time, most of it waiting on DNS.

| Piece | Recommended service | Cost |
|---|---|---|
| Backend (auth, database, storage, realtime) | Supabase, free plan | $0 |
| Web hosting + TLS certificate | Cloudflare Pages (or Netlify) | $0 |
| Custom domain | Any registrar (Cloudflare Registrar, Porkbun, Namecheap) | about $2 to $12 per year |
| Error monitoring | Sentry, free Developer plan | $0 |
| Uptime monitoring | UptimeRobot or Better Stack, free plan | $0 |
| Release artifacts | GitHub Actions + GitHub Container Registry (public repo) | $0 |

Accounts belong to the team, not to one person's personal login, where the service
allows it: add every teammate to the Supabase organization, the hosting team, and the
Sentry organization so the project outlives any single account.

---

## 1. Backend: hosted Supabase

1. Create a project at supabase.com (region: US Central or US East). Save the database
   password in the team's password manager.
2. **Apply the schema.** From a clone of `main`, with the Supabase CLI (installed as a dev
   dependency: `npx supabase`):

   ```bash
   npx supabase login
   npx supabase link --project-ref <project-ref>
   npx supabase db push            # applies supabase/migrations in order
   ```

3. **Demo data (optional, for the showcase).** `supabase/seed.sql` creates 20 demo
   students, listings, clubs, events, and chats, all with the password
   `wunified-test-password`, and allowlists `@example.test` signups. Load it with
   `psql "<connection string>" -f supabase/seed.sql` (Project Settings > Database).
   **After the showcase**, remove the allowlist entry so strangers can't sign up as
   `anything@example.test`:

   ```sql
   delete from public.wsu_signup_allowlist where entry = '@example.test';
   ```

   and change or delete the demo accounts.
4. **Auth settings** (Authentication > Sign In / Providers and URL Configuration):
   - Email provider on, **Confirm email on**. The WSU verification gate depends on it:
     with confirmation off (Supabase calls it "autoconfirm"), every sign-up is marked
     confirmed immediately, so anyone can register a WSU address they don't own. Check
     with `curl -s "https://<project>.supabase.co/auth/v1/settings" -H "apikey: <anon key>"`;
     `"mailer_autoconfirm": false` is what production should show.
   - Site URL: `https://<your domain>`. Add the same URL to Redirect URLs.
   - The built-in mailer sends only a few emails per hour. For real signups, add custom
     SMTP (Authentication > Emails > SMTP Settings). For the showcase, sign in with the
     pre-made demo accounts instead of signing up live.
5. Copy the **Project URL** and the **anon public key** (Project Settings > API). Never
   copy the service role key into the app, the host, or GitHub.

> Free projects pause after about a week without traffic. Resume from the dashboard, and
> check it the morning of any demo.

## 2. Web app: Cloudflare Pages

1. Cloudflare dashboard > Workers & Pages > Create > Pages > Connect to Git > choose
   `WUnified/wunified`, branch `main`.
2. Build settings:

   | Setting | Value |
   |---|---|
   | Framework preset | None |
   | Build command | `npx expo export --platform web --output-dir dist && sh scripts/web/prepare-pages.sh dist` |
   | Build output directory | `dist` |
   | Environment variables | `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_ANON_KEY`, `EXPO_PUBLIC_SENTRY_DSN`, `EXPO_PUBLIC_APP_ENV=production`, `NODE_VERSION=20` |

3. Deploy. The site gets a `*.pages.dev` URL with TLS right away. Deep links such as
   `/login` work because Pages serves `index.html` for unknown paths when the build has no
   `404.html`. Pages may log a warning that the `public/_redirects` rule loops and is
   ignored; that is expected, since the rule is there for Netlify.
   **Fonts:** the export puts the Google Fonts files under `dist/assets/node_modules/`,
   and Pages never uploads a folder with that name, so without
   `scripts/web/prepare-pages.sh` the app stops on "Font loading error". The build
   command above runs it.
4. **Health probes.** The `functions/` folder holds two Cloudflare Pages Functions that
   Pages deploys with the site: `/healthz` (liveness, always 200 while Pages serves the
   deployment) and `/readyz` (readiness, 200 only when Supabase Auth answers, otherwise
   503). `/readyz` reads `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY`
   from the Pages environment variables above, so set them for **Production** as well as
   the build. Check after each deploy:

   ```bash
   curl -sS https://<your site>/healthz   # ok
   curl -sS https://<your site>/readyz    # {"status":"ready","backend":"ok"}
   ```

**Deploying from the command line instead of Connect to Git** (what the v1.0.0 launch
used). This uploads a local build and the `functions/` folder; no Git integration needed:

```bash
npx wrangler@4 login
npx wrangler@4 pages project create wunified --production-branch main   # first time only
EXPO_PUBLIC_SUPABASE_URL=https://<project>.supabase.co \
EXPO_PUBLIC_SUPABASE_ANON_KEY=<anon key> \
EXPO_PUBLIC_SENTRY_DSN=<dsn> EXPO_PUBLIC_APP_ENV=production \
  npx expo export --platform web --output-dir dist
sh scripts/web/prepare-pages.sh dist   # Pages won't upload assets/node_modules (fonts)
npx wrangler@4 pages deploy dist --project-name wunified --branch main
# Runtime values for the /readyz function (once; they persist across deploys):
npx wrangler@4 pages secret put EXPO_PUBLIC_SUPABASE_URL --project-name wunified
npx wrangler@4 pages secret put EXPO_PUBLIC_SUPABASE_ANON_KEY --project-name wunified
```

[`deploy-web.yml`](../.github/workflows/deploy-web.yml) repeats those build and deploy
steps on every push to `main` once the repository has the secrets `CLOUDFLARE_API_TOKEN`
(a token with the **Cloudflare Pages: Edit** permission) and `CLOUDFLARE_ACCOUNT_ID`.
Until then it skips with a notice, and deploys are manual.

**Netlify instead:** same build command and variables, publish directory `dist`; its SPA
fallback comes from `public/_redirects`.

**Container instead:** any host that runs a Docker image (Fly.io, Render, Railway, a VM)
can run `ghcr.io/wunified/wunified:<tag>` from the release workflow, with
`SUPABASE_HEALTH_URL=https://<project>.supabase.co/auth/v1/health` and
`SUPABASE_ANON_KEY=<anon key>` set so `/readyz` checks the backend.

## 3. Custom domain and TLS

1. Buy the domain (or use one a teammate or the club already owns).
2. Cloudflare Pages > the project > Custom domains > Set up a custom domain. If the
   domain's DNS is on Cloudflare this is one click; otherwise add the CNAME it shows at
   your registrar.
3. Wait for the certificate to show **Active**, then check:

   ```bash
   curl -sSI https://<your domain> | head -1          # HTTP/2 200
   curl -sSI http://<your domain> | grep -i location   # redirects to https
   ```

4. Update Supabase Auth's Site URL and Redirect URLs to the custom domain (step 1.4).

## 4. Monitoring

**Errors (Sentry).**
1. Create a free Sentry account and a project of type **React Native**.
2. Copy its DSN into `EXPO_PUBLIC_SENTRY_DSN` on the web host and as a GitHub repository
   variable (step 5). Redeploy.
3. Check it works: open `https://<your site>/?sentry-test`. The app sends one event,
   "Sentry smoke test from the live site", tagged `smoke_test: true` with the
   environment and release; it should appear in Sentry within a minute. (Throwing an
   error from the browser devtools console does not work as a test: errors evaluated in
   the console never reach the page's error handlers, so Sentry never sees them.)

**Availability (uptime monitor).** Create HTTP monitors at UptimeRobot or Better Stack:

| Monitor | URL | Expect |
|---|---|---|
| Web app | `https://<your domain>/` | 200 |
| Backend auth | `https://<project>.supabase.co/auth/v1/health?apikey=<anon key>` | 200 |
| Liveness | `https://<your domain>/healthz` | 200 |
| Readiness | `https://<your domain>/readyz` | 200 |
| Container probes (if you run the image) | `/healthz`, `/readyz` on port 8080 | 200 |

Most uptime services offer a free public status page; link it from the README if you make
one.

## 5. Release artifacts and the v1.0.0-RELEASE tag

1. GitHub > Settings > Secrets and variables > Actions > **Variables**: add
   `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_ANON_KEY`, and
   `EXPO_PUBLIC_SENTRY_DSN`. (These are public client values; the service role key never
   goes here.)
2. Dry run before tagging: Actions > Release > Run workflow, and Actions > Android APK >
   Run workflow, both on `main`. GitHub offers Run workflow only once a workflow file is on
   the default branch, so this works after the release workflows are merged, not before.
   Both upload their files as workflow artifacts without making a release. Doing this first
   means the tag's run is not the first time either workflow has run.
3. When `main` is final and both dry runs pass, tag it:

   ```bash
   git checkout main && git pull
   git tag -a v1.0.0-RELEASE -m "WUnified 1.0.0: Prototype 4 production release"
   git push origin v1.0.0-RELEASE
   ```

4. The tag starts both workflows. When they finish, the GitHub release
   `v1.0.0-RELEASE` has:
   - `wunified-image-v1.0.0-RELEASE.tar.gz`: the Docker image (`docker load`)
   - `wunified-web-v1.0.0-RELEASE.zip`: the static web build
   - `wunified-v1.0.0-RELEASE.apk`: the Android app
   and the image is also at `ghcr.io/wunified/wunified:v1.0.0-RELEASE`.
5. Make the container package public: GitHub > the org's Packages > `wunified` >
   Package settings > Change visibility > Public, so anyone can `docker pull` it.

## 6. Launch checklist

- [ ] Supabase project created, migrations pushed, email confirmation on (`mailer_autoconfirm: false`)
- [ ] Demo accounts work on the live site
- [ ] Live site on the custom domain with an active certificate
- [ ] `/healthz` and `/readyz` return 200 on the live site
- [ ] Sentry receives the `?sentry-test` event from the live site
- [ ] Uptime monitors green
- [ ] Repository variables set; release dry run passed
- [ ] `ghcr.io/wunified/wunified` package visibility set to **Public** (step 5.5)
- [ ] Open issues closed or triaged; merged branches deleted
- [ ] README live URL and badges filled in
- [ ] `v1.0.0-RELEASE` tag pushed; release has the image, web zip, and APK
- [ ] After the showcase: `@example.test` removed from the allowlist
