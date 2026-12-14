import { test } from "node:test";
import assert from "node:assert/strict";
import { daysSince } from "./format.js";

test("daysSince counts whole days", () => {
  const today = new Date(2026, 11, 12);
  assert.equal(daysSince("2026-12-12", today), 0);
  assert.equal(daysSince("2026-12-09", today), 3);
  assert.equal(daysSince("2026-11-12", today), 30);
});

test("daysSince is zero for missing or unreadable dates", () => {
  assert.equal(daysSince(""), 0);
  assert.equal(daysSince("not-a-date"), 0);
});
