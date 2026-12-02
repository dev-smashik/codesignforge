import type { Metadata } from "next";
import { ContactUsPage } from "@/components/contact/contact-us-page";
import { getWebsiteContent } from "@/lib/website-content";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const content = await getWebsiteContent();
  return {
    title: "Contact Us | CoDesign Forge",
    description: content.contact.description,
  };
}

export default async function Page() {
  const content = await getWebsiteContent();
  return <ContactUsPage content={content} />;
}
