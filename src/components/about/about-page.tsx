"use client";

import Image from "next/image";
import { ContactForm, TestimonialsSection, WhyChooseUsSection } from "@/components/home/home-page";
import { HomeNavbar } from "@/components/home/home-navbar";
import { SiteContentProvider, useSiteContent } from "@/components/home/site-content-provider";
import { ServiceFooter } from "@/components/services/service-page";
import type { SiteContent } from "@/lib/site-content";

function Eyebrow({ children, light = false }: { children: React.ReactNode; light?: boolean }) {
  return <div className={`about-eyebrow${light ? " is-light" : ""}`}><span aria-hidden="true" />{children}</div>;
}

function ArrowIcon() {
  return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13.75 4.5c0 2.98 2.99 6.29 7.55 6.49L21.75 11v2c-4.82 0-8 3.42-8 6.5h-2c0-2.5 1.39-4.89 3.62-6.5H2.25v-2h13.12C13.14 9.39 11.75 7 11.75 4.5h2Z" /></svg>;
}

function AboutHero() {
  const { aboutPage: { hero } } = useSiteContent();
  return <section className="about-hero" aria-labelledby="about-title">
    <div className="about-hero-glow" aria-hidden="true" />
    <div className="about-reeded-glass" aria-hidden="true">{Array.from({ length: 35 }, (_, index) => <span key={index} />)}</div>
    <div className="about-hero-inner">
      <div className="about-hero-label"><Eyebrow light>{hero.eyebrow}</Eyebrow></div>
      <div className="about-hero-copy">
        <h1 id="about-title">{hero.heading}</h1>
        <div className="about-hero-aside"><p>{hero.description}</p><a className="about-primary-button" href={hero.actionHref}><span>{hero.action}</span><ArrowIcon /></a></div>
      </div>
      <div className="about-hero-image" aria-hidden="true">{hero.image && <Image src={hero.image} alt={hero.imageAlt} fill priority sizes="(max-width: 760px) calc(100vw - 32px), 1280px" />}</div>
    </div>
  </section>;
}

function TrustedCompanies() {
  const { aboutPage: { trusted } } = useSiteContent();
  return <section className="about-trusted" aria-label="Trusted companies">
    <p>{trusted.label}</p>
    <div className="about-trusted-logos">{trusted.logos.map((logo, index) => {
      if (logo.kind === "text") return <div className="about-trusted-logo about-trusted-text" key={`${logo.name}-${index}`}><span>{logo.name}</span></div>;
      if (logo.kind === "image") return logo.src ? <div className="about-trusted-logo" key={`${logo.name}-${index}`}><Image src={logo.src} alt={logo.alt || logo.name} width={176} height={40} /></div> : null;
      if (logo.name.toLowerCase() === "spawndrop") return <div className="about-trusted-logo about-trusted-brand" key={`${logo.name}-${index}`}>{"icon" in logo && logo.icon && <Image src={logo.icon} alt="" width={28} height={30} />}<Image src={logo.src} alt={logo.alt || logo.name} width={145} height={28} /></div>;
      return <div className="about-trusted-logo about-trusted-brand" key={`${logo.name}-${index}`}><Image src={logo.src} alt="" width={32} height={32} /><span>{logo.name}</span></div>;
    })}</div>
  </section>;
}

function WhoWeAre() {
  const { aboutPage: { who } } = useSiteContent();
  return <section className="about-who section-wrap" aria-labelledby="about-who-title">
    <div className="about-who-left"><Eyebrow>{who.eyebrow}</Eyebrow><h2 id="about-who-title">{who.heading}</h2><div className="about-who-image" aria-hidden="true">{who.image && <Image src={who.image} alt={who.imageAlt} fill sizes="(max-width: 760px) 100vw, 50vw" />}</div></div>
    <div className="about-who-copy"><p className="about-lead">{who.lead}</p>{who.paragraphs.map((paragraph, index) => <p key={index}>{paragraph}</p>)}<a className="about-text-link" href={who.actionHref}>{who.action} <ArrowIcon /></a></div>
  </section>;
}

