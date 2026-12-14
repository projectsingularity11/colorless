import * as T from "three";
import { wind } from "./ripple";

const { sin, cos, PI, pow, abs } = Math;
// Each friend has a recognizable outline, not just a recolored version of the
// same head. Length, taper, cupping, stagger and rim all vary by flower.
const profiles = [
  null,
  [8, 0.93, 0.33, 0.54, 0.27, 0.07, 0.055], // Mina: broad, scalloped
  [10, 1.0, 0.235, 0.85, 0.14, 0.14, 0.024],
  [7, 0.96, 0.35, 0.63, 0.4, 0.19, 0.034],
  [6, 1.03, 0.385, 0.78, 0.19, 0.12, 0.024],
  [9, 0.91, 0.28, 0.5, 0.32, 0.2, 0.048],
];
const velvet = new T.MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.83,
  side: T.DoubleSide,
});
velvet.onBeforeCompile = (shader) => {
  shader.uniforms.wind = wind;
  shader.vertexShader =
    "uniform float wind; attribute float spring;\n" +
    shader.vertexShader.replace(
      "#include <begin_vertex>",
      `vec3 transformed = position;
       transformed.z += spring * sin(wind * 3.4 + position.x * 6.0 + position.y * 2.0);`,
    );
};
export const gaze = [1, 1.04, 0.88, 0.96, 1.15, 0.93];

export function crown(index, base, tip) {
  const [count, radius, width, taper, cup, fringe, scallop] = profiles[index];
  const root = new T.Color("#681e58").lerp(new T.Color(`#${base}`), 0.68);
  const lip = new T.Color(`#${base}`).lerp(new T.Color(`#${tip}`), 0.36);
  const pigment = new T.Color();
  const position = [],
    color = [],
    spring = [],
    triangles = [];
  const across = 12,
    along = 16;
  for (let layer = 0; layer < 2; layer++) {
    for (let k = 0; k < count; k++) {
      const phase = 17 * index + 5.17 * k;
      const end = radius - layer * 0.145 + 0.038 * sin(phase);
      const start = position.length / 3;
      for (let j = 0; j <= along; j++) {
        const t = j / along;
        const angle =
          ((k + layer * 0.48) / count) * 2 * PI +
          (index % 2 ? 1 : -1) * (t * t * 0.13) +
          0.028 * sin(phase);
        for (let i = 0; i <= across; i++) {
          const u = (2 * i) / across - 1;
          // The fluted edge frays into veins; the petal has a cupped,
          // gently curled tip rather than sitting in a flat radial plane.
          const r =
            0.214 + t * (end - 0.214) + pow(t, 3) * scallop * cos(3 * PI * u);
          const w =
            u *
            width *
            (0.29 +
              (1 - 0.11 * layer) * pow(sin(PI * (0.12 + 0.82 * t)), taper)) *
            (1 - pow(t, 8) * 0.55);
          const z =
            -0.125 +
            0.069 * layer +
            0.2 * sin(PI * t * 0.87) -
            cup * u * u * t +
            pow(t, 5) * (0.059 * sin(phase) - fringe) +
            0.018 * cos(5 * PI * u + t * 4) * sin(t * PI);
          position.push(
            sin(angle) * r + cos(angle) * w,
            cos(angle) * r - sin(angle) * w,
            z,
          );
          const vein =
            0.09 * pow(0.5 + 0.5 * cos(5 * PI * u + (0.6 + abs(u)) * t * 5), 6);
          pigment
            .copy(root)
            .lerp(lip, 0.29 + 0.66 * t)
            .multiplyScalar(
              0.78 +
                vein +
                0.15 * (1 - u * u) +
                0.12 * pow(t, 7) +
                0.054 * sin(phase),
            );
          color.push(pigment.r, pigment.g, pigment.b);
          spring.push(0.032 * t * t);
          if (i < across && j < along) {
            const a = start + j * (across + 1) + i;
            triangles.push(
              a,
              a + 1,
              a + across + 1,
              a + 1,
              a + across + 2,
              a + across + 1,
            );
          }
        }
      }
    }
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(position, 3));
  geometry.setAttribute("color", new T.Float32BufferAttribute(color, 3));
  geometry.setAttribute("spring", new T.Float32BufferAttribute(spring, 1));
  geometry.setIndex(triangles);
  geometry.computeVertexNormals();
  return new T.Mesh(geometry, velvet);
}
