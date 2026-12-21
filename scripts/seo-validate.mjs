#!/usr/bin/env node
/**
 * SEO/GEO validator for the rendered site.
 *
 *   node scripts/seo-validate.mjs [baseUrl]
 *
 * Defaults to http://localhost:3000 (or SEO_BASE_URL). It validates every URL
 * in the sitemap plus robots.txt and the RSS feed, and checks internal links.
 * Exits with code 1 when a critical problem is found, so CI can gate deploys.
 */
import { load } from "cheerio";

const BASE = (process.argv[2] || process.env.SEO_BASE_URL || "http://localhost:3000").replace(/\/+$/, "");
const ORIGIN = new URL(BASE).origin;
const TIMEOUT_MS = 30_000;
const errors = [];
const warnings = [];
const internalLinks = new Set();
const linkCache = new Map();
const pageTitles = new Map();
const pageDescriptions = new Map();

const fail = (url, message) => errors.push(`${url} :: ${message}`);
const warn = (url, message) => warnings.push(`${url} :: ${message}`);
const normalizeUrl = (value) => value.replace(/\/+$/, "").split("#")[0];
const absolute = (value) => /^https?:\/\//i.test(value ?? "");

// The sitemap always lists the public (production) URLs, even when we test a
// local server. Rewrite those onto BASE for requests, keeping the real URL for
// canonical/og:url comparisons.
let SITE_ORIGIN = ORIGIN;
function toCheckable(value) {
  try {
    const target = new URL(value);
    if (target.origin !== ORIGIN && target.origin !== SITE_ORIGIN) return null;
    return `${BASE}${target.pathname}${target.search}`;
  } catch {
    return null;
  }
}

async function get(url, init = {}) {
  return fetch(url, { redirect: "follow", signal: AbortSignal.timeout(TIMEOUT_MS), ...init });
}

async function getText(url) {
  const res = await get(url);
  return { res, text: await res.text() };
}

function validateJsonLdNode(url, node) {
  if (!node || typeof node !== "object") return;
  const types = Array.isArray(node["@type"]) ? node["@type"] : [node["@type"]].filter(Boolean);
  const required = {
    BlogPosting: ["headline", "image", "datePublished", "dateModified", "author", "publisher", "mainEntityOfPage"],
    Article: ["headline", "image", "datePublished", "author"],
    BreadcrumbList: ["itemListElement"],
    Person: ["name"],
    Organization: ["name", "url"],
    WebSite: ["name", "url"],
    WebPage: ["url", "name"],
    ImageObject: ["url"],
  };
  for (const type of types) {
    for (const property of required[type] ?? []) {
      if (node[property] === undefined || node[property] === null || node[property] === "") {
        fail(url, `JSON-LD ${type} is missing "${property}"`);
      }
    }
  }
  const image = typeof node.image === "string" ? node.image : node.image?.url;
  if (image && !absolute(image)) fail(url, `JSON-LD ${types.join("/")} image is not an absolute URL: ${String(image).slice(0, 80)}`);
}

