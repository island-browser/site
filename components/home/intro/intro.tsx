"use client";

// The opening of the home page: a loading screen, then the sample research told briefly over the
// whole window. The head script (script.ts) decides whether it shows and how it is left.

import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

import { IslandMark } from "@/components/logo";

import f from "../agent-flight/agent-flight.module.css";
import { coastRings } from "../agent-flight/geometry.ts";
import colors from "../agent-flight/palette.module.css";
import { type Player, createPlayer } from "../agent-flight/player.ts";
import { Scene } from "../agent-flight/scene";
import { INTRO_LABEL } from "../agent-flight/story.ts";
import { SHORT } from "../agent-flight/timeline.ts";
import { diveIn } from "./dive.ts";
import { type Box, type Growth, grow, middleBox } from "./grow.ts";
import c from "./intro.module.css";
import { createRate } from "./rate.ts";
import { INTRO_END_EVENT, INTRO_WATCHED_EVENT, LOAD_LIMIT_MS } from "./script.ts";

/** The fonts are waited for this long at most. */
const FONT_LIMIT_MS = 1500;
/** The loading screen's island travels onto the chart, and the film comes up under it, in this long. */
const DIVE_MS = 900;
/** The hint that scrolling hurries the film: when it comes and how long it stays. */
const HINT_AT_MS = 1500;
const HINT_FOR_MS = 4000;
/** The growth takes the scrolling's pace too, up to this. */
const GROW_MAX_RATE = 3;
/** The page grows out of the telling's window in this long. */
const GROW_MS = 1400;
/** Left early, the sheet of paper is held this long and then grows in this. */
const SKIP_HOLD_MS = 150;
const SKIP_MS = 420;

/** The telling is over: the layer says so to itself. */
const TOLD_EVENT = "island:intro-told";

/** An element's place on the screen, with its corners as large as they look there. */
function boxOf(el: HTMLElement): Box {
  const { left, top, width, height } = el.getBoundingClientRect();
  return { left, top, width, height, radius: parseFloat(getComputedStyle(el).borderRadius) * (width / el.offsetWidth) };
}

/** The stage is laid out at this size and scaled to the window. */
function stageSize() {
  const [width, height] = [window.innerWidth, window.innerHeight];
  const upright = height > width;
  const scale = upright ? Math.max(1, width / 480) : Math.max(1, Math.min(width / 1440, height / 900));
  return { width: width / scale, height: height / scale, scale, upright };
}

/**
 * The island's beach line and two rings of shallows around it, drawn as the loading goes: in the
 * chart's own units and for each of its shapes, so that the drawing can travel onto the chart.
 */
function Contours({ shape }: { shape: "wide" | "tall" }) {
  const [width, height] = [1000, shape === "wide" ? 625 : 1250];
  const rings = coastRings(shape, width, height);
  // the box of the widest ring, with room for the stroke
  const points = rings[2].join(" ").match(/-?[\d.]+/g)!.map(Number);
  const [xs, ys] = [points.filter((_, i) => i % 2 === 0), points.filter((_, i) => i % 2 === 1)];
  const [left, top] = [Math.min(...xs) - 8, Math.min(...ys) - 8];
  const view = `${left} ${top} ${Math.max(...xs) - left + 8} ${Math.max(...ys) - top + 8}`;
  return (
    <svg className={`${c.contours} ${c[shape]}`} viewBox={view} data-shape={shape} aria-hidden="true">
      <g>
        {rings.map((pieces, ring) => (
          <g key={ring} opacity={[1, 0.6, 0.35][ring]}>
            {/* the pieces of a ring join end to end: one path draws as one line */}
            <path pathLength={1} d={pieces.map((d, i) => (i ? d.replace("M", "L") : d)).join("")} />
          </g>
        ))}
      </g>
    </svg>
  );
}

