"use client";

import Image from "next/image";
import { ContactForm, TestimonialsSection, WhyChooseUsSection } from "@/components/home/home-page";
import { HomeNavbar } from "@/components/home/home-navbar";
import { SiteContentProvider, useSiteContent } from "@/components/home/site-content-provider";
import { ServiceFooter } from "@/components/services/service-page";
import type { SiteContent } from "@/lib/site-content";

const coreMembers = [
  { name: "Md. Imran Hossain", role: "Co-Founder & CEO", initials: "IH", tone: "sand" },
  { name: "Sheikh Muhammad Ashik", role: "Co-Founder & CTO", initials: "MA", tone: "blue" },
  { name: "Yasir Abed Rabbu", role: "Co-Founder & CDO", initials: "YR", tone: "rose" },
];

const teamPillars = [
  { number: "01", title: "Product Design", text: "Research, thoughtful interfaces, and clear product experiences." },
  { number: "02", title: "Engineering", text: "Reliable technology shaped around real business needs." },
  { number: "03", title: "Creative Strategy", text: "A shared direction that connects your vision to the details." },
  { number: "04", title: "One Team", text: "Different disciplines working together from idea to launch." },
];

function Eyebrow({ children, light = false }: { children: React.ReactNode; light?: boolean }) {
  return <div className={`about-eyebrow${light ? " is-light" : ""}`}><span aria-hidden="true" />{children}</div>;
}

function ArrowIcon() {
  return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13.75 4.5c0 2.98 2.99 6.29 7.55 6.49L21.75 11v2c-4.82 0-8 3.42-8 6.5h-2c0-2.5 1.39-4.89 3.62-6.5H2.25v-2h13.12C13.14 9.39 11.75 7 11.75 4.5h2Z" /></svg>;
}

function AboutHero() {
  return <section className="about-hero" aria-labelledby="about-title">
    <div className="about-hero-glow" aria-hidden="true" />
    <div className="about-reeded-glass" aria-hidden="true">{Array.from({ length: 35 }, (_, index) => <span key={index} />)}</div>
    <div className="about-hero-inner">
      <div className="about-hero-label"><Eyebrow light>About Us</Eyebrow></div>
      <div className="about-hero-copy">
        <h1 id="about-title">Designing Digital Experiences That Move Businesses Forward.</h1>
        <div className="about-hero-aside">
          <p>We are a creative digital agency passionate about transforming ideas into meaningful digital experiences.</p>
          <a className="about-primary-button" href="/projects">Explore Our Work <ArrowIcon /></a>
        </div>
      </div>
      <div className="about-hero-image">
        <Image src="/assets/about/66694.png" alt="Creative team working together on digital products" fill priority sizes="(max-width: 760px) calc(100vw - 32px), 1280px" />
        <div className="about-hero-image-caption"><span>Thoughtful by design.</span><span>Built for what’s next.</span></div>
      </div>
    </div>
  </section>;
}

function TrustedCompanies() {
  const { trusted } = useSiteContent();
  return <section className="about-trusted" aria-label="Trusted companies">
    <p>{trusted.label}</p>
    <div className="about-trusted-logos">
      {trusted.logos.map((logo) => {
        if (logo.kind === "text") return <div className="about-trusted-logo about-trusted-text" key={logo.name}><span>{logo.name}</span></div>;
        if (logo.kind === "image") return <div className="about-trusted-logo" key={logo.name}><Image src={logo.src} alt={logo.alt || logo.name} width={176} height={40} /></div>;
        if (logo.name.toLowerCase() === "spawndrop") return <div className="about-trusted-logo about-trusted-brand" key={logo.name}>{"icon" in logo && logo.icon && <Image src={logo.icon} alt="" width={28} height={30} />}<Image src={logo.src} alt={logo.alt || logo.name} width={145} height={28} /></div>;
        return <div className="about-trusted-logo about-trusted-brand" key={logo.name}><Image src={logo.src} alt="" width={32} height={32} /><span>{logo.name}</span></div>;
      })}
    </div>
  </section>;
}

function WhoWeAre() {
  return <section className="about-who section-wrap" aria-labelledby="about-who-title">
    <div className="about-who-heading">
      <Eyebrow>Who We Are</Eyebrow>
      <h2 id="about-who-title">We Turn Bold Ideas Into Meaningful Digital Experiences.</h2>
    </div>
    <div className="about-who-image">
      <Image src="/assets/about/7989a.png" alt="A designer working through a digital product concept" fill sizes="(max-width: 760px) calc(100vw - 32px), 540px" />
    </div>
    <div className="about-who-copy">
      <p className="about-lead">We are a creative team of designers and developers passionate about building digital experiences that inspire, engage, and drive business growth.</p>
      <p>At our core, we believe great digital experiences go beyond beautiful visuals. They are built on understanding people, solving real problems, and creating meaningful connections between brands and their audiences. That’s why every project we take on begins with curiosity, collaboration, and a clear understanding of your vision.</p>
      <p>From intuitive user interfaces and seamless user experiences to powerful websites and scalable digital products, we combine creative thinking with technical expertise to deliver solutions that are purposeful, engaging, and built for growth.</p>
    </div>
  </section>;
}

