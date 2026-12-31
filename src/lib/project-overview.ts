import type { ProjectSection } from "@/lib/project-sections";
import type { FaqItem } from "@/lib/marketing-faqs";
import type { StudioBlock } from "@/lib/project-studio";

export type ProjectOverviewBlock = {
  id: string;
  heading: string;
  body: string;
  image: string;
  imageAlt: string;
  layout: "image" | "text" | "text-image" | "image-text";
};

export type ProjectToolIcon = {
  name: string;
  label: string;
  bg: string;
  color: string;
  image: string;
};

export type ProjectOverviewData = {
  faqs?: FaqItem[];
  client: string;
  duration: string;
  industry: string;
  year?: string;
  tools: string;
  toolIcons: ProjectToolIcon[];
  heroImage: string;
  heroImageAlt: string;
  behanceUrl: string;
  liveUrl: string;
  headingFont: string;
  bodyFont: string;
  blocks: ProjectOverviewBlock[];
  sections?: ProjectSection[];
  studioBlocks?: StudioBlock[];
  studioSpacing?: number;
};

const TOOL_BADGES: Record<string, { label: string; bg: string; color: string }> = {
  figma: { label: "F", bg: "#f24e1e", color: "#fff" },
  figjam: { label: "FJ", bg: "#9747ff", color: "#fff" },
  illustrator: { label: "Ai", bg: "#330000", color: "#ff9a00" },
  photoshop: { label: "Ps", bg: "#001e36", color: "#31a8ff" },
  framer: { label: "F", bg: "#0055ff", color: "#fff" },
  adobe: { label: "A", bg: "#ff0000", color: "#fff" },
  sketch: { label: "S", bg: "#fdb300", color: "#0b0b0b" },
  xd: { label: "Xd", bg: "#470137", color: "#ff61f6" },
  webflow: { label: "W", bg: "#146ef5", color: "#fff" },
  blender: { label: "B", bg: "#ea7600", color: "#fff" },
};

const TOOL_IMAGES: Record<string, string> = {
  figma: "/assets/project-overview/tool-figma.svg",
  figjam: "/assets/project-overview/tool-figjam.svg",
  illustrator: "/assets/project-overview/tool-illustrator.svg",
};

/** Badge shown for a tool in the overview hero: admin override, known brand, or initials. */
export function toolIconFor(name: string, overrides: ProjectToolIcon[] = []): { label: string; bg: string; color: string; image: string } {
  const key = name.trim().toLowerCase();
  const custom = overrides.find((icon) => String(icon.name ?? "").trim().toLowerCase() === key);
  if (custom) {
    return {
      label: custom.label || name.trim().slice(0, 2).toUpperCase(),
      bg: custom.bg || "#ffffff1f",
      color: custom.color || "#fff",
      image: custom.image || "",
    };
  }
  const known = TOOL_BADGES[key] ?? { label: name.trim().slice(0, 2).toUpperCase() || "?", bg: "#ffffff1f", color: "#fff" };
  return { ...known, image: TOOL_IMAGES[key] ?? "" };
}

export type OverviewProject = {
  id: string;
  slug?: string;
  title: string;
  description: string;
  category: string;
  tags: string[];
  image: string;
  imageAlt: string;
  overview?: Partial<ProjectOverviewData>;
};

/** A complete local case-study demo that follows the Project Overview Figma frame. */
export const selloraDemoProject: OverviewProject = {
  id: "sellora-dashboard-demo",
  slug: "sellora-dashboard-demo",
  title: "Sellora | SaaS Sales Dashboard UI/UX Design",
  description: "<p>Sellora is a modern SaaS sales dashboard UI concept designed to help businesses track sales performance, manage orders, monitor inventory, and make data-driven decisions from one centralized platform.</p>",
  category: "UI/UX Design",
  tags: ["UI/UX Design"],
  image: "/assets/project-overview/sellora-dashboard.svg",
  imageAlt: "Sellora sales dashboard product preview",
  overview: {
    faqs: [
      { question: "What problem does the Sellora dashboard concept address?", answer: "Sellora explores how a sales team can track performance, manage orders and monitor inventory from one centralized dashboard." },
      { question: "What was the focus of the Sellora design?", answer: "The concept focuses on making sales data easier to scan and giving key workflows, including orders and analytics, a consistent interface." },
      { question: "How long was the Sellora design project?", answer: "The case study describes a 12-week design process covering research, information architecture, visual and interaction design, and delivery preparation." },
      { question: "Which tools were used for the Sellora concept?", answer: "The project lists Figma, FigJam and Illustrator for its design workflow." },
    ],
    client: "Sellora",
    duration: "12 weeks",
    industry: "SaaS (Software as a Service)",
    tools: "Figma, FigJam, Illustrator",
    heroImage: "/assets/project-overview/sellora-dashboard.svg",
    heroImageAlt: "Sellora SaaS product concept preview",
    behanceUrl: "https://www.behance.net/codesignforge",
    liveUrl: "#sellora-demo-gallery",
    headingFont: "Bricolage Grotesque",
    bodyFont: "Inter Tight",
    blocks: [
      ["sellora-dashboard.svg", "Sellora project overview dashboard"],
      ["sellora-analytics.svg", "Sellora sales analytics interface"],
      ["sellora-orders.svg", "Sellora order management interface"],
      ["sellora-dashboard.svg", "Sellora sales dashboard overview"],
      ["sellora-orders.svg", "Sellora orders and fulfillment screen"],
      ["sellora-analytics.svg", "Sellora performance analytics screen"],
      ["sellora-dashboard.svg", "Sellora sales team research artifact"],
      ["sellora-analytics.svg", "Sellora analytics design concepts"],
      ["sellora-orders.svg", "Sellora order management design concepts"],
      ["sellora-dashboard.svg", "Sellora product design synthesis"],
      ["sellora-analytics.svg", "Sellora visual design and data display"],
      ["typography-colors.png", "Sellora design system colors"],
      ["sellora-dashboard.svg", "Sellora product images"],
      ["typography-colors.png", "Sellora design system font use"],
      ["thanks.png", "CoDesign Forge logo mockup"],
      ["sellora-analytics.svg", "Sellora outcome analytics"],
      ["sellora-orders.svg", "Sellora order workflow results"],
      ["/assets/testimonials/c39de.png", "Sellora project testimonial portrait"],
      ["thanks.png", "Sellora project closing artwork"],
    ].map(([asset, imageAlt], index) => ({
      id: `sellora-demo-${index + 1}`,
      heading: "",
      body: "",
      image: asset.startsWith("/") ? asset : `/assets/project-overview/${asset}`,
      imageAlt,
      layout: "image" as const,
    })),
  },
};

