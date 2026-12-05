import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { petals, tower, wardKeys, wards, type Block, type Ward } from "./level";

const materials = new Map<string,T.MeshStandardMaterial>();
const boxes = new Map<string,T.BufferGeometry>();
const ball = new T.SphereGeometry(1,20,12);
const softly = new T.SphereGeometry(1,12,8);
const up = new T.Vector3(0,1,0);
const between = new T.Vector3();
const materialsFor = (color: string, light = false) => {
  let m = materials.get(color + light);
  if (!m) {
    m = new T.MeshStandardMaterial({ color, roughness: light ? .34 : .62, metalness: light ? .06 : .02, emissive: color, emissiveIntensity: light ? .52 : .025 });
    materials.set(color+light,m);
  }
  return m;
};
const unitLeg = new T.CylinderGeometry(.056,.064,1,9);

function box(parent: T.Object3D, x:number,y:number,z:number,w:number,h:number,d:number,color:string, radius=.12, light=false) {
  const key = [w,h,d,radius].join(",");
  let geometry = boxes.get(key);
  if (!geometry) {
    geometry = radius ? new RoundedBoxGeometry(w,h,d,w*h*d<.55?1:2,radius) : new T.BoxGeometry(w,h,d);
    boxes.set(key,geometry);
  }
  const o = new T.Mesh(geometry,materialsFor(color,light));
  o.position.set(x,y,z);
  parent.add(o);
  return o;
}
function sphere(parent:T.Object3D, x:number,y:number,z:number,w:number,h:number,d:number,c:string, detail=true) {
  const m = new T.Mesh(detail?ball:softly, materialsFor(c));
  m.position.set(x,y,z);
  m.scale.set(w,h,d);
  parent.add(m);
  return m;
}
function group(parent:T.Object3D,x=0,y=0,z=0) {
  const result = new T.Group();
  result.position.set(x,y,z);
  parent.add(result);
  return result;
}
function wire(parent:T.Object3D,points:T.Vector3[],radius:number,color:string,glow=false) {
  const curve = new T.CatmullRomCurve3(points);
  const tube = new T.Mesh(new T.TubeGeometry(curve, 22, radius, 7),materialsFor(color,glow));
  parent.add(tube);
  return tube;
}
const v = (x:number,y:number,z:number) => new T.Vector3(x,y,z);
function sign(parent:T.Object3D, title:string, label:string, x:number,y:number,z:number,w:number,h:number, ink="#fff4d6", background="#242447") {
  const canvas = document.createElement("canvas");
  canvas.width=512; canvas.height=192;
  const c=canvas.getContext("2d")!;
  c.fillStyle=background;c.fillRect(0,0,512,192);
  c.fillStyle=ink;c.fillRect(26,24,9,144);
  c.font="800 49px system-ui";c.fillText(title,56,96,434);
  c.font="650 25px system-ui";c.fillText(label,59,142,419);
  const texture=new T.CanvasTexture(canvas);
  texture.colorSpace=T.SRGBColorSpace;
  const mesh=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:texture,toneMapped:false}));
  mesh.position.set(x,y,z);parent.add(mesh);
}
function batch(source:T.Group) {
  source.updateMatrixWorld(true);
  const byMaterial=new Map<T.Material,{g:T.BufferGeometry[];cast:boolean}>();
  const detached:T.Mesh[]=[];
  source.traverse(obj=>{
    if(!(obj instanceof T.Mesh) || Array.isArray(obj.material) || !(obj.material instanceof T.MeshStandardMaterial)) return;
    const mat=obj.material;
    const cast=obj.userData.ground!==true&&obj.userData.distant!==true;
    const entry=byMaterial.get(mat)??{g:[],cast:false};
    const g=obj.geometry.index ? obj.geometry.toNonIndexed() : obj.geometry.clone();
    g.applyMatrix4(obj.matrixWorld);
    entry.g.push(g); entry.cast ||= cast;
    byMaterial.set(mat,entry);
    detached.push(obj);
  });
  detached.forEach(o=> o.removeFromParent());
  for(const [m,{g,cast}] of byMaterial) {
    const merged=mergeGeometries(g);
    g.forEach(temp=>temp.dispose());
    if(!merged)continue;
    const mesh=new T.Mesh(merged,m);
    mesh.castShadow=cast;
    mesh.receiveShadow=true;
    source.add(mesh);
  }
}
const shopColors = ["#75abc5","#b68aca","#e7a08c","#8dbaac","#918bc7","#d5a47a"];
const trim = "#eed9c0";
const asphalt = "#676991";
const concrete = "#c3b4c7";
const vegetation = ["#dd86a9","#edabac","#a796cb","#81b3a5"];
const fixed = (n:number) => ((Math.sin(n*46.166+.39)*3512.419)%1+1)%1;