function Partnerships() {
  const { aboutPage: { partnerships } } = useSiteContent();
  return <section className="about-partnerships" aria-labelledby="about-partnerships-title">
    <div className="about-partnerships-glow" aria-hidden="true" />
    <div className="about-section-inner"><div className="about-partnership-heading"><div><Eyebrow light>{partnerships.eyebrow}</Eyebrow><h2 id="about-partnerships-title">{partnerships.heading}</h2></div><p>{partnerships.description}</p></div>
      <div className="about-values-grid">{partnerships.items.map((value, index) => <article key={`${value.title}-${index}`}><span className="about-value-icon" aria-hidden="true">{value.icon && <Image src={value.icon} alt="" width={24} height={24} />}</span><div><h3>{value.title}</h3><p>{value.text}</p></div></article>)}</div>
    </div>
  </section>;
}

function OurStory() {
  const { aboutPage: { story } } = useSiteContent();
  return <section className="about-story section-wrap" aria-labelledby="about-story-title">
    <div className="about-story-copy"><Eyebrow>{story.eyebrow}</Eyebrow><h2 id="about-story-title">{story.heading}</h2>{story.paragraphs.map((paragraph, index) => <p key={index}>{paragraph}</p>)}<a className="about-text-link" href={story.actionHref}>{story.action} <ArrowIcon /></a></div>
    <div className="about-story-image" aria-hidden="true">{story.image && <Image src={story.image} alt={story.imageAlt} fill sizes="(max-width: 760px) 100vw, 50vw" />}</div>
  </section>;
}

type Member = { name: string; role: string; image: string; imageAlt: string };
function ProfileCard({ member, variant = "core" }: { member: Member; variant?: "core" | "team" }) {
  return <article className="about-profile-card"><div className={`about-profile-portrait about-profile-${variant}`}><span className="about-profile-glass" aria-hidden="true" />{member.image && <Image src={member.image} alt={member.imageAlt || member.name} fill sizes={variant === "core" ? "(max-width: 760px) 100vw, 308px" : "(max-width: 760px) 50vw, 302px"} />}</div><div className="about-profile-copy"><h3>{member.name}</h3><p>{member.role}</p></div></article>;
}

function CoreMembers() {
  const { aboutPage: { core } } = useSiteContent();
  return <section className="about-core section-wrap" aria-labelledby="about-core-title"><div className="about-section-heading"><Eyebrow>{core.eyebrow}</Eyebrow><h2 id="about-core-title">{core.heading}</h2></div><div className="about-core-grid">{core.members.map((member, index) => <ProfileCard member={member} key={`${member.name}-${index}`} />)}</div></section>;
}

function TeamSection() {
  const { aboutPage: { team } } = useSiteContent();
  return <section id="about-team" className="about-team section-wrap" aria-labelledby="about-team-title"><header className="about-team-heading"><div><span className="about-kicker">{team.eyebrow}</span><h2 id="about-team-title">{team.heading}</h2></div><p>{team.description}</p></header><div className="about-team-grid">{team.members.map((member, index) => <ProfileCard member={member} variant="team" key={`${member.name}-${index}`} />)}</div></section>;
}

function AboutPageBody() {
  const { aboutPage } = useSiteContent();
  return <div className="about-page">
    <HomeNavbar page="about" />
    <main><AboutHero /><TrustedCompanies /><WhoWeAre /><Partnerships /><OurStory /><CoreMembers /><TeamSection />
      <WhyChooseUsSection contentOverride={aboutPage.why} /><TestimonialsSection contentOverride={aboutPage.testimonials} />
      <section className="contact-section about-contact" id="contact"><div className="contact-grid"><div className="contact-copy"><div className="contact-intro"><h2>{aboutPage.contact.heading}</h2><p>{aboutPage.contact.description}</p></div><div className="contact-details"><a href={`mailto:${aboutPage.contact.email}`}><span className="contact-detail-content"><span className="contact-email-icon"><Image src="/assets/contact/f0a1f.svg" alt="" width={10} height={10} /></span><span className="contact-detail-value">{aboutPage.contact.email}</span></span></a><a href={`tel:${aboutPage.contact.phone.replace(/\s/g, "")}`}><span className="contact-detail-content"><Image src="/assets/contact/555d1.png" alt="" width={16} height={16} /><span className="contact-detail-value">{aboutPage.contact.phone}</span></span></a></div></div><ContactForm contentOverride={aboutPage.contact} /></div></section>
    </main><ServiceFooter />
  </div>;
}

export function AboutPage({ content }: { content: SiteContent }) {
  return <SiteContentProvider content={content}><AboutPageBody /></SiteContentProvider>;
}
