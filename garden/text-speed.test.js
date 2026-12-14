import test from "node:test";
import assert from "node:assert/strict";
import {
  glyphs,
  lettersPerSecond,
  readSpeed,
  writeSpeed,
} from "./text-speed.js";

test("dialogue speeds persist without losing the reduced-motion default", () => {
  const values = new Map();
  const storage = {
    getItem: (key) => values.get(key),
    setItem: (key, value) => values.set(key, value),
  };
  assert.equal(readSpeed(storage, true), "Instant");
  assert.equal(readSpeed(storage, false), "Normal");
  writeSpeed(storage, "Fast");
  writeSpeed(storage, "bogus");
  assert.equal(readSpeed(storage, true), "Fast");
  assert.equal(lettersPerSecond("Instant"), 0);
  assert.ok(lettersPerSecond("Fast") > lettersPerSecond("Normal"));
  assert.ok(lettersPerSecond("Normal") > lettersPerSecond("Slow"));
});

test("the reveal does not cut a grapheme in half", () => {
  assert.deepEqual(glyphs("e\u0301…"), ["e\u0301", "…"]);
});
