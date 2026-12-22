import { GeistMono } from "geist/font/mono";
import type { Metadata, Viewport } from "next";

import "./globals.css";

import { MobileHeader, MobileNav } from "@/components/mobile-nav";
import { RevealObserver } from "@/components/reveal-observer";
import { SiteFooter } from "@/components/site-footer";
import { SiteSidebar } from "@/components/site-sidebar";
import { getVersion } from "@/lib/data";
import { getGuideSections } from "@/lib/guide";
import { description, siteUrl, tagline } from "@/lib/site";
import { themeInitScript } from "@/lib/theme-script";

export const metadata: Metadata = {
  metadataBase: new URL(`${siteUrl}/`),
  title: { default: `Island — ${tagline.charAt(0).toLowerCase()}${tagline.slice(1)}`, template: "%s — Island" },
  description,
  applicationName: "Island",
  openGraph: {
    type: "website",
    siteName: "Island",
    title: "Island — a calm native browser",
    description:
      "Spaces, Reader, ad and tracker blocking, research with cited reports, and an AI agent in the sidebar, in a native CEF browser that agents can drive over MCP. Open source, built in the open.",
    url: "./",
    images: [{ url: "og.png", width: 1200, height: 630, alt: "Island — a calm native browser with a built-in AI agent" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Island — a calm native browser",
    description: "Spaces, Reader, blocking, research reports, and a built-in AI agent in a native CEF browser.",
    images: ["og.png"],
  },
};

export const viewport: Viewport = {
  viewportFit: "cover",
  themeColor: [
    // Phones show the window grey above the page card; wider screens keep the lighter surface.
    { media: "(max-width: 639px) and (prefers-color-scheme: light)", color: "#EBEBEF" },
    { media: "(max-width: 639px) and (prefers-color-scheme: dark)", color: "#2A2A2D" },
    { media: "(prefers-color-scheme: light)", color: "#F6F6F8" },
    { media: "(prefers-color-scheme: dark)", color: "#252527" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  const version = getVersion();
  const guide = getGuideSections();
  return (
    <html lang="en" className={GeistMono.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body>
        <div className="shell">
          <a className="skip-link" href="#main">
            Skip to content
          </a>
          <SiteSidebar version={version} guide={guide} />
          <MobileHeader version={version} />
          <div className="page-card">
            <main id="main" className="flex-1" tabIndex={-1}>
              {children}
            </main>
            <SiteFooter />
          </div>
          <MobileNav guide={guide} />
        </div>
        <RevealObserver />
      </body>
    </html>
  );
}
