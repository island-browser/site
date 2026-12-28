// The page grows out of the opening: a box on the screen (the report, or a sheet of paper) widens
// into the page's card while the side panel, the headline and the field come up. What is seen is the
// page itself from the first moment, so nothing has to be matched to it. It only animates, through
// the Web Animations API, and leaves no style, class or attribute behind.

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
  /** Stops and tidies up: the page stands as it is. */
  cancel(): void;
}

export interface Options {
  /** The opening's layer, under the page while it grows. Its color turns into the page's desk. */
  layer: HTMLElement;
  /** Where on the screen the page grows from. */
  from: Box;
  duration: number;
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
const EASE = "cubic-bezier(0.3, 0, 0.1, 1)";

export function grow({ layer, from, duration, onDone }: Options): Growth {
  const root = document.documentElement;
  const card = document.querySelector<HTMLElement>(".page-card");
  const animations: Animation[] = [];
  /** Animates from a share of the duration to another one. */
  const play = (el: Element | null | undefined, keyframes: Keyframe[], start: number, end: number) => {
    if (!el) return;
    const timing = { delay: start * duration, duration: (end - start) * duration, easing: EASE, fill: "both" } as const;
    animations.push(el.animate(keyframes, timing));
  };
  const rise = (x: number, y: number) => [{ opacity: 0, translate: `${x}px ${y}px` }, { opacity: 1, translate: "0px 0px" }];

  window.scrollTo({ top: 0, behavior: "instant" });
  root.classList.add("intro-leaving");

  if (card) {
    const at = card.getBoundingClientRect();
    const top = from.top - at.top;
    const left = from.left - at.left;
    const right = at.right - from.left - from.width;
    const bottom = at.bottom - from.top - from.height;
    const floor = Math.max(-PAST, at.bottom - window.innerHeight - PAST);
    play(
      card,
      [
        { clipPath: `inset(${top}px ${right}px ${bottom}px ${left}px round ${from.radius}px)` },
        { clipPath: `inset(${-PAST}px ${-PAST}px ${floor}px ${-PAST}px round ${PAST}px)` },
      ],
      0,
      0.75,
    );
    // the paper it grows from turns into the page's surface
    play(card, [{ opacity: 0 }, { opacity: 1 }], 0, 0.27);
  }
  const desk = getComputedStyle(document.body).backgroundColor;
  play(layer, [{ backgroundColor: getComputedStyle(layer).backgroundColor }, { backgroundColor: desk }], 0, 0.45);
  play(layer.querySelector("[data-intro-skip]"), [{ opacity: 1 }, { opacity: 0, visibility: "hidden" }], 0, 0.2);

  // short ways, so that no label is ever cut by the window's edge
  play(document.querySelector('[data-chrome="panel"]'), rise(-12, 0), 0.25, 0.7);
  play(document.querySelector('[data-chrome="header"]'), rise(0, -8), 0.25, 0.7);
  play(document.querySelector('[data-chrome="bar"]'), rise(0, 16), 0.4, 0.85);

  Array.from(card?.querySelectorAll("[data-arrive]") ?? [])
    // what is out of sight, or still waiting for the page's own reveal, is left alone
    .filter((el) => el.getClientRects().length && el.getBoundingClientRect().top < window.innerHeight)
    .filter((el) => getComputedStyle(el).opacity !== "0")
    .forEach((el, i) => play(el, rise(0, 12), 0.12 + i * 0.05, 0.5 + i * 0.05));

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
  const clock = layer.animate([{}, {}], { duration, fill: "both" });
  animations.push(clock);
  let frame = 0;
  const type = () => {
    const share = (Number(clock.currentTime) / duration - 0.68) / 0.3;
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
    hurry: () => animations.forEach((a) => a.updatePlaybackRate(3)),
    cancel: tidy,
  };
}
