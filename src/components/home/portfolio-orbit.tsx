"use client";

import { useSiteContent } from "@/components/home/site-content-provider";
import PrismWingCarousel from "@/components/home/prism-wing-carousel";

export function PortfolioOrbit() {
  const content = useSiteContent();

  return (
    <section className="portfolio" id="projects">
      <header className="section-heading">
        <h2>{content.portfolio.heading}</h2>
        <p>{content.portfolio.description}</p>
      </header>
      <div className="portfolio-prism-stage">
        <PrismWingCarousel />
      </div>
    </section>
  );
}
