import {
  ArrowRight,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  CornerDownLeft,
  Download,
  Globe,
  Plus,
  Sparkles,
} from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { Key, Keys } from "@/components/keys";
import { ShareButton } from "@/components/share-button";
import { SnapRow } from "@/components/snap-row";
import { acpProviders, comboFor, shortcuts } from "@/lib/content";
import { PLATFORMS } from "@/lib/platforms";

import h from "./home.module.css";
import { PhonePlan } from "./phone-plan";
import { ResearchPlan } from "./research-plan";

function DownloadButton({ version }: { version: string }) {
  return (
    <Link href="/download/" className="btn btn-primary !h-11">
      <Download className="size-4" aria-hidden />
      Download {version}
    </Link>
  );
}

export function Hero({ version }: { version: string }) {
  return (
    <section aria-labelledby="hero-title" className="shore gutter flex flex-col items-center pt-14 pb-12 text-center max-sm:items-stretch max-sm:pt-8 max-sm:pb-5 max-sm:text-left sm:pt-20">
      <div className={`flex flex-col items-center max-sm:items-stretch ${h.heroCopy}`}>
        <h1 id="hero-title" className={h.title}>
          Your agent’s browser, too.
        </h1>
        <p className="mt-5 max-w-[58ch] text-[18px] text-fg-2 text-pretty max-sm:mt-4 sm:text-[20px]">
          This is your browser, and your agent works in it beside you. Ask it about a page, or have
          it research a question and write a report you can check.
        </p>
        <div className="mt-7 max-sm:hidden">
          <DownloadButton version={version} />
        </div>
        {/* A phone cannot run Island: hand the link to a computer instead. */}
        <div className="mt-6 sm:hidden">
          <ShareButton path="/download/" className="btn btn-primary !h-[52px] w-full !rounded-[14px] !text-base">
            Send to my computer
          </ShareButton>
          <Link href="/download/" className="link mt-2 inline-flex min-h-11 items-center gap-1.5 text-sm">
            See downloads <ArrowRight className="size-4" aria-hidden />
          </Link>
        </div>
        <p className="mt-3 text-xs text-fg-2 max-sm:mt-0">
          Unsigned builds for macOS, Windows and Linux. The agent does not run on Windows yet.
        </p>
      </div>
      {/* A picture of the start page, not an input. */}
      <div aria-hidden="true" className="mt-10 flex w-full max-w-[680px] flex-col items-center gap-4 max-sm:hidden">
        <div className="segmented">
          <span>Search</span>
          <span>Ask Agent</span>
          <span aria-checked="true">Research</span>
        </div>
        <div className={h.ask}>
          <span className="min-w-0 flex-1">Which laptop fits my budget and work?</span>
          <span className={h.go}>
            <ArrowRight className="size-5" />
          </span>
        </div>
      </div>
    </section>
  );
}

const PLAN_LABEL =
  "Sample plan in an Island window, paused until you approve it. The question, which laptop fits my budget and work, leads to a shortlist of current laptops and three branches: professional reviews with battery and keyboard tests, retailer prices with stock and return policies, and owner forums. The branches join to weigh reviews, prices and owners, and the result is a recommendation.";

export function Research() {
  return (
    <section id="research" aria-labelledby="research-title" className="pb-14 max-sm:pb-11">
      <h2 id="research-title" className="sr-only">
        Research
      </h2>
      <div className="px-3 sm:px-6 lg:px-10" data-reveal>
        <PhonePlan label={PLAN_LABEL} />
        <div
          role="img"
          aria-label={PLAN_LABEL}
          className={`${h.window} max-sm:hidden`}
        >
          <div className={h.toolbar}>
            <ChevronLeft className="size-4 flex-none text-fg-2" />
            <ChevronRight className="size-4 flex-none text-fg-2" />
            <span className={h.address}>Research plan</span>
          </div>
          <div className="flex flex-wrap items-center gap-3 border-b border-line px-4 py-3">
            <b className="text-[15px] font-semibold">Sample plan</b>
            <span className={h.paused}>Paused · nothing runs until you approve</span>
            <span className="btn btn-primary btn-sm ml-auto">Run plan</span>
          </div>
          <ResearchPlan />
        </div>
      </div>
      <SnapRow label="How research works" className="snap-cards gutter mt-6 grid gap-7 max-sm:mt-4 max-sm:flex md:grid-cols-2 md:gap-14">
        <div>
          <h3 className="text-[19px] font-semibold">You approve the plan</h3>
          <p className={h.note}>
            The agent is told to propose a plan first. Skip a step, branch from one or give a step
            an instruction. Island sends the plan to be carried out only when you press Run plan.
          </p>
        </div>
        <div>
          <h3 className="text-[19px] font-semibold">You can check the answer</h3>
          <p className={h.note}>
            The answer opens as a report that cites every claim. Edit it, save it as Markdown or
            continue in the agent panel. Island keeps the five previous versions.
          </p>
        </div>
      </SnapRow>
    </section>
  );
}