export const projectOverviewFontOptions = [
  "Inter Tight", "Inter", "Bricolage Grotesque", "Manrope", "DM Sans", "Space Grotesk",
  "Plus Jakarta Sans", "Outfit", "Poppins", "Roboto", "Lato", "Montserrat", "Source Sans 3",
  "Work Sans", "IBM Plex Sans", "Urbanist", "Playfair Display", "Lora",
];

export const defaultProjectOverview: ProjectOverviewData = {
  client: "Codesign Forge R&D Project",
  duration: "12 weeks",
  industry: "SaaS (Software as a Service)",
  tools: "Figma, FigJam, Illustrator, Photoshop",
  toolIcons: [],
  heroImage: "/assets/project-overview/feature-preview.png",
  heroImageAlt: "Featured product interface in a dimensional frame",
  behanceUrl: "",
  liveUrl: "",
  headingFont: "Bricolage Grotesque",
  bodyFont: "Inter Tight",
  blocks: [
    { id: "overview", heading: "", body: "", image: "/assets/project-overview/project-overview.png", imageAlt: "Project overview and product interface presentation", layout: "image" },
    { id: "challenge", heading: "", body: "", image: "/assets/project-overview/problem-solution.png", imageAlt: "Project problems and the solutions designed to address them", layout: "image" },
    { id: "persona", heading: "", body: "", image: "/assets/project-overview/persona.png", imageAlt: "Target user persona and customer goals", layout: "image" },
    { id: "process", heading: "", body: "", image: "/assets/project-overview/design-process.png", imageAlt: "The project design process and its stages", layout: "image" },
    { id: "timeline", heading: "", body: "", image: "/assets/project-overview/timeline.png", imageAlt: "Project timeline and delivery milestones", layout: "image" },
    { id: "identity", heading: "", body: "", image: "/assets/project-overview/typography-colors.png", imageAlt: "Project color palette and typography system", layout: "image" },
    { id: "screens", heading: "", body: "", image: "/assets/project-overview/website-view.png", imageAlt: "Responsive website interface and product screens", layout: "image" },
    { id: "thanks", heading: "", body: "", image: "/assets/project-overview/thanks.png", imageAlt: "Thanks for watching project presentation", layout: "image" },
  ],
};

export function resolveProjectOverview(raw?: Partial<ProjectOverviewData>): ProjectOverviewData {
  const value = raw ?? {};
  const font = (candidate: string | undefined, fallback: string) => {
    const clean = String(candidate ?? "").trim();
    return /^[\p{L}\p{N} _-]{1,60}$/u.test(clean) ? clean : fallback;
  };
  const safeBlocks = Array.isArray(value.blocks) ? value.blocks : defaultProjectOverview.blocks;
  return {
    ...defaultProjectOverview,
    ...value,
    headingFont: font(value.headingFont, defaultProjectOverview.headingFont),
    bodyFont: font(value.bodyFont, defaultProjectOverview.bodyFont),
    toolIcons: (Array.isArray(value.toolIcons) ? value.toolIcons : []).map((icon) => ({
      name: String(icon?.name ?? "").trim(),
      label: String(icon?.label ?? "").slice(0, 4),
      bg: String(icon?.bg ?? ""),
      color: String(icon?.color ?? ""),
      image: String(icon?.image ?? ""),
    })).filter((icon) => icon.name),
    blocks: safeBlocks.map((block, index) => ({
      id: String(block?.id || `overview-block-${index + 1}`),
      heading: String(block?.heading ?? ""),
      body: String(block?.body ?? ""),
      image: String(block?.image ?? ""),
      imageAlt: String(block?.imageAlt ?? ""),
      layout: block?.layout === "text" || block?.layout === "text-image" || block?.layout === "image-text" ? block.layout : "image",
    })),
  };
}

export function projectOverviewHref(project: Pick<OverviewProject, "id" | "slug">) {
  return `/projects/${encodeURIComponent(project.slug?.trim() || project.id)}`;
}

export function googleFontsStylesheet(heading: string, body: string) {
  const families = [...new Set([heading, body])].map((family) => {
    const safe = /^[\p{L}\p{N} _-]{1,60}$/u.test(family) ? family : "Inter Tight";
    return `family=${safe.trim().split(/\s+/).map(encodeURIComponent).join("+")}:wght@400;500;600;700`;
  });
  return `https://fonts.googleapis.com/css2?${families.join("&")}&display=swap`;
}
