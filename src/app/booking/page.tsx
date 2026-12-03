import type { Metadata } from "next";
import { BookingPage } from "@/components/booking/booking-page";
import { SiteContentProvider } from "@/components/home/site-content-provider";
import { getWebsiteContent } from "@/lib/website-content";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Book a Strategy Call | CoDesign Forge",
  description: "Schedule a free 30-minute discovery call with the CoDesign Forge team.",
};

export default async function Page() {
  const content = await getWebsiteContent();
  return <SiteContentProvider content={content}><BookingPage /></SiteContentProvider>;
}
