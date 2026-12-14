import { ward } from "./ward";
import {
  terrainGeometry,
  ground,
  center,
  district,
  limit,
  pathAt,
  landscape,
} from "./terrain";
export { ground, center, district, limit };
import { stonework } from "./stone";
import { roofs } from "./roofs";
import { edging } from "./border";
import { soil, plants } from "./textures";
import * as T from "three";
const { sin, cos, PI, abs, hypot } = Math;
const tau = 2 * PI;
const ink = 0x322548,
  gold = 0xffb625,
  cream = 0xffe2ad,
  rose = 0xea324a,
  teal = 0x11605e,
  blue = 0x263765;
const geometry = {
  box: new T.BoxGeometry(),
  cyl: new T.CylinderGeometry(1, 1, 1, 12),
  rock: new T.DodecahedronGeometry(),
  cup: new T.CylinderGeometry(0.48, 1, 1, 5, 1, true),
  leaf: new T.OctahedronGeometry(),
  tile: new T.PlaneGeometry(),
  bell: new T.CylinderGeometry(0.48, 1, 1, 12),
};
import trees from "./trees.json";
trees.forEach(({ pos, idx }, i) => {
  const g = (geometry["tree" + i] = new T.BufferGeometry());
  g.setAttribute(
    "position",
    new T.Float32BufferAttribute(
      pos.map((v) => v / 1000),
      3,
    ),
  );
  g.setIndex(idx);
  g.computeVertexNormals();
  // Retain the trunk and primary limbs under the distant crown.
  const low = (geometry["farTree" + i] = new T.BufferGeometry());
  low.setAttribute("position", g.attributes.position);
  low.setAttribute("normal", g.attributes.normal);
  low.setIndex(idx.slice(0, 10 * 8 * 6 + 8 * 6 * 5 * 6));
});
let seed = 106;
const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const pick = (a) => a[Math.floor(random() * a.length)];
const each = (n, f) => {
  for (let i = 0; i < n; i++) f(i);
};
const print = new T.MeshLambertMaterial();
const stone = stonework();
const roofKit = roofs();
Object.assign(geometry, roofKit.geometry);
geometry.stoneBox = geometry.box;
geometry.stoneColumn = geometry.cyl;
geometry.stem = geometry.pollen = geometry.leaf;
// Trumpet rims are open, folded shells with separate veins and flared lobes.
const corolla = new T.BufferGeometry();
{
  const pos = [],
    indices = [],
    sides = 15;
  for (let row = 0; row < 4; row++)
    for (let i = 0; i < sides; i++) {
      const a = (i * tau) / sides;
      const r = [0.33, 0.51, 0.77, 1 + 0.24 * cos(5 * a)][row];
      pos.push(
        r * cos(a),
        [-0.5, -0.27, 0.19, 0.45 + 0.19 * cos(5 * a)][row],
        r * sin(a),
      );
      if (row < 3) {
        const j = row * sides + i,
          k = row * sides + ((i + 1) % sides);
        indices.push(j, j + sides, k, k, j + sides, k + sides);
      }
    }
  corolla.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  corolla.setIndex(indices);
  corolla.computeVertexNormals();
}
geometry.trumpet = corolla;
const clothFlag = new T.MeshLambertMaterial({ side: T.DoubleSide });
clothFlag.onBeforeCompile = (s) => {
  s.uniforms.wind = wind;
  s.vertexShader =
    "uniform float wind;\n" +
    s.vertexShader.replace(
      "#include <begin_vertex>",
      `
 vec3 transformed=position;
 float flap=sin(wind*3.+instanceMatrix[3].x*.78+position.x*2.4+position.y*3.);
 transformed.z+=(.5-position.y)*(.9+flap*1.48);
 transformed.x+=(.5-position.y)*flap*.19;
 `,
    );
};
geometry.flag = new T.BufferGeometry();
geometry.flag.setAttribute(
  "position",
  new T.Float32BufferAttribute(
    [-1, 0.5, 0, 1, 0.5, 0, -0.5, 0, 0, 0.5, 0, 0, 0, -0.5, 0],
    3,
  ),
);
geometry.flag.setIndex([0, 2, 1, 1, 2, 3, 2, 4, 3]);
geometry.flag.computeVertexNormals();
const cards = {
    flag: clothFlag,
    ...plants(),
    stem: blossoms(true),
    cup: blossoms(),
    trumpet: blossoms(),
    pollen: blossoms(),
  },
  grassMap = soil(),
  terrainMaterial = new T.MeshLambertMaterial({
    vertexColors: true,
    map: grassMap,
  });
