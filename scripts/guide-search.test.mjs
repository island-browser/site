import assert from "node:assert/strict";
import test from "node:test";

import { searchGuide } from "../lib/guide-search.ts";

const topics = [
  { title: "Agent panel", href: "/agent/", description: "Start research here.", group: "Agent" },
  { title: "Keyboard shortcuts", href: "/keys/", description: "Hotkeys", group: "Reference" },
  { title: "Research and the Plan tab", href: "/plan/", description: "Run a plan.", group: "Agent" },
  { title: "Shortcuts", href: "/settings/", description: "Edit hotkeys", group: "Settings" },
];

test("Enter favors a title over an earlier summary and an exact title over a partial one", () => {
  assert.deepEqual(searchGuide(topics, "Research"), [topics[2], topics[0]]);
  assert.deepEqual(searchGuide(topics, "shortcuts"), [topics[3], topics[1]]);
});

test("terms can span title, section and summary, ignoring case and whitespace", () => {
  assert.deepEqual(searchGuide(topics, "   KEYBOARD   reference  hotkeys "), [topics[1]]);
  assert.deepEqual(searchGuide(topics, "hotkeys"), [topics[1], topics[3]]);
});

test("empty, absent and literal special characters do not match everything", () => {
  for (const q of ["", "  ", "history", ".*", "["]) assert.deepEqual(searchGuide(topics, q), []);
});
