import * as T from "three";

// World-aligned courses keep details in scale across all the instanced walls.
// The ledges and windows stay modeled; mortar and wear do not add triangles.
export function stonework() {
  const material = new T.MeshLambertMaterial();
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        `#include <common>
        varying vec3 vStonePoint;
        varying vec3 vStoneNormal;`,
      )
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
        mat4 stoneFrame = modelMatrix * instanceMatrix;
        vStonePoint = (stoneFrame * vec4(position, 1.0)).xyz;
        vStoneNormal = normalize(mat3(stoneFrame) * normal);`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
        varying vec3 vStonePoint;
        varying vec3 vStoneNormal;
        float stoneHash(vec2 p) {
          return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
        }
        float courses(vec2 p) {
          p /= vec2(0.96, 0.49);
          p.x += mod(floor(p.y), 2.0) * 0.5;
          vec2 cell = floor(p);
          vec2 edge = 0.5 - abs(fract(p) - 0.5);
          vec2 aa = clamp(fwidth(p), vec2(0.008), vec2(0.14));
          vec2 joint = smoothstep(vec2(0.015) - aa, vec2(0.034) + aa, edge);
          float stone = 0.88 + 0.20 * stoneHash(cell);
          float grit = (stoneHash(floor(p * 51.0)) - 0.5) * 0.065;
          grit *= 1.0 - smoothstep(0.012, 0.045, max(aa.x, aa.y));
          return mix(0.73, stone + grit, joint.x * joint.y);
        }`,
      )
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
        vec3 weights = pow(abs(normalize(vStoneNormal)), vec3(6.0));
        weights /= dot(weights, vec3(1.0));
        float stone = dot(weights, vec3(
          courses(vStonePoint.zy), courses(vStonePoint.xz), courses(vStonePoint.xy)
        ));
        float mineral = sin(vStonePoint.y * 4.3 + sin(vStonePoint.x * 0.93)) * 0.025;
        diffuseColor.rgb *= stone + mineral;`,
      );
  };
  return material;
}
