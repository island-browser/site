import {
  Archive,
  ArrowDownToLine,
  Bookmark,
  BookOpen,
  Columns2,
  FileText,
  Folders,
  History,
  Import,
  Keyboard,
  LayoutGrid,
  ListChecks,
  MessageSquareText,
  Moon,
  Palette,
  PanelLeft,
  Pin,
  RefreshCw,
  RotateCcw,
  Route,
  Search,
  Shield,
  ShieldCheck,
  Sparkles,
  SquareDashedMousePointer,
  Table,
  TextSearch,
  Waypoints,
  Wrench,
} from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { Keys } from "@/components/keys";
import { Band, SectionHeader } from "@/components/section";
import { comboFor, toolCount } from "@/lib/content";

type Row = {
  Icon: typeof Pin;
  title: string;
  text: ReactNode;
  /** A shortcut id from keymap.cc, shown as key caps. */
  keys?: string;
  value?: string;
};

type Group = { id: string; title: string; href: string; rows: Row[] };

const GROUPS: Group[] = [
  {
    id: "browse",
    title: "Browse",
    href: "/docs/technical/#tabs",
    rows: [
      { Icon: Pin, title: "Spaces and pinned tabs", text: "Named spaces, each with its own tabs and sign-ins; pinned tabs stay first.", keys: "toggle_pin" },
      { Icon: Folders, title: "Groups and projects", text: "Named tab groups that fold in the sidebar. A project adds notes, reports and questions.", value: "All tabs" },
      { Icon: PanelLeft, title: "Icon rail", text: "The sidebar collapses to one icon per tab and comes back as you left it.", keys: "toggle_sidebar" },
      { Icon: Columns2, title: "Split view", text: "Two tabs of a space side by side, with a keyboard-adjustable divider.", keys: "toggle_split" },
      { Icon: LayoutGrid, title: "All tabs", text: "Every space as searchable cards, with blocked-request counts.", keys: "tab_overview" },
      { Icon: Moon, title: "Tab sleep", text: "Idle tabs free their memory and reload where you left off.", value: "30 min" },
      { Icon: SquareDashedMousePointer, title: "Peek", text: "⌘-click or middle-click a link to open it in a floating card.", value: "⌘-click" },
      { Icon: RotateCcw, title: "Session restore", text: "Spaces, tabs, pins and split pairs come back after a clean quit." },
    ],
  },
  {
    id: "read",
    title: "Read",
    href: "/docs/technical/#reader",
    rows: [
      { Icon: Search, title: "Start page", text: "One field to search, open an address, ask the agent or start research.", value: "New tab" },
      { Icon: TextSearch, title: "Address bar search", text: "Type words, not an address, and get results from Google, DuckDuckGo or Yandex." },
      { Icon: BookOpen, title: "Reader view", text: "The article alone, with text size, width and Auto, Light, Sepia or Dark.", keys: "reader_mode" },
      { Icon: Search, title: "Find in page", text: "A match count and match case, with next and previous.", keys: "find_in_page" },
      { Icon: Shield, title: "Ad and tracker blocking", text: "EasyList and EasyPrivacy in Brave's adblock engine, with a per-site allowlist. Works in tabs, not in Peek yet.", value: "On" },
      { Icon: Bookmark, title: "Bookmarks and favorites", text: "A local library with folders, and favorites for every space or just one." },
      { Icon: History, title: "History search", text: "Up to 50,000 visits, kept on this device and searched from the command palette.", keys: "command_palette" },
    ],
  },
  {
    id: "agent",
    title: "Agent",
    href: "/docs/technical/#agents",
    rows: [
      { Icon: Sparkles, title: "Agent in the sidebar", text: "Claude Code, Codex, OpenCode, Gemini CLI, Qwen Code, Goose or any ACP agent.", keys: "toggle_agent" },
      { Icon: Wrench, title: "Browser tools over MCP", text: "Island's tools for any agent, on 127.0.0.1 behind a per-launch token.", value: `${toolCount} tools` },
      { Icon: FileText, title: "Research and reports", text: "Several sources compared, then a Markdown report that cites every claim and lists its sources.", value: "Report tab" },
      { Icon: Waypoints, title: "Plan tab", text: "The agent's research plan as a graph or a list. Island sends it to be carried out only when you approve it." },
      { Icon: ShieldCheck, title: "Confirmations", text: "Island asks before many actions, such as submitting a form or pressing Buy or Delete, but not all." },
      { Icon: Table, title: "Collect from tabs", text: "Several tabs read into one table, exported as CSV, JSON or Markdown.", value: "Up to 30 tabs" },
      { Icon: ListChecks, title: "Project questions", text: "Several questions at once, each with its own agent and only the sources you check." },
      { Icon: MessageSquareText, title: "Markdown replies", text: "Headings, code, lists and tables, with links limited to http, https and mailto." },
    ],
  },
  {
    id: "yours",
    title: "Yours",
    href: "/docs/technical/#looks",
    rows: [
      { Icon: Palette, title: "Looks", text: "Native, Arc or Graphite in Settings → Appearance, or tune your own." },
      { Icon: Keyboard, title: "Shortcuts", text: "Every action can be rebound in Settings; ⌘/ shows a cheatsheet.", keys: "settings" },
      { Icon: Import, title: "Import", text: "Bookmarks from Chrome, Edge, Brave, Safari and Firefox; Arc spaces and pins." },
      { Icon: Route, title: "Site routing", text: "Assign a site to a space, and its new tabs open there." },
      { Icon: Archive, title: "Backup", text: "One file with your spaces, bookmarks, reports, settings and history. Sign-ins stay out." },
      { Icon: ArrowDownToLine, title: "Downloads", text: "Saved straight to Downloads; an existing file is never overwritten." },
      { Icon: RefreshCw, title: "Updates", text: "Checked at most once a day and verified against the release checksums." },
    ],
  },
];

