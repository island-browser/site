// The report the research ends on: a drawn cover, the chosen island's facts with their citations,
// and the six sources. Its sizes are in em, and agent-flight.module.css sets the em from the stage.

import f from "./agent-flight.module.css";
import { PAGES } from "./story.ts";

/** Each row: what was asked about, and the pages that answered it. */
const ROWS: [string, number[]][] = [
  ["Sea", [0, 1]],
  ["Getting there", [2, 3]],
  ["Room", [4]],
  ["Quiet", [5]],
];

/** The island the research found, drawn flat. */
function Cover() {
  return (
    <svg className={f.cover} viewBox="0 0 544 204" preserveAspectRatio="xMidYMid slice" data-el="cover">
      <rect width="544" height="204" fill="var(--flight-sand)" />
      <circle cx="424" cy="56" r="28" fill="var(--flight-c)" />
      <path d="M62 132C98 126 120 92 158 78s56 4 78-14 44-32 74-20 34 44 68 52 62 8 98 34z" fill="var(--flight-ink)" />
      <rect y="130" width="544" height="74" fill="var(--flight-b)" />
      <path d="M54 134C120 122 420 122 490 134c-60 13-140 17-222 17S110 146 54 134z" fill="var(--flight-sea)" />
      <path d="M205 130V104l24-16 24 16v26z" fill="var(--flight-sea)" />
      <path d="M200 107l29-20 29 20" fill="none" stroke="var(--flight-c)" strokeWidth="6" strokeLinejoin="round" strokeLinecap="round" />
      <path d="M213 109h11v11h-11zM235 111h10v19h-10z" fill="var(--flight-c)" />
      <path
        d="M330 131v-13M330 118c-14-2-18 4-20 9 6-5 13-6 20-9zm0 0c12-6 20-1 23 5-8-4-15-4-23-5zm0 0c1-10-6-14-12-14 7 3 10 8 12 14zm0 0c3-10 10-12 17-11-8 2-14 6-17 11z"
        fill="var(--flight-ink)"
        stroke="var(--flight-ink)"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M386 171h62l-9 13h-45z" fill="var(--flight-ink)" />
      <path d="M399 171v-13h30v13z" fill="var(--flight-sea)" />
      <path d="M409 158v-9h9v9z" fill="var(--flight-c)" />
      <path d="M350 186h28M458 186h36M70 166h66M108 182h40M236 172h54M468 156h34" stroke="var(--flight-sea)" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M92 56q8-8 14 0 6-8 14 0M140 40q6-6 11 0 5-6 11 0" fill="none" stroke="var(--flight-ink)" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}

export function Report() {
  return (
    <div className={f.report} data-el="report">
      <div className={f.paper}>
        <p className={f.kicker}>Research report</p>
        <p className={f.reportTitle}>Norrholm, 9 to 16 May</p>
        <Cover />
        <dl className={f.rows}>
          {ROWS.map(([name, pages]) => (
            <div key={name} data-el="row">
              <dt>{name}</dt>
              <dd>
                {pages.map((i) => (
                  <span key={i} data-el="claim" data-source={i + 1}>
                    {PAGES[i].fact}
                    <sup>[{i + 1}]</sup>
                  </span>
                ))}
              </dd>
            </div>
          ))}
        </dl>
        <div className={f.sources} data-el="sources">
          <p>Sources (6)</p>
          <ol>
            {PAGES.map((page, i) => (
              <li key={page.domain}>
                <b>[{i + 1}]</b>
                {page.domain}
              </li>
            ))}
          </ol>
        </div>
      </div>
    </div>
  );
}
