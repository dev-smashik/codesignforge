import type { Metadata } from "next";
import { ProjectsPage } from "@/components/projects/projects-page";
import { getWebsiteContent } from "@/lib/website-content";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Projects | CoDesign Forge",
  description: "Explore digital products, brands, and experiences designed and built by CoDesign Forge.",
};

export default async function Page() {
  const content = await getWebsiteContent();
  return <ProjectsPage content={content} />;
}
