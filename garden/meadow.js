import * as T from "three";
// A field of tapered, curved blades. The wind reaches the tips before the roots.
export const wind = { value: 0 };
const material = new T.MeshBasicMaterial({
  side: T.DoubleSide,
  vertexColors: true,
});
material.onBeforeCompile = (s) => {
  s.uniforms.wind = wind;
  s.vertexShader =
    "uniform float wind;attribute float flex;\n" +
    s.vertexShader.replace(
      "#include <begin_vertex>",
      `
 vec3 transformed=position;
 float wave=sin(position.x*.68+position.z*.49-wind*2.)+.6*sin(position.x*1.57+wind*3.);
 transformed.x+=flex*(.34+.24*wave);
 transformed.z+=flex*.13*cos(wind+position.z);
 vColor.rgb*=1.+flex*.24*wave;
 `,
    );
};
export function meadow(root, Z, ground, clear, rand) {
  const color = new T.Color();
  for (let u = -48; u < 48; u += 16)
    for (let v = -54; v < 54; v += 18) {
      const pos = [],
        rgb = [],
        flex = [],
        idx = [];
      for (let i = 0; i < 1600; i++) {
        const x = u + rand() * 16,
          z = Z + v + rand() * 18;
        if (clear(x, z)) continue;
        const y = ground(x, z) - 0.066;
        const h =
          (0.29 + rand() * 0.37) *
          (0.96 + Math.sin(0.48 * x + 0.25 * z) * 0.34);
        const a = rand() * 6.28,
          w = 0.022 + rand() * 0.04,
          dx = Math.sin(a) * w,
          dz = Math.cos(a) * w;
        const k = pos.length / 3;
        pos.push(
          x - dx,
          y,
          z - dz,
          x + dx,
          y,
          z + dz,
          x - dx * 0.4 + 0.04,
          y + h * 0.56,
          z - dz * 0.4,
          x + dx * 0.4 + 0.04,
          y + h * 0.56,
          z + dz * 0.4,
          x + 0.09,
          y + h,
          z,
        );
        idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2, k + 2, k + 3, k + 4);
        flex.push(0, 0, h * 0.26, h * 0.26, h);
        color.setHSL(
          0.235 + 0.042 * Math.sin(x * 0.19 + z * 0.3) + rand() * 0.027,
          0.56,
          0.17 + rand() * 0.125,
        );
        for (const factor of [0.28, 0.28, 0.89, 0.89, 1.4])
          rgb.push(color.r * factor, color.g * factor, color.b * factor);
      }
      const geo = new T.BufferGeometry();
      for (const [key, data, size] of [
        ["position", pos, 3],
        ["color", rgb, 3],
        ["flex", flex, 1],
      ])
        geo.setAttribute(key, new T.Float32BufferAttribute(data, size));
      geo.setIndex(idx);
      const mesh = new T.Mesh(geo, material);
      mesh.position.set(u + 8, 0, v + Z + 9);
      geo.translate(-mesh.position.x, 0, -mesh.position.z);
      mesh.userData.grass = true;
      root.add(mesh);
    }
}
