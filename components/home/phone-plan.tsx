import h from "./home.module.css";

const BRANCHES = [
  { id: "a", name: "Branch A", steps: ["Read professional reviews", "Collect battery and keyboard tests"] },
  { id: "b", name: "Branch B", steps: ["Compare prices at retailers", "Check stock and return policies"] },
  { id: "c", name: "Branch C", steps: ["Read owner forums"] },
];

/** The sample plan as phones see it: the question, then the plan as a short tree. */
export function PhonePlan({ label }: { label: string }) {
  return (
    <div role="img" aria-label={label} className={h.phone}>
      <p className={h.phoneAsk}>
        <span>Question</span>
        <b>Which laptop fits my budget and work?</b>
      </p>
      <div className={h.tree}>
        <div className={h.rail}>
          <p className={h.trunk}>Shortlist current laptops</p>
          {BRANCHES.map((b) => (
            <div key={b.id} className={`${h.group} ${h[b.id]}`}>
              <p className={h.groupName}>
                <i />
                {b.name}
              </p>
              {b.steps.map((step) => (
                <p key={step}>{step}</p>
              ))}
            </div>
          ))}
          <p className={h.trunk}>Weigh reviews, prices and owners</p>
          <p className={`${h.trunk} ${h.last}`}>Write the recommendation</p>
        </div>
      </div>
      <div className={h.phoneRun}>
        <span>Nothing runs until you approve</span>
        <span className="btn btn-primary flex-none">Run plan</span>
      </div>
    </div>
  );
}
