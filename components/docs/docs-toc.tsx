import { ChevronDown } from "lucide-react";

export type TocItem = { id: string; label: string };

/** A collapsible table of contents at the top of a long page: the side panel is the only column. */
export function DocsToc({ items }: { items: TocItem[] }) {
  return (
    <details className="card group mb-10">
      <summary className="flex h-11 cursor-pointer list-none items-center justify-between px-4 text-sm font-medium [&::-webkit-details-marker]:hidden">
        On this page
        <ChevronDown className="size-4 text-fg-2 group-open:rotate-180" aria-hidden />
      </summary>
      <nav aria-label="On this page" className="border-t border-line px-2 py-2">
        <ul className="grid gap-x-2 sm:grid-cols-2">
          {items.map((item) => (
            <li key={item.id}>
              <a href={`#${item.id}`} className="nav-row text-fg-2 max-sm:min-h-12">
                {item.label}
              </a>
            </li>
          ))}
        </ul>
      </nav>
    </details>
  );
}
