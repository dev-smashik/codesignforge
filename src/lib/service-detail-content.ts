import type { SiteContent } from "@/lib/site-content";

export type ServiceRecord = {
  title: string;
  description: string;
  bullets: string[];
  imageSrc?: string;
  imageAlt?: string;
};

export type ServiceDetailCopy = {
  heroTitle: string;
  heroDescription: string;
  heroAction: string;
  aboutTitle: string;
  aboutLead: string;
  aboutBody: string;
  designHeading: string;
  designCards: { title: string; description?: string }[];
  timelineHeading: string;
  timelineDescription: string;
  timelineSteps: { title: string; description: string }[];
};

export function serviceSlug(title: string) {
  return title.toLowerCase().replace(/&/g, " ").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

export function serviceRedirectTarget(content: SiteContent, slug: string) {
  const redirects = (content as SiteContent & { serviceRedirects?: Record<string, string> }).serviceRedirects ?? {};
  const target = redirects[slug];
  return target && target !== slug && findServiceBySlug(content, target) ? target : null;
}

const designCopies: Record<string, ServiceDetailCopy> = {
  "ui-ux-product-design": {
    heroTitle: "UI/UX Design That Powers Exceptional Digital Products",
    heroDescription: "Great digital products go beyond aesthetics. We combine user research, strategic thinking, and thoughtful UI/UX design to create seamless, scalable experiences that meet user needs and support business growth.",
    heroAction: "Book a UX consultation!",
    aboutTitle: "UI Design That Brings Your Brand to Life Online.",
    aboutLead: "Your website is often the first interaction people have with your brand. Thoughtful UI design builds trust, communicates your value, makes information easy to understand, and guides visitors toward meaningful action. We create visually compelling, user-centered experiences that bring your brand to life and deliver consistency across every screen, from mobile to desktop.",
    aboutBody: "At Codesign Forge, we transform your brand identity and wireframes into a complete visual design, starting with key pages before refining the remaining layouts based on your feedback. We consider every detail, from responsive layouts and intuitive interactions to animations and transitions. All elements are organized into reusable Figma components, ensuring a seamless handoff to development and making future website updates and CMS page creation more efficient.",
    designHeading: "A Complete UI/UX Design Process, Built Around Your Goals",
    designCards: [
      { title: "Web App UI/UX Design" },
      { title: "Landing Page UI/UX Design", description: "We design high-converting landing pages that combine compelling visuals, intuitive user experiences, and strategic layouts to capture attention, communicate your value, and turn visitors into customers." },
      { title: "UI Journey Mapping & Flow Optimization" },
      { title: "Design system & UI Guidelines." },
    ],
    timelineHeading: "Our Design Processes",
    timelineDescription: "Great UI/UX goes beyond aesthetics. It creates intuitive experiences that increase customer satisfaction, improve conversions, reduce development costs, and drive long-term business growth. Every interaction is an opportunity to build trust and turn users into loyal customers.",
    timelineSteps: [
      { title: "UX Research", description: "Understand users through interviews, surveys, analytics, and usability testing." },
      { title: "Wireframing", description: "Plan intuitive layouts before visual design begins." },
      { title: "Design Systems", description: "Build scalable design libraries for consistent user experiences." },
      { title: "UI Design", description: "Create modern, pixel-perfect interfaces optimized for usability." },
      { title: "Prototyping", description: "Interactive prototypes for testing ideas before development." },
      { title: "Usability Testing", description: "Validate designs with real users and identify improvement opportunities." },
    ],
  },
  "web-app-development": {
    heroTitle: "Web & App Development That Moves Your Business Forward",
    heroDescription: "We design and engineer high-performance websites and scalable applications around your users, product goals, and long-term growth.",
    heroAction: "Book a development consultation!",
    aboutTitle: "Digital Products, Engineered for Performance and Growth.",
    aboutLead: "From SaaS platforms to mobile applications, the right engineering turns a good product idea into a reliable experience people can use every day. We build fast, accessible products with thoughtful architecture and an interface that feels clear on every screen.",
    aboutBody: "Our designers and engineers work together from discovery through launch. We plan the product structure, build reusable foundations, connect the services your business needs, and test carefully before release. The result is a product your team can grow and maintain with confidence.",
    designHeading: "A Product Development Process Built Around Your Goals",
    designCards: [{ title: "SaaS Product Development" }, { title: "Web Application Development", description: "Reliable, responsive web applications designed around real customer and business needs." }, { title: "Mobile App Development" }, { title: "Frontend & Backend Engineering" }],
    timelineHeading: "Our Development Process",
    timelineDescription: "A connected product team keeps research, design, and engineering moving together from the first conversation to launch.",
    timelineSteps: [
      { title: "Discovery", description: "Align on users, goals, scope, and the product opportunity." },
      { title: "Architecture", description: "Plan the technical foundation, integrations, and delivery approach." },
      { title: "Experience Design", description: "Shape clear user flows and responsive product interfaces." },
      { title: "Development", description: "Build accessible, production-ready software in focused iterations." },
      { title: "Quality Assurance", description: "Test performance, usability, and reliability across devices." },
      { title: "Launch & Support", description: "Release confidently and keep improving with real feedback." },
    ],
  },
  "branding-identity": {
    heroTitle: "Branding & Identity That Makes Your Business Stand Out",
    heroDescription: "We build distinctive brand identities that clarify your position, connect with the right people, and stay consistent wherever your business shows up.",
    heroAction: "Book a brand consultation!",
    aboutTitle: "A Distinctive Brand, Built to Grow With You.",
    aboutLead: "A strong brand helps people understand what makes your business different. We turn your purpose and point of view into a clear visual language that feels recognizable, relevant, and easy to trust.",
    aboutBody: "From positioning and creative direction to logo systems and practical brand guidelines, we create an identity your team can use with confidence. Every decision is made to connect your story to the people you want to reach and to work across digital products, campaigns, and future opportunities.",
    designHeading: "A Brand Identity Process Built Around Your Goals",
    designCards: [{ title: "Brand Strategy & Positioning" }, { title: "Logo & Visual Identity", description: "A memorable identity system shaped around your audience, values, and ambitions." }, { title: "Creative Direction" }, { title: "Brand Guidelines" }],
    timelineHeading: "Our Branding Process",
    timelineDescription: "We find the clearest expression of your brand, then make it practical for every place your customers meet you.",
    timelineSteps: [
      { title: "Discovery", description: "Learn your business, audience, competitors, and ambitions." },
      { title: "Positioning", description: "Define the promise and point of view that sets you apart." },
      { title: "Creative Direction", description: "Explore a visual and verbal direction for your identity." },
      { title: "Identity Design", description: "Create the logo, typography, color, and graphic system." },
      { title: "Guidelines", description: "Make the identity easy to apply consistently across teams." },
      { title: "Brand Rollout", description: "Bring the new brand to your digital and customer touchpoints." },
    ],
  },
  "webflow-framer": {
    heroTitle: "Webflow & Framer Websites Built for What’s Next",
    heroDescription: "Launch a polished, high-performing website faster with responsive design, useful CMS tools, and flexible Webflow or Framer development.",
    heroAction: "Book a website consultation!",
    aboutTitle: "A High-Performing Website, Without the Extra Complexity.",
    aboutLead: "Your website should be easy to update, quick to load, and built to turn visitors into customers. We pair thoughtful web design with Webflow and Framer expertise to create a site that fits the way your team works.",
    aboutBody: "We plan the page structure, translate your brand into responsive layouts, and build a flexible CMS that makes publishing straightforward. Carefully crafted interactions, accessibility, and performance are part of the work from the start, so your website is ready to grow after launch.",
    designHeading: "A Website Process Built Around Your Goals",
    designCards: [{ title: "Webflow Website Design" }, { title: "Framer Website Development", description: "Custom responsive pages with the CMS and interactions your team needs to publish with confidence." }, { title: "CMS & Integrations" }, { title: "Website Optimization" }],
    timelineHeading: "Our Website Process",
    timelineDescription: "From content structure to launch, every step creates a responsive website your team can manage and improve.",
    timelineSteps: [
      { title: "Discovery", description: "Set your goals, audience, content needs, and platform." },
      { title: "Structure", description: "Plan the page hierarchy and clear customer journeys." },
      { title: "Web Design", description: "Create a consistent visual system for every screen." },
      { title: "Development", description: "Build responsive pages and useful interactions." },
      { title: "CMS & Integrations", description: "Connect structured content and the tools you rely on." },
      { title: "Launch", description: "Test, publish, and make your new website easy to maintain." },
    ],
  },
};

export function getServiceDetailCopy(service: ServiceRecord, override?: Partial<ServiceDetailCopy>): ServiceDetailCopy {
  const preset = designCopies[serviceSlug(service.title)];
  const base = preset ?? {
    heroTitle: `${service.title} That Moves Your Business Forward`,
    heroDescription: service.description,
    heroAction: "Book a consultation!",
    aboutTitle: `${service.title}, Thoughtfully Built Around Your Goals.`,
    aboutLead: service.description,
    aboutBody: `At Codesign Forge, we bring strategy, creative design, and modern engineering together to deliver ${service.title.toLowerCase()} that works for your users and your business. We focus on clarity, quality, and a smooth handoff from first idea through launch.`,
    designHeading: `A ${service.title} Process Built Around Your Goals`,
    designCards: service.bullets.slice(0, 4).map((title) => ({ title })),
    timelineHeading: `Our ${service.title} Process`,
    timelineDescription: "A connected team keeps every decision moving toward a useful, polished result.",
    timelineSteps: ["Discovery", "Strategy", "Planning", "Design", "Build", "Launch"].map((title) => ({ title, description: `${title} focused on your audience, priorities, and the outcome your team needs.` })),
  };
  return { ...base, ...override };
}

export function findServiceBySlug(content: SiteContent, slug: string): ServiceRecord | undefined {
  const candidates = [...content.servicePage.services.items, ...content.services.items] as ServiceRecord[];
  return candidates.find((service) => serviceSlug(service.title) === slug);
}
