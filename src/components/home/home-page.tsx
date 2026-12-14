"use client";

import Image from "next/image";
import { Fragment, useEffect, useRef, useState } from "react";
import { HomeNavbar } from "@/components/home/home-navbar";
import { AnimatedLightStroke } from "@/components/home/animated-light-stroke";
import { ProjectGallery } from "@/components/home/project-gallery";
import { IntroSection } from "@/components/home/intro-section";
import { PortfolioOrbit } from "@/components/home/portfolio-orbit";
import dynamic from "next/dynamic";

const ImmersiveMotionCTA = dynamic(() => import("@/components/home/immersive-motion-cta").then((m) => m.ImmersiveMotionCTA), { ssr: false });
import { SignalSubmitButton } from "@/components/home/signal-submit-button";
import { MotionBtn } from "@/components/ui/motion-btn";
import { SiteContentProvider, useSiteContent } from "@/components/home/site-content-provider";
import type { SiteContent } from "@/lib/site-content";
import { serviceSlug } from "@/lib/service-detail-content";

const services = [
  { title: "UI/UX & Product Design", description: "We transform complex ideas into intuitive, user centered digital experiences. From product strategy and UX research to interface design and design systems, we create products that users love and businesses grow with.", bullets: ["Research and discovery", "Interface design", "UX flows and prototypes", "Design systems"] },
  { title: "Web & App Development", description: "We design and engineer high performance websites and scalable web applications tailored to your business needs. From modern marketing websites to sophisticated SaaS platforms, we build digital experiences ready for growth.", bullets: ["SaaS Development", "Mobile App Development", "Web Application Development", "Full-Stack Development"] },
  { title: "Branding & Identity", description: "We create distinctive brand identities that communicate your vision, connect with your audience, and set your business apart. From brand strategy and logo design to complete visual systems, we build brands with purpose.", bullets: ["Logo Design", "Creative Direction", "Brand Guidelines", "Visual Identity"] },
  { title: "Webflow & Framer", description: "Custom Webflow Websites, Webflow Plugin, Framer Prototypes, Framer Material, Framer App, CMS Integration, Rapid Development.", bullets: ["Webflow Development", "CMS & Scalability", "Framer Development", "Customization & Code"] },
];

const why = [
  ["We Understand Before We Build.", "Great products begin with the right questions. We take time to understand your business, users, and challenges before shaping solutions that deliver meaningful value."],
  ["Strategy Comes Before Execution.", "We don't jump straight into design or development. We help clarify your product direction, identify opportunities, and establish a clear path from idea to execution."],
  ["Built Around Your Business Goals.", "Every business has different needs. Whether you're launching a startup, scaling a SaaS product, or transforming an existing platform, we adapt our approach to your goals and stage of growth."],
  ["Every Detail Has a Purpose.", "We combine user centered design with thoughtful engineering. Every feature, interaction, and technical decision is guided by usability, performance, scalability, and business value."],
  ["One Team. From Idea to Launch.", "No disconnected designers, developers, or fragmented workflows. We bring UI/UX design, branding, software development, and AI engineering together under one collaborative team."],
  ["We Build for What's Next.", "Launching is just the beginning. We prioritize maintainable architecture, scalable solutions, and continuous improvement to help your digital products evolve as your business grows."],
];

