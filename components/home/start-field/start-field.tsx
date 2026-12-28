"use client";

import { ArrowRight, Check, Globe } from "lucide-react";
import Link from "next/link";
import { type CSSProperties, useEffect, useId, useRef, useState } from "react";

import { PLAY_SAMPLE } from "../agent-flight/story.ts";
import h from "../home.module.css";
import { type Mode, MODES, type Reply, type Result, type Sample, matchSample } from "./samples.ts";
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
 * The start page's field, to try. It answers only from samples on this page: what is typed is
 * never sent, stored or put in the address.
 */
export function StartField() {
  const name = useId();
  const input = useRef<HTMLInputElement>(null);
  const [mode, setMode] = useState<Mode>("research");
  const [asked, setAsked] = useState<Asked | null>(null);
  const count = useRef(0);
  const info = MODES.find((m) => m.id === mode)!;

  function ask(text: string) {
    const typed = text.trim();
    if (!typed) return input.current?.focus();
    const { sample, exact } = matchSample(mode, typed);
    setAsked({ id: ++count.current, mode, text: typed, sample, exact });
    // after the panel has taken its height, so that the scroll lands where it aims
    if (mode === "research" && exact) requestAnimationFrame(() => requestAnimationFrame(play));
  }

  function play() {
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.dispatchEvent(new Event(PLAY_SAMPLE));
    document.getElementById("research")?.scrollIntoView({ behavior: still ? "instant" : "smooth", block: "start" });
  }

  function pick(text: string) {
    input.current!.value = text;
    ask(text);
  }

  return (
    <div className={s.field}>
      <fieldset className={s.modes}>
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
                setAsked(null);
              }}
            />
            {m.label}
          </label>
        ))}
      </fieldset>

      {/* Not a form: there is nothing to submit, so the text cannot reach the address. */}
      <div className={`${h.ask} ${s.ask}`}>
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
        <span className={s.hint} aria-hidden="true">
          {info.placeholder}
        </span>
        <button type="button" className={`${h.go} ${s.go}`} aria-label={info.send} onClick={() => ask(input.current!.value)}>
          <ArrowRight className="size-5" aria-hidden />
        </button>
      </div>

      <ul className={s.suggestions} aria-label="Sample requests">
        {info.samples.map((sample) => (
          <li key={sample.text}>
            <button type="button" onClick={() => pick(sample.text)}>
              {sample.text}
            </button>
          </li>
        ))}
      </ul>
      <p className={s.fine}>Nothing you type here leaves this page.</p>

      <div aria-live="polite">{asked && <Answer key={asked.id} asked={asked} onPick={pick} onPlay={play} />}</div>
    </div>
  );
}

function Answer(props: { asked: Asked; onPick: (text: string) => void; onPlay: () => void }) {
  const box = useRef<HTMLDivElement>(null);
  const { mode, exact } = props.asked;

  // bring a new answer into view, scrolling as little as it takes (the sample research scrolls itself)
  useEffect(() => {
    if (mode !== "research" || !exact) box.current?.scrollIntoView({ block: "nearest" });
  }, [mode, exact]);

  return (
    <div ref={box}>
      <AnswerPanel {...props} />
    </div>
  );
}

function AnswerPanel({ asked, onPick, onPlay }: { asked: Asked; onPick: (text: string) => void; onPlay: () => void }) {
  const { mode, text, sample, exact } = asked;

  if (!exact) {
    return (
      <div className={s.panel}>
        <p>This is a sample on a web page. {WOULD[mode](text)}</p>
        <p className={s.next}>
          <Link href="/download/" className="link">
            Download Island
          </Link>
          <button type="button" className="link" onClick={() => onPick(sample.text)}>
            Closest sample: {sample.text}
          </button>
        </p>
      </div>
    );
  }

  if (sample.results) return <Results query={sample.text} results={sample.results} />;
  if (sample.reply) return <AgentPanel question={sample.text} reply={sample.reply} />;
  return (
    <div className={s.panel}>
      <p>The sample research is playing below. It shows the plan first, as Island does.</p>
      <p className={s.next}>
        <button type="button" className="link" onClick={onPlay}>
          Show it again
        </button>
      </p>
    </div>
  );
}

function Results({ query, results }: { query: string; results: Result[] }) {
  return (
    <div className={s.panel}>
      <p className={s.head}>
        <span>Sample results for “{query}”</span>
        <span>Invented sites</span>
      </p>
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
    </div>
  );
}

/** When each part appears, in milliseconds: the styles fade it in then. */
const at = (ms: number) => ({ "--at": `${ms}ms` }) as CSSProperties;

function AgentPanel({ question, reply }: { question: string; reply: Reply }) {
  const words = reply.answer.split(" ");
  const answered = 500 + reply.tools.length * 450;
  return (
    <div className={s.panel}>
      <p className={s.head}>
        <span>Claude Code</span>
        <span>A sample answer</span>
      </p>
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
    </div>
  );
}