/** A heading and text on one side, a picture or table on the other; stacked when narrow. */
function Split({
  id,
  title,
  text,
  children,
  extra,
  top = false,
  picture = false,
}: {
  id: string;
  title: ReactNode;
  text: ReactNode;
  extra?: ReactNode;
  top?: boolean;
  /** The children are a drawing: phones show it above the words. */
  picture?: boolean;
  children: ReactNode;
}) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="gutter border-t border-line py-16 max-sm:py-11 sm:py-[72px]">
      <div className={`flex flex-wrap gap-x-14 gap-y-8 ${top ? "items-start" : "items-center"}`} data-reveal>
        <div className="flex min-w-0 flex-[1_1_300px] flex-col items-start gap-4">
          <h2 id={`${id}-title`} className={h.heading}>
            {title}
          </h2>
          <p className="max-w-[58ch] text-[17px] text-fg-2 text-pretty">{text}</p>
          {extra}
        </div>
        <div className={`min-w-0 flex-[1_1_360px] ${picture ? "max-sm:order-first" : ""}`}>{children}</div>
      </div>
    </section>
  );
}

const PROMPTS = [
  "Summarize this page in five bullet points",
  "Find the pricing on this site and compare the plans",
  "List my open tabs and group them into spaces",
];

export function Agents() {
  const names = acpProviders.map((p) => p.name);
  return (
    <Split
      id="agents"
      picture
      title="Your agent, next to the page."
      text={
        <>
          Run {names.slice(0, -1).join(", ")} or {names.at(-1)} beside the page. Island does not
          bundle a model: it starts the agent you already use. It works on macOS and Linux, not on
          Windows yet.
        </>
      }
      extra={
        <>
          <p className="keys-lg flex items-center gap-3">
            <Keys combo={comboFor("toggle_agent")} /> opens it
          </p>
          <Link href="/docs/technical/#agents" className="link inline-flex min-h-11 items-center gap-1.5">
            Set up an agent <ArrowRight className="size-4" aria-hidden />
          </Link>
        </>
      }
    >
      <div role="img" aria-label="The agent panel with three suggested requests" className={h.sidePicture}>
        <p className="flex items-center gap-2.5 text-sm font-semibold">
          <Sparkles className="size-4" /> Claude Code
        </p>
        <p className="text-lg font-semibold">What should we do?</p>
        <ul className="card">
          {PROMPTS.map((p) => (
            <li key={p} className="card-row !min-h-11 text-sm">
              <ArrowRight className="size-3.5 flex-none text-fg-2" />
              {p}
            </li>
          ))}
        </ul>
        <div className="flex items-center justify-between gap-3 rounded-[10px] border border-line-strong bg-surface p-3.5 text-sm text-fg-2">
          Ask anything, or tell it what to do
          <span className="kbd">
            <CornerDownLeft className="size-3" />
          </span>
        </div>
      </div>
    </Split>
  );
}

const TREE = [
  { label: "Laptop research", Icon: BookOpen, selected: true },
  { label: "Professional reviews", Icon: Globe, child: true },
  { label: "Retailer prices", Icon: Globe, child: true },
  { label: "Project notes", Icon: BookOpen, child: true },
  { label: "New Tab", Icon: Plus },
];

