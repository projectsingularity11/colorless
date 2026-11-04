import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
export function mesh(
  parent: T.Object3D,
  geometry: T.BufferGeometry,
  material: T.Material | T.Material[],
  position: [number, number, number] = [0, 0, 0],
  rotation?: [number, number, number],
) {
  const object = new T.Mesh(geometry, material);
  object.position.set(...position);
  if (rotation) object.rotation.set(...rotation);
  object.castShadow = true;
  object.receiveShadow = true;
  parent.add(object);
  return object;
}
export function rounded(
  parent: T.Object3D,
  size: [number, number, number],
  material: T.Material,
  position: [number, number, number],
  radius = 0.035,
) {
  return mesh(
    parent,
    new RoundedBoxGeometry(
      ...size,
      3,
      Math.min(radius, ...size.map((n) => n / 3)),
    ),
    material,
    position,
  );
}
export function sphere(
  parent: T.Object3D,
  scale: [number, number, number],
  material: T.Material,
  position: [number, number, number],
) {
  const o = mesh(parent, new T.SphereGeometry(1, 24, 16), material, position);
  o.scale.set(...scale);
  return o;
}
export function tube(
  parent: T.Object3D,
  points: [number, number, number][],
  radius: number,
  material: T.Material,
) {
  return mesh(
    parent,
    new T.TubeGeometry(
      new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p))),
      Math.max(8, points.length * 6),
      radius,
      7,
      false,
    ),
    material,
  );
}
export function rod(
  parent: T.Object3D,
  a: T.Vector3,
  b: T.Vector3,
  r1: number,
  r2: number,
  material: T.Material,
) {
  const delta = b.clone().sub(a);
  const o = mesh(
    parent,
    new T.CylinderGeometry(r2, r1, delta.length(), 10),
    material,
  );
  o.position.copy(a).add(b).multiplyScalar(0.5);
  o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), delta.normalize());
  return o;
}
export function leafGeometry(length = 1, width = 0.3) {
  const positions: number[] = [],
    uv: number[] = [],
    indices: number[] = [];
  const rows = 12;
  for (let i = 0; i <= rows; i++) {
    const t = i / rows,
      span = Math.sin(Math.PI * t) ** 0.7 * width;
    for (let j = 0; j < 3; j++) {
      const side = j - 1;
      positions.push(
        side * span,
        t * length,
        Math.sin(t * Math.PI) * length * 0.11 - Math.abs(side) * span * 0.2,
      );
      uv.push(j / 2, t);
    }
  }
  for (let i = 0; i < rows; i++)
    for (let j = 0; j < 2; j++) {
      const a = i * 3 + j,
        b = a + 3;
      indices.push(a, a + 1, b, b, a + 1, b + 1);
    }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}
export function clothHeight(x: number, z: number, amplitude = 0.025) {
  return (
    Math.sin(x * 17 + z * 2) * Math.cos(z * 12) * amplitude +
    Math.sin(x * 5 - z * 9) * amplitude * 0.45
  );
}
export function clothGeometry(w: number, d: number, amplitude = 0.025) {
  const g = new T.PlaneGeometry(w, d, 40, 32);
  g.rotateX(-Math.PI / 2);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      z = p.getZ(i);
    p.setY(i, clothHeight(x, z, amplitude));
  }
  g.computeVertexNormals();
  return g;
}
export function mark(root: T.Object3D, id: string) {
  root.traverse((o) => {
    if ((o as T.Mesh).isMesh) o.userData.interaction = id;
  });
  return root;
}
