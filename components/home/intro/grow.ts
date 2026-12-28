// The page grows out of the opening: a box on the screen (the report, or a sheet of paper) widens
// into the page's card while the side panel, the headline and the field come up. What is seen is the
// page itself from the first moment, so nothing has to be matched to it. It only animates, through
// the Web Animations API, and leaves no style, class or attribute behind.

import { handover } from "./handover.ts";

export interface Box {
  left: number;
  top: number;
  width: number;
  height: number;
  radius: number;
}

export interface Growth {
  /** Finishes in a third of the time that is left. */
  hurry(): void;
  /** Plays this many times as fast, unless it is already hurried. */
  speed(rate: number): void;
  /** Stops and tidies up: the page stands as it is. */
  cancel(): void;
}

export interface Options {
  /** The opening's layer, under the page while it grows. Its color turns into the page's desk. */
  layer: HTMLElement;
  /** Where on the screen the page grows from. */
  from: Box;
  duration: number;
  /** How long the box is left to be seen before anything grows. */
  hold?: number;
  onDone(): void;
}

/** A sheet of paper in the middle of the window. */
export function middleBox(): Box {
  const width = Math.min(544, window.innerWidth - 32);
  const height = Math.min(580, window.innerHeight - 160);
  return { left: (window.innerWidth - width) / 2, top: (window.innerHeight - height) / 2, width, height, radius: 14 };
}

/** How far past the window the card's clip goes, so that its shadow is whole when the clip goes. */
const PAST = 40;
/** How far past itself the window's page area is painted: past any screen. */
const PAGE_PAINT = 6000;
const EASE = "cubic-bezier(0.3, 0, 0.1, 1)";

type Play = (el: Element | null | undefined, keyframes: Keyframe[], start: number, end: number) => void;

/** How large an element's own pixels look on the screen. */
const scaleOf = (el: HTMLElement) => el.getBoundingClientRect().width / el.offsetWidth || 1;

interface Opened {
  /** How far the site's panel has to come from the window's. */
  panel?: { x: number; y: number };
  /** How far under its place the page starts. */
  page: number;
}

/** What the page grows from and into, on the screen. */
interface Way {
  card: HTMLElement;
  panel: HTMLElement | null;
}

/** The share of the growth in which the report hands over to the page. */
const HANDOVER = 0.8;

/**
 * A telling that ends on a window: its page area grows into the card, carrying the report up and out
 * through its top, its edge grows past the screen and its tab rows go to the places of the site's
 * rows as they give way to them. Its parts are marked with `data-grow`; a telling without them just
 * leaves, and then nothing is returned.
 */
