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

const industries = [
  {
    title: "SaaS",
    description: "Connected software for managing customer relationships, business operations, team workflows, and performance insights.",
    image: "/assets/project-overview/sellora-dashboard.svg",
  },
  {
    title: "Healthcare",
    description: "Digital care experiences that simplify patient access, virtual consultations, clinical records, scheduling, and billing.",
    image: "/assets/portfolio/96212.png",
  },
  {
    title: "Fintech",
    description: "Intuitive financial products for banking, payments, lending, investing, accounting, and everyday money management.",
    image: "/assets/project-overview/sellora-analytics.svg",
  },
  {
    title: "E-commerce",
    description: "Commerce platforms that bring shopping, marketplace discovery, order fulfillment, and inventory management together.",
    image: "/assets/portfolio/36f20.png",
  },
  {
    title: "Real Estate",
    description: "Property platforms that make listings, rentals, portfolio management, and mortgage information easier to navigate.",
    image: "/assets/project-overview/sellora-orders.svg",
  },
];

function record(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {};
}

export function isLegacyPortfolioDemo(value: unknown): boolean {
  const titles = ["SiteAssist", "Taskflow", "Matrix-3"];
  const descriptions = ["An AI powered workspace", "A clear, collaborative workspace", "A digital experience introducing"];
  return Array.isArray(value) && value.length === titles.length && value.every((item, index) => {
    const card = record(item);
    return card.title === titles[index] && String(card.description || "").startsWith(descriptions[index]);
  });
}

export function portfolioCards(portfolio: unknown, caseStudies: unknown): PortfolioCard[] {
  const saved = record(portfolio).cards;
  if (Array.isArray(saved) && !isLegacyPortfolioDemo(saved)) {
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
  const existingImages = record(caseStudies).items;
  return industries.map((industry, index) => {
    const existing = Array.isArray(existingImages) ? record(existingImages[index]) : {};
    return {
      src: String(existing.image || industry.image), title: industry.title, description: industry.description,
      href: String(existing.link || "/projects"), alt: String(existing.title || `${industry.title} illustration`),
      tag: industry.title, kind: "Generated Study",
      ground: "#252525", accent: "#ff3c00", isEditorial: false,
    };
  });
}
