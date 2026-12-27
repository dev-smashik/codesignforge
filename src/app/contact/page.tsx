import type { Metadata } from "next";
import { ContactUsPage } from "@/components/contact/contact-us-page";
import { getWebsiteContent } from "@/lib/website-content";
import { pageMetadata } from "@/lib/seo";
import { FaqJsonLd } from "@/components/seo/faq-json-ld";

export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  const content = await getWebsiteContent();
  return pageMetadata({
    title: "Contact Us | Codesign Forge",
    description: content.contact.description,
    path: "/contact",
  });
}

export default async function Page() {
  const content = await getWebsiteContent();
  return <><FaqJsonLd items={content.marketingFaqs.contact.items} /><ContactUsPage content={content} /></>;
}