const faqItems = [
  {
    "question": "What does Codesign Forge do?",
    "answer": [
      "Codesign Forge is a digital product design and development agency helping startups, SaaS companies, and growing businesses create meaningful digital experiences. We bring strategy, design, branding, and engineering together to transform ideas into functional, scalable, and user-friendly digital products.",
      "Our services cover the entire digital product lifecycle, from initial research and product strategy to UI/UX design, branding, website development, and custom software engineering.",
      "For businesses looking to establish or improve their online presence, we design and develop high-performing websites using modern technologies, Webflow, and Framer. For product teams, we work on SaaS platforms, dashboards, web applications, and mobile app experiences.",
      "Whether you need a new digital product, a complete website redesign, or a development partner to bring your designs to life, we help you move from concept to launch with a connected and collaborative approach."
    ]
  },
  {
    "question": "What services can I hire Codesign Forge for?",
    "answer": [
      "Codesign Forge offers end-to-end digital design and development services to help businesses build, improve, and scale their digital products. From creating a distinctive brand identity to designing intuitive user experiences and developing high-performance websites and software, we bring the expertise you need under one roof.",
      "01. Branding & Identity\n• Brand Strategy & Positioning\n• Logo Design & Visual Identity\n• Brand Guidelines\n• Creative Direction\n• Brand Identity Refresh & Rebranding",
      "02. UI/UX & Product Design\n• Product Strategy & UX Research\n• UX Audits & Usability Improvements\n• Website UI/UX Design\n• SaaS & Dashboard Design\n• Web & Mobile App Design\n• Wireframing & Interactive Prototyping\n• Design Systems",
      "03. Web & Software Development\n• Custom Website Development\n• Web Application Development\n• SaaS Product Development\n• Frontend & Backend Development\n• Custom Software Solutions\n• Mobile App Development\n• API Development & Integration\n• Responsive & Performance Optimization",
      "04. Webflow & Framer Development\n• Webflow Website Design & Development\n• Framer Website Design & Development\n• Custom Landing Page Development\n• Responsive Website Implementation\n• CMS Integration & Configuration\n• Website Animations & Interactions\n• Website Redesign & Optimization"
    ]
  },
  {
    "question": "Can you handle both UI/UX design and web development?",
    "answer": [
      "Absolutely. We bring UI/UX design and software development together under one workflow, allowing us to manage your project from the initial concept to the final implementation.",
      "Our process begins with understanding your users, business objectives, and product requirements. We then develop the information architecture, user flows, wireframes, visual designs, and interactive prototypes before moving into development.",
      "By keeping design and engineering connected, we can maintain visual consistency, improve usability, reduce communication gaps, and ensure the final product reflects the original design vision.",
      "Whether you're building a marketing website, SaaS platform, dashboard, or custom web application, we can support both the design and development stages."
    ]
  },
  {
    "question": "Do you work on existing websites and digital products, or only new ones?",
    "answer": [
      "We work on both new projects and existing digital products.",
      "If you're starting from scratch, we can help shape your idea, define the product experience, establish the visual direction, and develop the complete solution.",
      "If you already have a website, SaaS platform, or application, we can evaluate its current experience, identify usability issues, improve the interface, and implement the necessary enhancements.",
      "Our existing-product services include website redesigns, UX audits, interface improvements, design system development, performance optimization, feature development, and platform modernization.",
      "We focus on understanding what's already working, what needs improvement, and how changes can create meaningful value without introducing unnecessary complexity."
    ]
  },
  {
    "question": "Which platforms and technologies do you work with?",
    "answer": [
      "We select technologies based on your project's requirements, functionality, scalability, and long-term maintenance needs. Our design and development toolkit includes:",
      "Design & Prototyping: Figma, FigJam.",
      "Frontend Development: React, Next.js, TypeScript, JavaScript, HTML, CSS, Tailwind CSS.",
      "Backend Development: Node.js, Express.js, Python, Django.",
      "Database & Integration: PostgreSQL, MySQL, MongoDB, REST APIs, GraphQL.",
      "Website Platforms: Webflow and Framer.",
      "Development & Deployment: Git, GitHub, Docker, Vercel, and cloud deployment platforms.",
      "We don't believe in choosing technologies simply because they're popular. Our goal is to select the right tools and architecture for your product, balancing performance, maintainability, flexibility, and future growth."
    ]
  },
  {
    "question": "How does your UI/UX design and web development process work?",
    "answer": [
      "We follow a structured but flexible process that keeps every stage of your project aligned with your business objectives.",
      "01. Discovery & Understanding\nWe learn about your business, target audience, product requirements, competitors, and project goals. This helps us establish a clear direction before design or development begins.",
      "02. Strategy & Planning\nWe define the project scope, information architecture, user journeys, technical requirements, and delivery roadmap to create a shared understanding of the project.",
      "03. UI/UX Design\nWe develop wireframes, visual concepts, responsive interfaces, and interactive prototypes. We refine the experience around usability, accessibility, consistency, and your brand identity.",
      "04. Development & Implementation\nOur developers transform approved designs into functional digital experiences using the most appropriate technologies, frameworks, or website platforms.",
      "05. Testing & Quality Assurance\nWe review functionality, responsiveness, browser compatibility, accessibility, and performance to identify and resolve issues before launch.",
      "06. Launch & Ongoing Support\nWe help prepare your product or website for launch and can continue supporting improvements, maintenance, and future development based on your needs.",
      "Throughout the process, we maintain clear communication and involve you in important decisions and review stages."
    ]
  },
  {
    "question": "How long does a website or UI/UX design project take?",
    "answer": [
      "Project timelines depend on the scope, complexity, required features, and level of customization. As a general planning estimate:",
      "• Landing Pages: 1–2 weeks\n• Business Websites: 2–4 weeks\n• Webflow & Framer Websites: 1–4 weeks\n• UI/UX Design Projects: 2–6 weeks\n• SaaS & Web Applications: 6–12+ weeks\n• Custom Software Development: Depends on technical scope and requirements.",
      "These are indicative estimates, not fixed delivery commitments. A project involving extensive research, complex functionality, integrations, or multiple review stages may require additional time.",
      "Before starting, we discuss your requirements, define the scope, and establish a realistic timeline so everyone understands the expected deliverables and milestones."
    ]
  },
  {
    "question": "What do I need to provide before starting a project with Codesign Forge?",
    "answer": [
      "You don't need to have everything figured out before reaching out. We can help you clarify your idea, define requirements, and establish the right direction. However, having some initial information helps us understand your project more effectively. Depending on your requirements, useful materials include:",
      "• Project Overview: A brief explanation of your business, product, or idea.\n• Business Goals: What you want to achieve through the project.\n• Target Audience: Who will use your website, application, or product.\n• Project Requirements: Desired features, functionality, and deliverables.\n• Brand Assets: Existing logos, brand guidelines, colors, and visual references, if available.\n• Design References: Websites, applications, or design examples you find inspiring.\n• Technical Information: Existing platforms, technologies, integrations, or infrastructure, if applicable.\n• Timeline & Budget: Your preferred launch date and estimated investment range.",
      "Once we understand your needs, we'll discuss the scope, recommend an approach, and outline the next steps."
    ]
  },
  {
    "question": "Can you work with our existing in-house team?",
    "answer": [
      "Yes. We can collaborate with your internal designers, developers, product managers, and other stakeholders.",
      "Depending on your needs, we can take ownership of specific design or development responsibilities, support your existing team with additional expertise, or work together across the entire product lifecycle.",
      "We prioritize clear communication, organized workflows, and well-documented deliverables to make collaboration straightforward.",
      "Our goal is to complement your team's capabilities and help move your project forward without disrupting your existing processes."
    ]
  },
  {
    "question": "Do you offer ongoing website maintenance and product support?",
    "answer": [
      "Yes. We can provide ongoing support depending on your project requirements and the technologies involved.",
      "This may include website updates, bug fixes, performance improvements, content changes, technical maintenance, feature enhancements, and continued UI/UX improvements.",
      "For Webflow and Framer websites, support can include CMS updates, layout adjustments, responsive refinements, and interaction improvements.",
      "For custom software and web applications, we can help maintain functionality, improve existing features, and support future development.",
      "We can discuss the appropriate support arrangement before project completion so you know what is covered and how future improvements can be handled."
    ]
  },
  {
    "question": "How do you approach project pricing?",
    "answer": [
      "Every project is different, so our pricing depends on its scope, complexity, deliverables, technical requirements, and expected timeline.",
      "For example, a landing page requires a different level of planning and execution than a complete SaaS platform or custom web application.",
      "We typically evaluate the project requirements, define the deliverables, and prepare a proposal outlining the scope, estimated timeline, and pricing.",
      "We aim to provide transparent project expectations so you understand what you're investing in and what will be delivered."
    ]
  },
  {
    "question": "How do we get started with Codesign Forge?",
    "answer": [
      "Getting started is simple. Reach out through our contact form and tell us a little about your business, project, and what you're looking to achieve.",
      "We'll review your requirements, arrange an initial conversation if needed, and discuss how our design and development capabilities can support your goals.",
      "From there, we'll establish the project scope, recommend the right approach, and outline the next steps.",
      "Have an idea worth building? Let's make it happen."
    ]
  }
];

function AboutAction({ label }: { label: string }) {
  return <a className="forge-button about-action" href="#contact"><span>{label}</span><svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M13.75 4.5C13.75 7.48733 16.7351 10.7868 21.3027 10.9902L21.75 11V13C16.931 13 13.75 16.4162 13.75 19.5H11.75C11.75 16.9994 13.1355 14.6064 15.3682 13H2.25V11H15.3682C13.1355 9.39361 11.75 7.00061 11.75 4.5H13.75Z" fill="currentColor" /></svg><AnimatedLightStroke /></a>;
}

function HeroAction({ label }: { label: string }) {
  return <a className="forge-button hero-action" href="/booking"><span className="hero-action-label">{label}</span><svg className="hero-action-arrow" width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M13.75 4.5C13.75 7.48733 16.7351 10.7868 21.3027 10.9902L21.75 11V13C16.931 13 13.75 16.4162 13.75 19.5H11.75C11.75 16.9994 13.1355 14.6064 15.3682 13H2.25V11H15.3682C13.1355 9.39361 11.75 7.00061 11.75 4.5H13.75Z" fill="white" /></svg><AnimatedLightStroke /></a>;
}