function batch(root) {
  const entries = {},
    dummy = new T.Object3D();
  function add(type, c, x, y, z, w, h, d, rz = 0, ry = 0, rx = 0) {
    dummy.position.set(x, y, z);
    dummy.scale.set(w, h, d);
    dummy.rotation.set(rx, ry, rz, "YXZ");
    dummy.updateMatrix();
    (entries[type] ??= []).push([c, dummy.matrix.clone()]);
  }
  function bake() {
    for (const [type, list] of Object.entries(entries)) {
      const mesh = new T.InstancedMesh(
        geometry[type] || geometry.tile,
        cards[type] ||
          roofKit.materials[type] ||
          (type.startsWith("stone") ? stone : print),
        list.length,
      );
      list.forEach(([c, m], j) => {
        mesh.setMatrixAt(j, m);
        mesh.setColorAt(j, new T.Color(c));
      });
      mesh.castShadow = !cards[type] && type !== "cup" && type !== "leaf";
      mesh.receiveShadow = !cards[type];
      if (["stem", "cup", "pollen", "trumpet"].includes(type))
        mesh.userData.range = 118;
      if (type.startsWith("tree")) {
        mesh.userData.near = geometry[type];
        mesh.userData.far = geometry["farTree" + type.slice(-1)];
      }
      root.add(mesh);
    }
  }
  return { add, bake };
}
import { meadow } from "./meadow";
import { horizon } from "./sky";
import { songbuds, blossoms, updateBend, wind } from "./ripple";
export function world(scene, chapters, { compact = false } = {}) {
  const paintSky = horizon(scene),
    songs = songbuds(scene, ground);
  const sun = new T.DirectionalLight(0xffe3ab, 2.05);
  sun.position.set(-45, 60, 21);
  sun.shadow.autoUpdate = false;
  sun.castShadow = true;
  const mapSize = compact ? 1024 : 2048;
  sun.shadow.mapSize.set(mapSize, mapSize);
  Object.assign(sun.shadow.camera, {
    left: -78,
    right: 78,
    top: 78,
    bottom: -78,
    near: 0.1,
    far: 240,
  });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.bias = -0.00038;
  sun.shadow.normalBias = 0.046;
  scene.add(sun.target);
  const sky = new T.HemisphereLight(0xfff1fe, 0xeaa9cf, 1.62);
  scene.add(sun, sky);
  scene.fog = new T.FogExp2(0xb3cee5, 0.0103);
  const islands = [],
    terraces = [],
    spins = [],
    blocks = [];
  const themes = [
    [0x79b75a, 0x568642, 0xf87c60, 0x35798f],
    [0x98ba46, 0xf37832, 0xffbd20, 0xc44450],
    [0x559980, 0x935497, 0xee74a9, 0x40397a],
    [0x429680, 0x158489, 0x60b891, 0x205384],
    [0xc69a4a, 0xc94441, 0xff862f, 0x87395e],
    [0x67a67a, 0xf75478, 0xe981ac, 0x324f84],
  ];
  chapters.forEach(({ stops }, i) => {
    const root = new T.Group();
    scene.add(root);
    root.add(edging(i));
    islands.push(root);
    const { add, bake } = batch(root),
      Z = center(i),
      Y = i * 14;
    const [, tree1, tree2, roof] = themes[i];
    const box = (...a) => add("box", ...a),
      cyl = (...a) => add("cyl", ...a),
      wall = (...a) => add("stoneBox", ...a);
    function tower(x, z, y, r, h) {
      if (abs(x) < 50) blocks.push([x, z, r + 0.44]);
      add("stoneColumn", cream, x, y + h / 2, z, r, h, r);
      // A masonry drum closes the space between the tower wall and eaves.
      add(
        "stoneColumn",
        0xffd5a6,
        x,
        y + h + 0.255 * r,
        z,
        r * 1.035,
        r * 0.54,
        r * 1.035,
      );
      cyl(0xe8a370, x, y + h + 0.416 * r, z, r * 1.14, r * 0.108, r * 1.14);
      cyl(0xb8765e, x, y + h + 0.487 * r, z, r * 1.24, r * 0.088, r * 1.24);
      for (const k of [0.25, 0.7, 0.93, 1]) {
        cyl(
          k === 0.93 ? ink : 0xe79b70,
          x,
          y + h * k,
          z,
          r * 1.09,
          r * 0.16,
          r * 1.09,
        );
      }
      each(10, (j) => {
        const a = (j * tau) / 10,
          u = x + sin(a) * r,
          v = z + cos(a) * r;
        const arch = (tint, offset, w, rise) =>
          add(
            "lancet",
            tint,
            u + sin(a) * offset,
            y + h * 0.806,
            v + cos(a) * offset,
            r * w,
            h * rise,
            1,
            0,
            a,
          );
        arch(0xd89870, r * 0.025, 0.378, 0.18);
        arch(ink, r * 0.035, 0.277, 0.148);
        arch(j % 3 ? 0xc68a53 : 0xffc577, r * 0.04, 0.113, 0.117);
        box(
          0xeac298,
          u + sin(a) * r * 0.036,
          y + h * 0.732,
          v + cos(a) * r * 0.036,
          r * 0.415,
          r * 0.042,
          r * 0.134,
          0,
          a,
        );
        box(
          0xe8b486,
          u,
          y + h + r * 0.19,
          v,
          r * 0.28,
          r * 0.46,
          r * 0.32,
          0,
          a,
        );
      });
      // The roof sits above the cornice and crenels, with a copper gutter
      // at the actual eave instead of disconnected decorative courses.
      const eave = y + h + 0.56 * r;
      cyl(0x744b51, x, eave - 0.06 * r, z, r * 1.34, r * 0.13, r * 1.34);
      cyl(0xc48a5c, x, eave, z, r * 1.365, r * 0.052, r * 1.365);
      add(
        "roofSpire",
        roof,
        x,
        eave + 1.21 * r,
        z,
        r * 1.34,
        r * 2.43,
        r * 1.34,
      );
      cyl(0xb28555, x, eave + 2.38 * r, z, r * 0.115, r * 0.12, r * 0.115);
      const flagTop = eave + 3.35 * r;
      cyl(ink, x, flagTop - 0.49 * r, z, 0.084, 0.99 * r, 0.084);
      add("leaf", gold, x, flagTop, z, 0.19, 0.34, 0.19);
      add(
        "flag",
        rose,
        x + r * 0.69,
        flagTop - 0.36 * r,
        z + 0.012,
        r * 0.75,
        r * 0.5,
        0.031,
      );
    }
    function house(x, z, y, r) {
      const h = r * (1.1 + random());
      const eave = y + h;
      wall(pick([cream, 0xffb681, 0xffd58e]), x, y + h / 2, z, r * 2, h, r * 2);
      add(
        "roofHip",
        pick([roof, rose, blue]),
        x,
        eave + 0.73 * r,
        z,
        r * 1.2,
        r * 1.46,
        r * 1.27,
      );
      box(ink, x, eave - 0.1, z, r * 2.38, r * 0.072, r * 2.54);
      box(0xbb865d, x, eave - 0.21, z, r * 2.14, r * 0.055, r * 2.14);
      box(0x89645b, x, eave + r * 1.465, z, r * 0.066, r * 0.074, r * 1.72);
      const chimneyX = x + r * 0.48,
        chimneyZ = z + r * 0.29,
        chimneyTop = eave + r * 1.67;
      box(
        0x6c594d,
        chimneyX,
        eave + r * 0.91,
        chimneyZ,
        r * 0.19,
        r * 0.095,
        r * 0.19,
      );
      wall(
        0xd39875,
        chimneyX,
        eave + r * 1.2,
        chimneyZ,
        r * 0.138,
        r * 0.94,
        r * 0.13,
      );
      box(
        0x99664b,
        chimneyX,
        chimneyTop - r * 0.025,
        chimneyZ,
        r * 0.17,
        r * 0.085,
        r * 0.165,
      );
      for (const flue of [-1, 1])
        cyl(
          0x593a38,
          chimneyX,
          chimneyTop + r * 0.048,
          chimneyZ + flue * r * 0.043,
          r * 0.029,
          r * 0.084,
          r * 0.029,
        );
      for (const s of [-1, 1]) {
        box(ink, x + s * r * 0.58, y + h * 0.6, z + r, r * 0.4, h * 0.44, 0.15);
        box(ink, x + s * r, y + h * 0.6, z, r * 0.15, h * 0.5, r * 0.61);
        box(
          gold,
          x + s * r * 1.01,
          y + h * 0.61,
          z,
          0.16 * r,
          h * 0.39,
          r * 0.45,
        );
      }
    }
    for (const s of [-1, 1]) {
      each(14, (j) => {
        if (i < 5 && j < 10 && j > 1) return;
        let z = Z + j * 8 - 53,
          x = s * (55 + random() * 7);
        const bed = landscape(x, z);
        add("rock", 0x8f8f76, x, bed - 0.95, z, 4.4, 3, 5.1, 0.18);
        // Place the footing inside the actual terrain instead of holding
        // buildings up on a second layer of detached rocks.
        if (j % 5 === 0)
          tower(x, z, Math.min(Y - 5, bed - 2.4), 4, 14 + random() * 13);
        else house(x, z, Math.min(Y - 3, bed - 1.8), 4 + random() * 3);
      });
      each(i === 5 ? 18 : 0, (j) => {
        let z = Z + random() * 178 - 89,
          x = s * (74 + random() * 72);
        // Far terrace scenery uses the same heightfield as the garden.
        const bed = landscape(x, z);
        add(
          "rock",
          pick([0x7b806e, 0x889390, 0xa3a184]),
          x,
          bed - 5,
          z,
          15,
          11 + random() * 7,
          16,
        );
        if (j % 3 === 0)
          tower(x, z, Math.min(Y - 22, bed - 3.2), 6, 43 + random() * 36);
      });
      for (const d of [-1, 1]) {
        if (d < 0) tower(s * 11, Z + d * 53, Y - 12, 4.5, 20 + i * 1.9);
        if (d < 0) wall(cream, s * 28, Y - 5, Z + d * 51, 29, 12, 4);
      }
    }
    if (i === 5) {
      each(13, (j) =>
        tower(
          (j - 6) * 7,
          Z - 71 - random() * 14,
          Y - 23,
          5.4,
          42 + random() * 25 - abs(j - 6) * 4,
        ),
      );
      wall(cream, 0, Y - 10, Z - 62, 94, 37, 12);
    }
    if (i > 0) {
      // Face the cut at the foot of each terrace with a vaulted retaining wall.
      for (const sign of [-1, 1]) {
        for (let j = 0; j < 6; j++) {
          const x = sign * (9.1 + j * 7.4),
            z = Z + 55;

          wall(0xbe8f74, x, Y - 15, z, 7.42, 29.5, 1.3);
          box(0xffd3a1, x, Y - 0.26, z + 0.16, 7.4, 0.69, 1.42);
          box(0x594261, x, Y - 10, z + 0.67, 5.8, 11, 0.15);
          cyl(0xf2be8d, x + 3.42 * sign, Y - 12, z + 0.69, 0.67, 24, 0.67);
          for (let k = 0; k < 13; k++) {
            const a = ((k + 0.5) * PI) / 13;
            box(
              k % 2 ? cream : 0xd69b76,
              x + 3 * cos(a),
              Y - 4.55 + 3 * sin(a),
              z + 0.9,
              0.76,
              0.65,
              0.6,
              a - PI / 2,
            );
            if (k % 3 === 0)
              add(
                "canopy",
                0x527345,
                x + 3 * cos(a),
                Y - 0.4 - k * 0.1,
                z + 1.55,
                2.2,
                2,
                1,
              );
          }
        }
      }
    }
    if (i < 5) {
      const angle = Math.atan(0.35);
      const length = Math.hypot(40, 14);
      // The deck rests on dressed piers down in the valley. These never enter
      // the walking space or alter the existing bridge and collision profile.
      for (const setback of [10, 21, 32]) {
        const z = Z - 55 - setback;
        const deck = ground(0, z) - 0.55;
        for (const x of [-3.4, 3.4]) {
          const base = landscape(x, z) - 0.85;
          const tall = deck - base;
          if (tall <= 1.4) continue;
          wall(0xa18a73, x, base + tall * 0.5, z, 1.44, tall, 1.84);
          wall(0xb29c82, x, base + 0.69, z, 1.92, 1.52, 2.24);
          wall(0xc5a786, x, deck - 0.24, z, 1.78, 0.75, 2.07);
        }
        wall(0xad9174, 0, deck - 0.37, z, 8.14, 0.76, 2.09);
      }
      box(0x9d5a46, 0, Y + 6.08, Z - 75, 11.12, 1.1, length, 0, 0, angle);
      for (const back of [0, 40]) {
        const z = Z - 55 - back;
        const y = ground(0, z);
        wall(0xa88871, 0, y - 0.58, z, 11.1, 1.1, 0.64, 0, 0, angle);
      }
      for (const s of [-1, 1]) {
        box(
          0x764553,
          4.89 * s,
          Y + 6.75,
          Z - 75,
          0.67,
          0.24,
          length,
          0,
          0,
          angle,
        );
        box(
          0xf2c07d,
          5.23 * s,
          Y + 7.35,
          Z - 75,
          0.14,
          0.15,
          length,
          0,
          0,
          angle,
        );
        for (let j = 0; j < 40; j++) {
          const z = Z - 55.5 - j,
            y = ground(0, z);
          add("box", 0x815350, s * 5.23, y + 0.69, z, 0.092, 1.2, 0.092);
          for (const x of [1.44, 4.53])
            cyl(0x80474a, s * x, y + 0.017, z, 0.044, 0.042, 0.044);
        }
      }
      each(40, (j) => {
        let z = Z - 55.5 - j,
          y = ground(0, z);
        box(
          j % 4 ? 0xffce8b : cream,
          0,
          y - 0.119,
          z,
          10.6,
          0.224,
          length / 40 - 0.012,
          0,
          0,
          angle,
        );
        for (const s of [-1, 1]) {
          if (j % 4 === 0) {
            cyl(ink, s * 5.22, y + 0.72, z, 0.15, 1.44, 0.15);
            add("leaf", gold, s * 5.22, y + 1.55, z, 0.24, 0.41, 0.24);
          }
        }
      });
      for (const s of [-1, 1])
        box(rose, s * 5.25, Y + 8.24, Z - 75, 0.28, 0.18, length, 0, 0, angle);
    }
    const spots = stops.map(({ x, z }) => [x, z]);
    const near = (x, z, d) => spots.some(([a, b]) => hypot(x - a, z - b) < d);
    const way = (u) => pathAt(Z + u, i);
    // Keep the seeded planting/layout identical to the approved story build.
    for (let n = 0; n < 181 * 199; n++) random();
    const nearMesh = terrainGeometry(i, spots);
    const farMesh = terrainGeometry(i, spots, true);
    const floor = new T.Mesh(farMesh, terrainMaterial);
    scene.add(floor);
    terraces.push({ floor, nearMesh, farMesh });
    for (const side of [-1, 1]) {
      each(34, (n) => {
        const z = Z - 70 + n * 4.2;
        const x = side * (53.1 + 28 * (0.5 + 0.5 * sin(n * 9.32 + i * 1.7)));
        const y = landscape(x, z);
        const h = 0.36 + 1.2 * (0.5 + 0.5 * cos(n * 3.56));
        add(
          "rock",
          n % 3 ? 0x818977 : 0xafaa92,
          x,
          y - h * 0.18,
          z,
          h * 1.67,
          h,
          h * 1.24,
          0.17 * sin(n),
          n,
        );
        if (n % 3 === 1) {
          const sx = x + side * 1.15;
          const sy = landscape(sx, z + 0.47);
          add("canopy", 0x537742, sx, sy + 0.21, z + 0.47, 1.4, 1.03, 1);
        }
      });
    }
    each(390, (j) => {
      const z = Z + random() * 109 - 54.5,
        x = way(z - Z) + (random() - 0.5) * 4.3;
      add(
        "rock",
        pick([0xffdd99, 0xf19f69]),
        x,
        ground(x, z) - 0.015,
        z,
        0.07 + random() * 0.16,
        0.026,
        0.092,
      );
    });
    each(54, (j) => {
      const x = random() * 92 - 46,
        z = Z + random() * 96 - 48,
        y = ground(x, z);
      if (
        abs(x) > limit(z) - 2 ||
        abs(x - way(z - Z)) < 5.4 ||
        near(x, z, 8) ||
        abs(x) < 9 ||
        spots.some(([a, b]) => abs(b - z) < 2.7 && abs(x) < abs(a) + 1)
      )
        return;
      const h = 4 + random() * 6;
      for (let n = 0; n < 6; n++) {
        const a = n * 2.39;
        add(
          "rock",
          0x593743,
          x + 0.34 * sin(a),
          y + 0.04,
          z + 0.34 * cos(a),
          0.155,
          0.41,
          0.73,
          0.12,
          a,
          0.46,
        );
      }
      blocks.push([x, z, 0.86]);
      const variant = j % 3,
        angle = j * 2.39996;
      add("tree" + variant, 0x684051, x, y - 0.12, z, h, h, h, 0, angle);
      const color = new T.Color(pick([tree1, tree1, tree2, teal]));
      const light = new T.Color(0xffdc5b);
      trees[variant].buds.forEach(([u, v, w], k) => {
        if (k % 3 === 1) return;
        const dx = (u * cos(angle) + w * sin(angle)) / 1000,
          dz = (w * cos(angle) - u * sin(angle)) / 1000;
        const d =
          h * (0.225 + 0.058 * sin(7 * k) + (variant === 1 ? 0.084 : 0));
        const tint = color
          .clone()
          .lerp(light, Math.max(0, (v - 740) / 1800 - dx * 0.14))
          .multiplyScalar(0.29 + 0.00092 * v - dx * 0.31);
        add(
          "canopy",
          tint,
          x + h * dx,
          y + (h * v) / 1000,
          z + h * dz,
          d * 1.22,
          d,
          1,
        );
      });
      each(12, (k) =>
        add(
          "canopy",
          new T.Color(tree1).multiplyScalar(0.78 + random() * 0.56),
          x + sin(k * 2) * 1.42,
          y + 0.23,
          z + cos(k * 2) * 1.42,
          1.35,
          1.17,
          1,
        ),
      );
    });
    const clear = (x, z) =>
      abs(x) > limit(z) ||
      abs(x - way(z - Z)) < 2.25 ||
      near(x, z, 2.3) ||
      spots.some(
        ([a, b]) => abs(b - z) < 1.34 && (x - a) * (x - way(z - Z)) <= 0,
      );
    let localSeed = 29091 + i;
    root.userData.plant = meadow(
      root,
      Z,
      ground,
      clear,
      () => (localSeed = (localSeed * 16807) % 2147483647) / 2147483647,
      compact ? 920 : 1600,
    );
    each(540, (j) => {
      const x = random() * 96 - 48,
        z = Z + random() * 104 - 52;
      if (clear(x, z)) return;
      const col = pick([0xff3d4c, 0xffae19, 0xfff9d4, 0xff67a9]);
      const detail = j % 4 === i % 4 && abs(x - way(z - Z)) < 8;
      each(10, (k) => {
        const a = x + random() * 2 - 1,
          b = z + random() * 2 - 1,
          h = 0.29 + random() * 0.53,
          y = ground(a, b);
        add("stem", 0x549237, a, y + h * 0.5, b, 0.032, h * 0.61, 0.032);
        add(
          detail ? "trumpet" : "cup",
          col,
          a,
          y + h,
          b,
          0.074,
          0.116,
          0.074,
          (detail ? 0 : Math.PI) + random() - 0.5,
        );
        add("pollen", gold, a, y + h + 0.065, b, 0.036, 0.04, 0.036);
        if (detail) {
          const side = k % 2 ? 1 : -1;
          add(
            "pollen",
            0x428649,
            a + side * 0.095,
            y + h * 0.56,
            b,
            0.105,
            0.017,
            0.045,
            side * 0.47,
            k,
          );
        }
      });
    });
    for (let j = -42; j <= 42; j += 28) {
      const z = Z + j;
      for (const s of [-1, 1]) {
        blocks.push([12 * s, z, 0.52]);
        cyl(ink, 12 * s, ground(12 * s, z) + 4, z, 0.084, 9, 0.084);
      }
      each(24, (k) => {
        let x = k - 11.5,
          y = Y + 5 + x * x * 0.021;
        box(ink, x, y, z, 1.15, 0.042, 0.052, x * 0.042);
        add(
          "flag",
          pick([gold, rose, cream, teal]),
          x,
          y - 0.45,
          z,
          0.455,
          0.93,
          0.082,
          x * 0.04,
        );
      });
    }
    const done = new Set();
    stops.forEach(({ x, z, kind }, j) => {
      if (done.has(x + "," + z)) return;
      done.add(x + "," + z);
      const y = ground(x, z) + 0.01;
      if (kind === "friend") {
        return;
      }
      if (kind !== "bell") {
        cyl(ink, x, y + 0.42, z, 0.32, 0.87, 0.32);
        cyl(gold, x, y + 0.77, z, 0.56, 0.13, 0.56);
      }
      if (kind === "bell") {
        cyl(ink, x, y + 2.48, z, 0.14, 0.55, 0.14);
        cyl(cream, x, y + 0.63, z, 0.042, 0.71, 0.042);
        add("bell", rose, x, y + 0.24, z, 0.105, 0.26, 0.105);
        for (const dy of [1.27, 1.37, 2.14]) {
          const r = 0.78 - (dy - 1.14) * 0.36;
          cyl(0xffdc68, x, y + dy, z, r, 0.044, r);
        }
        add("bell", gold, x, y + 1.71, z, 0.78, 1.14, 0.78);
        cyl(ink, x, y + 1.14, z, 0.82, 0.09, 0.82);
        add("rock", gold, x, y + 1, z, 0.19, 0.22, 0.19);
        for (const s of [-1, 1])
          box(0x65304a, x + s, y + 1.53, z, 0.19, 3.06, 0.21);
        box(rose, x, y + 2.81, z, 2.56, 0.22, 0.44);
      } else {
        box(rose, x, y + 1.25, z, 1.25, 0.91, 0.76);
        box(ink, x, y + 1.44, z + 0.394, 0.8, 0.12, 0.05);
        box(cream, x, y + 1.19, z + 0.405, 0.54, 0.23, 0.05);
        for (const d of [-1, 1]) {
          box(gold, x + d * 0.56, y + 1.25, z + 0.386, 0.065, 0.91, 0.026);
          for (const row of [0.91, 1.6])
            add(
              "rock",
              cream,
              x + d * 0.56,
              y + row,
              z + 0.408,
              0.034,
              0.034,
              0.024,
            );
          box(ink, x + d * 0.64, y + 1.25, z, 0.045, 0.47, 0.43);
          add("leaf", gold, x + d * 0.67, y + 1.25, z, 0.034, 0.17, 0.143);
        }
        for (const d of [-1, 1]) {
          box(blue, x + d * 0.367, y + 1.875, z, 0.802, 0.118, 1.04, -d * 0.36);
          box(
            gold,
            x + d * 0.367,
            y + 1.873,
            z + 0.536,
            0.799,
            0.069,
            0.045,
            -d * 0.36,
          );
          box(0x9e293e, x + d * 0.39, y + 1.121, z + 0.385, 0.13, 0.309, 0.024);
          cyl(0xd45937, x + d * 0.55, y + 0.939, z + 0.39, 0.058, 0.12, 0.058);
        }
        box(rose, x, y + 1.767, z, 0.77, 0.155, 0.797);
        box(ink, x, y + 1.722, z, 1.59, 0.085, 1.07);
        cyl(gold, x, y + 2.03, z, 0.039, 1.15, 0.039, 0, 0, PI / 2);
        box(gold, x, y + 1.53, z + 0.451, 0.91, 0.069, 0.206, 0.0, 0.0, -0.24);
        box(cream, x, y + 1.415, z + 0.509, 0.49, 0.034, 0.35, 0.0, 0.0, 0.21);
        for (let i = 0; i < 3; i++)
          box(
            0x9c5352,
            x - 0.05,
            y + 1.225 - 0.034 * i,
            z + 0.435,
            0.24 - 0.036 * i,
            0.012,
            0.009,
          );
        for (const h of [0.12, 0.54, 0.66])
          cyl(0xd8a047, x, y + h, z, 0.361, 0.047, 0.361);

        const letter = new T.Group();
        letter.position.set(x, y + 2.67, z);
        const post = batch(letter);
        post.add("box", cream, 0, 0, 0, 0.89, 0.56, 0.083);
        for (const s of [-1, 1])
          post.add(
            "box",
            ink,
            0.205 * s,
            0.108,
            0.056,
            0.49,
            0.038,
            0.024,
            s * 0.57,
          );
        post.add("rock", rose, 0, 0, 0.06, 0.088, 0.088, 0.035);
        for (let k = 0; k < 3; k++)
          post.add(
            "box",
            0x806450,
            -0.088,
            -0.065 + k * 0.05,
            -0.045,
            0.36 - 0.08 * k,
            0.012,
            0.01,
          );
        for (let k = 0; k < 7; k++)
          post.add(
            "leaf",
            gold,
            0.047 * cos(k * 0.898),
            0.047 * sin(k * 0.898),
            0.145,
            0.012,
            0.022,
            0.006,
            k * 0.898,
          );
        post.add("box", teal, 0.311, 0.154, -0.049, 0.15, 0.17, 0.012);
        post.add("leaf", cream, 0.311, 0.154, -0.06, 0.044, 0.062, 0.011);
        post.bake();
        root.add(letter);
        spins.push([letter, y + 2.67]);
      }
      if (kind === "bell")
        for (const d of [-1, 1]) blocks.push([x + d, z, 0.58]);
      blocks.push([x, z, kind === "bell" ? 1.16 : 1.11]);
    });
    ward({ add, blocks, Z, Y, i, spots, roof });
    bake();
  });
  const moteCount = compact ? 225 : 450;
  const motes = new T.InstancedMesh(
      geometry.leaf,
      new T.MeshBasicMaterial(),
      moteCount,
    ),
    dummy = new T.Object3D();
  motes.frustumCulled = false;
  scene.add(motes);
  each(moteCount, (j) =>
    motes.setColorAt(j, new T.Color(pick([gold, rose, cream]))),
  );
  let weather = 0;
  return {
    blocks,
    ...songs,
    update(time, camera, player, chapter, height, list, dt) {
      songs.animate(time, player, list, dt);
      const local = district(player.z);
      if (sun.userData.local !== local) {
        sun.userData.local = local;
        sun.target.position.set(0, local * 14, center(local));
        sun.position.copy(sun.target.position).add(new T.Vector3(-51, 86, 40));
        sun.shadow.needsUpdate = true;
      }
      terraces.forEach(({ floor, nearMesh, farMesh }, j) => {
        const close = Math.abs(camera.position.z - center(j)) < 158;
        const mesh = close ? nearMesh : farMesh;
        if (floor.geometry !== mesh) floor.geometry = mesh;
        floor.receiveShadow = close;
      });
      islands.forEach((root, j) => {
        root.visible = j === local || Math.abs(center(j) - player.z) < 221;
        if (Math.abs(center(j) - player.z) < 136 && root.userData.plant) {
          // Spread meadow creation over several frames instead of blocking the
          // render loop while all 36 patches are generated at once.
          const count = Math.abs(center(j) - player.z) < 93 ? 4 : 1;
          for (let n = 0; n < count; n++)
            if (root.userData.plant.next().done) {
              delete root.userData.plant;
              break;
            }
        }
        if (root.visible)
          for (const child of root.children)
            if (child.userData.grass) {
              const distance = hypot(
                camera.position.x - child.position.x,
                camera.position.z - child.position.z,
              );
              child.visible = distance < 34;
              // Preserve full tufts nearby. The shader already lowers the
              // blades beneath the visible terrain farther from the camera.
              child.count =
                distance < 22 ? (compact ? 4 : 6) : distance < 29 ? 3 : 1;
            } else if (child.userData.range)
              child.visible =
                Math.abs(center(j) - player.z) < child.userData.range;
            else if (child.userData.far)
              child.geometry =
                Math.abs(center(j) - player.z) > 118
                  ? child.userData.far
                  : child.userData.near;
      });
      paintSky(camera, weather);
      updateBend(time);
      spins.forEach(([m, y], j) => {
        const close =
          1 -
          T.MathUtils.smoothstep(
            hypot(m.position.x - player.x, m.position.z - player.z),
            3,
            7,
          );
        m.position.y = y + 0.115 * sin(time * 2 + j) + 0.14 * close;
        m.rotation.z = 0.09 * sin(time * 1.4 + j);
        const desired = Math.atan2(
          camera.position.x - m.position.x,
          camera.position.z - m.position.z,
        );
        const delta = desired - m.rotation.y;
        m.rotation.y +=
          dt *
          ((1 - close) * 0.82 + close * 6 * Math.atan2(sin(delta), cos(delta)));
        m.scale.setScalar(1 + close * 0.24);
      });
      weather +=
        ((chapter === 2 || chapter === 3 ? 1 : 0) - weather) *
        (1 - Math.exp(-dt * 0.54));
      sky.intensity = 1.62 - weather * 0.48;
      sun.intensity = 2.38 - weather * 1.3;
      motes.material.color.setRGB(1 - weather * 0.75, 1 - weather * 0.35, 1);
      const rain = weather > 0.5;
      const air = ground(player.x, player.z) + 8;
      const wrap = (n, c, w) => n + w * Math.round((c - n) / w);
      each(moteCount, (j) => {
        const x = wrap(j * 77.31 + time * 1.19, player.x, 48);
        const z = wrap(j * 73.13 + sin(time + j), player.z, 48);
        const y = wrap(j * 8.17 - time * (rain ? 18 : 1.24), air, 20);
        dummy.position.set(x, y, z);
        dummy.scale.set(rain ? 0.015 : 0.054, rain ? 0.29 : 0.096, 0.018);
        dummy.rotation.set(rain ? 0 : j + time * 2, 0, rain ? 0.1 : time + j);
        dummy.updateMatrix();
        motes.setMatrixAt(j, dummy.matrix);
      });
      motes.instanceMatrix.needsUpdate = true;
    },
  };
}
