import sanitizeHtml from "sanitize-html";

// Parser-based sanitizer (sanitize-html / htmlparser2): parses the markup the
// way a browser does before applying the allowlist, instead of regex-matching
// raw text. This closes the parser-differential (mXSS) class of bypasses a
// regex sanitizer cannot reliably prevent. The allowlist intentionally
// matches what the admin rich-text editor can produce.
const SAFE_COLOR = /^(#[\da-f]{3,8}|(?:rgb|rgba|hsl|hsla)\([\d.% ,+-]+\)|[a-z]{1,24})$/i;
const FONT_FAMILY = /^[\p{L}\p{N} _,'"-]{1,100}$/u;
const FONT_SIZE = /^\d{1,3}(?:\.\d+)?(?:px|pt|em|rem|%)$/i;
const LINE_HEIGHT = /^(?:\d+(?:\.\d+)?|\d+(?:\.\d+)?(?:px|pt|em|rem|%)|normal)$/i;
const TEXT_ALIGN = /^(?:left|right|center|justify)$/i;
const DIMENSION = /^(?:\d{1,4}(?:\.\d+)?(?:px|%|vw|vh)|auto)$/i;
const FONT_SIZE_BY_INDEX = ["", "10px", "13px", "16px", "18px", "24px", "32px", "48px"];

function fontToSpan(attribs: Record<string, string>): { tagName: string; attribs: Record<string, string> } {
  const parts: string[] = [];
  if (attribs.color && SAFE_COLOR.test(attribs.color)) parts.push(`color:${attribs.color}`);
  const sizeIndex = Number(attribs.size);
  if (Number.isInteger(sizeIndex) && FONT_SIZE_BY_INDEX[sizeIndex]) parts.push(`font-size:${FONT_SIZE_BY_INDEX[sizeIndex]}`);
  return { tagName: "span", attribs: parts.length ? { style: parts.join(";") } : {} };
}

export function sanitizeRichTextHtml(value: string): string {
  return sanitizeHtml(String(value ?? ""), {
    allowedTags: [
      "p", "br", "hr", "strong", "b", "em", "i", "u", "s",
      "ul", "ol", "li", "h2", "h3", "blockquote", "a", "span", "font", "img", "pre", "code",
      "table", "thead", "tbody", "tfoot", "tr", "th", "td", "caption",
    ],
    allowedAttributes: {
      a: ["href"],
      img: ["src", "alt", "style", "width", "height", "loading", "decoding"],
      span: ["style"],
      // Block styles let the editor's line-height and alignment controls survive saving.
      p: ["style"],
      h2: ["style"],
      h3: ["style"],
      li: ["style"],
      blockquote: ["style"],
      th: ["colspan", "rowspan", "style"],
      td: ["colspan", "rowspan", "style"],
    },
    allowedStyles: {
      "*": {
        color: [SAFE_COLOR],
        "background-color": [SAFE_COLOR],
        "font-family": [FONT_FAMILY],
        "text-align": [TEXT_ALIGN],
        "line-height": [LINE_HEIGHT],
      },
      span: { "font-size": [FONT_SIZE] },
      img: {
        width: [DIMENSION],
        "max-width": [DIMENSION],
        height: [DIMENSION],
      },
    },
    allowedSchemes: ["https", "http", "mailto", "tel"],
    allowedSchemesByTag: { img: ["https", "http"] },
    allowProtocolRelative: false,
    transformTags: { font: (_tagName, attribs) => fontToSpan(attribs) },
    disallowedTagsMode: "discard",
  });
}