function caseStudyRevealColor(progress: number) {
  const from = progress < 0.45 ? [212, 212, 216] : [255, 75, 0];
  const to = progress < 0.45 ? [255, 75, 0] : [11, 11, 11];
  const amount = progress < 0.45 ? progress / 0.45 : (progress - 0.45) / 0.55;
  const channels = from.map((channel, index) => Math.round(channel + (to[index] - channel) * amount));
  return `rgb(${channels.join(" ")})`;
}

function CaseStudyHeading({ headline }: { headline: string }) {
  const textRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    const heading = textRef.current;
    const textCharacters = heading?.querySelectorAll<HTMLElement>("[data-case-character]");
    if (!heading || !textCharacters?.length) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    let lastFrame = 0;
    let currentProgress = reducedMotion.matches ? 1 : 0;
    let targetProgress = currentProgress;

    const renderProgress = (sectionProgress: number) => {
      textCharacters.forEach((character, index) => {
        const progress = Math.max(0, Math.min(1, sectionProgress * textCharacters.length - index));
        character.style.color = caseStudyRevealColor(progress);
        character.style.opacity = String(progress);
      });
    };

    const animateReveal = (now: number) => {
      const elapsed = lastFrame ? Math.min(now - lastFrame, 50) : 16;
      lastFrame = now;
      const smoothing = reducedMotion.matches ? 1 : 1 - Math.exp(-elapsed / 85);
      currentProgress += (targetProgress - currentProgress) * smoothing;

      if (Math.abs(targetProgress - currentProgress) < 0.001) {
        currentProgress = targetProgress;
        renderProgress(currentProgress);
        frame = 0;
        lastFrame = 0;
        return;
      }

      renderProgress(currentProgress);
      frame = window.requestAnimationFrame(animateReveal);
    };

    const updateProgress = () => {
      const viewportHeight = window.innerHeight;
      const sectionTop = heading.getBoundingClientRect().top;
      const revealStart = viewportHeight * 0.85;
      const revealRange = viewportHeight * 0.35;
      const rawProgress = reducedMotion.matches
        ? 1
        : Math.max(0, Math.min(1, (revealStart - sectionTop) / revealRange));
      targetProgress = rawProgress * rawProgress * (3 - 2 * rawProgress);
      if (!frame) frame = window.requestAnimationFrame(animateReveal);
    };

    renderProgress(currentProgress);
    updateProgress();
    window.addEventListener("scroll", updateProgress, { passive: true });
    window.addEventListener("resize", updateProgress);
    reducedMotion.addEventListener("change", updateProgress);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("scroll", updateProgress);
      window.removeEventListener("resize", updateProgress);
      reducedMotion.removeEventListener("change", updateProgress);
    };
  }, []);

  const headlineCharacters = Array.from(headline);
  return (
    <h2 ref={textRef} aria-label={headline}>
      {headlineCharacters.map((character, index) => (
        <span aria-hidden="true" data-case-character key={`${character}-${index}`}>
          {character}
        </span>
      ))}
    </h2>
  );
}

const caseStudies = [
  {
    category: "Product Design",
    title: "SiteAssist - AI Powered Agents for Smarter Business Automation.",
    tags: ["SiteAssist", "AI / SAAS"],
    results: ["Intelligent AI-powered assistance", "Streamlined business workflows", "Enhanced customer support", "Secure, scalable AI integration"],
    image: "fae0a.webp",
  },
  {
    category: "SaaS Platform",
    title: "Taskflow - Smarter Task & Workflow Management.",
    tags: ["Taskflow", "Productivity"],
    results: ["Intuitive and user-friendly interface", "Streamlined task and project management", "Smarter task prioritization and organization", "Improved workflow visibility and productivity"],
    image: "d0e6c.webp",
  },
  {
    category: "AI and Robotics",
    title: "Matrix-3 - Next Generation Humanoid Robotics & AI.",
    tags: ["Matrix 3", "Landing Page"],
    results: ["Biomimetic Skin & Tactile Perception", "Vision Language Model Integration", "Natural Human Robot Overview", "Autonomous Physical Intelligence"],
    image: "37090.webp",
  },
];

