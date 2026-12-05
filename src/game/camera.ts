import { solidLayout } from "./layout";
import type { Scene, Story } from "./state";
import { interactables, type Interactable } from "./scenes";
export interface Vec {
  x: number;
  z: number;
}
export interface Camera extends Vec {
  yaw: number;
}
export interface Box {
  x: number;
  z: number;
  w: number;
  d: number;
}
export interface Place extends Interactable {
  z: number;
  worldX: number;
}
export const roomBounds = { minX: -6.5, maxX: 6.5, minZ: -5.5, maxZ: 6.5 };
const locations: Record<string, Vec> = {
  plant: { x: -4.8, z: -1.8 },
  notebook: { x: -1.9, z: -3.7 },
  photo: { x: 0.7, z: -4.8 },
  bag: { x: 3.6, z: -2.3 },
  door: { x: 4.7, z: -4.9 },
  fountain: { x: -4.8, z: -1.8 },
  board: { x: -2.6, z: -4.6 },
  mina: { x: 0.6, z: -1.7 },
  outside: { x: 4.9, z: -4.8 },
  tory: { x: -0.6, z: -1.7 },
  pieces: { x: 2.6, z: -1.1 },
  display: { x: 4.7, z: -3.6 },
  tree: { x: -3.8, z: -3.8 },
  home: { x: 5.2, z: -5 },
  journal: { x: -1.9, z: -3.7 },
  pack: { x: 3.6, z: -2.3 },
  window: { x: -4.8, z: -4.4 },
  bed: { x: -4.4, z: 1.6 },
  "route-mina": { x: -3.8, z: -1.2 },
  "route-tory": { x: 0.8, z: -2.3 },
  "route-iris": { x: 4, z: -2.3 },
  bench: { x: -0.4, z: -2.5 },
};
export function places(s: Story): Place[] {
  return interactables(s).map((i) => ({
    ...i,
    z: locations[i.id]?.z ?? -3,
    worldX: locations[i.id]?.x ?? 0,
  }));
}
export function spawnCamera(scene: Scene): Camera {
  if (scene === "morning") return { x: -0.15, z: 5.05, yaw: -0.17 };
  if (scene === "evening") return { x: 0.3, z: 2.65, yaw: -0.14 };
  if (scene === "hallway") return { x: 1.04, z: 3.5, yaw: -0.07 };
  return { x: 0.15, z: 3.45, yaw: -0.12 };
}
export function obstacles(scene: Scene): Box[] {
  return solidLayout(scene);
}
export function canWalk(p: Vec, scene: Scene, boxes: Box[] = obstacles(scene)) {
  const b = roomBounds;
  if (
    p.x < b.minX + 0.3 ||
    p.x > b.maxX - 0.3 ||
    p.z < b.minZ + 0.4 ||
    p.z > b.maxZ - 0.3
  )
    return false;
  return !boxes.some((o) => {
    const x = Math.max(Math.abs(p.x - o.x) - o.w / 2, 0),
      z = Math.max(Math.abs(p.z - o.z) - o.d / 2, 0);
    return x * x + z * z < 0.24 * 0.24;
  });
}
export function moveCamera(
  camera: Camera,
  dx: number,
  dz: number,
  scene: Scene,
  boxes: Box[] = obstacles(scene),
) {
  const steps = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.1));
  for (let step = 0; step < steps; step++) {
    const sx = dx / steps,
      sz = dz / steps;
    if (canWalk({ x: camera.x + sx, z: camera.z }, scene, boxes))
      camera.x += sx;
    if (canWalk({ x: camera.x, z: camera.z + sz }, scene, boxes))
      camera.z += sz;
  }
}
export function angleTo(camera: Camera, target: Vec) {
  return Math.atan2(target.x - camera.x, -(target.z - camera.z));
}
export function angleDifference(a: number, b: number) {
  return Math.atan2(Math.sin(a - b), Math.cos(a - b));
}
export function nearestPlace(story: Story, camera: Camera): Place | null {
  return (
    places(story)
      .filter(
        (p) =>
          Math.hypot(p.worldX - camera.x, p.z - camera.z) < 2.6 &&
          Math.abs(
            angleDifference(
              angleTo(camera, { x: p.worldX, z: p.z }),
              camera.yaw,
            ),
          ) < 0.85,
      )
      .sort(
        (a, b) =>
          Math.hypot(a.worldX - camera.x, a.z - camera.z) -
          Math.hypot(b.worldX - camera.x, b.z - camera.z),
      )[0] || null
  );
}
// Bounded grid A* lets point-and-click exploration respect the same collisions as keys.
export function pathTo(
  scene: Scene,
  start: Vec,
  target: Vec,
  boxes: Box[] = obstacles(scene),
): Vec[] {
  const step = 0.5;
  const snap = (p: Vec) => ({
    x: Math.round(p.x / step),
    z: Math.round(p.z / step),
  });
  const key = (p: Vec) => `${p.x},${p.z}`;
  const a = snap(start),
    b = snap(target);
  if (!canWalk({ x: b.x * step, z: b.z * step }, scene, boxes)) {
    const candidates: Vec[] = [];
    for (let dx = -2; dx <= 2; dx++)
      for (let dz = -2; dz <= 2; dz++) {
        const n = { x: b.x + dx, z: b.z + dz };
        if (canWalk({ x: n.x * step, z: n.z * step }, scene, boxes))
          candidates.push(n);
      }
    candidates.sort(
      (p, q) =>
        Math.hypot(p.x * step - target.x, p.z * step - target.z) -
        Math.hypot(q.x * step - target.x, q.z * step - target.z),
    );
    if (!candidates.length) return [];
    b.x = candidates[0].x;
    b.z = candidates[0].z;
  }
  const open = [a],
    from = new Map<string, Vec>(),
    g = new Map([[key(a), 0]]);
  const seen = new Set<string>();
  let found: Vec | null = null;
  for (let i = 0; open.length && i < 2000; i++) {
    open.sort(
      (p, q) =>
        g.get(key(p))! +
        Math.hypot(p.x - b.x, p.z - b.z) -
        (g.get(key(q))! + Math.hypot(q.x - b.x, q.z - b.z)),
    );
    const p = open.shift()!;
    if (Math.hypot(p.x - b.x, p.z - b.z) < 0.1) {
      found = p;
      break;
    }
    seen.add(key(p));
    for (const [dx, dz] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const n = { x: p.x + dx, z: p.z + dz },
        k = key(n);
      if (
        seen.has(k) ||
        !canWalk({ x: n.x * step, z: n.z * step }, scene, boxes)
      )
        continue;
      const cost = g.get(key(p))! + 1;
      if (cost < (g.get(k) ?? Infinity)) {
        g.set(k, cost);
        from.set(k, p);
        if (!open.some((o) => key(o) === k)) open.push(n);
      }
    }
  }
  if (!found) return [];
  const path: Vec[] = [];
  while (key(found) !== key(a)) {
    path.unshift({ x: found.x * step, z: found.z * step });
    const previous = from.get(key(found));
    if (!previous) break;
    found = previous;
  }
  const smooth: Vec[] = [];
  let origin = start,
    index = 0;
  while (index < path.length) {
    let far = index;
    for (let next = index + 1; next < path.length; next++) {
      const target = path[next],
        distance = Math.hypot(target.x - origin.x, target.z - origin.z),
        count = Math.max(1, Math.ceil(distance / 0.1));
      let clear = true;
      for (let n = 1; n <= count; n++) {
        if (
          !canWalk(
            {
              x: origin.x + ((target.x - origin.x) * n) / count,
              z: origin.z + ((target.z - origin.z) * n) / count,
            },
            scene,
            boxes,
          )
        ) {
          clear = false;
          break;
        }
      }
      if (clear) far = next;
      else break;
    }
    smooth.push(path[far]);
    origin = path[far];
    index = far + 1;
  }
  return smooth;
}
export function approachPoint(
  p: Place,
  scene: Scene,
  boxes: Box[] = obstacles(scene),
): Vec {
  for (const angle of [0, 0.6, -0.6, 1.2, -1.2, 1.8, -1.8, Math.PI]) {
    const point = {
      x: p.worldX + Math.sin(angle) * 1.7,
      z: p.z + Math.cos(angle) * 1.7,
    };
    if (canWalk(point, scene, boxes)) return point;
  }
  return { x: p.worldX, z: p.z + 1.7 };
}
