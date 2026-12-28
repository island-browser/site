// From the loader to the film in one move: the island that was drawn flies to where it lies on the
// chart under the first camera, which is close on it, so that the view dives through its contour
// while the chart and the plan come up underneath.

const ease = (k: number) => (k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2);
const share = (k: number, from: number, to: number) => Math.min(1, Math.max(0, (k - from) / (to - from)));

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
  // the contour has all been drawn: a dash measured in shares of its length does not survive a zoom
  svg?.querySelectorAll("path").forEach((path) => (path.style.strokeDasharray = "none"));
  const animations = [
    ...rest.map((el) => el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: duration * 0.3, fill: "both" })),
    box.animate(
      [{ opacity: 0 }, { opacity: 0, offset: 0.2 }, { opacity: 1, offset: 0.75 }, { opacity: 1 }],
      { duration, fill: "backwards" },
    ),
    ...(plan
      ? [plan.animate([{ translate: "0px 48px", scale: "0.9" }, { translate: "0px 0px", scale: "1" }], {
          duration,
          easing: "cubic-bezier(0.2, 0, 0, 1)",
          fill: "backwards",
        })]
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
    if (svg) svg.style.opacity = String(1 - share(k, 0.45, 0.95));
    if (k < 1) frame = requestAnimationFrame(tick);
  };
  frame = requestAnimationFrame(tick);

  return () => {
    cancelAnimationFrame(frame);
    animations.forEach((a) => a.cancel());
  };
}
