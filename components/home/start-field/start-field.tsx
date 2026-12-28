"use client";

import { ArrowRight, Check, Globe, X } from "lucide-react";
import Link from "next/link";
import { type CSSProperties, type ReactNode, useEffect, useId, useLayoutEffect, useRef, useState } from "react";

import { PLAY_SAMPLE } from "../agent-flight/story.ts";
import h from "../home.module.css";
import { type Mode, MODES, RESEARCH, type Reply, type Result, type Sample, matchSample } from "./samples.ts";
import s from "./start-field.module.css";

interface Asked {
  id: number;
  mode: Mode;
  text: string;
  sample: Sample;
  exact: boolean;
}

/** What Island would do with a text that has no sample here. */
const WOULD: Record<Mode, (text: string) => string> = {
  search: (text) => `In Island, Enter would search the web for “${text}” with your search engine.`,
  agent: (text) => `In Island the agent panel would open with “${text}”.`,
  research: (text) => `In Island the agent would propose a plan for “${text}” first.`,
};

/**
 * Whether the answer should open over the field: it does not fit between the field and the bottom
 * bar (or the window's bottom), and there is more of it to be seen above.
 */
function opensUp(field: Element, height: number) {
  const view = window.visualViewport;
  const top = view?.offsetTop ?? 0;
  let bottom = top + (view?.height ?? window.innerHeight);
  const bar = document.querySelector('[data-chrome="bar"]')?.getBoundingClientRect();
  if (bar?.height) bottom = Math.min(bottom, bar.top);
  const at = field.getBoundingClientRect();
  const below = bottom - at.bottom - DROP_GAP;
  const above = at.top - top - DROP_GAP;
  return height > below && above > below;
}

/** The space between the field and its answer; start-field.module.css says the same. */
const DROP_GAP = 10;

/**
 * The start page's field, to try. It answers only from samples on this page: what is typed is
 * never sent, stored or put in the address. The answer drops down under the field, as under an
 * address bar, so that nothing on the page moves, and asking never scrolls.
 */
export function StartField() {
  const name = useId();
  const field = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [mode, setMode] = useState<Mode>("search");
  const [asked, setAsked] = useState<Asked | null>(null);
  const count = useRef(0);
  const info = MODES.find((m) => m.id === mode)!;

  const drop = useRef<HTMLDivElement>(null);

  // the side is chosen once for each answer, before it is painted
  useLayoutEffect(() => {
    const panel = drop.current?.firstElementChild;
    if (!panel) return;
    drop.current!.removeAttribute("data-up");
    const up = opensUp(drop.current!.previousElementSibling!, (panel as HTMLElement).offsetHeight);
    drop.current!.toggleAttribute("data-up", up);
  }, [asked?.id]);

  const focus = () => input.current?.focus({ preventScroll: true });
  const close = () => setAsked(null);

  function ask(text: string) {
    const typed = text.trim();
    if (!typed) return focus();
    const { sample, exact } = matchSample(mode, typed);
    setAsked({ id: ++count.current, mode, text: typed, sample, exact });
  }

  function pick(text: string) {
    input.current!.value = text;
    ask(text);
  }

  const open = asked !== null;
  useEffect(() => {
    if (!open) return;
    const escape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      // the focus must not be left in what is going away
      if (field.current?.contains(document.activeElement)) focus();
      setAsked(null);
    };
    // a click, not a touch: scrolling the page to read on does not close it
    const outside = (event: MouseEvent) => {
      if (!event.composedPath().includes(field.current!)) setAsked(null);
    };
    document.addEventListener("keydown", escape);
    document.addEventListener("click", outside, true);
    return () => {
      document.removeEventListener("keydown", escape);
      document.removeEventListener("click", outside, true);
    };
  }, [open]);

  return (
    <div ref={field} className={s.field}>
      <fieldset className={s.modes} data-arrive>
        <legend className="sr-only">Mode</legend>
        {MODES.map((m) => (
          <label key={m.id}>
            <input
              type="radio"
              name={name}
              className="sr-only"
              checked={mode === m.id}
              onChange={() => {
                setMode(m.id);
                close();
              }}
            />
            {m.label}
          </label>
        ))}
      </fieldset>

      <div className={s.box} data-arrive>
        {/* Not a form: there is nothing to submit, so the text cannot reach the address. */}
        <div className={`${h.ask} ${s.ask}`} data-arrive-field>
          <input
            ref={input}
            type="text"
            className={s.input}
            aria-label={info.placeholder}
            placeholder={info.placeholder}
            maxLength={160}
            autoComplete="off"
            spellCheck={false}
            enterKeyHint="go"
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.nativeEvent.isComposing) ask(event.currentTarget.value);
            }}
          />
          {/* on a narrow screen the placeholder would be cut off: this one wraps */}
          <span className={s.hint} aria-hidden="true" data-arrive-hint>
            {info.placeholder}
          </span>
          <button type="button" className={`${h.go} ${s.go}`} aria-label={info.send} onClick={() => ask(input.current!.value)}>
            <ArrowRight className="size-5" aria-hidden />
          </button>
        </div>
        <div ref={drop} className={s.drop} aria-live="polite">
          {asked && (
            <Answer
              key={asked.id}
              asked={asked}
              onPick={pick}
              onClose={() => {
                close();
                focus();
              }}
              onLeave={close}
            />
          )}
        </div>
      </div>

      {/* the three lists lie in one cell, so that the tallest sets the height for every mode */}
      <div className={s.samples} data-arrive>
        {MODES.map((m) => (
          <ul key={m.id} className={s.suggestions} aria-label="Sample requests" inert={m.id !== mode}>
            {m.samples.map((sample) => (
              <li key={sample.text}>
                <button type="button" onClick={() => pick(sample.text)}>
                  {sample.text}
                </button>
              </li>
            ))}
          </ul>
        ))}
      </div>
      <p className={s.fine} data-arrive>Nothing you type here leaves this page.</p>
    </div>
  );
}

