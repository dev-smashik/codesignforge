import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getWebsiteContent } from "@/lib/website-content";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Redirecting to Cal.com | Codesign Forge",
  robots: { index: false, follow: false },
};

export default async function Page() {
  const content = await getWebsiteContent();
  let destination = "https://cal.com/codesignforge/30min";
  try {
    const configured = new URL(content.bookingUrl);
    if (configured.protocol === "https:" && (configured.hostname === "cal.com" || configured.hostname.endsWith(".cal.com"))) {
      destination = configured.toString();
    }
  } catch {
    // Keep the default Cal.com destination if the saved URL is invalid.
  }
  redirect(destination);
}
