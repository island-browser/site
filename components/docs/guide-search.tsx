"use client";

import { Search } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { searchGuide, type GuideTopic } from "@/lib/guide-search";

/** Searches the guide's titles, sections and summaries. The query stays in this page. */
export function GuideSearch({ topics }: { topics: GuideTopic[] }) {
  const [query, setQuery] = useState("");
  const router = useRouter();
  const matches = searchGuide(topics, query);

  return (
    <div className="mb-8">
      <div className="flex h-11 items-center gap-3 rounded-[10px] border border-line-strong px-3 text-fg-2 focus-within:border-accent">
        <Search className="size-4 flex-none" aria-hidden />
        <input
          type="search"
          aria-label="Search the Island guide"
          placeholder="Search the Island guide"
          autoComplete="off"
          className="w-full min-w-0 text-base text-fg outline-none placeholder:text-fg-2"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.nativeEvent.isComposing && matches.length) router.push(matches[0].href);
            if (e.key === "Escape") setQuery("");
          }}
        />
      </div>
      <p role="status" className="sr-only">
        {query.trim() ? `${matches.length} results` : ""}
      </p>
      {query.trim() &&
        (matches.length ? (
          <ul className="card mt-2">
            {matches.map((topic) => (
              <li key={topic.href}>
                <Link href={topic.href} className="card-row !min-h-11 justify-between text-sm hover:bg-hover">
                  {topic.title}
                  <span className="text-fg-2">{topic.group}</span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-sm text-fg-2">No matches. Try “tabs” or “shortcuts”.</p>
        ))}
    </div>
  );
}
