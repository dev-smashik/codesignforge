import Image from "next/image";
import Link from "next/link";
import type { SiteContent } from "@/lib/site-content";

type Showcase = SiteContent["about"]["showcase"];

export function HomeAboutShowcase({ content }: { content: Showcase }) {
  return (
    <section className="home-about-showcase" id="about" aria-labelledby="home-about-title">
      <div className="home-about-wrap">
        <header className="home-about-header">
          <h2 id="home-about-title">{content.title}</h2>
          <p>{content.description}</p>
        </header>
        <div className="home-about-layout">
          <div className="home-about-feature">
            {content.image && <Image src={content.image} alt={content.imageAlt} fill sizes="(max-width: 767px) 100vw, 560px" className="home-about-image" />}
          </div>
          <div className="home-about-cards">
            {content.cards.map((card, index) => (
              <article key={index} className={index === 0 ? "home-about-card home-about-card-detail" : "home-about-card home-about-card-overlay"}>
                <div className="home-about-card-media">
                  {card.image && <Image src={card.image} alt={card.imageAlt} fill sizes="(max-width: 767px) 100vw, 560px" className="home-about-image" />}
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
