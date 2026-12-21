import Link from "next/link";
import { serviceSlug } from "@/lib/service-detail-content";

type ServiceLink = { title: string; description?: string };

const normalize = (value: string) =>
  value.toLowerCase().normalize("NFKC").replace(/[^a-z0-9]+/g, " ").trim();

/**
 * Links the article to services whose titles share words with its tags.
 * Only real services passed in are ever linked, and nothing renders when
 * there is no honest match - no forced internal links.
 */
export function RelatedServices({ tags, services }: { tags: string[]; services: ServiceLink[] }) {
  const tagWords = new Set(tags.flatMap((tag) => normalize(tag).split(" ")).filter((word) => word.length > 1));
  if (tagWords.size === 0) return null;

  const seen = new Set<string>();
  const matches = services
    .map((service) => {
      const slug = serviceSlug(service.title);
      const score = normalize(service.title).split(" ").filter((word) => word.length > 1 && tagWords.has(word)).length;
      return { service, slug, score };
    })
    .filter(({ slug, score }) => {
      if (score === 0 || seen.has(slug)) return false;
      seen.add(slug);
      return true;
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 2)
    .map(({ service }) => service);

  if (matches.length === 0) return null;

  return (
    <aside className="blog-related-services" aria-labelledby="blog-related-services-title">
      <h2 id="blog-related-services-title">Related services</h2>
      <ul>
        {matches.map((service) => (
          <li key={service.title}>
            <Link href={`/services/${serviceSlug(service.title)}`}>
              <span className="blog-related-service-title">{service.title}</span>
              {service.description && <span className="blog-related-service-desc">{service.description}</span>}
            </Link>
          </li>
        ))}
      </ul>
    </aside>
  );
}
