import { ward } from "./ward";
import { soil, plants } from "./textures";
import * as T from "three";
const { sin, cos, PI, abs, hypot } = Math;
const tau = 2 * PI;
export const center = (i) => -i * 150;
export const district = (z) => T.MathUtils.clamp(Math.round(-z / 150), 0, 5);
export function ground(x, z) {
  const i = district(z),
    u = z - center(i);
  if (abs(u) > 55) return 14 * i - Math.sign(u) * (abs(u) - 55) * 0.35;
  return (
    i * 14 +
    (1.1 * sin(x * 0.13 + u * 0.065) +
      0.7 * cos(u * 0.23 - x * 0.08) +
      0.27 * sin(x * 0.23 + u * 0.14)) *
      Math.min(1, (55 - abs(u)) / 8)
  );
}
export function limit(z) {
  const d = abs(z - center(district(z)));
  return d > 55 ? 5.1 : Math.min(48, 5.1 + (55 - d) * 2.4);
}
const ink = 0x322548,
  gold = 0xffb625,
  cream = 0xffe2ad,
  rose = 0xea324a,
  teal = 0x11605e,
  blue = 0x263765;
const geometry = {
  box: new T.BoxGeometry(),
  cyl: new T.CylinderGeometry(1, 1, 1, 12),
  cone: new T.ConeGeometry(1, 1, 10),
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
});
let seed = 106;
const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const pick = (a) => a[Math.floor(random() * a.length)];
const each = (n, f) => {
  for (let i = 0; i < n; i++) f(i);
};
const print = new T.MeshLambertMaterial();
const cards = plants(),
  grassMap = soil();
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
        cards[type] || print,
        list.length,
      );
      list.forEach(([c, m], j) => {
        mesh.setMatrixAt(j, m);
        mesh.setColorAt(j, new T.Color(c));
      });
      mesh.castShadow = !cards[type] && type !== "cup" && type !== "leaf";
      mesh.receiveShadow = !cards[type];
      root.add(mesh);
    }
  }
  return { add, bake };
}
import { meadow, wind } from "./meadow";
import alps from "./alps.webp";
export function world(scene, chapters) {
  const map = new T.TextureLoader().load(alps);
  map.colorSpace = T.SRGBColorSpace;
  map.wrapS = T.RepeatWrapping;
  const dome = new T.Mesh(
    new T.SphereGeometry(360, 64, 36),
    new T.MeshBasicMaterial({ map, side: T.BackSide, fog: false }),
  );
  scene.add(dome);
  const sun = new T.DirectionalLight(0xffe3ab, 2.05);
  sun.position.set(-45, 60, 21);
  sun.shadow.autoUpdate = false;
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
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
    islands.push(root);
    const { add, bake } = batch(root),
      Z = center(i),
      Y = i * 14;
    const [grass, tree1, tree2, roof] = themes[i];
    const box = (...a) => add("box", ...a),
      cyl = (...a) => add("cyl", ...a);
    function tower(x, z, y, r, h) {
      cyl(cream, x, y + h / 2, z, r, h, r);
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
        box(ink, u, y + h * 0.81, v, r * 0.32, h * 0.17, r * 0.112, 0, a);
        box(
          gold,
          u + sin(a) * 0.06,
          y + h * 0.81,
          v + cos(a) * 0.06,
          r * 0.1,
          h * 0.13,
          r * 0.13,
          0,
          a,
        );
        box(cream, u, y + h + 0.32, v, r * 0.53, r * 0.68, r * 0.46, 0, a);
      });
      add("cone", roof, x, y + h + 1.35 * r, z, r * 1.32, r * 3.2, r * 1.32);
      cyl(gold, x, y + h + 1.25 * r, z, r * 0.7, r * 0.094, r * 0.7);
      cyl(ink, x, y + h + 3 * r, z, 0.074, r * 1.54, 0.074);
      add("leaf", gold, x, y + h + 3.8 * r, z, 0.21, 0.44, 0.21);
      box(
        rose,
        x + r * 0.74,
        y + h + 3.47 * r,
        z,
        r * 1.42,
        r * 0.47,
        0.12,
        -0.13,
      );
    }
    function house(x, z, y, r) {
      const h = r * (1.1 + random());
      box(pick([cream, 0xffb681, 0xffd58e]), x, y + h / 2, z, r * 2, h, r * 2);
      add(
        "cone",
        pick([roof, rose, blue]),
        x,
        y + h + r * 0.55,
        z,
        r * 1.65,
        r * 1.48,
        r * 1.65,
      );
      box(ink, x, y + h - 0.25, z, r * 2.08, 0.25, r * 2.08);
      box(cream, x + r * 0.48, y + h + r * 0.71, z + 0.3, 0.56, r * 1.24, 0.54);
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
        add("rock", 0x64466b, x, -21 + Y, z, 13, 29, 13);
        if (j % 5 === 0) tower(x, z, Y - 5, 4, 14 + random() * 13);
        else house(x, z, Y - 3, 4 + random() * 3);
      });
      each(i === 5 ? 18 : 0, (j) => {
        let z = Z + random() * 178 - 89,
          x = s * (74 + random() * 72);
        add(
          "rock",
          pick([0x835980, 0x646298, 0xd48585]),
          x,
          Y - 45,
          z,
          27,
          32 + random() * 44,
          29,
        );
        if (j % 3 === 0) tower(x, z, Y - 22, 6, 43 + random() * 36);
      });
      for (const d of [-1, 1]) {
        if (d < 0) tower(s * 11, Z + d * 53, Y - 12, 4.5, 20 + i * 1.9);
        if (d < 0) box(cream, s * 28, Y - 5, Z + d * 51, 29, 12, 4);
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
      box(cream, 0, Y - 10, Z - 62, 94, 37, 12);
    }
    if (i < 5) {
      const angle = Math.atan(0.35);
      box(0xc98769, 0, Y + 6.42, Z - 75, 11.5, 1.1, 43, 0, 0, angle);
      each(41, (j) => {
        let z = Z - 55 - j,
          y = ground(0, z);
        box(
          j % 4 ? 0xffce8b : cream,
          0,
          y - 0.08,
          z,
          10.6,
          0.18,
          1.04,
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
        box(rose, s * 5.25, Y + 8.1, Z - 75, 0.22, 0.2, 43, 0, 0, angle);
    }
    const spots = stops.map(({ x, z }) => [x, z]);
    const near = (x, z, d) => spots.some(([a, b]) => hypot(x - a, z - b) < d);
    const way = (u) => 6 * sin(u * 0.07 + i) * cos((u * PI) / 110);
    const terrain = new T.PlaneGeometry(100, 110, 180, 198);
    terrain.rotateX(-PI / 2);
    terrain.translate(0, 0, Z);
    const pos = terrain.attributes.position,
      cols = [];
    for (let j = 0; j < pos.count; j++) {
      const z = pos.getZ(j),
        x = pos.getX(j);
      pos.setY(
        j,
        ground(x, z) - 0.03 - Math.max(0, abs(x) - limit(z) - 1) * 1.6,
      );
      const path =
        abs(x - way(z - Z)) < 2.33 ||
        near(x, z, 2.4) ||
        spots.some(
          ([a, b]) => abs(b - z) < 1.36 && (x - a) * (x - way(z - Z)) <= 0,
        );
      const col = new T.Color(path ? 0xffdfa0 : grass).multiplyScalar(
        0.84 + 0.095 * sin(0.4 * x + z * 0.2) + random() * 0.11,
      );
      cols.push(...col.toArray());
    }
    terrain.setAttribute("color", new T.Float32BufferAttribute(cols, 3));
    terrain.computeVertexNormals();
    const floor = new T.Mesh(
      terrain,
      new T.MeshLambertMaterial({ vertexColors: true, map: grassMap }),
    );
    floor.receiveShadow = true;
    root.add(floor);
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
      blocks.push([x, z, 0.86]);
      const variant = j % 3,
        angle = j * 2.39996;
      add("tree" + variant, 0x684051, x, y - 0.12, z, h, h, h, 0, angle);
      const color = new T.Color(pick([tree1, tree1, tree2, teal]));
      const light = new T.Color(0xffdc5b);
      trees[variant].buds.forEach(([u, v, w], k) => {
        if (k % 2) return;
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
    root.userData.plant = () => meadow(root, Z, ground, clear, random);
    each(540, (j) => {
      const x = random() * 96 - 48,
        z = Z + random() * 104 - 52;
      if (clear(x, z)) return;
      const col = pick([0xff3d4c, 0xffae19, 0xfff9d4, 0xff67a9]);
      each(10, () => {
        const a = x + random() * 2 - 1,
          b = z + random() * 2 - 1,
          h = 0.29 + random() * 0.53,
          y = ground(a, b);
        add("leaf", 0x549237, a, y + h * 0.5, b, 0.032, h * 0.61, 0.032);
        add(
          "cup",
          col,
          a,
          y + h,
          b,
          0.074,
          0.116,
          0.074,
          Math.PI + random() - 0.5,
        );
        add("leaf", gold, a, y + h + 0.065, b, 0.036, 0.04, 0.036);
      });
    });
    for (let j = -42; j <= 42; j += 28) {
      const z = Z + j;
      for (const s of [-1, 1]) {
        cyl(ink, 12 * s, ground(12 * s, z) + 4, z, 0.084, 9, 0.084);
      }
      each(24, (k) => {
        let x = k - 11.5,
          y = Y + 5 + x * x * 0.021;
        box(ink, x, y, z, 1.15, 0.042, 0.052, x * 0.042);
        add(
          "cone",
          pick([gold, rose, cream, teal]),
          x,
          y - 0.45,
          z,
          0.455,
          0.93,
          0.082,
          PI + x * 0.04,
        );
      });
    }
    const done = new Set();
    stops.forEach(({ x, z, kind }, j) => {
      if (done.has(x + "," + z)) return;
      done.add(x + "," + z);
      const y = ground(x, z) + 0.01;
      if (kind === "friend") {
        blocks.push([x, z, 0.98]);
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
        box(blue, x, y + 1.76, z, 1.47, 0.15, 0.92);
        const letter = new T.Group();
        letter.position.set(x, y + 2.37, z);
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
        post.bake();
        root.add(letter);
        spins.push([letter, y + 2.37]);
      }
      blocks.push([x, z, 1.05]);
    });
    ward({ add, blocks, Z, Y, i, spots, roof });
    bake();
  });
  const motes = new T.InstancedMesh(
      geometry.leaf,
      new T.MeshBasicMaterial(),
      450,
    ),
    dummy = new T.Object3D();
  motes.frustumCulled = false;
  scene.add(motes);
  each(450, (j) => motes.setColorAt(j, new T.Color(pick([gold, rose, cream]))));
  let weather = 0;
  return {
    blocks,
    update(time, camera, player, chapter) {
      const local = district(player.z);
      if (sun.userData.local !== local) {
        sun.userData.local = local;
        sun.target.position.set(0, local * 14, center(local));
        sun.position.copy(sun.target.position).add(new T.Vector3(-51, 86, 40));
        sun.shadow.needsUpdate = true;
      }
      islands.forEach((root, j) => {
        root.visible = j === local || Math.abs(center(j) - player.z) < 121;
        if (root.visible && root.userData.plant) {
          root.userData.plant();
          delete root.userData.plant;
        }
        if (root.visible)
          for (const child of root.children)
            if (child.userData.grass)
              child.visible =
                hypot(
                  player.x - child.position.x,
                  player.z - child.position.z,
                ) < 27;
      });
      dome.position.copy(camera.position);
      map.offset.set(0.75 + 0.022 * sin(time * 0.031), -0.107);
      map.repeat.set(2, 1.36);
      wind.value = time;
      spins.forEach(([m, y], j) => {
        m.position.y = y + 0.155 * sin(time * 2 + j);
        m.rotation.y = time * 0.93;
      });
      weather += ((chapter === 2 || chapter === 3 ? 1 : 0) - weather) * 0.022;
      dome.material.color.setRGB(
        1 - weather * 0.54,
        1 - weather * 0.42,
        1 - weather * 0.19,
      );
      sky.intensity = 1.62 - weather * 0.48;
      sun.intensity = 2.38 - weather * 1.3;
      motes.material.color.setRGB(1 - weather * 0.75, 1 - weather * 0.35, 1);
      each(450, (j) => {
        const rain = weather > 0.5;
        dummy.position.set(
          player.x + ((j * 77.3 + time * 1.87) % 48) - 24,
          player.y + 18 - ((j * 8.17 + time * (rain ? 18 : 1.24)) % 20),
          player.z + ((j * 73.13) % 48) - 24,
        );
        dummy.scale.set(rain ? 0.015 : 0.054, rain ? 0.29 : 0.096, 0.018);
        dummy.rotation.set(rain ? 0 : j + time * 2, 0, rain ? 0.1 : time + j);
        dummy.updateMatrix();
        motes.setMatrixAt(j, dummy.matrix);
      });
      motes.instanceMatrix.needsUpdate = true;
    },
  };
}
