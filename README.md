# Codesign Forge

A responsive coming soon page for Codesign Forge with an email notification subscription API.

## Stack

- Next.js App Router and React
- TypeScript and Tailwind CSS v4
- Prisma ORM 7 with PostgreSQL
- Zod request validation

## Local setup

1. Install Node.js 24 and npm.
2. Copy `.env.example` to `.env` and replace the placeholders with your Prisma Postgres values:
   - `DATABASE_URL`: pooled connection for application requests.
   - `DIRECT_URL`: direct connection for Prisma commands and migrations.
   - `RATE_LIMIT_SECRET`: a random private value used to hash client IPs for API rate limiting.
   - `ADMIN_PASSWORD`: the password for `/admin`.
   - `ADMIN_SESSION_SECRET`: a private random value used to sign admin sessions. Keep it secret and use a different value from `RATE_LIMIT_SECRET`.
3. Install dependencies and generate Prisma Client:

   ```bash
   npm install
   ```

   The `postinstall` script runs `prisma generate`.
4. Apply database migrations:

   ```bash
   npm run db:migrate
   ```

5. Start the development server:

   ```bash
   npm run dev
   ```

To create a random rate-limit secret with Node.js:

```bash
node -e "console.log(require('node:crypto').randomBytes(32).toString('base64'))"
```

## Website content editor

Open `/admin`, sign in with `ADMIN_PASSWORD`, and choose a section in the left menu. Text, links, image paths, FAQ answers, service/project/review lists, and form choices are saved to PostgreSQL and used on `/home`. Image fields accept paths to files in `public` (for example, `/assets/portfolio/example.png`). The Intro Video section accepts MP4, WebM, and Ogg uploads up to 50 MB; the video is stored in PostgreSQL and served to the homepage player. Apply pending migrations with `npm run db:migrate` before saving content or uploading video. The panel is password-protected and signs its 12-hour, HTTP-only admin session with `ADMIN_SESSION_SECRET`.

Keep `.env` and production credentials private. Generate a strong password and secret before deploying the editor.

## Contact form email delivery

The contact form posts to `/api/contact`. The server sends submissions to `hello@codesignforge.com` through the mailbox's authenticated SSL/TLS SMTP server. After signing in to `/admin`, open **Settings → Email delivery** to edit the SMTP host, port, username, sender address, and mailbox password, then send a test email. The password is encrypted in the database with a key derived from `ADMIN_SESSION_SECRET`; it is never returned to the browser. Keep `ADMIN_SESSION_SECRET` stable while an encrypted SMTP password is saved. Existing environment variables remain supported as a fallback:

- `SMTP_HOST` — `mail.codesignforge.com`.
- `SMTP_PORT` — `465` for secure SSL/TLS SMTP.
- `SMTP_USER` — `hello@codesignforge.com`.
- `SMTP_PASSWORD` — the mailbox password (set only in private environment/hosting settings).
- `CONTACT_FROM_EMAIL` — for example `Codesign Forge <hello@codesignforge.com>`.

If SMTP settings are missing, the form reports that delivery is not configured and provides the direct email address instead. Keep mailbox passwords in the admin settings or private environment settings; do not commit them. Apply the latest migration before using the admin email settings.

## Useful commands

```bash
npm run dev         # local development
npm run lint        # ESLint
npm run typecheck   # TypeScript
npm run db:migrate  # apply committed Prisma migrations
npm run build       # production build
npm run start       # run the production build
npx prisma validate # validate the Prisma schema
npx prisma generate # regenerate Prisma Client
```

There is no automated test script configured in this repository yet.

## Deploying to cPanel

This application requires a cPanel plan that includes **Setup Node.js App / Application Manager** and a supported Node.js runtime. It cannot be deployed as a static site because `/api/notifications/subscribe` runs on the server and writes to PostgreSQL. The standalone output is configured in `next.config.ts` and keeps that API available.

### Build the upload package

Build the package on a Linux machine with Node.js 24 or newer. This shared cPanel host cannot compile the app within its current memory limit; do **not** run `npm run build` there. The repository's **Build cPanel package** GitHub Actions workflow does this build on a Linux runner and publishes a downloadable artifact without needing deployment SSH secrets.

To get that package, open **Actions → Build cPanel package**, run the workflow (or use the run created by a push to `main`), then download its `codesignforge-cpanel-...` artifact. The downloaded artifact contains `cpanel-deploy.tar.gz`.

For a Linux machine with enough memory, the commands are:

```bash
npm ci
npm run build
npm run deploy:cpanel
```

The last command creates `cpanel-deploy/`. The workflow packages that directory, including the production dependencies, PostgreSQL migration files, public assets, and built static assets. Upload and extract `cpanel-deploy.tar.gz` into the application root selected in cPanel's Node.js Application Manager. Keep the production environment variables configured there. Standalone output can contain platform-specific native modules, so build it on Linux for Linux hosting.

### Configure the cPanel application

