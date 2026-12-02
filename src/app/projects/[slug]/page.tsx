import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProjectOverviewPage } from "@/components/projects/project-overview-page";
import { getWebsiteContent } from "@/lib/website-content";

export const dynamic = "force-dynamic";

type PageProps = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const [{ slug }, content] = await Promise.all([params, getWebsiteContent()]);
  const project = content.projectsPage.items.find((item) => item.id === slug);
  if (!project) return { title: "Project Not Found | CoDesign Forge" };
  return { title: `${project.title} | CoDesign Forge`, description: project.description.replace(/<[^>]*>/g, " ").trim() };
}

export default async function Page({ params }: PageProps) {
  const [{ slug }, content] = await Promise.all([params, getWebsiteContent()]);
  const project = content.projectsPage.items.find((item) => item.id === slug);
  if (!project) notFound();
  return <ProjectOverviewPage content={content} project={project} />;
}
