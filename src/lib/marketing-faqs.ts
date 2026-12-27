import { selloraDemoProject, type OverviewProject } from "@/lib/project-overview";
import type { ServiceRecord } from "@/lib/service-detail-content";
import { pricingRates } from "@/lib/pricing-rates";

export type FaqItem = { question: string; answer: string };
export type FaqSection = { heading: string; items: FaqItem[] };

const faq = (question: string, answer: string): FaqItem => ({ question, answer });

export const marketingFaqs = {
  home: { heading: "Frequently asked questions", items: [
    faq("What does Codesign Forge help businesses build?", "We help startups and growing businesses design and build digital products, from SaaS platforms and web applications to marketing websites. Our team brings product strategy, UI/UX design, branding and engineering together around your business goals."),
    faq("Can you take a product from idea to launch?", "Yes. We can start with discovery and product planning, then create user flows, prototypes and a design system before building and testing the product. We agree on the scope and milestones with you before delivery."),
    faq("Can you redesign an existing website or product?", "Yes. We can review your current experience, identify usability issues and prioritize improvements with your team. The work can focus on a specific flow or expand into a broader redesign and development plan."),
    faq("How much does a design or development project cost?", "Cost depends on the scope, complexity and support you need. We offer monthly plans for ongoing work and can scope a fixed project separately. Share your goals and budget range so we can recommend an approach and prepare a quote."),
    faq("How long will my project take?", "A focused website or design engagement can take less time than a custom application. We estimate the timeline after reviewing your requirements, integrations and feedback needs, then agree on milestones before work begins."),
    faq("How will we collaborate during the project?", "We can work with your product, design and engineering teams or lead the agreed scope. We plan review points together, share work in progress and use your feedback to keep decisions aligned with your goals."),
    faq("Can you support the product after launch?", "We can discuss ongoing design, development and maintenance support after launch. Tell us what your team plans to own internally and we can define the support and handoff you need."),
  ] },
  services: { heading: "Questions about our services", items: [
    faq("Which service is right for my business?", "If you need to clarify how a product should work, start with product strategy and UI/UX design. For a new or existing platform, we can also scope web development, branding or a Webflow or Framer build. Share your goal and we’ll help identify a starting point."),
    faq("Can we combine design, branding and development?", "Yes. We can plan these services together so your brand, interfaces and implementation share a consistent direction. We’ll define the deliverables and handoff for each part in the project scope."),
    faq("Can you improve an existing product?", "Yes. We can review the current interface and workflows, identify friction and prioritize changes with your team. The scope can range from a focused UX review to redesigning and building a larger release."),
    faq("What happens during discovery?", "We discuss your business goals, users, current product and constraints. From there we agree on priorities, open questions and the deliverables needed to move into design or development."),
    faq("Can you work with our in-house team?", "Yes. We can take responsibility for a defined workstream or collaborate with your designers, developers and product leads. We’ll agree on review points and how to share files and decisions."),
  ] },
  contact: { heading: "Before you get in touch", items: [
    faq("What should I include in my project inquiry?", "A short description of your business, the problem you want to solve and your preferred timeline is enough to start. If you have a budget range, existing product link or relevant files, mention those too."),
    faq("Can I get in touch with an early-stage idea?", "Yes. You can reach out before you have a detailed brief. Tell us who the product is for and what you hope it will achieve, and we can discuss discovery and the next steps."),
    faq("What happens after I send my inquiry?", "We review your message and use the details you share to discuss the scope, timing and next steps. If you prefer a conversation, you can also use the booking link on this site."),
    faq("Do you work with international teams?", "Yes. Codesign Forge is based in Dhaka, Bangladesh and works with teams internationally. We can discuss communication and review schedules that fit the project."),
  ] },
  pricing: { heading: "Pricing and billing questions", items: [
    faq("How much does a Codesign Forge plan cost?", "Monthly plans start at {{starterPrice}} for Starter, {{professionalPrice}} for Professional and {{businessPrice}} for Business. Use the billing selector to compare yearly prices. For a one-off project, share your scope to request a tailored quote."),
    faq("Which plan should I choose?", "Starter covers core design support. Professional adds a broader design system and front-end work, while Business includes full-stack development and additional services. Use the comparison table to review the exact features before choosing."),
    faq("How does monthly or yearly billing work?", "You can compare monthly and yearly prices using the billing selector. Before starting, confirm the billing schedule, scope and any applicable terms with our team."),
    faq("Can I request a fixed-scope project instead?", "Yes. Send your goals, deliverables and timeline through the contact form. We can review the requirements and discuss a project quote alongside the subscription options."),
    faq("How are revisions and extra requests handled?", "Revision allowances vary by plan, as shown in the plan details. For work outside the agreed scope, discuss the request with our team so any additional cost and timing can be agreed in advance."),
    faq("Can I change or cancel my plan?", "Contact us to discuss a plan change, pause or cancellation. We’ll confirm how your current billing period and agreed terms apply before making the change."),
  ] },
  serviceDetails: {
    "ui-ux-product-design": [
      faq("What is included in a UI/UX design project?", "Depending on scope, we can cover discovery, user flows, wireframes, responsive interface design, prototypes and a design system. We’ll agree which screens and deliverables your team needs before starting."),
      faq("Can you improve our existing interface?", "Yes. We can review key journeys, identify usability issues and prioritize improvements with your team. The work can focus on a single flow or a broader product redesign."),
      faq("Will we receive editable Figma files?", "We use Figma for interface design and can prepare organized, editable files and reusable components for handoff. The scope will specify the files and documentation included."),
      faq("Can you test designs before development?", "We can plan prototype reviews and usability testing around your users and research goals. We’ll discuss participant access and testing needs when defining the scope."),
    ],
    "web-app-development": [
      faq("Can you build a custom web application?", "Yes. We can scope a web application around your users, workflows and integrations, from early product planning through implementation and testing."),
      faq("Will the application work on mobile devices?", "We plan responsive layouts for the agreed target screens and review key interactions across devices. Tell us about any device-specific requirements during discovery."),
      faq("Can you integrate our existing tools?", "We can assess the APIs and services your product needs. Share the systems involved and any documentation so we can estimate integration work accurately."),
      faq("What happens after launch?", "We can discuss maintenance, fixes and future features as a separate support scope. We’ll agree on handoff materials and responsibilities before launch."),
    ],
    "branding-identity": [
      faq("What is included in a brand identity project?", "A scope can include brand strategy, logo design, visual identity and usage guidelines. We’ll agree on the assets and applications that matter most for your business."),
      faq("Can you refresh an existing brand?", "Yes. We can review your current identity and identify what to retain, refine or replace based on your audience and positioning."),
      faq("Will we receive brand guidelines?", "We can include guidelines for logo usage, color, typography and visual consistency. The agreed scope defines the format and depth of the handoff."),
      faq("Can the identity work across digital products?", "We can consider website and product interface needs alongside the core identity so your team has a consistent visual direction."),
    ],
    "webflow-framer": [
      faq("Should we use Webflow or Framer?", "The right choice depends on your content workflow, design needs and integrations. We can compare both against your requirements before recommending a platform."),
      faq("Can our team update the website after launch?", "We can structure editable content and discuss the handoff your team needs. CMS setup and training can be included in the agreed scope."),
      faq("Can you migrate an existing website?", "We can review your existing pages, content and URLs to plan a migration. Share your current site and any CMS or integration requirements for an estimate."),
      faq("Can you help with on-page SEO?", "We can scope page titles, descriptions, heading structure and URL planning as part of the build. Search rankings depend on additional factors and cannot be guaranteed."),
    ],
  } as Record<string, FaqItem[]>,
};

