import * as T from "three";

const { sin, cos, abs } = Math;
const grass = new T.Color("#74955a");
const moss = new T.Color("#587658");
const shale = new T.Color("#697789");
const chalk = new T.Color("#ad998e");
const material = new T.MeshLambertMaterial({
  vertexColors: true,
  side: T.DoubleSide,
  flatShading: true,
});
const hand = new T.Color();
const level = (z) => (-14 * z) / 150;
const crest = (z, side) =>
  6.2 +
  3.5 * sin(z * 0.13 + side * 1.7) +
  1.6 * sin(z * 0.57 + side * 2.1) +
  cos(z * 0.91) * 0.82;

export function foothills(zone, center, ground) {
  const position = [],
    color = [],
    idx = [];
  // Indexed, world-anchored terracing. Every join uses the same coordinates
  // and colors so neighboring wards share their silhouettes at the bridges.
  function sheet(rows, cols, sample) {
    const start = position.length / 3;
    for (let j = 0; j <= rows; j++) {
      for (let i = 0; i <= cols; i++) {
        const [x, y, z, pigment] = sample(i, j);
        position.push(x, y, z);
        hand
          .copy(pigment)
          .multiplyScalar(0.91 + sin(z * 0.38 + x * 0.51) * 0.089);
        color.push(hand.r, hand.g, hand.b);
        if (i < cols && j < rows) {
          const a = start + j * (cols + 1) + i,
            b = a + cols + 1;
          idx.push(a, b, a + 1, a + 1, b, b + 1);
        }
      }
    }
  }
  for (const side of [-1, 1]) {
    sheet(50, 7, (i, j) => {
      const z = center - 75 + 3 * j;
      const lump = crest(z, side);
      const [x, h, tint] = [
        [48.1, ground(side * 48.1, z) - 1.07, grass],
        [52.5, level(z) + 0.27 * lump - 0.34, grass],
        [56 + 0.9 * sin(z * 0.14), level(z) + lump * 0.72, moss],
        [62 + 1.8 * cos(z * 0.18), level(z) + lump, chalk],
        [69 + 2.1 * cos(z * 0.18), level(z) + lump * 0.79 - 2.9, shale],
        [78 + 2.4 * sin(z * 0.13), level(z) + lump * 0.48 - 7.5, moss],
        [99, level(z) - 15.4 + lump * 0.21, moss],
        [125, level(z) - 25, shale],
      ][i];
      return [x * side, h, z, tint];
    });
  }
  // The route sits in a valley. Looking down past a bridge finds ground,
  // rather than the background sky below its lip.
  sheet(30, 12, (i, j) => {
    const z = center - 75 + 5 * j,
      x = (i - 6) * 10;
    return [
      x,
      level(z) - 8 - (1 - abs(x) / 100) * 11 - 2 * cos(x * 0.12 + z * 0.09),
      z,
      moss,
    ];
  });
  if (zone === 0 || zone === 5) {
    const side = zone === 0 ? 1 : -1;
    sheet(11, 32, (i, j) => {
      const x = (i - 16) * 4,
        edge = center + side * 54.2;
      const z = edge + j * 4 * side;
      const band = [0, 1.8, 2.3, 4.4, 5.3, 6.9, 5.3, 3.7, 0.9, -4, -8, -13][j];
      const y =
        ground(x, edge) -
        0.7 +
        band +
        Math.min(1, j * 0.18) * (1.9 * sin(x * 0.27) + cos(x * 0.38 + z));
      return [x, y, z, j === 0 ? grass : j < 6 ? moss : shale];
    });
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(position, 3));
  geometry.setAttribute("color", new T.Float32BufferAttribute(color, 3));
  geometry.setIndex(idx);
  geometry.computeVertexNormals();
  const mesh = new T.Mesh(geometry, material);
  mesh.castShadow = false;
  return mesh;
}
