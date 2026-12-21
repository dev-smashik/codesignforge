# SEO validation and monitoring

## Automated validator

`scripts/seo-validate.mjs` crawls the rendered site and checks real HTML (not source code).
It reads every URL from `sitemap.xml`, plus `robots.txt` and the RSS feed, and follows
internal links.

### Run locally

Start the dev server (or a production server), then:

```bash
npm run dev
# in another terminal
npm run seo:validate                       # defaults to http://localhost:3000
npm run seo:validate -- https://codesignforge.com
```

When run against a local/staging server, sitemap URLs still point at the production
origin. The validator rewrites them onto the local origin for requests while comparing
canonical and `og:url` against the real production URL.

### What it checks

- `robots.txt` reachable and references a sitemap
- `sitemap.xml` reachable, absolute URLs, every URL returns 200
- `/blog/feed.xml` reachable, `rss+xml` content type, valid XML, channel and item fields
- Unique `<title>` and meta description, no missing/empty values
- Exactly one canonical link, absolute, matching the page URL
- Exactly one non-empty `<h1>`
- `og:title/description/image/url` and `twitter:card/title/description/image`
- Every `<img>` has an `alt` attribute (`alt=""` is allowed for decorative images)
- Every JSON-LD block parses, and required properties exist per `@type`
  (`BlogPosting`, `WebPage`, `BreadcrumbList`, `Person`, `Organization`, `WebSite`, `ImageObject`)
- Blog posts include `BlogPosting` structured data
- No broken internal links (each unique URL checked once)
- Pages with `noindex` are skipped

Exits with code 1 on errors, so it can gate CI. Warnings (long descriptions, missing
`pubDate`, cross-origin sitemap entries) do not fail the run.

### CI

`deploy-cpanel.yml` starts the built standalone server and runs the validator before
deploying, so critical regressions stop the deploy. The CI build has no database, so
blog-post-specific checks only see the pages the build can statically produce; run the
validator against production for full coverage.

### Current limitations

- INP cannot be measured without real user interaction/field data.
- The validator checks metadata and structure, not content quality or keyword targeting.
- External links and third-party embeds are not validated.

## Search engine monitoring

### Google Search Console

1. Add the property `https://codesignforge.com/` (domain or URL-prefix).
2. Verify ownership with the HTML tag: put the token in `GOOGLE_SITE_VERIFICATION`.
   The layout renders `<meta name="google-site-verification">` only when it is set.
3. Submit `https://codesignforge.com/sitemap.xml` under **Indexing → Sitemaps**.
4. Use **URL Inspection** for new or updated articles; request indexing only for
   genuinely new content.
5. Watch **Indexing → Pages** for coverage errors and **Experience → Core Web Vitals**
   for field data (needs traffic before it reports).
6. Check **Enhancements** for breadcrumb/article structured-data errors.

### Bing Webmaster Tools

1. Add `https://codesignforge.com/`.
2. Verify with the meta tag token in `BING_SITE_VERIFICATION` (`msvalidate.01`).
3. Submit the same sitemap.
4. Review **Site Explorer**, **URL Inspection** and **Site Scan** reports.

### What to review

- Index coverage (excluded/error pages)
- Structured data (BlogPosting, BreadcrumbList, Person)
- Core Web Vitals (field data; lab data comes from Lighthouse)
- Queries and pages (which articles get impressions)
- Crawl stats and 404s

No paid monitoring service or external API is required.
