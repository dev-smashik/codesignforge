import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProjectOverviewPage } from "@/components/projects/project-overview-page";
import { getWebsiteContent } from "@/lib/website-content";
import { type OverviewProject } from "@/lib/project-overview";
import { pageMetadata, SITE_URL } from "@/lib/seo";
import { FaqJsonLd } from "@/components/seo/faq-json-ld";
import { projectFaqItems } from "@/lib/marketing-faqs";

export const revalidate = 60;

type PageProps = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const [{ slug }, content] = await Promise.all([params, getWebsiteContent()]);
  const project = content.projectsPage.items.find((item) => item.id === slug || (item as OverviewProject).slug === slug);
  if (!project) return { title: "Project Not Found | Codesign Forge" };
  return pageMetadata({
    title: `${project.title} | Codesign Forge`,
    description: project.description.replace(/<[^>]*>/g, " ").trim(),
    path: `/projects/${encodeURIComponent((project as OverviewProject).slug?.trim() || project.id)}`,
    type: "article",
  });
}

export default async function Page({ params }: PageProps) {
  const [{ slug }, content] = await Promise.all([params, getWebsiteContent()]);
  const project = content.projectsPage.items.find((item) => item.id === slug || (item as OverviewProject).slug === slug);
  if (!project) notFound();
  const caseStudyJsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CreativeWork",
        name: project.title,
        description: project.description.replace(/<[^>]*>/g, " ").trim(),
        author: { "@id": `${SITE_URL}/#organization` },
        creator: { "@id": `${SITE_URL}/#organization` },
        url: `${SITE_URL}/projects/${encodeURIComponent((project as OverviewProject).slug?.trim() || project.id)}`,
        ...(project.image?.startsWith("http") || project.image?.startsWith("/") ? { image: project.image.startsWith("http") ? project.image : `${SITE_URL}${project.image}` } : {}),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: `${SITE_URL}/` },
          { "@type": "ListItem", position: 2, name: "Projects", item: `${SITE_URL}/projects` },
          { "@type": "ListItem", position: 3, name: project.title, item: `${SITE_URL}/projects/${encodeURIComponent((project as OverviewProject).slug?.trim() || project.id)}` },
        ],
      },
    ],
  };
  return (
    <>
      <FaqJsonLd items={projectFaqItems(project)} />
      <script
        type="application/ld+json"
        // eslint-disable-next-line react/no-danger
        dangerouslySetInnerHTML={{ __html: JSON.stringify(caseStudyJsonLd) }}
      />
      <ProjectOverviewPage content={content} project={project} />
    </>
  );
}
