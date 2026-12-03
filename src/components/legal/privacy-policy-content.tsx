import { sanitizeRichTextHtml } from "@/lib/rich-text";

export function PrivacyPolicyContent({ html }: { html: string }) {
  return <div className="privacy-policy-copy" dangerouslySetInnerHTML={{ __html: sanitizeRichTextHtml(html) }} />;
}
