"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { AnimatedLightStroke } from "@/components/home/animated-light-stroke";
import { useSiteContent } from "@/components/home/site-content-provider";

function TalkButton({ label, onClick }: { label: string; onClick?: () => void }) {
  return (
    <a
      className="nav-talk-button"
      href="#contact"
      onClick={onClick}
    >
      <span>{label}</span>
      <AnimatedLightStroke />
      <Image src="/assets/case-studies/1e04d.svg" alt="" width={24} height={24} />
    </a>
  );
}

export function HomeNavbar() {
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
    <header className={`home-nav-shell${mobileHidden ? " is-hidden-mobile" : ""}`}>
      <div className={`home-nav${compact ? " is-compact" : ""}`}>
        <a className="wordmark" href="#home" aria-label="CoDesign Forge home">
          <Image src={content.navigation.brandMark} alt="" width={32} height={32} />
          <span>{content.navigation.brand}</span>
        </a>
        <nav className={menuOpen ? "is-open" : ""} aria-label="Main navigation">
          {content.navigation.links.map(({ label, href }) => (
            <a href={href} key={label} onClick={() => setMenuOpen(false)}>
              <span>{label === "Insights" ? "Case Study" : label}</span>
              {label === "Services" && <span className="nav-chevron" aria-hidden="true"><Image src="/assets/navbar-chevron.svg" alt="" width={16} height={16} /></span>}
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
