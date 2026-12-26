import type { Metadata } from "next";

import {
  Agents,
  Availability,
  Hero,
  PrivacySection,
  Research,
  Spaces,
} from "@/components/home/sections";
import { OldAnchors } from "@/components/old-anchors";
import { getVersion } from "@/lib/data";
import { absoluteUrl, description, links } from "@/lib/site";
import { pageMetadata } from "@/lib/metadata";

export const metadata: Metadata = pageMetadata({
  path: "/",
  description,
  socialTitle: "Island — a browser for you and your agent",
});

export default function HomePage() {
  const version = getVersion();
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: "Island",
    applicationCategory: "BrowserApplication",
    operatingSystem: "macOS, Windows, Linux",
    url: absoluteUrl("/"),
    downloadUrl: absoluteUrl("/download/"),
    releaseNotes: absoluteUrl("/changelog/"),
    description,
    softwareVersion: version,
    license: "https://opensource.org/licenses/MIT",
    isAccessibleForFree: true,
    offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
    author: { "@type": "Organization", name: "Island contributors" },
    codeRepository: links.repo,
  };

  return (
    <div className="frame">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      <OldAnchors />
      <Hero version={version} />
      <Research />
      <Agents />
      <Spaces />
      <PrivacySection />
      <Availability version={version} />
    </div>
  );
}
