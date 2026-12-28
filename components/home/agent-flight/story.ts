// The sample research shown on the home page. Every site, island and figure is invented.

export const QUERY =
  "A quiet island for a week in May: warm sea, flights under $400, a room under $120.";

export type BranchId = "A" | "B" | "C";

export const BRANCHES: { id: BranchId; name: string }[] = [
  { id: "A", name: "Weather and sea" },
  { id: "B", name: "Flights" },
  { id: "C", name: "Rooms and quiet" },
];

export interface SourcePage {
  branch: BranchId;
  title: string;
  domain: string;
  /** The fact the pin keeps, in full and in short. */
  fact: string;
  shortFact: string;
}

/** In the order the agent reads them. */
export const PAGES: SourcePage[] = [
  { branch: "A", title: "Sea temperatures · May", domain: "seatemps.example", fact: "22 °C sea", shortFact: "22 °C" },
  { branch: "A", title: "Rain and wind", domain: "islandweather.example", fact: "3 rainy days", shortFact: "3 rainy" },
  { branch: "B", title: "Flights to Norrholm", domain: "farefinder.example", fact: "$312 return", shortFact: "$312" },
  { branch: "B", title: "Ferry timetable", domain: "ferries.example", fact: "40 min ferry", shortFact: "40 min" },
  { branch: "C", title: "Harbour Room", domain: "smallstays.example", fact: "$96 a night", shortFact: "$96" },
  { branch: "C", title: "Is Norrholm crowded?", domain: "travelnotes.example", fact: "Quiet in May", shortFact: "Quiet" },
];

/** The page where the agent has to ask before it clicks. */
export const FARE_PAGE = 2;

export const STORY_LABEL =
  "A sample of research in Island. The question: a quiet island for a week in May, with a warm sea, flights under $400 and a room under $120. " +
  "The plan has three branches: weather and sea, flights, rooms and quiet. Nothing runs until the person presses Run plan. " +
  "One agent then reads six pages, one at a time. At the fare search it asks to click Search flights in May, and the person allows it once. " +
  "The report compares three islands, picks Norrholm, 9 to 16 May, and cites six sources.";
