import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProjectOverviewPage } from "@/components/projects/project-overview-page";
import { getWebsiteContent } from "@/lib/website-content";
import type { OverviewProject } from "@/lib/project-overview";

export const dynamic = "force-dynamic";

type PageProps = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const [{ slug }, content] = await Promise.all([params, getWebsiteContent()]);
  const project = content.projectsPage.items.find((item) => item.id === slug || (item as OverviewProject).slug === slug);
  if (!project) return { title: "Project Not Found | CoDesign Forge" };
  return { title: `${project.title} | CoDesign Forge`, description: project.description.replace(/<[^>]*>/g, " ").trim() };
}

export default async function Page({ params }: PageProps) {
  const [{ slug }, content] = await Promise.all([params, getWebsiteContent()]);
  const project = content.projectsPage.items.find((item) => item.id === slug || (item as OverviewProject).slug === slug);
  if (!project) notFound();
  return <ProjectOverviewPage content={content} project={project} />;
}
