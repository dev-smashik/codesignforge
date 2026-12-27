import { FaqJsonLd } from "@/components/seo/faq-json-ld";
import { HomePage } from "@/components/home/home-page";
import { getWebsiteContent } from "@/lib/website-content";
import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";

export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  const content = await getWebsiteContent();
  return pageMetadata({ title: content.seo.title, description: content.seo.description, path: "/" });
}

export default async function Page() {
  const content = await getWebsiteContent();
  return (
    <>
      <FaqJsonLd items={content.marketingFaqs.home.items} />
      <HomePage content={content} />
    </>
  );
}
