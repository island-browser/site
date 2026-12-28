// The turn at the end of the story: the outline of an Island window draws itself around the chart,
// the six pages gather where the report's cover will be and fly from there, one after another, into
// the side panel, and each writes its line into the report as it lands. The cover is drawn when the
// last one has left. Like the renderer it writes transforms, opacity, a clip and the pages' height.

import { type Camera, SHEET_SCALE, type Stage } from "./geometry.ts";
import { type Cut, clamp, completeAt, easeInOut, fadeIn, landedAt, lerp, move, progress } from "./timeline.ts";

interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

interface Write {
  opacity(el: HTMLElement | SVGElement, value: number): void;
  transform(el: HTMLElement | SVGElement, value: string): void;
  clip(el: HTMLElement | SVGElement, value: string): void;
  height(el: HTMLElement | SVGElement, value: string): void;
}

export interface Sheet {
  sheet: HTMLElement;
  page: HTMLElement;
  fact: HTMLElement;
  /** How far the page has to scroll to its fact on the chart. */
  scroll: number;
  /** Its top left corner on the chart. */
  base: { x: number; y: number };
}

const SHEET_HEAD = 36;

/** Where an element lies on the stage, whatever moves it. */
function place(el: HTMLElement | SVGElement, stage: HTMLElement): Rect {
  const scale = stage.getBoundingClientRect().width / stage.offsetWidth || 1;
  const [a, b] = [el.getBoundingClientRect(), stage.getBoundingClientRect()];
  return { x: (a.left - b.left) / scale, y: (a.top - b.top) / scale, width: a.width / scale, height: a.height / scale };
}

