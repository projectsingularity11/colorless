import * as T from "three";
import { GLTFLoader, type GLTF } from "three/addons/loaders/GLTFLoader.js";
import { clone } from "three/addons/utils/SkeletonUtils.js";
import type { CharacterName } from "../art";

export interface ActorModel {
  root: T.Group;
  alive: boolean;
  baseYaw: number;
  mixer?: T.AnimationMixer;
  action?: T.AnimationAction;
  stand?: T.AnimationAction;
  idle?: T.AnimationAction;
  head?: T.Object3D;
  hasModel: boolean;
}

const loader = new GLTFLoader();
const assets = new Map<string, Promise<GLTF>>();
const roster: Record<CharacterName, {file:string; height:number; top:string; bottom:string}> = {
  Sonya: {file:"woman",height:1.64,top:"#bc9455",bottom:"#4f514b"},
  Mina: {file:"woman",height:1.64,top:"#a46173",bottom:"#282e3b"},
  Tory: {file:"hoodie",height:1.72,top:"#9a694c",bottom:"#4b544f"},
  "Ms. Iris": {file:"dress",height:1.76,top:"#55516d",bottom:"#3d4657"},
  Poppy: {file:"woman",height:1.67,top:"#a87840",bottom:"#595249"},
  Blue: {file:"man",height:1.74,top:"#477083",bottom:"#383147"},
};

function getAsset(file: string) {
  if (!assets.has(file)) {
    assets.set(file, loader.loadAsync(`/vendor/cast/${file}.glb`).catch((error) => {
      assets.delete(file);
      throw error;
    }));
  }
  return assets.get(file)!;
}
export function warmCastAssets() {
  return Promise.allSettled([...new Set(Object.values(roster).map(({file})=>file))].map(getAsset));
}

export function actor(name: CharacterName, yaw: number): ActorModel {
  const root = new T.Group();
  root.name = `modeled-${name}`;
  root.rotation.y = yaw;
  // An invisible, near-body interaction volume keeps focus stable while the rig animates.
  const hit = new T.Mesh(new T.BoxGeometry(0.73,1.7,0.58),new T.MeshBasicMaterial({
    transparent:true, opacity:0, depthWrite:false, colorWrite:false,
  }));
  hit.position.y=0.88;
  hit.userData.actorHit=true;
  root.add(hit);
  const person: ActorModel = {root, alive:true, baseYaw:yaw, hasModel:false};
  const role=roster[name];
  const load = getAsset(role.file).catch(() => getAsset(role.file==="hoodie" ? "man" : "woman"));
  load.then(({ scene, animations }) => {
    if (!person.alive) return;
    const puppet=new T.Group();
    const model=clone(scene);
    const materialCopies = new Map<T.Material,T.Material>();
    // GPU geometry belongs to the cached source; only each actor's custom garment material is cloned.
    model.traverse((node) => {
      if ((node as T.Mesh).isMesh) {
        const mesh=node as T.Mesh;
        mesh.geometry=mesh.geometry.clone();
        mesh.castShadow=true;
        mesh.receiveShadow=true;
        mesh.frustumCulled=false;
        function material(source: T.Material) {
          const old=materialCopies.get(source);
          if(old) return old;
          const next=source.clone();
          next.userData.externalCast=true;
          const mat=next as T.MeshStandardMaterial;
          if(mat.isMeshStandardMaterial){
            if (/shirt|hoodie|dress|torso|sweater/i.test(mat.name)) mat.color.set(role.top);
            if (/pants|trouser/i.test(mat.name)) mat.color.set(role.bottom);
            mat.roughness = Math.max(0.72, mat.roughness);
          }
          materialCopies.set(source,next);
          return next;
        }
        mesh.material=Array.isArray(mesh.material)?mesh.material.map(material):material(mesh.material);
      }
    });
    const mixer = new T.AnimationMixer(model);
    const standing=animations.find(a=>/(^|[_|])(standing|stand)(\b|_)/i.test(a.name));
    const idle=animations.find(a=>/(^|[_|])idle(\b|_)/i.test(a.name))||standing||animations[0];
    if(idle){
      person.idle=mixer.clipAction(idle);
      person.action=person.idle;
      person.idle.play();
      // Photographed at different moments in their motion so groups do not sway in unison.
      mixer.update((name.charCodeAt(0)%13)*0.053);
    }
    person.stand=standing ? mixer.clipAction(standing) : person.idle;
    model.updateMatrixWorld(true);
    const rest=new T.Box3().setFromObject(model,true);
    const height=rest.max.y-rest.min.y;
    if(Number.isFinite(height)&&height>0.001){
      const ratio=role.height/height;
      model.scale.multiplyScalar(ratio);
      model.position.x-=ratio*(rest.min.x+rest.max.x)/2;
      model.position.y-=ratio*rest.min.y;
      model.position.z-=ratio*(rest.min.z+rest.max.z)/2;
    }
    puppet.add(model);
    person.head=model.getObjectByName("Head") ?? model.getObjectByName("head");
    root.add(puppet);
    person.mixer=mixer;
    person.hasModel=true;
  }).catch(() => {
    // Keep text and collision-based navigation usable on a failed asset request.
    if(person.alive) root.userData.modelUnavailable = true;
  });
  return person;
}

export function animateActor(
  person: ActorModel, dt: number, reduced: boolean, speaking: boolean, listener: T.Vector3,
) {
  const head = person.head;
  const target=speaking
    ? Math.atan2(listener.x-person.root.position.x,listener.z-person.root.position.z)
    : person.baseYaw;
  const desired=person.baseYaw+T.MathUtils.clamp(
    Math.atan2(Math.sin(target-person.baseYaw),Math.cos(target-person.baseYaw)),-0.62,0.62);
  if(!reduced) person.root.rotation.y=T.MathUtils.lerp(person.root.rotation.y,desired,1-Math.exp(-dt*(speaking?5:2)));
  const next=reduced ? person.stand : person.idle;
  if(next && next!==person.action){
    if(reduced){
      person.mixer?.stopAllAction();
      next.reset().play();
    }else{
      person.action?.fadeOut(0.17);
      next.reset().fadeIn(0.17).play();
    }
    person.action=next;
  }
  if(person.mixer) {
    person.mixer.update(reduced ? 0 : Math.min(dt,0.05));
    if(head && !reduced && speaking && person.action?.getClip().duration) {
      head.rotateX(-0.025 + Math.sin(person.action.time*2.1)*0.025);
    }
  }
}
export function releaseActor(person:ActorModel){
  person.alive=false;
  person.mixer?.stopAllAction();
  if(person.mixer) person.mixer.uncacheRoot(person.mixer.getRoot());
}
