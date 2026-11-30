"use client";

import Image from "next/image";
import { useState } from "react";
import { HomeNavbar } from "@/components/home/home-navbar";
import { ImmersiveMotionCTA } from "@/components/home/immersive-motion-cta";
import { ContactForm } from "@/components/home/home-page";
import { SiteContentProvider, useSiteContent } from "@/components/home/site-content-provider";
import type { SiteContent } from "@/lib/site-content";

const serviceNames = [
  "UI/UX & Product Design",
  "Web & App Development",
  "Branding & Identity",
  "Webflow & Framer",
];

const serviceFaqs = [
  {
    question: "How much does a project cost?",
    answer: "Most projects start between $15k and $40k, depending on the services. You get a fixed quote at the end of week two, before any design or build work starts.",
  },
  {
    question: "How long does a project take?",
    answer: "Most engagements take around twelve weeks from kickoff to launch. The exact schedule depends on the scope, feedback cycles, and the features your product needs.",
  },
  {
    question: "Do you work with startups?",
    answer: "Yes. We partner with ambitious startups, SaaS teams, and established businesses, shaping the team and project scope around your stage and goals.",
  },
  {
    question: "Where are you based?",
    answer: "We are based in Dhaka, Bangladesh and work with teams and businesses around the world.",
  },
  {
    question: "What happens after launch?",
    answer: "We can stay on to monitor how the product is working, make improvements, and support your team as the business grows.",
  },
];

function ExpandMark({ expanded }: { expanded: boolean }) {
  return <svg className="service-page-expand" viewBox="0 0 32 32" aria-hidden="true">
    <rect x=".67" y=".67" width="30.66" height="30.66" rx="15.33" />
    {expanded ? <path d="m10.34 10.34 11.32 11.32M21.66 10.34 10.34 21.66" /> : <path d="M16 8v16M24 16H8" />}
  </svg>;
}

function ServiceOverview() {
  const content = useSiteContent();
  const [active, setActive] = useState(0);

  return <section className="service-page-overview" aria-labelledby="service-page-title">
    <div className="service-page-wrap">
      <div className="service-page-eyebrow">
        <span><i aria-hidden="true" />Services</span>
        <span>4 Services available</span>
      </div>

      <div className="service-page-intro">
        <div className="service-page-headings">
          <h1 id="service-page-title">What We Do</h1>
          <div>
            <p>We bring strategy, creativity, and technology together to transform ambitious ideas into meaningful digital experiences.</p>
            <h2>Ideas Into Impact</h2>
          </div>
        </div>
        <p className="service-page-proof">Branding · UI/UX Design · Software Development · Webflow &amp; Framer</p>
      </div>

      <div className="service-page-hero-image" role="img" aria-label="Featured service work" />

      <section className="service-page-list" aria-labelledby="our-services-heading">
        <h2 id="our-services-heading">Our Services</h2>
        <div className="service-page-accordion">
          {content.services.items.slice(0, 4).map((service, index) => {
            const expanded = active === index;
            return <article className={`service-page-item${expanded ? " is-expanded" : ""}`} key={service.title}>
              <div className="service-page-row">
                <span className="service-page-index">0{index + 1}</span>
                <div className="service-page-item-content">
                  <button type="button" className="service-page-toggle" aria-expanded={expanded} onClick={() => setActive(expanded ? -1 : index)}>
                    <span>{serviceNames[index]}</span><ExpandMark expanded={expanded} />
                  </button>
                  {expanded && <div className="service-page-details">
                    <div className="service-page-card-image" role="img" aria-label={`${serviceNames[index]} project preview`} />
                    <p className="service-page-description">{service.description}</p>
                    <ul>{service.bullets.slice(0, 4).map((bullet) => <li key={bullet}><i aria-hidden="true" />{bullet}</li>)}</ul>
                    <a className="service-page-link" href="/home#contact">See the service <span aria-hidden="true">↗</span></a>
                  </div>}
                </div>
              </div>
            </article>;
          })}
        </div>
      </section>
    </div>
  </section>;
}

function ProjectProcess() {
  const content = useSiteContent();
  return <section className="service-page-process" aria-labelledby="service-process-heading">
    <div className="service-page-wrap">
      <header>
        <h2 id="service-process-heading">{content.process.heading}</h2>
        <p>{content.process.description}</p>
      </header>
      <div className="service-page-steps">
        {content.process.steps.map((step) => <article key={step.title}>
          <div><span>{step.timeframe}</span><h3>{step.title}</h3></div>
          <p>{step.description}</p>
        </article>)}
      </div>
    </div>
  </section>;
}

