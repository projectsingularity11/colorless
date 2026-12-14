import * as T from "three";
import { ground } from "./world";
// A folded note follows the air current toward the next stop.
export function guide(scene) {
  const letter = new T.Group(),
    paper = new T.MeshStandardMaterial({ color: 0xfff5d7, side: T.DoubleSide });
  const dot = new T.Mesh(
    new T.SphereGeometry(0.057, 9, 6),
    new T.MeshBasicMaterial({ color: 0xff4456 }),
  );
  letter.add(dot);
  const folds = [];
  for (const sign of [-1, 1]) {
    const geo = new T.BufferGeometry();
    geo.setAttribute(
      "position",
      new T.Float32BufferAttribute(
        [
          0,
          0,
          -0.64,
          sign * 0.08,
          0.12,
          0.33,
          sign * 0.5,
          0.06,
          0.48,
          0,
          -0.08,
          0.34,
        ],
        3,
      ),
    );
    geo.setIndex([0, 1, 2, 0, 3, 1]);
    geo.computeVertexNormals();
    const wing = new T.Mesh(geo, paper);
    letter.add(wing);
    folds.push(wing);
  }
  dot.position.set(0, 0.115, 0.17);
  const trail = new T.InstancedMesh(
    new T.OctahedronGeometry(0.066),
    new T.MeshBasicMaterial({ color: 0xffdf65 }),
    40,
  );
  trail.frustumCulled = false;
  scene.add(letter, trail);
  const tmp = new T.Object3D();
  let start = -10;
  return (time, p, target, active, trigger) => {
    if (trigger) start = time;
    const age = time - start;
    trail.visible = letter.visible = active && age < 4;
    if (!letter.visible) return;
    const dx = target.x - p.x,
      dz = target.z - p.z;
    const len = Math.hypot(dx, dz) || 1;
    const dist = Math.min(len, 15) * (1 - Math.exp(-age * 1.4));
    const angle = Math.atan2(-dx, -dz);
    for (let i = 0; i < 40; i++) {
      const t = age - i * 0.035,
        d = dist * Math.max(0, 1 - i / 40),
        arc = Math.sin(d * 0.33) * 1.06;
      const x = p.x + (d * dx) / len + (arc * dz) / len,
        z = p.z + (d * dz) / len - (arc * dx) / len;
      tmp.position.set(
        x,
        ground(x, z) +
          1.33 +
          Math.sin(t * 4) * 0.26 +
          Math.sin((d / 15) * Math.PI) * 1.17,
        z,
      );
      tmp.scale.setScalar(Math.min(1, 4 - age) * (1 - i / 40));
      tmp.updateMatrix();
      trail.setMatrixAt(i, tmp.matrix);
      if (!i) {
        letter.position.copy(tmp.position);
        letter.rotation.set(0.08, angle, 0.38 * Math.cos(t * 4), "YXZ");
        letter.scale.copy(tmp.scale);
      }
    }
    folds[0].rotation.z = 0.32 * Math.sin(age * 10);
    folds[1].rotation.z = -folds[0].rotation.z;
    trail.instanceMatrix.needsUpdate = true;
  };
}
