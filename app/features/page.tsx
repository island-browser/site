import type { Metadata } from "next";

import { ComingNext, Features } from "@/components/home/features";
import { Band } from "@/components/section";
import { getVersion } from "@/lib/data";
import { pageMetadata } from "@/lib/metadata";

export const metadata: Metadata = pageMetadata({
  title: "Features",
  path: "/features/",
  socialTitle: "Island features",
  description: "Everything in the current Island release, and what is planned next.",
});

export default function FeaturesPage() {
  return (
    <div className="frame">
      <Band id="features" labelledBy="features-title" className="!border-t-0">
        <Features version={getVersion()} />
      </Band>
      <ComingNext />
    </div>
  );
}
