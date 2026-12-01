import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ServiceDetailsPage } from "@/components/services/service-details-page";
import { findServiceBySlug, getServiceDetailCopy, serviceSlug } from "@/lib/service-detail-content";
import { getWebsiteContent } from "@/lib/website-content";

export const dynamic = "force-dynamic";

type PageProps = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const [{ slug }, content] = await Promise.all([params, getWebsiteContent()]);
  const service = findServiceBySlug(content, slug);
  if (!service) return { title: "Service Not Found | CoDesign Forge" };
  const details = getServiceDetailCopy(service, content.serviceDetails.overrides[serviceSlug(service.title)]);
  return { title: `${service.title} | CoDesign Forge`, description: details.heroDescription };
}

export default async function Page({ params }: PageProps) {
  const [{ slug }, content] = await Promise.all([params, getWebsiteContent()]);
  const service = findServiceBySlug(content, slug);
  if (!service) notFound();
  return <ServiceDetailsPage content={content} service={service} />;
}
