import Link from "next/link";

import type { GuideSection } from "@/lib/guide";

/** The user guide's contents (from SUMMARY.md), shown inside the site panel on /docs/ pages. */
export function GuideNav({ sections, path }: { sections: GuideSection[]; path: string }) {
  const current = (href: string) => (href === path ? "page" : undefined);
  return (
    <div className="space-y-4">
      {sections.map((section) => (
        <div key={section.title ?? "top"}>
          {section.title && <p className="nav-label">{section.title}</p>}
          <ul className="space-y-0.5">
            {section.items
              // The landing page is the "Guide" row above.
              .filter((item) => item.slug)
              .map((item) => (
                <li key={item.file}>
                  <Link
                    href={item.href}
                    aria-current={current(item.href)}
                    style={item.depth ? { paddingLeft: `${10 + item.depth * 12}px` } : undefined}
                    className="nav-row justify-between"
                  >
                    <span>{item.title}</span>
                    {item.planned && <span className="text-[11px] font-normal text-fg-2">Planned</span>}
                  </Link>
                </li>
              ))}
          </ul>
        </div>
      ))}
      <div>
        <p className="nav-label">More</p>
        <Link href="/docs/technical/" className="nav-row" aria-current={current("/docs/technical/")}>
          Technical reference
        </Link>
      </div>
    </div>
  );
}
