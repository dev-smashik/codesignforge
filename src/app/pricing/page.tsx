import type { Metadata } from "next";
import { FaqJsonLd } from "@/components/seo/faq-json-ld";
import { PricingPage } from "@/components/pricing/pricing-page";
import { getWebsiteContent } from "@/lib/website-content";
import { pageMetadata, SITE_URL } from "@/lib/seo";
import { pricingRates } from "@/lib/pricing-rates";
import { resolvePricingFaqs } from "@/lib/marketing-faqs";

export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  return pageMetadata({
    title: "Pricing | Codesign Forge",
    description: "Explore clear monthly and yearly pricing for product design and development support.",
    path: "/pricing",
  });
}

const pricingJsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Product",
      name: "Codesign Forge Subscription",
      description: "Monthly subscription for product design and development support.",
      brand: { "@type": "Brand", name: "Codesign Forge" },
      offers: [
        ...Object.entries(pricingRates).map(([name, price]) => ({
          "@type": "Offer", name, price: String(price), priceCurrency: "USD", url: `${SITE_URL}/pricing`,
        })),
      ],
    },
  ],
};

export default async function Page() {
  const content = await getWebsiteContent();
  return (
    <>
      <script
        type="application/ld+json"
        // eslint-disable-next-line react/no-danger
        dangerouslySetInnerHTML={{ __html: JSON.stringify(pricingJsonLd) }}
      />
      <FaqJsonLd items={resolvePricingFaqs(content.marketingFaqs.pricing.items)} />
      <PricingPage content={content} />
    </>
  );
}
