export const projectSectionSpecs = [
  { id: "overview", label: "Project Overview", images: 0, cards: 0 },
  { id: "problems", label: "Problems", images: 2, cards: 3 },
  { id: "solutions", label: "Solutions", images: 3, cards: 3 },
  { id: "process", label: "Process", images: 0, cards: 4 },
  { id: "research", label: "Research", images: 4, cards: 4 },
  { id: "visualDesign", label: "Visual Design", images: 1, cards: 0 },
  { id: "designSystem", label: "Design System", images: 4, cards: 0 },
  { id: "outcome", label: "Result and Outcome", images: 2, cards: 4 },
  { id: "testimonial", label: "Project Testimonial", images: 1, cards: 0 },
  { id: "closing", label: "Closing Image", images: 1, cards: 0 },
] as const;

export type SectionImage = { src: string; alt: string };
export type SectionCard = { heading: string; body: string; bullets: string[] };
export type ProjectSection = {
  id: string;
  enabled: boolean;
  heading: string;
  body: string;
  images: SectionImage[];
  cards: SectionCard[];
  attribution: string;
};

const imageIndices: Record<string, number[]> = {
  problems: [1, 2], solutions: [3, 4, 5], research: [6, 7, 8, 9],
  visualDesign: [10], designSystem: [11, 12, 13, 14], outcome: [15, 16],
  testimonial: [17], closing: [18],
};

const legacyCopy: Record<string, { heading: string; body: string }> = {
  overview: { heading: "We are a digital product design and engineering partner helping startups, scaleups, and enterprises build meaningful digital experiences through human centered design, modern technology, and AI powered innovation.", body: "We are a digital product design and engineering partner helping startups, scaleups, and enterprises build meaningful digital experiences through human centered design, modern technology, and AI powered innovation." },
  problems: { heading: "We are a digital product design and engineering partner helping startups, scaleups, and enterprises build meaningful digital experiences through human centered design, modern technology, and AI powered innovation.", body: "" },
  solutions: { heading: "We are a digital product design and engineering partner helping startups, scaleups, and enterprises build meaningful digital experiences through human centered design, modern technology, and AI powered innovation.", body: "We are a digital product design and engineering partner helping startups, scaleups, and enterprises build meaningful digital experiences through human centered design, modern technology, and AI powered innovation." },
  process: { heading: "A user-centered design process", body: "We researched user needs and business goals to set the direction and key features for Sellora." },
  research: { heading: "UX research & design artifacts", body: "For Worktail, our process focused on understanding how HR admins, managers, and employees actually work. We mapped real HR workflows, structured a large feature set into clear modules, and designed an interface that keeps complex data easy to scan, act on, and trust." },
  visualDesign: { heading: "Visual identity and brand story", body: "A considered visual language makes sales data easier to understand while giving the Sellora product a distinctive, confident presence." },
  designSystem: { heading: "A scalable system for an AI developer platform", body: "We are a digital product design and engineering partner helping startups, scaleups, and enterprises build meaningful digital experiences through human centered design, modern technology, and AI powered innovation." },
  outcome: { heading: "Real outcomes, not just redesign", body: "We are a digital product design and engineering partner helping startups, scaleups, and enterprises build meaningful digital experiences through human centered design, modern technology, and AI powered innovation." },
  testimonial: { heading: "Testimonials", body: "We needed a platform that could simplify complex HR operations without overwhelming our users. Seative delivered an intuitive, scalable product that our HR teams and employees genuinely enjoy using every day." },
};

