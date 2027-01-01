import Image from "next/image";
import Link from "next/link";
import type { SiteContent } from "@/lib/site-content";

type BentoContent = SiteContent["about"]["showcase"]["bento"];

function Initials({ name }: { name: string }) {
  const initials = name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase() || "CF";
  return <span className="home-about-bento-initials" aria-hidden="true">{initials}</span>;
}

export function HomeAboutBento({ content }: { content: BentoContent }) {
  return <section className="home-about-bento" id="about" aria-labelledby="home-about-bento-title">
    <div className="home-about-bento-wrap">
      <header className="home-about-bento-heading">
        {content.eyebrow && <p className="home-about-bento-eyebrow"><span aria-hidden="true" />{content.eyebrow}</p>}
        <h2 id="home-about-bento-title">{content.heading}</h2>
        {content.description && <p className="home-about-bento-description">{content.description}</p>}
      </header>

      <div className="home-about-bento-grid">
        <article className="home-about-bento-card home-about-bento-team">
          <div className="home-about-bento-team-grid">
            {content.teamMembers.map((member, index) => <div className="home-about-bento-member" key={`${member.name}-${index}`}>
              <div className="home-about-bento-member-image">
                {member.imageUrl ? <Image src={member.imageUrl} alt={member.imageAlt || member.name} width={240} height={240} unoptimized /> : <Initials name={member.name} />}
              </div>
              <div className="home-about-bento-member-copy"><strong>{member.name}</strong>{member.role && <span>{member.role}</span>}</div>
            </div>)}
          </div>
          <div className="home-about-bento-team-footer">
            <h3>{content.teamTitle}</h3>
            {content.teamActionLabel && <Link href={content.teamActionHref || "/about"}>{content.teamActionLabel}<span aria-hidden="true">↗</span></Link>}
          </div>
        </article>

        <article className="home-about-bento-card home-about-bento-approach">
          {content.approachEyebrow && <span className="home-about-bento-card-kicker">{content.approachEyebrow}</span>}
          <p className="home-about-bento-stat">{content.statValue}</p>
          <h3>{content.statLabel}</h3>
          <p className="home-about-bento-card-description">{content.statDescription}</p>
          <span className="home-about-bento-card-kicker home-about-bento-capability-title">{content.capabilitiesTitle}</span>
          <div className="home-about-bento-capability-list">
            {content.capabilities.map((item, index) => <span key={`${item}-${index}`}>{item}</span>)}
          </div>
          <span className="home-about-bento-orbit" aria-hidden="true" />
        </article>

        <article className="home-about-bento-card home-about-bento-partners">
          <h3>{content.toolsTitle}</h3>
          <div className="home-about-bento-logos">
            {content.tools.map((tool, index) => <div className="home-about-bento-logo" key={`${tool.name}-${index}`}>
              {tool.imageUrl ? <Image src={tool.imageUrl} alt={tool.imageAlt || tool.name} width={132} height={48} unoptimized /> : <span>{tool.name}</span>}
            </div>)}
          </div>
        </article>

        <article className="home-about-bento-card home-about-bento-testimonial">
          <div className="home-about-bento-quote-top"><span>“</span><span>{content.testimonialBrand}</span></div>
          <blockquote>{content.testimonialQuote}</blockquote>
          <div className="home-about-bento-author">
            {content.testimonialImage ? <Image src={content.testimonialImage} alt={content.testimonialImageAlt || content.testimonialAuthor} width={48} height={48} unoptimized /> : <Initials name={content.testimonialAuthor} />}
            <div><strong>{content.testimonialAuthor}</strong><span>{content.testimonialRole}</span></div>
          </div>
        </article>
      </div>
    </div>
  </section>;
}