function growWindow(layer: HTMLElement, { card, panel }: Way, play: Play): Opened | undefined {
  const part = (name: string) => Array.from(layer.querySelectorAll<HTMLElement>(`[data-grow="${name}"]`));
  const [fill, leaf, report] = [part("window")[0], part("page")[0], part("report")[0]];
  const head = card.querySelector("[data-arrive]");
  if (!fill || !leaf || !report || !head || Number(getComputedStyle(fill).opacity) < 0.9) return;
  const scale = scaleOf(fill);

  const at = fill.getBoundingClientRect();
  const x = (window.innerWidth / 2 - at.left - at.width / 2) / scale;
  const y = (window.innerHeight / 2 - at.top - at.height / 2) / scale;
  const [wide, tall] = [(window.innerWidth + PAST * 2) / at.width, (window.innerHeight + PAST * 2) / at.height];
  play(fill, [{ translate: "0px 0px", scale: "1 1" }, { translate: `${x}px ${y}px`, scale: `${wide} ${tall}` }], 0, 0.7);
  play(part("desk")[0], [{ opacity: 1 }, { opacity: 0 }], 0, 0.45);
  for (const el of [...part("chrome"), layer.querySelector('[data-el="outline"]')]) {
    play(el, [{ opacity: el ? getComputedStyle(el).opacity : 0 }, { opacity: 0 }], 0, 0.22);
  }

  // the page area is painted far past itself and cut to the card's shape, so it is the growing card
  const [to, from] = [card.getBoundingClientRect(), leaf.getBoundingClientRect()];
  const inset = [to.top - from.top, from.right - to.right, from.bottom - Math.min(to.bottom, window.innerHeight + PAST), to.left - from.left]
    .map((v) => `${v / scale}px`)
    .join(" ");
  const corners = (parseFloat(getComputedStyle(card).borderTopLeftRadius) || 0) / scale;
  play(
    leaf,
    [{ clipPath: `inset(0px 0px 0px 0px round ${getComputedStyle(leaf).borderRadius})` }, { clipPath: `inset(${inset} round ${corners}px)` }],
    0,
    HANDOVER,
  );
  const paint = (color: string) => ({ backgroundColor: color, boxShadow: `0 0 0 ${PAGE_PAINT}px ${color}` });
  play(leaf, [paint(getComputedStyle(leaf).backgroundColor), paint(getComputedStyle(card).backgroundColor)], 0, 0.45);

  const way = handover({
    reportBottom: report.getBoundingClientRect().bottom,
    cardTop: to.top,
    headTop: head.getBoundingClientRect().top,
  });
  for (const el of [report, ...part("mark")]) {
    play(el, [{ translate: "0px 0px" }, { translate: `0px ${-way.report / scale}px` }], 0, HANDOVER);
  }

  const rows = Array.from(panel?.querySelectorAll(".nav-row") ?? []).filter((el) => el.getClientRects().length);
  part("tab").forEach((tab, i) => {
    const row = rows[i];
    if (!row || !tab.offsetWidth) return;
    const [start, end] = [tab.getBoundingClientRect(), row.getBoundingClientRect()];
    const move = `${(end.left - start.left) / scale}px ${(end.top - start.top) / scale}px`;
    // gone before the site's rows are there, so that no two names lie on each other
    play(tab, [{ translate: "0px 0px" }, { translate: move }], 0.015 * i, 0.4 + 0.015 * i);
    play(tab, [{ opacity: 1 }, { opacity: 0 }], 0.04 + 0.015 * i, 0.24 + 0.015 * i);
  });

  const side = layer.querySelector<HTMLElement>('[data-grow="side"]');
  if (!panel || !side?.offsetWidth) return { page: way.page };
  const [start, end] = [side.getBoundingClientRect(), panel.getBoundingClientRect()];
  return { page: way.page, panel: { x: start.left - end.left, y: start.top - end.top } };
}

