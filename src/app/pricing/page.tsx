import type { Metadata } from "next";
import { PricingPage } from "@/components/pricing/pricing-page";
import { getWebsiteContent } from "@/lib/website-content";
import { pageMetadata, SITE_URL } from "@/lib/seo";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  return pageMetadata({
    title: "Pricing | Codesign Forge",
    description: "Explore clear monthly and yearly pricing for product design and development support.",
    path: "/pricing",
  });
}

// Keep in sync with the visible FAQ in src/components/pricing/pricing-page.tsx
const pricingFaqs = [
  { question: "How much does a project cost?", answer: "We offer two ways to work together. Our monthly subscription plans start at $2,900/month for ongoing design and development support. For a fixed-scope project, most engagements start between $15k and $40k depending on the services, and you get a fixed quote at the end of week two, before any design or build work starts. Smaller tasks can start from $2K — tell us your budget in the contact form and we will recommend the right fit." },
  { question: "How long does a project take?", answer: "Most engagements take around twelve weeks from kickoff to launch. The exact schedule depends on the scope, feedback cycles, and the features your product needs." },
  { question: "Do you work with startups?", answer: "Yes. We partner with ambitious startups, SaaS teams, and established businesses, shaping the team and project scope around your stage and goals." },
  { question: "Where are you based?", answer: "We are based in Dhaka, Bangladesh and work with teams and businesses around the world." },
  { question: "What happens after launch?", answer: "We can stay on to monitor how the product is working, make improvements, and support your team as the business grows." },
];

const pricingJsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "FAQPage",
      mainEntity: pricingFaqs.map((faq) => ({
        "@type": "Question",
        name: faq.question,
        acceptedAnswer: { "@type": "Answer", text: faq.answer },
      })),
    },
    {
      "@type": "Product",
      name: "Codesign Forge Subscription",
      description: "Monthly subscription for product design and development support.",
      brand: { "@type": "Brand", name: "Codesign Forge" },
      offers: [
        { "@type": "Offer", name: "Starter", price: "2900", priceCurrency: "USD", url: `${SITE_URL}/pricing` },
        { "@type": "Offer", name: "Professional", price: "5900", priceCurrency: "USD", url: `${SITE_URL}/pricing` },
        { "@type": "Offer", name: "Business", price: "9900", priceCurrency: "USD", url: `${SITE_URL}/pricing` },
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
      <PricingPage content={content} />
    </>
  );
}
