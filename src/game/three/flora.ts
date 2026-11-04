import * as T from "three";
import type { Materials } from "./materials";
import { mesh, rounded, sphere, tube, rod, leafGeometry } from "./geometry";
import type { CharacterName } from "../art";
export interface FlowerModel {
  root: T.Group;
  head: T.Group;
  arms: T.Group[];
  petals: T.Object3D[];
  mouth: T.Mesh;
  blink: T.Object3D[];
  baseY: number;
}
export function flower(name: CharacterName, m: Materials): FlowerModel {
  const root = new T.Group(),
    head = new T.Group(),
    arms: T.Group[] = [],
    petals: T.Object3D[] = [],
    blink: T.Object3D[] = [];
  root.name = `modeled-${name}`;
  const colors: Record<CharacterName, [string, string, number]> = {
    Sonya: ["#f4bc20", "#f5d98a", 7],
    Tory: ["#e88920", "#c4ce76", 10],
    Mina: ["#ed6e98", "#eabe3a", 6],
    "Ms. Iris": ["#9b67ac", "#cfb2dc", 7],
    Poppy: ["#e789ad", "#e55748", 6],
    Blue: ["#efd889", "#67a0c2", 6],
  };
  const [petalColor, faceColor, count] = colors[name];
  const stem = new T.MeshStandardMaterial({
    color: "#698750",
    roughness: 0.64,
  });
  const petalMat = new T.MeshPhysicalMaterial({
    color: petalColor,
    roughness: 0.58,
    clearcoat: 0.08,
    clearcoatRoughness: 0.8,
  });
  const faceMat = new T.MeshStandardMaterial({
    color: faceColor,
    roughness: 0.69,
  });
  tube(
    root,
    [
      [0, 0.12, 0],
      [-0.015, 0.53, -0.015],
      [0.035, 0.95, 0.015],
      [0, 1.35, 0],
    ],
    0.065,
    stem,
  );
  for (const side of [-1, 1]) {
    tube(
      root,
      [
        [side * 0.03, 0.16, 0],
        [side * 0.14, 0.09, 0.06],
        [side * 0.2, 0.065, 0.17],
      ],
      0.045,
      stem,
    );
    const foot = sphere(root, [0.13, 0.055, 0.18], stem, [
      side * 0.17,
      0.06,
      0.12,
    ]);
    foot.rotation.y = side * 0.25;
    const arm = new T.Group();
    arm.position.set(side * 0.035, 0.84, 0);
    tube(
      arm,
      [
        [0, 0, 0],
        [side * 0.19, -0.06, 0],
        [side * 0.35, 0.04, 0.05],
      ],
      0.038,
      stem,
    );
    const leaf = mesh(arm, leafGeometry(0.4, 0.12), m.leaf, [
      side * 0.2,
      -0.09,
      0.04,
    ]);
    leaf.rotation.set(0.12, 0, -side * 0.8);
    arms.push(arm);
    root.add(arm);
  }
  head.position.set(0, 1.55, 0);
  root.add(head);
  const face = sphere(head, [0.48, 0.44, 0.245], faceMat, [0, 0, 0]);
  face.name = "solid-face";
  for (let i = 0; i < count; i++) {
    const a = (i * Math.PI * 2) / count;
    const petal = new T.Group();
    petal.position.set(Math.sin(a) * 0.38, Math.cos(a) * 0.38, -0.065);
    petal.rotation.z = -a;
    const body = sphere(
      petal,
      [name === "Tory" ? 0.19 : 0.23, 0.37, 0.115],
      petalMat,
      [0, 0.17, 0],
    );
    body.rotation.x = Math.sin(i * 1.7) * 0.12;
    petal.rotation.x = Math.sin(i * 2) * 0.08;
    head.add(petal);
    petals.push(petal);
  }
  for (const side of [-1, 1]) {
    const eye = new T.Group();
    eye.position.set(side * 0.18, 0.055, 0.207);
    sphere(eye, [0.125, 0.154, 0.071], m.white, [0, 0, 0]);
    sphere(eye, [0.079, 0.105, 0.043], m.black, [side * 0.012, 0.025, 0.059]);
    sphere(eye, [0.024, 0.027, 0.012], m.white, [-0.026, 0.068, 0.092]);
    head.add(eye);
    blink.push(eye);
  }
  const mouth = tube(
    head,
    [
      [-0.105, -0.155, 0.228],
      [-0.055, -0.19, 0.243],
      [0, -0.202, 0.25],
      [0.065, -0.18, 0.24],
      [0.1, -0.142, 0.228],
    ],
    0.015,
    m.black,
  );
  const strap = tube(
    root,
    [
      [-0.14, 1.03, 0.04],
      [0.03, 0.73, 0.11],
      [0.2, 0.48, 0.13],
    ],
    0.021,
    m.darkWood,
  );
  strap.name = "satchel-strap";
  rounded(
    root,
    [0.26, 0.25, 0.14],
    name === "Sonya" ? m.cover : m.darkWood,
    [0.2, 0.46, 0.1],
    0.04,
  );
  rounded(
    root,
    [0.23, 0.08, 0.025],
    name === "Sonya" ? m.quilt : m.wood,
    [0.2, 0.49, 0.185],
    0.015,
  );
  sphere(root, [0.015, 0.015, 0.012], m.metal, [0.2, 0.48, 0.207]);
  return { root, head, arms, petals, mouth, blink, baseY: 1.55 };
}
export function animateFlower(
  f: FlowerModel,
  time: number,
  reduced: boolean,
  subdued: boolean,
  speaking: boolean,
) {
  const t = reduced ? 0 : time;
  f.head.position.y = f.baseY + Math.sin(t * 1.25) * 0.007;
  f.head.rotation.z = subdued ? -0.055 : Math.sin(t * 0.7) * 0.018;
  f.head.rotation.x = subdued ? 0.065 : Math.sin(t * 0.85) * 0.012;
  for (let i = 0; i < f.petals.length; i++)
    f.petals[i].rotation.x =
      Math.sin(i * 2) * 0.08 + Math.sin(t * 0.65 + i) * 0.012;
  f.arms.forEach(
    (a, i) =>
      (a.rotation.z =
        (subdued ? (i ? -0.12 : 0.12) : 0) + Math.sin(t * 1.1 + i) * 0.018),
  );
  for (const eye of f.blink)
    eye.scale.y = Math.sin(t * 0.67 + f.root.position.x) > 0.997 ? 0.18 : 1;
  const mouthScale = speaking
    ? 1 + Math.sin(t * 15) * 0.07
    : subdued
      ? -0.55
      : 1;
  f.mouth.scale.y = mouthScale;
  f.mouth.position.y = -0.17 * (1 - mouthScale);
}
export function tree(m: Materials, seedValue = 8) {
  const root = new T.Group();
  root.name = "branched-tree";
  let seed = seedValue;
  const rnd = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const trunkCurve = new T.CatmullRomCurve3([
    new T.Vector3(0, 0, 0),
    new T.Vector3(0.06, 1.25, 0.02),
    new T.Vector3(-0.08, 2.5, 0.06),
    new T.Vector3(0.11, 3.6, 0),
  ]);
  const segments = 24,
    points = trunkCurve.getPoints(segments);
  for (let n = 0; n < segments; n++)
    rod(
      root,
      points[n],
      points[n + 1],
      0.24 * (1 - n / segments) + 0.035,
      0.24 * (1 - (n + 1) / segments) + 0.035,
      m.bark,
    );
  for (let i = 0; i < 7; i++) {
    const a = (i * Math.PI * 2) / 7;
    rod(
      root,
      new T.Vector3(0, 0.1, 0),
      new T.Vector3(Math.sin(a) * 0.6, 0.015, Math.cos(a) * 0.6),
      0.17,
      0.025,
      m.bark,
    );
  }
  const clusters: T.Vector3[] = [];
  for (let i = 0; i < 13; i++) {
    const a = i * 2.399,
      len = 1.1 + rnd() * 0.75,
      y = 2.2 + rnd() * 1.3;
    const start = new T.Vector3(0, y * 0.64, 0),
      bend = new T.Vector3(
        Math.sin(a) * len * 0.65,
        y - 0.25,
        Math.cos(a) * len * 0.65,
      ),
      end = new T.Vector3(Math.sin(a) * len, y + 0.45, Math.cos(a) * len);
    tube(
      root,
      [
        start.toArray() as [number, number, number],
        bend.toArray() as [number, number, number],
        end.toArray() as [number, number, number],
      ],
      0.045 + rnd() * 0.025,
      m.bark,
    );
    clusters.push(end);
    for (let j = 0; j < 3; j++) {
      const twig = end
        .clone()
        .add(
          new T.Vector3(
            (rnd() - 0.5) * 0.7,
            0.3 + rnd() * 0.3,
            (rnd() - 0.5) * 0.7,
          ),
        );
      rod(root, end, twig, 0.018, 0.006, m.bark);
      clusters.push(twig);
    }
  }
  const geometry = leafGeometry(0.32, 0.1),
    leaves = new T.InstancedMesh(geometry, m.leaf, 550),
    dummy = new T.Object3D(),
    color = new T.Color();
  leaves.castShadow = true;
  leaves.receiveShadow = true;
  for (let i = 0; i < 550; i++) {
    const center = clusters[i % clusters.length],
      a = rnd() * Math.PI * 2,
      r = Math.cbrt(rnd()) * 0.72;
    dummy.position
      .copy(center)
      .add(
        new T.Vector3(Math.cos(a) * r, (rnd() - 0.4) * 0.8, Math.sin(a) * r),
      );
    dummy.rotation.set(
      (rnd() - 0.5) * 2,
      rnd() * Math.PI * 2,
      rnd() * Math.PI * 2,
    );
    dummy.scale.setScalar(0.8 + rnd() * 0.65);
    dummy.updateMatrix();
    leaves.setMatrixAt(i, dummy.matrix);
    color.setHSL(
      0.22 + rnd() * 0.035,
      0.22 + rnd() * 0.12,
      0.28 + rnd() * 0.17,
    );
    leaves.setColorAt(i, color);
  }
  root.add(leaves);
  return root;
}
export function plant(m: Materials, scale = 1) {
  const g = new T.Group();
  const points = [
    new T.Vector2(0.14, 0),
    new T.Vector2(0.19, 0.03),
    new T.Vector2(0.23, 0.31),
    new T.Vector2(0.24, 0.33),
    new T.Vector2(0.245, 0.36),
    new T.Vector2(0.2, 0.36),
    new T.Vector2(0.18, 0.07),
    new T.Vector2(0.14, 0.07),
  ];
  mesh(g, new T.LatheGeometry(points, 32), m.ceramic);
  mesh(g, new T.CylinderGeometry(0.2, 0.2, 0.02, 24), m.soil, [0, 0.32, 0]);
  for (let i = 0; i < 11; i++) {
    const a = i * 2.399;
    const h = 0.35 + (i % 4) * 0.11;
    const stem = new T.Vector3(
      Math.sin(a) * 0.2,
      0.4 + h * 0.4,
      Math.cos(a) * 0.2,
    );
    rod(g, new T.Vector3(0, 0.33, 0), stem, 0.012, 0.006, m.leaf);
    const leaf = mesh(
      g,
      leafGeometry(h, 0.1),
      i % 3 ? m.leaf : m.leafLight,
      stem.toArray() as [number, number, number],
    );
    leaf.rotation.set(0.5 + Math.sin(a) * 0.4, a, Math.sin(a) * 0.65);
  }
  g.scale.setScalar(scale);
  return g;
}
