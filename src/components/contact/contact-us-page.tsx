"use client";

import Image from "next/image";
import { useState } from "react";
import { SiteContentProvider, useSiteContent } from "@/components/home/site-content-provider";
import { ContactForm } from "@/components/home/home-page";
import { HomeNavbar } from "@/components/home/home-navbar";
import { ServiceFaq, ServiceFooter } from "@/components/services/service-page";
import type { SiteContent } from "@/lib/site-content";

function ContactDetails() {
  const contact = useSiteContent().contact;
  const [copied, setCopied] = useState("");

  const copy = async (value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(value);
      window.setTimeout(() => setCopied(""), 1800);
    } catch {
      setCopied("");
    }
  };

  return <div className="contact-us-details">
    <div className="contact-us-detail-row">
      <a href={`mailto:${contact.email}`}><span className="contact-email-icon"><Image src="/assets/contact/f0a1f.svg" alt="" width={10} height={10} /></span><span>{contact.email}</span></a>
      <button type="button" aria-label="Copy email address" onClick={() => void copy(contact.email)}><Image src="/assets/contact/11f23.svg" alt="" width={16} height={16} /></button>
    </div>
    <div className="contact-us-detail-row">
      <a href={`tel:${contact.phone.replaceAll(" ", "")}`}><Image src="/assets/contact/555d1.png" alt="" width={16} height={16} /><span>{contact.phone}</span></a>
      <button type="button" aria-label="Copy phone number" onClick={() => void copy(contact.phone)}><Image src="/assets/contact/11f23.svg" alt="" width={16} height={16} /></button>
    </div>
    <span className="contact-us-copy-status" role="status">{copied ? `Copied ${copied}` : ""}</span>
  </div>;
}

function ContactPartners() {
  const logos = useSiteContent().trusted.logos;
  return <section className="contact-us-trusted" aria-label="Trusted companies">
    <div className="contact-us-logo-row">
      {logos.map((logo) => {
        if (logo.kind === "image") return <Image className={`contact-us-logo contact-us-logo-${logo.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`} src={logo.src} alt={logo.alt || logo.name} width={183} height={42} key={logo.name} />;
        if (logo.kind === "text") return <span className="contact-us-text-logo" key={logo.name}>{logo.name}</span>;
        if (logo.name.toLowerCase() === "aarsis") return <span className="contact-us-brand contact-us-aarsis" key={logo.name}><span><Image src={logo.src} alt="" width={38} height={40} /></span>{logo.name}</span>;
        if (logo.name.toLowerCase() === "spawndrop") return <span className="contact-us-brand contact-us-spawndrop" key={logo.name}>{"icon" in logo && logo.icon && <Image src={logo.icon} alt="" width={35} height={38} />}<Image src={logo.src} alt={logo.alt || logo.name} width={187} height={33} /></span>;
        return <span className="contact-us-brand" key={logo.name}><Image src={logo.src} alt="" width={40} height={40} />{logo.name}</span>;
      })}
    </div>
  </section>;
}

function ContactUsContent() {
  const content = useSiteContent();
  return <div className="contact-page">
    <HomeNavbar page="contact" />
    <main className="contact-us-page">
      <section className="contact-us-hero" aria-labelledby="contact-us-heading">
        <div className="contact-us-hero-art" aria-hidden="true"><div className="hero-glow" /><div className="contact-us-reeded-glass">{Array.from({ length: 35 }, (_, i) => <span key={i} />)}</div></div>
        <div className="contact-us-hero-copy">
          <div className="contact-us-eyebrow"><span />Get in Touch</div>
          <div className="contact-us-heading-row">
            <h1 id="contact-us-heading">Let&apos;s Build Something Great Together.</h1>
            <p>Have a project in mind or need expert design and development support? We&apos;d love to hear from you. Let&apos;s discuss your ideas and turn them into meaningful digital experiences.</p>
          </div>
        </div>
        <section className="contact-us-card" id="contact" aria-label="Contact form">
          <div className="contact-us-card-intro">
            <div className="contact-us-card-copy"><h2>{content.contact.heading}</h2><p>{content.contact.description}</p></div>
            <ContactDetails />
          </div>
          <ContactForm hideSubject />
        </section>
      </section>
      <ContactPartners />
      <section className="contact-us-connect" aria-labelledby="contact-us-connect-heading">
        <h2 id="contact-us-connect-heading">Let&apos;s connect! Email us to explore new partnerships, collaborations, or career opportunities.</h2>
        <div className="contact-us-connect-meta">
          <p>Connect for projects, collaborations, and inquiries.</p>
          <a href={`mailto:${content.contact.email}`}><span><Image src="/assets/contact/f0a1f.svg" alt="" width={18} height={18} /></span>{content.contact.email}</a>
        </div>
      </section>
      <ServiceFaq section={content.marketingFaqs.contact} contactHref="#contact" />
    </main>
    <ServiceFooter />
  </div>;
}

export function ContactUsPage({ content }: { content: SiteContent }) {
  return <SiteContentProvider content={content}><ContactUsContent /></SiteContentProvider>;
}
