// The window the research turns into: an Island window with a tab row for each page read, grouped by
// branch, and the report in its page area. On a phone the rows are six marks over the report.
// turn-motion.ts moves it; its styles alone show it complete.

import { Fragment } from "react";

import { Report } from "./report";
import { BRANCHES, PAGES } from "./story.ts";
import f from "./turn.module.css";

const color = { A: f.a, B: f.b, C: f.c };

export function Turn() {
  return (
    <div className={f.turn} data-el="turn">
      <div className={f.desk} data-el="desk" data-grow="desk" />
      <div className={f.window} data-el="window">
        <div className={f.fill} data-el="fill" data-grow="window" />
        <svg className={f.outline} data-el="outline">
          <rect pathLength={1} rx="14" />
        </svg>
        <div className={f.side} data-grow="side">
          <div data-el="chrome" data-grow="chrome">
            <span className={f.lights}>
              <i />
              <i />
              <i />
            </span>
            <p className={f.name}>Norrholm in May</p>
          </div>
          {BRANCHES.map((branch) => (
            <Fragment key={branch.id}>
              <p className={f.branch} data-el="branch" data-grow="chrome">
                Branch {branch.id} · {branch.name}
              </p>
              {PAGES.map(
                (page) =>
                  page.branch === branch.id && (
                    <p key={page.domain} className={f.tab} data-el="tab" data-grow="tab">
                      <i className={color[page.branch]} />
                      <span>{page.title}</span>
                    </p>
                  ),
              )}
            </Fragment>
          ))}
        </div>
        <div className={f.leaf} data-el="leaf" data-grow="page">
          <div className={f.marks}>
            {PAGES.map((page) => (
              <span key={page.domain} data-el="tab-mark" data-grow="mark">
                <i className={color[page.branch]} />
                <b>{page.branch}</b>
              </span>
            ))}
          </div>
          <Report />
        </div>
      </div>
    </div>
  );
}