export function Features({ version }: { version: string }) {
  return (
    <>
      <SectionHeader
        id="features-title"
        level={1}
        label="The browser, today"
        title={`Everything in Island ${version}.`}
        lede="Every row is in the current release. The agent rows need macOS or Linux: the agent does not run on Windows yet."
      />
      <nav aria-label="Feature groups" className="pb-5 sm:hidden">
        <ul className="flex gap-1.5 overflow-x-auto px-5 py-1 [scrollbar-width:none]">
          {[...GROUPS.map((g) => ({ href: `#feature-${g.id}`, title: g.title })), { href: "#next", title: "Next" }].map((c) => (
            <li key={c.href} className="flex-none">
              <a href={c.href} className="flex h-11 min-w-14 items-center justify-center rounded-full bg-fill px-3 text-sm font-medium">
                {c.title}
              </a>
            </li>
          ))}
        </ul>
      </nav>
      <div className="gutter grid grid-cols-1 gap-6 pb-16 max-sm:pb-11 sm:pb-20 lg:grid-cols-2">
        {GROUPS.map((g) => (
          <section key={g.id} id={`feature-${g.id}`} aria-labelledby={`feature-${g.id}-title`} data-reveal>
            <div className="mb-2 flex items-baseline justify-between gap-4 px-1">
              <h3 id={`feature-${g.id}-title`} className="label">
                {g.title}
              </h3>
              <Link href={g.href} className="link text-[13px] max-sm:-my-2 max-sm:py-2">
                In the docs
              </Link>
            </div>
            <ul className="card">
              {g.rows.map((r) => (
                <li key={r.title} className="card-row">
                  <span className="row-icon">
                    <r.Icon aria-hidden />
                  </span>
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[14px] font-semibold">
                      {r.title}
                    </span>
                    <span className="text-[13px] leading-snug text-fg-2">{r.text}</span>
                  </span>
                  {r.keys ? (
                    <span className="hidden flex-none sm:inline-flex">
                      <Keys combo={comboFor(r.keys)} />
                    </span>
                  ) : r.value ? (
                    <span className="hidden flex-none text-[13px] text-fg-2 sm:inline">{r.value}</span>
                  ) : null}
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </>
  );
}

const NEXT = [
  {
    title: "Everyday browsing",
    text: "Folders for pinned tabs, a downloads popover, a now-playing control with per-tab mute, and optional auto-archive of old tabs.",
  },
  {
    title: "Reading",
    text: "Highlights with notes, and Read later as an offline Reader copy.",
  },
  {
    title: "A Library",
    text: "island://library, to search reports, highlights, saved pages and archived tabs together, all on the device.",
  },
  {
    title: "Release readiness",
    text: "Updates checked against Island's own signed manifest, history import from Chrome, Safari and Firefox, and local crash reports that are uploaded only if you agree.",
  },
];

export function ComingNext() {
  return (
    <Band id="next" labelledBy="next-title">
      <SectionHeader
        id="next-title"
        label="Coming next"
        tag={<span className="tag tag-next">Roadmap · not in a release</span>}
        title="Work in progress"
        lede="These plans may change before release."
      />
      <ol className="gutter grid grid-cols-1 gap-3 pb-16 max-sm:pb-11 sm:pb-20 md:grid-cols-2">
        {NEXT.map((n, i) => (
          <li key={n.title} className="rounded-[10px] border border-dashed border-line-strong p-4" data-reveal>
            <p className="flex items-baseline gap-2">
              <span className="text-[12px] font-semibold text-fg-2">{String(i + 1).padStart(2, "0")}</span>
              <b className="text-[15px] font-semibold">{n.title}</b>
            </p>
            <p className="mt-1.5 text-[13.5px] leading-snug text-fg-2">{n.text}</p>
          </li>
        ))}
      </ol>
    </Band>
  );
}