function house(parent:T.Group, x:number,z:number,w:number,h:number,d:number,index:number,label?:string){
  const g=group(parent,x,0,z), c=shopColors[index%shopColors.length], front=d/2;
  box(g,0,h/2,0,w,h,d,c,.22);
  box(g,0,h+.12,0,w+.4,.29,d+.36,"#514d7c",.15);
  box(g,0,.16,0,w+.2,.32,d+.15,"#696784",.05);
  box(g,0,1.7,front+.04,w-.4,.11,.16,trim,.045);
  box(g,0,2.52,front+.03,w-.58,.12,.16,trim,.045);
  const grid = Math.max(2,Math.floor(w/1.45));
  if(h>3) for(let y=3.08;y<h-.45;y+=1.28) {
    for(let i=0;i<grid;i++) {
      const col=(i-(grid-1)/2)*(w/grid);
      const amber = fixed(i+index*9+y)>.53;
      box(g,col,y,front+.035,.99,.79,.17,"#545277",.055);
      box(g,col,y,front+.13,.81,.63,.06,amber?"#ffcc92":"#a8cbec",.05,amber);
      box(g,col,y,front+.17,.055,.66,.037,"#68688d",.01);
      box(g,col,y-.42,front+.13,1.05,.105,.28,trim,.05);
    }
  }
  const xx=w*.26;
  for(const side of [-1,1]){
    box(g,side*xx,1.04,front+.07,w*.32,1.53,.15,"#5f638e",.12);
    box(g,side*xx,1.11,front+.16,w*.27,1.1,.06,side===1?"#f8cb92":"#a7d4e9",.055,true);
    box(g,side*xx,1.08,front+.21,.075,1.3,.09,trim,.025);
  }
  box(g,0,2.12,front+.4,w+.2,.15,.76,index%2===0?"#ea7e9a":"#88c9c0",.09);
  for(let i=0;i<grid*2;i++) if(i%2===0) box(g,(i-(grid*2-1)/2)*w/(grid*2),2.11,front+.41,w/(grid*2)*.9,.15,.78,trim,.07);
  if(label)sign(g,label,index%2===0?"EVENING SERVICE":"HANAMI WARD",0,2.83,front+.20,Math.min(w-.48,3.2),1.13);
  box(g,w*.27,h+.37,.12,.62,.39,.69,"#77763f",.07);
  return {x,z,w,d};
}
function lamp(root:T.Group,x:number,z:number,c="#ffe5ad"){
  const g=group(root,x,0,z);
  box(g,0,.20,0,.42,.4,.42,"#5c5687",.11);
  box(g,0,1.66,0,.11,3.3,.11,"#594d80",.045);
  box(g,.16,3.24,0,.51,.12,.21,"#594d80",.04);
  box(g,.32,3.10,0,.39,.15,.36,c,.07,true);
  box(g,.32,3.21,0,.47,.11,.44,"#8e80ad",.055);
}
function tree(root:T.Group,x:number,z:number,type:number, size=1){
  const g=group(root,x,0,z);g.scale.setScalar(size);
  wire(g,[v(0,.2,0),v(-.04,.97,0),v(.03,2,0),v(.27,3.15,.02)],.14,"#a47686");
  wire(g,[v(-.02,1.5,0),v(-.46,2.05,.04),v(-.73,2.73,.09)],.075,"#a47686");
  const c=vegetation[type%vegetation.length], light=vegetation[(type+1)%vegetation.length];
  for(const [xx,yy,zz,ww] of [[-.72,2.73,.07,.64],[.09,2.91,-.1,.85],[.82,2.79,0,.66],[.45,3.29,.25,.69],[-.46,3.26,-.32,.64],[.13,3.50,-.15,.57],[-.01,2.7,.50,.62]]) {
    sphere(g,xx,yy,zz,ww,ww*.78,ww*.9,c,false);
    sphere(g,xx-.11,yy+.16,zz+.18,ww*.67,ww*.53,ww*.64,light,false);
  }
  box(g,0,.14,0,1.37,.26,1.37,"#bd9eab",.12);
  box(g,0,.27,0,1.10,.08,1.10,"#8b9a85",.16);
}
function bench(root:T.Group,x:number,z:number,rotate=0){
  const g=group(root,x,0,z);g.rotation.y=rotate;
  for(const xx of [-.76,.76]){
    box(g,xx,.29,0,.13,.58,.46,"#555982",.04);
    box(g,xx,.52,-.18,.14,1.02,.15,"#555982",.04);
  }
  box(g,0,.52,0,1.9,.12,.51,"#d99885",.065);
  box(g,0,.84,-.18,1.9,.27,.11,"#d99885",.045);
}
function stall(root:T.Group,x:number,z:number,n:number) {
  const g=group(root,x,0,z);
  const c=shopColors[n%shopColors.length];
  box(g,0,.51,0,2.45,1.02,1.35,c,.13);
  box(g,0,1.07,0,2.57,.16,1.45,trim,.07);
  for(const xx of [-1.09,1.09])box(g,xx,1.64,-.54,.12,1.32,.13,"#635e8e",.04);
  box(g,0,2.28,-.13,2.59,.17,1.60,n%2===0?"#dc83ae":"#7bbdca",.08);
  for(let i=0;i<5;i++)box(g,(i-2)*.47,2.25,.65,.25,.13,.12,trim,.02);
  for(let i=0;i<3;i++) sphere(g,(i-1)*.62,1.28,.04,.24,.17,.24,vegetation[(n+i)%4],false);
}
function stairs(root:T.Group, blocks:Block[],x:number,z:number,c:string){
  for(let i=0;i<3;i++){
    const zz=z+2.15-i*.84;
    const h=.28+i*.29;
    box(root,x,h/2,zz,2.5,h,.77,c,.07);
    box(root,x,h-.017,zz+.29,2.36,.028,.045,"#ffdec5",.012,true);
    blocks.push({x,z:zz,w:2.5,d:.77,top:h});
  }
  box(root,x,.45,z,3.35,.9,2.25,c,.11);
  for(const xx of [-1.57,1.57]) box(root,x+xx,.75,z, .055,.07,2.16,"#f4c8d0",.02);
  blocks.push({x,z,w:3.35,d:2.25,top:.9});
}
export type Relay = { ward:Ward; node:T.Group; ring:T.Mesh<T.TorusGeometry,T.MeshStandardMaterial>; emblem:T.Mesh<T.IcosahedronGeometry,T.MeshStandardMaterial> };
export function buildCity(scene:T.Scene) {
  const set=group(scene), dynamic=group(scene), blocks:Block[]=[];
  const ground=box(set,0,-.24,0,65,.48,71,"#9793b2",.20);
  ground.userData.ground=true;
  box(set,0,.013,0,7.2,.026,58,asphalt,0);
  box(set,0,.014,1,55,.028,6.4,asphalt,0);
  box(set,0,.035,9,15.4,.07,10.1,"#b7aac6",.35);
  for(const x of [-4.0,-3.67,3.67,4.0]) box(set,x,.028,-.7,.08,.05,56,x*x>15?"#786eaa":"#c8bad6",.02);
  for(let i=-27;i<=25;i+=3.35) for(const x of [-2.68,2.68])box(set,x,.032,i,.096,.025,1.31,"#f0ca9e",.02);
  for (const [x,z] of [[0,4.6],[0,-3.05],[-4.1,1],[4.1,1]]) {
    const g=group(set,x,.041,z);
    if(x!==0)g.rotateY(Math.PI/2);
    for(let i=-3;i<=3;i++)box(g,i*.72,0,0,.40,.02,1.93,"#e8d7cb",.04);
  }
  for(let i=0;i<6;i++){
    const z=9.9-i*5.5;
    lamp(set,-5.1,z);lamp(set,5.1,z,"#f6b4d8");
  }
  for(const [x,z,k,size] of [[-6.1,9.8,0,1.18],[6.2,9.5,1,1.1],[-5.7,5.6,0,1],[5.65,5.55,2,1],[-18,4.0,0,1.05],[-16,1.2,0,.96],[-11,-5.7,2,1.10],[-21,-8.2,3,.96],[20,5,2,1],[20,-1.5,1,1],[8,-10,2,.91],[-8,-11.1,3,1.15],[-7.5,-19.9,2,1.20],[7.8,-24,1,1.05],[4.9,-25,0,.77]]){
    tree(set,x,z,k,size);
    blocks.push({x,z,w:.97*size,d:.97*size});
  }
  for(const [x,z,yaw] of [[-6.2,12.4,0],[5.9,12.2,0],[-18,1.3,Math.PI/2],[19,.8,-Math.PI/2],[-4.2,-17.5,Math.PI/2],[5,-23.6,-Math.PI/4]]){
    bench(set,x,z,yaw);
    blocks.push({x,z,w:Math.abs(Math.cos(yaw))*1.8+.25,d:Math.abs(Math.sin(yaw))*1.8+.25});
  }

  // Canal Garden is below a pink canopy, with a reflection channel and a boardwalk.
  box(set,-20,.03,-2,11.8,.08,13.2,"#a891b9",.3);
  box(set,-23.65,.037,-4.2,3.6,.045,17.5,"#638ebf",.25,true);
  for(let i=0;i<11;i++)box(set,-23.63+fixed(i)*1.7-.8,.069,-12+i*1.55,.50+fixed(i+6)*.9,.013,.033,"#9ad5e3",.012,true);
  box(set,-21.8,.15,-4.2,.17,.28,17.8,"#7d709a",.06);
  blocks.push({x:-23.65,z:-7.55,w:3.5,d:10.7},{x:-23.65,z:2.24,w:3.5,d:4.45});
  box(set,-23.7,.19,-1.2,4.75,.37,2.03,"#bb8e91",.12);
  for(let i=-3;i<=3;i++)box(set,-23.7+i*.63,.379,-1.2,.055,.021,1.9,"#9d7391",.02);
  lamp(set,-19.4,2);lamp(set,-18.8,-5.8,"#d2c4ff");
  sign(set,"CANAL GARDEN","01  ·  BOARDWALK",-15,2.76,-7.5,3.9,1.27,"#edf3dc","#527988");

  // Market stalls, strings of lanterns and a warmer pool of color.
  box(set,15,.036,1,12,.065,8.8,"#c5a6b7",.27);
  for(const [i,x,z] of [[0,11.0,5.9],[1,15.1,5.7],[2,19.1,6.2],[3,21,1.1],[4,11.5,-4.7]]){
    stall(set,x,z,i);
    blocks.push({x,z,w:2.5,d:1.45});
  }
  for(const z of [-2.4,4.0]){
    for(const x of [9.1,20.2])box(set,x,1.81,z,.10,3.62,.10,"#625b86",.04);
    wire(set,[v(9.1,3.6,z),v(13,3.0,z),v(16.5,3.03,z),v(20.2,3.6,z)],.026,"#6a5d84");
    for(let i=0;i<8;i++){
      const x=9.45+i*1.48;
      const near=Math.abs(x-14.65)/5.5;
      const h=2.77+near*near*.60;
      box(set,x,h,z,.45,.51,.35,i%2===0?"#ffc38c":"#fa9cb6",.14,true);
      box(set,x,h+.29,z,.27,.093,.23,"#957884",.035);
    }
  }
  sign(set,"LANTERN MARKET","02  ·  OPEN LATE",15,3.15,-7.0,4.2,1.36,"#ffecca","#875f86");

  // Station and the overhead tram line.
  box(set,0,.04,-15,16.4,.08,10.2,"#aeaaca",.28);
  for(const x of [-13,13]){
    box(set,x,2.10,-12.4,.48,4.2,.52,"#76739f",.10);
    blocks.push({x,z:-12.4,w:.48,d:.52});
  }
  box(set,0,4.41,-12.4,46,.40,2.2,"#79749f",.13);
  box(set,0,4.60,-11.5,46,.07,.15,"#f6cd9c",.03,true);
  box(set,0,4.62,-13.2,46,.07,.15,"#a8bed6",.03);
  box(set,-7.7,.08,-17.8,3.8,.16,5.0,"#92a0c0",.12);
  box(set,-7.7,2.49,-17.8,4.32,.2,2.4,"#a5c9d5",.12);
  for(const x of [-9.47,-5.93])box(set,x,1.27,-18.72,.11,2.54,.13,"#71729e",.04);
  sign(set,"SKYLINE STATION","03  ·  EAST PLATFORM",-7.7,2.67,-16.48,3.4,1.05,"#eaf4fe","#4f628b");
  const tram=group(dynamic,-25,4.79,-12.40);
  for(let i=0;i<3;i++){
    const x=(i-1)*3.23;
    box(tram,x,.77,0,3.09,1.49,1.56,i===1?"#eca7bf":"#b5bce4",.32);
    box(tram,x,.48,.762,2.92,.15,.05,"#7b7fbd",.04);
    for(let j=-1;j<=1;j++)box(tram,x+j*.76,1.04,.776,.58,.46,.036,"#fbdeaa",.075,true);
    box(tram,x-.84,.13,0,.40,.26,1.1,"#636189",.08);
    box(tram,x+.84,.13,0,.40,.26,1.1,"#636189",.08);
  }

  const buildings = [
    [-18,13,5.4,6.3,4,0,"MOSS & MILK"],[-12,15,4.5,7.1,3.8,1,"TEA STAND"],[-7,19,4.8,8.1,4.0,2,null],
    [9,16,5,7.4,4,3,"RADIO REPAIR"],[15,13,5.5,6,4.5,4,"SOFT THINGS"],[21,14,5,8.3,4,5,null],
    [-15,-12,5.9,7.7,4,4,"GARDEN HOUSE"],[-21,-15,5.6,9,4,3,null],[16,-12,5.8,7.6,3.7,2,"SIGNAL WORKS"],
    [23,-12.4,4.3,7.7,4.7,0,null],[-14,-23,6,8.8,4.2,1,"WARD ARCHIVE"],[15,-23,6,8.4,4.4,3,"MAKERS HALL"],
  ] as [number,number,number,number,number,number,string|null][];
  for(const [x,z,w,h,d,n,label] of buildings) blocks.push(house(set,x,z,w,h,d,n,label??undefined));
  for(let i=0;i<30;i++){
    const x=(i%15-7)*7+(fixed(i)*3);
    const z=i<15?-37-fixed(i+5)*10:-49-fixed(i+5)*12;
    const h=4.1+fixed(i+23)*21;
    const w=3.4+fixed(i+2)*4;
    const colors=["#8588be","#9693c9","#7a7eaf","#a198c3"];
    box(set,x,h/2-2,z,w,h,4.5,colors[i%4],.19).userData.distant=true;
    box(set,x,h-1.9,z,w+.2,.19,4.9,"#a89ac1",.07).userData.distant=true;
    for(let j=1;j<Math.min(8,h/2);j++)box(set,x+.3,h-j*1.40-1.5,z+2.29,w*.53,.17,.035,i%3===0?"#d8c0e3":"#e7c7c6",.02).userData.distant=true;
    if(i%3===0)box(set,x,h-.85,z,.10,2.1,.10,"#beb1df",.02).userData.distant=true;
  }
  for(const side of [-1,1])for(let i=0;i<8;i++){
    const x=side*(31+fixed(i+side*3)*7);
    const z=-30+i*6;
    const h=7+fixed(i*17)*10;
    box(set,x,h/2-2,z,5,h,4.4,shopColors[(i+2)%6],.21).userData.distant=true;
  }

  // The tower is a public landmark. Its loose rings brighten as the neighbors contribute.
  box(set,0,.032,-24.7,12,.064,8.6,"#bbadc7",.03);
  box(set,0,.41,-26.35,6.2,.68,3.3,"#7287ba",.27);
  box(set,0,3.0,-27.18,2.15,5.9,2.13,"#8ea1ce",.22);
  for(let i=0;i<3;i++)box(set,0,1.27+i*1.41,-26.065,1.42,.19,.105,"#efc2d0",.04,true);
  box(set,0,5.94,-27.18,4.18,.34,3.72,"#716aa0",.15);
  const towerGlow=group(dynamic,0,6.47,-27.1);
  const core = new T.Mesh(new T.IcosahedronGeometry(.89,1),new T.MeshStandardMaterial({color:"#d4c1fa",emissive:"#e2b8ff",emissiveIntensity:.22,roughness:.27}));
  towerGlow.add(core);
  const halo = new T.Mesh(new T.TorusGeometry(1.36,.061,8,56),new T.MeshStandardMaterial({color:"#d1b3f3",emissive:"#bfa8ff",emissiveIntensity:.5}));
  halo.rotation.set(.37,0,-.22);towerGlow.add(halo);
  sign(set,"LANTERN TOWER","WARD BROADCAST",0,3.78,-26,2.25,.78);
  blocks.push({x:0,z:-26.7,w:5.95,d:2.26});
  const terminal=group(set,tower.x,0,tower.z+.82);
  box(terminal,0,.46,0,.74,.91,.70,"#525b8b",.15);
  box(terminal,0,.91,0,1.05,.25,.79,"#94d9d2",.14,true);
  const relays:Relay[]=[];
  for(const [i,ward] of wardKeys.entries()){
    const {relay,color}=wards[ward];
    stairs(set,blocks,relay.x,relay.z,["#889db7","#be8baf","#879bc4"][i]);
    const node = group(dynamic,relay.x,.9,relay.z-.32);
    box(node,0,.46,0,.61,.93,.61,"#515a8a",.14);
    box(node,0,.94,0,.87,.18,.70,color,.11);
    const ring=new T.Mesh(new T.TorusGeometry(.40,.046,8,30),new T.MeshStandardMaterial({color,emissive:color,emissiveIntensity:.35,roughness:.42}));
    ring.position.y=1.41; node.add(ring);
    const emblem=new T.Mesh(new T.IcosahedronGeometry(.18,1),new T.MeshStandardMaterial({color,emissive:color,emissiveIntensity:.27,roughness:.15}));
    emblem.position.y=1.41;node.add(emblem);
    relays.push({ward,node,ring,emblem});
  }
  const tokens=petals.map((p,i)=>{
    const g=group(dynamic,p.x,.65,p.z);
    const shape=new T.Mesh(new T.IcosahedronGeometry(.19,1),materialsFor(i%2===0?"#ffe0a3":"#ffc6de",true));
    shape.scale.set(.7,1,.46);g.add(shape);
    const light=new T.Mesh(new T.TorusGeometry(.25,.015,5,20),materialsFor("#fff0bd",true));
    light.rotation.x=Math.PI/2;g.add(light);
    return g;
  });
  batch(set);
  return {blocks,relays,tokens,tram,towerGlow,core};
}

