import test from "node:test";
import assert from "node:assert/strict";
import { summarizePresence } from "../src/lib/workspace-presence.ts";

const now = 1_800_000_000_000;
const tab = (seenAgo, activeAgo, visible = true) => ({
  lastSeenAt: new Date(now - seenAgo), lastActiveAt: new Date(now - activeAgo), visible,
});
test("a visible active tab keeps the member online across multiple tabs", () => {
  assert.equal(summarizePresence([tab(1000, 1000, false), tab(2000, 2000)], now).status, "online");
});
test("inactive tabs become idle and stale tabs become offline", () => {
  assert.equal(summarizePresence([tab(1000, 300_000)], now).status, "idle");
  assert.equal(summarizePresence([tab(76_000, 80_000)], now).status, "offline");
  assert.equal(summarizePresence([], now).lastActiveAt, null);
});
