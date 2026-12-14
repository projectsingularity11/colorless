import * as T from "three";
export const wind = { value: 0 },
  steps = { value: Array.from({ length: 5 }, () => new T.Vector3(0, 0, -20)) },
  pulse = { value: new T.Vector3(0, 0, -20) };
const footprintBounds = { value: new T.Vector4() };
let at = 0;
export function updateBend(time) {
  wind.value = time;
  const bounds = footprintBounds.value;
  bounds.set(1e4, 1e4, -1e4, -1e4);
  for (const { x, y, z: landedAt } of steps.value) {
    if (time - landedAt >= 1 / 1.65) continue;
    // The shader's footstep kernel ends at sqrt(.92) meters.
    bounds.x = Math.min(bounds.x, x - 1);
    bounds.y = Math.min(bounds.y, y - 1);
    bounds.z = Math.max(bounds.z, x + 1);
    bounds.w = Math.max(bounds.w, y + 1);
  }
}
export function step(p, phase, a, time) {
  const offset = Math.cos(phase) * 0.2;
  steps.value[at++ % 5].set(
    p.x + Math.cos(a) * offset,
    p.z - Math.sin(a) * offset,
    time,
  );
}
export function bend(s) {
  Object.assign(s.uniforms, { wind, steps, pulse, footprintBounds });
  s.vertexShader =
    `
 uniform float wind;
 uniform vec3 steps[5],pulse;
 uniform vec4 footprintBounds;
 vec2 flexAt(vec2 q){
   vec2 result=vec2(0.);
   if(all(greaterThanEqual(q,footprintBounds.xy)) &&
      all(lessThanEqual(q,footprintBounds.zw))){
     for(int i=0;i<5;i++){
       vec2 d=q-steps[i].xy;
       float life=clamp(1.-(wind-steps[i].z)*1.65,0.,1.);
       result+=d*(1.-smoothstep(0.,.92,dot(d,d)))*life*life*2.;
     }
   }
   float age=wind-pulse.z, gain=1.-age*.74;
   if(gain>0.){
     vec2 d=q-pulse.xy;
     float radius=age*6.+1.05;
     if(dot(d,d)<radius*radius){
       float dist=length(d);
       float ring=1.-smoothstep(.05,1.05,abs(dist-age*6.));
       result+=d/max(1.,dist)*ring*gain;
     }
   }
   return result;
 }
 ` + s.vertexShader;
}
export function blossoms(stem = false) {
  const mat = new T.MeshLambertMaterial({ side: T.DoubleSide });
  mat.customProgramCacheKey = () => (stem ? "stem" : "bloom");
  mat.onBeforeCompile = (s) => {
    bend(s);
    s.vertexShader = s.vertexShader.replace(
      "#include <begin_vertex>",
      `
  vec3 transformed=position;
  vec2 q=instanceMatrix[3].xz;
  vec2 breeze=vec2(.061*sin(q.x*.68+q.y*.49-wind*2.),.031*cos(q.y+wind));
  vec2 lean=breeze+.38*flexAt(q);
  vec2 shift=lean*${stem ? "(.5+.5*position.y)" : "1."};
  transformed+=vec3(dot(instanceMatrix[0].xz,shift)/dot(instanceMatrix[0].xyz,instanceMatrix[0].xyz),dot(instanceMatrix[1].xz,shift)/dot(instanceMatrix[1].xyz,instanceMatrix[1].xyz),dot(instanceMatrix[2].xz,shift)/dot(instanceMatrix[2].xyz,instanceMatrix[2].xyz));
  `,
    );
  };
  return mat;
}
export function songbuds(scene, ground) {
  const { sin, cos, PI } = Math,
    locations = [];
  const petal = new T.SphereGeometry(1, 10, 8),
    dummy = new T.Object3D();
  const field = new T.InstancedMesh(
    petal,
    new T.MeshStandardMaterial({ roughness: 0.45 }),
    18 * 12,
  );
  const sparks = new T.InstancedMesh(petal, new T.MeshBasicMaterial(), 48);
  field.frustumCulled = sparks.frustumCulled = false;
  scene.add(field, sparks);
  for (let i = 0; i < 6; i++)
    for (const [x, z] of [
      [5, 32],
      [-9, -4],
      [8, -35],
    ])
      locations.push(new T.Vector3(x, ground(x, z - i * 150), z - i * 150));
  const nearBud = (p, list) =>
    locations.some((q, i) => !list.includes(i) && q.distanceTo(p) < 4.7);
  let start = -5,
    origin = new T.Vector3(),
    open = Array(18).fill(0);
  const bloom = (p, time, list) => {
    origin.copy(p);
    start = time;
    pulse.value.set(p.x, p.z, time);
    const id = locations.findIndex(
      (q, i) => !list.includes(i) && q.distanceTo(p) < 4.7,
    );
    if (id >= 0) list.push(id);
    return id >= 0;
  };
  const tint = new T.Color();
  function animate(time, p, list, dt) {
    let n = 0;
    locations.forEach((q, i) => {
      if (Math.abs(p.z - q.z) > 110) return;
      open[i] +=
        ((list.includes(i) ? 1 : 0) - open[i]) * (1 - Math.exp(-dt * 5));
      const h = open[i],
        y = q.y + 1 + 0.08 * sin(3 * time + i);
      function put(x, y, z, w, l, d, a, b, c) {
        dummy.position.set(x, y, z);
        dummy.scale.set(w, l, d);
        dummy.rotation.set(a, b, 0, "YXZ");
        dummy.updateMatrix();
        field.setMatrixAt(n, dummy.matrix);
        field.setColorAt(n++, tint.set(c));
      }
      put(
        q.x,
        (y + q.y) / 2,
        q.z,
        0.049,
        (y - q.y) * 0.5,
        0.049,
        0,
        0,
        0x277a4d,
      );
      put(q.x, y + 0.1, q.z, 0.215, 0.165, 0.215, 0, 0, 0xffac1a);
      for (let j = 0; j < 10; j++) {
        const a = (j * PI) / 5 + time * 0.3,
          r = 0.17 + 0.23 * h;
        put(
          q.x + sin(a) * r,
          y + 0.22 - 0.19 * h,
          q.z + cos(a) * r,
          0.14,
          0.37,
          0.09,
          0.03 + 1.63 * h,
          a,
          h > 0.4 ? 0xff7081 : 0xfffdee,
        );
      }
    });
    field.count = n;
    field.instanceMatrix.needsUpdate = field.instanceColor.needsUpdate = true;
    const age = time - start;
    sparks.visible = age < 1.16;
    if (!sparks.visible) return;
    for (let i = 0; i < 48; i++) {
      const a = i * 2.4 + 2.8 * age,
        r = 0.28 + age * (2 + (4 * (i % 7)) / 6);
      dummy.position.set(
        origin.x + r * sin(a),
        origin.y + 0.33 + sin(age * 2.68) * (0.6 + (i % 5) * 0.4),
        origin.z + r * cos(a),
      );
      dummy.scale
        .set(0.066, 0.156, 0.032)
        .multiplyScalar(Math.max(0, 1 - age * 0.86));
      dummy.rotation.set(i + age * 6, a, age * 4);
      dummy.updateMatrix();
      sparks.setMatrixAt(i, dummy.matrix);
      sparks.setColorAt(i, tint.set([0xffb00a, 0xffedf4, 0xff536e][i % 3]));
    }
    sparks.instanceMatrix.needsUpdate = sparks.instanceColor.needsUpdate = true;
  }
  return { nearBud, bloom, animate, step };
}