function checkPage(url, finalUrl, html, expectedUrl) {
  const $ = load(html);
  // When validating a local/staging server the sitemap still lists the
  // canonical production URLs, so compare those rather than the local origin.
  const expectedCanonical = normalizeUrl(expectedUrl ?? finalUrl);
  const robots = ($('meta[name="robots"]').attr("content") ?? "").toLowerCase();
  if (robots.includes("noindex")) return false;

  // Title and description, including cross-page uniqueness.
  const title = $("title").first().text().trim();
  if (!title) fail(url, "missing <title>");
  else if (pageTitles.has(title)) fail(url, `duplicate title (also used by ${pageTitles.get(title)})`);
  else pageTitles.set(title, url);

  const description = $('meta[name="description"]').attr("content")?.trim() ?? "";
  if (!description) fail(url, "missing meta description");
  else if (description.length > 320) warn(url, `meta description is ${description.length} chars`);
  else if (pageDescriptions.has(description)) fail(url, `duplicate meta description (also used by ${pageDescriptions.get(description)})`);
  else pageDescriptions.set(description, url);

  // Canonical.
  const canonicals = $('link[rel="canonical"]').map((_, el) => $(el).attr("href")).get().filter(Boolean);
  if (canonicals.length !== 1) fail(url, `expected exactly one canonical link, found ${canonicals.length}`);
  else {
    const canonical = new URL(canonicals[0], finalUrl).href;
    if (!absolute(canonicals[0])) fail(url, `canonical is not absolute: ${canonicals[0]}`);
    if (normalizeUrl(canonical) !== expectedCanonical) fail(url, `canonical points elsewhere: ${canonical}`);
  }

  // Social metadata.
  const og = (name) => $(`meta[property="og:${name}"]`).attr("content")?.trim() ?? "";
  const twitter = (name) => $(`meta[name="twitter:${name}"]`).attr("content")?.trim() ?? "";
  for (const name of ["title", "description", "image", "url"]) if (!og(name)) fail(url, `missing og:${name}`);
  for (const name of ["card", "title", "description", "image"]) if (!twitter(name)) fail(url, `missing twitter:${name}`);
  if (og("image") && !absolute(og("image"))) fail(url, `og:image is not absolute: ${og("image")}`);
  if (twitter("image") && !absolute(twitter("image"))) fail(url, `twitter:image is not absolute: ${twitter("image")}`);
  if (og("url") && normalizeUrl(og("url")) !== expectedCanonical) fail(url, `og:url does not match the page: ${og("url")}`);

  // One meaningful H1.
  const headings = $("h1");
  if (headings.length !== 1) fail(url, `expected exactly one <h1>, found ${headings.length}`);
  else if (!headings.first().text().trim()) fail(url, "the <h1> is empty");

  // Images: alt="" is a valid decorative image; a missing alt attribute is not.
  $("img").each((_, el) => {
    if (!("alt" in (el.attribs ?? {}))) fail(url, `<img> without alt: ${String($(el).attr("src") ?? "").slice(0, 90)}`);
  });

  // JSON-LD syntax and required properties.
  $('script[type="application/ld+json"]').each((_, el) => {
    const raw = $(el).contents().text();
    let data;
    try { data = JSON.parse(raw); } catch { fail(url, "invalid JSON-LD (does not parse)"); return; }
    const nodes = Array.isArray(data) ? data : Array.isArray(data?.["@graph"]) ? data["@graph"] : [data];
    for (const node of nodes) validateJsonLdNode(url, node);
  });

  // Internal links for the broken-link pass.
  $("a[href]").each((_, el) => {
    const href = $(el).attr("href");
    if (!href || href.startsWith("#") || /^(mailto:|tel:|javascript:)/i.test(href)) return;
    try {
      const target = new URL(href, finalUrl);
      const local = toCheckable(target.href);
      if (!local) return;
      internalLinks.add(local);
    } catch {
      fail(url, `invalid link href: ${href}`);
    }
  });

  return { $, isBlogPost: /\/blog\/[^/]+\/?$/.test(new URL(finalUrl).pathname) };
}

async function checkLink(url) {
  if (linkCache.has(url)) return linkCache.get(url);
  let result;
  try {
    const res = await get(url);
    result = res.status < 400 ? { ok: true } : { ok: false, detail: `HTTP ${res.status}` };
  } catch (error) {
    result = { ok: false, detail: error?.message ?? "request failed" };
  }
  linkCache.set(url, result);
  return result;
}

async function pool(items, limit, worker) {
  const queue = [...items];
  await Promise.all(Array.from({ length: Math.min(limit, queue.length) }, async () => {
    while (queue.length) await worker(queue.shift());
  }));
}

