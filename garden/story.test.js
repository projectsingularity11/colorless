import test from "node:test";
import assert from "node:assert/strict";
import { route, chapters } from "./story.js";
test("callbacks follow choices and puzzle inputs exist", () => {
  let n = 0;
  for (const { pages } of route)
    for (const page of pages) {
      if (page.answers) {
        assert.equal(page.answers.length, 2);
        for (const a of page.answers) assert.equal(a.length, 3);
        n++;
      }
      if (page.order) for (const j of page.order) assert.ok(page.labels[j]);
      if (typeof page === "string" && page[0] === "~")
        assert.ok(+page.slice(1) < n);
    }
  assert.equal(n, 7);
});
test("every ward has a bell and a friend", () => {
  assert.equal(chapters.length, 6);
  for (const { stops } of chapters) {
    assert.equal(stops.at(-1).kind, "bell");
    assert.ok(stops.some((s) => s.kind === "friend"));
  }
});

test("the shorter route leaves legacy stop indices intact", () => {
  assert.equal(route.length, 35);
  const optional = route.flatMap((stop, i) => (stop.optional ? [i] : []));
  assert.deepEqual(optional, [3, 4, 7, 10, 13, 15, 19, 24, 30]);
  const required = route.filter((stop) => !stop.optional);
  assert.equal(required.length, 26);
  assert.ok(
    required.reduce((pages, stop) => pages + stop.pages.length, 0) < 85,
  );
  for (const index of optional) {
    assert.equal(route[index].kind === "bell", false);
    assert.ok(route[index].pages.every((p) => typeof p === "string"));
  }
});
