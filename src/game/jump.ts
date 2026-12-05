import { moveCamera, type Camera } from "./camera";
import type { Solid } from "./layout";
import type { Scene } from "./state";

export const roofSteps = [
  { x: 2.45, z: 0.53, w: 1.06, d: 0.77, top: 0.23 },
  { x: 2.45, z: -0.27, w: 1.06, d: 0.79, top: 0.46 },
  { x: 2.45, z: -1.06, w: 1.06, d: 0.73, top: 0.69 },
] satisfies Solid[];
export const canJump = (scene: Scene) => scene === "garden" || scene === "tomorrow";

export function spawnJump() {
  return { height: 0, velocity: 0, grounded: true, coyote: 0, consumed: -Infinity };
}
export type Jump = ReturnType<typeof spawnJump>;

export function moveOnRoof(
  jump: Jump, camera: Camera, dx: number, dz: number, dt: number, scene: Scene,
  solids: Solid[], request: number, now: number,
) {
  const steps = Math.max(1, Math.ceil(dt * 100));
  const slice = dt / steps;
  for (let i = 0; i < steps; i++) {
    if (jump.grounded) jump.coyote = 0.1;
    else jump.coyote = Math.max(0, jump.coyote - slice);
    if (request > jump.consumed && now - request <= 0.14 && jump.coyote > 0) {
      jump.consumed = request;
      jump.velocity = 3.25;
      jump.grounded = false;
      jump.coyote = 0;
    }
    const old = jump.height;
    const next = old + jump.velocity * slice - 4.9 * slice * slice;
    jump.velocity -= 9.8 * slice;
    const clear = solids.filter((solid) => solid.top === undefined || solid.top > Math.max(old, next) + 0.001);
    moveCamera(camera, dx / steps, dz / steps, scene, clear);
    let floor = 0;
    for (const solid of solids) {
      if (
        solid.top !== undefined && old >= solid.top - 0.001 &&
        Math.abs(camera.x - solid.x) <= solid.w / 2 &&
        Math.abs(camera.z - solid.z) <= solid.d / 2
      ) floor = Math.max(floor, solid.top);
    }
    jump.grounded = jump.velocity <= 0 && next <= floor;
    jump.height = jump.grounded ? floor : next;
    if (jump.grounded) jump.velocity = 0;
  }
}
