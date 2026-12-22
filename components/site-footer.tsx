import Link from "next/link";

import { links } from "@/lib/site";

const ITEMS = [
  { href: "/docs/", label: "Guide" },
  { href: "/changelog/", label: "Changelog" },
  { href: "/download/", label: "Download" },
  { href: "/privacy/", label: "Privacy" },
];

export function SiteFooter() {
  return (
    <footer className="gutter flex flex-wrap items-center gap-x-7 border-t border-line py-4 text-sm">
      <p className="mr-auto py-2 text-fg-2">Island is open source under the MIT license.</p>
      <nav aria-label="Footer">
        <ul className="flex flex-wrap gap-x-4 sm:gap-x-7">
          {ITEMS.map((item) => (
            <li key={item.href}>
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
        </ul>
      </nav>
    </footer>
  );
}
