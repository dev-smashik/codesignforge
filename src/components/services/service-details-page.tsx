"use client";

import Image from "next/image";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { HomeNavbar } from "@/components/home/home-navbar";
import { ImmersiveMotionCTA } from "@/components/home/immersive-motion-cta";
import { SiteContentProvider, useSiteContent } from "@/components/home/site-content-provider";
import type { SiteContent } from "@/lib/site-content";
import { getServiceDetailCopy, type ServiceRecord } from "@/lib/service-detail-content";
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
  const sectionRef = useRef<HTMLElement>(null);
  const [activeStep, setActiveStep] = useState(0);

  useEffect(() => {
    let scheduled = false;
    const updateActiveStep = () => {
      if (scheduled) return;
      scheduled = true;
      window.requestAnimationFrame(() => {
        scheduled = false;
        const section = sectionRef.current;
        if (!section || !steps.length) return;
        const travel = Math.max(1, section.offsetHeight - window.innerHeight);
        const progress = Math.min(1, Math.max(0, -section.getBoundingClientRect().top / travel));
        const nextStep = Math.min(steps.length - 1, Math.floor(progress * steps.length));
        setActiveStep((current) => current === nextStep ? current : nextStep);
      });
    };

    updateActiveStep();
    window.addEventListener("scroll", updateActiveStep, { passive: true });
    window.addEventListener("resize", updateActiveStep);
    return () => {
      window.removeEventListener("scroll", updateActiveStep);
      window.removeEventListener("resize", updateActiveStep);
    };
  }, [steps.length]);

  const markerPoints = [[31, 6], [46, 19], [58, 35], [61, 51], [70, 68], [78, 84]];
  const marker = markerPoints[Math.min(activeStep, markerPoints.length - 1)];

  return <section ref={sectionRef} className="service-detail-timeline" aria-labelledby="service-timeline-heading">
    <div className="service-detail-timeline-sticky">
      <div className="service-detail-timeline-layout">
        <div className="service-detail-timeline-art" aria-hidden="true">
          <Image className="service-detail-timeline-base" src="/assets/service-details/timeline-right-ribbon.svg" alt="" width={1323} height={1024} />
          <Image className="service-detail-timeline-outer" src="/assets/service-details/timeline-mask.svg" alt="" width={1324} height={1296} priority />
          <Image className="service-detail-timeline-inner" src="/assets/service-details/timeline-gradient.svg" alt="" width={852} height={835} />
          <Image className="service-detail-timeline-stroke" src="/assets/service-details/timeline-star.svg" alt="" width={1324} height={1297} />
        </div>
        <div className="service-detail-timeline-steps">
          {steps.map((step, index) => <article className={`service-detail-timeline-step step-${index + 1}${activeStep === index ? " is-active" : ""}`} key={step.title} aria-current={activeStep === index ? "step" : undefined}>
            <Image src="/assets/service-details/timeline-left-ribbon.svg" alt="" width={24} height={24} />
            <div><h3>{step.title}</h3><p>{step.description}</p></div>
          </article>)}
        </div>
        <div className="service-detail-timeline-intro">
          <h2 id="service-timeline-heading">{heading}</h2>
          <p>{description}</p>
          <a href="/home#contact">Booking a Call <span aria-hidden="true">↗</span></a>
        </div>
        <Image className="service-detail-timeline-marker" src="/assets/service-details/timeline-dot.svg" alt="" width={24} height={24} style={{ left: `${marker[0]}%`, top: `${marker[1]}%` }} aria-hidden="true" />
      </div>
    </div>
  </section>;
}

function ServiceDetailContent({ service }: { service: ServiceRecord }) {
  const content = useSiteContent();
  const copy = getServiceDetailCopy(service);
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
              <a href="/home#contact">{copy.heroAction}<Image src="/assets/portfolio/4d605.svg" alt="" width={24} height={24} /></a>
            </div>
          </div>
          <div className="service-detail-media" role="img" aria-label={service.imageAlt || `${service.title} project preview`} style={media ? { backgroundImage: `url("${media}")` } : undefined} />
        </div>
      </section>

      <section className="service-detail-about" aria-labelledby="service-about-title">
        <div className="service-detail-about-inner">
          <h2 id="service-about-title">{copy.aboutTitle}</h2>
          <div className="service-detail-about-copy"><p className="service-detail-about-lead">{copy.aboutLead}</p><p>{copy.aboutBody}</p>
            <a className="service-detail-about-action" href="/home#contact">Book a free strategy call<Image src="/assets/portfolio/02896.svg" alt="" width={24} height={24} /></a>
          </div>
        </div>
      </section>

      <ServiceDesignCards heading={copy.designHeading} cards={copy.designCards} />
      <ServiceTimeline heading={copy.timelineHeading} description={copy.timelineDescription} steps={copy.timelineSteps} />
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
