import type { Metadata } from "next";

export const SITE_URL = "https://codesignforge.com";
export const SITE_NAME = "Codesign Forge";

/** Shared page metadata: canonical + Open Graph + Twitter card for every public page. */
export function pageMetadata({
  title,
  description,
  path,
  type = "website",
  image,
  imageAlt,
  keywords,
}: {
  title: string;
  description: string;
  path: string;
  type?: "website" | "article";
  /** Cover image for social/link previews. Relative paths are made absolute. */
  image?: string;
  /** Alt text for the preview image (defaults to the page title). */
  imageAlt?: string;
  /** Optional keyword list for the metadata tag. */
  keywords?: string[];
}): Metadata {
  const url = path.startsWith("http") ? path : `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;
  const imageUrl = image
    ? image.startsWith("http") ? image : `${SITE_URL}${image.startsWith("/") ? image : `/${image}`}`
    : `${SITE_URL}/opengraph-image`;
  // Custom images come from /api/og/blog, which always renders 1200x630 JPEG.
  const openGraphImages = image
    ? [{ url: imageUrl, width: 1200, height: 630, type: "image/jpeg", alt: imageAlt ?? title }]
    : [{ url: imageUrl, width: 1200, height: 630, alt: `${SITE_NAME} — Digital Product Design & Engineering` }];
  return {
    title,
    description,
    ...(keywords?.length ? { keywords } : {}),
    alternates: {
      canonical: url,
      types: { "application/rss+xml": `${SITE_URL}/blog/feed.xml` },
    },
    openGraph: {
      title,
      description,
      url,
      siteName: SITE_NAME,
      type,
      locale: "en_US",
      images: openGraphImages,
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [imageUrl],
    },
  };
}

export const organizationJsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": `${SITE_URL}/#organization`,
      name: SITE_NAME,
      url: SITE_URL,
      logo: `${SITE_URL}/favicon-192.png`,
      description:
        "Codesign Forge is a digital product design and engineering agency based in Dhaka, Bangladesh, working worldwide. It partners with startups, SaaS companies, and growing businesses to design, build, and scale digital products — UI/UX design, branding, web and software development, Webflow/Framer builds, and AI-powered solutions.",
      slogan: "We design, engineer and scale digital products that drive business growth.",
      knowsAbout: [
        "UI/UX Product Design",
        "Branding & Identity",
        "Web Application Development",
        "Mobile App Design",
        "Webflow Development",
        "Framer Development",
        "Design Systems",
        "SaaS Product Design",
        "AI-powered Products",
        "UX Audits",
      ],
      email: "hello@codesignforge.com",
      telephone: "+8801621942031",
      sameAs: [
        "https://www.facebook.com/CoDesignForge",
        "https://www.instagram.com/codesignforge/",
        "https://x.com/CoDesignForge",
        "https://www.linkedin.com/company/codesignforge",
        "https://www.behance.net/codesignforge",
        "https://dribbble.com/codesignforge",
      ],
      contactPoint: {
        "@type": "ContactPoint",
        email: "hello@codesignforge.com",
        telephone: "+8801621942031",
        contactType: "sales",
        areaServed: "Worldwide",
      },
    },
    {
      "@type": "WebSite",
      "@id": `${SITE_URL}/#website`,
      url: SITE_URL,
      name: SITE_NAME,
      publisher: { "@id": `${SITE_URL}/#organization` },
      inLanguage: "en",
    },
    {
      "@type": "ProfessionalService",
      "@id": `${SITE_URL}/#business`,
      name: SITE_NAME,
      url: SITE_URL,
      email: "hello@codesignforge.com",
      telephone: "+8801621942031",
      priceRange: "$$",
      areaServed: "Worldwide",
      address: {
        "@type": "PostalAddress",
        addressLocality: "Dhaka",
        addressCountry: "BD",
      },
    },
  ],
};
