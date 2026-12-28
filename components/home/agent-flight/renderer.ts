// Draws one moment of the story onto the markup of scene.tsx. Per frame it writes only transforms
// and opacity, plus a few words at the moments they change; sizes are read in layout() alone.

import {
  BRANCH_LABELS,
  type Camera,
  FINAL_ZOOM,
  ORIGIN,
  PINS,
  type Point,
  ROUTE_PIECES,
  SHEET_SCALE,
  type Stage,
  cameraAt,
  onChart,
  stageFor,
} from "./geometry.ts";
import { type Box, type Spots, type Tag, cursorsAt, helperPoint, leadPoint } from "./cursors.ts";
import {
  type Cut,
  FULL,
  allowAt as allowTime,
  clamp,
  confirmAt,
  confirmOpacity,
  easeInOut,
  easeOut,
  easeSoft,
  fadeIn,
  lerp,
  move,
  pageState,
  progress,
  routeDrawn,
  searchAt,
  statusAt,
} from "./timeline.ts";
import { FARE_PAGE } from "./story.ts";

const SHEET_HEAD = 36;
/** Room above the waiting plan, under the status pill. */
const PLAN_TOP = 58;
/** How much of the fare search stays in view above its form. */
const FORM_GAP = { wide: 80, medium: 16, compact: 40 };

/** Position inside an ancestor, ignoring transforms. */
function box(el: HTMLElement, within: HTMLElement) {
  let x = 0;
  let y = 0;
  let node: HTMLElement | null = el;
  while (node && node !== within) {
    x += node.offsetLeft;
    y += node.offsetTop;
    node = node.offsetParent as HTMLElement | null;
    if (node && node !== within) {
      x += node.clientLeft;
      y += node.clientTop;
    }
  }
  return { x, y, cx: x + el.offsetWidth / 2, cy: y + el.offsetHeight / 2 };
}

type Styled = HTMLElement | SVGElement;

/** Writes that skip values already on the element. */
function writer() {
  const last = new WeakMap<Styled, Record<string, string>>();
  const set = (el: Styled, property: "opacity" | "transform" | "visibility", value: string) => {
    let seen = last.get(el);
    if (!seen) last.set(el, (seen = {}));
    if (seen[property] === value) return;
    seen[property] = value;
    el.style[property] = value;
  };
  return {
    opacity(el: Styled, value: number) {
      const v = Math.round(clamp(value) * 1000) / 1000;
      set(el, "opacity", String(v));
      set(el, "visibility", v <= 0.001 ? "hidden" : "visible");
    },
    move(el: Styled, x: number, y: number, scale = 1) {
      const s = scale === 1 ? "" : ` scale(${scale.toFixed(5)})`;
      set(el, "transform", `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px)${s}`);
    },
    transform: (el: Styled, value: string) => set(el, "transform", value),
    /** Opacity alone, for a part of something that hides as a whole. */
    fade: (el: Styled, value: number) => set(el, "opacity", String(Math.round(clamp(value) * 1000) / 1000)),
    text(el: Element, value: string) {
      if (el.textContent !== value) el.textContent = value;
    },
  };
}

export interface Telling {
  cut?: Cut;
  /** The stage may be of any shape: the chart covers it. */
  cover?: boolean;
}

