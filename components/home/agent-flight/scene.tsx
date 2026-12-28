// Everything on the stage, as markup. Without script only the finished picture shows: the island,
// the route, the pins and the report. renderer.ts moves the rest.

import { Globe, Workflow } from "lucide-react";
import { type CSSProperties, Fragment } from "react";

import { assetPath } from "@/lib/site";

import f from "./agent-flight.module.css";
import {
  BRANCH_LABELS,
  type Mode,
  PHOTO,
  PINS,
  type Point,
  coastRings,
  legPieces,
  linePath,
  ring,
  routeLegs,
} from "./geometry.ts";
import { PAGE_BODIES } from "./pages";
import { Report } from "./report";
import { BRANCHES, PAGES, QUERY } from "./story.ts";

const MODES: Mode[] = ["wide", "medium", "compact"];
const SHAPES = ["wide", "tall"] as const;
const shapeOf = (mode: Mode) => (mode === "compact" ? "tall" : "wide");
const branchClass = { A: f.branchA, B: f.branchB, C: f.branchC };

/** A position per layout, as CSS variables that container queries choose between. */
function place(points: Record<Mode, Point>): CSSProperties {
  return Object.fromEntries(
    MODES.flatMap((mode) => [
      [`--x-${mode}`, `${(points[mode][0] * 100).toFixed(2)}%`],
      [`--y-${mode}`, `${(points[mode][1] * 100).toFixed(2)}%`],
    ]),
  ) as CSSProperties;
}

const at = (table: Record<Mode, Point[]>, i: number) =>
  place({ wide: table.wide[i], medium: table.medium[i], compact: table.compact[i] });

/** Sea lines around the edges, three quiet islands for the branches, and the coast to be found. */
function Chart({ shape }: { shape: "wide" | "tall" }) {
  const width = 1000;
  const height = shape === "wide" ? 625 : 1250;
  const pins = PINS[shape === "wide" ? "wide" : "compact"];
  const radius = shape === "wide" ? 280 : 330;
  const lines: [number, number, number, number][] = [
    [-0.05, 0.1, 0.2, 1], [1.02, 0.04, 0.22, 2.6], [0.55, 1.08, 0.2, 4.1],
    [-0.02, 1.02, 0.16, 5.3], [1.06, 0.82, 0.17, 0.4], [0.46, -0.14, 0.16, 3.3],
  ];
  const regions: [number, number, number][] = [[0, 1, 1.3], [2, 3, 2.9], [4, 5, 5.2]];
  return (
    <svg className={shape === "wide" ? f.chartWide : f.chartTall} viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none">
      <g className={f.seaLines}>
        {lines.map(([x, y, r, seed]) =>
          Array.from({ length: 6 }, (_, i) => (
            <path
              key={`${seed}-${i}`}
              d={ring(x * width, y * height, (r + i * 0.035) * width, (r + i * 0.035) * width * 0.72, seed + i * 0.22, 0.1)}
              opacity={(0.3 - i * 0.035).toFixed(3)}
            />
          )),
        )}
      </g>
      <g className={f.regions} data-el="regions">
        {regions.map(([a, b, seed]) =>
          [0, 1, 2].map((i) => (
            <path
              key={`${seed}-${i}`}
              d={ring(
                ((pins[a][0] + pins[b][0]) / 2) * width,
                ((pins[a][1] + pins[b][1]) / 2) * height + 40,
                radius * (1 - i * 0.24),
                radius * (1 - i * 0.24) * 0.72,
                seed + i * 0.4,
                0.14,
              )}
            />
          )),
        )}
      </g>
      {coastRings(shape, width, height).map((pieces, r) => (
        <g key={r} className={f.coast} opacity={[1, 0.55, 0.3][r]}>
          {pieces.map((d) => (
            <path key={d} d={d} data-el="coast" data-ring={r} />
          ))}
        </g>
      ))}
    </svg>
  );
}

