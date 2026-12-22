"use client";

import { Check, Share } from "lucide-react";
import { type ReactNode, useEffect, useRef, useState } from "react";

import { copyText } from "@/components/copy-button";
import { absoluteUrl } from "@/lib/site";

/**
 * Hands a page's public link to the system share sheet, or copies it where there is none.
 * The markup never depends on `navigator.share`, so the static HTML always hydrates cleanly.
 */
export function ShareButton({
  path,
  copyOnly = false,
  keepHash = false,
  label,
  className = "",
  children,
}: {
  /** Site path with a trailing slash, without the base path. */
  path: string;
  copyOnly?: boolean;
  /** Share the section the address points at, too. */
  keepHash?: boolean;
  /** Accessible name of an icon-only button; without `children` the button is icon-only. */
  label?: string;
  className?: string;
  children?: ReactNode;
}) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  async function onClick() {
    const url = absoluteUrl(path) + (keepHash ? location.hash : "");
    if (!copyOnly && navigator.share) {
      try {
        await navigator.share({ title: document.title, url });
        return;
      } catch (error) {
        // Closing the share sheet is not a failure; anything else falls back to copying.
        if ((error as Error).name === "AbortError") return;
      }
    }
    if (!(await copyText(url))) return;
    setCopied(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(false), 1600);
  }

  const Icon = copied ? Check : Share;
  return (
    <>
      <button type="button" onClick={onClick} className={`relative ${className}`} aria-label={label}>
        {children ? (
          <>
            {copied && <Check className="size-4" aria-hidden />}
            {copied ? "Link copied" : children}
          </>
        ) : (
          <>
            <Icon className="size-5" aria-hidden />
            {copied && (
              <span aria-hidden className="absolute right-0 bottom-full mb-3 rounded-lg bg-fg px-3 py-2 text-[13px] font-medium whitespace-nowrap text-bg">
                Link copied
              </span>
            )}
          </>
        )}
      </button>
      <span className="sr-only" aria-live="polite">
        {copied ? "Link copied" : ""}
      </span>
    </>
  );
}
