# Maintenance backlog

Prioritized follow-ups that are not part of the current SEO/GEO phases.
Nothing here is implemented automatically.

| # | Item | Priority | Status |
| --- | --- | --- | --- |
| 1 | Fix blog heading hierarchy | P1 | Open |
| 2 | Browser-test author management and inline image alt editor | P1 | Open |
| 3 | TypeScript 7 / typescript-eslint compatibility | P2 | Open - blocked upstream |
| 4 | Field Core Web Vitals monitoring process | P2 | Open |
| 5 | Cheerio security advisories | P3 | Open - monitor |
| 6 | Search Console / Bing monitoring workflow | P3 | Mostly documented |
| 7 | CSP / rendering alternatives review | P3 | Research only |
| 8 | Animated GIF verification | - | Verified (see below) |
| 9 | Next.js proxy body limit (400 vs 413) | P3 | Known behavior, unchanged |

## 1. Blog heading hierarchy (P1)

`ux-research-methods` starts with an H3 ("Introduction") before any H2, which
fails Lighthouse's heading-order audit. All other posts are correctly ordered and
no post body contains an H1.

Fix: change the Introduction heading to H2 in the admin editor. Optional: add a
heading-order rule to `scripts/seo-validate.mjs`.

## 2. Browser-test author management and inline image alt editor (P1)

The author CRUD UI and the "Image alt" tool were validated by type checks and
API/database tests but not clicked through in a browser (admin login required).
No test framework exists in the repo.

Recommended: a manual QA checklist run after admin changes; consider Playwright
only if this becomes recurring.

## 3. TypeScript 7 / typescript-eslint compatibility (P2)

The project uses TypeScript 7.0.2; typescript-eslint aborts with "does not support
TS 7.0". `tsc --noEmit` and the production build still gate types, so this is a
lint-coverage gap, not a correctness gap.

Do not downgrade TypeScript. Track upstream support (typescript-eslint issue
#10940); optionally trial a lint-only TS 6 alias in an isolated branch.

## 4. Field Core Web Vitals monitoring (P2)

Only lab data exists (Lighthouse, browser PerformanceObserver). No RUM dependency.

Process: review Search Console's Core Web Vitals report (CrUX field data) plus
PageSpeed Insights monthly and correlate regressions with deploys. Adding a
`web-vitals` beacon would need approval as a new dependency.

## 5. Cheerio security advisories (P3)

cheerio 1.2.0 pulls css-what 6.2.2, css-select 5.2.2 and cheerio-select 2.1.0 -
4 moderate advisories (parser DoS / selector re-emission). No fixed release exists
yet, and it is a dev-only validator dependency parsing our own trusted HTML with
fixed selectors. Recheck when css-what publishes a fix; alternatives are
node-html-parser or parse5 (requires rewriting validator selectors).

## 6. Search Console / Bing monitoring workflow (P3)

`docs/seo.md` documents verification, sitemap submission, URL inspection,
coverage and structured-data checks. Still needed: set `GOOGLE_SITE_VERIFICATION`
and `BING_SITE_VERIFICATION` in the cPanel environment, and adopt a cadence
(weekly coverage/errors, monthly CWV/queries/404s).

## 7. CSP / rendering alternatives review (P3)

The per-request nonce forces fully dynamic rendering (TTFB ~0.6-0.9 s).
Alternatives in `docs/performance.md`: hash-based CSP (strong, high effort),
`unsafe-inline` (rejected) or CDN HTML caching (nonce replay risk). Keep the
current CSP; research hash-based CSP only if performance becomes a priority.

## 8. Animated GIF verification - Verified

Tested on 2026-12-22 through the real upload endpoint with a 12-frame animated GIF:

- Stored bytes are SHA-256 identical to the original (3,208 bytes, unchanged).
- Frame count 12, 100 ms per frame, 1,200 ms total duration, infinite loop
  (`loop: 0`) - all preserved.
- Served publicly as `image/gif`, filename `animated-test.gif`. Test asset deleted.

No implementation change was required.

## 9. Next.js proxy body limit (400 vs 413) (P3)

Multipart bodies over 10 MB are cut by Next's proxy body buffer
(`middlewareClientMaxBodySize`, default 10 MB) before the upload handler, so the
response is 400 instead of our intended 413. The upload is still rejected and
nothing is stored. The configuration is intentionally left unchanged; raising it
slightly would restore the 413 response but affects all proxied routes.