function Partnerships() {
  const values = [
    ["Shared Vision", "We combine creative thinking with strategic direction to ensure every solution aligns with your business objectives and supports long-term growth."],
    ["Open Collaboration", "We believe in open communication, mutual trust, and seamless collaboration to turn great ideas into successful outcomes."],
    ["Long-Term Growth", "We build meaningful, long-term partnerships that support continuous growth, create lasting value, and drive shared success."],
  ];
  return <section className="about-partnerships" aria-labelledby="about-partnerships-title">
    <div className="about-partnerships-glow" aria-hidden="true" />
    <div className="about-section-inner">
      <div className="about-partnership-heading">
        <div><Eyebrow light>Visionary Partnerships</Eyebrow><h2 id="about-partnerships-title">Better Ideas Begin With Better Partnerships.</h2></div>
        <p>We believe the best digital experiences are built together. That’s why we work closely with our clients, understanding their vision, sharing ideas, and turning ambitious goals into meaningful results.</p>
      </div>
      <div className="about-values-grid">{values.map(([title, text], index) => <article key={title}><span>0{index + 1}</span><h3>{title}</h3><p>{text}</p></article>)}</div>
    </div>
  </section>;
}

function OurStory() {
  return <section className="about-story section-wrap" aria-labelledby="about-story-title">
    <div className="about-story-image"><Image src="/assets/about/66694.png" alt="The team collaborating on design and engineering" fill sizes="(max-width: 760px) calc(100vw - 32px), 600px" /></div>
    <div className="about-story-copy">
      <Eyebrow>Our Story</Eyebrow>
      <h2 id="about-story-title">Driven by Creativity. Defined by Purpose.</h2>
      <p>Our journey started with a simple belief: great design has the power to transform businesses and improve the way people interact with technology.</p>
      <p>What began as a passion for creativity and innovation has grown into a commitment to building meaningful digital experiences. Along the way, we’ve embraced new technologies, explored fresh ideas, and partnered with ambitious businesses to bring their visions to life.</p>
      <p>Today, we continue to push creative boundaries, challenge possibilities, and build digital solutions that make a lasting difference.</p>
    </div>
  </section>;
}

function ProfileCard({ member }: { member: (typeof coreMembers)[number] }) {
  return <article className="about-profile-card">
    <div className={`about-profile-portrait tone-${member.tone}`} aria-label={`${member.name} portrait placeholder`}><span>{member.initials}</span><i aria-hidden="true" /></div>
    <div className="about-profile-copy"><h3>{member.name}</h3><p>{member.role}</p></div>
  </article>;
}

function CoreMembers() {
  return <section className="about-core section-wrap" aria-labelledby="about-core-title">
    <div className="about-section-heading"><Eyebrow>Meet the Team</Eyebrow><span className="about-kicker">Core Members</span><h2 id="about-core-title">Meet the Experts Behind Our Creative Digital Agency.</h2></div>
    <div className="about-core-grid">{coreMembers.map((member) => <ProfileCard member={member} key={member.name} />)}</div>
  </section>;
}

function TeamSection() {
  return <section className="about-team section-wrap" aria-labelledby="about-team-title">
    <header className="about-team-heading"><div><span className="about-kicker">Our Team</span><h2 id="about-team-title">The Creative Minds Behind Every Great Experience.</h2></div><p>We are a team of creative designers and developers combining diverse skills to build exceptional digital experiences.</p></header>
    <div className="about-team-grid">{teamPillars.map((item) => <article key={item.number}><div className="about-team-art"><span>{item.number}</span><i aria-hidden="true" /></div><div><h3>{item.title}</h3><p>{item.text}</p></div></article>)}</div>
  </section>;
}

function AboutPageBody() {
  return <div className="about-page">
    <HomeNavbar page="about" />
    <main>
      <AboutHero />
      <TrustedCompanies />
      <WhoWeAre />
      <Partnerships />
      <OurStory />
      <CoreMembers />
      <TeamSection />
      <WhyChooseUsSection />
      <TestimonialsSection />
      <section className="contact-section about-contact" id="contact">
        <div className="contact-grid"><div className="contact-copy"><div className="contact-intro"><h2>Unlock Your Brand’s Potential at No Cost.</h2><p>Tell us what you are building and when it needs to ship. We reply within one working day.</p></div><div className="contact-details"><a href="mailto:hello@codesignforge.com"><span className="contact-detail-content"><span className="contact-email-icon"><Image src="/assets/contact/f0a1f.svg" alt="" width={10} height={10} /></span><span className="contact-detail-value">hello@codesignforge.com</span></span></a><a href="tel:+8801621942031"><span className="contact-detail-content"><Image src="/assets/contact/555d1.png" alt="" width={16} height={16} /><span className="contact-detail-value">+880 1621 942031</span></span></a></div></div><ContactForm /></div>
      </section>
    </main>
    <ServiceFooter />
  </div>;
}

export function AboutPage({ content }: { content: SiteContent }) {
  return <SiteContentProvider content={content}><AboutPageBody /></SiteContentProvider>;
}
