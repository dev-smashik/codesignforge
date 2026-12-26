import test from "node:test";
import assert from "node:assert/strict";
import { validPermissions, effectiveTeamPermissions, mayReviewRevision, DEFAULT_TEAM_ROLES } from "../src/lib/team-permissions.ts";
import { generateTotpSecret, totpCode, verifyTotpCode } from "../src/lib/totp.ts";
import { serviceSlug } from "../src/lib/service-detail-content.ts";
import { hasProjectUrlCollision } from "../src/lib/project-urls.ts";
import { readLimitedText } from "../src/lib/request-limits.ts";

test("permissions are restricted and include read access for selected actions", () => {
  assert.deepEqual(new Set(validPermissions(["projects.update", "unknown", "projects.update"])), new Set(["projects.update", "projects.read"]));
  assert.deepEqual(validPermissions(null), []);
});
test("approval requires an enrolled authenticator", () => {
  const admin = DEFAULT_TEAM_ROLES.find(r => r.id === "role-admin");
  assert(!effectiveTeamPermissions(admin.permissions, false).some(p => p.endsWith(".approve")));
  assert(effectiveTeamPermissions(admin.permissions, true).includes("blogs.approve"));
});
test("staff cannot approve their own revision", () => {
  assert.equal(mayReviewRevision("staff", false, "staff"), false);
  assert.equal(mayReviewRevision("reviewer", false, "staff"), true);
  assert.equal(mayReviewRevision("owner", true, "owner"), true);
});
test("TOTP matches the RFC SHA-1 example and rejects invalid codes", () => {
  const secret = "GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ";
  assert.equal(totpCode(secret, 59000), "287082");
  assert.equal(verifyTotpCode(secret, "287082", 59000), true);
  assert.equal(verifyTotpCode(secret, "invalid", 59000), false);
  assert.equal(verifyTotpCode(generateTotpSecret(), "1234567", 59000), false);
});
test("service titles produce stable URL slugs", () => {
  assert.equal(serviceSlug("UI/UX & Product Design"), "ui-ux-product-design");
  assert.equal(serviceSlug("  Web & App Development  "), "web-app-development");
});

test("project IDs and slugs share a unique URL namespace", () => {
  assert.equal(hasProjectUrlCollision([{ id: "one", slug: "first" }, { id: "two", slug: "one" }]), true);
  assert.equal(hasProjectUrlCollision([{ id: "one", slug: "one" }, { id: "two", slug: "second" }]), false);
});

test("request limits apply to streaming bodies without a length header", async () => {
  const stream = new ReadableStream({ start(controller) {
    controller.enqueue(new TextEncoder().encode("abc"));
    controller.enqueue(new TextEncoder().encode("def"));
    controller.close();
  } });
  const request = new Request("http://localhost", { method: "POST", body: stream, duplex: "half" });
  await assert.rejects(readLimitedText(request, 5), /too large/);
  assert.equal(await readLimitedText(new Request("http://localhost", { method: "POST", body: "hello" }), 5), "hello");
});