export function createTurn(root: HTMLElement, cut: Cut, write: Write) {
  const all = <T extends HTMLElement | SVGElement = HTMLElement>(name: string) =>
    Array.from(root.querySelectorAll<T & Element>(`[data-el="${name}"]`)) as T[];
  const one = <T extends HTMLElement | SVGElement = HTMLElement>(name: string) => all<T>(name)[0];
  const { times } = cut;

  const worldClip = one("world-clip");
  const [desk, frame, fill, leaf] = [one("desk"), one("window"), one("fill"), one("leaf")];
  const outline = one<SVGElement>("outline");
  const edge = outline.firstElementChild as SVGElement;
  const chrome = one("chrome");
  const [branches, tabs, marks] = [all("branch"), all("tab"), all("tab-mark")];
  const paper = one("paper");
  const [heading, also, listHead] = [one("heading"), one("also"), one("sources")];
  const cover = one<SVGElement>("cover");
  const [rows, claims, sources] = [all("row"), all("claim"), all("source")];

  // measured once per layout
  let leafAt: Rect = { x: 0, y: 0, width: 0, height: 0 };
  let slot = leafAt;
  let ends: Rect[] = [];
  let facts: number[] = [];
  /** With no side panel the marks stand right over the gathered pages. */
  let narrow = false;
  let size = { width: 0, height: 0 };

  /** Returns where the helpers join: beside the place the pages gather. */
  function layout(width: number, height: number) {
    size = { width, height };
    // measured where it ends up, not where a moment of the story has moved it
    const moved = paper.style.transform;
    paper.style.transform = "none";
    leafAt = place(leaf, root);
    const art = place(cover, root);
    paper.style.transform = moved;
    slot = art;
    const rowsShown = tabs[0].offsetWidth > 0;
    narrow = !rowsShown;
    ends = (rowsShown ? tabs : marks).map((el) => place(el, root));
    facts = all("fact").map((fact) => {
      let y = fact.offsetHeight / 2;
      for (let el: HTMLElement | null = fact; el && el.dataset.el !== "page"; el = el.offsetParent as HTMLElement) {
        y += el.offsetTop;
      }
      return y;
    });
    return { x: Math.min(width - 90, art.x + art.width + 30), y: art.y + art.height * 0.45 };
  }

  function renderWindow(t: number) {
    const start = times.window;
    write.opacity(desk, move(t, start + 250, 600));
    const drawn = easeInOut(progress(t, start, start + 650));
    edge.style.strokeDashoffset = String(1 - drawn);
    write.opacity(outline, drawn > 0 ? 1 - progress(t, start + 800, start + 1000) : 0);
    const solid = fadeIn(t, start + 400, 500);
    write.opacity(fill, solid);
    write.opacity(leaf, solid);
    write.opacity(chrome, solid);
    write.opacity(frame, t < start ? 0 : 1);
    // the chart draws back into the page area; the pages leave that area only once it has gone
    const inward = easeInOut(progress(t, start, start + 700));
    const { x, y, width, height } = leafAt;
    write.clip(
      worldClip,
      inward > 0 && t < times.fly[0]
        ? `inset(${y * inward}px ${(size.width - x - width) * inward}px ${(size.height - y - height) * inward}px ${x * inward}px round ${10 * inward}px)`
        : "none",
    );
  }

  /** A page goes from its place on the chart to the cover's place, and from there to its row. */
  function renderPages(t: number, camera: Camera, stage: Stage, sheets: Sheet[]) {
    const [tx, ty] = [stage.width / 2 - camera.x * camera.zoom, stage.height / 2 - camera.y * camera.zoom];
    const full = stage.sheet;
    const stacked = slot.width / full.width;
    /** How much of a page shows in the cover's place, in its own pixels. */
    const shownThere = Math.min(full.height, slot.height / stacked);
    sheets.forEach((s, i) => {
      const gather = easeInOut(progress(t, times.window + 250 + i * 30, times.window + 750 + i * 30));
      if (gather <= 0) {
        write.height(s.sheet, `${full.height}px`);
        write.transform(s.sheet, `translate(${s.base.x.toFixed(2)}px, ${s.base.y.toFixed(2)}px) scale(${SHEET_SCALE})`);
        return;
      }
      // how many pages lie on top of this one
      let under = 0;
      for (let j = 0; j < i; j++) under += 1 - easeInOut(progress(t, times.fly[j], times.fly[j] + 220));
      const scale = stacked * (1 - 0.02 * under);
      let x = lerp(tx + camera.zoom * s.base.x, slot.x + (slot.width - full.width * scale) / 2, gather);
      // the pages underneath show below the top one, never over the report's title
      let y = lerp(ty + camera.zoom * s.base.y, slot.y + (narrow ? 0 : 3 + 0.02 * slot.height) * under, gather);
      let z = lerp(camera.zoom * SHEET_SCALE, scale, gather);
      let tall = lerp(full.height, shownThere, gather);

      const flight = progress(t, times.fly[i], times.fly[i] + times.flyMs[i]);
      const k = easeInOut(flight);
      if (k > 0) {
        const end = ends[i];
        const small = end.width / full.width;
        // sideways first and then up, which keeps the report's title clear
        x = lerp(x, end.x, 1 - (1 - k) * (1 - k));
        y = lerp(y, end.y, k * k);
        z = Math.exp(lerp(Math.log(z), Math.log(small), k));
        tall = lerp(tall, end.height / small, k);
      }
      write.height(s.sheet, `${tall.toFixed(1)}px`);
      write.transform(
        s.sheet,
        `translate(${((x - tx) / camera.zoom).toFixed(2)}px, ${((y - ty) / camera.zoom).toFixed(2)}px) scale(${(z / camera.zoom).toFixed(5)})`,
      );
      write.opacity(s.sheet, 1 - clamp((flight - 0.7) / 0.3));
      // the fact stays in sight as the page is cut to the cover's shape
      const near = clamp(facts[i] - (shownThere - SHEET_HEAD) * 0.55, 0, Math.max(0, s.page.offsetHeight - (shownThere - SHEET_HEAD)));
      write.transform(s.page, `translateY(${(-lerp(s.scroll, near, gather)).toFixed(2)}px)`);
    });
  }

  function renderRows(t: number) {
    tabs.forEach((tab, i) => {
      const land = landedAt(cut, i);
      const shown = progress(t, land - 130, land + 60);
      for (const el of [tab, marks[i]]) {
        write.opacity(el, shown);
        write.transform(el, `translateX(${((1 - shown) * 6).toFixed(2)}px)`);
      }
      if (i % 2 === 0) write.opacity(branches[i / 2], shown);
    });
  }

  function renderReport(t: number) {
    // where the pages gather right over the title, it waits until they are all in their place
    write.opacity(heading, fadeIn(t, narrow ? times.window + 900 : times.report, 250));
    claims.forEach((claim) => {
      const at = landedAt(cut, Number(claim.dataset.source) - 1) + 20;
      const shown = fadeIn(t, at, 260);
      write.opacity(claim, shown);
      write.transform(claim, `translateY(${((1 - shown) * 7).toFixed(2)}px)`);
    });
    // a row's name comes with its first fact
    rows.forEach((row, i) => write.opacity(row, fadeIn(t, landedAt(cut, [0, 2, 4, 5][i]), 240)));
    write.opacity(listHead, fadeIn(t, landedAt(cut, 0) + 40, 300));
    sources.forEach((li, i) => write.opacity(li, fadeIn(t, landedAt(cut, i) + 90, 260)));
    const art = fadeIn(t, landedAt(cut, 5) - 60, 500);
    write.opacity(cover, art);
    write.opacity(also, fadeIn(t, completeAt(cut) - 100, 300));
  }

  function render(t: number, { camera, stage, sheets }: { camera: Camera; stage: Stage; sheets: Sheet[] }) {
    renderWindow(t);
    renderPages(t, camera, stage, sheets);
    renderRows(t);
    renderReport(t);
  }

  return { layout, render };
}
