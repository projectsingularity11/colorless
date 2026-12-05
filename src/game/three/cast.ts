import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { clone } from "three/addons/utils/SkeletonUtils.js";
import type { CharacterName } from "../art";
import { flower } from "./flora";
import type { Materials } from "./materials";

interface Joint {
  source: T.Object3D;
  rest: T.Quaternion;
  target: T.Object3D;
}
export interface ActorModel {
  root: T.Group;
  alive: boolean;
  head: T.Group;
  mixer?: T.AnimationMixer;
  idle?: T.AnimationAction;
  joints: Joint[];
  hasModel: boolean;
}

const loader = new GLTFLoader();
let source: ReturnType<GLTFLoader["loadAsync"]> | undefined;
const scale: Record<CharacterName, number> = {
  Sonya: 0.85, Mina: 0.82, Tory: 0.89, "Ms. Iris": 0.96, Poppy: 0.79, Blue: 0.85,
};
const rotation = new T.Quaternion();
const angle = new T.Euler();

export function actor(name: CharacterName, yaw: number, m: Materials, floor: number): ActorModel {
  const model = flower(name, m);
  model.root.scale.setScalar(scale[name]);
  model.root.rotation.y = yaw;
  model.root.updateMatrixWorld(true);
  const foot = new T.Box3().setFromObject(model.root, true).min.y;
  model.root.position.y = floor - foot;
  const person: ActorModel = {
    root: model.root, head: model.head, alive: true, joints: [], hasModel: true,
  };

  // The licensed skeleton supplies motion only. The flower's silhouette and planted
  // feet are independent of the donor's mesh, hip translation and foot tracks.
  source ??= loader.loadAsync("/vendor/cast/woman.glb").catch((error) => {
    source = undefined;
    throw error;
  });
  void source.then(({ scene, animations }) => {
    if (!person.alive) return;
    const rig = clone(scene);
    const standing = animations.find(({ name }) => name.endsWith("_Standing"));
    if (!standing) return;
    const mixer = new T.AnimationMixer(rig);
    const idle = mixer.clipAction(standing);
    idle.play();
    mixer.update(0);
    const mappings: [string, T.Object3D][] = [
      ["Head", model.head], ["UpperArm.L", model.arms[0]], ["UpperArm.R", model.arms[1]],
    ];
    for (const [name, target] of mappings) {
      const bone = rig.getObjectByName(name);
      if (bone) person.joints.push({ source: bone, rest: bone.quaternion.clone().invert(), target });
    }
    person.mixer = mixer;
    person.idle = idle;
    mixer.update((name.charCodeAt(0) % 13) * 0.053);
  }).catch(() => { /* The authored standing pose also works without the motion asset. */ });
  return person;
}

export function animateActor(
  person: ActorModel, dt: number, reduced: boolean, speaking: boolean, listener: T.Vector3,
) {
  const { head, root } = person;
  if (!reduced) person.mixer?.update(Math.min(dt, 0.05));
  const relative = Math.atan2(listener.x - root.position.x, listener.z - root.position.z) - root.rotation.y;
  const look = speaking && !reduced
    ? T.MathUtils.clamp(Math.atan2(Math.sin(relative), Math.cos(relative)), -0.46, 0.46)
    : 0;
  const blend = 1 - Math.exp(-5 * dt);
  head.rotation.y = reduced ? 0 : T.MathUtils.lerp(head.rotation.y, look, blend);
  for (const joint of person.joints) {
    angle.setFromQuaternion(rotation.multiplyQuaternions(joint.rest, joint.source.quaternion));
    const amount = joint.target === head ? 0.55 : 0.35;
    const tilt = (value: number) => reduced ? 0 : T.MathUtils.clamp(value * amount, -0.18, 0.18);
    joint.target.rotation.x = tilt(angle.x);
    joint.target.rotation.z = tilt(angle.z);
  }
}

export function releaseActor(person: ActorModel) {
  person.alive = false;
  person.mixer?.stopAllAction();
  if (person.mixer) person.mixer.uncacheRoot(person.mixer.getRoot());
}