function CaseStudiesSection() {
  const content = useSiteContent();
  return (
    <section className="case-studies section-wrap" id="case-studies">
      <div className="case-head">
        <div className="case-intro">
          <div className="case-eyebrow"><span aria-hidden="true" />{content.caseStudies.eyebrow}</div>
          <CaseStudyHeading headline={content.caseStudies.headline} />
        </div>
      </div>
      <div className="case-project-list">
        {content.caseStudies.items.map((project) => (
          <article className="case-card" key={project.title}>
            <div className="case-visual">
              <Image src={project.image} alt={`${project.category} case study`} width={584} height={384} />
            </div>
            <div className="case-copy">
              <div className="case-copy-top">
                <div className="case-category"><span aria-hidden="true" />{project.category}</div>
                <h3>{project.title}</h3>
                <div className="tags">{project.tags.map((tag) => <span key={tag}>{tag}</span>)}</div>
              </div>
              <div className="case-results">
                <p className="results-label">{content.caseStudies.resultsLabel}</p>
                <ul>{project.results.map((result) => <li key={result}>{result}</li>)}</ul>
              </div>
              <MotionBtn href={project.link?.trim() || "/projects"} {...(project.link?.trim().startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})} className="case-explore-motion">
                {content.caseStudies.action}<Image src="/assets/case-studies/1e04d.svg" alt="" width={24} height={24} />
              </MotionBtn>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

const whyCardColors = ["#BAE5FF", "#E1FFB9", "#FFCD51", "#FFB4B3", "#BEB3FF", "#FFE4B3"];

function renderHeroHeadline(heading: string, emphasis: string[]) {
  if (!emphasis.length) return heading;
  const pattern = new RegExp(`(${emphasis.map((item) => item.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).sort((a, b) => b.length - a.length).join("|")})`, "gi");
  return heading.split(pattern).map((part, index) => emphasis.some((item) => item.toLowerCase() === part.toLowerCase()) ? <em key={`${part}-${index}`}>{part}</em> : part);
}

function WhyIcon({ index, color }: { index: number; color: string }) {
  const common = { fill: "none", stroke: color, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, strokeWidth: 1.5 };
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true" {...common}>
      {index === 0 && <><path d="M9 18h6m-5 3h4m-5.5-6.2A7 7 0 1 1 15.5 15c-.7.6-1.2 1.4-1.4 2.2H9.9c-.2-.8-.7-1.6-1.4-2.4Z"/><path d="M10 8a2.5 2.5 0 0 1 3.5-1.2"/></>}
      {index === 1 && <><path d="M12 3v18M3 12h18"/><circle cx="6" cy="17" r="2"/><path d="m17 4 3 3m0-3-3 3"/></>}
      {index === 2 && <><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/><path d="M12 12 19 5m-4 0h4v4"/></>}
      {index === 3 && <><path d="M5 4v6h6M19 20v-6h-6M5 10l5-5m9 9-5 5"/><path d="M14 4h5v5M5 15v5h5"/></>}
      {index === 4 && <><path d="M12 3v5m0 8v5M3 12h5m8 0h5M6 6l3 3m6 6 3 3M18 6l-3 3m-6 6-3 3"/><circle cx="12" cy="12" r="3"/></>}
      {index === 5 && <><path d="M4 17 10 11l4 3 6-7"/><path d="M14 7h6v6"/></>}
    </svg>
  );
}

export function WhyChooseUsSection({ contentOverride }: { contentOverride?: SiteContent["why"] } = {}) {
  const content = useSiteContent();
  const whyContent = contentOverride ?? content.why;
  const stageRef = useRef<HTMLDivElement>(null);
  const cardsViewportRef = useRef<HTMLDivElement>(null);
  const cardsTrackRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const stage = stageRef.current;
    const cardsViewport = cardsViewportRef.current;
    const cardsTrack = cardsTrackRef.current;
    if (!stage || !cardsViewport || !cardsTrack) return;

    const mobile = window.matchMedia("(max-width: 760px)");
    let frame = 0;

    const updateTrackPosition = () => {
      cancelAnimationFrame(frame);
      frame = window.requestAnimationFrame(() => {
        if (mobile.matches) {
          cardsTrack.style.transform = "";
          return;
        }

        const maxDistance = Math.max(0, cardsTrack.scrollHeight - cardsViewport.clientHeight);
        const stageScrollDistance = Math.max(1, stage.offsetHeight - window.innerHeight);
        const progress = Math.max(0, Math.min(1, -stage.getBoundingClientRect().top / stageScrollDistance));
        cardsTrack.style.transform = `translate3d(0, ${-maxDistance * progress}px, 0)`;
      });
    };

    updateTrackPosition();
    window.addEventListener("scroll", updateTrackPosition, { passive: true });
    window.addEventListener("resize", updateTrackPosition);
    mobile.addEventListener("change", updateTrackPosition);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", updateTrackPosition);
      window.removeEventListener("resize", updateTrackPosition);
      mobile.removeEventListener("change", updateTrackPosition);
    };
  }, []);

  return (
    <div className="why-scroll-stage" ref={stageRef}>
      <section className="why-section" id="why-choose-us">
        <div className="why-layout">
          <div className="why-content">
            <div className="why-copy">
              <div className="why-label"><span aria-hidden="true" />{whyContent.eyebrow}</div>
              <h2>{whyContent.heading}</h2>
              <p>{whyContent.description}</p>
            </div>
            <a className="why-action" href="#contact">
              <span>{whyContent.action}</span>
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M13.75 4.5C13.75 7.48733 16.7351 10.7868 21.3027 10.9902L21.75 11V13C16.931 13 13.75 16.4162 13.75 19.5H11.75C11.75 16.9994 13.1355 14.6064 15.3682 13H2.25V11H15.3682C13.1355 9.39361 11.75 7.00061 11.75 4.5H13.75Z" fill="currentColor" /></svg>
            </a>
          </div>
          <div className="why-cards" ref={cardsViewportRef} role="region" aria-label="Why choose Codesign Forge" tabIndex={0}>
            <div className="why-cards-track" ref={cardsTrackRef}>
              {whyContent.cards.map(({ title, description }, index) => (
                <article className="why-feature" style={{ backgroundColor: whyCardColors[index] }} key={title}>
                  <div className="why-feature-content">
                    <div className="why-feature-icon"><WhyIcon index={index} color={whyCardColors[index]} /></div>
                    <div className="why-feature-text">
                      <h3>{title}</h3>
                      <p>{description}</p>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

const testimonials = [
  {
    quote: <><span>&quot;Working with Codesign Forge</span><em> was smooth and efficient. </em><span>They understood our vision</span><em> and </em><span>delivered exactly</span><em> what we needed.&quot;</em></>,
    name: "Rohidul Islam",
    role: "Founder",
    company: "siteassist",
    companyClass: "siteassist",
    image: "c39de.png",
  },
  {
    quote: <><em>&quot;They </em><span>quickly understood our requirements</span><em> and turned our ideas into a practical solution. </em><span>Highly recommended!</span><em>&quot;</em></>,
    name: "Arbaz Khan",
    role: "Founder",
    company: "Khantrast",
    companyClass: "khantrast",
    image: "50690.png",
  },
  {
    quote: <><em>&quot;</em><span>Codesign Forge</span><em> delivered an excellent experience with </em><span>seamless communication</span><em>, thoughtful collaboration, and </em><span>outstanding attention to detail.&quot;</span></>,
    name: "RaShaun Brown",
    role: "Co-Founder",
    company: "Screen Skinz",
    companyClass: "screenskinz",
    image: "510e2.png",
  },
  {
    quote: <><em>&quot;From the initial discussion to final delivery, </em><span>everything was handled professionally. </span><em>Looking forward to </em><span>working together again.&quot;</span></>,
    name: "Piotr Czernik",
    role: "Founder",
    company: "spawndrop",
    companyClass: "spawndrop",
    image: "46a9a.png",
  },
];

export function TestimonialsSection({ contentOverride }: { contentOverride?: SiteContent["testimonials"] } = {}) {
  const content = useSiteContent();
  const testimonialsContent = contentOverride ?? content.testimonials;
  const stageRef = useRef<HTMLDivElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const quotesRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const stage = stageRef.current;
    const viewport = viewportRef.current;
    const track = trackRef.current;
    if (!stage || !viewport || !track) return;

    const mobile = window.matchMedia("(max-width: 760px)");
    let frame = 0;
    const updatePosition = () => {
      cancelAnimationFrame(frame);
      frame = window.requestAnimationFrame(() => {
        if (mobile.matches) {
          track.style.transform = "";
          stage.style.height = "";
          return;
        }
        const distance = Math.max(0, track.scrollWidth - viewport.clientWidth);
        const pinDistance = Math.max(1, stage.offsetHeight - viewport.offsetHeight);
        const progress = Math.min(1, Math.max(0, -stage.getBoundingClientRect().top / pinDistance));
        track.style.transform = `translate3d(${-distance * progress}px, 0, 0)`;
        stage.style.height = `${viewport.offsetHeight + distance}px`;
      });
    };

    updatePosition();
    window.addEventListener("scroll", updatePosition, { passive: true });
    window.addEventListener("resize", updatePosition);
    mobile.addEventListener("change", updatePosition);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", updatePosition);
      window.removeEventListener("resize", updatePosition);
      mobile.removeEventListener("change", updatePosition);
    };
  }, []);

  const scrollCards = (direction: -1 | 1) => {
    const quotes = quotesRef.current;
    if (window.matchMedia("(max-width: 760px)").matches && quotes) {
      quotes.scrollBy({ left: direction * quotes.clientWidth * 0.82, behavior: "smooth" });
      return;
    }
    const stage = stageRef.current;
    const viewport = viewportRef.current;
    if (!stage || !viewport) return;
    const distance = Math.max(0, (trackRef.current?.scrollWidth ?? 0) - viewport.clientWidth);
    const pinDistance = Math.max(1, stage.offsetHeight - viewport.offsetHeight);
    const progress = Math.min(1, Math.max(0, -stage.getBoundingClientRect().top / pinDistance));
    const cardStep = viewport.clientWidth < 760 ? viewport.clientWidth * 0.82 : 416;
    const nextProgress = Math.min(1, Math.max(0, (progress * distance + cardStep * direction) / Math.max(distance, 1)));
    window.scrollTo({ top: window.scrollY + (nextProgress - progress) * pinDistance, behavior: "smooth" });
  };

  return (
    <div className="testimonials-scroll-stage" ref={stageRef}>
      <section className="testimonials" aria-labelledby="testimonials-heading">
        <div className="testimonials-content" ref={viewportRef}>
          <header className="testimonial-header">
            <h2 id="testimonials-heading">{testimonialsContent.heading}</h2>
            <div className="testimonial-controls">
              <button type="button" aria-label="Previous testimonial" onClick={() => scrollCards(-1)}><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M12.5 5s-5 3.68-5 5 5 5 5 5" /></svg></button>
              <button type="button" aria-label="Next testimonial" onClick={() => scrollCards(1)}><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M7.5 5s5 3.68 5 5-5 5-5 5" /></svg></button>
            </div>
          </header>
          <div className="testimonial-viewport" aria-label="Client testimonials">
            <div className="testimonial-track" ref={trackRef}>
              <article className="rating-card">
                <div className="rating-details">
                  <div className="rating-value"><strong>{testimonialsContent.rating}</strong><span className="rating-stars" aria-label={`Rated ${testimonialsContent.rating} out of 5`}>★★★★★</span></div>
                  <p>{testimonialsContent.reviewCountLabel}</p>
                </div>
                <div className="rating-platforms" aria-label="Fiverr, Upwork, 99designs, and Freelancer">
                  <div className="rating-platforms-desktop">
                    <Image src="/assets/testimonials/49b7a.svg" alt="Fiverr" width={67} height={20} />
                    <Image src="/assets/testimonials/71050.svg" alt="Upwork" width={66} height={20} />
                    <Image src="/assets/testimonials/30f84.svg" alt="99designs" width={84} height={20} />
                    <Image src="/assets/testimonials/316ac.svg" alt="Freelancer" width={82} height={20} />
                  </div>
                  <div className="rating-platforms-mobile" aria-hidden="true">
                    <Image src="/assets/testimonials/71050.svg" alt="" width={66} height={20} />
                    <Image src="/assets/testimonials/49b7a.svg" alt="" width={67} height={20} />
                    <Image src="/assets/testimonials/30f84.svg" alt="" width={84} height={20} />
                    <Image src="/assets/testimonials/316ac.svg" alt="" width={82} height={20} />
                  </div>
                </div>
              </article>
              <div className="testimonial-quotes" ref={quotesRef}>
              {testimonialsContent.reviews.map((testimonial) => (
                <article className="quote-card" key={testimonial.name}>
                  <div className="testimonial-content">
                    <div className={`testimonial-company testimonial-company-${testimonial.companyClass}`} aria-label={testimonial.company}>
                      {testimonial.companyClass === "siteassist" ? <><Image src="/assets/testimonials/babbb.svg" alt="" width={21} height={21} /><span>{testimonial.company}</span></> : null}
                      {testimonial.companyClass === "khantrast" ? <span>{testimonial.company}</span> : null}
                      {testimonial.companyClass === "screenskinz" ? <Image src="/assets/trusted/a1a6d.png" alt={testimonial.company} width={96} height={22} /> : null}
                      {testimonial.companyClass === "spawndrop" ? <><Image src="/assets/testimonials/7355a.svg" alt="" width={15} height={16} /><span>{testimonial.company}</span></> : null}
                    </div>
                    <div className="testimonial-body">
                      <div className="testimonial-rating"><span aria-label="5 out of 5 stars">★★★★★</span><b>5.0 <sup>/ 5</sup></b></div>
                      <blockquote>{testimonial.quote}</blockquote>
                    </div>
                  </div>
                  <footer>
                    <Image src={testimonial.image} alt="" width={48} height={48} />
                    <span><strong>{testimonial.name}</strong><small>{testimonial.role}</small></span>
                  </footer>
                </article>
              ))}
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

const faqImportantPhrases = [
  "digital product design and development",
  "strategy, design, branding, and engineering",
  "entire digital product lifecycle",
  "UI/UX design and software development",
  "new projects and existing digital products",
  "website redesigns",
  "UX audits",
  "design system development",
  "performance optimization",
  "Webflow and Framer",
  "project scope",
  "target audience",
  "technical requirements",
  "clear communication",
  "ongoing support",
];

function renderFaqAnswerLine(line: string, key: string, importantPhrases: string[]) {
  if (/^\d{2}\.\s/.test(line)) return <strong key={key}>{line}</strong>;

  const bulletLabel = line.match(/^(•\s*[^:]+:)(.*)$/);
  const categoryLabel = line.match(/^([^:]{2,36}:)(.*)$/);
  const labeledLine = bulletLabel ?? categoryLabel;
  if (labeledLine) return <Fragment key={key}><strong>{labeledLine[1]}</strong>{labeledLine[2]}</Fragment>;

  if (!importantPhrases.length) return line;
  const pattern = new RegExp(`(${importantPhrases.map((phrase) => phrase.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).sort((a, b) => b.length - a.length).join("|")})`, "gi");
  return line.split(pattern).map((part, index) => importantPhrases.some((phrase) => phrase.toLowerCase() === part.toLowerCase())
    ? <strong key={`${key}-${index}`}>{part}</strong>
    : <Fragment key={`${key}-${index}`}>{part}</Fragment>);
}

export function Accordion() {
  const content = useSiteContent();
  const [active, setActive] = useState(0);
  const [showAll, setShowAll] = useState(false);
  const visibleItems = showAll ? content.faq.items : content.faq.items.slice(0, 5);
  return <div className="faq-accordion">
    <div className="faq-list">{visibleItems.map(({ question, answer }, i) => {
    const open = i === active;
    return <div className={`accordion-row ${open ? "is-open" : ""}`} key={question}>
      <button type="button" aria-expanded={open} aria-controls={`panel-faq-${i}`} onClick={() => setActive(open ? -1 : i)}>
        <span>{question}</span><span className="accordion-symbol" aria-hidden="true">{open ? "−" : "+"}</span>
      </button>
      <div className="accordion-panel" id={`panel-faq-${i}`} hidden={!open}>
        {answer.map((paragraph) => <p key={paragraph}>{paragraph.split("\n").map((line, lineIndex) => <Fragment key={`${lineIndex}-${line}`}>{lineIndex > 0 && <br />}{renderFaqAnswerLine(line, `${i}-${lineIndex}`, content.faq.importantPhrases)}</Fragment>)}</p>)}
      </div>
    </div>;
    })}</div>
    {content.faq.items.length > 5 && <button className="faq-more" type="button" aria-expanded={showAll} onClick={() => setShowAll(!showAll)}>
      <span>{showAll ? content.faq.showLess : content.faq.showMore}</span><span aria-hidden="true">{showAll ? "−" : "+"}</span>
    </button>}
  </div>;
}

function ServiceAccordion({ active: activeProp, onActiveChange }: { active?: number; onActiveChange?: (index: number) => void } = {}) {
  const content = useSiteContent();
  const [internalActive, setInternalActive] = useState(0);
  const active = activeProp ?? internalActive;
  const setActive = (index: number) => { onActiveChange?.(index); if (activeProp === undefined) setInternalActive(index); };
  return <div className="service-accordion" aria-label="Our services">
    {content.services.items.map((service, index) => {
      const open = active === index;
      return <article className={`service-accordion-item${open ? " is-expanded" : ""}`} key={service.title}>
        <div className="service-accordion-row">
          <span className="service-accordion-index">0{index + 1}</span>
          <div className="service-accordion-content">
            <button className="service-accordion-toggle" type="button" aria-expanded={open} aria-controls={`service-details-${index}`} onClick={() => setActive(open ? -1 : index)}>
              <span>{service.title}</span>
              <svg className="service-accordion-icon" viewBox="0 0 32 32" aria-hidden="true">
                <rect x=".67" y=".67" width="30.66" height="30.66" rx="15.33" />
                {open ? <path d="m10.34 10.34 11.32 11.32M21.66 10.34 10.34 21.66" /> : <path d="M16 8v16M24 16H8" />}
              </svg>
            </button>
            <div className="service-accordion-details" id={`service-details-${index}`} aria-hidden={!open} inert={!open}>
              <p>{service.description}</p>
              <ul>{service.bullets.map((bullet) => <li key={bullet}><span aria-hidden="true" />{bullet}</li>)}</ul>
              <a href={`/services/${serviceSlug(service.title)}`}>{content.services.itemAction} <span aria-hidden="true">↗</span></a>
            </div>
          </div>
        </div>
      </article>;
    })}
  </div>;
}

const projectSteps = [
  ["Weeks 1–2", "Discover", "Workshops, interviews and a teardown of what you have. You get a written plan and a fixed quote."],
  ["Weeks 3–6", "Design", "Flows first, then the interface, in weekly reviews. Every screen comes from one shared design system."],
  ["Weeks 6–12", "Build", "Production code from week six, on a staging link you can open every Friday."],
  ["Week 12 onward", "Launch and stay", "We launch with you, watch the numbers and stay on a monthly retainer if you want us to."],
];

function LazyVisible({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || visible) return;
    const io = new IntersectionObserver((entries) => {
      if (entries[0]?.isIntersecting) { setVisible(true); io.disconnect(); }
    }, { rootMargin: "900px" });
    io.observe(el);
    return () => io.disconnect();
  }, [visible]);
  return <div ref={ref}>{visible ? children : null}</div>;
}

function ServicesOverview() {
  const content = useSiteContent();
  const [active, setActive] = useState(0);
  const [imageIndex, setImageIndex] = useState(0);
  const items = content.services.items;
  const activeItem = items[Math.min(imageIndex, Math.max(items.length - 1, 0))];
  const pageItem = content.servicePage?.services?.items?.find((item) => item.title === activeItem?.title);
  const imageSrc = activeItem?.imageSrc || pageItem?.imageSrc || content.services.image;
  const imageAlt = activeItem?.imageAlt || pageItem?.imageAlt || `${activeItem?.title ?? "Service"} project preview`;
  return <section className="services-section" id="services">
    <div className="services-inner">
      <div className="services-feature">
        <div className="services-feature-intro">
          <div className="services-feature-copy">
            <h2>{content.services.heading}</h2>
            <p>{content.services.description}</p>
          </div>
          <div className="service-image"><Image key={imageSrc} src={imageSrc} alt={imageAlt} width={960} height={1110} /></div>
        </div>
        <ServiceAccordion active={active} onActiveChange={(index) => { setActive(index); if (index >= 0) setImageIndex(index); }} />
      </div>
      <div className="project-process">
        <div className="project-process-header">
          <h2>{content.process.heading}</h2>
          <p>{content.process.description}</p>
        </div>
        <div className="project-process-timeline">
          {content.process.steps.map(({ timeframe, title, description }) => <article className="project-process-step" key={title}>
            <div><span>{timeframe}</span><h3>{title}</h3></div>
            <p>{description}</p>
          </article>)}
        </div>
      </div>
    </div>
  </section>;
}

export function ContactForm({ contentOverride, hideSubject = false }: { contentOverride?: SiteContent["contact"]; hideSubject?: boolean } = {}) {
  const content = useSiteContent();
  const contactContent = contentOverride || content.contact;
  const [ref, setRef] = useState("Google"), [budget, setBudget] = useState("Not Sure");
  const [status, setStatus] = useState<{ kind: "success" | "error"; message: string } | null>(null);
  const [isSending, setIsSending] = useState(false);
  const turnstileSiteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
  const captchaBoxRef = useRef<HTMLDivElement>(null);
  const captchaTokenRef = useRef("");
  const captchaWidgetRef = useRef<string | undefined>(undefined);
  useEffect(() => {
    if (!turnstileSiteKey || !captchaBoxRef.current) return;
    type Turnstile = { render: (el: HTMLElement, opts: Record<string, unknown>) => string; reset: (id?: string) => void; remove: (id?: string) => void };
    const getTurnstile = () => (window as unknown as { turnstile?: Turnstile }).turnstile;
    const render = () => {
      const turnstile = getTurnstile();
      if (!turnstile || !captchaBoxRef.current || captchaWidgetRef.current) return;
      captchaWidgetRef.current = turnstile.render(captchaBoxRef.current, {
        sitekey: turnstileSiteKey,
        callback: (token: string) => { captchaTokenRef.current = token; },
        "expired-callback": () => { captchaTokenRef.current = ""; },
        "error-callback": () => { captchaTokenRef.current = ""; },
      });
    };
    if (getTurnstile()) { render(); return; }
    const script = document.createElement("script");
    script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
    script.async = true;
    // CSP nonce (set by middleware) so the dynamically-created script is allowed.
    const nonce = document.querySelector('script[nonce]')?.getAttribute("nonce");
    if (nonce) script.setAttribute("nonce", nonce);
    script.onload = render;
    document.head.appendChild(script);
    return () => { script.remove(); };
  }, [turnstileSiteKey]);
  const choices = (values: string[], active: string, set: (v: string) => void) => <div className="pills">{values.map((value) => <button type="button" className={active === value ? "selected" : ""} aria-pressed={active === value} onClick={() => set(value)} key={value}>{value}</button>)}</div>;
  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSending) return;

    const form = event.currentTarget;
    const values = new FormData(form);
    setIsSending(true);
    setStatus(null);
    try {
      const result = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: values.get("name"),
          email: values.get("email"),
          source: ref,
          subject: hideSubject ? "New project inquiry" : values.get("subject"),
          project: values.get("project"),
          budget,
          companySiteCheck: values.get("companySiteCheck"),
          captchaToken: captchaTokenRef.current,
        }),
      });
      const data = await result.json() as { success?: boolean; message?: string };
      if (!result.ok || !data.success) throw new Error(data.message || "We couldn't send your message. Please try again.");
      form.reset();
      captchaTokenRef.current = "";
      (window as unknown as { turnstile?: { reset: (id?: string) => void } }).turnstile?.reset(captchaWidgetRef.current);
      setRef("Google");
      setBudget("Not Sure");
      setStatus({ kind: "success", message: data.message || "Thanks, your message has been sent." });
    } catch (error) {
      setStatus({ kind: "error", message: error instanceof Error ? error.message : "We couldn't send your message. Please try again or email us directly." });
    } finally {
      setIsSending(false);
    }
  };
  return <form className="contact-form" onSubmit={submit}>
    <div className="contact-form-fields">
      <label className="contact-form-honeypot" aria-hidden="true">Leave this field empty<input name="companySiteCheck" tabIndex={-1} autoComplete="off" /></label>
      <div className="form-pair">
      <label>{contactContent.form.nameLabel}<input required name="name" autoComplete="name" placeholder={contactContent.form.namePlaceholder} /></label>
        <label>{contactContent.form.emailLabel}<input required name="email" type="email" autoComplete="email" placeholder={contactContent.form.emailPlaceholder} /></label>
      </div>
      <fieldset><legend>{contactContent.form.sourceLabel}</legend>{choices(contactContent.form.sourceOptions, ref, setRef)}</fieldset>
      {!hideSubject && <label>{contactContent.form.subjectLabel}<input required name="subject" maxLength={180} placeholder={contactContent.form.subjectPlaceholder} /></label>}
      <label>{contactContent.form.projectLabel}<textarea required name="project" placeholder={contactContent.form.projectPlaceholder} /></label>
      <fieldset><legend>{contactContent.form.budgetLabel}</legend>{choices(contactContent.form.budgetOptions, budget, setBudget)}</fieldset>
      {turnstileSiteKey && <div ref={captchaBoxRef} className="turnstile-box" />}
    </div>
    <div className="form-bottom">
      <SignalSubmitButton sent={status?.kind === "success"} label={isSending ? "Sending..." : contactContent.form.submitLabel} sentLabel={contactContent.form.sentLabel} disabled={isSending} />
      <a className="contact-booking" href="/booking"><span>{contactContent.email}</span><strong>{contactContent.booking}</strong></a>
    </div>
    {status && <p className={`contact-form-status is-${status.kind}`} role={status.kind === "error" ? "alert" : "status"}>{status.message}</p>}
  </form>;
}

