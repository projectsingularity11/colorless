import * as T from "three";

const { abs, cos, sin, exp } = Math;
const { clamp, smoothstep, lerp } = T.MathUtils;
export const center = (i) => -i * 150;
export const district = (z) => clamp(Math.round(-z / 150), 0, 5);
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
  const t = clamp((55 - d) / 18.05, 0, 1),
    round = 0.12;
  const ease = (u) => (u * u) / (2 * round * (1 - round));
  const open =
    t < round
      ? ease(t)
      : t > 1 - round
        ? 1 - ease(1 - t)
        : (t - round * 0.5) / (1 - round);
  return 4.69 + 43.31 * open;
}

export const green = [
  0x79b75a, 0x98ba46, 0x559980, 0x429680, 0xc69a4a, 0x67a67a,
];
export const pathAt = (z, i) => {
  const u = z - center(i);
  return 6 * sin(u * 0.07 + i) * cos((u * Math.PI) / 110);
};

// One continuous landform, including the bottom of the valleys. The collision
// profile is unchanged: only the visible ground leaves it outside the path,
// and below bridges that have their own deck.
export function landscape(x, z) {
  const a = abs(x),
    side = x < 0 ? -1 : 1,
    d = abs(z - center(district(z))),
    datum = (-14 * z) / 150,
    valley =
      datum -
      17 +
      1.8 * sin(z * 0.061 + x * 0.068) +
      1.3 * cos(x * 0.22 - z * 0.13);
  const capDistance = Math.max(z - 55, -805 - z, 0);
  const endHills =
    capDistance <= 0
      ? 0
      : smoothstep(capDistance, 0, 32) *
        (1 - smoothstep(a, 110, 230)) *
        (29 *
          exp(-((capDistance - 52 - 9 * sin(x * 0.064)) ** 2) / 620) *
          (0.76 + 0.23 * sin(x * 0.081) + 0.11 * cos(x * 0.28)) +
          35 *
            exp(-((capDistance - 91 + 12 * cos(x * 0.043)) ** 2) / 740) *
            (0.83 + 0.17 * cos(x * 0.09)));
  const leaveWard = Math.max(
    smoothstep(d, 55, 63),
    smoothstep(d, 48, 61) * smoothstep(a, limit(z) + 0.45, limit(z) + 15.5),
  );
  const inner = lerp(ground(x, z) - 0.032, valley + endHills, leaveWard);
  if (a <= 48.5) return inner;

  const shoulder = 71 + 5 * sin(z * 0.046 + side) + 2.4 * cos(z * 0.119);
  const alpine = 122 + 13 * cos(z * 0.024 + side * 1.9);
  const ridge = (peak, width) => exp(-((a - peak) ** 2) / width ** 2);
  const nearHeight =
    15.3 +
    4.6 * sin(z * 0.116 + side * 1.9) +
    2.4 * sin(z * 0.23 + side) +
    0.8 * cos(z * 0.88);
  const farHeight =
    14 + 7.4 * sin(z * 0.061 - side * 0.52) + 5 * cos(z * 0.114);
  const slip = ridge(shoulder, 21) * nearHeight + ridge(alpine, 38) * farHeight;
  const brokenStone =
    sin(x * 0.47 + z * 0.13) * sin(z * 0.31) * 0.78 * smoothstep(a, 53, 75);
  const outer =
    valley + slip + endHills + brokenStone - smoothstep(a, 168, 330) * 26;
  return lerp(inner, outer, smoothstep(a, 48.5, 62.5));
}

const moss = new T.Color(0x658451),
  dryMoss = new T.Color(0xa0a475),
  slate = new T.Color(0x6a7686),
  limestone = new T.Color(0xa1a18a),
  path = new T.Color(0xdbb682);
const wardColors = green.map((color) => new T.Color(color));
const pitch = 0.95;
// Add resolution around the route and in rocky profiles, not in the distance.
const xs = [
  0,
  ...Array.from({ length: 52 }, (_, i) => (i + 1) * pitch),
  51.5,
  54.5,
  58,
  61,
  64,
  67,
  70,
  73,
  76,
  79,
  83,
  89,
  97,
  105,
  113,
  126,
  140,
  156,
  179,
  212,
  253,
  305,
  385,
];
const columns = xs
  .slice(1)
  .reverse()
  .map((x) => -x)
  .concat(xs);

