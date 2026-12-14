import * as T from "three";

// One original, mipmapped slate atlas serves the whole castle. Small edge
// bevels and offset joints read as individual courses up close, not lines
// pasted over the world. It's generated once; no extra network request.
function slateAtlas() {
  const columns = 8,
    rows = 12,
    tw = 48,
    th = 32,
    width = columns * tw,
    height = rows * th,
    pixels = new Uint8Array(width * height * 4);
  function grain(u, v) {
    const key = Math.imul(u + 17, 374761393) + Math.imul(v + 59, 668265263);
    const scramble = Math.imul(key ^ (key >>> 13), 1274126177);
    return ((scramble ^ (scramble >>> 16)) >>> 0) / 4294967295;
  }
  for (let y = 0; y < height; y++) {
    const row = (y / th) | 0,
      course = y % th;
    for (let x = 0; x < width; x++) {
      const stagger = (x + (row % 2) * (tw / 2)) % width,
        col = (stagger / tw) | 0,
        cell = stagger % tw,
        round = Math.max(0, (Math.abs(cell - (tw - 1) / 2) - 15) * 0.24),
        lip = course - round,
        joint = Math.min(cell, tw - 1 - cell),
        chip = grain(col + (x % 5), row + 13 * (y % 7));
      const bevel =
        lip < 1.3 || joint < 0.9
          ? -51
          : lip < 2.6
            ? 17
            : lip < 4.2
              ? 8
              : joint < 2.0
                ? -22
                : 0;
      const tile =
        202 +
        (grain(col, row) - 0.5) * 33 +
        (chip - 0.5) * 11 +
        Math.sin(course * 0.6 + col * 5) * 3.5 -
        course * 0.48;
      const p = (y * width + x) * 4;
      pixels[p] = tile + bevel;
      pixels[p + 1] = tile + bevel;
      pixels[p + 2] = tile + bevel + 4;
      pixels[p + 3] = 255;
    }
  }
  const map = new T.DataTexture(pixels, width, height);
  // This is an illumination multiplier; don't decode it as sRGB color.
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.generateMipmaps = true;
  map.magFilter = T.LinearFilter;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.anisotropy = 4;
  map.needsUpdate = true;
  return map;
}

function roofMaterial(map, circular) {
  const material = new T.MeshLambertMaterial({ map });
  material.customProgramCacheKey = () =>
    circular ? "slate-spire" : "slate-hip";
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace(
      "#include <uv_vertex>",
      `#include <uv_vertex>
        // Fit full atlas repeats horizontally to avoid partial tiles at a seam.
        float span = length(instanceMatrix[0].xyz);
        float rise = length(instanceMatrix[1].xyz);
        float lengthwise = length(instanceMatrix[2].xyz);
        float repeatU = ${
          circular
            ? "floor(0.5 + span * 6.28318 / 4.8)"
            : "floor(0.5 + max(span, lengthwise) * 2.0 / 4.8)"
        };
        float slope = length(vec2(rise, span * ${circular ? "0.96" : "0.85"}));
        vMapUv = vec2(vMapUv.x * max(1.0, repeatU), vMapUv.y * max(1.0, slope / 4.4));`,
    );
  };
  return material;
}

function spire() {
  // Deep overhanging base, scooped eave, then a narrowing slate profile.
  const profile = [
    [0.01, -0.5],
    [0.96, -0.5],
    [1, -0.464],
    [0.97, -0.433],
    [0.86, -0.364],
    [0.72, -0.24],
    [0.57, -0.077],
    [0.42, 0.1],
    [0.27, 0.271],
    [0.135, 0.411],
    [0.043, 0.49],
    [0.013, 0.5],
  ];
  const mesh = new T.LatheGeometry(
    profile.map(([r, y]) => new T.Vector2(r, y)),
    24,
  );
  const uv = mesh.getAttribute("uv");
  const at = mesh.getAttribute("position");
  for (let j = 0; j < uv.count; j++) uv.setY(j, at.getY(j) + 0.5);
  return mesh;
}

function hip() {
  const position = [],
    uv = [],
    indices = [];
  const bottom = [
    [-1, -0.5, -1],
    [-1, -0.5, 1],
    [1, -0.5, 1],
    [1, -0.5, -1],
  ];
  function face(points, texcoords) {
    const k = position.length / 3;
    position.push(...points.flat());
    uv.push(...texcoords.flat());
    indices.push(k, k + 2, k + 1);
    if (points.length === 4) indices.push(k, k + 3, k + 2);
  }
  // Three shrinking bands subtly lift the eave and create deep shadow underneath.
  const courses = [
    [0, 1],
    [0.12, 0.845],
    [0.47, 0.496],
    [1, 0],
  ];
  const ridge = [-0.675, 0.675, 0.675, -0.675];
  const cornerAt = (i, t, width) => {
    const [x, , z] = bottom[i];
    return [x * width, t - 0.5, z * width + ridge[i] * (1 - width)];
  };
  for (let i = 0; i < 4; i++) {
    const other = (i + 1) % 4;
    for (let band = 1; band < courses.length; band++) {
      const [t0, w0] = courses[band - 1],
        [t1, w1] = courses[band];
      const a = cornerAt(i, t0, w0),
        b = cornerAt(other, t0, w0);
      const c = cornerAt(other, t1, w1),
        d = cornerAt(i, t1, w1);
      if (w1 === 0 && ridge[i] === ridge[other])
        face(
          [a, c, b],
          [
            [0, t0],
            [0.5, t1],
            [1, t0],
          ],
        );
      else
        face(
          [a, d, c, b],
          [
            [0, t0],
            [0, t1],
            [1, t1],
            [1, t0],
          ],
        );
    }
  }
  face(bottom, [
    [0, 0],
    [0, 1],
    [1, 1],
    [1, 0],
  ]);
  const mesh = new T.BufferGeometry();
  mesh.setAttribute("position", new T.Float32BufferAttribute(position, 3));
  mesh.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  mesh.setIndex(indices);
  mesh.computeVertexNormals();
  return mesh;
}

// The voussoir, recess and glazing reuse a single pointed shape.
function lancet() {
  const shape = new T.Shape();
  shape.moveTo(-0.5, -0.5);
  shape.lineTo(0.5, -0.5);
  shape.lineTo(0.5, 0.14);
  shape.quadraticCurveTo(0.46, 0.34, 0, 0.5);
  shape.quadraticCurveTo(-0.46, 0.34, -0.5, 0.14);
  shape.closePath();
  return new T.ShapeGeometry(shape, 6);
}

export function roofs() {
  const map = slateAtlas();
  return {
    geometry: { roofSpire: spire(), roofHip: hip(), lancet: lancet() },
    materials: {
      roofSpire: roofMaterial(map, true),
      roofHip: roofMaterial(map, false),
    },
  };
}
