"use client";

import {
  BookOpen,
  Clock,
  Download,
  Globe,
  House,
  LayoutGrid,
  Search,
  Shield,
  Sparkles,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { type MouseEvent, useEffect, useRef } from "react";

import { GuideNav } from "@/components/docs/guide-sidebar";
import { GitHubMark, IslandMark } from "@/components/logo";
import { ThemeSwitcher } from "@/components/theme-toggle";
import type { GuideSection } from "@/lib/guide";
import { links } from "@/lib/site";

export const NAV = [
  { href: "/", label: "Overview", Icon: House },
  { href: "/docs/", label: "Guide", Icon: BookOpen },
  { href: "/features/", label: "Features", Icon: LayoutGrid },
  { href: "/changelog/", label: "Changelog", Icon: Clock },
];

// The panel's tiles; the rest of NAV stays in the row list, with GitHub as the third tile.
const TILES = NAV.filter((n) => n.href === "/docs/" || n.href === "/changelog/");
const ROWS = NAV.filter((n) => !TILES.includes(n));

export const ON_HOME = [
  { href: "/#research", label: "Research", Icon: Search },
  { href: "/#agents", label: "Agent", Icon: Sparkles },
  { href: "/#spaces", label: "Spaces", Icon: Globe },
  { href: "/#privacy", label: "Privacy", Icon: Shield },
];

type Props = { version: string; guide: GuideSection[] };

/** The router does not scroll again when the hash is already in the URL, so do it here. */
function rescroll(e: MouseEvent<HTMLAnchorElement>) {
  const { pathname, hash } = e.currentTarget;
  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  if (pathname !== location.pathname || hash !== location.hash) return;
  e.preventDefault();
  document.getElementById(hash.slice(1))?.scrollIntoView();
}

/** Primary links, then either the home page's anchors or the user guide's contents. */
function PanelLinks({ path, guide }: { path: string; guide: GuideSection[] }) {
  // The guide lives under /docs/, so every page below it keeps "Guide" current.
  const current = (href: string) =>
    path === href ? "page" : href === "/docs/" && path.startsWith(href) ? "true" : undefined;

  return (
    <>
      <ul className="fav-tiles">
        {TILES.map(({ href, label, Icon }) => (
          <li key={href} className="contents">
            <Link href={href} className="fav-tile" aria-current={current(href)}>
              <Icon aria-hidden />
              {label}
            </Link>
          </li>
        ))}
        <li className="contents">
          <a href={links.repo} className="fav-tile">
            <GitHubMark />
            GitHub
          </a>
        </li>
      </ul>

      <ul className="space-y-0.5">
        {ROWS.map(({ href, label, Icon }) => (
          <li key={href}>
            <Link href={href} className="nav-row" aria-current={current(href)}>
              <Icon aria-hidden />
              {label}
            </Link>
          </li>
        ))}
      </ul>

      {path === "/" && (
        <div className="mt-4">
          <p className="nav-label">On this page</p>
          <ul className="space-y-0.5">
            {ON_HOME.map(({ href, label, Icon }) => (
              <li key={href}>
                <Link href={href} className="nav-row" onClick={rescroll}>
                  <Icon aria-hidden />
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}

      {path.startsWith("/docs/") && (
        <nav aria-label="User guide" className="mt-4">
          <GuideNav sections={guide} path={path} />
        </nav>
      )}
    </>
  );
}

function PanelFooter() {
  return (
    <div className="flex flex-col gap-2 border-t border-line pt-3">
      <Link href="/download/" className="btn btn-primary">
        <Download className="size-4" aria-hidden />
        Download
      </Link>
      <ThemeSwitcher compact />
    </div>
  );
}

function Brand() {
  return (
    <Link href="/" className="flex h-11 items-center gap-2 rounded-sm text-[17px] font-semibold">
      <IslandMark className="size-[26px]" />
      Island
    </Link>
  );
}

/** The browser-like side panel, 1024px and up. Narrower screens get components/mobile-nav.tsx. */
export function SiteSidebar({ version, guide }: Props) {
  const pathname = usePathname();
  const path = pathname.replace(/\/?$/, "/");
  const scroller = useRef<HTMLElement>(null);

  // Bring the current row into view inside the panel's own scroll box, never the window.
  useEffect(() => {
    const box = scroller.current;
    const row = box?.querySelector('[aria-current="page"]');
    if (!box || !row) return;
    const view = box.getBoundingClientRect();
    const { top, bottom } = row.getBoundingClientRect();
    if (top < view.top || bottom > view.bottom) {
      box.scrollTop += (top + bottom - view.top - view.bottom) / 2;
    }
  }, [pathname]);

  return (
    <div className="panel max-lg:hidden" data-chrome="panel">
      <div className="flex items-center justify-between pr-2.5 pl-2.5">
        <Brand />
        <Link
          href={`/changelog/#v${version}`}
          className="flex h-9 items-center text-[13px] text-fg-2 hover:text-fg"
          aria-label={`Version ${version}: what's new`}
        >
          {version}
        </Link>
      </div>
      <nav ref={scroller} aria-label="Primary" className="panel-scroll">
        <PanelLinks path={path} guide={guide} />
      </nav>
      <PanelFooter />
    </div>
  );
}
