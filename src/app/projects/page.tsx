import type { Metadata } from "next";
import { ProjectsPage } from "@/components/projects/projects-page";
import { getWebsiteContent } from "@/lib/website-content";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const content = await getWebsiteContent();
  return { title: content.projectsPage.metaTitle, description: content.projectsPage.metaDescription };
}

export default async function Page() {
  const content = await getWebsiteContent();
  return <ProjectsPage content={content} />;
}
