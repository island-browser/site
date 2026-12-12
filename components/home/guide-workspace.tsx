"use client";

import { ArrowRight, BookOpen, ChevronDown, ChevronRight, PanelLeft, Plus, Search, X } from "lucide-react";
import Link from "next/link";
import { useId, useRef, useState } from "react";

import { searchGuide, type GuideTopic } from "@/lib/guide-search";

import s from "./guide-workspace.module.css";

const initialTabs = new Set([
  "/docs/basics/tabs-and-spaces/",
  "/docs/basics/split-view/",
  "/docs/agent/agent-panel/",
]);

export function GuideWorkspace({ topics }: { topics: GuideTopic[] }) {
  const [tabs, setTabs] = useState(() => topics.filter((t) => initialTabs.has(t.href)));
  const [active, setActive] = useState<GuideTopic | null>(null);
  const [query, setQuery] = useState("");
  const [showTabs, setShowTabs] = useState(false);
  const [folded, setFolded] = useState<string[]>([]);
  const sidebar = useId();
  const search = useRef<HTMLInputElement>(null);

  const title = useRef<HTMLHeadingElement>(null);
  const matches = searchGuide(topics, query);

  function open(topic: GuideTopic | null) {
    if (topic) {
      if (!tabs.includes(topic)) setTabs([...tabs, topic]);
      setFolded(folded.filter((group) => group !== topic.group));
    }
    setShowTabs(false);
    setActive(topic);
    setQuery("");
    requestAnimationFrame(() => (topic ? title : search).current?.focus());
  }

  return (
    <div className={s.window} role="region" aria-label="Guide workspace">
      <button
        type="button"
        className={s.toggle}
        aria-controls={sidebar}
        aria-expanded={showTabs}
        onClick={() => setShowTabs(!showTabs)}
      >
        <PanelLeft aria-hidden /> Tabs
      </button>
      <div id={sidebar} className={s.sidebar} data-open={showTabs}>
        <nav aria-label="Guide tabs">
          {[...new Set(tabs.map((tab) => tab.group))].map((group) => {
            const closed = folded.includes(group);
            return (
              <div key={group} className={s.group}>
                <button
                  type="button"
                  aria-expanded={!closed}
                  onClick={() => setFolded(closed ? folded.filter((g) => g !== group) : [...folded, group])}
                >
                  {closed ? <ChevronRight aria-hidden /> : <ChevronDown aria-hidden />}
                  {group}
                </button>
                {!closed && tabs.filter((tab) => tab.group === group).map((tab) => (
                  <div key={tab.href} className={s.tab} data-active={active === tab}>
                    <button
                      type="button"
                      aria-current={active === tab ? "page" : undefined}
                      onClick={() => open(tab)}
                    >
                      <BookOpen aria-hidden />
                      <span>{tab.title}</span>
                    </button>
                    <button
                      type="button"
                      aria-label={`Close ${tab.title}`}
                      onClick={() => {
                        setTabs(tabs.filter((t) => t !== tab));
                        if (active === tab) setActive(null);
                      }}
                    >
                      <X aria-hidden />
                    </button>
                  </div>
                ))}
              </div>
            );
          })}
          <button type="button" className={s.newTab} onClick={() => open(null)}>
            <Plus aria-hidden /> New tab
          </button>
        </nav>
        <Link href="/docs/">Island guide <ArrowRight aria-hidden /></Link>
      </div>
      <div className={s.page} data-drawer={showTabs}>
        <div className={s.content}>
          <div className={s.field}>
            <Search aria-hidden />
            <input
              ref={search}
              type="search"
              aria-label="Search the Island guide"
              placeholder="Search the Island guide"
              autoComplete="off"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.nativeEvent.isComposing && matches.length) open(matches[0]);
                if (e.key === "Escape") setQuery("");
              }}
            />
          </div>
          <div role="status" className="sr-only">
            {query.trim() ? `${matches.length} results` : ""}
          </div>
          {query.trim() ? (
            <div className={s.results}>
              {matches.map((topic) => (
                <button type="button" key={topic.href} onClick={() => open(topic)}>
                  {topic.title} <span>{topic.group}</span>
                </button>
              ))}
              {!matches.length && <p>No matches. Try “tabs” or “shortcuts”.</p>}
            </div>
          ) : active && (
            <article>
              <h2 ref={title} tabIndex={-1}>{active.title}</h2>
              <p>{active.description}</p>
              <Link href={active.href} prefetch={false}>Read full guide <ArrowRight aria-hidden /></Link>
            </article>
          )}
        </div>
      </div>
    </div>
  );
}
