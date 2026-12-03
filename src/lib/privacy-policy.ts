function escapeHtml(value: string) {
  return value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&#39;");
}

function inlineMarkdown(value: string) {
  return escapeHtml(value)
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/\*([^*]+)\*/g, "<em>$1</em>")
    .replace(/`([^`]+)`/g, "<span>$1</span>");
}

/** Convert the supplied policy markdown into editable HTML for the admin rich text editor. */
export function privacyMarkdownToHtml(markdown: string) {
  const lines = markdown.replace(/\r/g, "").split("\n");
  const blocks: string[] = [];
  let index = 0;

  while (index < lines.length) {
    const line = lines[index].trim();
    if (!line) { index += 1; continue; }
    if (line === "---") { blocks.push("<hr>"); index += 1; continue; }
    if (line.startsWith("### ")) { blocks.push(`<h3>${inlineMarkdown(line.slice(4))}</h3>`); index += 1; continue; }
    if (line.startsWith("## ") || line.startsWith("# ")) {
      blocks.push(`<h2>${inlineMarkdown(line.slice(line.startsWith("## ") ? 3 : 2))}</h2>`);
      index += 1;
      continue;
    }
    if (line.startsWith("- ")) {
      const items: string[] = [];
      while (index < lines.length && lines[index].trim().startsWith("- ")) {
        items.push(`<li>${inlineMarkdown(lines[index].trim().slice(2))}</li>`);
        index += 1;
      }
      blocks.push(`<ul>${items.join("")}</ul>`);
      continue;
    }

    const paragraph: string[] = [];
    while (index < lines.length) {
      const current = lines[index].trim();
      if (!current || current === "---" || current.startsWith("#") || current.startsWith("- ")) break;
      paragraph.push(inlineMarkdown(current));
      index += 1;
    }
    blocks.push(`<p>${paragraph.join(" ")}</p>`);
  }

  return blocks.join("\n");
}
