import Image from "next/image";
import Link from "next/link";
import type { SiteContent } from "@/lib/site-content";

type Showcase = SiteContent["about"]["showcase"];

function AboutImage({ src, alt }: { src: string; alt: string }) {
  const sizes = "(max-width: 767px) 100vw, 560px";
  return <Image src={src} alt={alt} fill sizes={sizes} className="home-about-image" />;
}

export function HomeAboutShowcase({ content }: { content: Showcase }) {
  return (
    <section className="home-about-showcase" id="about" aria-labelledby="home-about-title">
      <div className="home-about-banner">
        <div className="home-about-banner-wrap">
          <div className="home-about-banner-media">
            {content.banner.image && <AboutImage src={content.banner.image} alt={content.banner.imageAlt} />}
          </div>
          <div className="home-about-banner-copy">
            <h2>{content.banner.heading} <span>{content.banner.headingMuted}</span></h2>
            <div>
              <p>{content.banner.description}</p>
              {content.banner.actionLabel && content.banner.actionHref && (
                <Link href={content.banner.actionHref}>{content.banner.actionLabel}<span aria-hidden="true">›</span></Link>
              )}
            </div>
          </div>
        </div>
      </div>
      <div className="home-about-wrap">
        <header className="home-about-header">
          <h2 id="home-about-title">{content.title}</h2>
          <p>{content.description}</p>
        </header>
        <div className="home-about-layout">
          <div className="home-about-feature">
            {content.image && <AboutImage src={content.image} alt={content.imageAlt} />}
          </div>
          <div className="home-about-cards">
            {content.cards.map((card, index) => (
              <article key={index} className={index === 0 ? "home-about-card home-about-card-detail" : "home-about-card home-about-card-overlay"}>
                <div className="home-about-card-media">
                  {card.image && <AboutImage src={card.image} alt={card.imageAlt} />}
                </div>
                <div className="home-about-card-copy">
                  <h3>{card.title}</h3>
                  <p>{card.description}</p>
                  {card.actionLabel && card.actionHref && <Link href={card.actionHref}>{card.actionLabel}</Link>}
                </div>
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
