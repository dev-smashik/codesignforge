import type { Metadata } from "next";
import { AboutPage } from "@/components/about/about-page";
import { getWebsiteContent } from "@/lib/website-content";
import { pageMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const { aboutPage } = await getWebsiteContent();
  return pageMetadata({ title: aboutPage.seo.title, description: aboutPage.seo.description, path: "/about" });
}

export default async function Page() {
  const content = await getWebsiteContent();
  return <AboutPage content={content} />;
}
