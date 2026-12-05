import type { Metadata } from "next";
import { AboutPage } from "@/components/about/about-page";
import { getWebsiteContent } from "@/lib/website-content";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "About Us | CoDesign Forge",
  description: "Meet the creative designers and developers behind CoDesign Forge and learn how we turn bold ideas into meaningful digital experiences.",
};

export default async function Page() {
  const content = await getWebsiteContent();
  return <AboutPage content={content} />;
}
