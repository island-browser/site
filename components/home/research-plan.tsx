import h from "./home.module.css";

type Kind = "question" | "step" | "a" | "b" | "c" | "join" | "result";

const NODES = {
  question: { kind: "question", label: "Question", title: "Which laptop fits my budget and work?", x: 0, y: 166 },
  shortlist: { kind: "step", label: "Step", title: "Shortlist current laptops", x: 194, y: 166 },
  reviews: { kind: "a", label: "Branch A", title: "Read professional reviews", x: 388, y: 8 },
  tests: { kind: "a", label: "Branch A", title: "Collect battery and keyboard tests", x: 582, y: 8 },
  prices: { kind: "b", label: "Branch B", title: "Compare prices at retailers", x: 388, y: 166 },
  stock: { kind: "b", label: "Branch B", title: "Check stock and return policies", x: 582, y: 166 },
  forums: { kind: "c", label: "Branch C", title: "Read owner forums", x: 388, y: 324 },
  join: { kind: "join", label: "Join", title: "Weigh reviews, prices and owners", x: 776, y: 166 },
  result: { kind: "result", label: "Result", title: "Write the recommendation", x: 776, y: 324 },
} satisfies Record<string, { kind: Kind; label: string; title: string; x: number; y: number }>;

type Id = keyof typeof NODES;

const EDGES: [string, Kind][] = [
  ["M148 220H194", "step"],
  ["M342 220C365 220 365 62 388 62", "a"],
  ["M342 220H388", "b"],
  ["M342 220C365 220 365 378 388 378", "c"],
  ["M536 62H582", "a"],
  ["M536 220H582", "b"],
  ["M730 62C753 62 753 220 776 220", "a"],
  ["M730 220H776", "b"],
  ["M536 378H730C753 378 753 220 776 220", "c"],
  ["M850 274V324", "result"],
];

const BRANCHES: Id[][] = [["reviews", "tests"], ["prices", "stock"], ["forums"]];

function Node({ id, placed = false }: { id: Id; placed?: boolean }) {
  const n = NODES[id];
  return (
    <div className={`${h.node} ${h[n.kind]}`} style={placed ? { left: n.x, top: n.y, position: "absolute" } : undefined}>
      <div className={h.nodeLabel}>{n.label}</div>
      <div className={h.nodeTitle}>{n.title}</div>
    </div>
  );
}

/** The sample plan: a graph where 924px fits, otherwise a column. Never scrolls sideways. */
export function ResearchPlan() {
  return (
    <div className={h.plan}>
      <div className={h.graph}>
        <svg width="924" height="440" fill="none" strokeWidth="2" className="absolute inset-0">
          {EDGES.map(([d, kind]) => (
            <path key={d} d={d} className={h[`edge-${kind}`]} />
          ))}
        </svg>
        {(Object.keys(NODES) as Id[]).map((id) => (
          <Node key={id} id={id} placed />
        ))}
      </div>
      <div className={h.column}>
        <Node id="question" />
        <Node id="shortlist" />
        <div className={h.branches}>
          {BRANCHES.map((ids) => (
            <div key={ids[0]} className="flex flex-col gap-2">
              {ids.map((id) => (
                <Node key={id} id={id} />
              ))}
            </div>
          ))}
        </div>
        <Node id="join" />
        <Node id="result" />
      </div>
    </div>
  );
}