/** The route over the chart; one set per layout because the pins differ. */
function ChartRoute({ mode }: { mode: Mode }) {
  const height = mode === "compact" ? 1250 : 625;
  return (
    <svg className={`${f.chartRoute} ${f[`${mode}Only`]}`} viewBox={`0 0 1000 ${height}`} preserveAspectRatio="none">
      {routeLegs(mode, 1000, height).map((legs, k) =>
        legs.map((leg, n) =>
          legPieces(leg).map((d, piece) => (
            <path key={d} d={d} data-el="route" data-branch={k} data-leg={n} data-piece={piece} />
          )),
        ),
      )}
    </svg>
  );
}

/**
 * The photograph, with the beach line and the route drawn over it. A second copy lies underneath, so
 * that nothing shows at the edges while the one on top is still a little smaller than the stage.
 */
function Island({ photo }: { photo?: Photo }) {
  const photos = SHAPES.map((shape) => (
    // eslint-disable-next-line @next/next/no-img-element -- static export, sized by CSS
    <img
      key={shape}
      className={shape === "wide" ? f.photoWide : photo?.phone ? f.photoPhone : f.photoTall}
      src={photo?.src ?? assetPath(`/home/aerial${shape === "wide" ? "" : "-tall"}.webp`)}
      width={shape === "wide" ? 2200 : 1080}
      height={shape === "wide" ? 1375 : 1350}
      loading={photo ? "eager" : "lazy"}
      decoding="async"
      alt=""
    />
  ));
  return (
    <div className={f.island} data-el="island">
      {photos}
      <div className={f.settle} data-el="settle">
        {photos}
        {SHAPES.map((shape) => {
          const units = PHOTO[shape];
          return (
            <svg key={shape} className={shape === "wide" ? f.inkWide : f.inkTall} viewBox={`0 0 ${units.width} ${units.height}`} preserveAspectRatio="none">
              <path className={f.shore} d={linePath(units.coast, true)} />
            </svg>
          );
        })}
        {MODES.map((mode) => {
          const units = PHOTO[shapeOf(mode)];
          // only the way from each branch's first find to its second: the legs out of the question
          // would run over open sea
          const d = routeLegs(mode, units.width, units.height)
            .map(([, between]) => linePath(between))
            .join("");
          return (
            <svg key={mode} data-el="ink" className={`${f.ink} ${f[`${mode}Only`]}`} viewBox={`0 0 ${units.width} ${units.height}`} preserveAspectRatio="none">
              <path className={f.casing} d={d} />
              <path className={f.track} d={d} />
            </svg>
          );
        })}
      </div>
    </div>
  );
}

/** An agent's pointer: a plain arrowhead in its color with its name beside it. */
function AgentCursor({ name, color, element }: { name: string; color: string; element: string }) {
  return (
    <div className={`${f.cursor} ${color}`} data-el={element}>
      <svg viewBox="0 0 22 22">
        <path d="M2.5 2.5 19 9.2l-7.2 2.6L9.2 19z" />
      </svg>
      <span>{name}</span>
    </div>
  );
}

const PLAN_ROWS = [
  { branch: null, name: "Shortlist islands", meta: "3 candidates" },
  ...BRANCHES.map((b) => ({ branch: b.id, name: `Branch ${b.id} · ${b.name}`, meta: "2 pages" })),
  { branch: null, name: "Compare → Report", meta: "with sources" },
];

/** The question and its plan, waiting for the person. */
function PlanCard() {
  return (
    <div className={f.plan} data-el="plan">
      <i className={f.planBack} data-el="plan-full" />
      <i className={f.planBack} data-el="plan-query" />
      <div className={f.planBody} data-el="plan-body">
        <p className={f.planKicker}>
          <Workflow />
          Research plan
        </p>
        <p className={f.query} data-el="query">
          {Array.from(QUERY, (letter, i) => (
            <span key={i} data-el="letter">
              {letter}
            </span>
          ))}
        </p>
        <div className={f.planRows} data-el="plan-rows">
          {PLAN_ROWS.map((row) => (
            <div key={row.name} data-el="plan-row">
              <span className={`${f.dot} ${row.branch ? branchClass[row.branch] : f.neutral}`} />
              <span>{row.name}</span>
              <span className={f.meta}>{row.meta}</span>
            </div>
          ))}
        </div>
        <div className={f.planFoot} data-el="plan-foot">
          <span className={f.approval} data-el="approval">
            <span className={f.dot} />
            <span data-el="approval-text">Waiting for approval</span>
          </span>
          <span className={f.primary} data-el="run">
            Run plan
          </span>
        </div>
      </div>
    </div>
  );
}

