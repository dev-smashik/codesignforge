# Performance and Core Web Vitals

## How to measure

### Lighthouse (lab)

```bash
npx lighthouse https://codesignforge.com/blog/ux-research-methods \
  --only-categories=performance,accessibility,best-practices,seo \
  --chrome-flags="--headless=new" --view
```

Use `--preset=desktop` for desktop. Always compare runs on the same URL, form factor
and network settings; Lighthouse scores vary with hosting and network conditions, so
track the metric values (LCP, TBT, CLS, TTFB) rather than chasing a score.

### Real browser metrics

Open a page in Chrome and read the Performance panel, or collect the values directly:

```js
// LCP via PerformanceObserver (buffered), CLS from layout-shift entries, TTFB from navigation timing
```

### TTFB

```bash
curl -s -o /dev/null -w "ttfb=%{time_starttransfer}s total=%{time_total}s\n" https://codesignforge.com/
```

## Baseline measurements (December 2026, production)

| Route | TTFB (curl) | LCP (browser) | CLS | Transfer |
| --- | --- | --- | --- | --- |
| `/` | 0.56 - 1.12 s | 1.18 s (H1) | 0 | 845 KB |
| `/blog` | 0.59 - 0.68 s | 0.93 s (cover IMG) | 0 | 120 KB |
| `/blog/ux-research-methods` | 0.59 - 0.68 s | 1.48 s (H1) | 0 | 595 KB |

Lighthouse mobile, `/blog/ux-research-methods`:

| Category | Score |
| --- | --- |
| Performance | 89 |
| Accessibility | 98 |
| Best Practices | 100 |
| SEO | 100 |

Metrics: FCP 1.4 s, LCP 3.7 s, TBT 20 ms, CLS 0, Speed Index 3.0 s, server response 940 ms.
The only accessibility failure was heading order (an article body starting with H3
before any H2 - a content issue, not markup).

## Findings

- **Server response time is the largest LCP contributor** on mobile (about 840 ms
  estimated savings). This is caused by fully dynamic rendering (see below).
- **Image delivery**: covers were served at full size with no responsive variants.
  The media endpoint now supports fixed widths (480/960/1440) and blog covers use
  `srcset`, which removes most of that waste on mobile.
- CLS is 0 on the measured routes: the article cover reserves a 16:9 box and inline
  editor images carry width/height.
- JS/CSS is already small (33-44 requests, ~120-595 KB total including images);
  no third-party scripts run on public pages.
- Fonts are self-hosted with `display: swap` and Latin subsets only.

## CSP, nonce and rendering architecture (analysis only)

`src/middleware.ts` creates a per-request nonce and sets the CSP header. The root
layout reads `headers()` for that nonce so Next can stamp its inline scripts, which
forces **every** route to render dynamically (the build output shows all pages as
dynamic). This costs TTFB and LCP but keeps a strict CSP without `unsafe-inline`.

Options and trade-offs:

| Option | Security | Performance | Effort |
| --- | --- | --- | --- |
| Keep current nonce CSP | Strong | Dynamic rendering (~600-900 ms TTFB) | None |
| Hash-based CSP for inline scripts | Strong | Enables static/ISR | High: Next does not provide per-page script hashes; needs custom post-processing |
| `unsafe-inline` for public pages | Weak (not acceptable) | Static | Low but rejected |
| CDN caching of dynamic HTML | Same | Better TTFB at edge | Hosting-dependent; caches the nonce too (replay risk) |

Recommendation: keep the nonce-based CSP unchanged. The security benefit outweighs the
TTFB cost unless performance becomes a business priority, in which case the only safe
path is a hash-based CSP project with its own design review. No CSP change was made.
