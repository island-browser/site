"use client";

import { BookOpen, ChevronUp, Download, Globe, House, Shield, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { type MouseEvent, useCallback, useEffect, useRef, useState } from "react";

import { GuideNav } from "@/components/docs/guide-sidebar";
import { GitHubMark, IslandMark } from "@/components/logo";
import { ShareButton } from "@/components/share-button";
import { NAV, ON_HOME } from "@/components/site-sidebar";
import { ThemeSwitcher } from "@/components/theme-toggle";
import type { GuideSection } from "@/lib/guide";
import { links } from "@/lib/site";

import s from "./mobile-nav.module.css";

const DOWNLOAD = { href: "/download/", label: "Download", Icon: Download };
const TILES = [...NAV.filter((n) => n.href !== "/"), DOWNLOAD];

/** The row above the page card. It scrolls away with the page. */
export function MobileHeader({ version }: { version: string }) {
  return (
    <header className={s.header} data-chrome="header">
      <Link href="/" className="flex h-11 items-center gap-2 rounded-sm text-[17px] font-semibold">
        <IslandMark className="size-[26px]" />
        Island
      </Link>
      <Link
        href={`/changelog/#v${version}`}
        className="flex h-11 min-w-11 items-center justify-end rounded-sm text-[13px] text-fg-2"
        aria-label={`Version ${version}: what's new`}
      >
        {version}
      </Link>
    </header>
  );
}

/** What the address field says. Unknown paths read the same on the server and in the browser. */
function currentPage(path: string, guide: GuideSection[]) {
  const top = [...NAV, DOWNLOAD].find((n) => n.href === path);
  if (top) return { title: top.label, Icon: top.Icon, share: path };
  if (path === "/privacy/") return { title: "Privacy", Icon: Shield, share: path };
  if (path === "/docs/technical/") return { title: "Technical reference", Icon: BookOpen, share: path };
  const article = guide.flatMap((g) => g.items).find((i) => i.href === path);
  if (article) return { title: article.title, Icon: BookOpen, share: path };
  return { title: "Page not found", Icon: Globe, share: "/" };
}

/** Pins the page where it is; iOS ignores `overflow: hidden` on the document. */
function lockScroll() {
  const y = window.scrollY;
  const { style } = document.body;
  style.position = "fixed";
  style.top = `-${y}px`;
  style.width = "100%";
  return (restore: boolean) => {
    style.position = style.top = style.width = "";
    if (restore) window.scrollTo({ top: y, behavior: "instant" });
  };
}

/** Below 1024px: a browser-like bar at the bottom that opens the site's menu as a sheet. */
export function MobileNav({ guide }: { guide: GuideSection[] }) {
  const pathname = usePathname();
  const path = pathname.replace(/\/?$/, "/");
  const [open, setOpen] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const unlock = useRef<((restore: boolean) => void) | null>(null);
  const { title, Icon, share } = currentPage(path, guide);

  const close = useCallback((restore = true) => {
    unlock.current?.(restore);
    unlock.current = null;
    dialog.current?.close();
    setOpen(false);
  }, []);

  function show() {
    const sheet = dialog.current;
    const box = body.current;
    if (!sheet || !box || sheet.open) return;
    unlock.current = lockScroll();
    sheet.showModal();
    setOpen(true);
    box.scrollTop = 0;
    // Bring the current article into view inside the sheet.
    const row = box.querySelector('[data-contents] [aria-current="page"]');
    if (!row) return;
    const view = box.getBoundingClientRect();
    const { top, bottom } = row.getBoundingClientRect();
    if (bottom > view.bottom) box.scrollTop += (top + bottom - view.top - view.bottom) / 2;
  }

  // Back and forward change the page under the sheet: close it and leave the scroll to the router.
  useEffect(() => () => close(false), [pathname, close]);

  useEffect(() => {
    const wide = window.matchMedia("(min-width: 1024px)");
    const onWide = () => wide.matches && close();
    wide.addEventListener("change", onWide);
    return () => wide.removeEventListener("change", onWide);
  }, [close]);

  // Runs before next/link's own handler, so a same-page anchor can be taken over completely.
  function onFollow(e: MouseEvent) {
    const link = (e.target as Element).closest("a");
    if (!link || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const samePage = link.pathname === location.pathname && link.hash;
    const target = samePage ? document.getElementById(link.hash.slice(1)) : null;
    close();
    if (!target) return;
    e.preventDefault();
    if (link.hash !== location.hash) history.pushState(null, "", link.href);
    target.tabIndex = -1;
    target.focus({ preventScroll: true });
    target.scrollIntoView();
  }

  const current = (href: string) =>
    path === href ? "page" : href === "/docs/" && path.startsWith(href) ? "true" : undefined;

  return (
    <>
      <div className={s.bar} data-chrome="bar">
        <button
          type="button"
          className={s.address}
          aria-haspopup="dialog"
          aria-expanded={open}
          aria-label={`Menu, current page: ${title}`}
          onClick={show}
        >
          <Icon className="size-4 flex-none" aria-hidden />
          <span className="min-w-0 flex-1 truncate">{title}</span>
          <ChevronUp className="size-4 flex-none" aria-hidden />
        </button>
        <ShareButton key={share} path={share} keepHash label="Share this page" className={s.share} />
      </div>

      <dialog
        ref={dialog}
        className={s.sheet}
        aria-label="Menu"
        // Escape and the Android back gesture close the dialog on their own.
        onClose={() => close()}
        // Only the backdrop: everything inside is covered by the panel.
        onClick={(e) => e.target === e.currentTarget && close()}
      >
        <div className={s.panel}>
          <div className={s.top}>
            <span className={s.grabber} aria-hidden />
            <button type="button" className={s.close} aria-label="Close menu" onClick={() => close()}>
              <X className="size-5" aria-hidden />
            </button>
          </div>
          <div ref={body} className={s.body} onClickCapture={onFollow}>
            <nav aria-label="Primary">
              <ul className={s.tiles}>
                {path !== "/" && (
                  <li className="col-span-2">
                    <Link href="/" className={s.tile}>
                      <House aria-hidden />
                      Overview
                    </Link>
                  </li>
                )}
                {TILES.map((t) => (
                  <li key={t.href}>
                    <Link href={t.href} className={s.tile} aria-current={current(t.href)}>
                      <t.Icon aria-hidden />
                      {t.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>

            {path === "/" && (
              <nav aria-label="On this page" className={s.section}>
                <p className="nav-label">On this page</p>
                <ul className={s.rows}>
                  {ON_HOME.map((item) => (
                    <li key={item.href}>
                      <Link href={item.href} className="nav-row">
                        <item.Icon aria-hidden />
                        {item.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </nav>
            )}

            {path.startsWith("/docs/") && (
              <nav aria-label="User guide" className={`${s.section} ${s.guide}`} data-contents>
                <GuideNav sections={guide} path={path} />
              </nav>
            )}

            <div className={s.section}>
              <div className={s.theme}>
                <ThemeSwitcher />
              </div>
              <div className={s.more}>
                <a href={links.repo}>
                  <GitHubMark />
                  GitHub
                </a>
                <Link href="/privacy/" aria-current={current("/privacy/")}>
                  <Shield aria-hidden />
                  Privacy
                </Link>
              </div>
            </div>
          </div>
        </div>
      </dialog>
    </>
  );
}
