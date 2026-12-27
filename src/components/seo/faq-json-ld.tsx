import { faqStructuredData, type FaqItem } from "@/lib/marketing-faqs";

export function FaqJsonLd({ items }: { items: FaqItem[] }) {
  if (!items.length) return null;
  return <script type="application/ld+json" dangerouslySetInnerHTML={{
    __html: JSON.stringify(faqStructuredData(items)).replace(/</g, "\\u003c"),
  }} />;
}
