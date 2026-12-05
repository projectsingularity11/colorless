import test from "node:test";
import assert from "node:assert/strict";
import { moveOnRoof, roofSteps, spawnJump } from "../src/game/jump";
import {
  initialStory,
  progress,
  validateSave,
  sentences,
  type Approach,
  type Route,
} from "../src/game/state";
import {
  finalConversation,
  mina,
  parent,
  blankReflection,
  bedtime,
  bench,
} from "../src/game/dialogue";
import { interactables } from "../src/game/scenes";
import {
  places,
  spawnCamera,
  pathTo,
  approachPoint,
  canWalk,
  nearestPlace,
} from "../src/game/camera";
test("the complete story gates the morning reflection and bedtime without softlocks", () => {
  let s = { ...initialStory };
  const valid = () =>
    assert.deepEqual(validateSave({ version: 2, story: s }), s);
  s = progress(s, { type: "bag" });
  assert.equal(progress(s, { type: "scene", scene: "hallway" }), s);
  s = progress(s, { type: "incident" });
  assert.equal(progress(s, { type: "scene", scene: "hallway" }), s);
  s = progress(s, { type: "blankPage" });
  s = progress(s, { type: "scene", scene: "hallway" });
  valid();
  s = progress(s, { type: "mina" });
  s = progress(s, { type: "scene", scene: "garden" });
  s = progress(s, { type: "tory" });
  for (let i = 0; i < 3; i++) {
    s = progress(s, { type: "pick" });
    assert.equal(progress(s, { type: "pick" }), s);
    s = progress(s, { type: "place" });
    assert.equal(s.pieces, i + 1);
    assert.equal(progress(s, { type: "place" }), s);
  }
  s = progress(s, { type: "gardenDone" });
  s = progress(s, { type: "scene", scene: "evening" });
  s = progress(s, { type: "write", approach: "written" });
  s = progress(s, { type: "pack" });
  assert.equal(progress(s, { type: "scene", scene: "tomorrow" }), s);
  s = progress(s, { type: "rested" });
  s = progress(s, { type: "scene", scene: "tomorrow" });
  valid();
  s = progress(s, { type: "connect", route: "Tory" });
  s = progress(s, { type: "end" });
  valid();
  assert.equal(s.ended, true);
});
test("malformed and impossible version-two saves are rejected, old saves migrate", () => {
  for (const raw of [
    null,
    {},
    [],
    { version: 3, story: initialStory },
    { version: 2, story: { ...initialStory, scene: "tomorrow" } },
    { version: 2, story: { ...initialStory, pieces: 99 } },
    { version: 2, story: { ...initialStory, approach: "constructor" } },
    { version: 2, story: { ...initialStory, ended: true } },
    { version: 2, story: { ...initialStory, bag: "yes" } },
  ])
    assert.equal(validateSave(raw), null);
  const old = { ...initialStory, scene: "hallway", bag: true };
  const migrated = validateSave({ version: 1, story: old });
  assert.ok(migrated?.incident && migrated.blankPage);
  assert.ok(!migrated?.rested);
});
test("all final routes and notebook approaches reach the supportive shared close", () => {
  for (const route of ["Mina", "Tory", "Ms. Iris"] as Route[])
    for (const approach of Object.keys(sentences) as Approach[]) {
      const c = finalConversation(route, approach);
      assert.ok(
        Object.values(c.lines).some((l) => l.text === sentences[approach]),
      );
      const visit = (id: string, path: string[]) => {
        assert.ok(!path.includes(id));
        const l = c.lines[id];
        assert.ok(l);
        if (l.choices) for (const v of l.choices) visit(v.next, [...path, id]);
        else if (l.next) visit(l.next, [...path, id]);
        else assert.match(l.text, /page stays open/);
      };
      visit(c.start, []);
    }
});
test("PDF story beats have complete data and all first-day choices stay valid", () => {
  assert.ok(Object.keys(parent.lines).length < 10);
  assert.equal(parent.lines["3"].tone, "urgent");
  assert.ok(Object.keys(blankReflection.lines).length <= 4);
  assert.ok(Object.keys(bedtime.lines).length <= 5);
  assert.equal(mina.lines.hello.choices?.length, 3);
  assert.equal(mina.lines.hello.privateText, "This morning was hard.");
});
test("coda reflects the person the player chose instead of forcing Tory", () => {
  for (const route of ["Mina","Tory","Ms. Iris"] as const) {
    const ending = Object.values(bench(route).lines);
    assert.ok(ending.some(l => l.speaker === route));
    assert.ok(ending.every(l => new Set(["Sonya", route]).has(l.speaker)));
  }
});
test("every place in every progression state has a collision-free reachable approach", () => {
  const variants = [
    { ...initialStory },
    { ...initialStory, scene: "hallway" as const },
    { ...initialStory, scene: "garden" as const },
    { ...initialStory, scene: "garden" as const, tory: true },
    { ...initialStory, scene: "garden" as const, tory: true, carrying: true },
    { ...initialStory, scene: "evening" as const, journalPacked: true },
    { ...initialStory, scene: "tomorrow" as const },
    { ...initialStory, scene: "tomorrow" as const, connected: "Tory" as const },
  ];
  for (const s of variants)
    for (const p of places(s)) {
      const target = approachPoint(p, s.scene);
      assert.ok(canWalk(target, s.scene), p.id);
      const path = pathTo(s.scene, spawnCamera(s.scene), target);
      assert.ok(path.length > 0, p.id);
      for (const step of path) assert.ok(canWalk(step, s.scene));
      const end = path.at(-1)!;
      const yaw = Math.atan2(p.worldX - end.x, -(p.z - end.z));
      assert.ok(
        nearestPlace(s, { ...end, yaw }),
        `${p.id} within interaction range`,
      );
    }
});
test("a reload after the third paper piece retains its final conversation", () => {
  const s = {
    ...initialStory,
    scene: "garden" as const,
    bag: true,
    mina: true,
    tory: true,
    pieces: 3,
    incident: true,
    blankPage: true,
  };
  assert.ok(validateSave({ version: 2, story: s }));
  assert.ok(interactables(s).some((i) => i.id === "display"));
});
test("swept player collision cannot tunnel through furniture or characters", async () => {
  const { moveCamera, canWalk } = await import("../src/game/camera");
  const p = { x: -2, z: 0, yaw: 0 };
  moveCamera(p, 0, -20, "morning");
  assert.ok(p.z > -2.1, "chair stops a large movement step");
  assert.ok(canWalk(p, "morning"));
  const person = { x: 0.6, z: 1, yaw: 0 };
  moveCamera(person, 0, -8, "hallway");
  assert.ok(person.z > -1.2, "Mina has a solid personal footprint");
  const { solidLayout } = await import("../src/game/layout");
  for (const [scene, kind] of [
    ["hallway", "fountain"],
    ["hallway", "Poppy"],
    ["garden", "display"],
  ] as const) {
    const solid = solidLayout(scene).find((s) => s.kind === kind)!;
    assert.ok(solid, `${kind} has a measured footprint`);
    const camera = { x: solid.x, z: solid.z + 2, yaw: 0 };
    moveCamera(camera, 0, -8, scene);
    assert.ok(
      camera.z >= solid.z + solid.d / 2 + 0.23,
      `${kind} stops swept movement`,
    );
  }
});

test("the rooftop steps catch descending jumps without allowing wall or air jumps", () => {
  const camera = { x: 2.45, z: 1.23, yaw: 0 };
  const jump = spawnJump();
  let now = 0;
  const advance = (frames: number, request: number, distance = 0) => {
    for (let i = 0; i < frames; i++) {
      now += 0.01;
      moveOnRoof(jump, camera, 0, distance / frames, 0.01, "garden", roofSteps, request, now);
    }
  };
  advance(80, -Infinity, -1);
  assert.ok(camera.z > 1.13 && jump.grounded);
  for (const step of roofSteps) {
    advance(44, now, step.z - camera.z);
    assert.ok(jump.height > step.top);
    advance(36, -Infinity);
    assert.equal(jump.height, step.top);
    assert.equal(jump.grounded, true);
  }
  advance(10, now);
  const firstVelocity = jump.velocity;
  advance(5, now);
  assert.ok(jump.velocity < firstVelocity);
  advance(75, -Infinity);
  assert.equal(jump.height, 0.69);
  assert.equal(jump.grounded, true);
});