1. In **Setup Node.js App**, create an application using Node.js 24 or newer, production mode, and the domain/subdomain you want to use. Set the application root to the directory where you uploaded the package.
2. Set the startup file to `startup.js`. This wrapper runs the pending migrations before starting the standalone Next.js server.
3. Add these environment variables in the application settings:
   - `NODE_ENV=production`
   - `DATABASE_URL` — PostgreSQL connection URL reachable from the cPanel host.
   - `DIRECT_URL` — direct PostgreSQL connection URL used for migrations (may match `DATABASE_URL` if your provider does not issue a separate URL).
   - `RATE_LIMIT_SECRET` — a private random value; generate one with `node -e "console.log(require('node:crypto').randomBytes(32).toString('base64'))"`.
   - `ADMIN_PASSWORD` — a strong password for the `/admin` content editor.
   - `ADMIN_SESSION_SECRET` — a separate random secret for signed admin sessions.
   - `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, and `CONTACT_FROM_EMAIL` — optional private SMTP fallback settings. You can configure SMTP in `/admin` after applying migrations.
4. The downloaded package already contains production dependencies. If Application Manager requires an install step, use `npm install --omit=dev`; do not run the source project's build on cPanel. Prisma generation does not connect to the database.
5. Before switching traffic, run `npm run db:migrate` from the application root with `DIRECT_URL` and `DATABASE_URL` configured. This applies the committed database migrations to PostgreSQL.
6. Restart the application in Application Manager.

### GitHub Actions deployment

`.github/workflows/deploy-cpanel.yml` builds the standalone app on a Linux GitHub runner, runs the type check, prepares the cPanel bundle, and sends it to the configured cPanel app over SSH whenever `main` changes. The cPanel server does not run `next build`, avoiding the process limits encountered on this shared host. The workflow keeps one prior app bundle until the HTTPS health check succeeds and rolls back if that check fails.

Before enabling it:

1. In cPanel Application Manager, confirm the app is attached to `codesignforge.com`, uses Node.js 24, and has its application root set to the folder that will be stored in `CPANEL_APP_ROOT`. Set its startup file to `startup.js`.
2. Configure the production environment in Application Manager: `NODE_ENV=production`, `DATABASE_URL`, `DIRECT_URL`, `RATE_LIMIT_SECRET`, `ADMIN_PASSWORD`, and `ADMIN_SESSION_SECRET`. This application requires PostgreSQL; the current cPanel dashboard showed no local databases, so use a reachable PostgreSQL service unless the hosting plan provides one separately. Never put production credentials into GitHub or the repository.
3. Enable cPanel SSH access and add a dedicated deployment key. Confirm the hosting provider's SSH hostname, port, and host-key fingerprint; pin the verified host key rather than trusting an unverified `ssh-keyscan` result.
4. Add these encrypted GitHub repository Actions secrets: `CPANEL_SSH_HOST`, `CPANEL_SSH_USER`, `CPANEL_SSH_PORT`, `CPANEL_SSH_PRIVATE_KEY`, `CPANEL_SSH_KNOWN_HOSTS`, and `CPANEL_APP_ROOT`. `CPANEL_SSH_KNOWN_HOSTS` must contain the verified OpenSSH known-hosts line for that host. `CPANEL_APP_ROOT` must be the Node app root inside the cPanel account home, not `public_html`.
5. Set Application Manager's startup file to `startup.js`, then push a commit to `main` or run **Deploy to cPanel** from GitHub Actions. The wrapper applies pending Prisma migrations before starting Next.js, and Passenger is restarted through `tmp/restart.txt`.

The workflow deploys the built artifact over SSH; do not also configure cPanel Git Version Control to overwrite the live app root. A cPanel Git clone may be kept as a source mirror, but it is not the deployment mechanism. Production database connectivity and SSH credentials must be in place before a first deployment can pass its health check.

The cPanel Node.js feature is supplied by the hosting provider, and providers can vary in Node.js versions, PostgreSQL access, and reverse-proxy setup. If Application Manager or Node.js 24 is unavailable, ask the host to enable a compatible Node.js application environment; static file hosting alone cannot run this app's subscription API.

## GitHub and Vercel

- Commit `package-lock.json`, Prisma schema and migration files, and `.env.example`.
- `.gitignore` excludes local environment files, generated Prisma Client, `node_modules`, `.next`, and Vercel build output.
- Import the repository into Vercel as a Next.js project. The default install and build commands are sufficient; no `vercel.json` is needed.
- Set `DATABASE_URL`, `DIRECT_URL`, and `RATE_LIMIT_SECRET` in Vercel for each required environment. Keep the pooled URL in `DATABASE_URL` and the direct URL in `DIRECT_URL`. SMTP environment variables are optional if you configure email delivery in `/admin` after applying migrations.
- Apply pending database migrations with `npm run db:migrate` before deploying code that depends on them. Vercel's standard build does not run database migrations automatically.
- Prisma Client is generated by the install lifecycle script. Vercel currently defaults to Node.js 24, which satisfies the package's Node.js engine requirement.
- Use Node.js 24 or newer for Prisma ORM 7. The `Digital Display` font is provided under its non-commercial license; see `public/fonts/digital-display-license.txt`.

Do not commit `.env` or any production connection string. Rotate any database credential that has been shared outside the deployment secret store, then update local and Vercel environment variables.