export function resolvePricingFaqs(items: FaqItem[]): FaqItem[] {
  const price = (value: number) => `$${value.toLocaleString("en-US")}`;
  const tokens: Record<string, string> = {
    "{{starterPrice}}": price(pricingRates.Starter),
    "{{professionalPrice}}": price(pricingRates.Professional),
    "{{businessPrice}}": price(pricingRates.Business),
  };
  return items.map(item => ({
    ...item,
    answer: Object.entries(tokens).reduce((answer, [token, value]) => answer.replaceAll(token, value), item.answer),
  }));
}

export function faqStructuredData(items: FaqItem[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.filter(item => item.question.trim() && item.answer.trim()).map(item => ({
      "@type": "Question", name: item.question,
      acceptedAnswer: { "@type": "Answer", text: item.answer },
    })),
  };
}

export function serviceFaqItems(service: ServiceRecord, overrides: Record<string, FaqItem[]>, slug: string): FaqItem[] {
  return overrides[slug] ?? [
    faq(`What does ${service.title} include?`, service.description),
    ...(service.bullets ?? []).filter(Boolean).map(bullet => faq(`Can you help with ${bullet}?`, `We can discuss ${bullet} as part of the ${service.title} scope. Share your requirements so we can define the deliverables and timeline.`)),
  ];
}

export function projectFaqItems(project: OverviewProject): FaqItem[] {
  if (Array.isArray(project.overview?.faqs)) return project.overview.faqs;
  if (project.id === selloraDemoProject.id && project.title === selloraDemoProject.title) {
    return (selloraDemoProject.overview?.faqs ?? []).filter(item =>
      (!item.question.includes("How long") || Boolean(project.overview?.duration?.trim())) &&
      (!item.question.includes("Which tools") || Boolean(project.overview?.tools?.trim()))
    ).map(item => {
      if (item.question.includes("How long") && project.overview?.duration) {
        return { ...item, answer: `The project duration was ${project.overview.duration}.` };
      }
      if (item.question.includes("Which tools") && project.overview?.tools) {
        return { ...item, answer: `The project lists ${project.overview.tools} for its design workflow.` };
      }
      return item;
    });
  }
  const name = project.overview?.client?.trim() || project.title;
  const description = project.description.replace(/<[^>]*>/g, " ").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();
  return [
    ...(description ? [faq(`What is the focus of the ${name} project?`, description)] : []),
    ...(project.category ? [faq(`What type of work does ${name} showcase?`, `This case study is categorized as ${project.category}.`)] : []),
    ...(project.overview?.duration?.trim() ? [faq(`How long did the ${name} project take?`, `The project duration was ${project.overview.duration}.`)] : []),
    ...(project.overview?.tools?.trim() ? [faq(`Which tools were used for ${name}?`, `The project used ${project.overview.tools}.`)] : []),
  ];
}