function HomePageContent() {
  const content = useSiteContent();
  const [copyStatus, setCopyStatus] = useState("");
  const trustedLogoTrackRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const track = trustedLogoTrackRef.current;
    const viewport = track?.parentElement;
    if (!track || !viewport) return;

    let frame = 0;
    const updateLogoVisibility = () => {
      const clip = viewport.getBoundingClientRect();
      track.querySelectorAll<HTMLElement>(".trusted-logo-set > *").forEach((logo) => {
        const bounds = logo.getBoundingClientRect();
        const visible = Math.max(0, Math.min(bounds.right, clip.right) - Math.max(bounds.left, clip.left));
        const ratio = bounds.width ? Math.min(1, visible / bounds.width) : 0;
        logo.style.opacity = ratio >= 0.995 ? "1" : String(ratio);
      });
      frame = window.requestAnimationFrame(updateLogoVisibility);
    };

    const mobile = window.matchMedia("(max-width: 760px)");
    const start = () => {
      window.cancelAnimationFrame(frame);
      if (mobile.matches) frame = window.requestAnimationFrame(updateLogoVisibility);
      else track.querySelectorAll<HTMLElement>(".trusted-logo-set > *").forEach((logo) => (logo.style.opacity = ""));
    };

    start();
    mobile.addEventListener("change", start);
    return () => {
      window.cancelAnimationFrame(frame);
      mobile.removeEventListener("change", start);
    };
  }, []);

  const copyContact = async (value: string) => {
    await navigator.clipboard?.writeText(value);
    setCopyStatus(value);
    window.setTimeout(() => setCopyStatus(""), 1800);
  };
  const partnerLogoItems = () => content.trusted.logos.map((logo) => {
    if (logo.kind === "text") return <b className="partner-name" key={logo.name}>{logo.name}</b>;
    if (logo.kind === "image") return <Image src={logo.src} alt={logo.alt || logo.name} width={176} height={40} key={logo.name} />;
    if (logo.name.toLowerCase() === "aarsis") return <div className="partner-logo partner-logo-aarsis" key={logo.name}>
      <span className="aarsis-symbol" aria-hidden="true"><Image src={logo.src} alt="" width={37.362} height={39.98} /><svg width="26" height="25" viewBox="0 0 26 25" fill="none" aria-hidden="true"><path d="M25.166 24.556H18.68V10.612C18.68 6.666 15.305 3.455 11.156 3.455C7.00701 3.455 3.632 6.666 3.632 10.612H0C0 4.76 5.00501 0 11.157 0C17.309 0 22.313 4.761 22.313 10.612V21.101H25.167V24.556ZM14.269 13.943C14.269 15.579 12.875 16.904 11.156 16.904C9.43701 16.904 8.04301 15.578 8.04301 13.943C8.04301 12.308 9.43701 10.982 11.156 10.982C12.875 10.982 14.269 12.308 14.269 13.943Z" fill="#0B0B0B" /></svg></span><b>{logo.name}</b>
    </div>;
    if (logo.name.toLowerCase() === "spawndrop") return <div className="partner-logo partner-logo-spawndrop" key={logo.name}>{"icon" in logo && logo.icon && <Image src={logo.icon} alt="" width={35.4317} height={38.3502} />}<Image src={logo.src} alt={logo.alt || logo.name} width={186.608} height={32.6186} /></div>;
    return <div className="partner-logo" key={logo.name}><Image src={logo.src} alt="" width={40} height={40} /><b>{logo.name}</b></div>;
  });
  const partnerLogoSet = (duplicate = false) => <div className="trusted-logo-set" aria-hidden={duplicate || undefined}>{partnerLogoItems()}</div>;
  return <>
    <main className="home-page">
    <section className="home-hero" id="home">
      <div className="hero-glow" aria-hidden="true" /><div className="reeded-glass" aria-hidden="true">{Array.from({ length: 36 }, (_, index) => <div className="reeded-glass-pane" key={index} />)}</div>
      <div className="hero-copy">
        <div className="hero-content">
          <div className="hero-heading-group">
            <div className="hero-pill"><Image src="/assets/hero/e4bce.svg" alt="" width={8} height={8} />{content.hero.badge}</div>
            <h1>{renderHeroHeadline(content.hero.heading, content.hero.headingEmphasis)}</h1>
          </div>
          <div className="hero-details">
            <p>{content.hero.description}</p>
            <HeroAction label={content.hero.action} />
          </div>
        </div>
      </div>
      <ProjectGallery />
      <div className="role-badge role-left"><Image className="role-pointer" src="/assets/hero/mobile-role-developer.svg" alt="" width={39} height={42}/><div className="role-label"><b>{content.hero.developerLabel}</b></div></div><div className="role-badge role-right"><Image className="role-pointer" src="/assets/hero/mobile-role-designer.svg" alt="" width={30} height={32}/><b>{content.hero.designerLabel}</b></div>
    </section>

    <section className="trusted">
      <div className="trusted-container">
        <p>{content.trusted.label}</p>
        <div className="trusted-logos trusted-logos-desktop" aria-label="Trusted companies">{partnerLogoItems()}</div>
        <div className="trusted-logos trusted-logos-mobile" aria-label="Trusted companies">
          <div className="trusted-logo-track" ref={trustedLogoTrackRef}>{partnerLogoSet()} {partnerLogoSet(true)}</div>
        </div>
      </div>
    </section>

    <IntroSection />

    <PortfolioOrbit />

    <ServicesOverview />

    <LazyVisible><ImmersiveMotionCTA /></LazyVisible>

    <section className="video-section"><h2>{content.video.title}</h2>{content.video.src ? <video className="intro-video-player" src={content.video.src} controls playsInline preload="metadata" aria-label={content.video.playLabel} /> : <button aria-label={content.video.playLabel} className="play-button" type="button">▶</button>}</section>

    <section className="about-section" id="about" aria-labelledby="about-heading">
      <div className="section-wrap about-grid">
        <header className="about-heading">
          <span className="about-category"><svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true"><rect width="12" height="12" fill="#DC532C" /></svg><span>{content.about.eyebrow}</span></span>
          <h2 id="about-heading">{content.about.heading}</h2>
        </header>
        <div className="about-small"><Image src={content.about.smallImage} alt={content.about.smallImageAlt} width={480} height={440} /></div>
        <div className="about-body">
          {content.about.paragraphs.map((paragraph, index) => <p key={`${index}-${paragraph}`}>{paragraph}</p>)}
          <AboutAction label={content.about.button} />
        </div>
        <div className="about-large"><Image src={content.about.largeImage} alt={content.about.largeImageAlt} width={760} height={800} /></div>
      </div>
    </section>

    <CaseStudiesSection />

    <WhyChooseUsSection />

    <TestimonialsSection />

    <section className="faq-section" id="faq"><div className="faq-wrap"><h2>{content.faq.heading}</h2><Accordion /></div></section>

    <section className="contact-section" id="contact"><div className="contact-grid"><div className="contact-copy"><div className="contact-intro"><h2>{content.contact.heading}</h2><p>{content.contact.description}</p></div><div className="contact-details"><button type="button" onClick={() => void copyContact(content.contact.email)}><span className="contact-detail-content"><span className="contact-email-icon"><Image src="/assets/contact/f0a1f.svg" alt="" width={10} height={10}/></span><span className="contact-detail-value">{content.contact.email}</span></span><Image src="/assets/contact/11f23.svg" alt="Copy email" width={16} height={16}/></button><button type="button" onClick={() => void copyContact(content.contact.phone)}><span className="contact-detail-content"><Image src="/assets/contact/555d1.png" alt="" width={16} height={16}/><span className="contact-detail-value">{content.contact.phone}</span></span><Image src="/assets/contact/11f23.svg" alt="Copy phone number" width={16} height={16}/></button></div>{copyStatus && <span className="copy-toast" role="status">Copied</span>}</div><ContactForm /></div></section>
    <footer className="home-footer figma-footer" id="more" aria-label="Site footer">
      <div className="footer-backdrop" aria-hidden="true">
        <div className="footer-gradient-frame">
          <Image className="footer-gradient-asset" src="/assets/footer/322cd.svg" alt="" width={3375} height={4494} />
        </div>
      </div>
      <div className="footer-reeded-glass" aria-hidden="true">{Array.from({ length: 35 }, (_, index) => <span key={index} />)}</div>
      <div className="footer-inner">
        <div className="footer-information">
          <div className="footer-navigation">
            <div className="footer-branding">
              <div className="footer-company">
                <a className="footer-logo" href="#home"><Image src={content.footer.brandMark} alt="" width={46} height={46} /><span>{content.footer.brand}</span></a>
                <p>{content.footer.description}</p>
              </div>
              <div className="footer-social-block">
                <h2>{content.footer.followLabel}</h2>
                <div className="footer-social">{content.footer.socials.map(({ src, label, href }) => <a href={href} aria-label={label} key={label}><Image src={src} alt="" width={24} height={24} /></a>)}</div>
              </div>
            </div>
            <nav className="footer-links" aria-label="Footer navigation">
              {content.footer.groups.map((group) => <div className="footer-link-group" key={group.heading}><h2>{group.heading}</h2><div>{group.links.map((link) => <a href={link.label.toLowerCase() === "contact" ? "/contact" : link.label === "About Us" ? "/about" : link.label === "Pricing" ? "/pricing" : link.href} key={`${link.label}-${link.href}`}>{link.label}</a>)}</div></div>)}
            </nav>
          </div>
          <div className="footer-meta"><a href="/terms-and-conditions">{content.footer.terms}</a><span>{content.footer.copyright}</span><a href="/privacy-policy">{content.footer.privacy}</a></div>
        </div>
      </div>
      <div className="footer-wordmark" aria-hidden="true">
        <Image className="footer-wordmark-image footer-wordmark-desktop" src={content.footer.wordmarkDesktop} alt="" width={3840} height={432} />
        <Image className="footer-wordmark-image footer-wordmark-mobile" src={content.footer.wordmarkMobile} alt="" width={2560} height={232} />
      </div>
    </footer>
    </main>
  </>;
}

export function HomePage({ content }: { content: SiteContent }) {
  return <SiteContentProvider content={content}><HomeNavbar /><HomePageContent /></SiteContentProvider>;
}