export function Spaces() {
  return (
    <Split
      id="spaces"
      picture
      title="A space for each part of life."
      text="Give work, travel and study a space each. Every space keeps its own tabs and website sign-ins."
    >
      <div role="img" aria-label="Island's sidebar with a Work space and its tabs" className={h.sidePicture}>
        <div>
          <p className="nav-label pt-1">Work · Tabs</p>
          {TREE.map(({ label, Icon, selected, child }) => (
            <p key={label} className={`nav-row ${child ? "!pl-7" : ""}`} aria-current={selected || undefined}>
              <Icon />
              {label}
            </p>
          ))}
        </div>
        <div className="segmented [&>span]:flex-1">
          <span aria-checked="true">Work</span>
          <span>Travel</span>
          <span>Study</span>
        </div>
      </div>
    </Split>
  );
}

const HOME_SHORTCUTS = [
  "command_palette",
  "toggle_agent",
  "toggle_split",
  "reader_mode",
  "toggle_sidebar",
  "tab_overview",
];

export function PrivacySection() {
  return (
    <Split
      id="privacy"
      title="Your history stays on your computer."
      text="Ads and trackers are blocked in tabs before they load, but not in Peek yet. History search runs on your computer, and your history stays there."
      extra={
        <Link href="/privacy/#browser" className="link inline-flex min-h-11 items-center gap-1.5">
          What Island sends and keeps <ArrowRight className="size-4" aria-hidden />
        </Link>
      }
    >
      <ul>
        {HOME_SHORTCUTS.map((id, i) => (
          <li
            key={id}
            className={`keys-lg flex items-center justify-between gap-4 border-b border-line-strong py-3.5 ${i > 2 ? "max-sm:hidden" : ""}`}
          >
            <span>{shortcuts.find((s) => s.id === id)!.action}</span>
            <Keys combo={comboFor(id)} />
          </li>
        ))}
      </ul>
      <p className="mt-3 text-[13px] text-fg-2">
        Shown for macOS; on Windows and Linux use <Key k="Ctrl" /> for <Key k="Cmd" /> and{" "}
        <Key k="Alt" /> for <Key k="Opt" />.{" "}
        <Link href="/docs/technical/#shortcuts" className="link">
          All shortcuts
        </Link>
      </p>
    </Split>
  );
}

/** Platforms that share a name and a status read as one row: "Windows · x64, arm64". */
function platformRows() {
  const rows: { name: string; details: string[]; verified: boolean }[] = [];
  for (const p of PLATFORMS) {
    const row = rows.find((r) => r.name === p.name && r.verified === p.verified && p.name !== "macOS");
    if (row) row.details.push(p.detail);
    else rows.push({ name: p.name, details: [p.detail], verified: p.verified });
  }
  return rows;
}

export function Availability({ version }: { version: string }) {
  return (
    <Split
      id="availability"
      top
      title="Early, and honest about it."
      text="Island is before 1.0 and its builds are not signed yet. Only macOS on Apple silicon has been run by hand so far."
      extra={
        <>
          <div className="max-sm:hidden">
            <DownloadButton version={version} />
          </div>
          <div className="sm:hidden">
            <ShareButton path="/download/" className="btn btn-primary !h-11">
              Send to my computer
            </ShareButton>
          </div>
        </>
      }
    >
      <table className="w-full border-t border-line-strong text-left text-[15px]">
        <caption className="sr-only">Platforms and how far each one is verified</caption>
        <tbody>
          {platformRows().map((r) => (
            <tr key={r.name + r.details[0]} className="border-b border-line-strong align-baseline max-sm:flex max-sm:flex-wrap max-sm:gap-x-3 max-sm:py-3">
              <th scope="row" className="w-24 font-semibold sm:py-4">
                {r.name}
              </th>
              <td className="pr-4 sm:w-32 sm:py-4">{r.details.join(", ")}</td>
              <td className={`max-sm:w-full sm:py-4 ${r.verified ? "text-fg" : "text-fg-2"}`}>
                {r.verified && <span className="dot text-success mr-2 align-middle" aria-hidden />}
                {r.verified ? "Built and run on real hardware" : "Packaged, not verified"}
                {r.name === "Windows" && ". The agent does not work here yet"}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </Split>
  );
}
