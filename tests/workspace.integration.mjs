import { createRequire } from "node:module";
import { spawn, spawnSync } from "node:child_process";
import { randomBytes, createHash } from "node:crypto";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
import path from "node:path";
import net from "node:net";

const root = process.cwd();
const require = createRequire(path.join(root, "package.json"));
const { Client } = require("pg");
const sharp = require("sharp");
const url = process.env.WORKSPACE_TEST_DATABASE_URL;
if (!url) throw Error("Set WORKSPACE_TEST_DATABASE_URL to a fresh local codesign_workspace_test database.");
const parsed = new URL(url);
if (!["postgres:", "postgresql:"].includes(parsed.protocol) || !["localhost", "127.0.0.1"].includes(parsed.hostname) || parsed.pathname !== "/codesign_workspace_test" || parsed.search) {
  throw Error("Integration tests only accept a local codesign_workspace_test database without URL options.");
}
const client = new Client({ connectionString: url });
await client.connect();
const tables = await client.query("SELECT count(*)::int AS count FROM information_schema.tables WHERE table_schema = 'public'");
if (tables.rows[0].count) { await client.end(); throw Error("The test database must be empty."); }
const port = await new Promise((resolve, reject) => {
  const server = net.createServer();
  server.on("error", reject);
  server.listen(0, "127.0.0.1", () => { const p = server.address().port; server.close(() => resolve(p)); });
});
let app;
try {
  const env = { ...process.env, DATABASE_URL: url, DIRECT_URL: url, ADMIN_PASSWORD: randomBytes(24).toString("hex"), ADMIN_SESSION_SECRET: randomBytes(32).toString("hex"), RATE_LIMIT_SECRET: randomBytes(32).toString("hex") };
  const migration = spawnSync(process.execPath, ["node_modules/prisma/build/index.js", "migrate", "deploy"], { cwd: root, env, encoding: "utf8" });
  if (migration.status !== 0) throw Error("Migration failed: " + migration.stderr);
  app = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", String(port), "-H", "127.0.0.1"], { cwd: root, env, stdio: "ignore" });
  const base = "http://127.0.0.1:" + port;
  let ready = false;
  for (let i = 0; i < 60; i++) {
    try { if ((await fetch(base + "/workspace")).ok) { ready = true; break; } } catch {}
    await new Promise(r => setTimeout(r, 500));
  }
  assert(ready, "Test server did not start.");
  const jars = { owner: "", staff: "" };
  async function call(p, jar, body, form) {
    if (p === "/api/team/revisions" && body?.action === "review" && body.version === undefined) {
      const row = await client.query('SELECT version FROM team_revisions WHERE id=$1', [body.id]);
      body = { ...body, version: row.rows[0]?.version || 1 };
    }
    const headers = { Origin: base, ...(jar && jars[jar] ? { Cookie: jars[jar] } : {}), ...(!form && body !== undefined ? { "Content-Type": "application/json" } : {}) };
    const res = await fetch(base + p, { method: body === undefined && !form ? "GET" : "POST", headers, ...(form ? { body: form } : body !== undefined ? { body: JSON.stringify(body) } : {}) });
    if (jar && res.headers.getSetCookie().length) {
      const cookies = new Map(jars[jar].split("; ").filter(Boolean).map(x => [x.split("=")[0], x]));
      for (const c of res.headers.getSetCookie()) cookies.set(c.split("=")[0], c.split(";")[0]);
      jars[jar] = [...cookies.values()].join("; ");
    }
    return { status: res.status, json: await res.json().catch(() => null) };
  }
  function ok(r, label) { assert.equal(r.status, 200, label + ": " + JSON.stringify(r.json)); return r.json; }
  assert.equal((await call("/api/team/workspace")).status, 401);
  ok(await call("/api/admin/login", "owner", { password: env.ADMIN_PASSWORD }), "owner login");
  const roles = ok(await call("/api/team/manage", "owner"), "roles").roles;
  const token = randomBytes(32).toString("base64url");
  const hash = createHash("sha256").update(token).digest("hex");
  const editor = roles.find(r => r.id === "role-editor");
  await client.query(`INSERT INTO team_members (id,email,"roleId","invitationHash","invitationExpires") VALUES ($1,$2,$3,$4,now()+interval '1 hour')`, ["test-staff", "staff@example.test", editor.id, hash]);
  ok(await call("/api/team/auth", "staff", { action: "activate", token, name: "Test Staff", password: "test-staff-password-123" }), "activation");
  await client.query(`INSERT INTO blog_posts (id,slug,title,"bodyHtml",published,"updatedAt") VALUES ('private-test','private-test','Private draft','<p>Private body</p>',false,now())`);
  const staffContent = ok(await call("/api/team/workspace", "staff"), "staff content");
  assert(!staffContent.content.blogs.some(p => p.id === "private-test"), "unpublished owner blogs must stay private");
  assert.equal((await call("/api/team/revisions", "staff", { action: "save", resource: "blogs", operation: "update", recordId: "private-test", proposed: {} })).status, 404);
  const initial = { title: "Review version A", description: "<p>Test</p>", category: "Design", tags: [], image: "", imageAlt: "" };
  const reviewDraft = ok(await call("/api/team/revisions", "staff", { action: "save", resource: "projects", operation: "create", proposed: initial }), "review draft").revision;
  ok(await call("/api/team/revisions", "staff", { action: "submit", id: reviewDraft.id }), "submit A");
  const oldReview = ok(await call("/api/team/workspace?view=reviews", "owner"), "old review").revisions.find(r => r.id === reviewDraft.id);
  ok(await call("/api/team/revisions", "owner", { action: "review", id: reviewDraft.id, version: oldReview.version, decision: "changes", note: "Revise" }), "request changes");
  ok(await call("/api/team/revisions", "staff", { action: "save", resource: "projects", operation: "create", revisionId: reviewDraft.id, proposed: { ...initial, title: "Review version B" } }), "save B");
  ok(await call("/api/team/revisions", "staff", { action: "submit", id: reviewDraft.id }), "submit B");
  assert.equal((await call("/api/team/revisions", "owner", { action: "review", id: reviewDraft.id, version: oldReview.version, decision: "approve" })).status, 409, "stale review must fail");
  const latestReview = ok(await call("/api/team/workspace?view=reviews", "owner"), "latest review").revisions.find(r => r.id === reviewDraft.id);
  ok(await call("/api/team/revisions", "owner", { action: "review", id: reviewDraft.id, version: latestReview.version, decision: "approve" }), "approve B");
  const collision = ok(await call("/api/team/revisions", "staff", { action: "save", resource: "projects", operation: "create", proposed: { ...initial, title: "Collision project", slug: reviewDraft.recordId } }), "collision draft").revision;
  ok(await call("/api/team/revisions", "staff", { action: "submit", id: collision.id }), "submit collision");
  assert.equal((await call("/api/team/revisions", "owner", { action: "review", id: collision.id, decision: "approve" })).status, 409, "project aliases must be unique");
  const publishedSite = (await client.query("SELECT content FROM website_content WHERE id='home'")).rows[0].content;
  const newProject = publishedSite.projectsPage.items.find(p => p.id === reviewDraft.recordId);
  assert.equal(newProject.overview.heroImage, "", "new projects must not inherit demo artwork");
  assert.equal(newProject.overview.sections.filter(s => s.enabled).length, 1);
  const savedEvents = await client.query("SELECT detail FROM team_audit_events WHERE subject=$1 AND action='revision.saved' ORDER BY \"createdAt\"", [reviewDraft.id]);
  assert.deepEqual(savedEvents.rows.map(e => e.detail.proposed.title), ["Review version A", "Review version B"], "save history must retain both proposals");
  const activity = ok(await call("/api/team/workspace?view=activity", "owner"), "activity");
  const event = activity.audit.find(e => e.subject === reviewDraft.id && e.action === "revision.saved");
  assert(event);
  assert.equal((await call("/api/team/activity/" + event.id, "staff")).status, 403);
  assert(ok(await call("/api/team/activity/" + event.id, "owner"), "audit detail").detail.proposed);
  assert.equal((await call("/api/team/manage", "staff")).status, 403);
  const form = new FormData();
  form.set("resource", "projects");
  form.set("image", new Blob([await sharp({ create: { width: 8, height: 8, channels: 3, background: "red" } }).png().toBuffer()], { type: "image/png" }), "test.png");
  const asset = ok(await call("/api/team/media", "staff", undefined, form), "upload").url;
  assert.equal((await fetch(base + asset)).status, 401);
  assert.equal((await fetch(base + asset, { headers: { Cookie: jars.owner } })).status, 200);
  const draft = ok(await call("/api/team/revisions", "staff", { action: "save", resource: "projects", operation: "create", proposed: { title: "Integration project", description: "<p>Test</p>", category: "Design", tags: [], image: asset, imageAlt: "Test" } }), "save").revision;
  ok(await call("/api/team/revisions", "staff", { action: "submit", id: draft.id }), "submit");
  assert.equal((await call("/api/team/revisions", "staff", { action: "review", id: draft.id, decision: "approve" })).status, 403);
  const queue = ok(await call("/api/team/workspace?view=reviews", "owner"), "queue");
  assert(queue.revisions.some(r => r.id === draft.id));
  ok(await call("/api/team/revisions", "owner", { action: "review", id: draft.id, decision: "approve" }), "approve");
  const published = await client.query("SELECT content FROM website_content WHERE id=$1", ["home"]);
  const item = published.rows[0].content.projectsPage.items.find(p => p.id === draft.recordId);
  assert(item.image.startsWith("/api/media/images/"));
  assert.equal((await fetch(base + item.image)).status, 200);
  const restore = ok(await call("/api/team/revisions", "owner", { action: "restore", id: draft.id }), "restore").revision;
  ok(await call("/api/team/revisions", "owner", { action: "review", id: restore.id, decision: "approve" }), "restore approval");
  const adminSnapshot = ok(await call("/api/admin/content", "owner"), "admin snapshot");
  const service = ok(await call("/api/team/revisions", "owner", { action: "save", resource: "services", operation: "create", proposed: { title: "Test Consulting", description: "Consulting", bullets: [], imageSrc: "", imageAlt: "" } }), "service draft").revision;
  ok(await call("/api/team/revisions", "owner", { action: "submit", id: service.id }), "service submit");
  ok(await call("/api/team/revisions", "owner", { action: "review", id: service.id, decision: "approve" }), "service publish");
  const stale = await fetch(base + "/api/admin/content", { method: "PUT", headers: { Origin: base, Cookie: jars.owner, "Content-Type": "application/json", "If-Match": adminSnapshot.updatedAt || "none" }, body: JSON.stringify(adminSnapshot.content) });
  assert.equal(stale.status, 409, "stale admin save must be rejected");
  const rename = ok(await call("/api/team/revisions", "owner", { action: "save", resource: "services", operation: "update", recordId: service.recordId, proposed: { title: "Test Advisory", description: "Advisory", bullets: [], imageSrc: "", imageAlt: "" } }), "service rename").revision;
  ok(await call("/api/team/revisions", "owner", { action: "submit", id: rename.id }), "rename submit");
  ok(await call("/api/team/revisions", "owner", { action: "review", id: rename.id, decision: "approve" }), "rename approval");
  const site = (await client.query("SELECT content FROM website_content WHERE id=$1", ["home"])).rows[0].content;
  assert(site.services.items.some(s => s.title === "Test Advisory"));
  assert.equal(site.serviceRedirects["test-consulting"], "test-advisory");
  assert.equal((await fetch(base + "/services/test-consulting", { redirect: "manual" })).status, 308);
  await client.query(`INSERT INTO team_revisions (id,resource,"recordId",operation,"baseHash","before",proposed,status,"authorId","updatedAt")
    SELECT 'page-test-' || n, 'projects', 'record-' || n, 'create', 'hash', '{}', jsonb_build_object('title','Pagination test ' || n), 'pending', 'test-staff', now()
    FROM generate_series(1, 55) n`);
  const first = ok(await call("/api/team/workspace?view=reviews&search=Pagination", "owner"), "review page one");
  assert.equal(first.revisions.length, 50);
  assert(first.nextCursor);
  const second = ok(await call("/api/team/workspace?view=reviews&search=Pagination&cursor=" + first.nextCursor, "owner"), "review page two");
  assert.equal(second.revisions.length, 5);
  await client.query('UPDATE team_members SET "roleId"=$1 WHERE id=$2', ["role-admin", "test-staff"]);
  const setup = ok(await call("/api/team/totp", "staff", { action: "setup", password: "test-staff-password-123" }), "totp setup");
  const { totpCode } = await import(pathToFileURL(path.join(root, "src/lib/totp.ts")));
  ok(await call("/api/team/totp", "staff", { action: "confirm", password: "test-staff-password-123", code: totpCode(setup.secret) }), "totp confirm");
  assert(ok(await call("/api/team/workspace", "staff"), "staff workspace").actor.permissions.includes("projects.approve"));
  ok(await call("/api/team/auth", "staff", { action: "logout" }), "logout");
  jars.staff = "";
  assert(ok(await call("/api/team/auth", "staff", { action: "login", email: "staff@example.test", password: "test-staff-password-123" }), "challenge").requiresTotp);
  ok(await call("/api/team/auth", "staff", { action: "login", email: "staff@example.test", password: "test-staff-password-123", code: totpCode(setup.secret) }), "totp login");
  console.log("Workspace integration passed.");
} finally {
  if (app) app.kill();
  await client.end();
}
