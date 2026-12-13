import type { Metadata } from "next";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { HomeNavbar } from "@/components/home/home-navbar";
import { SiteContentProvider } from "@/components/home/site-content-provider";
import { ServiceFooter } from "@/components/services/service-page";
import { PrivacyPolicyContent } from "@/components/legal/privacy-policy-content";
import { getWebsiteContent } from "@/lib/website-content";
import { privacyMarkdownToHtml } from "@/lib/privacy-policy";
import { pageMetadata } from "@/lib/seo";

export const revalidate = 60;

export const metadata: Metadata = pageMetadata({
  title: "Terms & Conditions | Codesign Forge",
  description: "Read the terms that govern the use of Codesign Forge website and services.",
  path: "/terms-and-conditions",
});

export default async function TermsAndConditionsPage() {
  const [content, termsMarkdown] = await Promise.all([
    getWebsiteContent(),
    readFile(join(process.cwd(), "src/content/terms-and-conditions.md"), "utf8"),
  ]);
  const termsHtml = (content as typeof content & { termsConditions?: string }).termsConditions
    ?? privacyMarkdownToHtml(termsMarkdown);
  const savedBackground = (content as typeof content & { privacyPolicyBackground?: string }).privacyPolicyBackground ?? "";
  const termsBackground = /^\/api\/media\/images\/[0-9a-f-]{36}$/i.test(savedBackground) ? savedBackground : "";

  return <SiteContentProvider content={content}>
    <div className="privacy-policy-page">
      <header className="privacy-policy-hero">
        {termsBackground && <div className="privacy-policy-hero-image" aria-hidden="true" style={{ backgroundImage: `url("${termsBackground}")` }} />}
        <div className="privacy-policy-hero-glow" aria-hidden="true" />
        <div className="privacy-policy-reeded-glass" aria-hidden="true">{Array.from({ length: 35 }, (_, index) => <span key={index} />)}</div>
        <HomeNavbar page="service-detail" />
        <div className="privacy-policy-hero-content">
          <div className="privacy-policy-eyebrow"><span aria-hidden="true" />Legal</div>
          <h1>Terms &amp; Conditions</h1>
        </div>
      </header>
      <main className="privacy-policy-main">
        <PrivacyPolicyContent html={termsHtml} />
      </main>
    </div>
    <ServiceFooter />
  </SiteContentProvider>;
}
