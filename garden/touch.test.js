import test from "node:test";
import assert from "node:assert/strict";
import { stickVector } from "./touch.js";

test("the touch stick ignores drift and maps actual thumb angle to unit axes", () => {
  assert.deepEqual(stickVector(2, 2, 24), { x: 0, y: 0 });
  const partial = stickVector(12, 0, 24);
  assert.ok(partial.x > 0 && partial.x < 1);
  assert.equal(partial.y, 0);
  const full = stickVector(30, -40, 24);
  assert.ok(Math.abs(full.x - 0.6) < 1e-10);
  assert.ok(Math.abs(full.y + 0.8) < 1e-10);
});
