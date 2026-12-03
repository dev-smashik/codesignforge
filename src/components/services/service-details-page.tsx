"use client";

import Image from "next/image";
import { useLayoutEffect, useRef } from "react";
import { HomeNavbar } from "@/components/home/home-navbar";
import { ImmersiveMotionCTA } from "@/components/home/immersive-motion-cta";
import { SiteContentProvider, useSiteContent } from "@/components/home/site-content-provider";
import { StepStack, type Step } from "@/components/ui/step-stack";
import type { SiteContent } from "@/lib/site-content";
import { getServiceDetailCopy, serviceSlug, type ServiceRecord } from "@/lib/service-detail-content";
import { ServiceContact, ServiceFaq, ServiceFooter } from "@/components/services/service-page";

function ServiceDesignCards({ heading, cards }: { heading: string; cards: { title: string; description?: string }[] }) {
  const trackRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{ pointerId: number; startX: number; startScrollLeft: number } | null>(null);

  useLayoutEffect(() => {
    const track = trackRef.current;
    if (!track || !cards.length) return;

    let setWidth = 0;
    let adjusting = false;
    const measure = () => {
      const first = track.children.item(0) as HTMLElement | null;
      const secondSet = track.children.item(cards.length) as HTMLElement | null;
      if (!first || !secondSet) return;
      setWidth = secondSet.offsetLeft - first.offsetLeft;
      if (setWidth > 0) track.scrollLeft = setWidth;
    };
    const recenter = () => {
      if (adjusting || setWidth <= 0) return;
      if (track.scrollLeft < setWidth * 0.5) {
        adjusting = true;
        if (dragRef.current) dragRef.current.startScrollLeft += setWidth;
        track.scrollLeft += setWidth;
      } else if (track.scrollLeft > setWidth * 1.5) {
        adjusting = true;
        if (dragRef.current) dragRef.current.startScrollLeft -= setWidth;
        track.scrollLeft -= setWidth;
      }
      if (adjusting) window.requestAnimationFrame(() => { adjusting = false; });
    };

    measure();
    track.addEventListener("scroll", recenter, { passive: true });
    window.addEventListener("resize", measure);
    return () => {
      track.removeEventListener("scroll", recenter);
      window.removeEventListener("resize", measure);
    };
  }, [cards.length]);

  return <section className="service-detail-design" aria-labelledby="service-design-heading">
    <div className="service-detail-design-inner">
      <h2 id="service-design-heading">{heading}</h2>
      <div
        ref={trackRef}
        className="service-detail-design-track"
        aria-label="Service design process cards"
        tabIndex={0}
        onPointerDown={(event) => {
          const track = trackRef.current;
          if (!track || event.pointerType !== "mouse" || event.button !== 0) return;
          dragRef.current = { pointerId: event.pointerId, startX: event.clientX, startScrollLeft: track.scrollLeft };
          track.setPointerCapture(event.pointerId);
          track.classList.add("is-dragging");
          event.preventDefault();
        }}
        onPointerMove={(event) => {
          const drag = dragRef.current;
          const track = trackRef.current;
          if (!drag || !track || drag.pointerId !== event.pointerId) return;
          event.preventDefault();
          track.scrollLeft = drag.startScrollLeft - (event.clientX - drag.startX);
        }}
        onPointerUp={(event) => {
          if (dragRef.current?.pointerId !== event.pointerId) return;
          dragRef.current = null;
          trackRef.current?.classList.remove("is-dragging");
        }}
        onPointerCancel={() => {
          dragRef.current = null;
          trackRef.current?.classList.remove("is-dragging");
        }}
        onLostPointerCapture={() => {
          dragRef.current = null;
          trackRef.current?.classList.remove("is-dragging");
        }}
      >
        {[0, 1, 2].map((copyIndex) => cards.map((card, index) => <article className={`service-detail-design-card${card.description ? " is-featured" : ""}`} key={`${copyIndex}-${card.title}-${index}`} aria-hidden={copyIndex !== 1}>
          <div className="service-detail-design-copy"><h3>{card.title}</h3>{card.description && <p>{card.description}</p>}</div>
        </article>))}
      </div>
    </div>
  </section>;
}

function ServiceTimeline({ heading, description, steps }: { heading: string; description: string; steps: { title: string; description: string }[] }) {
  const stackSteps: Step[] = steps.map((step, index) => ({
    label: `Step ${index + 1} of ${steps.length}: ${step.title}. ${step.description}`,
    content: <div className="service-process-step-card">
      <span className="service-process-step-number">{String(index + 1).padStart(2, "0")}</span>
      <span className="service-process-step-title">{step.title}</span>
      <span className="service-process-step-description">{step.description}</span>
      <span className="service-process-step-progress">
        {steps.map((_, progressIndex) => <span key={progressIndex} style={{ background: progressIndex <= index ? "var(--step-accent, #DC532C)" : "var(--step-track, rgba(10,10,11,.12))" }} />)}
      </span>
    </div>,
  }));

  return <StepStack
    steps={stackSteps}
    marquee={heading}
    length={Math.max(6, steps.length)}
    aspect={1.12}
    radius={16}
    tint="#DC532C"
    tintInk="#ffffff"
    curl={110}
    bounce={0.5}
    className="service-process-stack"
    marqueeClassName="service-process-marquee"
  >
    <div className="service-process-stack-backdrop" aria-hidden="true">
      <div className="service-process-gradient" />
      <div className="service-process-reeded-glass">{Array.from({ length: 34 }, (_, index) => <span key={index} />)}</div>
    </div>
    <div className="sr-only"><h2>{heading}</h2><p>{description}</p></div>
  </StepStack>;
}

