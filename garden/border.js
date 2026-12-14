import * as T from "three";
import { center, ground, landscape, limit } from "./terrain";
import { north, south } from "./movement";

const { sin, cos, ceil, abs, hypot } = Math;
const stone = new T.Color(0xa49b83),
  cap = new T.Color(0xc6b597);

function mortar() {
  const w = 128,
    h = 64,
    texels = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) {
    const row = Math.floor(y / 16);
    for (let x = 0; x < w; x++) {
      const u = (x + 13 * (row % 2)) % w,
        cell = Math.floor(u / 32);
      const grit = sin(x * 17.926 + y * 2.482) * 7 + cos(x * 0.57 + y) * 5;
      const crease = y % 16 < 1 || u % 32 < 1 ? -41 : y % 16 < 3 ? 14 : 0;
      const value = 219 + 12 * sin(cell * 9.8 + row * 3.7) + grit + crease;
      const k = 4 * (y * w + x);
      texels.set([value, value, value, 255], k);
    }
  }
  const tex = new T.DataTexture(texels, w, h);
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.magFilter = T.LinearFilter;
  tex.minFilter = T.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}
const material = new T.MeshLambertMaterial({
  map: mortar(),
  vertexColors: true,
  side: T.DoubleSide,
});

export function edging(i) {
  const Z = center(i),
    lo = i === 5 ? north : Z - 55.68,
    hi = i === 0 ? south : Z + 55.68;
  const position = [],
    uv = [],
    color = [],
    indices = [];
  function section(ax, az, bx, bz, length, bank) {
    const n = ceil(length / 0.75),
      stride = 8;
    const offset = position.length / 3;
    let distance = 0,
      last = null;
    for (let j = 0; j <= n; j++) {
      const u = j / n;
      let x = ax + (bx - ax) * u,
        z = az + (bz - az) * u;
      if (bank) {
        const join = Math.max(0, abs(z - Z) - 55) / 0.68;
        x = bank * (limit(z) + 0.21 + join * 0.33);
      }
      if (last) distance += hypot(x - last[0], z - last[1]);
      last = [x, z];
      const y = bank && abs(z - Z) > 55 ? ground(0, z) : landscape(x, z);
      const height =
        0.67 +
        0.045 * sin(z * 8 + x * 13) +
        (bank ? 0.25 * Math.max(0, (abs(z - Z) - 52) / 3.68) : 0.18);
      // Buried footing, upright faces and a slightly overhanging coping.
      // Each strip shares the same cross-section, so no daylight between blocks.
      const profile = [
        [-0.16, -0.47],
        [-0.17, height - 0.12],
        [-0.22, height - 0.1],
        [-0.2, height],
        [0.2, height],
        [0.22, height - 0.1],
        [0.17, height - 0.12],
        [0.16, -0.47],
      ];
      for (let k = 0; k < stride; k++) {
        const [width, h] = profile[k];
        position.push(x + (bank ? width : 0), y + h, z + (bank ? 0 : width));
        uv.push(distance / 2.35, h / 0.76);
        color.push(...(k >= 2 && k <= 5 ? cap : stone).toArray());
        if (j < n && k < stride - 1) {
          const a = offset + j * stride + k,
            b = a + stride;
          indices.push(a, b, a + 1, a + 1, b, b + 1);
        }
      }
    }
  }
  for (const side of [-1, 1]) section(0, lo, 0, hi, hi - lo, side);
  for (const z of [i === 0 ? hi : null, i === 5 ? lo : null])
    if (z !== null) {
      const reach = limit(z) + 0.24;
      section(-reach, z, reach, z, reach * 2, 0);
    }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(position, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  g.setAttribute("color", new T.Float32BufferAttribute(color, 3));
  g.setIndex(indices);
  g.computeVertexNormals();
  const wall = new T.Mesh(g, material);
  wall.receiveShadow = true;
  return wall;
}
