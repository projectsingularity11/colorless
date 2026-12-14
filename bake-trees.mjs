import { writeFileSync } from "node:fs";
// Only the branch geometry and leaf placement are needed offline.
globalThis.document = {
  createElementNS: () => ({ addEventListener() {}, removeEventListener() {} }),
};
const { Tree } = await import("@dgreenheck/ez-tree");
const shapes = ["Ash Medium", "Oak Medium", "Aspen Medium"].map((name, i) => {
  const tree = new Tree();
  tree.loadPreset(name);
  const { branch, leaves } = tree.options;
  branch.levels = 2;
  branch.children = { 0: 8, 1: 3 };
  branch.segments = { 0: 8, 1: 5, 2: 3 };
  branch.sections = { 0: 10, 1: 6, 2: 3 };
  leaves.count = 1;
  leaves.billboard = "single";
  tree.generate();
  const g = tree.branchesMesh.geometry;
  g.computeBoundingBox();
  const H = g.boundingBox.max.y;
  const quantize = (v) => Math.round((v * 1000) / H);
  const points = tree.leavesMesh.geometry.attributes.position;
  const buds = [];
  for (let j = 0; j < points.count; j += 4) {
    const p = ["getX", "getY", "getZ"].map((f) =>
      quantize((points[f](j) + points[f](j + 2)) / 2),
    );
    if (p[1] > 380) buds.push(p);
  }
  console.log(name, H, g.index.count, buds.length, buds.slice(0, 2));
  return {
    pos: Array.from(g.attributes.position.array, quantize),
    idx: Array.from(g.index.array),
    buds,
  };
});
writeFileSync("garden/trees.json", JSON.stringify(shapes));