/** A photograph already in hand: the opening fetches it itself, to show how far it has come. */
export interface Photo {
  src: string;
  /** The upright picture with more sea above and below, for a whole phone screen. */
  phone: boolean;
}

export function Scene({ photo }: { photo?: Photo } = {}) {
  return (
    <>
      <div className={f.world} data-el="world">
        <div className={f.chart} data-el="chart">
          <Chart shape="wide" />
          <Chart shape="tall" />
          {MODES.map((mode) => (
            <ChartRoute key={mode} mode={mode} />
          ))}
        </div>
        {PAGES.map((page) => (
          <div key={page.domain} className={f.ghost} data-el="ghost" />
        ))}
        {PAGES.map((page, i) => {
          const Body = PAGE_BODIES[i];
          return (
            <div key={page.domain} className={f.sheet} data-el="sheet">
              <div className={f.sheetHead}>
                <Globe />
                <b>{page.domain}</b>
                <span className={f.sheetBranch}>
                  <span className={`${f.dot} ${branchClass[page.branch]}`} />
                  Branch {page.branch}
                </span>
              </div>
              <div className={f.viewport}>
                <div className={f.page} data-el="page">
                  <Body />
                </div>
              </div>
            </div>
          );
        })}
        <PlanCard />
      </div>

      <Island photo={photo} />

      {BRANCHES.map((b, i) => (
        <div key={b.id} className={f.region} style={at(BRANCH_LABELS, i)} data-el="region">
          <span>
            <span className={`${f.dot} ${branchClass[b.id]}`} />
            <span className={f.long}>Branch </span>
            {b.id}
          </span>
        </div>
      ))}

      {PAGES.map((page, i) => (
        <div key={page.domain} className={f.pin} style={at(PINS, i)} data-el="pin">
          <span className={f.stem} />
          <span className={f.head} />
          <span className={f.chip}>
            <span className={`${f.dot} ${branchClass[page.branch]}`} />
            <span className={f.full}>{page.fact}</span>
            <span className={f.short}>{page.shortFact}</span>
            <b>[{i + 1}]</b>
          </span>
        </div>
      ))}

      <div className={f.status} data-el="status" data-tone="done">
        <span className={f.dot} />
        <b data-el="status-title">Report ready</b>
        <span className={f.meta} data-el="status-meta">
          6 sources
        </span>
      </div>

      <Report />

      <div className={f.scrim} data-el="scrim" />
      <div className={f.confirmAnchor}>
        <div className={f.confirm} data-el="confirm">
          <p className={f.confirmTitle}>
            <span className={f.dot} />
            Allow this action?
          </p>
          <p className={f.confirmSite}>farefinder.example</p>
          <p>Click “Search flights in May”</p>
          <div className={f.confirmButtons}>
            <span className={f.primary} data-el="allow">
              Allow once
            </span>
            <span>Allow for this task</span>
            <span>Trust this site</span>
            <span>Cancel</span>
          </div>
        </div>
      </div>

      <div className={f.ring} data-el="ring" />
      {BRANCHES.map((b) => (
        <AgentCursor key={b.id} name={b.helper} color={branchClass[b.id]} element="helper" />
      ))}
      <AgentCursor name="Agent" color={f.lead} element="lead" />

      {/* The person's pointer: the ordinary arrow, without a color of its own. */}
      <div className={f.pointer} data-el="pointer">
        <svg viewBox="0 0 24 24">
          <path d="M5 2.5v17l4.4-4.1 2.8 6.2 3-1.4-2.8-6h6z" />
        </svg>
        <span>You</span>
      </div>
    </>
  );
}