async function main() {
  console.log(`SEO validation for ${BASE}\n`);

  // robots.txt
  const robotsUrl = `${BASE}/robots.txt`;
  try {
    const { res, text } = await getText(robotsUrl);
    if (res.status !== 200) fail(robotsUrl, `HTTP ${res.status}`);
    else if (!/^\s*sitemap:/im.test(text)) fail(robotsUrl, "does not reference a sitemap");
  } catch (error) {
    fail(robotsUrl, error?.message ?? "request failed");
  }

  // sitemap.xml
  let urls = [];
  const sitemapUrl = `${BASE}/sitemap.xml`;
  try {
    const { res, text } = await getText(sitemapUrl);
    if (res.status !== 200) fail(sitemapUrl, `HTTP ${res.status}`);
    else {
      const $ = load(text, { xmlMode: true });
      urls = [...new Set($("loc").map((_, el) => $(el).text().trim()).get())].filter(Boolean);
      if (urls.length === 0) fail(sitemapUrl, "sitemap contains no URLs");
      if (urls.length) SITE_ORIGIN = new URL(urls[0]).origin;
      for (const url of urls) {
        if (!absolute(url)) fail(sitemapUrl, `non-absolute URL in sitemap: ${url}`);
        else if (!toCheckable(url)) warn(sitemapUrl, `cross-origin URL in sitemap: ${url}`);
      }
    }
  } catch (error) {
    fail(sitemapUrl, error?.message ?? "request failed");
  }

  // RSS feed
  const feedUrl = `${BASE}/blog/feed.xml`;
  try {
    const { res, text } = await getText(feedUrl);
    if (res.status !== 200) fail(feedUrl, `HTTP ${res.status}`);
    else {
      const type = res.headers.get("content-type") ?? "";
      if (!/rss\+xml|application\/xml/i.test(type)) fail(feedUrl, `unexpected content-type: ${type}`);
      const $ = load(text, { xmlMode: true });
      if ($("rss").length !== 1) fail(feedUrl, "not a valid RSS document");
      for (const property of ["title", "link", "description"]) if (!$(`channel > ${property}`).length) fail(feedUrl, `channel is missing <${property}>`);
      $("item").each((index, el) => {
        for (const property of ["title", "link", "guid"]) if (!$(el).find(property).length) fail(feedUrl, `item ${index + 1} is missing <${property}>`);
        if (!$(el).find("pubDate").length) warn(feedUrl, `item ${index + 1} has no <pubDate>`);
      });
    }
  } catch (error) {
    fail(feedUrl, error?.message ?? "request failed");
  }

  // Every sitemap page.
  const pages = urls.map((expected) => ({ expected, local: toCheckable(expected) })).filter((page) => page.local);
  let checkedPages = 0;
  for (const { expected, local } of pages) {
    let res;
    try { res = await get(local); } catch (error) { fail(expected, error?.message ?? "request failed"); continue; }
    if (res.status !== 200) { fail(expected, `HTTP ${res.status}`); continue; }
    const type = res.headers.get("content-type") ?? "";
    if (!type.includes("text/html")) { warn(expected, `skipped non-HTML content (${type})`); continue; }
    checkedPages += 1;
    const result = checkPage(local, res.url, await res.text(), expected);
    if (result && /\/blog\/[^/]+\/?$/.test(new URL(expected).pathname)) {
      const hasBlogPosting = result.$('script[type="application/ld+json"]').map((_, el) => result.$(el).contents().text()).get().some((raw) => {
        try { const data = JSON.parse(raw); const nodes = Array.isArray(data) ? data : data?.["@graph"] ?? [data]; return nodes.some((node) => node?.["@type"] === "BlogPosting"); } catch { return false; }
      });
      if (!hasBlogPosting) fail(expected, "blog post is missing BlogPosting JSON-LD");
    }
  }

  // Broken internal links (cached, so each URL is requested once).
  let checkedLinks = 0;
  await pool([...internalLinks], 6, async (url) => {
    checkedLinks += 1;
    const result = await checkLink(url);
    if (!result.ok) fail(url, `broken internal link (${result.detail})`);
  });

  console.log(`Pages checked: ${checkedPages} of ${pages.length} sitemap URLs`);
  console.log(`Internal links checked: ${checkedLinks}\n`);

  if (warnings.length) {
    console.log(`WARNINGS (${warnings.length}):`);
    for (const warning of warnings) console.log(`  - ${warning}`);
    console.log("");
  }
  if (errors.length) {
    console.log(`ERRORS (${errors.length}):`);
    for (const error of errors) console.log(`  - ${error}`);
    console.log("\nSEO validation failed.");
    process.exitCode = 1;
  } else {
    console.log("SEO validation passed.");
  }
}

main().catch((error) => {
  console.error("SEO validation crashed:", error);
  process.exit(1);
});
