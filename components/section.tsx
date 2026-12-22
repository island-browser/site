import type { ReactNode } from "react";

/** A full-width band inside the page column, with a hairline on top. */
export function Band({
  children,
  id,
  className = "",
  labelledBy,
}: {
  children: ReactNode;
  id?: string;
  className?: string;
  labelledBy?: string;
}) {
  return (
    <section id={id} aria-labelledby={labelledBy} className={`relative border-t border-line ${className}`}>
      {children}
    </section>
  );
}

export function SectionHeader({
  label,
  title,
  lede,
  id,
  action,
  tag,
  level = 2,
}: {
  label: string;
  title: ReactNode;
  lede?: ReactNode;
  id?: string;
  action?: ReactNode;
  /** A status pill next to the label, such as "Roadmap". */
  tag?: ReactNode;
  /** 1 when this header opens the page. */
  level?: 1 | 2;
}) {
  const Heading = `h${level}` as const;
  return (
    <div className={`gutter flex flex-col gap-6 pt-16 pb-8 max-sm:pb-6 sm:pt-20 lg:flex-row lg:items-end lg:justify-between ${level === 1 ? "max-sm:pt-7" : "max-sm:pt-11"}`} data-reveal>
      <div className="max-w-[680px]">
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <p className="label">{label}</p>
          {tag}
        </div>
        <Heading id={id} className={level === 1 ? "h1" : "h2"}>
          {title}
        </Heading>
        {lede && <p className="lede mt-4">{lede}</p>}
      </div>
      {action && <div className="flex-none">{action}</div>}
    </div>
  );
}
