"use client";

import { useSiteContent } from "@/components/home/site-content-provider";
import dynamic from "next/dynamic";

const PrismWingCarousel = dynamic(() => import("@/components/home/prism-wing-carousel"), {
  ssr: false,
  loading: () => <div className="portfolio-prism-stage" style={{ minHeight: 480 }} aria-hidden="true" />,
});

export function PortfolioOrbit() {
  const content = useSiteContent();
  const slides = (content.portfolio.slides ?? [])
    .filter((slide) => slide.src.trim())
    .map((slide) => ({
      src: slide.src,
      title: slide.title.trim() || slide.alt.trim() || "Untitled slide",
      tag: slide.tag,
      kind: slide.kind,
      ground: slide.ground || "#e5e5e1",
      accent: slide.accent || "#244bff",
      isEditorial: Boolean(slide.isEditorial),
    }));

  return (
    <section className="portfolio" id="projects">
      <header className="section-heading">
        <h2>{content.portfolio.heading}</h2>
        <p>{content.portfolio.description}</p>
      </header>
      <div className="portfolio-prism-stage">
        <PrismWingCarousel slides={slides} />
      </div>
    </section>
  );
}
