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
- `CONTACT_FROM_EMAIL` — for example `CoDesign Forge <hello@codesignforge.com>`.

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

Use Node.js 24 or newer on a Linux machine (or the cPanel server's terminal):

```bash
npm ci
npm run build
npm run deploy:cpanel
```

The last command creates `cpanel-deploy/`. Upload the **contents** of that folder into the application root selected in cPanel's Node.js Application Manager. The script packages Next.js standalone output with a production-only manifest, PostgreSQL migration files, public assets, and the built static assets. It removes any previous package before preparing a new one. Build the package on Linux when possible; standalone output can contain platform-specific native modules and should not be built on Windows for Linux hosting.

### Configure the cPanel application

1. In **Setup Node.js App**, create an application using Node.js 24 or newer, production mode, and the domain/subdomain you want to use. Set the application root to the directory where you uploaded the package.
2. Set the startup file to `server.js`.
3. Add these environment variables in the application settings:
   - `NODE_ENV=production`
   - `DATABASE_URL` — PostgreSQL connection URL reachable from the cPanel host.
   - `DIRECT_URL` — direct PostgreSQL connection URL used for migrations (may match `DATABASE_URL` if your provider does not issue a separate URL).
   - `RATE_LIMIT_SECRET` — a private random value; generate one with `node -e "console.log(require('node:crypto').randomBytes(32).toString('base64'))"`.
   - `ADMIN_PASSWORD` — a strong password for the `/admin` content editor.
   - `ADMIN_SESSION_SECRET` — a separate random secret for signed admin sessions.
   - `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, and `CONTACT_FROM_EMAIL` — optional private SMTP fallback settings. You can configure SMTP in `/admin` after applying migrations.
4. Click **Run NPM Install** (or run `npm install --omit=dev` from the application root). The prepared package includes Prisma generation and migration commands; Prisma generation does not connect to the database.
5. Before switching traffic, run `npm run db:migrate` from the application root with `DIRECT_URL` and `DATABASE_URL` configured. This applies the committed database migrations to PostgreSQL.
6. Restart the application in Application Manager.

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
