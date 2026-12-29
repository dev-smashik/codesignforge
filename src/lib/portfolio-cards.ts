export type PortfolioCard = {
  src: string;
  title: string;
  description: string;
  href: string;
  alt: string;
  tag: string;
  kind: string;
  ground: string;
  accent: string;
  isEditorial: boolean;
};

const demoDescriptions: Record<string, string> = {
  SiteAssist: "An AI powered workspace that helps teams answer customer questions and automate everyday business workflows.",
  Taskflow: "A clear, collaborative workspace for planning projects, prioritizing tasks, and tracking progress across teams.",
  "Matrix 3": "A digital experience introducing next generation humanoid robotics, tactile sensing, and intelligent interaction.",
};

function record(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {};
}

export function portfolioCards(portfolio: unknown, caseStudies: unknown): PortfolioCard[] {
  const saved = record(portfolio).cards;
  if (Array.isArray(saved)) {
    return saved.map((value) => {
      const card = record(value);
      const string = (key: string) => typeof card[key] === "string" ? card[key] as string : "";
      return {
        src: string("src"), title: string("title"), description: string("description"),
        href: string("href") || "/projects", alt: string("alt"), tag: string("tag"),
        kind: string("kind"), ground: string("ground") || "#252525",
        accent: string("accent") || "#ff3c00", isEditorial: Boolean(card.isEditorial),
      };
    }).filter((card) => card.src.trim());
  }
  const items = record(caseStudies).items;
  if (!Array.isArray(items)) return [];
  return items.slice(0, 3).map((value) => {
    const item = record(value);
    const name = Array.isArray(item.tags) && typeof item.tags[0] === "string"
      ? item.tags[0] : String(item.title || "Project").split(" - ")[0];
    const title = name === "Matrix 3" ? "Matrix-3" : name;
    return {
      src: String(item.image || ""), title,
      description: demoDescriptions[name] || `Explore the design and development behind ${title}.`,
      href: String(item.link || "/projects"), alt: String(item.title || title),
      tag: String(item.category || ""), kind: "Generated Study",
      ground: "#252525", accent: "#ff3c00", isEditorial: false,
    };
  }).filter((card) => card.src.trim());
}
