import { test } from "node:test";
import assert from "node:assert/strict";
import { Mesh, MeshBasicMaterial, Raycaster, Vector3 } from "three";
import {
  center,
  ground,
  landscape,
  limit,
  terrainGeometry,
} from "./terrain.js";

test("all visible ward joins have identical vertices, lighting normals and pigment", () => {
  const surfaces = Array.from({ length: 6 }, (_, i) => terrainGeometry(i));
  for (let i = 0; i < 5; i++) {
    const one = surfaces[i],
      next = surfaces[i + 1];
    const width =
      one.attributes.position.array.findIndex(
        (_, j, a) => j > 2 && j % 3 === 2 && a[j] !== a[2],
      ) - 2;
    assert.ok(width > 3);
    for (const key of ["position", "normal", "color"]) {
      const first = one.attributes[key].array;
      const last = next.attributes[key].array;
      assert.deepEqual(first.slice(0, width), last.slice(-width), key);
      const distant = terrainGeometry(i, [], true).attributes[key].array;
      assert.deepEqual(first.slice(0, width), distant.slice(0, width), key);
      assert.deepEqual(first.slice(-width), distant.slice(-width), key);
    }
  }
});

test("solid terrain under both shoulders, the five bridges and both endcaps", () => {
  const surfaces = Array.from(
    { length: 6 },
    (_, i) => new Mesh(terrainGeometry(i), new MeshBasicMaterial()),
  );
  const sight = new Raycaster();
  for (let z = 125; z >= -875; z -= 7) {
    for (const x of [-190, -95, -52, -20, 0, 20, 52, 95, 190]) {
      sight.set(new Vector3(x, 160, z), new Vector3(0, -1, 0));
      const hit = sight.intersectObjects(surfaces, false)[0];
      assert.ok(hit, `sky visible directly under ${x}, ${z}`);
      assert.ok(
        Math.abs(hit.point.y - landscape(x, z)) < (Math.abs(x) < 100 ? 2.2 : 6),
      );
    }
  }
});

test("foundation slopes preserve playable elevation, including at bridge mouths", () => {
  for (let i = 0; i < 6; i++) {
    for (let j = -55; j <= 55; j++) {
      const z = center(i) + j,
        edge = limit(z);
      for (const x of [-edge, 0, edge]) {
        assert.ok(Math.abs(landscape(x, z) - ground(x, z) + 0.032) < 1e-10);
      }
    }
  }
});
