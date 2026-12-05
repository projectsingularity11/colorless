import * as T from "three";
import { GLTFLoader, type GLTF } from "three/addons/loaders/GLTFLoader.js";
import { clone } from "three/addons/utils/SkeletonUtils.js";

type Source = "side_table_01" | "potted_plant_04" | "flower_ursinia" | "desk_lamp_arm_01"
  | "metal_office_desk" | "vintage_day_bed" | "classic_laptop" | "binder_notebook" | "wooden_table_02" | "schoolbag";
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
  footprint?: [number, number],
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
    const sx = footprint ? footprint[0] / (box.max.x - box.min.x) : ratio;
    const sz = footprint ? footprint[1] / (box.max.z - box.min.z) : ratio;
    prop.scale.multiply(new T.Vector3(sx, ratio, sz));
    prop.position.set(-sx * (box.min.x + box.max.x) / 2, -ratio * box.min.y, -sz * (box.min.z + box.max.z) / 2);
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