const legacyCards: Record<string, SectionCard[]> = {
  problems: Array.from({ length: 3 }, (_, i) => ({ heading: `Problem ${i + 1}`, body: "Get multiple offers fast and commit with confidence to the right product experience.", bullets: [] })),
  solutions: Array.from({ length: 3 }, (_, i) => ({ heading: `Solution ${i + 1}`, body: "Get multiple offers fast and commit with confidence to the right product experience.", bullets: [] })),
  process: [
    ["Research and discovery", "Understand sales teams, business goals, and daily decisions."],
    ["Information architecture", "Organize analytics, orders, and inventory into clear modules."],
    ["Visual & Interaction Design", "Create a clear dashboard and consistent interaction patterns."],
    ["Dev Support & Delivery", "Prepare a complete, scalable design system for implementation."],
  ].map(([heading, body]) => ({ heading, body, bullets: ["Research and discovery", "Interface design", "UX flows and prototypes", "Design systems"] })),
  research: [
    ["HR workflows were scattered:", "Teams managed attendance, leave, and payroll across spreadsheets and separate tools, so we unified every workflow into one platform."],
    ["Different roles, different needs:", "Admins, managers, and employees needed different views, so we designed role-based dashboards and flows for each."],
    ["Data without clarity:", "Dense tables made workforce data hard to read, so we introduced clear charts, KPIs, and visual hierarchy."],
    ["Approvals slowed everything down:", "Manual approvals created delays, so we streamlined requests, notifications, and one-tap actions on web and mobile."],
  ].map(([heading, body]) => ({ heading, body, bullets: [] })),
  outcome: [
    ["Faster onboarding and activation:", "New users reached their first success moment sooner, with less confusion and fewer steps."],
    ["Stronger feature engagement:", "Developers interacted more consistently with AI-assisted workflows and core tools."],
    ["Reduced early drop-off:", "Clear navigation and guided flows improved retention during the first sessions."],
    ["Higher task completion and confidence:", "Users completed key actions faster and trusted AI suggestions more during critical coding moments."],
  ].map(([heading, body]) => ({ heading, body, bullets: [] })),
};

export function resolveProjectSections(existing: ProjectSection[] | undefined, blocks: { image: string; imageAlt: string }[] = []): ProjectSection[] {
  return projectSectionSpecs.map((spec) => {
    const saved = Array.isArray(existing) ? existing.find((section) => section?.id === spec.id) : undefined;
    return {
      id: spec.id,
      enabled: saved?.enabled !== false,
      heading: String(saved?.heading ?? (blocks.length ? legacyCopy[spec.id]?.heading : "") ?? ""),
      body: String(saved?.body ?? (blocks.length ? legacyCopy[spec.id]?.body : "") ?? ""),
      attribution: String(saved?.attribution ?? (blocks.length && spec.id === "testimonial" ? "Sheikh Muhammad Ashik · Co-Founder, CoDesign Forge" : "")),
      images: Array.from({ length: spec.images }, (_, index) => {
        const image = saved ? saved.images?.[index] : blocks[imageIndices[spec.id]?.[index]];
        return { src: String(image && ("src" in image ? image.src : image.image) || ""), alt: String(image && ("alt" in image ? image.alt : image.imageAlt) || "") };
      }),
      cards: saved?.cards?.map((card) => ({ heading: String(card.heading ?? ""), body: String(card.body ?? ""), bullets: Array.isArray(card.bullets) ? card.bullets.map(String) : [] }))
        ?? (blocks.length && legacyCards[spec.id] ? legacyCards[spec.id].map((card) => ({ ...card, bullets: [...card.bullets] })) : Array.from({ length: spec.cards }, () => ({ heading: "", body: "", bullets: [] }))),
    };
  });
}

export function createBlankProjectOverview() {
  return {
    client: "", duration: "", industry: "", year: "", tools: "", toolIcons: [],
    heroImage: "", heroImageAlt: "", behanceUrl: "", liveUrl: "",
    headingFont: "Inter Tight", bodyFont: "Inter Tight", blocks: [],
    sections: resolveProjectSections([]).map(section => ({ ...section, enabled: section.id === "overview" })),
  };
}

export type ProjectImageSpec = { width: number; height: number; mobile: string };

export const projectCoverSpec: ProjectImageSpec = { width: 1264, height: 624, mobile: "16:9" };
export const projectHeroSpec: ProjectImageSpec = { width: 2560, height: 1160, mobile: "same as desktop (64:29)" };

export function sectionImageSpec(section: string, index: number): ProjectImageSpec {
  if (section === "testimonial") return { width: 840, height: 840, mobile: "same as desktop (1:1)" };
  if (section === "visualDesign") return { width: 2560, height: 2560, mobile: "same as desktop (1:1)" };
  if (section === "research" && index === 0) return { width: 956, height: 576, mobile: "same as desktop (478:288)" };
  const paired = section === "problems" || section === "outcome"
    || (section === "solutions" && index > 0)
    || (section === "research" && index > 1)
    || (section === "designSystem" && index > 0 && index < 3);
  return paired ? { width: 1264, height: 1160, mobile: "same as desktop (158:145)" } : { ...projectHeroSpec };
}

export function sectionImageGuidance(section: string, index: number) {
  const spec = sectionImageSpec(section, index);
  return `Recommended ${spec.width} × ${spec.height} px. Mobile frame ${spec.mobile}. Keep important details centered.`;
}
