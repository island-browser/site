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
import { type Box, type Growth, grow, middleBox } from "./grow.ts";
import c from "./intro.module.css";
import { INTRO_END_EVENT, INTRO_WATCHED_EVENT, LOAD_LIMIT_MS } from "./script.ts";

/** The fonts are waited for this long at most. */
const FONT_LIMIT_MS = 1500;
/** The loading screen stays this long at least, so that it does not flicker. */
const LOADER_MIN_MS = 600;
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

/** The island's beach line and two rings of shallows around it, drawn as the loading goes. */
function Contours() {
  return (
    <svg className={c.contours} viewBox="30 110 1050 830" aria-hidden="true">
      {coastRings("wide", 1600, 1000).map((pieces, ring) => (
        <g key={ring} opacity={[1, 0.6, 0.35][ring]}>
          {/* the pieces of a ring join end to end: one path draws as one line */}
          <path pathLength={1} d={pieces.map((d, i) => (i ? d.replace("M", "L") : d)).join("")} />
        </g>
      ))}
    </svg>
  );
}

function IntroLayer({ onDone }: { onDone: () => void }) {
  const root = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  /** What has arrived of what the telling needs: the app's script, then the fonts. */
  const loaded = useRef(0);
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

    let growth: Growth | undefined;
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
    };
    layer.addEventListener(TOLD_EVENT, finish);

    // the app's script is here: all but the fonts
    loaded.current = 0.9;
    const limit = setTimeout(() => api.skip(), Math.max(0, LOAD_LIMIT_MS - performance.now()));
    let gone = false;
    const fonts = new Promise((late) => setTimeout(late, FONT_LIMIT_MS));
    Promise.race([document.fonts.ready, fonts]).then(() => {
      if (gone) return;
      clearTimeout(limit);
      loaded.current = 1;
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
      growth?.cancel();
      delete api.leave;
      layer.removeEventListener(TOLD_EVENT, finish);
      window.removeEventListener("resize", resize);
      window.removeEventListener(INTRO_END_EVENT, end);
      beneath.forEach((el) => (el.inert = false));
    };
  }, [onDone]);

  // the loading screen's progress, then the telling
  const ready = size !== undefined;
  useEffect(() => {
    const api = window.__intro;
    const layer = root.current!;
    if (!api || api.done) return;
    if (ready) {
      player.current = createPlayer(stage.current!, () => {}, {
        auto: false,
        cut: SHORT,
        cover: true,
        // the layer is up only when it is meant to move, asked for by the address if need be
        moving: true,
        onFrame: (time) => {
          if (time >= SHORT.times.end) layer.dispatchEvent(new Event(TOLD_EVENT));
        },
      });
    }

    let frame = 0;
    let playing = false;
    const began = performance.now();
    const tick = (now: number) => {
      // from the start of the visit, not of this effect; never less than the head script has shown
      const shown = Math.max(api.progress, Math.min(loaded.current, Math.max(now, now - began) / LOADER_MIN_MS));
      layer.style.setProperty("--progress", shown.toFixed(3));
      layer.style.setProperty("--percent", String(Math.floor(shown * 100)));
      if (shown >= 1 && player.current && !playing) {
        playing = true;
        layer.dataset.playing = "";
        player.current.replay();
      } else frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(frame);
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
      <div className={c.loader} aria-hidden="true">
        <Contours />
        <p className={c.name}>
          <IslandMark className="size-9" />
          Island
        </p>
        <p className={c.percent} />
      </div>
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
