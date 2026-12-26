# Team workspace

Sign in to the existing main admin at `/admin` and open **Team workspace**, or visit `/workspace` directly for an invited account.

## Getting started

1. Configure SMTP in the main admin. Set `TEAM_PUBLIC_URL` to the public HTTPS origin if it differs from the default site URL.
2. In **Team**, create or edit roles and select permissions for projects, blogs and services. Invite a member by email and assign a role.
3. The member opens the invitation and sets a password. Invitations expire after 24 hours and can be resent.
4. Members save drafts and submit them for review. An owner or another member with the matching approval permission can publish or request changes. Staff cannot approve their own submissions.
5. **History** shows revisions and review notes. Restoring a previous version submits a new review request. Conflicting changes must be recreated from the latest published content.

Members with approval permissions must enroll an authenticator in **Profile** before approving changes. The owner can reset a member's authenticator from **Team**, which revokes their sessions. Draft image uploads remain private until approval.

Members can update their profile and request a password reset by email. The owner can suspend accounts, revoke sessions and send reset links. Passwords are hashed and cannot be displayed. The existing main admin password remains managed by the server configuration.

## Deployment

Apply the additive Prisma migrations with `npm run db:migrate` against the intended database before serving this version. The existing cPanel startup wrapper runs migrations on startup. Back up the database before deployment and confirm SMTP delivery using a test invitation. Existing public pages and the main admin remain available.

## Tests

Run `npm run test:workspace` for policy and TOTP tests. For the HTTP integration test, build the app, create an empty local PostgreSQL database named `codesign_workspace_test`, and set `WORKSPACE_TEST_DATABASE_URL` to its connection URL. Run `npm run test:workspace:integration`. The test applies migrations and writes test data to that database. It refuses non-local URLs, URL options and nonempty databases. Use a fresh disposable database for each run.
