"use client";

import { ChevronDown } from "lucide-react";
import { type ReactNode, useEffect, useState } from "react";

/**
 * The notes of one release. On phones an older one starts folded, and a link to it opens it;
 * wider screens always show the notes (see `.release-fold` in globals.css).
 */
export function ReleaseFold({
  anchor,
  folds,
  className,
  children,
}: {
  anchor: string;
  folds: boolean;
  className: string;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const check = () => {
      if (location.hash === `#${anchor}`) setOpen(true);
    };
    check();
    window.addEventListener("hashchange", check);
    return () => window.removeEventListener("hashchange", check);
  }, [anchor]);

  if (!folds) return <div className={className}>{children}</div>;
  return (
    <div className={`release-fold ${className}`} data-open={open || undefined}>
      <button
        type="button"
        className="btn btn-secondary !h-11 sm:hidden"
        aria-expanded={open}
        aria-controls={`${anchor}-notes`}
        onClick={() => setOpen((v) => !v)}
      >
        {open ? "Hide notes" : "Show notes"}
        <ChevronDown className={`size-4 ${open ? "rotate-180" : ""}`} aria-hidden />
      </button>
      <div id={`${anchor}-notes`} className={`release-body ${open ? "max-sm:mt-6" : ""}`}>
        {children}
      </div>
    </div>
  );
}