function ServiceFaq() {
  const [active, setActive] = useState(0);
  return <section className="service-page-faq" aria-labelledby="service-faq-heading">
    <div className="service-page-faq-inner">
      <h2 id="service-faq-heading">Common questions</h2>
      <div className="service-page-faq-list">
        {serviceFaqs.map((item, index) => {
          const open = active === index;
          return <article className={open ? "is-open" : ""} key={item.question}>
            <button type="button" aria-expanded={open} onClick={() => setActive(open ? -1 : index)}>
              <span>{item.question}</span><span className="service-page-faq-icon" aria-hidden="true">{open ? "−" : "+"}</span>
            </button>
            {open && <p>{item.answer}</p>}
          </article>;
        })}
      </div>
    </div>
  </section>;
}

function ServiceContact() {
  const content = useSiteContent();
  return <section className="contact-section service-page-contact" id="contact">
    <div className="contact-grid">
      <div className="contact-copy">
        <div className="contact-intro"><h2>{content.contact.heading}</h2><p>{content.contact.description}</p></div>
        <div className="contact-details">
          <a href={`mailto:${content.contact.email}`}><span className="contact-detail-content"><span className="contact-email-icon"><Image src="/assets/contact/f0a1f.svg" alt="" width={10} height={10} /></span><span className="contact-detail-value">{content.contact.email}</span></span></a>
          <a href={`tel:${content.contact.phone.replaceAll(" ", "")}`}><span className="contact-detail-content"><Image src="/assets/contact/555d1.png" alt="" width={16} height={16} /><span className="contact-detail-value">{content.contact.phone}</span></span></a>
        </div>
      </div>
      <ContactForm />
    </div>
  </section>;
}

function ServiceFooter() {
  const content = useSiteContent();
  return <footer className="home-footer figma-footer service-page-footer" id="more" aria-label="Site footer">
    <div className="footer-backdrop" aria-hidden="true"><div className="footer-gradient-frame"><Image className="footer-gradient-asset" src="/assets/footer/322cd.svg" alt="" width={3375} height={4494} /></div></div>
    <div className="footer-inner">
      <div className="footer-information">
        <div className="footer-navigation">
          <div className="footer-branding">
            <div className="footer-company"><a className="footer-logo" href="/home"><Image src={content.footer.brandMark} alt="" width={46} height={46} /><span>{content.footer.brand}</span></a><p>{content.footer.description}</p></div>
            <div className="footer-social-block"><h2>{content.footer.followLabel}</h2><div className="footer-social">{content.footer.socials.map(({ src, label, href }) => <a href={href} aria-label={label} key={label}><Image src={src} alt="" width={24} height={24} /></a>)}</div></div>
          </div>
          <nav className="footer-links" aria-label="Footer navigation">{content.footer.groups.map((group) => <div className="footer-link-group" key={group.heading}><h2>{group.heading}</h2><div>{group.links.map((link) => <a href={link.href === "#home" ? "/home" : link.href.startsWith("#") ? `/home${link.href}` : link.href} key={`${link.label}-${link.href}`}>{link.label}</a>)}</div></div>)}</nav>
        </div>
        <div className="footer-meta"><a href="#more">{content.footer.terms}</a><span>{content.footer.copyright}</span><a href="#more">{content.footer.privacy}</a></div>
      </div>
    </div>
    <div className="footer-wordmark" aria-hidden="true"><Image className="footer-wordmark-image footer-wordmark-desktop" src={content.footer.wordmarkDesktop} alt="" width={3840} height={432} /><Image className="footer-wordmark-image footer-wordmark-mobile" src={content.footer.wordmarkMobile} alt="" width={2560} height={232} /></div>
  </footer>;
}

function ServicePageContent() {
  return <>
    <main className="service-page">
      <ServiceOverview />
      <ProjectProcess />
      <ImmersiveMotionCTA />
      <ServiceFaq />
      <ServiceContact />
    </main>
    <ServiceFooter />
  </>;
}

export function ServicePage({ content }: { content: SiteContent }) {
  return <SiteContentProvider content={content}><HomeNavbar page="services" /><ServicePageContent /></SiteContentProvider>;
}