function ServiceCaseStudies() {
  const { servicePage: { caseStudies } } = useSiteContent();
  const splitAt = caseStudies.headline.indexOf("design,");

  return <section className="case-studies section-wrap service-detail-case-studies" aria-labelledby="service-case-studies-title">
    <div className="case-head">
      <div className="case-intro">
        <div className="case-eyebrow"><span aria-hidden="true" />{caseStudies.eyebrow}</div>
        <h2 id="service-case-studies-title">
          {splitAt >= 0 ? <>{caseStudies.headline.slice(0, splitAt)}<span>{caseStudies.headline.slice(splitAt)}</span></> : caseStudies.headline}
        </h2>
      </div>
      <a className="forge-button service-case-show-more" href={caseStudies.showMoreHref}>
        <span>{caseStudies.showMore}</span><Image src="/assets/case-studies/1e04d.svg" alt="" width={24} height={24} />
      </a>
    </div>
    <div className="case-project-list">
      {caseStudies.items.map((project) => <article className="case-card" key={project.id || project.title}>
          <div className="case-visual">
            {project.imageSrc && <Image src={project.imageSrc} alt={project.imageAlt || `${project.category} case study`} width={584} height={450} />}
          </div>
          <div className="case-copy">
            <div className="case-copy-top">
              <div className="case-category"><span aria-hidden="true" />{project.category}</div>
              <h3>{project.title}</h3>
              <div className="tags">{project.tags.map((tag) => <span key={tag}>{tag}</span>)}</div>
            </div>
            <div className="case-results">
              <p className="results-label">{caseStudies.resultsLabel}</p>
              <ul>{project.results.map((result) => <li key={result}>{result}</li>)}</ul>
            </div>
            <a className="case-explore" href={caseStudies.actionHref}>
              <span>{caseStudies.action}</span><Image src="/assets/case-studies/1e04d.svg" alt="" width={24} height={24} />
            </a>
          </div>
        </article>)}
    </div>
    <a className="service-case-show-more-mobile" href={caseStudies.showMoreHref}>
      <span>{caseStudies.showMore}</span>
      <Image src="/assets/case-studies/1e04d.svg" alt="" width={24} height={24} />
    </a>
  </section>;
}

function ServiceDetailContent({ service }: { service: ServiceRecord }) {
  const content = useSiteContent();
  const copy = getServiceDetailCopy(service, content.serviceDetails.overrides[serviceSlug(service.title)]);
  const media = service.imageSrc || "";

  return <>
    <HomeNavbar page="service-detail" />
    <main className="service-detail-page">
      <section className="service-detail-hero" aria-labelledby="service-detail-title">
        <div className="service-detail-hero-content">
          <div className="service-detail-eyebrow"><span><i aria-hidden="true" />Service Details</span></div>
          <div className="service-detail-hero-copy">
            <h1 id="service-detail-title">{copy.heroTitle}</h1>
            <div>
              <p>{copy.heroDescription}</p>
              <a href="https://cal.com/codesignforge/30min">{copy.heroAction}<Image src="/assets/portfolio/4d605.svg" alt="" width={24} height={24} /></a>
            </div>
          </div>
          <div className="service-detail-media" role="img" aria-label={service.imageAlt || `${service.title} project preview`} style={media ? { backgroundImage: `url("${media}")` } : undefined} />
        </div>
      </section>

      <section className="service-detail-about" aria-labelledby="service-about-title">
        <div className="service-detail-about-inner">
          <h2 id="service-about-title">{copy.aboutTitle}</h2>
          <div className="service-detail-about-copy"><p className="service-detail-about-lead">{copy.aboutLead}</p><p>{copy.aboutBody}</p>
            <a className="service-detail-about-action" href="https://cal.com/codesignforge/30min">Book a free strategy call<Image src="/assets/portfolio/02896.svg" alt="" width={24} height={24} /></a>
          </div>
        </div>
      </section>

      <ServiceDesignCards heading={copy.designHeading} cards={copy.designCards} />
      <ServiceTimeline heading={copy.timelineHeading} description={copy.timelineDescription} steps={copy.timelineSteps} />
      <ServiceCaseStudies />
      <ImmersiveMotionCTA contentOverride={content.servicePage.cta} />
      <ServiceFaq />
      <ServiceContact />
    </main>
    <ServiceFooter />
  </>;
}

export function ServiceDetailsPage({ content, service }: { content: SiteContent; service: ServiceRecord }) {
  return <SiteContentProvider content={content}><ServiceDetailContent service={service} /></SiteContentProvider>;
}