export type Flower = ReturnType<typeof makeFlower>;
export type FlowerColor = { petals:string; petalsLight:string; face:string; stem:string; gear:string; count:number };
export const flowerPalette: Record< Ward | "sonia",FlowerColor> = {
  sonia:{ petals:"#f7b64f",petalsLight:"#ffe68b",face:"#ffd894",stem:"#87b9a0",gear:"#5963a0",count:9 },
  canal:{ petals:"#db759f",petalsLight:"#ffb9cd",face:"#ffe1ab",stem:"#6ca59e",gear:"#865b95",count:6 },
  market:{ petals:"#e87767",petalsLight:"#ffb05f",face:"#efc889",stem:"#7ca88c",gear:"#b0637d",count:11 },
  station:{ petals:"#8479c4",petalsLight:"#c6aafa",face:"#f0d4e9",stem:"#81a7a2",gear:"#586391",count:7 },
};
export function makeFlower(scene:T.Scene, palette:FlowerColor, scale:number){
  const {petals:color,petalsLight,face,stem,gear,count}=palette;
  const root=group(scene);
  root.scale.setScalar(scale);
  const body=group(root,0,.65,0);
  sphere(body,0,.24,0,.24,.48,.22,stem);
  sphere(body,0,.25,.14,.16,.34,.11,"#b3cfad");
  const back=group(body,0,.3,-.13);
  box(back,0,0,-.11,.48,.48,.28,gear,.11);
  box(back,0,.04,-.267,.35,.26,.035,"#9f9fd8",.048);
  box(back,0,.04,-.294,.18,.043,.018,"#c2f4df",.017,true);
  wire(back,[v(-.15,.10,-.1),v(-.30,.19,-.05),v(-.14,.35,.16),v(-.10,.13,.25)],.030,gear);
  wire(back,[v(.15,.10,-.1),v(.30,.19,-.05),v(.14,.35,.16),v(.10,.13,.25)],.030,gear);

  const leafs=[-1,1].map(dir=>{
    const g=group(body,dir*.17,.31,.015);
    const leaf=sphere(g,dir*.22,.04,0,.32,.15,.074,dir===1?"#acd0a1":stem);
    leaf.rotation.z=dir*.38;
    wire(g,[v(0,0,.069),v(dir*.20,.038,.078),v(dir*.42,.11,.058)],.012,"#6c978a");
    return g;
  });

  const head=group(body,0,.84,.006);
  for(let i=0;i<count;i++){
    const angle=i*Math.PI*2/count;
    const petal=group(head,Math.sin(angle)*.45,Math.cos(angle)*.45,-.02);
    petal.rotation.z=-angle;
    const outer=sphere(petal,0,.16,-.04,count===11?.155:.19,count===6?.38:.33,.116,i%3===0?petalsLight:color);
    outer.rotation.x=(i%3-1)*.15;
    sphere(petal,-.024,.19,.040,count===11?.09:.11,.25,.039,petalsLight);
  }
  sphere(head,0,0,.065,.446,.422,.27,face);
  sphere(head,0,-.015,.205,.346,.326,.165,face);
  const eyeGroups=[-1,1].map(dir=>{
    const e=group(head,dir*.145,.028,.322);
    sphere(e,0,0,0,.075,.104,.036,"#373251");
    sphere(e,-.018,.038,.031,.022,.029,.010,"#fffbeb");
    sphere(head,dir*.251,-.075,.293,.069,.036,.017,"#eea6a4");
    return e;
  });
  wire(head,[v(-.062,-.105,.366),v(-.027,-.127,.373),v(.02,-.131,.375),v(.065,-.105,.369)],.014,"#765770");
  const legs=[-1,1].map(dir=>{
    const hip=v(dir*.123,.67,0);
    const calf=new T.Mesh(unitLeg,materialsFor(stem));
    const thigh=new T.Mesh(unitLeg,materialsFor(stem));
    root.add(calf,thigh);
    const foot=sphere(root,dir*.13,.078,.07,.139,.086,.217,gear);
    const sole=sphere(root,dir*.13,.037,.07,.135,.043,.205,"#c5d7ce");
    return {dir,hip,calf,thigh,foot,sole};
  });
  root.traverse(o=>{if(o instanceof T.Mesh){o.castShadow=true;o.receiveShadow=true;}});
  return {root,body,leafs,head,eyeGroups,legs,phase:0,weight:0};
}