function IntroLayer({ onDone }: { onDone: () => void }) {
  const root = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const loader = useRef<HTMLDivElement>(null);
  /** How fast the film runs as the visitor scrolls; the growth takes it over. */
  const rate = useRef<ReturnType<typeof createRate>>(null);
  const player = useRef<Player>(null);
  const [size, setSize] = useState<ReturnType<typeof stageSize>>();

  // the page beneath, what is waited for, and the ways out
  useEffect(() => {
    const api = window.__intro;
    const layer = root.current!;
    if (!api || api.done) return onDone();
    api.started = true;

    const beneath = Array.from(document.body.children).filter(
      (el): el is HTMLElement => el instanceof HTMLElement && el !== layer && !el.inert && el.tagName !== "SCRIPT",
    );
    beneath.forEach((el) => (el.inert = true));
    layer.focus({ preventScroll: true });

    rate.current = createRate();
    let growth: Growth | undefined;
    let pacing = 0;
    const into = (from: Box, ms: number, hold = 0) => {
      growth = grow({ layer, from, duration: ms, hold, onDone: () => api.end() });
    };
    api.leave = () => {
      if (growth) return growth.hurry();
      // from the window's page if it stands there, else from a sheet of paper in the middle
      const page = layer.querySelector<HTMLElement>('[data-grow="page"]');
      if (page && Number(page.style.opacity) > 0.9) return into(boxOf(page), SKIP_MS);
      const from = middleBox();
      const paper = sheet.current!;
      Object.assign(paper.style, {
        left: `${from.left}px`,
        top: `${from.top}px`,
        width: `${from.width}px`,
        height: `${from.height}px`,
      });
      player.current?.destroy();
      player.current = null;
      for (const el of layer.children) {
        el.animate([{ opacity: el === paper ? 0 : 1 }, { opacity: el === paper ? 1 : 0 }], { duration: 100, fill: "forwards" });
      }
      into(from, SKIP_MS, SKIP_HOLD_MS);
    };
    // watched to its end: the sample below rests on its report
    const finish = () => {
      if (growth) return;
      api.watched = true;
      window.dispatchEvent(new Event(INTRO_WATCHED_EVENT));
      into(boxOf(layer.querySelector<HTMLElement>('[data-grow="page"]')!), GROW_MS);
      let last = performance.now();
      const pace = (now: number) => {
        rate.current!.step(Math.max(0, Math.min(64, now - last)));
        last = now;
        growth!.speed(Math.min(GROW_MAX_RATE, rate.current!.value));
        pacing = requestAnimationFrame(pace);
      };
      pacing = requestAnimationFrame(pace);
    };
    layer.addEventListener(TOLD_EVENT, finish);

    const limit = setTimeout(() => api.skip(), Math.max(0, LOAD_LIMIT_MS - performance.now()));
    let gone = false;
    const fonts = new Promise((late) => setTimeout(late, FONT_LIMIT_MS));
    Promise.race([document.fonts.ready, fonts]).then(() => {
      if (gone) return;
      clearTimeout(limit);
      setSize(stageSize());
    });

    // a window turned on its side wants another layout, and a growth another box: show the page
    const first = stageSize();
    const resize = () => {
      const next = stageSize();
      if (growth || next.upright !== first.upright) api.end();
      else setSize((now) => now && next);
    };
    const end = () => {
      growth?.cancel();
      onDone();
    };
    window.addEventListener("resize", resize);
    window.addEventListener(INTRO_END_EVENT, end);

    return () => {
      gone = true;
      clearTimeout(limit);
      cancelAnimationFrame(pacing);
      growth?.cancel();
      delete api.leave;
      layer.removeEventListener(TOLD_EVENT, finish);
      window.removeEventListener("resize", resize);
      window.removeEventListener(INTRO_END_EVENT, end);
      beneath.forEach((el) => (el.inert = false));
    };
  }, [onDone]);

  // the telling, once there is a stage and the loader has run to its end
  const ready = size !== undefined;
  useEffect(() => {
    const api = window.__intro;
    const layer = root.current!;
    if (!ready || !api || api.done) return;
    player.current = createPlayer(stage.current!, () => {}, {
      auto: false,
      cut: SHORT,
      cover: true,
      // the layer is up only when it is meant to move, asked for by the address if need be
      moving: true,
      pace: (dt) => rate.current!.step(dt),
      onFrame: (time) => {
        if (time >= SHORT.times.end) layer.dispatchEvent(new Event(TOLD_EVENT));
      },
    });
    let dive: (() => void) | undefined;
    const timers: ReturnType<typeof setTimeout>[] = [];
    const unhint = () => {
      timers.forEach(clearTimeout);
      delete layer.dataset.hint;
    };
    api.loaded = () => {
      delete api.loaded;
      if (!player.current) return;
      layer.dataset.playing = "";
      player.current.replay();
      dive = diveIn(loader.current!, stage.current!, DIVE_MS);
      api.push = (px) => {
        rate.current!.push(px);
        unhint();
      };
      timers.push(
        setTimeout(() => (layer.dataset.hint = ""), HINT_AT_MS),
        setTimeout(unhint, HINT_AT_MS + HINT_FOR_MS),
      );
    };
    api.ready = true;

    return () => {
      delete api.loaded;
      delete api.push;
      unhint();
      dive?.();
      player.current?.destroy();
      player.current = null;
    };
  }, [ready]);

  return (
    <div
      ref={root}
      className={`${c.intro} ${colors.palette}`}
      role="dialog"
      aria-modal="true"
      aria-label="Intro"
      tabIndex={-1}
    >
      {size && (
        <div
          className={c.box}
          style={{ width: size.width, height: size.height, transform: `scale(${size.scale})` }}
        >
          <div className={f.flight}>
            <div
              ref={stage}
              className={`${f.stage} ${colors.palette}`}
              role="img"
              aria-label={INTRO_LABEL}
            >
              <Scene />
            </div>
          </div>
        </div>
      )}
      <div ref={loader} className={c.loader} aria-hidden="true">
        <Contours shape="wide" />
        <Contours shape="tall" />
        <p className={c.name}>
          <IslandMark className="size-9" />
          Island
        </p>
        <p className={c.percent} />
      </div>
      <p className={c.hint}>
        <span className={c.wheel}>Scroll to speed up</span>
        <span className={c.finger}>Swipe to speed up</span>
      </p>
      <div ref={sheet} className={c.sheet} aria-hidden="true" />
      <button type="button" className={c.skip} data-intro-skip>
        Skip intro
      </button>
    </div>
  );
}

/** Only the home page has an opening; its markup is there from the start, hidden unless wanted. */
export function Intro() {
  const pathname = usePathname();
  const [done, setDone] = useState(false);
  const finish = useCallback(() => setDone(true), []);
  if (pathname !== "/" || done) return null;
  return <IntroLayer onDone={finish} />;
}
