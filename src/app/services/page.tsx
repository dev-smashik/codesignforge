import type { Metadata } from "next";
import { ServicePage } from "@/components/services/service-page";
import { getWebsiteContent } from "@/lib/website-content";
import { pageMetadata } from "@/lib/seo";
import { FaqJsonLd } from "@/components/seo/faq-json-ld";

export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  const content = await getWebsiteContent();
  return pageMetadata({
    title: content.servicePage.seo.title,
    description: content.servicePage.seo.description,
    path: "/services",
  });
}

export default async function Page() {
  const content = await getWebsiteContent();
  return <><FaqJsonLd items={content.marketingFaqs.services.items} /><ServicePage content={content} /></>;
}