const knee = new T.Vector3();
const ankle = new T.Vector3();
function bone(object:T.Mesh,from:T.Vector3,to:T.Vector3) {
  between.subVectors(to,from);
  object.position.copy(from).lerp(to,.5);
  object.scale.y=between.length();
  object.quaternion.setFromUnitVectors(up,between.normalize());
}
export function pose(f:Flower,t:number,dt:number,speed:number,air:boolean,quiet:boolean){
  const {phase,legs,body,head,leafs,eyeGroups}=f;
  f.weight=T.MathUtils.lerp(f.weight,T.MathUtils.clamp(speed/1.3,0,1),1-Math.exp(-dt*14));
  const walk=f.weight;
  if (!air) f.phase=(phase+speed*dt/(Math.max(.56,.43+speed*.13)*(quiet?1.15:1)))%1;
  body.position.y=.65+(quiet?0:Math.sin(f.phase*Math.PI*4)*.028*walk)+ (air ? .025 : 0);
  body.rotation.x=air?-.13:walk*.07;
  head.rotation.z=quiet?0:Math.sin(f.phase*Math.PI*2)*walk*.063 + Math.sin(t*1.6)*.012;
  head.rotation.x=air?.09:-.022*walk;
  for(let i=0;i<legs.length;i++){
    const leg=legs[i];
    const p=(f.phase+i*.5)%1;
    const stance=p<.62;
    const swing=(p-.62)/.38;
    const stride=(.32+Math.min(3.8,speed)*.185)*walk;
    const step=stance ? stride*(.5-p/.62) : stride*(-.5+(swing*swing*(3-2*swing)));
    const z=air ? (i===0?.23:-.06) : step;
    const lift=air ? (i===0?.24:.12) : (stance ? 0 : Math.sin(swing*Math.PI)*.19*walk);
    leg.foot.position.set(leg.dir*.142,.086+lift,.082+z);
    leg.sole.position.set(leg.dir*.142,.040+lift,.082+z);
    ankle.set(leg.dir*.142,.12+lift,z);
    leg.hip.y=body.position.y+.02;
    knee.copy(leg.hip).lerp(ankle,.52);
    knee.z += .102+lift*.30;
    bone(leg.thigh,leg.hip,knee);bone(leg.calf,knee,ankle);
    leafs[i].rotation.x=air?-.40:Math.sin(f.phase*Math.PI*2+i*Math.PI)*.54*walk;
    leafs[i].rotation.z=air?leg.dir*.20:0;
  }
  const blink=quiet?1:Math.max(.10,Math.min(1,Math.abs((t+f.root.id*.71)%4.84-4.68)*12));
  eyeGroups.forEach(e=>e.scale.y=blink);
}
