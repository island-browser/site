"use client";

// The opening of the home page: a loading screen, then the sample research told briefly over the
// whole window. The head script (script.ts) decides whether it shows and how it is left.

import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

import { IslandMark } from "@/components/logo";
import { assetPath } from "@/lib/site";

import f from "../agent-flight/agent-flight.module.css";
import { coastRings, modeFor, stageFor } from "../agent-flight/geometry.ts";
import colors from "../agent-flight/palette.module.css";
import { type Player, createPlayer } from "../agent-flight/player.ts";
import { type Photo, Scene } from "../agent-flight/scene";
import { INTRO_LABEL } from "../agent-flight/story.ts";
import { SHORT, TAGLINE_AT } from "../agent-flight/timeline.ts";
import { PHOTO_BYTES } from "./assets.ts";
import c from "./intro.module.css";
import { INTRO_END_EVENT, LOAD_LIMIT_MS } from "./script.ts";
import { taglineBox } from "./tagline.ts";

/** The loading screen stays this long at least, so that it does not flicker. */
const LOADER_MIN_MS = 600;
const LIFT_MS = 600;

/** The stage is laid out at this size and scaled to the window. */
function stageSize() {
  const [width, height] = [window.innerWidth, window.innerHeight];
  const upright = height > width;
  const scale = upright ? Math.max(1, width / 480) : Math.max(1, Math.min(width / 1440, height / 900));
  return { width: width / scale, height: height / scale, scale, upright };
}

/** The photograph's file for this window. */
function photoFile({ width, upright }: ReturnType<typeof stageSize>) {
  if (modeFor(width) !== "compact") return { kind: "wide", file: "aerial.webp" } as const;
  return upright
    ? ({ kind: "phone", file: "aerial-phone.webp" } as const)
    : ({ kind: "tall", file: "aerial-tall.webp" } as const);
}

function wordsProps({ width, height, scale }: ReturnType<typeof stageSize>) {
  const { left, top, width: room, fontSize, align, plate } = taglineBox(stageFor(width, height, true), scale);
  return { "data-plate": plate || undefined, style: { left, top, width: room, fontSize, textAlign: align } };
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
  const percent = useRef<HTMLParagraphElement>(null);
  const words = useRef<HTMLDivElement>(null);
  const loaded = useRef(0);
  const [size, setSize] = useState<ReturnType<typeof stageSize>>();
  const [photo, setPhoto] = useState<Photo>();

  // the page beneath, and the picture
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

    const abort = new AbortController();
    let url: string | undefined;
    const first = stageSize();

    const { kind, file } = photoFile(first);
    const load = async () => {
      const response = await fetch(assetPath(`/home/${file}`), { signal: abort.signal });
      if (!response.ok || !response.body) throw new Error(`${response.status}`);
      const reader = response.body.getReader();
      const parts: BlobPart[] = [];
      let bytes = 0;
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        parts.push(value);
        bytes += value.length;
        loaded.current = 0.85 * Math.min(1, bytes / PHOTO_BYTES[kind]);
      }
      url = URL.createObjectURL(new Blob(parts, { type: "image/webp" }));
      loaded.current = 0.85;
      await document.fonts.ready;
      loaded.current = 0.9;
      setSize(stageSize());
      setPhoto({ src: url, phone: kind === "phone" });
    };
    load().catch(() => {
      if (!abort.signal.aborted) api.end();
    });

    // a window turned on its side wants another picture: show the page instead
    const resize = () => {
      const next = stageSize();
      if (next.upright !== first.upright) api.end();
      else setSize(next);
    };
    window.addEventListener("resize", resize);
    window.addEventListener(INTRO_END_EVENT, onDone);

    return () => {
      abort.abort();
      if (url) URL.revokeObjectURL(url);
      window.removeEventListener("resize", resize);
      window.removeEventListener(INTRO_END_EVENT, onDone);
      beneath.forEach((el) => (el.inert = false));
    };
  }, [onDone]);

  // the engine, the loading screen's progress and the telling
  useEffect(() => {
    const api = window.__intro;
    const layer = root.current!;
    if (!api || api.done) return;
    let player: Player | undefined;
    let lift: ReturnType<typeof setTimeout> | undefined;
    let playing = false;
    const limit = setTimeout(() => api.end(), Math.max(0, LOAD_LIMIT_MS - performance.now()));

    if (photo) {
      player = createPlayer(stage.current!, () => {}, {
        auto: false,
        cut: SHORT,
        cover: true,
        // the layer is up only when it is meant to move, asked for by the address if need be
        moving: true,
        onFrame: (time) => {
          // a last frame may arrive as the layer is being taken down
          const line = words.current;
          if (!line) return;
          const shown = Math.min(1, Math.max(0, (time - TAGLINE_AT) / 450));
          line.style.opacity = String(shown);
          line.style.setProperty("--rise", String((1 - shown) ** 3));
          if (time >= SHORT.times.end && !lift) {
            // watched to its end: the sample below rests on its report
            api.watched = true;
            layer.dataset.leaving = "";
            lift = setTimeout(() => api.end(), LIFT_MS);
          }
        },
      });
      loaded.current = 1;
    }

    let frame = 0;
    const began = performance.now();
    const tick = (now: number) => {
      // from the start of the visit, not of this effect
      const shown = Math.min(loaded.current, Math.max(now, now - began) / LOADER_MIN_MS);
      layer.style.setProperty("--progress", shown.toFixed(3));
      if (percent.current) percent.current.textContent = `${Math.floor(shown * 100)}%`;
      if (shown >= 1 && player && !playing) {
        playing = true;
        clearTimeout(limit);
        layer.dataset.playing = "";
        player.replay();
      } else frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);

    return () => {
      clearTimeout(limit);
      clearTimeout(lift);
      cancelAnimationFrame(frame);
      player?.destroy();
    };
  }, [photo]);

  return (
    <div
      ref={root}
      className={`${c.intro} ${colors.palette}`}
      role="dialog"
      aria-modal="true"
      aria-label="Intro"
      tabIndex={-1}
    >
      {photo && size && (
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
              <Scene photo={photo} />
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
        <p ref={percent} className={c.percent}>
          0%
        </p>
      </div>
      <div ref={words} className={c.words} {...(size && wordsProps(size))}>
        <p>
          <span>Your agent’s</span> <span>browser, too.</span>
        </p>
      </div>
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
