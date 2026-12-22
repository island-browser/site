import Link from "next/link";

import { links } from "@/lib/site";

const ITEMS = [
  // On phones the bottom sheet has these, so the footer drops them unless JavaScript is off.
  { href: "/docs/", label: "Guide", className: "foot-dup" },
  { href: "/changelog/", label: "Changelog", className: "foot-dup" },
  { href: "/download/", label: "Download", className: "foot-dup" },
  { href: "/privacy/", label: "Privacy" },
];

export function SiteFooter() {
  return (
    <footer className="gutter flex flex-wrap items-center gap-x-7 border-t border-line py-4 text-sm">
      <p className="mr-auto py-2 text-fg-2">Island is open source under the MIT license.</p>
      <nav aria-label="Footer">
        <ul className="flex flex-wrap gap-x-4 sm:gap-x-7">
          {ITEMS.map((item) => (
            <li key={item.href} className={item.className}>
              <Link href={item.href} className="inline-flex min-h-11 items-center hover:underline">
                {item.label}
              </Link>
            </li>
          ))}
          <li>
            <a href={links.repo} className="inline-flex min-h-11 items-center hover:underline">
              GitHub
            </a>
          </li>
          {/* Without JavaScript there is no bottom sheet: keep Features reachable below 1024px. */}
          <li className="foot-nojs lg:hidden">
            <Link href="/features/" className="inline-flex min-h-11 items-center hover:underline">
              Features
            </Link>
          </li>
        </ul>
      </nav>
    </footer>
  );
}
