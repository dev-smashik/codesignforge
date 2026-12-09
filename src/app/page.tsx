import { HomePage } from "@/components/home/home-page";
import { getWebsiteContent } from "@/lib/website-content";
import type { Metadata } from "next";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const content = await getWebsiteContent();
  return { title: content.seo.title, description: content.seo.description, alternates: { canonical: "/" } };
}

export default async function Page() {
  const content = await getWebsiteContent();
  return <HomePage content={content} />;
}
