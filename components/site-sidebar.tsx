"use client";

import {
  BookOpen,
  Clock,
  Download,
  Globe,
  House,
  LayoutGrid,
  Menu,
  Search,
  Shield,
  Sparkles,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";

import { GuideNav } from "@/components/docs/guide-sidebar";
import { GitHubMark, IslandMark } from "@/components/logo";
import { ThemeSwitcher } from "@/components/theme-toggle";
import type { GuideSection } from "@/lib/guide";
import { links } from "@/lib/site";

const NAV = [
  { href: "/", label: "Overview", Icon: House },
  { href: "/docs/", label: "Guide", Icon: BookOpen },
  { href: "/features/", label: "Features", Icon: LayoutGrid },
  { href: "/changelog/", label: "Changelog", Icon: Clock },
];

const ON_HOME = [
  { href: "/#research", label: "Research", Icon: Search },
  { href: "/#agents", label: "Agent", Icon: Sparkles },
  { href: "/#spaces", label: "Spaces", Icon: Globe },
  { href: "/#privacy", label: "Privacy", Icon: Shield },
];

type Props = { version: string; guide: GuideSection[] };

/** Primary links, then either the home page's anchors or the user guide's contents. */
function PanelLinks({ path, guide }: { path: string; guide: GuideSection[] }) {
  return (
    <>
      <ul className="space-y-0.5">
        {NAV.map(({ href, label, Icon }) => (
          <li key={href}>
            <Link
              href={href}
              className="nav-row"
              // The guide lives under /docs/, so every page below it keeps "Guide" current.
              aria-current={(href === "/docs/" ? path.startsWith(href) : path === href) ? (path === href ? "page" : "true") : undefined}
            >
              <Icon aria-hidden />
              {label}
            </Link>
          </li>
        ))}
        <li>
          <a href={links.repo} className="nav-row">
            <GitHubMark />
            GitHub
          </a>
        </li>
      </ul>

      {path === "/" && (
        <div className="mt-4">
          <p className="nav-label">On this page</p>
          <ul className="space-y-0.5">
            {ON_HOME.map(({ href, label, Icon }) => (
              <li key={href}>
                <Link href={href} className="nav-row">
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
    <div className="flex flex-col gap-2">
      <ThemeSwitcher />
      <Link href="/download/" className="btn btn-primary panel-download">
        <Download className="size-4" aria-hidden />
        Download
      </Link>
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

/** The browser-like side panel (1024px and up) and, below that, a top bar with the same content. */
export function SiteSidebar({ version, guide }: Props) {
  const pathname = usePathname();
  const path = pathname.replace(/\/?$/, "/");
  const [open, setOpen] = useState(false);
  const [lastPath, setLastPath] = useState(pathname);
  const toggle = useRef<HTMLButtonElement>(null);
  const menuId = useId();

  // Close the menu after navigating.
  if (lastPath !== pathname) {
    setLastPath(pathname);
    setOpen(false);
  }

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      toggle.current?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <>
      <header className="topbar lg:hidden">
        <Brand />
        <Link href="/download/" className="btn btn-primary ml-auto !h-11">
          <Download className="size-4" aria-hidden />
          Download
        </Link>
        <button
          ref={toggle}
          type="button"
          className="icon-btn !size-11"
          aria-expanded={open}
          aria-controls={menuId}
          aria-label={open ? "Close menu" : "Open menu"}
          onClick={() => setOpen((v) => !v)}
        >
          {open ? <X className="size-5" aria-hidden /> : <Menu className="size-5" aria-hidden />}
        </button>
        <div
          id={menuId}
          hidden={!open}
          className="topbar-menu"
          // Same-page anchors do not change the path, so any followed link closes the menu.
          onClick={(e) => (e.target as Element).closest("a") && setOpen(false)}
        >
          <nav aria-label="Primary">
            <PanelLinks path={path} guide={guide} />
          </nav>
          <Link href={`/changelog/#v${version}`} className="nav-row mt-4 text-fg-2">
            Version {version}: what&rsquo;s new
          </Link>
          <div className="mt-2">
            <PanelFooter />
          </div>
        </div>
      </header>

      <div className="panel max-lg:hidden">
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
        <nav aria-label="Primary" className="panel-scroll">
          <PanelLinks path={path} guide={guide} />
        </nav>
        <PanelFooter />
      </div>
    </>
  );
}
