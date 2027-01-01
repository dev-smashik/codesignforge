import Image from "next/image";
import Link from "next/link";
import type { CSSProperties } from "react";
import type { SiteContent } from "@/lib/site-content";

type BentoContent = SiteContent["about"]["showcase"]["bento"];

function Initials({ name }: { name: string }) {
  const initials = name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase() || "CF";
  return <span className="home-about-bento-initials" aria-hidden="true">{initials}</span>;
}

export function HomeAboutBento({ content }: { content: BentoContent }) {
  const photoCells = [6, 8, 10, 13, 3, 15];
  return <section className="home-about-bento" id="about" aria-label={content.heading || content.teamTitle || "About Codesign Forge"}>
    <div className="home-about-bento-wrap">
      {(content.eyebrow || content.heading || content.description) && <header className="home-about-bento-heading">
        {content.eyebrow && <p className="home-about-bento-eyebrow"><span aria-hidden="true" />{content.eyebrow}</p>}
        {content.heading && <h2>{content.heading}</h2>}
        {content.description && <p className="home-about-bento-description">{content.description}</p>}
      </header>}

      <div className="home-about-bento-grid">
        <article className="home-about-bento-card home-about-bento-team">
          <div className="home-about-bento-team-collage" aria-label={content.teamMembers.map((member) => member.name).join(", ")}>
            {Array.from({ length: 16 }, (_, cell) => {
              const memberIndex = photoCells.indexOf(cell);
              const member = memberIndex >= 0 ? content.teamMembers[memberIndex] : undefined;
              return <div className={`home-about-bento-tile${member ? " has-member" : ""}`} key={cell}>
                {member && <div className="home-about-bento-member">
                  {member.imageUrl ? <Image src={member.imageUrl} alt={member.imageAlt || member.name} width={220} height={220} unoptimized /> : <Initials name={member.name} />}
                  <span className="home-about-bento-member-copy"><strong>{member.name}</strong>{member.role && <small>{member.role}</small>}</span>
                </div>}
              </div>;
            })}
            <span className="home-about-bento-collage-fade" aria-hidden="true" />
          </div>
          <div className="home-about-bento-team-footer">
            <h3>{content.teamTitle}</h3>
            {content.teamActionLabel && <Link href={content.teamActionHref || "/about"}>{content.teamActionLabel}<span aria-hidden="true">↗</span></Link>}
          </div>
        </article>

        <article className="home-about-bento-card home-about-bento-stat-card">
          <div><p className="home-about-bento-stat">{content.statValue}</p>{content.statLabel && <p className="home-about-bento-stat-label">{content.statLabel}</p>}</div>
          {content.statDescription && <p className="home-about-bento-card-description">{content.statDescription}</p>}
        </article>

        <article className="home-about-bento-card home-about-bento-partners" aria-label="Client logos">
          <div className="home-about-bento-logos">
            {content.partners.map((partner, index) => <div className="home-about-bento-logo" key={`${partner.name}-${index}`} title={partner.name}>
              {partner.imageUrl ? <Image src={partner.imageUrl} alt={partner.imageAlt || partner.name} width={150} height={54} unoptimized /> : <span>{partner.name}</span>}
            </div>)}
          </div>
        </article>

        <article className="home-about-bento-card home-about-bento-testimonial">
          <div className="home-about-bento-testimonial-pattern" aria-hidden="true" />
          <p className="home-about-bento-card-kicker">{content.testimonialBrand}</p>
          <blockquote>“{content.testimonialQuote}”</blockquote>
          <div className="home-about-bento-author">
            {content.testimonialImage ? <Image src={content.testimonialImage} alt={content.testimonialImageAlt || content.testimonialAuthor} width={48} height={48} unoptimized /> : <Initials name={content.testimonialAuthor} />}
            <p><strong>{content.testimonialAuthor}</strong>{content.testimonialRole && <span>{content.testimonialRole}</span>}</p>
          </div>
        </article>

        <article className="home-about-bento-card home-about-bento-technologies">
          <h3>{content.technologiesTitle}</h3>
          <div className="home-about-bento-tech-list">
            {content.technologies.map((technology, index) => <div className="home-about-bento-tech" key={`${technology.name}-${index}`} title={technology.name}>
              {technology.imageUrl ? <Image src={technology.imageUrl} alt={technology.imageAlt || technology.name} width={36} height={36} unoptimized /> : <span aria-label={technology.name} style={{ "--tech-color": `hsl(${(index * 53 + 14) % 360} 72% 47%)` } as CSSProperties}>{technology.name.slice(0, 2).toUpperCase()}</span>}
              <small>{technology.name}</small>
            </div>)}
          </div>
        </article>
      </div>
    </div>
  </section>;
}
