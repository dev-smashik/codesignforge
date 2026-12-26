"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { HomeNavbar } from "@/components/home/home-navbar";
import { ImmersiveMotionCTA } from "@/components/home/immersive-motion-cta";
import { ContactForm } from "@/components/home/home-page";
import { SiteContentProvider, useSiteContent } from "@/components/home/site-content-provider";
import type { SiteContent } from "@/lib/site-content";
import { serviceSlug } from "@/lib/service-detail-content";

function ExpandMark({ expanded }: { expanded: boolean }) {
  return <svg className="service-page-expand" viewBox="0 0 32 32" aria-hidden="true">
    <rect x=".67" y=".67" width="30.66" height="30.66" rx="15.33" />
    {expanded ? <path d="m10.34 10.34 11.32 11.32M21.66 10.34 10.34 21.66" /> : <path d="M16 8v16M24 16H8" />}
  </svg>;
}

function ServiceOverview() {
  const content = useSiteContent();
  const page = content.servicePage;
  const [active, setActive] = useState(0);

  return <section className="service-page-overview" aria-labelledby="service-page-title">
    <div className="service-page-wrap">
      <div className="service-page-eyebrow">
        <span><i aria-hidden="true" />{page.overview.eyebrow}</span>
        <span>{page.services.items.length} {page.overview.availableLabel}</span>
      </div>

      <div className="service-page-intro">
        <div className="service-page-headings">
          <h1 id="service-page-title">{page.overview.heading}</h1>
          <div>
            <p>{page.overview.description}</p>
            <h2>{page.overview.impactHeading}</h2>
          </div>
        </div>
        <p className="service-page-proof">{page.overview.proof}</p>
      </div>

      <div className="service-page-hero-image" role="img" aria-label={page.overview.imageAlt} style={page.overview.imageSrc ? { backgroundImage: `url("${page.overview.imageSrc}")` } : undefined} />

      <section className="service-page-list" aria-labelledby="our-services-heading">
        <h2 id="our-services-heading">{page.services.heading}</h2>
        <div className="service-page-accordion">
          {page.services.items.map((service, index) => {
            const expanded = active === index;
            return <article className={`service-page-item${expanded ? " is-expanded" : ""}`} key={service.title}>
              <div className="service-page-row">
                <span className="service-page-index">0{index + 1}</span>
                <div className="service-page-item-content">
                  <button type="button" className="service-page-toggle" aria-expanded={expanded} onClick={() => setActive(expanded ? -1 : index)}>
                    <span>{service.title}</span><ExpandMark expanded={expanded} />
                  </button>
                  {expanded && <div className="service-page-details">
                    <div className="service-page-card-image" role="img" aria-label={service.imageAlt} style={service.imageSrc ? { backgroundImage: `url("${service.imageSrc}")` } : undefined} />
                    <p className="service-page-description">{service.description}</p>
                    <ul>{service.bullets.slice(0, 4).map((bullet) => <li key={bullet}><i aria-hidden="true" />{bullet}</li>)}</ul>
                    <a className="service-page-link" href={`/services/${serviceSlug(service.title)}`}>{page.services.itemAction} <span aria-hidden="true">↗</span></a>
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
  const process = content.servicePage.process;
  return <section className="service-page-process" aria-labelledby="service-process-heading">
    <div className="service-page-wrap">
      <header>
        <h2 id="service-process-heading">{process.heading}</h2>
        <p>{process.description}</p>
      </header>
      <div className="service-page-steps">
        {process.steps.map((step) => <article key={step.title}>
          <div><span>{step.timeframe}</span><h3>{step.title}</h3></div>
          <p>{step.description}</p>
        </article>)}
      </div>
    </div>
  </section>;
}

export function ServiceFaq() {
  const content = useSiteContent();
  const faq = content.servicePage.faq;
  const [active, setActive] = useState(0);
  return <section className="service-page-faq" aria-labelledby="service-faq-heading">
    <div className="service-page-faq-inner">
      <h2 id="service-faq-heading">{faq.heading}</h2>
      <div className="service-page-faq-list">
        {faq.items.map((item, index) => {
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

export function ServiceContact() {
  const content = useSiteContent();
  const contact = content.servicePage.contact;
  return <section className="contact-section service-page-contact" id="contact">
    <div className="contact-grid">
      <div className="contact-copy">
        <div className="contact-intro"><h2>{contact.heading}</h2><p>{contact.description}</p></div>
        <div className="contact-details">
          <a href={`mailto:${contact.email}`}><span className="contact-detail-content"><span className="contact-email-icon"><Image src="/assets/contact/f0a1f.svg" alt="" width={10} height={10} /></span><span className="contact-detail-value">{contact.email}</span></span></a>
          <a href={`tel:${contact.phone.replaceAll(" ", "")}`}><span className="contact-detail-content"><Image src="/assets/contact/555d1.png" alt="" width={16} height={16} /><span className="contact-detail-value">{contact.phone}</span></span></a>
        </div>
      </div>
      <ContactForm contentOverride={contact} />
    </div>
  </section>;
}

export function ServiceFooter() {
  const footer = useSiteContent().servicePage.footer;
  return <footer className="home-footer figma-footer service-page-footer" id="more" aria-label="Site footer">
    <div className="footer-backdrop" aria-hidden="true"><div className="footer-gradient-frame"><Image className="footer-gradient-asset" src="/assets/footer/322cd.svg" alt="" width={3375} height={4494} /></div></div>
    <div className="footer-reeded-glass" aria-hidden="true">{Array.from({ length: 35 }, (_, index) => <span key={index} />)}</div>
    <div className="footer-inner">
      <div className="footer-information">
        <div className="footer-navigation">
          <div className="footer-branding">
            <div className="footer-company"><Link className="footer-logo" href="/"><Image src={footer.brandMark} alt="" width={46} height={46} /><span>{footer.brand}</span></Link><p>{footer.description}</p></div>
            <div className="footer-social-block"><h2>{footer.followLabel}</h2><div className="footer-social">{footer.socials.map(({ src, label, href }) => <a href={href} aria-label={label} key={label}><Image src={src} alt="" width={24} height={24} /></a>)}</div></div>
          </div>
      <nav className="footer-links" aria-label="Footer navigation">{footer.groups.map((group) => <div className="footer-link-group" key={group.heading}><h2>{group.heading}</h2><div>{group.links.map((link) => <a href={link.label.toLowerCase() === "contact" ? "/contact" : link.label === "About Us" ? "/about" : link.label === "Pricing" ? "/pricing" : link.href === "#home" ? "/" : link.href.startsWith("#") ? `${link.href}` : link.href} key={`${link.label}-${link.href}`}>{link.label}</a>)}</div></div>)}</nav>
        </div>
        <div className="footer-meta"><a href="/terms-and-conditions">{footer.terms}</a><span>{footer.copyright}</span><a href="/privacy-policy">{footer.privacy}</a></div>
      </div>
    </div>
    <div className="footer-wordmark" aria-hidden="true"><Image className="footer-wordmark-image footer-wordmark-desktop" src={footer.wordmarkDesktop} alt="" width={3840} height={432} /><Image className="footer-wordmark-image footer-wordmark-mobile" src={footer.wordmarkMobile} alt="" width={2560} height={232} /></div>
  </footer>;
}

function ServicePageContent() {
  const content = useSiteContent();
  return <>
    <main className="service-page">
      <ServiceOverview />
      <ProjectProcess />
      <ImmersiveMotionCTA contentOverride={content.servicePage.cta} />
      <ServiceFaq />
      <ServiceContact />
    </main>
    <ServiceFooter />
  </>;
}

export function ServicePage({ content }: { content: SiteContent }) {
  return <SiteContentProvider content={content}><HomeNavbar page="services" /><ServicePageContent /></SiteContentProvider>;
}
