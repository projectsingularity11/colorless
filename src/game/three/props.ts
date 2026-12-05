import * as T from "three";
import { GLTFLoader, type GLTF } from "three/addons/loaders/GLTFLoader.js";
import { clone } from "three/addons/utils/SkeletonUtils.js";

type Source="side_table_01"|"potted_plant_04"|"flower_ursinia"|"desk_lamp_arm_01";
const loader=new GLTFLoader();
const sources=new Map<Source,Promise<GLTF>>();
const get=(name:Source)=>{
  if(!sources.has(name)){
    sources.set(name,loader.loadAsync(`/vendor/props/${name}.glb`));
  }
  return sources.get(name)!;
};
/** Spatial composition only: licensed model geometry and surfaces are loaded intact. */
export function dress(
  scene:T.Group, name:Source, at:[number,number,number], height:number, ry=0, fallback?:T.Object3D,
){
  const holder=new T.Group();
  holder.position.set(...at);
  holder.rotation.y=ry;
  scene.add(holder);
  void get(name).then(({scene:asset})=>{
    if(scene.userData.disposed) return;
    const prop=clone(asset);
    prop.updateMatrixWorld(true);
    const box=new T.Box3().setFromObject(prop,true);
    const h=box.max.y-box.min.y;
    if(!(h>.0001) || !Number.isFinite(h)) return;
    const ratio=height/h;
    prop.scale.multiplyScalar(ratio);
    prop.position.set(-ratio*(box.min.x+box.max.x)/2,-ratio*box.min.y,-ratio*(box.min.z+box.max.z)/2);
    prop.traverse(o=>{
      const m=o as T.Mesh;
      if(!m.isMesh) return;
      m.userData.passThrough=true;
      m.userData.vendorModel=true;
      m.castShadow=true;
      m.receiveShadow=true;
    });
    holder.add(prop);
    if(fallback) fallback.visible=false;
  }).catch(()=>{ /* The existing set remains if a model cannot load. */ });
}
