import type { Metadata, Viewport } from "next";
import { headers } from "next/headers";
import { Bricolage_Grotesque, Inter, Inter_Tight, Playfair_Display } from "next/font/google";
import { organizationJsonLd } from "@/lib/seo";
import { getBrandPrimary } from "@/lib/brand-colors-server";
import { brandColorProperties } from "@/lib/brand-colors";
import type { CSSProperties } from "react";
import "./globals.css";

const bricolage = Bricolage_Grotesque({
  subsets: ["latin"],
  variable: "--font-bricolage",
  display: "swap",
});

const interTight = Inter_Tight({
  subsets: ["latin"],
  variable: "--font-inter-tight",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const playfair = Playfair_Display({
  subsets: ["latin"],
  weight: ["500"],
  style: ["italic"],
  variable: "--font-playfair",
  display: "swap",
});


export const metadata: Metadata = {
  metadataBase: new URL("https://codesignforge.com"),
  icons: {
    icon: [
      { url: "/favicon-48.png", sizes: "48x48", type: "image/png" },
      { url: "/favicon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/favicon.ico", sizes: "48x48" },
    ],
    apple: "/apple-touch-icon.png",
    shortcut: "/favicon.ico",
  },
  title: "Codesign Forge | Digital Product Design & Engineering",
  description:
    "Codesign Forge partners with ambitious businesses to design, engineer, and scale digital products that drive business growth.",
  openGraph: {
    title: "Codesign Forge | Digital Product Design & Engineering",
    description:
      "Strategic product design, modern engineering, and AI powered solutions for ambitious businesses.",
    type: "website",
    locale: "en_US",
    siteName: "Codesign Forge",
  },
  twitter: {
    card: "summary_large_image",
    title: "Codesign Forge | Digital Product Design & Engineering",
    description:
      "Strategic product design, modern engineering, and AI powered solutions for ambitious businesses.",
  },
  // Search Console / Bing verification tokens are public meta values, read on
  // the server only so they never reach the client bundle as NEXT_PUBLIC vars.
  verification: {
    ...(process.env.GOOGLE_SITE_VERIFICATION ? { google: process.env.GOOGLE_SITE_VERIFICATION } : {}),
    other: {
      ...(process.env.BING_SITE_VERIFICATION ? { "msvalidate.01": process.env.BING_SITE_VERIFICATION } : {}),
    },
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#101010",
};

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  // Reading headers() opts the layout into dynamic rendering so the
  // per-request CSP nonce from middleware is applied to inline scripts.
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  const brandStyles = brandColorProperties(await getBrandPrimary()) as CSSProperties;
  return (
    <html lang="en" style={brandStyles} {...(nonce ? { nonce } : {})}>
      <body className={`${bricolage.variable} ${inter.variable} ${interTight.variable} ${playfair.variable} bg-background font-body text-foreground antialiased`}>
        <script
          type="application/ld+json"
          // eslint-disable-next-line react/no-danger
          dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationJsonLd) }}
        />
        {children}
      </body>
    </html>
  );
}
