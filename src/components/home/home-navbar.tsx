"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { useSiteContent } from "@/components/home/site-content-provider";
import ShinyButton from "@/components/ui/shiny-button";

function TalkButton({ label, onClick }: { label: string; onClick?: () => void }) {
  return (
    <ShinyButton
      className="nav-shiny-cta"
      href="/booking"
      label={label}
      onClick={onClick}
      cornerRadius={8}
      fillColor="#000000"
      labelColor="#ffffff"
      accentColor="#f27f24"
      accentSoftColor="#ffdca6"
      arcWidth={6}
      sweepDuration={3.2}
      style={{
        width: "var(--talk-w, 133px)",
        height: "var(--talk-h, 48px)",
        padding: "var(--talk-pad, 0px)",
        fontSize: "var(--talk-fs, 16px)",
        lineHeight: "28px",
        fontFamily: "var(--font-bricolage), sans-serif",
      }}
    />
  );
}

export function HomeNavbar({ page = "home" }: { page?: "home" | "services" | "projects" | "about" | "service-detail" | "contact" | "booking" | "pricing" } = {}) {
  const content = useSiteContent();
  const [compact, setCompact] = useState(false);
  const [mobileHidden, setMobileHidden] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    let previousScrollY = window.scrollY;
    const updateNavbar = () => {
      const currentScrollY = window.scrollY;
      const isMobile = window.matchMedia("(max-width: 760px)").matches;

      setCompact(!isMobile && currentScrollY > 72);
      if (!isMobile || currentScrollY <= 72 || menuOpen) {
        setMobileHidden(false);
      } else {
        const scrollDelta = currentScrollY - previousScrollY;
        if (scrollDelta > 1) setMobileHidden(true);
        else if (scrollDelta < -1) setMobileHidden(false);
      }

      previousScrollY = currentScrollY;
    };

    updateNavbar();
    window.addEventListener("scroll", updateNavbar, { passive: true });
    return () => window.removeEventListener("scroll", updateNavbar);
  }, [menuOpen]);

  return (
    <header className={`home-nav-shell${page !== "home" ? " service-nav-shell" : ""}${mobileHidden ? " is-hidden-mobile" : ""}`}>
      <div className={`home-nav${page !== "home" ? " service-nav" : ""}${page === "contact" ? " contact-nav" : ""}${page === "service-detail" ? " service-detail-nav" : ""}${page === "projects" ? " project-nav" : ""}${compact ? " is-compact" : ""}`}>
        <a className="wordmark" href={page === "home" ? "#home" : "/"} aria-label="Codesign Forge home">
          {page !== "home" ? <span className="service-nav-mark" aria-hidden="true">
            <Image className="service-nav-mark-light" src={content.navigation.brandMark} alt="" width={32} height={32} />
            <Image className="service-nav-mark-dark" src="/assets/navbar-mark-dark.svg" alt="" width={32} height={32} />
          </span> : <Image src={content.navigation.brandMark} alt="" width={32} height={32} />}
          <span>{content.navigation.brand}</span>
        </a>
        <nav className={menuOpen ? "is-open" : ""} aria-label="Main navigation">
          {content.navigation.links.map(({ label, href }) => (
            <a className={(page === "projects" && label === "Projects") || (page === "about" && label === "About Us") || (page === "pricing" && label === "Pricing") ? "is-active" : undefined} href={page !== "home"
              ? ({ Services: "/services", Projects: "/projects", "About Us": "/about", Insights: "/blog", Blog: "/blog", "Case Study": "/projects", "Case Studies": "/projects", Pricing: "/pricing", More: "/home#more" } as Record<string, string>)[label] ?? href
              : label === "Services" ? "/services" : label === "Projects" ? "/projects" : label === "Pricing" ? "/pricing" : label === "Insights" || label === "Blog" ? "/blog" : label === "Case Study" || label === "Case Studies" ? "/projects" : label === "About Us" ? "/about" : href} key={label} onClick={() => setMenuOpen(false)}>
              <span>{label === "Insights" ? "Blog" : label === "Case Study" ? "Case Studies" : label}</span>
            </a>
          ))}
          <div className="nav-mobile-cta"><TalkButton label={content.navigation.cta} onClick={() => setMenuOpen(false)} /></div>
        </nav>
        <div className="nav-desktop-cta"><TalkButton label={content.navigation.cta} /></div>
        <button
          className="nav-menu-toggle"
          type="button"
          aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((open) => !open)}
        >
          <Image className="nav-menu-icon" src="/assets/hero/mobile-menu.svg" alt="" width={28} height={28} />
          <span />
          <span />
        </button>
      </div>
    </header>
  );
}
