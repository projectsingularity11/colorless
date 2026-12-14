import { limit, ground, landscape, center, district } from "./terrain.js";

const { abs, hypot, min, max, sqrt } = Math;
export const north = -798;
export const south = 47;
const inset = 0.06;
const edge = (z) => limit(z) - inset;
const inside = (x, z) => z >= north && z <= south && abs(x) <= edge(z);
const skin = 0.004;

// Project onto the tangent only after the leading displacement reaches
// contact. Clamping X to the width at the requested Z teleported Sonya
// diagonally on every frame at the mouths of the bridges.
export function walk(px, pz, dx, dz, height, blocks, friend) {
  let x = px,
    z = pz;
  // Checkpoint positions can be inside a new rounded corner after an update.
  if (!inside(x, z)) {
    z = min(south - skin, max(north + skin, z));
    x = min(edge(z) - skin, max(-edge(z) + skin, x));
  }
  const range = hypot(dx, dz) + 0.2;
  if (range <= 0.2) return { x, z };
  const candidates = blocks.filter(
    ([a, b, r, h]) =>
      (h === undefined || h >= height) &&
      abs(a - x) < r + range &&
      abs(b - z) < r + range,
  );
  if (
    friend &&
    abs(friend.x - x) < 1.04 + range &&
    abs(friend.z - z) < 1.04 + range
  )
    candidates.push([friend.x, friend.z, 1.04]);

  for (let pass = 0; pass < 4 && dx * dx + dz * dz > 1e-10; pass++) {
    let hit = 1,
      nx = 0,
      nz = 0;
    const horizontal = dx * dx + dz * dz;
    for (const [cx, cz, radius] of candidates) {
      const ux = x - cx,
        uz = z - cz;
      const dot = ux * dx + uz * dz;
      // Allow motion out of a prop if a jump landed inside its radius.
      if (dot >= 0) continue;
      const radial = ux * ux + uz * uz - radius * radius;
      const det = dot * dot - horizontal * radial;
      if (det < 0) continue;
      const entry = max(0, (-dot - sqrt(det)) / horizontal);
      if (entry >= hit) continue;
      const vx = ux + dx * entry,
        vz = uz + dz * entry;
      const len = hypot(vx, vz);
      if (len < 1e-8) continue;
      hit = entry;
      nx = vx / len;
      nz = vz / len;
    }

    // Use bisection for the first crossing of the smooth map envelope.
    // Sampling this short sweep also catches tangent crossings at corners.
    let prev = 0;
    for (let j = 1; j <= 4; j++) {
      const t = (hit * j) / 4;
      if (!inside(x + dx * t, z + dz * t)) {
        let a = prev,
          b = t;
        for (let n = 0; n < 17; n++) {
          const m = (a + b) * 0.5;
          if (inside(x + dx * m, z + dz * m)) a = m;
          else b = m;
        }
        const tx = x + dx * b,
          tz = z + dz * b;
        if (tz < north || tz > south) {
          nx = 0;
          nz = tz < north ? 1 : -1;
        } else {
          const slope = (edge(tz + 0.02) - edge(tz - 0.02)) / 0.04;
          const len = hypot(1, slope);
          nx = tx < 0 ? 1 / len : -1 / len;
          nz = slope / len;
        }
        hit = a;
        break;
      }
      prev = t;
    }
    const reach = max(0, hit - (hit < 1 ? skin / sqrt(horizontal) : 0));
    x += dx * reach;
    z += dz * reach;
    if (hit >= 1) break;
    const into = min(0, dx * nx + dz * nz);
    dx = (dx - nx * into) * (1 - hit);
    dz = (dz - nz * into) * (1 - hit);
  }
  return { x, z };
}

export function visibleGround(x, z) {
  const terrain = landscape(x, z);
  if (
    abs(x) <= 5.58 &&
    z < -55 &&
    z > -695 &&
    abs(z - center(district(z))) >= 55
  ) {
    return max(
      terrain,
      ground(0, z) + (abs(abs(x) - 5.23) < 0.18 ? 1.36 : 0.015),
    );
  }
  // Include the top of the low border wall in camera clearance.
  if (
    (abs(z - north) < 0.26 || abs(z - south) < 0.26) &&
    abs(x) < limit(z) + 0.44
  )
    return terrain + 0.9;
  if (
    z >= north &&
    z <= south &&
    abs(z - center(district(z))) <= 55 &&
    abs(abs(x) - (limit(z) + 0.21)) < 0.29
  )
    return max(terrain, landscape(x, z) + 0.68);
  return terrain;
}

// Sweep the camera toward the world surface that is actually drawn, rather
// than ground()'s invisible locomotion plane out in the valleys.
export function clearSight(a, b, surface = visibleGround) {
  const dx = b.x - a.x,
    dy = b.y - a.y,
    dz = b.z - a.z;
  const length = hypot(dx, dy, dz);
  if (length <= 0.01) return 1;
  const steps = max(6, Math.ceil(length / 0.24));
  for (let j = 1; j <= steps; j++) {
    const t = j / steps;
    const x = a.x + dx * t,
      z = a.z + dz * t;
    if (a.y + dy * t < surface(x, z) + 0.32) {
      let low = (j - 1) / steps,
        high = t;
      for (let k = 0; k < 6; k++) {
        const m = (low + high) * 0.5;
        if (a.y + dy * m >= surface(a.x + dx * m, a.z + dz * m) + 0.32) low = m;
        else high = m;
      }
      return low;
    }
  }
  return 1;
}
