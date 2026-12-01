const allowedTags = new Set(["p", "br", "strong", "b", "em", "i", "u", "s", "ul", "ol", "li", "h2", "h3", "blockquote", "a"]);

function escapeAttribute(value: string) {
  return value.replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}

/** Keep editor formatting while removing scripts, unsafe tags, and all attributes except safe link URLs. */
export function sanitizeRichTextHtml(value: string) {
  const html = String(value ?? "")
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<(script|style|iframe|object|embed|svg|math)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, "")
    .replace(/<(script|style|iframe|object|embed|svg|math)\b[^>]*\/?\s*>/gi, "");
  const token = /<\/?([a-z][\w-]*)\b([^>]*)>/gi;
  let safe = "";
  let cursor = 0;

  for (const match of html.matchAll(token)) {
    const index = match.index ?? 0;
    safe += html.slice(cursor, index);
    cursor = index + match[0].length;
    const tag = match[1].toLowerCase();
    if (!allowedTags.has(tag)) continue;

    const closing = match[0].startsWith("</");
    if (tag === "br") {
      if (!closing) safe += "<br>";
      continue;
    }

    if (closing) {
      safe += `</${tag}>`;
      continue;
    }

    if (tag === "a") {
      const href = /\bhref\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i.exec(match[2]);
      const url = href?.[1] ?? href?.[2] ?? href?.[3] ?? "";
      const isSafeUrl = /^(https?:\/\/|mailto:|tel:|#|\/(?!\/))/i.test(url);
      safe += isSafeUrl ? `<a href="${escapeAttribute(url)}">` : "<a>";
      continue;
    }

    safe += `<${tag}>`;
  }

  safe += html.slice(cursor);
  return safe;
}

