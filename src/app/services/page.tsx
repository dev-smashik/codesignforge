import type { Metadata } from "next";
import { ServicePage } from "@/components/services/service-page";
import { getWebsiteContent } from "@/lib/website-content";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const content = await getWebsiteContent();
  return {
    title: content.servicePage.seo.title,
    description: content.servicePage.seo.description,
  };
}

export default async function Page() {
  const content = await getWebsiteContent();
  return <ServicePage content={content} />;
}
