import type { Metadata } from "next";
import { ServicePage } from "@/components/services/service-page";
import { getWebsiteContent } from "@/lib/website-content";
import { pageMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";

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
  return <ServicePage content={content} />;
}