interface AnswerProps {
  asked: Asked;
  onPick: (text: string) => void;
  onClose: () => void;
  /** Closes without taking the focus: the visitor is going elsewhere. */
  onLeave: () => void;
}

/** The dropdown: a line that says what it is, the Close button and the answer. */
function Panel({ title, note, onClose, children }: { title: string; note?: string; onClose: () => void; children: ReactNode }) {
  return (
    <div className={s.panel}>
      <div className={s.head}>
        <span>{title}</span>
        {note && <span>{note}</span>}
        <button type="button" className={s.close} onClick={onClose}>
          <X aria-hidden />
          Close
        </button>
      </div>
      {children}
    </div>
  );
}

function Answer({ asked, onPick, onClose, onLeave }: AnswerProps) {
  const { mode, text, sample, exact } = asked;

  if (!exact) {
    return (
      <Panel title="No sample for this" onClose={onClose}>
        <p>This is a sample on a web page. {WOULD[mode](text)}</p>
        <p className={s.next}>
          <Link href="/download/" className="link">
            Download Island
          </Link>
          <button type="button" className="link" onClick={() => onPick(sample.text)}>
            Closest sample: {sample.text}
          </button>
        </p>
      </Panel>
    );
  }

  if (sample.results) {
    return (
      <Panel title="Sample results" note="Invented sites" onClose={onClose}>
        <Results results={sample.results} />
      </Panel>
    );
  }
  if (sample.reply) {
    return (
      <Panel title="Claude Code" note="A sample answer" onClose={onClose}>
        <AgentAnswer question={sample.text} reply={sample.reply} />
      </Panel>
    );
  }
  return (
    <Panel title="Research" note="A sample" onClose={onClose}>
      <Research question={sample.text} onLeave={onLeave} />
    </Panel>
  );
}

function Results({ results }: { results: Result[] }) {
  return (
    <ol className={s.results}>
      {results.map((result) => (
        <li key={result.domain}>
          <span className={s.domain}>
            <Globe aria-hidden />
            {result.domain}
          </span>
          <strong>{result.title}</strong>
          <span>{result.line}</span>
        </li>
      ))}
    </ol>
  );
}

/** When each part appears, in milliseconds: the styles fade it in then. */
const at = (ms: number) => ({ "--at": `${ms}ms` }) as CSSProperties;

function AgentAnswer({ question, reply }: { question: string; reply: Reply }) {
  const words = reply.answer.split(" ");
  const answered = 500 + reply.tools.length * 450;
  return (
    <>
      <p className={s.bubble}>{question}</p>
      <ul className={s.tools}>
        {reply.tools.map((tool, i) => (
          <li key={i} className={s.later} style={at(350 + i * 450)}>
            <Check aria-hidden />
            {tool}
          </li>
        ))}
      </ul>
      <p className="sr-only">{reply.answer}</p>
      <p aria-hidden="true">
        {words.map((word, i) => (
          <span key={i} className={s.later} style={at(answered + i * 45)}>
            {word}{" "}
          </span>
        ))}
      </p>
    </>
  );
}

/** How long each branch takes in the small research. */
const BRANCH_MS = 1000;

/** The plan, then on Run plan the branches ticking off, then a short report. */
function Research({ question, onLeave }: { question: string; onLeave: () => void }) {
  const stages = useRef<HTMLDivElement>(null);
  /** null: the plan waits. Otherwise the number of branches done, one more than them: the report. */
  const [done, setDone] = useState<number | null>(null);
  const { branches, findings, title } = RESEARCH;
  const reported = done !== null && done > branches.length;

  useEffect(() => {
    if (done === null || reported) return;
    const next = setTimeout(() => setDone(done + 1), BRANCH_MS);
    return () => clearTimeout(next);
  }, [done, reported]);

  function run() {
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    // the button is about to go: keep the focus in the panel
    stages.current?.focus({ preventScroll: true });
    setDone(still ? branches.length + 1 : 0);
  }

  return (
    // both stages lie in one cell, so the panel keeps one height
    <div ref={stages} className={s.stages} tabIndex={-1}>
      <div inert={reported}>
        <p className={s.question}>{question}</p>
        <ul className={s.branches}>
          {branches.map((branch, i) => {
            const ticked = done !== null && done > i;
            return (
              <li key={branch.name}>
                <span className={s.mark}>{ticked ? <Check aria-hidden /> : null}</span>
                <span>{branch.name}</span>
                <span className={s.meta}>{ticked ? branch.facts : `${branch.pages} pages`}</span>
              </li>
            );
          })}
        </ul>
        {done === null ? (
          <button type="button" className={`btn btn-primary ${s.run}`} onClick={run}>
            Run plan
          </button>
        ) : (
          <p className={s.working}>Reading six pages…</p>
        )}
      </div>
      {/* there from the start, unseen, so that the panel is as tall as the report will need */}
      <div inert={!reported}>
        <p className={s.title}>{title}</p>
        <ul className={s.findings}>
          {findings.map((finding) => (
            <li key={finding.source}>
              <span>
                {finding.fact} <b>[{finding.source}]</b>
              </span>
              <span className={s.meta}>{finding.domain}</span>
            </li>
          ))}
        </ul>
        <p className={s.meta}>Invented sites and figures</p>
        <Link
          href="#research"
          className={`link ${s.watch}`}
          onClick={() => {
            window.dispatchEvent(new Event(PLAY_SAMPLE));
            onLeave();
          }}
        >
          Watch the whole research
        </Link>
      </div>
    </div>
  );
}
