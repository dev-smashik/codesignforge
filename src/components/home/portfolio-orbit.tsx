"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { useSiteContent } from "@/components/home/site-content-provider";

export function PortfolioOrbit() {
  const { portfolio } = useSiteContent();
  const track = useRef<HTMLDivElement>(null);
  const [canMove, setCanMove] = useState({ prev: false, next: false });
  const slides = (portfolio.slides ?? []).filter((slide) => slide.src.trim());

  useEffect(() => {
    const element = track.current;
    if (!element) return;
    const update = () => {
      setCanMove({
        prev: element.scrollLeft > 2,
        next: element.scrollLeft + element.clientWidth < element.scrollWidth - 2,
      });
    };
    update();
    element.addEventListener("scroll", update, { passive: true });
    const observer = new ResizeObserver(update);
    observer.observe(element);
    return () => {
      element.removeEventListener("scroll", update);
      observer.disconnect();
    };
  }, [slides.length]);

  const move = (direction: number) => {
    const element = track.current;
    const card = element?.querySelector<HTMLElement>(".portfolio-story-card");
    if (!element || !card) return;
    const gap = parseFloat(getComputedStyle(element).columnGap) || 0;
    element.scrollBy({
      left: direction * (card.getBoundingClientRect().width + gap),
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
    });
  };

  return (
    <section className="portfolio portfolio-stories" id="projects" aria-label="Portfolio highlights">
      <header className="section-heading">
        <h2>{portfolio.heading}</h2>
        <p>{portfolio.description}</p>
      </header>
      <div className="portfolio-story-track" ref={track} tabIndex={0} aria-label="Portfolio cards">
        {slides.map((slide, index) => {
          const details = slide as typeof slide & { description?: string; href?: string };
          const title = slide.title.trim() || slide.alt.trim() || "Portfolio highlight";
          const href = details.href?.trim() || "/projects";
          const safeHref = /^\/(?!\/)/.test(href) || /^https:\/\//i.test(href) ? href : "/projects";
          return (
            <article className="portfolio-story-card" key={`${slide.src}-${index}`}>
              {/* Admin supplied image URLs may come from the media library. */}
              <img className={`portfolio-story-image${slide.isEditorial ? " portfolio-story-image-fit" : ""}`} src={slide.src} alt={slide.alt || title} />
              <div className="portfolio-story-panel">
                <img className="portfolio-story-backdrop" src={slide.src === "/images/portfolio-cards/travel.png" ? "/images/portfolio-cards/travel-backdrop.png" : slide.src} alt="" aria-hidden="true" />
                <h3>{title}</h3>
                {Boolean(details.description || slide.tag) && <p>{details.description || slide.tag}</p>}
                <a className="portfolio-story-link" href={safeHref}>
                  Explore more
                  <img src="/images/portfolio-cards/arrow.svg" width="24" height="24" alt="" />
                </a>
              </div>
            </article>
          );
        })}
      </div>
      {slides.length > 1 && <div className="portfolio-story-controls">
        <button type="button" aria-label="Previous portfolio cards" disabled={!canMove.prev} onClick={() => move(-1)}><ArrowLeft size={20} /></button>
        <button type="button" aria-label="Next portfolio cards" disabled={!canMove.next} onClick={() => move(1)}><ArrowRight size={20} /></button>
      </div>}
    </section>
  );
}
