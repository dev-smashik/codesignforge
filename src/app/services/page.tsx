import type { Metadata } from "next";
import { ServicePage } from "@/components/services/service-page";
import { getWebsiteContent } from "@/lib/website-content";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: "Services | CoDesign Forge",
    description: "Explore CoDesign Forge's product design, software development, branding, Webflow, and Framer services.",
  };
}

export default async function Page() {
  const content = await getWebsiteContent();
  return <ServicePage content={content} />;
}
