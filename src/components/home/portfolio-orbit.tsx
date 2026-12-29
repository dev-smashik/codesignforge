"use client";

import { useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { useSiteContent } from "@/components/home/site-content-provider";
import { portfolioCards } from "@/lib/portfolio-cards";

export function PortfolioOrbit() {
  const content = useSiteContent();
  const cards = portfolioCards(content.portfolio, content.caseStudies);
  const track = useRef<HTMLDivElement>(null);
  const step = useRef(0);
  const drag = useRef<{ id: number; x: number; lastX: number; time: number; moved: boolean } | null>(null);
  const motion = useRef({ position: 0, target: 0, velocity: 0, frame: 0, lastFrame: 0 });
  const suppressClick = useRef(false);
  const [copies, setCopies] = useState(5);
  const [dragging, setDragging] = useState(false);
  const count = cards.length;
  const middle = Math.floor(copies / 2);

  useLayoutEffect(() => {
    const element = track.current;
    if (!element || !count) return;
    const measure = () => {
      const card = element.querySelector<HTMLElement>(".portfolio-story-card");
      if (!card) return;
      const gap = parseFloat(getComputedStyle(element).columnGap) || 0;
      step.current = card.getBoundingClientRect().width + gap;
      const groupWidth = step.current * count;
      if (!groupWidth) return;
      const needed = Math.max(5, 2 * Math.ceil(element.clientWidth / groupWidth) + 3);
      if (needed !== copies) {
        setCopies(needed);
        return;
      }
      element.scrollLeft = groupWidth * middle;
      motion.current.position = element.scrollLeft;
      motion.current.target = element.scrollLeft;
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => {
      observer.disconnect();
      if (motion.current.frame) cancelAnimationFrame(motion.current.frame);
      motion.current.frame = 0;
      motion.current.lastFrame = 0;
    };
  }, [count, copies, middle]);

  const wrap = () => {
    const element = track.current;
    const groupWidth = step.current * count;
    if (!element || !groupWidth) return;
    let shift = 0;
    if (element.scrollLeft < groupWidth * (middle - 1)) shift = groupWidth;
    else if (element.scrollLeft > groupWidth * (middle + 1)) shift = -groupWidth;
    if (shift) {
      element.scrollLeft += shift;
      motion.current.position += shift;
      motion.current.target += shift;
    }
  };

  const stopMotion = () => {
    const state = motion.current;
    if (state.frame) cancelAnimationFrame(state.frame);
    state.frame = 0;
    state.lastFrame = 0;
    state.velocity = 0;
    state.position = state.target = track.current?.scrollLeft ?? 0;
  };

  const animate = (time: number) => {
    const element = track.current;
    const state = motion.current;
    if (!element) return;
    const elapsed = state.lastFrame ? Math.min(time - state.lastFrame, 32) : 16;
    state.lastFrame = time;
    if (!drag.current?.moved) {
      state.target += state.velocity * elapsed;
      state.velocity *= Math.exp(-elapsed / 145);
    }
    state.position += (state.target - state.position) * (1 - Math.exp(-elapsed / 32));
    element.scrollLeft = state.position;
    wrap();
    if (drag.current?.moved || Math.abs(state.velocity) > 0.015 || Math.abs(state.target - state.position) > 0.5) {
      state.frame = requestAnimationFrame(animate);
    } else {
      state.frame = 0;
      state.lastFrame = 0;
    }
  };
  const startMotion = () => {
    if (!motion.current.frame) motion.current.frame = requestAnimationFrame(animate);
  };

  const pointerDown = (event: PointerEvent<HTMLDivElement>) => {
    stopMotion();
    if (event.pointerType !== "mouse" || event.button !== 0 || !count) return;
    drag.current = { id: event.pointerId, x: event.clientX, lastX: event.clientX, time: event.timeStamp, moved: false };
  };
  const pointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const current = drag.current;
    if (!current || current.id !== event.pointerId) return;
    if (!current.moved && Math.abs(event.clientX - current.x) < 5) return;
    if (!current.moved) {
      current.moved = true;
      setDragging(true);
      event.currentTarget.setPointerCapture(event.pointerId);
    }
    event.preventDefault();
    const distance = current.lastX - event.clientX;
    const elapsed = Math.max(8, event.timeStamp - current.time);
    const state = motion.current;
    state.target += distance;
    state.velocity = Math.max(-2.5, Math.min(2.5, state.velocity * 0.3 + distance / elapsed * 0.7));
    current.lastX = event.clientX;
    current.time = event.timeStamp;
    startMotion();
  };
  const finishDrag = (event: PointerEvent<HTMLDivElement>) => {
    const current = drag.current;
    if (!current || current.id !== event.pointerId) return;
    if (current.moved) {
      suppressClick.current = true;
      window.setTimeout(() => { suppressClick.current = false; }, 0);
      if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
      if (event.timeStamp - current.time > 80 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) motion.current.velocity = 0;
    }
    drag.current = null;
    setDragging(false);
    if (current.moved) startMotion();
  };
  const keyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.target !== event.currentTarget || !["ArrowLeft", "ArrowRight"].includes(event.key)) return;
    event.preventDefault();
    stopMotion();
    event.currentTarget.scrollBy({
      left: step.current * (event.key === "ArrowRight" ? 1 : -1),
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
    });
  };

  return (
    <section className="portfolio portfolio-stories" id="projects" aria-label="Portfolio highlights">
      <header className="section-heading">
        <h2>{content.portfolio.heading}</h2>
        <p>{content.portfolio.description}</p>
      </header>
      <div
        className={`portfolio-story-track${dragging ? " is-dragging" : ""}`}
        ref={track} tabIndex={0} aria-label="Portfolio cards. Use left and right arrow keys to browse."
        onScroll={wrap} onKeyDown={keyDown} onWheel={stopMotion}
        onPointerDown={pointerDown} onPointerMove={pointerMove} onPointerUp={finishDrag} onPointerCancel={finishDrag}
        onPointerLeave={(event) => { if (!drag.current?.moved) finishDrag(event); }}
        onClickCapture={(event) => { if (suppressClick.current) { event.preventDefault(); event.stopPropagation(); } }}
      >
        {Array.from({ length: count ? copies : 0 }, (_, group) => cards.map((card, index) => {
          const href = card.href.trim();
          const destination = /^\/(?!\/)/.test(href) || /^https:\/\//i.test(href) ? href : "/projects";
          return (
            <article className="portfolio-story-card" key={`${group}-${index}`} aria-hidden={group !== middle ? true : undefined}>
              <img className={`portfolio-story-image${card.isEditorial ? " portfolio-story-image-fit" : ""}`} src={card.src} alt={card.alt || card.title} draggable={false} decoding="async" loading={group === middle ? "eager" : "lazy"} />
              <div className="portfolio-story-panel">
                <img className="portfolio-story-backdrop" src={card.src} alt="" aria-hidden="true" draggable={false} decoding="async" loading={group === middle ? "eager" : "lazy"} />
                <h3>{card.title}</h3>
                {card.description && <p>{card.description}</p>}
                <a className="portfolio-story-link" href={destination} tabIndex={group === middle ? 0 : -1} draggable={false}>
                  Explore More
                  <img src="/images/portfolio-cards/arrow.svg" width="24" height="24" alt="" draggable={false} />
                </a>
              </div>
            </article>
          );
        }))}
      </div>
    </section>
  );
}
