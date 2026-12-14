import * as T from "three";
// A field of tapered, curved blades. The wind reaches the tips before the roots.
import { bend } from "./ripple";
export { wind } from "./ripple";
const material = new T.MeshBasicMaterial({
  side: T.DoubleSide,
  vertexColors: true,
});
material.onBeforeCompile = (s) => {
  bend(s);
  s.vertexShader =
    "attribute float flex;\n" +
    s.vertexShader.replace(
      "#include <begin_vertex>",
      `
 vec3 transformed=position;
 vec2 q=(modelMatrix*instanceMatrix*vec4(position,1.)).xz;
 float wave=sin(q.x*.68+q.y*.49-wind*2.)+.6*sin(q.x*1.57+wind*3.);
 float fade=1.-smoothstep(10.,21.,distance(cameraPosition.xz,q));
 transformed.xz+=flex*(vec2(.065+.19*wave,.13*cos(wind+q.y))+1.52*flexAt(q));
 transformed.y-=flex*(1.-fade);
 vColor.rgb*=1.+flex*.24*wave;
  `,
    );
};
export function* meadow(root, Z, ground, clear, rand, blades = 1600) {
  const color = new T.Color();
  for (let u = -48; u < 48; u += 16)
    for (let v = -54; v < 54; v += 18) {
      const pos = [],
        rgb = [],
        flex = [],
        idx = [];
      for (let i = 0; i < blades; i++) {
        const x = u + rand() * 16,
          z = Z + v + rand() * 18;
        if (clear(x, z)) continue;
        const y = ground(x, z) - 0.066;
        const h =
          (0.205 + rand() * 0.213) *
          (0.96 + Math.sin(0.48 * x + 0.25 * z) * 0.34);
        const a = rand() * 6.28,
          w = 0.016 + rand() * 0.022,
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
          x + 0.067 * Math.sin(i * 79),
          y + h,
          z,
        );
        idx.push(k, k + 1, k + 2);
        flex.push(0, 0, h);
        color.setHSL(
          0.235 + 0.042 * Math.sin(x * 0.19 + z * 0.3) + rand() * 0.027,
          0.56,
          0.17 + rand() * 0.125,
        );
        for (const factor of [0.42, 0.42, 1.46])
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
      const mesh = new T.InstancedMesh(geo, material, 6);
      for (let i = 0; i < 6; i++)
        mesh.setMatrixAt(
          i,
          new T.Matrix4().makeTranslation(
            0.19 * Math.sin(i * 7),
            0,
            0.19 * Math.cos(i * 5),
          ),
        );
      mesh.position.set(u + 8, 0, v + Z + 9);
      geo.translate(-mesh.position.x, 0, -mesh.position.z);
      mesh.userData.grass = true;
      root.add(mesh);
      yield;
    }
}
