"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { useSiteContent } from "@/components/home/site-content-provider";
import ShinyButton from "@/components/ui/shiny-button";

/** Single canonical navigation for every page (labels/hrefs are fixed in code so the menu is identical site-wide). */
const NAV_LINKS = [
  { label: "Services", href: "/services" },
  { label: "Projects", href: "/projects" },
  { label: "Blog", href: "/blog" },
  { label: "Pricing", href: "/pricing" },
  { label: "About Us", href: "/about" },
] as const;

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

export function HomeNavbar({ page = "home" }: { page?: "home" | "services" | "projects" | "about" | "service-detail" | "contact" | "booking" | "pricing" | "blog" } = {}) {
  const content = useSiteContent();
  const pathname = usePathname() ?? "";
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
        <Link className="wordmark" href="/" aria-label="Codesign Forge home">
          {page !== "home" ? <span className="service-nav-mark" aria-hidden="true">
            <Image className="service-nav-mark-light" src={content.navigation.brandMark} alt="" width={32} height={32} />
            <Image className="service-nav-mark-dark" src="/assets/navbar-mark-dark.svg" alt="" width={32} height={32} />
          </span> : <Image src={content.navigation.brandMark} alt="" width={32} height={32} />}
          <span>{content.navigation.brand}</span>
        </Link>
        <nav className={menuOpen ? "is-open" : ""} aria-label="Main navigation">
          {NAV_LINKS.map(({ label, href }) => {
            const isActive = pathname === href || pathname.startsWith(`${href}/`);
            return (
              <a className={isActive ? "is-active" : undefined} href={href} aria-current={isActive ? "page" : undefined} key={href} onClick={() => setMenuOpen(false)}>
                <span>{label}</span>
              </a>
            );
          })}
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
