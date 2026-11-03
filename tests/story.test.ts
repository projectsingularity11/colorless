import test from "node:test";
import assert from "node:assert/strict";
import {
  initialStory,
  progress,
  validateSave,
  sentences,
  type Approach,
  type Route,
} from "../src/game/state";
import { finalConversation, mina } from "../src/game/dialogue";
import { interactables, nearest } from "../src/game/scenes";
test("the entire story advances through gated, safe checkpoints", () => {
  let s = { ...initialStory };
  const checkpoint = () =>
    assert.deepEqual(validateSave({ version: 1, story: s }), s);
  assert.equal(progress(s, { type: "scene", scene: "hallway" }), s);
  s = progress(s, { type: "bag" });
  s = progress(s, { type: "scene", scene: "hallway" });
  checkpoint();
  assert.equal(progress(s, { type: "scene", scene: "garden" }), s);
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
  checkpoint();
  s = progress(s, { type: "write", approach: "written" });
  s = progress(s, { type: "pack" });
  s = progress(s, { type: "scene", scene: "tomorrow" });
  checkpoint();
  s = progress(s, { type: "connect", route: "Tory" });
  s = progress(s, { type: "end" });
  checkpoint();
  assert.equal(s.ended, true);
});
test("invalid saves cannot strand a player", () => {
  for (const raw of [
    null,
    {},
    [],
    { version: 2, story: initialStory },
    { version: 1, story: { ...initialStory, scene: "tomorrow" } },
    { version: 1, story: { ...initialStory, pieces: 99 } },
    { version: 1, story: { ...initialStory, approach: "constructor" } },
    { version: 1, story: { ...initialStory, ended: true } },
    { version: 1, story: { ...initialStory, bag: "yes" } },
  ])
    assert.equal(validateSave(raw), null);
});
test("all twelve final route/communication combinations reach the shared supportive close", () => {
  for (const route of ["Mina", "Tory", "Ms. Iris"] as Route[])
    for (const approach of Object.keys(sentences) as Approach[]) {
      const c = finalConversation(route, approach);
      assert.ok(
        Object.values(c.lines).some((l) => l.text === sentences[approach]),
      );
      const visit = (id: string, path: string[]) => {
        assert.ok(!path.includes(id), "no narrative cycle");
        const l = c.lines[id];
        assert.ok(l, "all referenced lines exist");
        if (l.choices) {
          for (const choice of l.choices) visit(choice.next, [...path, id]);
        } else if (l.next) visit(l.next, [...path, id]);
        else assert.equal(l.text, "Okay. I’m here.");
      };
      visit(c.start, []);
    }
});
test("the first-day honest sentence is a private thought, never a broken option", () => {
  assert.equal(mina.lines.hello.privateText, "This morning was hard.");
  assert.equal(mina.lines.hello.choices?.length, 3);
});
test("nearest interaction is in range and deterministic; items disappear after collection", () => {
  assert.equal(nearest(initialStory, 70), null);
  assert.equal(nearest(initialStory, 960)?.id, "bag");
  assert.equal(
    interactables({ ...initialStory, bag: true }).some((i) => i.id === "bag"),
    false,
  );
});
test("reloading after the third paper piece retains a way to finish the conversation", () => {
  const s = {
    ...initialStory,
    scene: "garden" as const,
    bag: true,
    mina: true,
    tory: true,
    pieces: 3,
  };
  assert.ok(validateSave({ version: 1, story: s }));
  assert.ok(interactables(s).some((i) => i.id === "display"));
});