export function grow({ layer, from, duration, hold = 0, onDone }: Options): Growth {
  const root = document.documentElement;
  const card = document.querySelector<HTMLElement>(".page-card");
  const animations: Animation[] = [];
  /** Animates from a share of the duration to another one, after the hold. */
  const play = (el: Element | null | undefined, keyframes: Keyframe[], start: number, end: number) => {
    if (!el) return;
    const timing = { delay: hold + start * duration, duration: (end - start) * duration, easing: EASE, fill: "both" } as const;
    animations.push(el.animate(keyframes, timing));
  };
  const rise = (x: number, y: number) => [{ opacity: 0, translate: `${x}px ${y}px` }, { opacity: 1, translate: "0px 0px" }];

  window.scrollTo({ top: 0, behavior: "instant" });
  root.classList.add("intro-leaving");

  const behind = layer.querySelector('[data-grow="desk"]');
  const desk = getComputedStyle(document.body).backgroundColor;
  const start = behind && Number(getComputedStyle(behind).opacity) > 0.5 ? behind : layer;
  const panel = document.querySelector<HTMLElement>('[data-chrome="panel"]');
  // measured before the card is touched
  const opened = card ? growWindow(layer, { card, panel }, play) : undefined;

  if (card) {
    const at = card.getBoundingClientRect();
    const top = from.top - at.top;
    const left = from.left - at.left;
    const right = at.right - from.left - from.width;
    const bottom = at.bottom - from.top - from.height;
    const floor = Math.max(-PAST, at.bottom - window.innerHeight - PAST);
    const surface = getComputedStyle(card).backgroundColor;
    play(
      card,
      [
        { clipPath: `inset(${top}px ${right}px ${bottom}px ${left}px round ${from.radius}px)` },
        { clipPath: `inset(${-PAST}px ${-PAST}px ${floor}px ${-PAST}px round ${PAST}px)` },
      ],
      0,
      opened ? HANDOVER : 0.75,
    );
    // under a window the card stays clear until the report has left; a sheet of paper turns into it
    if (opened) play(card, [{ backgroundColor: "transparent" }, { backgroundColor: surface }], HANDOVER, 0.92);
    else play(card, [{ opacity: 0 }, { opacity: 1 }], 0, 0.36);
  }
  play(layer, [{ backgroundColor: getComputedStyle(start).backgroundColor }, { backgroundColor: desk }], 0, 0.45);
  play(layer.querySelector("[data-intro-skip]"), [{ opacity: 1 }, { opacity: 0, visibility: "hidden" }], 0, 0.2);

  // short ways, so that no label is ever cut by the window's edge
  const moved = opened?.panel;
  play(panel, rise(moved?.x ?? -12, moved?.y ?? 0), moved ? 0.3 : 0.25, moved ? 0.75 : 0.7);
  play(document.querySelector('[data-chrome="header"]'), rise(0, -8), 0.25, 0.7);
  play(document.querySelector('[data-chrome="bar"]'), rise(0, 16), 0.4, 0.85);

  if (opened) {
    // the page comes up as one, under the report and on its curve, solid almost at once
    const main = card?.querySelector("main");
    play(main, [{ translate: `0px ${opened.page}px` }, { translate: "0px 0px" }], 0, HANDOVER);
    play(main, [{ opacity: 0 }, { opacity: 1 }], 0, 0.1);
  } else {
    Array.from(card?.querySelectorAll("[data-arrive]") ?? [])
      // what is out of sight, or still waiting for the page's own reveal, is left alone
      .filter((el) => el.getClientRects().length && el.getBoundingClientRect().top < window.innerHeight)
      .filter((el) => getComputedStyle(el).opacity !== "0")
      .forEach((el, i) => play(el, rise(0, 12), 0.12 + i * 0.05, 0.5 + i * 0.05));
  }

  // the field's frame lights, and its words type themselves in; the focus stays where it is
  const field = card?.querySelector<HTMLElement>("[data-arrive-field]");
  play(field, [{ outlineColor: "transparent", borderColor: "var(--border)", offset: 0 }], 0.65, 0.9);
  const hint = field?.querySelector<HTMLElement>("[data-arrive-hint]");
  const input = field?.querySelector("input");
  const narrow = !!hint?.getClientRects().length;
  const words = (narrow ? hint.textContent : input?.placeholder) ?? "";
  const write = (text: string) => {
    if (narrow) hint.firstChild!.nodeValue = text;
    else if (input) input.placeholder = text;
  };

  // the clock of the typing, hurried with the rest
  const clock = layer.animate([{}, {}], { duration: hold + duration, fill: "both" });
  animations.push(clock);
  let frame = 0;
  let hurried = false;
  let pace = 1;
  const type = () => {
    const share = ((Number(clock.currentTime) - hold) / duration - 0.68) / 0.3;
    write(words.slice(0, Math.round(words.length * Math.min(1, Math.max(0, share)))) || "\u200b");
    frame = requestAnimationFrame(type);
  };
  if (words) type();

  let over = false;
  const tidy = () => {
    if (over) return;
    over = true;
    cancelAnimationFrame(frame);
    if (words) write(words);
    animations.forEach((a) => a.cancel());
    root.classList.remove("intro-leaving");
  };

  clock.finished.then(
    () => {
      if (over) return;
      // the layer goes first, so that nothing of the growth is undone in sight
      onDone();
      tidy();
    },
    () => {},
  );

  return {
    hurry: () => {
      hurried = true;
      animations.forEach((a) => a.updatePlaybackRate(3));
    },
    speed: (rate) => {
      if (hurried || Math.abs(rate - pace) < 0.02) return;
      pace = rate;
      animations.forEach((a) => a.updatePlaybackRate(rate));
    },
    cancel: tidy,
  };
}
