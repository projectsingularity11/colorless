import { test } from "node:test";
import assert from "node:assert/strict";
import { center, limit, ground } from "./terrain.js";
import { walk, north, south, clearSight, visibleGround } from "./movement.js";

test("pressing along all twenty bridge approaches does not slingshot or snag", () => {
  const stride = 0.22;
  for (let ward = 0; ward < 6; ward++)
    for (const direction of [-1, 1]) {
      if ((ward === 0 && direction === 1) || (ward === 5 && direction === -1))
        continue;
      const z0 = center(ward) + direction * 43.25;
      for (const side of [-1, 1]) {
        let z = z0,
          x = side * (limit(z) - 0.07);
        for (let j = 0; j < 45; j++) {
          const p = walk(x, z, 0, direction * stride, 0, []);
          const displacement = Math.hypot(p.x - x, p.z - z);
          assert.ok(
            displacement <= stride + 1e-6,
            `unexpected shove at ${ward} ${side}`,
          );
          assert.ok(Math.abs(p.x) <= limit(p.z), "left the walkable paving");
          assert.ok((p.z - z) * direction > 0.012, "locked up on a taper");
          ({ x, z } = p);
        }
        const away = walk(x, z, -side * stride, 0, 0, []);
        assert.ok(
          Math.abs(away.x) < Math.abs(x) - 0.15,
          "could not steer away",
        );
      }
    }
});

test("a large stride cannot skip through a prop, low props do not cancel jumps", () => {
  const obstacle = [[1.2, 0, 0.42, 0.55]];
  const onFoot = walk(0, 0, 2.3, 0, 0, obstacle),
    airborne = walk(0, 0, 2.3, 0, 1, obstacle);
  assert.ok(onFoot.x < 0.78 && onFoot.x > 0.76);
  assert.equal(airborne.x, 2.3);
  const glancing = walk(0, 0, 1.5, 0.25, 0, obstacle);
  assert.ok(Math.hypot(glancing.x - 1.2, glancing.z) >= 0.418);
  assert.ok(glancing.z > 0.25);
});

test("the end caps block forward motion but permit turning and sliding", () => {
  for (const z of [north, south]) {
    const sign = z === north ? -1 : 1;
    const p = walk(0, z - 0.03 * sign, 0.2, 0.4 * sign, 0, [], {
      x: 1.4,
      z: z - 0.1 * sign,
    });
    assert.ok(p.z >= north && p.z <= south);
    assert.ok(p.x > 0.15);
    const back = walk(p.x, p.z, 0, -sign * 0.4, 0, []);
    assert.ok(Math.abs(back.z - z) > 0.36);
  }
});

test("camera boom stops at intervening terrain and respects bridge decks", () => {
  const a = { x: 0, y: 2.2, z: 0 },
    b = { x: 7, y: 0.7, z: 0 };
  const fraction = clearSight(a, b, (x) => (x < 3.1 ? 0 : 2.12));
  assert.ok(fraction > 0.38 && fraction < 0.46);
  assert.equal(
    clearSight(a, b, () => 0),
    1,
  );
  assert.ok(visibleGround(5.23, -75) > ground(0, -75) + 1);
  assert.ok(visibleGround(0, -75) > ground(0, -75));
  assert.ok(visibleGround(6.3, -75) < ground(0, -75) - 3);
  assert.ok(visibleGround(0, south) > ground(0, south) + 0.8);
});
