import assert from "node:assert/strict";
import { test } from "node:test";

import { PAGES } from "../components/home/agent-flight/story.ts";
import { MODES, RESEARCH, matchSample } from "../components/home/start-field/samples.ts";

test("each mode offers three requests with something to show", () => {
  assert.deepEqual(MODES.map((m) => m.label), ["Search", "Ask Agent", "Research"]);
  for (const mode of MODES) {
    assert.equal(mode.samples.length, 3);
    for (const sample of mode.samples) {
      if (mode.id === "search") assert.ok(sample.results.length >= 3);
      if (mode.id === "agent") assert.ok(sample.reply.tools.length && sample.reply.answer);
    }
  }
});

test("a sample is found by its words, whatever the case and punctuation", () => {
  const found = matchSample("agent", "  when does the FERRY leave ");
  assert.equal(found.exact, true);
  assert.equal(found.sample.text, "When does the ferry leave?");
});

test("another text is never taken for a sample, only pointed to the closest", () => {
  const found = matchSample("search", "ferry to Santa Bruma");
  assert.equal(found.exact, false);
  assert.equal(found.sample.text, "ferry to Norrholm");
  assert.equal(matchSample("research", "Plan my taxes").exact, false);
  assert.equal(matchSample("research", "Which room is under $120?").sample.text, "Warm sea, room under $120");
  // the words of another mode's sample do not count
  assert.equal(matchSample("search", "Summarize this page").exact, false);
});

test("the small research cites the sources of the whole one", () => {
  for (const { fact, source, domain } of RESEARCH.findings) {
    assert.equal(PAGES[source - 1].domain, domain);
    assert.equal(PAGES[source - 1].fact, fact);
  }
});
