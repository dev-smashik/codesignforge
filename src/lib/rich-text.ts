const allowedTags = new Set(["p", "br", "hr", "strong", "b", "em", "i", "u", "s", "ul", "ol", "li", "h2", "h3", "blockquote", "a", "span", "font", "img"]);

function escapeAttribute(value: string) {
  return value.replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}

function safeInlineStyle(value: string, image = false) {
  const color = /^(#[\da-f]{3,8}|(?:rgb|rgba|hsl|hsla)\([\d.% ,+-]+\)|[a-z]{1,24})$/i;
  const safe: string[] = [];
  for (const declaration of value.split(";")) {
    const split = declaration.indexOf(":");
    if (split < 0) continue;
    const property = declaration.slice(0, split).trim().toLowerCase();
    const entry = declaration.slice(split + 1).trim();
    if ((property === "color" || property === "background-color") && color.test(entry)) safe.push(`${property}:${entry}`);
    else if (property === "font-family" && /^[\p{L}\p{N} _,'"-]{1,100}$/u.test(entry)) safe.push(`${property}:${entry}`);
    else if (property === "font-size" && /^\d{1,3}(?:\.\d+)?(?:px|pt|em|rem|%)$/i.test(entry)) safe.push(`${property}:${entry}`);
    else if (property === "text-align" && /^(left|right|center|justify)$/i.test(entry)) safe.push(`${property}:${entry}`);
    else if (property === "line-height" && /^(?:\d+(?:\.\d+)?|\d+(?:\.\d+)?(?:px|em|rem|%))$/i.test(entry)) safe.push(`${property}:${entry}`);
    else if (image && ["width", "max-width", "height"].includes(property) && /^(?:\d{1,4}(?:\.\d+)?(?:px|%|vw|vh)|auto)$/i.test(entry)) safe.push(`${property}:${entry}`);
  }
  return safe.join(";");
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
    if (tag === "br" || tag === "hr" || tag === "img") {
      if (!closing && (tag === "br" || tag === "hr")) safe += `<${tag}>`;
      continue;
    }

    if (closing) {
      safe += `</${tag === "font" ? "span" : tag}>`;
      continue;
    }

    if (tag === "a") {
      const href = /\bhref\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i.exec(match[2]);
      const url = href?.[1] ?? href?.[2] ?? href?.[3] ?? "";
      const isSafeUrl = /^(https?:\/\/|mailto:|tel:|#|\/(?!\/))/i.test(url);
      safe += isSafeUrl ? `<a href="${escapeAttribute(url)}">` : "<a>";
      continue;
    }

    if (tag === "img") {
      const source = /\bsrc\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i.exec(match[2]);
      const src = source?.[1] ?? source?.[2] ?? source?.[3] ?? "";
      if (!/^(https?:\/\/|\/(?!\/))/i.test(src)) continue;
      const altMatch = /\balt\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i.exec(match[2]);
      const alt = altMatch?.[1] ?? altMatch?.[2] ?? altMatch?.[3] ?? "";
      const styleMatch = /\bstyle\s*=\s*(?:"([^"]*)"|'([^']*)')/i.exec(match[2]);
      const style = safeInlineStyle(styleMatch?.[1] ?? styleMatch?.[2] ?? "", true);
      safe += `<img src="${escapeAttribute(src)}" alt="${escapeAttribute(alt)}"${style ? ` style="${escapeAttribute(style)}"` : ""} loading="lazy">`;
      continue;
    }

    if (tag === "span" || tag === "font") {
      const styleMatch = /\bstyle\s*=\s*(?:"([^"]*)"|'([^']*)')/i.exec(match[2]);
      const style = safeInlineStyle(styleMatch?.[1] ?? styleMatch?.[2] ?? "");
      const colorMatch = /\bcolor\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i.exec(match[2]);
      const fontSizeMatch = /\bsize\s*=\s*["']?([1-7])["']?/i.exec(match[2]);
      const color = colorMatch?.[1] ?? colorMatch?.[2] ?? colorMatch?.[3] ?? "";
      const colorStyle = color && /^(#[\da-f]{3,8}|[a-z]{1,24})$/i.test(color) ? `color:${color}` : "";
      const sizeStyle = fontSizeMatch ? `font-size:${["", "10px", "13px", "16px", "18px", "24px", "32px", "48px"][Number(fontSizeMatch[1])]}` : "";
      const mergedStyle = [style, colorStyle, sizeStyle].filter(Boolean).join(";");
      safe += mergedStyle ? `<span style="${escapeAttribute(mergedStyle)}">` : "<span>";
      continue;
    }

    safe += `<${tag}>`;
  }

  safe += html.slice(cursor);
  return safe;
}

