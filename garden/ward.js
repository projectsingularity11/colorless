// The gate, arcade and gardens share a quarried stone palette, with a
// different fabric and planting scheme in each ward.
import * as T from "three";
import { ground } from "./world";
const { sin, cos, PI } = Math;
export function ward({ add, blocks, Z, Y, i, spots, roof }) {
  const box = (...a) => add("box", ...a),
    cyl = (...a) => add("cyl", ...a);
  const stone = 0xffe4b8,
    dark = 0x62404b,
    gold = 0xffb931;
  let seed = 144 + i;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const stonework = [0xf5cc9a, 0xffdfac, 0xe8b287, 0xf7c295, 0xffeacc];
  const silk = [0xd5394f, 0xe17021, 0x734695, 0x11686e, 0xd3493f, 0x245293][i];
  const trim = [0xf67168, 0xffbe32, 0xda79de, 0x8ad3ca, 0xf28440, 0xffaada][i];
  function ivy(x, y, z, len) {
    let u = x;
    for (let j = 0; j < len; j++) {
      const a = j * 0.22;
      u += 0.12 * sin(j + 1);
      add(
        "leaf",
        j % 3 ? 0x387450 : 0x759534,
        u,
        y - a,
        z,
        0.24,
        0.37,
        0.15,
        j % 2 ? -0.7 : 0.8,
      );
      if (rand() > 0.61)
        add(
          "rock",
          rand() < 0.5 ? trim : silk,
          u + 0.09,
          y - a,
          z + 0.15,
          0.144,
          0.154,
          0.15,
        );
    }
  }
  function arch(x, y, z, r, h, depth, side) {
    const rot = side ? PI / 2 : 0,
      w = r * 0.175;
    for (let s of [-1, 1]) {
      const u = x + (side ? 0 : r * s),
        v = z + (side ? r * s : 0);
      cyl(stone, u, y + h / 2 - 1, v, w, h + 2, w);
      for (const level of [0.07, 0.15, 0.88, 1]) {
        cyl(
          level === 0.88 ? 0xc68457 : stone,
          u,
          y + h * level,
          v,
          w * 1.35,
          w * 0.41,
          w * 1.35,
        );
      }
      if (!side) {
        blocks.push([u, v, w * 1.35 + 0.34]);
        for (let k = 0; k < 12; k++) {
          const a = (PI * k) / 6;
          const dx = sin(a) * w,
            dz = cos(a) * w;
          cyl(
            0xffe6bf,
            u + dx,
            y + h * 0.52,
            v + dz,
            0.065 * w,
            h * 0.665,
            0.065 * w,
          );
          box(
            gold,
            u + dx * 1.29,
            y + h * 0.903,
            v + dz * 1.29,
            w * 0.16,
            w * 0.15,
            w * 0.17,
            PI / 4,
            a,
          );
        }
        for (const level of [0.177, 0.823])
          cyl(gold, u, y + h * level, v, w * 1.14, 0.072, w * 1.14);
        for (const side of [-1, 1]) {
          box(
            trim,
            u + side * w * 0.43,
            y + h * 0.58,
            v + w + 0.091,
            0.036,
            h * 0.5,
            0.032,
          );
          for (let k = 0; k < 5; k++)
            box(
              gold,
              u + side * w * (0.06 + k * 0.083),
              y + h * 0.335,
              v + w + 0.08,
              0.044,
              h * 0.05 * (1 - k * 0.13),
              0.021,
            );
        }
        for (let k = 0; k < 7; k++) {
          const a = (2 * PI * k) / 7;
          add(
            "leaf",
            trim,
            u + w * 0.229 * sin(a),
            y + h * 0.645 + w * 0.229 * cos(a),
            v + w + 0.194,
            w * 0.09,
            w * 0.19,
            0.043,
            -a,
          );
        }
        ivy(u, y + h + 0.88, z + w, 11);
        box(silk, u, y + h * 0.57, v + w + 0.035, w, h * 0.53, 0.06);
        box(gold, u, y + h * 0.37, v + w + 0.085, w, 0.089, 0.04);
        add(
          "leaf",
          gold,
          u,
          y + h * 0.66,
          v + w + 0.098,
          w * 0.35,
          w * 0.65,
          0.05,
        );
      }
    }
    for (let j = 0; j < 23; j++) {
      const a = ((j + 0.5) * PI) / 23,
        d = r * cos(a),
        u = x + (side ? 0 : d),
        v = z - (side ? d : 0);
      box(
        stonework[j % 5],
        u,
        y + h + r * sin(a),
        v,
        r * 0.164,
        w * 1.72,
        depth,
        a - PI / 2,
        rot,
      );
      if (!side && rand() > 0.61)
        ivy(
          u,
          y + h + r * sin(a) + w,
          z + depth * 0.5,
          Math.floor(rand() * 9) + 3,
        );
    }
    if (!side) {
      add("leaf", gold, x, y + h + r, z + depth * 0.5, w * 0.55, w, 0.19);
      cyl(dark, x, y + h + r + 1.3, z, 0.052, 2.67, 0.052);
      box(silk, x + 0.83, y + h + r + 2.12, z, 1.68, 0.69, 0.06, -0.13);
    }
  }
  arch(0, Y, Z - 51, 6.2, 5.1, 2, false);
  const side = i % 2 ? 1 : -1;
  for (let j = -3; j <= 3; j++) {
    arch(side * 52, Y - 22, Z + j * 16, 8, 19, 3.3, true);
    box(stone, side * 52, Y + 6.3, Z + j * 16, 3.6, 1.47, 16.1);
    box(0xc57a60, side * 52, Y + 7, Z + j * 16, 3.9, 0.4, 16.1);
  }
  const x = (i % 2 ? -1 : 1) * 1.7;
  arch(x, Y, Z + 18, 5.5, 3.69, 1.19, false);
  // Local landmark visible from the first conversation.
  for (let k = 0; k < 14; k++) {
    const u = side * (14 + rand() * 14),
      v = Z + rand() * 7 + 16;
    const y = ground(u, v),
      h = 4 + rand() * 10;
    if (spots.some(([a, b]) => Math.hypot(a - u, b - v) < 6)) continue;
    cyl(dark, u, y + 0.5, v, 0.22, 2, 0.22);
    for (let j = 0; j < 12; j++) {
      const r = h * (0.256 - 0.013 * j);
      const tint = new T.Color(0x205546).lerp(
        new T.Color(0x91af40),
        (j * j) / 205,
      );
      add(
        "canopy",
        tint,
        u + 0.014 * h * sin(j * 2.4),
        y + h * (0.17 + 0.072 * j),
        v + 0.047 * h * cos(j * 2.4),
        r,
        h * 0.35,
        1,
      );
    }
    // The canopy is wide, but the visible trunk is only .22m. Colliding
    // against the canopy footprint made adjacent trees form invisible pockets.
    blocks.push([u, v, 0.55]);
  }
  for (let j = 0; j < 21; j++) {
    const u = -side * (10 + rand() * 26),
      v = Z + rand() * 17 + 15;
    const y = ground(u, v),
      r = 0.3 + rand() * 1.04;
    if (spots.some(([a, b]) => Math.hypot(a - u, b - v) < 4)) continue;
    blocks.push([u, v, r + 0.25, r * 0.79]);
    add(
      "rock",
      j % 2 ? 0x84797a : 0xa49c8e,
      u,
      y - 0.23,
      v,
      r,
      r * 0.81,
      r * 0.85,
      rand(),
      rand(),
    );
    add(
      "rock",
      0x739147,
      u,
      y + r * 0.51 - 0.2,
      v,
      r * 0.83,
      0.21,
      r * 0.71,
      0.13,
    );
  }
  // Distinct wayfinding landmarks, such as a stage, clotheslines, or hanging lamps.
  for (const s of [-1, 1]) {
    const u = 38 * s,
      v = Z - 16,
      y = ground(u, v);
    if (i === 1 || i === 2) {
      for (const d of [-1, 1]) {
        blocks.push([u + 3 * d, v, 0.57]);
        cyl(dark, u + 3 * d, y + 2, v, 0.135, 5, 0.135);
      }
      box(dark, u, y + 4.3, v, 6.6, 0.1, 0.1);
      for (let j = 0; j < 6; j++) {
        box(
          i === 1 ? silk : j % 2 ? 0xffeabf : 0xb299de,
          u - 2.5 + j,
          y + 3,
          v,
          0.95,
          2.5,
          0.1,
          0,
          sin(j) * 0.31,
        );
        box(gold, u - 2.5 + j, y + 2.01, v + 0.081, 0.93, 0.1, 0.1);
      }
    } else arch(u, y, v, 3, i === 3 ? 6 : 3.5, 0.93, false);
  }
  if (i >= 4)
    for (let j = 0; j < 75; j++) {
      const u = rand() * 80 - 40,
        v = Z + rand() * 80 - 40,
        y = Y + 6 + rand() * 14;
      cyl(j % 3 ? gold : trim, u, y, v, 0.37, 0.83, 0.37);
      cyl(dark, u, y - 0.43, v, 0.4, 0.11, 0.4);
    }
}
