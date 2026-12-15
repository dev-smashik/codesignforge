#!/usr/bin/env node
// Safety gate for auto-merging Dependabot *production* patch PRs.
//
// A production patch may auto-merge only when ALL of these hold:
//   1. No packages were added to package-lock.json (version bumps only).
//   2. Every changed package version was published at least MIN_AGE_DAYS ago,
//      giving the community time to surface malicious/compromised releases.
//   3. No changed package version ships install lifecycle scripts
//      (preinstall/install/postinstall/prepare/prepublish*).
//
// Development-dependency and GitHub Actions groups are unaffected (they do
// not run in production). Exits non-zero with reasons printed when blocked;
// the PR then simply stays open for manual review.
import { execFileSync } from "node:child_process";

const MIN_AGE_DAYS = 7;
const MIN_AGE_MS = MIN_AGE_DAYS * 24 * 60 * 60 * 1000;
const LIFECYCLE = /^(pre|post)?install$|^prepare$|^prepublish/;
const prUrl = process.env.PR_URL;
if (!prUrl) throw new Error("PR_URL is required.");

function gh(args) {
  return execFileSync("gh", args, { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
}

function npmView(spec, field) {
  const out = execFileSync("npm", ["view", spec, field, "--json"], { encoding: "utf8", maxBuffer: 16 * 1024 * 1024 });
  return JSON.parse(out);
}

function fetchLockfile(ref) {
  const repo = new URL(prUrl).pathname.split("/").slice(1, 3).join("/");
  const raw = gh(["api", "-H", "Accept: application/vnd.github.raw", `repos/${repo}/contents/package-lock.json?ref=${ref}`]);
  return JSON.parse(raw);
}

// Resolve base/head refs through the GitHub API (works for any PR).
const prPath = new URL(prUrl).pathname.split("/").filter(Boolean);
const pr = JSON.parse(gh(["api", `repos/${prPath[0]}/${prPath[1]}/pulls/${prPath[3]}`]));
const baseRef = pr.base.sha;
const headRef = pr.head.sha;

const baseLock = fetchLockfile(baseRef);
const headLock = fetchLockfile(headRef);
const basePkgs = baseLock.packages ?? {};
const headPkgs = headLock.packages ?? {};

const problems = [];
const added = Object.keys(headPkgs).filter((k) => k && !(k in basePkgs));
if (added.length) problems.push(`new packages added: ${added.join(", ")}`);

const changed = [];
for (const [key, value] of Object.entries(headPkgs)) {
  if (!key) continue; // root entry
  if (basePkgs[key]?.version !== value.version) changed.push({ key, version: value.version });
}
if (!changed.length) problems.push("no package versions changed (nothing to auto-merge)");

const now = Date.now();
for (const { key, version } of changed) {
  const name = key.replace(/^node_modules\//, "").split("/node_modules/")[0];
  const spec = `${name}@${version}`;
  try {
    const times = npmView(spec, "time");
    const published = times?.[version] ? Date.parse(times[version]) : NaN;
    if (!Number.isFinite(published)) {
      problems.push(`${spec}: no publish time found on the registry`);
    } else if (now - published < MIN_AGE_MS) {
      const days = ((now - published) / 86400000).toFixed(1);
      problems.push(`${spec}: published ${days}d ago (< ${MIN_AGE_DAYS}d minimum age)`);
    }
  } catch (error) {
    problems.push(`${spec}: registry lookup failed (${String(error).slice(0, 120)})`);
  }
  try {
    const scripts = npmView(spec, "scripts");
    const risky = Object.keys(scripts ?? {}).filter((s) => LIFECYCLE.test(s));
    if (risky.length) problems.push(`${spec}: lifecycle scripts present (${risky.join(", ")})`);
  } catch {
    // No scripts field is fine (most packages have none); registry errors are
    // already surfaced by the publish-time lookup above.
  }
}

if (problems.length) {
  console.error(`Production patch blocked from auto-merge:\n${problems.map((p) => ` - ${p}`).join("\n")}`);
  process.exit(1);
}
console.log(`Production patch OK: ${changed.length} package(s) bumped, all published >= ${MIN_AGE_DAYS}d ago, no new packages, no lifecycle scripts.`);
