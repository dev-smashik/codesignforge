type PolicyBlock =
  | { type: "heading" | "subheading"; text: string }
  | { type: "paragraph"; text: string }
  | { type: "list"; items: string[] }
  | { type: "rule" };

function parsePolicy(markdown: string): PolicyBlock[] {
  const lines = markdown.replace(/\r/g, "").split("\n");
  const blocks: PolicyBlock[] = [];
  let index = 0;

  while (index < lines.length) {
    const line = lines[index];
    const trimmed = line.trim();
    if (!trimmed) { index++; continue; }
    if (trimmed === "---") { blocks.push({ type: "rule" }); index++; continue; }
    if (trimmed.startsWith("### ")) { blocks.push({ type: "subheading", text: trimmed.slice(4) }); index++; continue; }
    if (trimmed.startsWith("## ") || trimmed.startsWith("# ")) {
      const offset = trimmed.startsWith("## ") ? 3 : 2;
      blocks.push({ type: "heading", text: trimmed.slice(offset) }); index++; continue;
    }
    if (trimmed.startsWith("- ")) {
      const items: string[] = [];
      while (index < lines.length && lines[index].trim().startsWith("- ")) {
        items.push(lines[index].trim().slice(2));
        index++;
      }
      blocks.push({ type: "list", items });
      continue;
    }

    const paragraph: string[] = [];
    while (index < lines.length) {
      const current = lines[index];
      const currentTrimmed = current.trim();
      if (!currentTrimmed || currentTrimmed === "---" || currentTrimmed.startsWith("#") || currentTrimmed.startsWith("- ")) break;
      paragraph.push(current);
      index++;
    }
    blocks.push({ type: "paragraph", text: paragraph.join("\n") });
  }

  return blocks;
}

function InlinePolicyText({ text }: { text: string }) {
  const parts = text.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g);
  return <>{parts.map((part, index) => {
    if (part.startsWith("**") && part.endsWith("**")) return <strong key={index}>{part.slice(2, -2)}</strong>;
    if (part.startsWith("*") && part.endsWith("*")) return <em key={index}>{part.slice(1, -1)}</em>;
    const lines = part.split(/(  \n)/g);
    return <span key={index}>{lines.map((line, lineIndex) => line === "  \n" ? <br key={lineIndex} /> : line.replace(/\n/g, " "))}</span>;
  })}</>;
}

export function PrivacyPolicyContent({ markdown }: { markdown: string }) {
  const blocks = parsePolicy(markdown);
  return <div className="privacy-policy-copy">
    {blocks.map((block, index) => {
      if (block.type === "rule") return <hr key={index} />;
      if (block.type === "heading") return <h2 key={index}><InlinePolicyText text={block.text} /></h2>;
      if (block.type === "subheading") return <h3 key={index}><InlinePolicyText text={block.text} /></h3>;
      if (block.type === "list") return <ul key={index}>{block.items.map((item, itemIndex) => <li key={itemIndex}><InlinePolicyText text={item} /></li>)}</ul>;
      return <p key={index}><InlinePolicyText text={block.text} /></p>;
    })}
  </div>;
}
