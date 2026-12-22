import type { Metadata } from "next";
import { Providers } from "@/components/Providers";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Analytics } from "@vercel/analytics/react";
import "./globals.css";
import { DEFAULT_OG_IMAGE } from '@/lib/seo';

const BASE_URL = "https://www.affiliatelinkmonitoring.com";

export const metadata: Metadata = {
  metadataBase: new URL(BASE_URL),
  title: {
    default: "Affiliate Link Monitoring for Blogs, Linktree & Pinterest",
    template: "%s",
  },
  description:
    "Check every affiliate link on your blog, Linktree, Pinterest or YouTube as often as hourly. Get an email when a link breaks or goes out of stock.",
  keywords: [
    "affiliate link monitor",
    "broken link checker",
    "affiliate link checker",
    "amazon link monitor",
    "out of stock detection",
    "affiliate marketing tools",
    "broken affiliate links",
    "link monitoring tool",
    "pinterest link checker",
    "linktree link checker",
  ],
  authors: [{ name: "Affiliate Link Monitor" }],
  creator: "Affiliate Link Monitor",
  openGraph: {
      images: [DEFAULT_OG_IMAGE],
    type: "website",
    locale: "en_US",
    url: BASE_URL,
    siteName: "Affiliate Link Monitor",
    title: "Affiliate Link Monitoring for Blogs, Linktree & Pinterest",
    description:
      "Check every affiliate link on your pages as often as hourly and get an email when one breaks or goes out of stock. Free plan available.",
  },
  twitter: {
    card: "summary_large_image",
    title: "Affiliate Link Monitoring for Blogs, Linktree & Pinterest",
    description:
      "Check every affiliate link as often as hourly and get an email when one breaks. Free plan available.",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
};

// JSON-LD Schemas — SoftwareApplication is injected by the homepage only
const organizationSchema = {
  "@context": "https://schema.org",
  "@type": "Organization",
  "@id": `${BASE_URL}/#organization`,
  name: "Affiliate Link Monitor",
  alternateName: "LinkMonitor",
  url: BASE_URL,
  logo: {
    "@type": "ImageObject",
    url: `${BASE_URL}/logo.png`,
    width: 512,
    height: 512,
  },
  email: "info@affiliatelinkmonitoring.com",
  foundingDate: "2026",
  // Only profiles that actually exist. Add G2 / Capterra / AlternativeTo once real listings are live.
  sameAs: [
    "https://instagram.com/affiliatelinkmonitoring",
    "https://www.producthunt.com/products/affiliate-link-monitoring",
  ],
  description:
    "We help content creators and affiliate marketers protect their revenue by automatically detecting broken links and out-of-stock products.",
};

const websiteSchema = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  "@id": `${BASE_URL}/#website`,
  name: "Affiliate Link Monitor",
  url: BASE_URL,
  publisher: {
    "@id": `${BASE_URL}/#organization`,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(organizationSchema),
          }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(websiteSchema),
          }}
        />
      </head>
      <body className="bg-slate-950 text-white min-h-screen">
        <Providers>
          <Navbar />
          <main className="pt-16">
            {children}
          </main>
          <Footer />
        </Providers>
        <Analytics />
      </body>
    </html>
  );
}
