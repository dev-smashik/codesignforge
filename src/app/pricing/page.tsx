import type { Metadata } from "next";
import { PricingPage } from "@/components/pricing/pricing-page";
import { getWebsiteContent } from "@/lib/website-content";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: "Pricing | Codesign Forge",
    description: "Explore clear monthly and yearly pricing for product design and development support.",
  };
}

export default async function Page() {
  const content = await getWebsiteContent();
  return <PricingPage content={content} />;
}
