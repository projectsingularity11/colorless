import { tailor } from "./tailor";
import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { cloth } from "./textures";
import model from "./bloom.glb?url";
const fabric = cloth();
fabric.colorSpace = T.NoColorSpace;
fabric.repeat.set(3, 2);
const colors = [
  ["ffae09", "ffdc76", "106574"],
  ["fa5884", "ffb91c", "453878"],
  ["ff8109", "cbd269", "256954"],
  ["a05cb5", "d8b8ec", "862847"],
  ["ffe28a", "559bd4", "234e84"],
  ["ff92c5", "ff534c", "59417a"],
];
export async function cast() {
  const { scene } = await new GLTFLoader().loadAsync(model);
  return colors.map(([petal, face, coat], index) => {
    const actor = new T.Group(),
      parts = {};
    for (const source of scene.children) {
      const m = (parts[source.name] = source.clone());
      actor.add(m);
    }
    const { Head, Smile, Eyes, Petal, Ribbon, Left, Right, LeftArm, RightArm } =
      parts;
    actor.updateMatrixWorld(true);
    Head.attach(parts.BrowL);
    Head.attach(parts.BrowR);
    Head.attach(Eyes);
    Head.attach(Smile);
    actor.remove(Petal);
    const n = [9, 7, 10, 7, 6, 8][index];
    for (let i = 0; i < n; i++) {
      const p = Petal.clone();
      p.rotation.z = (Math.PI * 2 * i) / n + 0.04 * Math.sin(i * 7);
      p.scale.x = 9 / n;
      p.scale.y = 1 + 0.09 * Math.sin(i * 3);
      p.rotation.x = 0.14 * Math.sin(i * 4);
      Head.add(p);
      if (index) {
        const under = p.clone();
        under.rotation.z += Math.PI / n;
        under.rotation.x = -0.28;
        under.scale.multiplyScalar(0.83);
        under.position.z = -0.055;
        Head.add(under);
      }
    }
    const mats = {};
    actor.traverse((m) => {
      if (!m.isMesh) return;
      const name = m.material.name;
      const col = { petal, face, coat }[name];
      if (!mats[name]) {
        const a = (mats[name] = new T.MeshStandardMaterial({
          color: col ? "#" + col : m.material.color,
          roughness: 0.78,
          side: T.DoubleSide,
        }));
        if (!["eye", "cream", "glint", "blush"].includes(name)) a.map = fabric;
        if (name === "scarf")
          a.color.set(
            [0xcb1734, 0x17887f, 0xd95238, 0xffb438, 0xef536a, 0x3f80ba][index],
          );
        if (name === "iris")
          a.color.set(
            [0x955930, 0x673774, 0x355543, 0x7b4576, 0x26649b, 0x9b3b36][index],
          );
        if (name === "eye") a.roughness = 0.21;
        if (name === "petal" || name === "face")
          a.emissive.set(a.color).multiplyScalar(0.15);
      }
      m.material = mats[name];
    });
    // Separate the pelvis and the upper body so their counter-rotation
    // never drags the planted leg with the shoulders.
    const torso = new T.Group();
    torso.position.y = 0.465;
    actor.add(torso);
    actor.updateMatrixWorld(true);
    for (const obj of [
      parts.Body,
      parts.Cloak,
      parts.Bag,
      Head,
      LeftArm,
      RightArm,
      Ribbon,
    ])
      torso.attach(obj);
    if (index !== 0) parts.Bag.position.z += 0.15;
    if (index === 0) {
      for (const obj of Head.children.slice(-n)) Head.remove(obj);
      Head.traverse((m) => {
        if (m.isMesh && [mats.bud, mats.hem, mats.coat].includes(m.material))
          m.visible = false;
      });
      Ribbon.visible = false;
      tailor(torso, Head);
    }
    // Each leg uses two pivoted sections. Solve for the knee in the local
    // forward plane from hip and ankle targets, keeping the toe level in stance.
    const legs = [
      [Left, LeftArm, 1, parts.LeftBoot],
      [Right, RightArm, -1, parts.RightBoot],
    ];
    for (const leg of legs) {
      const shin = leg[0].clone();
      actor.add(shin);
      leg.push(shin);
    }
    const base = Head.position.y;
    let expression = 0,
      spoken = 0,
      previous = 0;
    const animate = (
      time,
      pace = 0,
      talk = false,
      air = 0,
      quiet = false,
      phase = 0,
      lean = 0,
      land = 0,
      spin = 0,
    ) => {
      const t = time + index,
        breath = Math.sin(t * 2.48);
      const ease = 1 - Math.exp(-Math.min(0.08, time - previous) * 9);
      previous = time;
      expression += (+quiet - expression) * ease;
      spoken += (+talk - spoken) * ease;
      const run = T.MathUtils.smoothstep(pace, 4.3, 9.5);
      const weight = Math.min(1, pace * 0.52) * (1 - air);
      const swing = Math.cos(phase + 0.24 + run * 0.39) * weight;
      const lift = (0.5 - 0.5 * Math.cos(phase * 2)) * weight;

      parts.Bag.position.x = -0.13 + 0.027 * swing;
      parts.Bag.rotation.z = swing * 0.106;
      parts.Bag.position.y = 0.305 + 0.037 * lift;
      parts.Bag.position.z = index === 0 ? -0.063 : 0.15;
      const hip =
        0.715 + lift * (0.038 + 0.035 * run) - land * 0.125 + 0.009 * breath;
      for (const [foot, arm, sign, boot, shin] of legs) {
        // The contact window shortens as cadence and stride length grow.
        const cycle =
          (((phase / (Math.PI * 2) + (sign < 0 ? 0.5 : 0)) % 1) + 1) % 1;
        const stance = 0.35 - 0.105 * run;
        const f = Math.max(0, (cycle - stance) / (1 - stance));
        const pickup = Math.sin(Math.PI * f) * weight;
        const stride = 2.04 + 0.195 * pace;
        const z =
          (f > 0
            ? (T.MathUtils.smootherstep(f, 0, 1) - 0.5) * stance
            : 0.5 * stance - cycle) *
          stride *
          weight;
        const ankleZ = z + 0.255 * air * sign;
        const ankleY =
          0.235 + pickup * (0.155 + 0.18 * run) + air * (0.165 + 0.08 * sign);
        const dz = ankleZ - 0.045 * sign * swing,
          dy = hip - ankleY;
        const length = Math.max(0.29, Math.hypot(dy, dz) / 2);
        const bend = Math.acos(Math.min(1, Math.hypot(dy, dz) / (2 * length)));
        const angle = -Math.atan2(dz, dy);
        foot.position.set(foot.position.x, hip, 0.045 * sign * swing);
        foot.rotation.x = angle - bend;
        shin.position.set(
          foot.position.x,
          hip - length * Math.cos(foot.rotation.x),
          foot.position.z - length * Math.sin(foot.rotation.x),
        );
        shin.rotation.x = angle + bend;
        foot.scale.y = shin.scale.y = length / 0.292;
        boot.position.y = ankleY;
        boot.position.z = ankleZ;
        boot.rotation.x = pickup * (1.16 - 1.53 * f) + air * 0.53;
        boot.rotation.z = sign * pickup * 0.105;
        arm.rotation.x =
          sign * swing * (0.69 + 0.62 * run) -
          0.16 -
          air * 0.38 -
          (talk ? 0.42 + 0.26 * Math.sin(t * 5 + sign) : 0);
        arm.rotation.z = sign * (-0.24 - 0.15 * run - 0.88 * air + spin * 1.24);
        arm.position.z = -sign * swing * 0.084;
      }
      torso.position.y = hip + 0.044 * spin;
      torso.position.x = 0.036 * swing;
      torso.rotation.set(
        0.04 + run * 0.24 + weight * 0.065 + land * 0.22,
        0.29 * swing,
        -lean * 0.22 - 0.055 * swing,
      );
      Head.position.y =
        base + 0.024 * breath + 0.039 * weight * Math.sin(phase * 2 - 0.75);
      Head.rotation.z =
        0.048 * Math.sin(t * 1.73) +
        0.074 * swing +
        expression * 0.18 +
        lean * 0.17;
      Head.rotation.x =
        expression * 0.24 + Math.sin(t * 1.2) * 0.05 - torso.rotation.x * 0.63;
      Head.rotation.y = -0.19 * swing + 0.09 * Math.sin(t * 1.34);
      Eyes.scale.y =
        0.98 - 0.93 * Math.pow(Math.max(0, Math.cos(t * 1.47)), 115);
      Eyes.position.x =
        0.016 * Math.sin(1.67 * t) +
        0.01 * Math.sin(4 * t) +
        expression * 0.021;
      Eyes.position.y = 0.06 - expression * 0.042 + 0.005 * Math.sin(3 * t);
      parts.BrowL.rotation.z =
        expression * 0.39 + 0.074 * breath + spoken * 0.15;
      parts.BrowR.rotation.z =
        -expression * 0.39 + 0.064 * breath - spoken * 0.09;
      parts.BrowL.position.y = 0.258 + spoken * 0.022 * (1 + Math.sin(8 * t));
      parts.BrowR.position.y = 0.258 + spoken * 0.025;
      Smile.scale.y = 1 - expression * 1.34 + spoken * Math.sin(t * 14) * 0.62;
      Smile.scale.x = 1 - expression * 0.19 + 0.13 * spoken;
      Smile.position.x = 0.011 * Math.sin(t * 2.11) + 0.018 * expression;
      Head.rotation.z += spoken * 0.049 * Math.sin(t * 6.4);
      Head.rotation.x += spoken * 0.043 * Math.sin(t * 9.4);
      Ribbon.rotation.z = 0.14 * Math.sin(t * 5);
      Ribbon.rotation.y = pace * 0.13 + 0.15 * Math.sin(t * 3);
    };
    return { actor, animate };
  });
}
