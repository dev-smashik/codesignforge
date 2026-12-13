import type { Metadata } from "next";
import { ProjectsPage } from "@/components/projects/projects-page";
import { getWebsiteContent } from "@/lib/website-content";
import { pageMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const content = await getWebsiteContent();
  return pageMetadata({ title: content.projectsPage.metaTitle, description: content.projectsPage.metaDescription, path: "/projects" });
}

export default async function Page() {
  const content = await getWebsiteContent();
  return <ProjectsPage content={content} />;
}