// Extra rows beyond the beginning and end make the enclosure read as a
// valley, not an island floating in front of a sky-painted screen.
export function interval(i) {
  return [center(i) - (i === 5 ? 162 : 75), center(i) + (i === 0 ? 162 : 75)];
}

export function terrainGeometry(i, stops = [], distant = false) {
  const [start, end] = interval(i),
    Z = center(i);
  const rowsAt = [start];
  // Exact rows at the two landings and terrace caps prevent interpolation
  // from cutting a narrow slot between walkable ground and deck.
  const cuts = [Z - 55, Z + 55, end];
  for (const cut of cuts) {
    const from = rowsAt.at(-1),
      count = Math.ceil((cut - from) / (distant ? 4.2 : pitch));
    for (let n = 1; n <= count; n++) rowsAt.push(lerp(from, cut, n / count));
  }
  const rows = rowsAt.length - 1,
    cols = columns.length;
  const vertices = new Float32Array((rows + 1) * cols * 3),
    normals = new Float32Array(vertices.length),
    colors = new Float32Array(vertices.length),
    uvs = new Float32Array((rows + 1) * cols * 2),
    indices = new Uint32Array(rows * (cols - 1) * 6);
  const pigment = new T.Color(),
    rock = new T.Color(),
    n = new T.Vector3();
  let k = 0,
    t = 0;
  for (let row = 0; row <= rows; row++) {
    const z = rowsAt[row],
      ward = district(z),
      d = abs(z - center(ward)),
      way = pathAt(z, ward);
    const toNearbyStop = stops.filter(([_, b]) => abs(b - z) < 2.4);
    const wardWeight = 1 - smoothstep(d, 39, 64);
    for (let col = 0; col < cols; col++, k++) {
      const x = columns[col],
        a = abs(x),
        y = landscape(x, z);
      const nx = landscape(x - 0.45, z) - landscape(x + 0.45, z),
        nz = landscape(x, z - 0.45) - landscape(x, z + 0.45);
      n.set(nx, 0.9, nz).normalize();
      n.toArray(normals, k * 3);
      vertices[k * 3] = x;
      vertices[k * 3 + 1] = y;
      vertices[k * 3 + 2] = z;
      uvs[k * 2] = x / 100;
      uvs[k * 2 + 1] = -z / 110;

      const patch =
        0.5 +
        0.27 * sin(z * 0.085 + x * 0.19) +
        0.23 * cos(x * 0.55 - z * 0.38);
      const outcrop = (1 - n.y) * 1.27 + smoothstep(a, 94, 244) * 0.36;
      pigment
        .copy(moss)
        .lerp(wardColors[ward], wardWeight * (1 - smoothstep(a, 46, 65)));
      pigment.lerp(dryMoss, patch * (0.24 + 0.28 * smoothstep(a, 46, 62)));
      rock.copy(limestone).lerp(slate, patch);
      const seams = 0.88 + 0.1 * sin(y * 1.12 - z * 0.18 + x * 0.12);
      pigment.lerp(rock, clamp(outcrop * seams, 0, 0.86));
      if (a < 49 && d < 56) {
        const shoulder = abs(x - way) + 0.11 * sin(z * 5.57 + x * 2);
        const track = 1 - smoothstep(shoulder, 1.96, 2.49);
        const spur = toNearbyStop.some(
          ([u, v]) =>
            (x - u) ** 2 + (z - v) ** 2 < 5.76 ||
            (abs(z - v) < 1.36 && (x - u) * (x - way) <= 0),
        )
          ? 0.94
          : 0;
        pigment.lerp(path, Math.max(track, spur));
      }
      pigment.multiplyScalar(0.93 + patch * 0.105).toArray(colors, k * 3);
      if (col + 1 < cols && row < rows) {
        const b = k + cols;
        indices[t++] = k;
        indices[t++] = b;
        indices[t++] = k + 1;
        indices[t++] = k + 1;
        indices[t++] = b;
        indices[t++] = b + 1;
      }
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.BufferAttribute(vertices, 3));
  g.setAttribute("normal", new T.BufferAttribute(normals, 3));
  g.setAttribute("uv", new T.BufferAttribute(uvs, 2));
  g.setAttribute("color", new T.BufferAttribute(colors, 3));
  g.setIndex(new T.BufferAttribute(indices, 1));
  return g;
}
