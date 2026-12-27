import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { ServiceDetailsPage } from "@/components/services/service-details-page";
import { findServiceBySlug, getServiceDetailCopy, serviceSlug, serviceRedirectTarget } from "@/lib/service-detail-content";
import { getWebsiteContent } from "@/lib/website-content";
import { pageMetadata, SITE_URL } from "@/lib/seo";
import { FaqJsonLd } from "@/components/seo/faq-json-ld";
import { serviceFaqItems } from "@/lib/marketing-faqs";

export const revalidate = 60;

type PageProps = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const [{ slug }, content] = await Promise.all([params, getWebsiteContent()]);
  const service = findServiceBySlug(content, slug);
  if (!service) return { title: "Service Not Found | Codesign Forge" };
  const details = getServiceDetailCopy(service, content.serviceDetails.overrides[serviceSlug(service.title)]);
  return pageMetadata({
    title: `${service.title} | Codesign Forge`,
    description: details.heroDescription,
    path: `/services/${serviceSlug(service.title)}`,
  });
}

export default async function Page({ params }: PageProps) {
  const [{ slug }, content] = await Promise.all([params, getWebsiteContent()]);
  const service = findServiceBySlug(content, slug);
  if (!service) {
    const target = serviceRedirectTarget(content, slug);
    if (target) permanentRedirect(`/services/${target}`);
    notFound();
  }
  const serviceJsonLd = {
    "@context": "https://schema.org",
    "@type": "Service",
    name: service.title,
    serviceType: service.title,
    provider: { "@id": `${SITE_URL}/#organization` },
    areaServed: "Worldwide",
    url: `${SITE_URL}/services/${serviceSlug(service.title)}`,
  };
  return (
    <>
      <FaqJsonLd items={serviceFaqItems(service, content.marketingFaqs.serviceDetails, serviceSlug(service.title))} />
      <script
        type="application/ld+json"
        // eslint-disable-next-line react/no-danger
        dangerouslySetInnerHTML={{ __html: JSON.stringify(serviceJsonLd) }}
      />
      <ServiceDetailsPage content={content} service={service} />
    </>
  );
}
