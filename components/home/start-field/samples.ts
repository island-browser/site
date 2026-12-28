// The sample requests of the start field. Every site and figure is invented, and agrees with the
// sample research (../agent-flight/story.ts). Nothing here is a real answer.

export type Mode = "search" | "agent" | "research";

export interface Result {
  title: string;
  domain: string;
  line: string;
}

export interface Reply {
  /** What the agent did, one line per tool call. */
  tools: string[];
  answer: string;
}

export interface Sample {
  text: string;
  results?: Result[];
  reply?: Reply;
}

export interface ModeInfo {
  id: Mode;
  label: string;
  /** As the start page words it. */
  placeholder: string;
  send: string;
  samples: Sample[];
}

/** The small research the field runs: the plan's branches with what each finds. */
export const RESEARCH = {
  branches: [
    { name: "Weather and sea", pages: 2, facts: "22 °C sea · 3 rainy days" },
    { name: "Flights", pages: 2, facts: "$312 return · 40 min ferry" },
    { name: "Rooms and quiet", pages: 2, facts: "$96 a night · quiet in May" },
  ],
  title: "Norrholm, 9 to 16 May",
  /** The report's facts, each with the number of its source as the whole research counts them. */
  findings: [
    { fact: "22 °C sea", source: 1, domain: "seatemps.example" },
    { fact: "$312 return", source: 3, domain: "farefinder.example" },
    { fact: "$96 a night", source: 5, domain: "smallstays.example" },
    { fact: "Quiet in May", source: 6, domain: "travelnotes.example" },
  ],
};

export const MODES: ModeInfo[] = [
  {
    id: "search",
    label: "Search",
    placeholder: "Search or enter an address",
    send: "Search",
    samples: [
      {
        text: "weather in Norrholm in May",
        results: [
          { title: "Sea temperatures · May", domain: "seatemps.example", line: "Norrholm: 22 °C on average in May, comfortable for swimming." },
          { title: "Norrholm rain and wind", domain: "islandweather.example", line: "May usually brings 3 rainy days and a light wind." },
          { title: "Is Norrholm crowded?", domain: "travelnotes.example", line: "July is busy. In May you share the beach with gulls." },
        ],
      },
      {
        text: "ferry to Norrholm",
        results: [
          { title: "Ferry timetable", domain: "ferries.example", line: "From Mainland Pier at 09:10 and 17:40. The crossing takes 40 minutes." },
          { title: "Flights to Norrholm", domain: "farefinder.example", line: "Return fares from home, searched by month." },
          { title: "Harbour Room", domain: "smallstays.example", line: "A room by the harbour where the ferry comes in." },
        ],
      },
      {
        text: "rooms near Norrholm harbour",
        results: [
          { title: "Harbour Room", domain: "smallstays.example", line: "$96 a night in May." },
          { title: "Is Norrholm crowded?", domain: "travelnotes.example", line: "The paths are empty in spring and the cafés open late." },
          { title: "Ferry timetable", domain: "ferries.example", line: "40 minutes from Mainland Pier, $9 single." },
        ],
      },
    ],
  },
  {
    id: "agent",
    label: "Ask Agent",
    placeholder: "Ask the agent anything",
    send: "Ask the agent",
    samples: [
      {
        text: "Summarize this page",
        reply: {
          tools: ["Read the page · travelnotes.example"],
          answer: "Norrholm is crowded in July and quiet in spring. In May the cafés open late, the paths are empty and the water is warm enough. Vela fills up at weekends, and Santa Bruma stays busy all month.",
        },
      },
      {
        text: "When does the ferry leave?",
        reply: {
          tools: ["Read the page · ferries.example"],
          answer: "From Mainland Pier at 09:10 and 17:40. The crossing takes 40 minutes and a single ticket is $9.",
        },
      },
      {
        text: "Find the cheapest May fare here",
        reply: {
          tools: [
            "Read the page · farefinder.example",
            "Click “Search flights in May” · you allowed it once",
            "Read the page · farefinder.example",
          ],
          answer: "The cheapest May fare is $312 return, direct, leaving at 07:30 and landing at 10:05.",
        },
      },
    ],
  },
  {
    id: "research",
    label: "Research",
    placeholder: "Research a question — you'll see the plan first",
    send: "Research",
    // the sample research answers all three
    samples: [
      { text: "A quiet island in May" },
      { text: "Warm sea, room under $120" },
      { text: "Flights under $400" },
    ],
  },
];

const COMMON = new Set("a an and are at does for find has have here how i in is it me my of on the this to what when where which with".split(" "));

const words = (text: string) => text.toLowerCase().match(/[\p{L}\p{N}$]+/gu) ?? [];

/**
 * The sample for a typed text: itself when the words are the same (case and punctuation aside),
 * otherwise the one of that mode that shares the most words, marked as not exact.
 */
export function matchSample(mode: Mode, text: string): { sample: Sample; exact: boolean } {
  const { samples } = MODES.find((m) => m.id === mode)!;
  const typed = words(text);
  const same = samples.find((s) => words(s.text).join(" ") === typed.join(" "));
  if (same) return { sample: same, exact: true };
  const meaning = new Set(typed.filter((w) => !COMMON.has(w)));
  const score = (s: Sample) => words(s.text).filter((w) => meaning.has(w)).length;
  const closest = samples.reduce((best, s) => (score(s) > score(best) ? s : best));
  return { sample: closest, exact: false };
}
