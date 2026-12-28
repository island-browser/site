// The clock. It starts once, when most of the stage is in view, plays to the end and rests there.
// It holds still while the stage is off screen or the tab is hidden.

import { createRenderer } from "./renderer.ts";
import { DURATION } from "./timeline.ts";

export interface Player {
  toggle(): void;
  replay(): void;
  destroy(): void;
}

export function createPlayer(stage: HTMLElement, onPlaying: (playing: boolean) => void): Player {
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const renderer = createRenderer(stage);
  let time = still ? DURATION : 0;
  let playing = false;
  let autoplay = !still;
  let onScreen = false;
  let frame = 0;
  let last = 0;

  const draw = () => renderer.render(time);

  function stop() {
    cancelAnimationFrame(frame);
    frame = 0;
    stage.removeAttribute("data-playing");
  }

  function tick(now: number) {
    time = Math.min(DURATION, time + Math.max(0, Math.min(64, now - last)));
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
      if (autoplay && entry.intersectionRatio >= enough) {
        autoplay = false;
        setPlaying(true);
      } else wake();
    },
    { threshold: Array.from({ length: 21 }, (_, i) => i / 20) },
  );
  view.observe(stage);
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
      document.removeEventListener("visibilitychange", wake);
    },
  };
}
