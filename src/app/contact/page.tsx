import type { Metadata } from "next";
import { ContactUsPage } from "@/components/contact/contact-us-page";
import { getWebsiteContent } from "@/lib/website-content";
import { pageMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";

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
  return <ContactUsPage content={content} />;
}
