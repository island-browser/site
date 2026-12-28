// From the loader to the film in one move: the island that was drawn flies to where it lies on the
// chart under the first camera, which is close on it, so that the view dives through its contour
// while the chart comes up underneath. The plan card comes up once the contour has left, and solid,
// so that no line ever lies across its words.

const ease = (k: number) => (k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2);
const share = (k: number, from: number, to: number) => Math.min(1, Math.max(0, (k - from) / (to - from)));

/** When the contour has gone and the card may come, as shares of the whole. */
const [LINES_FROM, CARD_AT] = [0.25, 0.56];

/** Returns what stops it and puts everything back. */
export function diveIn(loader: HTMLElement, stage: HTMLElement, duration: number): () => void {
  const layer = loader.parentElement!;
  const sea = getComputedStyle(layer).backgroundColor;
  const svg = Array.from(loader.querySelectorAll("svg")).find((el) => el.getClientRects().length);
  const group = svg?.querySelector("g");
  const chart = Array.from(stage.querySelectorAll<SVGPathElement>('[data-el="coast"]'))
    .find((path) => path.ownerSVGElement!.getClientRects().length)
    ?.ownerSVGElement;
  const [own, goal] = [svg?.getScreenCTM(), chart?.getScreenCTM()];
  // both are drawn in the same units: from the loader's to the chart's is a zoom about one point
  const zoom = own && goal ? goal.a / own.a : 6;
  const still = Math.abs(zoom - 1) < 0.01;
  const [px, py] = own && goal && !still ? [(goal.e - own.e) / own.a / (1 - zoom), (goal.f - own.f) / own.a / (1 - zoom)] : [0, 0];

  const rest = Array.from(loader.children).filter((el) => el.tagName !== "svg");
  const box = stage.parentElement!.parentElement!;
  const plan = stage.querySelector<HTMLElement>('[data-el="plan"]');
  // the card is uncovered from the foot of the question up: what is below it is not there yet
  const question = stage.querySelector('[data-el="plan-query"]')?.getBoundingClientRect();
  const card = plan?.getBoundingClientRect();
  const foot = question && card?.height ? ((card.bottom - question.bottom) / card.height) * 100 : 0;
  const hidden = `inset(${(100 - foot).toFixed(1)}% -60px ${foot.toFixed(1)}% -60px)`;
  // the contour has all been drawn: a dash measured in shares of its length does not survive a zoom
  svg?.querySelectorAll("path").forEach((path) => (path.style.strokeDasharray = "none"));
  const animations = [
    ...rest.map((el) => el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: duration * 0.3, fill: "both" })),
    box.animate([{ opacity: 0 }, { opacity: 0, offset: 0.12 }, { opacity: 1, offset: 0.6 }, { opacity: 1 }], {
      duration,
      fill: "backwards",
    }),
    ...(plan
      ? [
          // uncovered from the foot up rather than faded in: its paper is never see-through
          plan.animate(
            [
              { clipPath: hidden, translate: "0px 48px" },
              { clipPath: hidden, translate: "0px 48px", offset: CARD_AT, easing: "cubic-bezier(0.2, 0, 0, 1)" },
              { clipPath: "inset(-60px)", translate: "0px 0px" },
            ],
            { duration, fill: "backwards" },
          ),
        ]
      : []),
  ];
  loader.style.background = "transparent";
  layer.style.backgroundColor = sea;

  let frame = 0;
  const began = performance.now();
  const tick = (now: number) => {
    const k = share(now - began, 0, duration);
    const s = zoom ** ease(k);
    if (group && !still) group.setAttribute("transform", `matrix(${s} 0 0 ${s} ${px * (1 - s)} ${py * (1 - s)})`);
    if (svg) svg.style.opacity = String(1 - share(k, LINES_FROM, CARD_AT));
    if (k < 1) frame = requestAnimationFrame(tick);
  };
  frame = requestAnimationFrame(tick);

  return () => {
    cancelAnimationFrame(frame);
    animations.forEach((a) => a.cancel());
  };
}
