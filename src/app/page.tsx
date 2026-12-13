import { HomePage } from "@/components/home/home-page";
import { getWebsiteContent } from "@/lib/website-content";
import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const content = await getWebsiteContent();
  return pageMetadata({ title: content.seo.title, description: content.seo.description, path: "/" });
}

export default async function Page() {
  const content = await getWebsiteContent();
  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: (content.faq?.items ?? []).map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: { "@type": "Answer", text: (item.answer ?? []).join("\n\n") },
    })),
  };
  return (
    <>
      <script
        type="application/ld+json"
        // eslint-disable-next-line react/no-danger
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />
      <HomePage content={content} />
    </>
  );
}
