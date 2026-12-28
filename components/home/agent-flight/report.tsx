// The report card: three islands compared, with a citation on every claim about the winner.

import f from "./agent-flight.module.css";
import { PAGES } from "./story.ts";

/** Each claim is [text, number of the page it comes from]. */
const ROWS: { criterion: string; winner: [string, number][]; others: [string, string] }[] = [
  { criterion: "Sea", winner: [["22 °C", 1], ["3 rainy", 2]], others: ["19 °C", "24 °C"] },
  { criterion: "Flight", winner: [["$312", 3], ["40 min", 4]], others: ["$455", "$520"] },
  { criterion: "Room", winner: [["$96", 5]], others: ["$110", "$140"] },
  { criterion: "Quiet", winner: [["Yes", 6]], others: ["Some", "No"] },
];

export function Report() {
  return (
    <div className={f.report} data-el="report">
      <p className={f.kicker}>Research report</p>
      <p className={f.reportTitle}>Norrholm, 9 to 16 May</p>
      <table className={f.table}>
        <thead>
          <tr>
            <th />
            <th>Norrholm</th>
            <th>Vela</th>
            <th>Bruma</th>
          </tr>
        </thead>
        <tbody>
          {ROWS.map((row) => (
            <tr key={row.criterion}>
              <th>{row.criterion}</th>
              <td className={f.winner}>
                <i data-el="win" />
                <div>
                  {row.winner.map(([text, source]) => (
                    <span key={source} data-el="claim" data-source={source}>
                      {text}
                      <sup>[{source}]</sup>
                    </span>
                  ))}
                </div>
              </td>
              {row.others.map((text) => (
                <td key={text} className={f.other}>
                  <span data-el="other">{text}</span>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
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
  );
}
