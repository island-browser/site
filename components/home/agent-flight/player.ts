// The clock. It starts once, when most of the stage is in view, plays to the end and rests there.
// It holds still while the stage is off screen or the tab is hidden.

import { type Telling, createRenderer } from "./renderer.ts";
import { FULL } from "./timeline.ts";

/** How long before Run plan is pressed the sample waits: the plan is written out, the pointer near. */
const WAITING_MS = 240;

export interface Player {
  toggle(): void;
  replay(): void;
  destroy(): void;
}

export interface Options extends Telling {
  /** Start by itself when the stage comes into view. */
  auto?: boolean;
  onFrame?: (time: number) => void;
  /** How much of the telling `dt` ms of the clock are; as many ms if left out. */
  pace?: (dt: number) => number;
  /** Play even with reduced motion: for a telling that was asked for. */
  moving?: boolean;
}

export function createPlayer(
  stage: HTMLElement,
  onPlaying: (playing: boolean) => void,
  { auto = true, onFrame, moving = false, pace = (dt) => dt, ...telling }: Options = {},
): Player {
  const DURATION = (telling.cut ?? FULL).times.end;
  const still = !moving && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const renderer = createRenderer(stage, telling);
  // a sample that starts by itself waits on its plan, not on an empty card
  let time = still ? DURATION : auto ? (telling.cut ?? FULL).times.run - WAITING_MS : 0;
  let playing = false;
  let autoplay = auto && !still;
  let onScreen = false;
  // where the opening was shown, it was the film: this telling waits to be asked, and rests on its
  // report if the opening was watched to its end
  const rest = () => {
    if (!auto || !window.__intro) return;
    autoplay = false;
    if (window.__intro.watched) time = DURATION;
  };
  rest();
  let frame = 0;
  let last = 0;

  const draw = () => {
    renderer.render(time);
    onFrame?.(time);
  };

  function stop() {
    cancelAnimationFrame(frame);
    frame = 0;
    stage.removeAttribute("data-playing");
  }

  function tick(now: number) {
    time = Math.min(DURATION, time + pace(Math.max(0, Math.min(64, now - last))));
    last = now;
    draw();
    if (time >= DURATION) {
      stop();
      setPlaying(false);
    } else {
      frame = requestAnimationFrame(tick);
    }
  }

  function wake() {
    if (!playing || !onScreen || document.hidden) return stop();
    if (frame) return;
    last = performance.now();
    stage.setAttribute("data-playing", "");
    frame = requestAnimationFrame(tick);
  }

  function setPlaying(value: boolean) {
    playing = value;
    onPlaying(value);
    wake();
  }

  function fit() {
    if (!stage.clientWidth) return;
    renderer.layout(stage.clientWidth, stage.clientHeight);
    draw();
  }

  stage.setAttribute("data-ready", "");
  fit();

  const size = new ResizeObserver(fit);
  size.observe(stage);
  const view = new IntersectionObserver(
    (entries) => {
      // several may be queued; the newest tells where the stage is now
      const entry = entries[entries.length - 1];
      onScreen = entry.isIntersecting;
      // 60% of the stage, or nearly all that fits when the stage is taller than the screen
      const enough = Math.min(0.6, (0.9 * window.innerHeight) / stage.offsetHeight);
      // the opening of the site covers the page while it is up
      const covered = document.documentElement.classList.contains("intro");
      if (autoplay && !covered && entry.intersectionRatio >= enough) {
        autoplay = false;
        setPlaying(true);
      } else wake();
    },
    { threshold: Array.from({ length: 21 }, (_, i) => i / 20) },
  );
  view.observe(stage);
  // observing anew reports where the stage is, once the opening has gone
  const again = () => {
    rest();
    draw();
    view.unobserve(stage);
    view.observe(stage);
  };
  window.addEventListener("island:intro-end", again);
  // rested before the page comes into sight, not after
  const watched = () => {
    if (!auto) return;
    rest();
    draw();
  };
  window.addEventListener("island:intro-watched", watched);
  document.addEventListener("visibilitychange", wake);

  return {
    toggle() {
      autoplay = false;
      if (!playing && time >= DURATION) time = 0;
      // the button is beside the stage, so the stage may be partly out of view
      onScreen = true;
      setPlaying(!playing);
      draw();
    },
    replay() {
      autoplay = false;
      time = 0;
      onScreen = true;
      draw();
      setPlaying(true);
    },
    destroy() {
      stop();
      size.disconnect();
      view.disconnect();
      window.removeEventListener("island:intro-end", again);
      window.removeEventListener("island:intro-watched", watched);
      document.removeEventListener("visibilitychange", wake);
    },
  };
}
