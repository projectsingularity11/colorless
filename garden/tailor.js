import * as T from "three";
import { wind } from "./meadow";
const { sin, cos, PI } = Math;
// Parametric panels, painted from the root to the tip.
function panel(parent, w, h, sample, flow) {
  const pos = [],
    col = [],
    idx = [],
    flex = [];
  for (let j = 0; j <= h; j++)
    for (let i = 0; i <= w; i++) {
      const k = j * (w + 1) + i;
      const [x, y, z, c, f] = sample(i / w, j / h);
      pos.push(x, y, z);
      col.push(...c.toArray());
      flex.push(f);
      if (i < w && j < h && (w !== 416 || i % 13 !== 12))
        idx.push(k, k + 1, k + w + 1, k + w + 1, k + 1, k + w + 2);
    }
  const geo = new T.BufferGeometry();
  geo.setIndex(idx);
  for (const [key, data, size] of [
    ["position", pos, 3],
    ["color", col, 3],
    ["flex", flex, 1],
  ])
    geo.setAttribute(key, new T.Float32BufferAttribute(data, size));
  geo.computeVertexNormals();
  const material = new T.MeshStandardMaterial({
    side: T.DoubleSide,
    vertexColors: true,
    roughness: 0.83,
  });
  material.customProgramCacheKey = () => flow;
  material.onBeforeCompile = (s) => {
    s.uniforms.wind = wind;
    s.vertexShader =
      "uniform float wind;attribute float flex;\n" +
      s.vertexShader.replace(
        "#include <begin_vertex>",
        "vec3 transformed=position;" + flow,
      );
  };
  parent.add(new T.Mesh(geo, material));
}
export function tailor(actor, head) {
  const gold = new T.Color("#ffd773"),
    crimson = new T.Color("#d32949"),
    teal = new T.Color("#126479");
  panel(
    head,
    32 * 13,
    14,
    (u, v) => {
      const ix = Math.round(u * 416),
        k = Math.floor(ix / 13),
        t = (ix % 13) / 12,
        a =
          (((k % 16) + (k >= 16 ? 0.5 : 0)) * PI) / 8 +
          0.045 * sin(k * 13.5) +
          0.16 * v;
      const r =
        0.32 + v * (0.62 + 0.095 * sin(k * 7.52) - (k >= 16 ? 0.125 : 0));
      const w = (t - 0.5) * 0.31 * Math.pow(sin(PI * v), 0.88);
      const z =
        (k >= 16 ? 0.025 : -0.083) +
        0.09 * sin(v * PI) +
        w * w * 3 +
        0.13 * v * v * sin(k * 5) +
        0.015 * cos(t * 17);
      const c = new T.Color(k >= 16 ? "#ef6d08" : "#e97506")
        .lerp(new T.Color("#ffdc39"), v * 0.89)
        .multiplyScalar(0.92 + 0.11 * cos(t * 31));
      return [sin(a) * r + cos(a) * w, cos(a) * r - sin(a) * w, z, c, v * v];
    },
    "transformed.z+=flex*.045*sin(wind*3.+position.x*8.);",
  );
  // A fan of folded sepals climbs up from the scarf.
  panel(
    head,
    416,
    12,
    (u, v) => {
      const ix = Math.round(u * 416),
        k = Math.floor(ix / 13),
        t = (ix % 13) / 12;
      const a = ((k % 16) * PI) / 8 + Math.floor(k / 16) * 0.17;
      const leaf = k >= 16;
      const len = (leaf ? 0.34 : 0.49) + 0.07 * sin(k * 3.83);
      const w = (t - 0.5) * 0.25 * Math.pow(sin(v * PI), 0.84);
      const x = cos(a) * len * v + sin(a) * w;
      const y = sin(a) * len * v - cos(a) * w - 0.056;
      const z =
        -0.15 - 0.21 * (1 - v * v) + Math.abs(w) * 0.56 + (leaf ? -0.042 : 0);
      const c = new T.Color(leaf ? "#54732b" : "#808c30").lerp(
        new T.Color("#a6ae42"),
        v * 0.71,
      );
      return [x, y, z, c, v];
    },
    "transformed.z+=.019*flex*sin(wind*3.+position.x*10.);",
  );
  panel(
    actor,
    56,
    32,
    (u, v) => {
      const a = (u - 0.5) * 3.82,
        r = 0.272 + v * 0.34 + v * 0.066 * cos(29 * u);
      const y =
        0.545 - 0.68 * v + v * (0.065 * cos(a * 3) + 0.04 * sin(29 * u));
      const trim =
        v > 0.93 ||
        Math.abs(u - 0.5) > 0.47 ||
        (v === 0.8125 && cos(u * 112) > 0);
      const c = (trim ? gold : teal)
        .clone()
        .multiplyScalar(0.82 + 0.22 * cos(29 * u));
      return [sin(a) * r, y, -cos(a) * r * 0.78 - 0.055 * v, c, v * v];
    },
    "transformed.z-=flex*(.018+.065*sin(wind*4.+position.x*9.));transformed.x+=flex*.13;",
  );
  for (let j = 0; j < 2; j++)
    panel(
      actor,
      6,
      28,
      (u, v) => {
        const y =
          0.525 + v * (j ? 0.11 : -0.22) + 0.1 * sin(v * 6) + 0.135 * (u - 0.5);
        return [
          -v * (1.24 - 0.24 * j),
          y,
          -0.327 - v * 0.58,
          (v > 0.9 && v < 0.94 ? gold : crimson)
            .clone()
            .multiplyScalar(0.76 + u * 0.4),
          v,
        ];
      },
      "transformed.y+=flex*.154*sin(7.*position.x+wind*6.);transformed.z+=flex*.19*cos(6.*position.x+wind*5.);",
    );
}
