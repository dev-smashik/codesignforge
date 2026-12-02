export type ProjectOverviewBlock = {
  id: string;
  heading: string;
  body: string;
  image: string;
  imageAlt: string;
  layout: "image" | "text" | "text-image" | "image-text";
};

export type ProjectOverviewData = {
  client: string;
  duration: string;
  industry: string;
  tools: string;
  heroImage: string;
  heroImageAlt: string;
  behanceUrl: string;
  headingFont: string;
  bodyFont: string;
  blocks: ProjectOverviewBlock[];
};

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
  heroImage: "/assets/project-overview/feature-preview.png",
  heroImageAlt: "Featured product interface in a dimensional frame",
  behanceUrl: "",
  headingFont: "Inter Tight",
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