export function createRenderer(root: HTMLElement, { cut = FULL, cover = false }: Telling = {}) {
  const { times, pace } = cut;
  const [CONFIRM_AT, ALLOW_AT, SEARCH_AT] = [confirmAt(cut), allowTime(cut), searchAt(cut)];
  const all = <T extends Styled = HTMLElement>(name: string, within: ParentNode = root) =>
    Array.from(within.querySelectorAll<T & Element>(`[data-el="${name}"]`)) as T[];
  const one = <T extends Styled = HTMLElement>(name: string, within: ParentNode = root) => all<T>(name, within)[0];
  const write = writer();

  const world = one("world");
  const chart = one("chart");
  const regionIslands = all<SVGElement>("regions");
  const coast = all<SVGElement>("coast");
  const routes = all<SVGElement>("route", chart);
  const ghosts = all("ghost");
  const sheets = all("sheet").map((sheet) => {
    const page = one("page", sheet);
    return { sheet, page, fact: one("fact", page), mark: one("mark", page), scroll: 0 };
  });
  const fare = sheets[FARE_PAGE].page;
  const fareParts = {
    field: one("month-field", fare),
    month: one("month", fare),
    menu: one("menu", fare),
    april: one("april", fare),
    may: one("may", fare),
    search: one("search", fare),
    before: one("april-fares", fare),
    after: one("may-fares", fare),
  };
  const plan = one("plan");
  const letters = all("letter");
  const helpers = all("helper");
  const lead = one("lead");
  const planParts = {
    full: one("plan-full"),
    query: one("plan-query"),
    body: one("plan-body"),
    text: one("query"),
    list: one("plan-rows"),
    rows: all("plan-row"),
    foot: one("plan-foot"),
    approval: one("approval"),
    approvalText: one("approval-text"),
    run: one("run"),
  };
  const regions = all("region");
  const status = one("status");
  const statusTitle = one("status-title");
  const statusMeta = one("status-meta");
  const report = one("report");
  const paper = report.firstElementChild as HTMLElement;
  const art = one<SVGElement>("cover", report);
  const rows = all("row", report);
  const claims = all("claim", report);
  const sources = one("sources", report);
  const scrim = one("scrim");
  const confirm = one("confirm");
  const allow = one("allow");
  const ringEl = one("ring");
  const pointer = one<SVGElement>("pointer");

  let stage: Stage;
  // measured once per layout
  let planLift = 0;
  let planAt = { x: 0, y: 0, scale: 1 };
  /** How far above the middle the plan stands until the camera leaves it, on the screen. */
  let raise = 0;
  /** Whether the report leaves the status pill in the corner uncovered. */
  let pillClear = true;
  let runAt = { x: 0, y: 0 };
  let allowAt = { x: 0, y: 0 };
  let spots: Spots;
  let leadAt: Point = [0, 0];
  let reportAt = { x: 0, y: 0 };
  let tags: Tag[] = [];

  function layout(width: number, height: number) {
    stage = stageFor(width, height, cover);
    const { sheet, mode, frame } = stage;
    root.dataset.mode = mode;
    const place = (el: HTMLElement, scale: number) =>
      Object.assign(el.style, {
        left: `${frame.x / scale}px`,
        top: `${frame.y / scale}px`,
        width: `${frame.width / scale}px`,
        height: `${frame.height / scale}px`,
      });
    place(chart, FINAL_ZOOM);
    const put = (el: HTMLElement, [x, y]: [number, number], w: number, h: number) => {
      el.style.width = `${w}px`;
      el.style.height = `${h}px`;
      write.transform(
        el,
        `translate(${(x - (w * SHEET_SCALE) / 2).toFixed(2)}px, ${(y - (h * SHEET_SCALE) / 2).toFixed(2)}px) scale(${SHEET_SCALE})`,
      );
    };
    sheets.forEach((s, i) => {
      const [x, y] = onChart(stage, PINS[mode][i]);
      const centre: [number, number] = [x, y + (sheet.height * SHEET_SCALE) / 2];
      put(ghosts[i], centre, sheet.width, sheet.height);
      put(s.sheet, centre, sheet.width, sheet.height);
      const viewport = sheet.height - SHEET_HEAD;
      const max = Math.max(0, s.page.offsetHeight - viewport);
      // the fare search stops at its form, the others a little above the fact
      s.scroll =
        i === FARE_PAGE
          ? clamp(box(fareParts.field, s.page).y - FORM_GAP[mode], 0, max)
          : clamp(box(s.fact, s.page).cy - viewport * 0.6, 0, max);
    });

    const planWidth = Math.min(mode === "compact" ? 336 : 520, width - 24);
    plan.style.width = `${planWidth}px`;
    plan.style.height = "";
    const planHeight = plan.offsetHeight;
    const queryHeight = planParts.body.offsetTop * 2 + planParts.text.offsetTop + planParts.text.offsetHeight;
    planParts.query.style.height = `${queryHeight}px`;
    planLift = (planHeight - queryHeight) / 2;
    // a phone on its side is lower than the plan card
    const fit = Math.min(1, (height - 16) / planHeight);
    const [px, py] = onChart(stage, ORIGIN[mode]);
    const small = SHEET_SCALE * fit;
    plan.style.height = `${planHeight}px`;
    planAt = { x: px - (planWidth * small) / 2, y: py - (planHeight * small) / 2, scale: small };
    // a sample that waits below the fold keeps its plan near the top of the stage, to be seen
    raise = cover ? 0 : Math.min(0, PLAN_TOP + (planHeight * fit) / 2 - height / 2);

    const run = box(planParts.run, plan);
    runAt = { x: width / 2 + (run.cx - planWidth / 2) * fit, y: height / 2 + raise + (run.cy - planHeight / 2) * fit };
    const button = box(allow, confirm);
    allowAt = {
      x: (width - confirm.offsetWidth) / 2 + button.cx + confirm.clientLeft,
      y: (height - confirm.offsetHeight) / 2 + button.cy + confirm.clientTop,
    };
    leadAt = leadPoint(stage, onChart(stage, ORIGIN[mode]), { width: planWidth * fit, height: planHeight * fit });
    pillClear = paper.offsetLeft > status.offsetLeft + status.offsetWidth + 8;
    reportAt = { x: width / 2, y: paper.offsetTop + Math.min(70, paper.offsetHeight / 3) };

    tags = [lead, ...helpers].map((el) => {
      const name = el.lastElementChild as HTMLElement;
      return { left: name.offsetLeft, top: name.offsetTop, width: name.offsetWidth, height: name.offsetHeight };
    });

    // where things are on the pages once they have scrolled, for the helpers' cursors
    const onPage = (el: HTMLElement, i: number): Box => {
      const b = box(el, sheets[i].page);
      const top = SHEET_HEAD + b.y - sheets[i].scroll;
      return { left: b.x, right: b.x + el.offsetWidth, top, bottom: top + el.offsetHeight };
    };
    spots = {
      facts: sheets.map((s, i) => onPage(s.fact, i)),
      month: onPage(fareParts.field, FARE_PAGE),
      may: onPage(fareParts.may, FARE_PAGE),
      search: onPage(fareParts.search, FARE_PAGE),
    };
  }

  /** The person's arrow comes from `from`, presses `to` at `at` and leaves. */
  function press(t: number, from: { x: number; y: number }, to: { x: number; y: number }, at: number, travel: number) {
    const start = at - travel - 120;
    const k = easeSoft(progress(t, start, at - 120));
    const x = lerp(from.x, to.x, k);
    const y = lerp(from.y, to.y, k) - Math.sin(Math.PI * k) * 18;
    write.move(pointer, x - 5, y - 3, t > at - 60 && t < at + 120 ? 0.88 : 1);
    write.opacity(pointer, Math.min(progress(t, start, start + 200), 1 - progress(t, at + 260, at + 520)));
  }

  const toScreen = ([x, y]: Point, camera: Camera) => ({
    x: (x - camera.x) * camera.zoom + stage.width / 2,
    y: (y - camera.y) * camera.zoom + stage.height / 2,
  });

  /** The moments the helpers press something, with the helper that presses. */
  const presses = times.arrive
    .flatMap((arrive, i) =>
      (i === FARE_PAGE ? [arrive + 340 / pace, arrive + 720 / pace, SEARCH_AT] : [arrive + 380 / pace]).map((at) => ({
        at,
        i,
      })),
    )
    .sort((a, b) => a.at - b.at);

  /** The soft ring where a helper clicks, in that helper's color. */
  function renderPress(t: number, camera: Camera) {
    const last = presses.findLast((p) => t >= p.at);
    const p = last ? progress(t, last.at, last.at + 600) : 1;
    if (!last || p >= 1 || !cut.visits.includes(last.i)) return write.opacity(ringEl, 0);
    const k = Math.floor(last.i / 2);
    const spot = toScreen(helperPoint(last.at, k, stage, leadAt, spots, cut), camera);
    if (ringEl.dataset.branch !== String(k)) ringEl.dataset.branch = String(k);
    write.move(ringEl, spot.x, spot.y, 0.35 + 0.55 * easeOut(p));
    write.opacity(ringEl, p < 0.15 ? p / 0.15 : 1 - easeInOut((p - 0.15) / 0.85));
  }

  function renderCursors(t: number, camera: Camera) {
    const lead0: Point = [leadAt[0], leadAt[1] + raised(t, camera)];
    const states = cursorsAt(t, stage, camera, { lead: lead0, report: reportAt, spots, tags, cut });
    [lead, ...helpers].forEach((el, i) => {
      const { x, y, opacity, name } = states[i];
      write.move(el, x, y);
      write.opacity(el, opacity);
      write.fade(el.lastElementChild as HTMLElement, name);
    });
  }

  const pressed = (t: number, at: number) => (t > at - 60 && t < at + 140 ? "scale(0.95)" : "none");

  /** The plan's raise in chart units: it keeps its size on the screen as the camera goes. */
  const raised = (t: number, camera: Camera) => (raise * (1 - move(t, times.lift, 1000))) / camera.zoom;

  function renderPlan(t: number, camera: Camera) {
    write.transform(
      plan,
      `translate(${planAt.x.toFixed(2)}px, ${(planAt.y + raised(t, camera)).toFixed(2)}px) scale(${planAt.scale})`,
    );
    const typed = Math.round(letters.length * progress(t, 0, times.typed));
    letters.forEach((letter, i) => write.opacity(letter, i < typed ? 1 : 0));
    const k = move(t, times.plan - 100, 600);
    const lift = `translateY(${((1 - k) * planLift).toFixed(2)}px)`;
    write.transform(planParts.body, lift);
    write.transform(planParts.query, lift);
    write.opacity(planParts.query, 1 - k);
    write.opacity(planParts.full, k);
    write.opacity(planParts.list, k);
    planParts.rows.forEach((row, i) => write.opacity(row, fadeIn(t, times.plan + 100 + i * 100, 400)));
    write.opacity(planParts.foot, fadeIn(t, times.plan + 550, 400));
    const ran = t >= times.run;
    write.text(planParts.approvalText, ran ? "Running" : "Waiting for approval");
    const tone = ran ? "working" : "waiting";
    if (planParts.approval.dataset.tone !== tone) planParts.approval.dataset.tone = tone;
    write.transform(planParts.run, pressed(t, times.run));
    write.opacity(plan, 1 - move(t, times.outline, 600));
  }

  function renderSheets(t: number, camera: Camera) {
    const gone = move(t, times.clear, 500);
    sheets.forEach((s, i) => {
      const state = pageState(t, i, cut);
      write.opacity(s.sheet, state.open);
      write.opacity(
        ghosts[i],
        fadeIn(t, times.lift + 300 + i * 120, 400) * (1 - state.open) * (1 - gone) * clamp((1.2 - camera.zoom) / 0.5),
      );
      write.transform(s.page, `translateY(${(-s.scroll * state.scroll).toFixed(2)}px)`);
      write.transform(s.mark, `scaleX(${state.mark.toFixed(3)})`);
      write.opacity(s.mark, state.mark > 0 ? 1 : 0);
      if (i !== FARE_PAGE) return;
      const month = state.may ? "May" : "April";
      write.text(fareParts.month, month);
      write.text(fareParts.search, `Search flights in ${month}`);
      write.opacity(fareParts.menu, state.menu);
      fareParts.field.toggleAttribute("data-open", state.menu > 0);
      fareParts.may.toggleAttribute("data-on", state.hoverMay);
      fareParts.april.toggleAttribute("data-on", !state.hoverMay);
      write.opacity(fareParts.before, 1 - state.results * 2);
      write.opacity(fareParts.after, state.results * 2 - 1);
    });
  }

  function renderRegions(t: number, camera: Camera) {
    const { width, height, mode } = stage;
    regions.forEach((region, i) => {
      const [fx, fy] = BRANCH_LABELS[mode][i];
      const [wx, wy] = onChart(stage, [fx, fy]);
      write.move(
        region,
        (wx - camera.x) * camera.zoom + width / 2 - fx * width,
        (wy - camera.y) * camera.zoom + height / 2 - fy * height,
      );
      write.opacity(
        region,
        fadeIn(t, times.lift + 800 + i * 200, 400) * clamp((0.9 - camera.zoom) / 0.2) * (t < times.pull ? 1 : 0),
      );
    });
  }

  function renderStatus(t: number) {
    const s = statusAt(t, cut);
    write.text(statusTitle, s.title);
    write.text(statusMeta, s.meta);
    if (status.dataset.tone !== s.tone) status.dataset.tone = s.tone;
    // a phone has no room for it beside the finished report
    const phone = stage.mode === "compact" ? 1 - move(t, times.pull, 400) : 1;
    write.opacity(status, fadeIn(t, times.plan, 400) * phone * (1 - move(t, pillClear ? times.statusOut : times.report, 400)));
  }

  function renderReport(t: number) {
    const start = times.report;
    write.opacity(report, progress(t, start, start + 350));
    write.move(report, 0, (1 - fadeIn(t, start, 900)) * 28);
    write.opacity(art, fadeIn(t, start + 200, 600));
    rows.forEach((row, i) => write.opacity(row, fadeIn(t, start + 500 + i * 220, 350)));
    claims.forEach((claim) =>
      write.opacity(claim, fadeIn(t, start + 600 + (Number(claim.dataset.source) - 1) * 160, 350)),
    );
    write.opacity(sources, fadeIn(t, start + 1500, 500));
  }

  function renderPerson(t: number) {
    const { width, mode } = stage;
    const compact = mode === "compact";
    const shown = confirmOpacity(t, cut);
    write.opacity(scrim, shown);
    write.opacity(confirm, shown);
    write.move(confirm, 0, (1 - fadeIn(t, CONFIRM_AT, 480)) * 14);
    write.transform(allow, pressed(t, ALLOW_AT));
    if (t < CONFIRM_AT) {
      press(t, { x: runAt.x + (compact ? 30 : Math.min(200, width / 6)), y: runAt.y + (compact ? 40 : 90) }, runAt, times.run, 800);
    } else {
      press(t, { x: allowAt.x + (compact ? 70 : 200), y: allowAt.y + (compact ? 80 : 130) }, allowAt, ALLOW_AT, 650);
    }
  }

  function render(t: number) {
    const { width, height } = stage;
    const camera = cameraAt(t, stage, cut);
    write.move(world, width / 2 - camera.x * camera.zoom, height / 2 - camera.y * camera.zoom, camera.zoom);
    // the report comes up over a quiet sheet
    const left = 1 - move(t, times.fade, 700);
    write.fade(world, left);
    regionIslands.forEach((g) => write.opacity(g, 1 - move(t, times.outline, 700) * 0.85));
    routes.forEach((piece) => {
      const { branch, leg, piece: n } = piece.dataset;
      const drawn = routeDrawn(t, Number(branch), cut)[Number(leg)];
      write.opacity(piece, (Number(n) + 1) / ROUTE_PIECES <= drawn + 0.001 ? 1 : 0);
    });
    coast.forEach((piece, i) => {
      const ring = Number(piece.dataset.ring);
      const k = easeSoft(progress(t, times.outline + ring * 150, times.outline + 800 + ring * 150));
      write.opacity(piece, (i % 24) / 24 < k ? 1 : 0);
    });
    renderPlan(t, camera);
    renderSheets(t, camera);
    renderRegions(t, camera);
    renderStatus(t);
    renderReport(t);
    renderPerson(t);
    renderPress(t, camera);
    renderCursors(t, camera);
  }

  return { layout, render };
}
