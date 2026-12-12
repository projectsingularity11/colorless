import { gaitStep } from "./motion";
import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { dispatch, rail, quayDesk, quayGate, quayLocker, roomKeys, rooms, shopKeys, tower, wardKeys, wards, type Block, type Ward, type Room } from "./level";

const materials = new Map<string,T.MeshStandardMaterial>();
const hues = new Map<T.MeshStandardMaterial,{color:T.Color;luma:number;emissive:number}>();
const colorSample=new T.Color();
const boxes = new Map<string,T.BufferGeometry>();
const ball = new T.SphereGeometry(1,20,12);
const softly = new T.SphereGeometry(1,12,8);
const up = new T.Vector3(0,1,0);
const between = new T.Vector3();
type Surface = "grass" | "stone" | "bark" | "cloth" | "leaf" | "brick" | "paver" | "asphalt" | "wood";
const textures = new Map<Surface, T.CanvasTexture>();
function grain(kind:Surface) {
  const existing=textures.get(kind);
  if(existing) return existing;
  const canvas=document.createElement("canvas");
  canvas.width=canvas.height=128;
  const c=canvas.getContext("2d")!;
  let sample=777;
  const random=()=>((sample=Math.imul(sample,1664525)+1013904223|0)>>>0)/2**32;
  c.fillStyle="#e5e3db";
  c.fillRect(0,0,128,128);
  if(kind==="brick"||kind==="paver"){
    const rows=kind==="brick"?8:4, h=128/rows, w=kind==="brick"?32:64;
    c.fillStyle="#777572";c.fillRect(0,0,128,128);
    for(let row=0;row<rows;row++)for(let column=-1;column<128/w+1;column++){
      const x=column*w+(row%2)*w/2,y=row*h,b=194+random()*32|0;
      c.fillStyle=`rgb(${b},${b-4},${b-10})`;c.fillRect(x+1,y+1,w-2,h-2);
      c.fillStyle="#f1ede0";c.fillRect(x+2,y+1,w-3,1);
    }
  }
  if(kind==="wood"){
    for(let i=0;i<74;i++){
      const x=random()*128,l=140+random()*80|0;c.strokeStyle=`rgba(${l},${l-8},${l-19},.34)`;
      c.beginPath();c.moveTo(x,-8);c.bezierCurveTo(x+5,34,x-4,91,x+1,136);c.stroke();
    }
  }
  for(let i=0;i<3600;i++){
    const x=random()*128,y=random()*128,b=130+random()*115|0;
    c.strokeStyle=`rgba(${b},${b},${b-4},${kind==="cloth"?.22:.29})`;
    c.lineWidth=kind==="stone"?1.2:.62;
    c.beginPath();c.moveTo(x,y);
    if(kind==="grass")c.quadraticCurveTo(x-.8,y-2,x+.9,y-4-random()*4);
    else if(kind==="bark")c.lineTo(x+(random()-.5)*1.4,y+6+random()*13);
    else c.lineTo(x+(kind==="cloth"?2:1.6)*random(),y+.85*random());
    c.stroke();
  }
  const texture=new T.CanvasTexture(canvas);
  texture.colorSpace=T.SRGBColorSpace;
  texture.wrapS=texture.wrapT=T.RepeatWrapping;
  const repeat=kind==="paver"||kind==="brick"||kind==="wood"?1:kind==="grass"||kind==="asphalt"?5:2;
  texture.repeat.set(repeat,repeat);
  texture.anisotropy=4;
  textures.set(kind,texture);
  return texture;
}
const materialsFor = (color: string, light = false, surface?:Surface) => {
  let m = materials.get(color + light + (surface??""));
  if (!m) {
    m = new T.MeshStandardMaterial({ color, roughness: light ? .34 : .62, metalness: light ? .06 : .02, emissive: color, emissiveIntensity: light ? 2.1 : .016 });
    if(surface){
      m.map=grain(surface);
      if(surface!=="cloth"&&surface!=="leaf"){
        m.bumpMap=m.map;m.bumpScale=surface==="brick"||surface==="paver"?.065:.027;
      }
      if(surface==="asphalt")m.roughness=.94;
    }else if(light){m.roughness=.23;m.metalness=.12;}
    m.envMapIntensity=.42;
    materials.set(color+light+(surface??""),m);
    const base=new T.Color(color);
    hues.set(m,{color:base,luma:base.r*.2126+base.g*.7152+base.b*.0722,emissive:m.emissiveIntensity});
  }
  return m;
};
export function gradeMaterials(open:number){
  for(const [m,base] of hues){
    const light=base.luma;
    m.color.copy(base.color).lerp(colorSample.setRGB(light*1.012,light,light*.981),.62-open*.56).multiplyScalar(.85+open*.11);
    m.emissiveIntensity=(m.map===textures.get("leaf")?.17:base.emissive)*(.25+open*.29);
  }
}
const unitLeg = new T.CylinderGeometry(.056,.064,1,9);

function box(parent: T.Object3D, x:number,y:number,z:number,w:number,h:number,d:number,color:string, radius=.12, light=false,surface?:Surface) {
  const key = [w,h,d,radius].join(",");
  let geometry = boxes.get(key);
  if (!geometry) {
    geometry = radius ? new RoundedBoxGeometry(w,h,d,w*h*d<.55?1:2,radius) : new T.BoxGeometry(w,h,d);
    boxes.set(key,geometry);
  }
  const o = new T.Mesh(geometry,materialsFor(color,light,surface));
  o.position.set(x,y,z);
  parent.add(o);
  return o;
}
function sphere(parent:T.Object3D, x:number,y:number,z:number,w:number,h:number,d:number,c:string, detail=true, surface?:Surface) {
  const m = new T.Mesh(detail?ball:softly, materialsFor(c,false,surface));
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
function wire(parent:T.Object3D,points:T.Vector3[],radius:number,color:string,glow=false,surface?:Surface) {
  const curve = new T.CatmullRomCurve3(points);
  const tube = new T.Mesh(new T.TubeGeometry(curve, 22, radius, 7),materialsFor(color,glow,surface));
  parent.add(tube);
  return tube;
}
const v = (x:number,y:number,z:number) => new T.Vector3(x,y,z);
function sign(parent:T.Object3D,title:string,label:string,x:number,y:number,z:number,w:number,h:number,ink="#c9b691",background="#353a32"){
  const canvas=document.createElement("canvas");
  canvas.width=768;canvas.height=Math.round(768*h/w);
  const c=canvas.getContext("2d")!,width=canvas.width,height=canvas.height;
  c.fillStyle=background;c.fillRect(0,0,width,height);
  c.lineWidth=2;c.strokeStyle="#a3947259";c.strokeRect(10,10,width-20,height-20);
  c.fillStyle=ink;c.textAlign="center";c.textBaseline="middle";
  const face=title.toLowerCase().replace(/(^|[\s/-])([a-z])/g,(_,lead:string,letter:string)=>lead+letter.toUpperCase());
  const size=Math.min(Math.round(height*(label?.34:.53)),width/(face.length*.46));
  c.font=`585 ${size}px Fraunces, Georgia, serif`;
  c.fillText(face,width*.5,height*(label?.405:.52),width-62);
  if(label){
    c.fillStyle="#b3a589";
    c.font=`600 ${Math.round(height*.132)}px Hanken, Arial, sans-serif`;
    c.fillText(label.toUpperCase(),width*.5,height*.735,width-67);
  }
  for(const corner of [[18,18],[width-18,18],[18,height-18],[width-18,height-18]]){
    c.beginPath();c.arc(corner[0],corner[1],3.1,0,Math.PI*2);c.fill();
  }
  const texture=new T.CanvasTexture(canvas);
  texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;
  box(parent,x,y,z-.045,w+.027,h+.027,.076,"#514739",.031,false,"wood");
  const mesh=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:texture,color:"#d9d3bd",toneMapped:false}));
  mesh.position.set(x,y,z);parent.add(mesh);
}

function wayfinding(parent:T.Group,title:string,label:string,x:number,z:number,w:number,h:number){
  const y=2.20;
  for(const side of [-1,1]){
    const gx=x+side*(w*.39);
    box(parent,gx,(y+h*.48)*.5,z-.11,.108,y+h*.48,.12,"#514c3e",.023,false,"wood");
    box(parent,gx,.075,z-.11,.24,.15,.24,"#676456",.031,false,"stone");
  }
  sign(parent,title,label,x,y,z,w,h,"#cfbd98","#343d36");
}

// Project the two rows of street lights into wet paving. Use the nearest
// fixture in each row so the cost stays constant as the street extends.
function wetStone(mat:T.MeshStandardMaterial){
  mat.roughness=.32;
  mat.metalness=.18;
  mat.envMapIntensity=.28;
  mat.onBeforeCompile=shader=>{
    shader.vertexShader="varying vec3 pavingPoint;\n"+shader.vertexShader.replace("#include <worldpos_vertex>",
      "#include <worldpos_vertex>\npavingPoint=(modelMatrix*vec4(transformed,1.)).xyz;");
    shader.fragmentShader="varying vec3 pavingPoint;\n"+shader.fragmentShader.replace("#include <opaque_fragment>",`
      vec2 street=pavingPoint.xz;
      vec3 viewRay=normalize(cameraPosition-pavingPoint);
      vec3 reflected=reflect(-viewRay,inverseTransformDirection(normal,viewMatrix));
      float band=clamp(floor((9.9-street.y)/5.5+.5),0.,5.);
      vec2 nearestLamp=vec2(sign(street.x)*5.1+.32,9.9-5.5*band);
      vec2 offset=nearestLamp-street;
      float pool=1./(1.+dot(offset,offset)*.58);
      vec3 lamp=street.x<0.?vec3(.4,.79,1.):vec3(1.,.49,.16);
      float shine=0.;
      for(int i=0;i<6;i++){
        vec3 toLight=normalize(vec3(offset.x,3.1,9.9-5.5*float(i)-street.y));
        shine+=pow(max(0.,dot(toLight,reflected)),196.);
      }
      outgoingLight=outgoingLight*vec3(.34,.51,.78)+lamp*(pool*.13+shine*.19);
      #include <opaque_fragment>`);
  };
}
function paving(parent:T.Group){
  const tiles=[
    {x:0,z:1,w:55,d:6.4,color:"#4c534d",surface:"asphalt"},
    {x:0,z:0,w:7.20,d:62,color:"#4c534d",surface:"asphalt"},
    {x:-4.34,z:0,w:1.46,d:61,color:"#8e8372",surface:"paver"},
    {x:4.34,z:0,w:1.46,d:61,color:"#8e8372",surface:"paver"},
    {x:0,z:8.79,w:15.25,d:9.35,color:"#97856c",surface:"paver"},
    {x:-17,z:-2,w:13.7,d:13.2,color:"#857d6b",surface:"paver"},
    {x:15,z:1,w:12,d:8.8,color:"#857767",surface:"paver"},
    {x:0,z:-15.6,w:17.1,d:9.9,color:"#747d71",surface:"paver"},
    {x:0,z:-24.7,w:12,d:8.6,color:"#83786e",surface:"paver"},
    ...[[-15,1.2,7.8,4.6],[-16,-7,7.2,3.8],[-7.8,9.6,3.6,5],[7.9,9.5,3.6,5.1],[11,-16,4.5,3.5],[-10,-22,4,3]].map(([x,z,w,d])=>({x,z,w,d,color:"#657258",surface:"grass"})),
  ] as {x:number;z:number;w:number;d:number;color:string;surface:Surface}[];
  const breaks=(center:"x"|"z",span:"w"|"d",edge:number)=>[...new Set([-edge,edge,...tiles.flatMap(tile=>[tile[center]-tile[span]/2,tile[center]+tile[span]/2])])].sort((a,b)=>a-b);
  const xs=breaks("x","w",35), zs=breaks("z","d",36);
  tiles.reverse();
  const buckets=new Map<string,{mat:T.MeshStandardMaterial;pos:number[];uv:number[]}>();
  for(let i=1;i<xs.length;i++)for(let j=1;j<zs.length;j++){
    const x0=xs[i-1],x1=xs[i],z0=zs[j-1],z1=zs[j],x=(x0+x1)*.5,z=(z0+z1)*.5;
    const tile=tiles.find(t=>Math.abs(x-t.x)<t.w*.5&&Math.abs(z-t.z)<t.d*.5);
    const color=tile?.color??"#777461",surface=tile?.surface??"paver",key=color+surface;
    const bucket=buckets.get(key)??{mat:materialsFor(color,false,surface),pos:[],uv:[]};
    const repeat=surface==="grass"?.23:surface==="asphalt"?.105:.39;
    for(const [px,pz] of [[x0,z0],[x0,z1],[x1,z1],[x0,z0],[x1,z1],[x1,z0]]){
      bucket.pos.push(px,.001,pz);bucket.uv.push(px*repeat,pz*repeat);
    }
    buckets.set(key,bucket);
  }
  for(const {mat,pos,uv} of buckets.values()){
    const geom=new T.BufferGeometry();
    geom.setAttribute("position",new T.Float32BufferAttribute(pos,3));
    geom.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
    geom.computeVertexNormals();
    if(mat.map!==grain("grass"))wetStone(mat);
    const mesh=new T.Mesh(geom,mat);mesh.userData.ground=true;parent.add(mesh);
  }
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
const shopColors = ["#677976","#967e68","#8c7064","#78836e","#677c7d","#947b62"];
const trim = "#c5ad8c";
const asphalt = "#666c64";
const concrete = "#b1aa96";
const vegetation = ["#a187a2","#c29ba6","#799076","#a5a878"];
const fixed = (n:number) => ((Math.sin(n*46.166+.39)*3512.419)%1+1)%1;

function house(parent:T.Group, x:number,z:number,w:number,h:number,d:number,index:number,label?:string, room?:Room):Block[]{
  const g=group(parent,x,0,z), c=shopColors[index%shopColors.length], front=d/2;
  const railZ=-12.4-z, railHalf=1.10;
  const portal=railZ+railHalf>-front && railZ-railHalf<front;
  const solid=(minY:number,maxY:number,minZ:number,maxZ:number)=>{
    if(maxY-minY>.02&&maxZ-minZ>.02) box(g,0,(minY+maxY)*.5,(minZ+maxZ)*.5,w,maxY-minY,maxZ-minZ,c,.055,false,index%3===0?"brick":"stone");
  };
  if(portal){
    solid(2.28,4.57,-front,front);
    solid(4.57,6.62,-front,Math.max(-front,railZ-railHalf));
    solid(4.57,6.62,Math.min(front,railZ+railHalf),front);
    solid(6.62,h,-front,front);
    for(const side of [-1,1]){
      box(g,side*(w/2+.03),6.60,railZ,.10,.14,2.34,trim,.02);
      box(g,side*(w/2+.03),5.58,railZ-railHalf,.11,2.04,.13,trim,.02);
      box(g,side*(w/2+.03),5.58,railZ+railHalf,.11,2.04,.13,trim,.02);
    }
  }else solid(2.28,h,-front,front);
  if(room){
    for(const side of [-1,1])box(g,side*(w+1.46)*.25,1.14,0,(w-1.46)*.5,2.28,d,c,.035,false,"stone");
    box(g,0,1.14,-front+.12,1.46,2.28,.22,c,.04,false,"stone");
    box(g,0,.06,front+.15,1.46,.12,.42,"#a58e72",.035,false,"stone");
    for(const side of [-1,1])box(g,side*.78,1.15,front+.10,.135,2.28,.20,"#635d4d",.035);
    box(g,0,2.25,front+.11,1.72,.19,.27,"#6e6551",.035);
    box(g,0,1.08,front-.87,1.32,2.09,.025,"#594d3c");
    box(g,0,1.94,front-.80,1.23,.15,.10,"#d8bb87",.035,true);
  }else solid(0,2.28,-front,front);
  for(let i=0;i<Math.floor(w*2);i++){
    const xx=-w/2+.18+i*.5;
    if(Math.abs(xx)<.8&&room)continue;
    box(g,xx,.40,front+.026,.42,.12,.045,"#a8947c",.02);
  }
  box(g,0,h+.12,0,w+.4,.29,d+.36,"#514d7c",.15);
  if(room){
    for(const side of [-1,1])box(g,side*(w+1.46)*.25,.145,0,(w-1.46)*.5+.07,.29,d+.14,"#797060",.04,false,"paver");
  }else box(g,0,.16,0,w+.2,.32,d+.15,"#797060",.05,false,"paver");
  box(g,0,1.7,front+.04,w-.4,.11,.16,trim,.045);
  box(g,0,2.94,front+.020,w-.58,.080,.13,"#877e6a",.028);
  const grid = Math.max(2,Math.floor(w/1.45));
  if(h>3) for(let y=3.49;y<h-.46;y+=1.28) {
    for(let i=0;i<grid;i++) {
      if(portal && Math.abs(front-railZ)<railHalf+.19 && y>4.3 && y<6.8) continue;
      const col=(i-(grid-1)/2)*(w/grid);
      const amber = fixed(i+index*9+y)>.53;
      box(g,col,y,front+.035,.99,.79,.17,"#545277",.055);
      box(g,col,y,front+.13,.81,.63,.06,amber?"#ffbf79":"#466080",.05,amber);
      box(g,col,y,front+.17,.055,.66,.037,"#68688d",.01);
      box(g,col,y-.42,front+.13,1.05,.105,.28,trim,.05);
    }
  }
  const mullion=index%2===0?"#575f50":"#65584b";
  for(const side of [-1,1]){
    for(let course=0;course<Math.floor((h-2.8)/.76);course++)
      box(g,side*(w*.5-.17),2.76+course*.77,front+.055,.32,.66,.19,index%2===0?"#ab9d83":"#8d8d77",.024,false,"brick");
    box(g,side*(w*.5-.18),2.30,front+.215,.13,.29,.16,"#494c42",.03);
    box(g,side*(w*.5-.18),2.30,front+.315,.082,.17,.069,"#bd9868",.019,true);
    const pipe=side*(w*.5-.08);
    wire(g,[v(pipe,.35,front+.10),v(pipe,2.84,front+.11),v(pipe,h-.15,front+.11)],.032,mullion);
  }
  for(let i=0;i<Math.max(2,Math.floor(w/.55));i++){
    const x=(i-(Math.max(2,Math.floor(w/.55))-1)/2)*.55;
    box(g,x,h-.09,front+.075,.34,.15,.19,"#a19a81",.028,false,"stone");
  }
  if(index%3===0)box(g,0,h+.36,0,w-.44,.26,d-.35,"#797d67",.05,false,"stone");
  const xx=w*.26;
  for(const side of [-1,1]){
    box(g,side*xx,1.04,front+.07,w*.32,1.53,.15,"#5f638e",.12);
    box(g,side*xx,1.11,front+.16,w*.27,1.1,.06,side===1?"#a9825f":"#718f8f",.055,true);
    box(g,side*xx,1.08,front+.21,.075,1.3,.09,trim,.025);
    box(g,side*xx,.96,front+.24,w*.29,.045,.088,mullion,.014);
    box(g,side*xx,.43,front+.28,w*.32,.19,.31,"#817763",.04,false,"paver");
    if(index%3===2)for(let i=0;i<3;i++)box(g,side*xx+(i-1)*.19,.73,front+.226,.13,.25,.063,["#859873","#a17261","#c6ab6f"][i],.026);
    if(index%3===1)for(let i=0;i<4;i++)box(g,side*xx+(i-1.5)*.18,1.43,front+.22,.15,.15,.064,"#ac8668",.025,false,"wood");
  }
  for(let i=0;i<grid*2;i++){
    const panel=w/(grid*2),cloth=i%2===0?"#b09b7d":index%2===0?"#865e5c":"#56776d";
    box(g,(i-(grid*2-1)/2)*panel,2.10,front+.37,panel-.006,.095,.73,cloth,.018,false,"cloth");
  }
  if(label)sign(g,label,"",0,2.56,front+.17,Math.min(w-1.13,3.50),.53,"#cbb78e",index%3===0?"#3d463d":index%3===1?"#4d3831":"#2e4843");
  const cap=index%2===0?"#675e50":"#5e6860";
  for(const side of [-1,1]){
    box(g,side*(w*.5-.48),h+.32,-front+.49,.64,.18,.57,cap,.025,false,"stone");
    box(g,side*(w*.5-.48),h+.46,-front+.49,.49,.19,.43,"#5b6257",.018);
    for(let i=0;i<3;i++)box(g,side*(w*.5-.48),h+.396+i*.058,-front+.715,.33,.022,.019,"#9b9076",.006);
    box(g,side*(w*.5-.23),.28,front+.13,.22,.47,.28,"#746453",.023,false,"stone");
  }
  box(g,w*.27,h+.37,.12,.62,.39,.69,cap,.07,false,"stone");
  return room ? [
    {x:x-(w+1.46)*.25,z,w:(w-1.46)*.5,d,height:h},
    {x:x+(w+1.46)*.25,z,w:(w-1.46)*.5,d,height:h},
    {x,z:z-front+.12,w:1.46,d:.23,height:2.28},
  ] : [{x,z,w,d,height:h}];
}
function lamp(root:T.Group,x:number,z:number,c="#95e5ff"){
  const g=group(root,x,0,z);
  box(g,0,.20,0,.42,.4,.42,"#5c5687",.11);
  box(g,0,1.66,0,.11,3.3,.11,"#594d80",.045);
  box(g,.16,3.24,0,.51,.12,.21,"#594d80",.04);
  box(g,.32,3.10,0,.39,.15,.36,c,.07,true);
  box(g,.32,3.21,0,.47,.11,.44,"#8e80ad",.055);
}
const canopyMaterial=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.79,envMapIntensity:.25});
function tree(root:T.Group,x:number,z:number,type:number, size=1,detail=1){
  const g=group(root,x,0,z);g.scale.setScalar(size);
  wire(g,[v(0,.2,0),v(-.04,.97,0),v(.03,2,0),v(.27,3.15,.02)],.14,"#826b59",false,"bark");
  wire(g,[v(-.02,1.5,0),v(-.46,2.05,.04),v(-.73,2.73,.09)],.075,"#826b59",false,"bark");
  const colors=[["#69735e","#839075","#a6a78c"],["#907578","#ad9092","#beaaa1"],["#657568","#7c8b78","#a1a58e"],["#797080","#918796","#ada3a9"]][type%4];
  const clusters=[[-.72,2.73,.07,.67],[.08,2.86,-.10,.83],[.75,2.80,.02,.63],[.47,3.21,.22,.64],[-.46,3.22,-.31,.63],[.13,3.53,-.13,.49],[-.01,2.75,.53,.58]];
  const shape=new T.BufferGeometry();
  const positions:number[]=[], shades:number[]=[];
  for(let cluster=0;cluster<clusters.length;cluster++){
    const [cx,cy,cz,r]=clusters[cluster];
    if(cluster<6)wire(g,[v(.02,1.92,0),v(cx*.61,cy-.36,cz*.61),v(cx,cy,cz)],.032,"#826b59",false,"bark");
    for(let i=0;i<Math.round(86*detail);i++){
      const n=i+cluster*123+x*19.77+z*41.63;
      const theta=fixed(n)*Math.PI*2, elevation=fixed(n+32)*2-1, ring=Math.sqrt(1-elevation*elevation);
      const spread=r*(.32+Math.pow(fixed(n+9),.44)*.73);
      const leaf=v(cx+Math.cos(theta)*ring*spread,cy+elevation*spread*.73,cz+Math.sin(theta)*ring*spread);
      const twist=theta+fixed(n+12)*.65;
      const along=v(Math.cos(twist),.48*(fixed(n+30)-.48),Math.sin(twist)).normalize();
      const side=v(-along.z,.22*(fixed(n+66)-.5),along.x);
      const length=.13+fixed(n+11)*.17,width=length*(type===1?.63:.50);
      const tip=leaf.clone().addScaledVector(along,length);
      const base=leaf.clone().addScaledVector(along,-length*.69);
      const edge=leaf.clone().addScaledVector(side,width);
      const far=leaf.clone().addScaledVector(side,-width);
      const ridge=leaf.clone().add(v(0,.032,0));
      const color=new T.Color(colors[Math.min(2,Math.floor(fixed(n+32)*3))]);
      for(const pt of [base,edge,ridge,edge,tip,ridge,tip,far,ridge,far,base,ridge]){
        positions.push(pt.x,pt.y,pt.z);shades.push(color.r,color.g,color.b);
      }
    }
  }
  shape.setAttribute("position",new T.Float32BufferAttribute(positions,3));
  shape.setAttribute("color",new T.Float32BufferAttribute(shades,3));
  shape.computeVertexNormals();
  const crown=new T.Mesh(shape,canopyMaterial);g.add(crown);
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
  const c=["#718271","#8b715e","#8a8870","#827665","#6e8283"][n%5];
  const roof=["#a46058","#54786b","#a37e50","#827186","#718c8c"][n%5];
  const names=["Tory’s Lanterns","Nine Grain","Canal Fruit","Secondhand","Pantry"];
  box(g,0,.51,0,2.45,1.02,1.35,c,.041,false,"wood");
  box(g,0,.42,.69,2.33,.72,.055,"#746553",.02,false,"wood");
  for(let i=0;i<8;i++)box(g,(i-3.5)*.275,.42,.727,.193,.56,.06,c,.025,false,"wood");
  box(g,0,.10,.73,2.42,.14,.10,"#504e3e",.028);
  box(g,0,.82,.74,2.49,.10,.11,"#978366",.032);
  box(g,0,1.07,0,2.57,.16,1.45,trim,.07);
  for(const xx of [-1.09,1.09])box(g,xx,1.64,-.54,.12,1.32,.13,"#635e8e",.04);
  const awning=group(g,0,2.28,-.15);awning.rotation.x=.13;
  for(let i=0;i<9;i++){
    const stripe=i%2?trim:roof;
    box(awning,(i-4)*.292,0,0,.291,.065,1.82,stripe,.028,false,"cloth");
    box(awning,(i-4)*.292,-.054,.91,.282,.149,.13,stripe,.036,false,"cloth");
  }
  box(g,0,1.96,.63,2.18,.13,.13,"#625644",.032);
  sign(g,names[n%5],"LANTERN MARKET",0,1.96,.71,1.73,.40,"#f1e3c3","#4a4d41");
  for(let i=0;i<4;i++){
    const x=(i-1.5)*.46,z=(i%2)*.22;
    box(g,x,1.17,z,.41,.085,.31,"#997857",.026,false,"wood");
    if(n===0){
      box(g,x,1.29,z,.22,.235,.21,"#f4cc81",.04,true);
      for(const y of [1.19,1.42])box(g,x,y,z,.25,.046,.24,"#745f46",.015);
      wire(g,[v(x-.071,1.43,z),v(x-.046,1.51,z),v(x+.047,1.51,z),v(x+.071,1.43,z)],.011,"#6d5742");
    }else for(let j=0;j<3;j++)sphere(g,x+(j-1)*.103,1.27+(j===1?.027:0),z,.068,.085,.073,["#b67b5f","#b6ac6e","#a27359"][((n+i)%3)],false,"leaf");
  }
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
export function buildCity(scene:T.Scene,detail=1) {
  const set=group(scene), dynamic=group(scene), blocks:Block[]=[];
  const ground=box(set,0,-.12,0,245,.18,245,"#616650",0,false);
  ground.userData.ground=true;
  paving(set);
  for(let i=-27;i<=25;i+=3.35)for(const x of [-2.68,2.68]){
    if(i>3.65&&i<14.0)continue;
    box(set,x,.010,i,.075,.009,1.10,"#998367",.006);
  }
  for(const [x,z] of [[0,3.45],[0,-3.05],[-4.95,1],[4.95,1]]){
    const g=group(set,x,.009,z);
    if(x!==0)g.rotateY(Math.PI/2);
    for(let i=-3;i<=3;i++)box(g,i*.62,0,0,.30,.006,1.46,"#ac9e82",.005);
  }
  for(let i=0;i<6;i++){
    const z=9.9-i*5.5;
    lamp(set,-5.1,z);lamp(set,5.1,z,"#f6d2a3");
    for(const x of [-5.1,5.1])blocks.push({x,z,w:.45,d:.45,height:3.42});
  }
  for(const [x,z,k,size] of [[-7.35,10.25,0,1.15],[7.45,10.4,1,1.04],[-6.95,6.1,0,.97],[7.05,6.1,2,.91],[-18,4.0,0,1.05],[-16,1.2,0,.96],[-11,-5.7,2,1.10],[-21,-8.2,3,.96],[23.35,8.3,2,1],[23.30,-1.20,1,.93],[8,-10,2,.91],[-8,-11.1,3,1.15],[-7.5,-19.9,2,1.20],[7.8,-24,1,1.05],[4.9,-25,0,.77]]){
    tree(set,x,z,k,size,detail);
    blocks.push({x,z,w:.97*size,d:.97*size});
  }
  for(const [x,z,yaw] of [[-6.2,12.4,0],[5.9,12.2,0],[-18,1.3,Math.PI/2],[19,.8,-Math.PI/2],[-4.2,-17.5,Math.PI/2],[5,-23.6,-Math.PI/4]]){
    bench(set,x,z,yaw);
    blocks.push({x,z,w:Math.abs(Math.cos(yaw))*1.8+.25,d:Math.abs(Math.sin(yaw))*1.8+.25});
  }

  // Canal Garden is below a pink canopy, with a reflection channel and a boardwalk.
  const water=box(set,-23.65,-.016,-4.2,3.6,.045,17.5,"#526d6d",.22);
  const canalWater=new T.MeshPhysicalMaterial({color:"#537474",metalness:.32,roughness:.23,clearcoat:.76,clearcoatRoughness:.20,envMapIntensity:1.12,bumpMap:grain("stone"),bumpScale:.03});
  water.material=canalWater;
  for(let i=0;i<11;i++)box(set,-23.63+fixed(i)*1.7-.8,.009,-12+i*1.55,.50+fixed(i+6)*.9,.013,.033,"#9ad5e3",.012,true);
  for(const [z,d] of [[-7.7,10.2],[3.32,6.9]]){
    box(set,-21.8,.22,z,.21,.43,d,"#8d8576",.055,false,"stone");
    blocks.push({x:-21.8,z,w:.21,d,height:.44});
  }
  blocks.push({x:-23.65,z:-7.55,w:3.5,d:10.7},{x:-23.65,z:2.24,w:3.5,d:4.45});
  box(set,-23.7,-.044,-1.2,4.75,.108,2.03,"#695c49",.03,false,"wood");
  for(let i=-5;i<=5;i++){
    const x=-23.7+i*.421;
    box(set,x,.012,-1.2,.408,.016,2.02,i%3===0?"#9f8668":"#8a795f",.005,false,"wood");
    for(const side of [-1,1])box(set,x,.022,-1.2+side*.86,.023,.006,.022,"#77705d",.004);
  }
  lamp(set,-19.4,2);lamp(set,-18.8,-5.8,"#d2c4ff");
  wayfinding(set,"Canal Garden","Boardwalk",-15,-7.5,3.48,.86);
  for(const x of [-16.36,-13.64])blocks.push({x,z:-7.61,w:.16,d:.16,height:2.74});

  // Market stalls, strings of lanterns and a warmer pool of color.
  for(const [i,x,z] of [[0,11.0,5.9],[1,15.1,5.7],[2,19.1,6.2],[3,21,1.1],[4,11.5,-4.7]]){
    stall(set,x,z,i);
    blocks.push({x,z,w:2.5,d:1.45});
  }
  for(const z of [-2.4,4.0]){
    const cableHeight=(x:number)=>3.17+.0128*(x-14.65)**2;
    for(const x of [9.1,20.2]){
      const h=cableHeight(x);
      box(set,x,h*.5,z,.10,h,.10,"#5e574c",.032);
      blocks.push({x,z,w:.15,d:.15,height:h});
    }
    wire(set,[9.1,11.8,14.65,17.4,20.2].map(x=>v(x,cableHeight(x),z)),.018,"#625448");
    for(let i=0;i<8;i++){
      const x=9.47+i*1.46,y=cableHeight(x);
      box(set,x,y-.096,z,.043,.192,.047,"#695845",.012);
      box(set,x,y-.218,z,.22,.063,.19,"#6d5844",.025);
      box(set,x,y-.434,z,.35,.405,.29,i%2===0?"#b18c64":"#a6706e",.10,true);
      box(set,x,y-.652,z,.24,.048,.21,"#6d5844",.025);
    }
  }
  wayfinding(set,"Lantern Market","Evening stalls",15,-7.0,3.81,.87);
  for(const x of [13.51,16.49])blocks.push({x,z:-7.11,w:.16,d:.16,height:2.73});

  // Station and the overhead tram line.
  for(const x of [-13,13]){
    box(set,x,2.10,-12.4,.48,4.2,.52,"#76739f",.10);
    blocks.push({x,z:-12.4,w:.48,d:.52});
  }
  box(set,0,4.41,-12.4,55,.40,2.2,"#79749f",.13);
  box(set,0,4.60,-11.5,55,.07,.15,"#f6cd9c",.03,true);
  box(set,0,4.62,-13.2,46,.07,.15,"#a8bed6",.03);
  box(set,-7.7,.008,-17.8,3.8,.012,5.0,"#7a8a7e",.005,false,"paver");
  box(set,-7.7,2.49,-17.8,4.32,.2,2.4,"#a5c9d5",.12);
  for(const x of [-9.47,-5.93])box(set,x,1.27,-18.72,.11,2.54,.13,"#71729e",.04);
  sign(set,"Skyline Station","Quay Line",-7.7,2.53,-16.518,3.88,.64,"#c9b99a","#35443e");
  for(const side of [-1,1]){
    const frame=group(set,side*26.2,0,-12.4);
    for(const dz of [-1.20,1.20])box(frame,0,3.28,dz,.56,6.56,.31,"#89877c",.06,false,"stone");
    box(frame,0,6.72,0,1.05,.33,2.85,"#878777",.07,false,"stone");
    box(frame,0,4.53,0,1.06,.16,2.85,"#6d736d",.06,false,"stone");
  }
  const ticket=group(set,rail.x,0,rail.z-.45);
  box(ticket,0,.45,0,.70,.90,.36,"#5f645b",.06,false,"wood");
  box(ticket,0,.81,.19,.52,.13,.05,"#e9c78a",.03,true);
  sign(ticket,"QUAY LINE","WEST PLATFORM",0,1.48,.18,1.72,.54,"#e8daba","#505849");
  blocks.push({x:rail.x,z:rail.z-.45,w:.70,d:.36,height:.9});
  const tram=group(dynamic,-25,4.79,-12.40);
  for(let i=0;i<3;i++){
    const x=(i-1)*3.23;
    box(tram,x,.77,0,3.09,1.49,1.56,i===1?"#eca7bf":"#b5bce4",.32);
    box(tram,x,.48,.762,2.92,.15,.05,"#7b7fbd",.04);
    for(let j=-1;j<=1;j++){
      box(tram,x+j*.76,1.04,.777,.60,.47,.041,"#6f7768",.052);
      box(tram,x+j*.76,1.042,.806,.50,.363,.027,"#c8aa79",.047,true);
      box(tram,x+j*.76,1.043,.824,.027,.363,.018,"#857a61",.008);
    }
    box(tram,x,1.54,-.1,1.93,.087,.80,"#747965",.04);
    box(tram,x,1.62,-.1,.44,.083,.28,"#8d8169",.022);
    box(tram,x-.84,.13,0,.40,.26,1.1,"#636189",.08);
    box(tram,x+.84,.13,0,.40,.26,1.1,"#636189",.08);
  }

  const buildings = [
    [-18,13,5.4,6.3,4,0,"MOSS & MILK"],[-12,15,4.5,7.1,3.8,1,"TEA STAND"],[-7,19,4.8,8.1,4.0,2,"PAPER & POST"],
    [9,16,5,7.4,4,3,"RADIO REPAIR"],[15,13,5.5,6,4.5,4,"SOFT THINGS"],[21,14,5,8.3,4,5,"JUNIPER BAKERY"],
    [-15,-12,5.9,7.7,4,4,"GARDEN HOUSE"],[-21,-15,5.6,9,4,3,"CLOCK HOUSE"],[16,-12,5.8,7.6,3.7,2,"SIGNAL WORKS"],
    [23,-12.4,4.3,7.7,4.7,0,"LINE DEPOT"],[-14,-23,6,8.8,4.2,1,"CITY RECORDS"],[15,-23,6,8.4,4.4,3,"MAKERS HALL"],
  ] as [number,number,number,number,number,number,string|null][];
  for(const [x,z,w,h,d,n,label] of buildings){
    const room=shopKeys.find(key=>rooms[key].entry.x===x&&Math.abs(rooms[key].entry.z-z-d/2)<.12);
    blocks.push(...house(set,x,z,w,h,d,n,label??undefined,room));
  }
  const horizon=group(scene);
  const nearStone=["#203245","#344254","#253344","#24374b"];
  const farStone=["#2b394b","#384556","#23384e","#394256"];
  for(let side=0;side<4;side++)for(let row=0;row<3;row++){
    const range=[43,70,102][row], frontage=row===0?8.4:11.7;
    const sideAxis=side%2===0,signOfSide=side<2?-1:1;
    for(let i=-6;i<=6;i++){
      const n=(i+6)*71+row*121+side*179;
      const across=i*frontage+(row%2)*3.8+(fixed(n+4)-.5)*2.1;
      if(row===0&&Math.abs(across)<4.0)continue;
      const depth=range+fixed(n+23)*6.7;
      const x=sideAxis?across:signOfSide*depth,z=sideAxis?signOfSide*depth:across;
      if(row===0&&!sideAxis&&Math.abs(z+12.4)<5.2)continue;
      const height=7+row*6+fixed(n+17)*(row===0?15:34),width=(row===0?4.7:5.7)+fixed(n+7)*3.4;
      const groupAt=group(horizon,x,0,z);
      if(!sideAxis)groupAt.rotation.y=signOfSide<0?Math.PI*.5:-Math.PI*.5;
      else if(signOfSide>0)groupAt.rotation.y=Math.PI;
      const color=(row===0?nearStone:farStone)[Math.floor(fixed(n+12)*4)];
      const part=(px:number,py:number,pz:number,w:number,h:number,depth:number,tone:string)=>{
        box(groupAt,px,py,pz,w,h,depth,tone,0,tone==="#efbb78"||tone==="#73c1df").userData.distant=true;
      };
      part(0,height*.45,0,width,height*.90,5.8,color);
      part(width*.07,height*.92,-.26,width*.73,height*.15,4.62,color);
      for(let floor=2;floor<height*.88;floor+=1.52){
        for(let bay=-2;bay<=2;bay++){
          const occupied=fixed(n+floor+bay*31);
          if(occupied<.49)continue;
          part(bay*width*.18,floor,2.918,width*.12,.48,.042,occupied>.81?"#efbb78":"#73c1df");
        }
      }
      if(n%4===0)part(0,height*.9,2.94,width,.105,.08,n%3?"#73c1df":"#efbb78");
      if(fixed(n+11)>.48)part(width*.18,height*1.04,-.42,.17,height*.13,.18,"#74776f");
    }
  }
  batch(horizon);

  // The tower is a public landmark. Its loose rings brighten as the neighbors contribute.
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
  blocks.push({x:terminal.position.x,z:terminal.position.z,w:.79,d:.75,height:1});
  const boq=group(set,dispatch.x,0,dispatch.z-.35);
  box(boq,0,.06,0,1.05,.12,.83,"#767b70",.06,false,"stone");
  box(boq,0,.68,0,.79,1.22,.66,"#637371",.10);
  box(boq,0,1.13,.37,.61,.29,.095,"#e7d58f",.05,true);
  box(boq,0,.83,.37,.31,.075,.08,"#d8ba8b",.025);
  sign(boq,"SIGNAL BOOTH","CHECK IN",0,1.63,.30,1.62,.57,"#ffffdb","#445b54");
  box(boq,0,1.65,.06,1.72,.62,.12,"#636e5e",.07);
  blocks.push({x:dispatch.x,z:dispatch.z-.35,w:.84,d:.72,height:1.72});
  const markers=Array.from({length:16},()=>{
    const marker=new T.Mesh(new T.CircleGeometry(.19,12),materialsFor("#dec271",true));
    marker.rotation.x=-Math.PI/2; marker.visible=false;scene.add(marker);return marker;
  });
  batch(set);set.add(horizon);
  return {set,dynamic,blocks,relays,markers,tram,towerGlow,core};
}

function buildQuay(scene:T.Scene,detail:number){
  const set=group(scene),blocks:Block[]=[];
  box(set,0,-.21,0,25,.42,23,"#8f9b86",.09,false,"stone");
  const sea=new T.MeshPhysicalMaterial({color:"#587c77",metalness:.45,roughness:.21,clearcoat:.84,clearcoatRoughness:.23,envMapIntensity:1.32,bumpMap:grain("stone"),bumpScale:.035});
  const water=box(set,0,-.24,0,190,.15,190,"#587c77",0);water.material=sea;water.userData.ground=true;
  for(const side of [-1,1]){
    for(let i=0;i<12;i++){
      const z=i*1.8-9.9;
      box(set,side*11.35,.36,z,.20,.72,.23,"#7d6b53",.045,false,"wood");
      box(set,side*11.35,.56,z-.71,.12,.105,1.66,"#b3a387",.03,false,"wood");
    }
    blocks.push({x:side*11.4,z:0,w:.20,d:22,height:.71});
    for(let i=0;i<4;i++){
      const x=side*(6.4+fixed(i+side)*3.2),z=4.8-i*4.7;
      tree(set,x,z,i%3===2?1:2,.87+fixed(i+3)*.45,detail);
      blocks.push({x,z,w:1.0,d:1.0,height:1.3});
    }
  }
  for(let i=0;i<21;i++)box(set,0,.025,10-i*1.01,5.58,.05,.985,"#9f9075",.035,false,"wood");
  for(const z of [10.6,-10.5]){
    box(set,0,.31,z,22.7,.62,.28,"#8d8c72",.05,false,"paver");
    blocks.push({x:0,z,w:22.7,d:.28,height:.62});
  }
  for(const x of [-3.4,3.4])for(const z of [7,2,-3,-7])lamp(set,x,z,"#ffdfab");
  for(const x of [-6.3,6.3])for(let i=0;i<3;i++){
    const z=-7+i*2.7;
    box(set,x,.26,z,3.52,.52,1.52,"#aa9473",.075,false,"brick");
    blocks.push({x,z,w:3.52,d:1.52,height:.52});
    for(let j=0;j<5;j++){
      const xx=x+(j-2)*.62;
      wire(set,[v(xx,.50,z),v(xx+.07,.91,z+.04),v(xx+.13,1.10,z-.05)],.035,"#778261");
      sphere(set,xx+.13,1.12,z-.05,.13,.11,.13,j%2?"#dac788":"#ba947f",false,"leaf");
    }
  }
  const locker=group(set,quayLocker.x,0,quayLocker.z-.55);
  box(locker,0,.62,0,1.03,1.24,.76,"#84745d",.065,false,"wood");
  box(locker,0,.61,.406,.85,1.08,.10,"#888b6d",.045,false,"wood");
  box(locker,0,.74,.465,.52,.36,.055,"#c7b783",.05,true);
  box(locker,.30,.44,.485,.13,.046,.102,"#695b46",.03);
  box(locker,0,1.27,0,1.15,.17,.87,"#68776b",.07,false,"wood");
  sign(locker,"TAPES","RETURN WHAT YOU BORROW",0,1.52,.2,1.69,.60,"#e8dec0","#536458");
  blocks.push({x:quayLocker.x,z:quayLocker.z-.55,w:1.03,d:.76,height:1.27});
  box(set,0,.42,quayDesk.z-.57,1.53,.84,.84,"#695944",.06,false,"wood");
  box(set,0,.88,quayDesk.z-.57,1.64,.14,.90,"#ab936d",.065,false,"wood");
  const mic=new T.Mesh(new T.CylinderGeometry(.036,.055,.48,8),materialsFor("#53584c"));mic.position.set(.33,1.15,quayDesk.z-.53);set.add(mic);
  sphere(set,.33,1.41,quayDesk.z-.53,.077,.113,.069,"#8f8568");
  box(set,-.37,1.013,quayDesk.z-.47,.43,.15,.33,"#758677",.035);
  box(set,-.37,1.096,quayDesk.z-.44,.17,.027,.08,"#d0c98a",.012,true);
  blocks.push({x:0,z:quayDesk.z-.57,w:1.53,d:.84,height:.84});
  for(const x of [-1.65,1.65])box(set,x,1.32,-8.8,.19,2.64,.23,"#80725a",.038,false,"wood");
  box(set,0,2.69,-8.8,3.76,.23,1.62,"#717e71",.12,false,"wood");
  sign(set,"LOWWATER","RECORDING DESK",0,2.54,-7.91,2.25,.79,"#f5e3bf","#535f53");
  for(let i=0;i<7;i++){
    const z=-13-i*1.35,x=(i%2?1:-1)*(6+i*.86);
    const h=2.1+i*.23;
    box(set,x,h*.5,z,2.7,h,2.3,"#a29c84",.11,false,"brick");
    box(set,x,h+.12,z,2.94,.24,2.60,"#686f63",.08,true);
    box(set,x,h*.56,z+1.16,1.15,.59,.06,"#dac383",.06,true);
  }
  for(const side of [-1,1]){
    box(set,side*1.4,1.13,quayGate.z,.16,2.26,.18,"#6c6953",.045,false,"wood");
    box(set,side*1.4,2.27,quayGate.z,.33,.23,.31,"#efc983",.077,true);
  }
  sign(set,"SIGNAL SQUARE","RETURN TRAIN",0,2.63,quayGate.z-.055,2.30,.66,"#ece5ca","#5d6454");
  batch(set);set.visible=false;
  return {id:"quay" as const,set,blocks,note:quayDesk,windows:[] as T.Group[]};
}
export function buildRooms(scene:T.Scene,keys:Room[]=roomKeys,detail=1){
  return keys.map(id=>{
    if(id==="quay")return buildQuay(scene,detail);
    const spec=rooms[id], set=group(scene), blocks:Block[]=[],windows:T.Group[]=[];
    const carriage=id==="car";
    box(set,0,-.15,0,9,.30,11,"#5b594e",.08);
    for(let i=0;i<17;i++)for(let j=0;j<4;j++)
      box(set,(i-8)*.52,.018,(j-1.5)*2.69,.508,.034,2.67,carriage?"#777a73":i%4===0?"#aa8b69":spec.floor,.012,false,carriage?"paver":"wood");
    for(const [x,z,w,d] of [[-4.42,0,.18,11],[4.42,0,.18,11],[0,-5.42,9,.18],[-2.63,5.42,3.75,.18],[2.63,5.42,3.75,.18]]){
      const h=z>5?.62:2.72;
      box(set,x,h*.5,z,w,h,d,spec.wall,.04,false,"stone");
      box(set,x,.19,z,w+.047,.17,d+.055,"#71614e",.018);
      blocks.push({x,z,w,d,height:h});
    }
    const fixture=(x:number,z:number,w:number,d:number,h:number,c:string)=>{
      box(set,x,h*.5,z,w,h,d,c,.11,false,"cloth");
      blocks.push({x,z,w,d,height:h});
    };
    const colors=["#9b765c","#ac997c","#817b62","#a77b68"];
    if(carriage){
      for(const side of [-1,1])for(let i=0;i<3;i++){
        const x=side*2.7,z=.5-i*1.7;
        fixture(x,z,1.75,1.12,.55,"#7a8b75");
        box(set,x,.77,z-.41,1.76,.51,.21,"#879487",.12,false,"cloth");
        box(set,x,1.29,z,1.66,.05,.065,"#b2a189",.022);
        box(set,side*4.27,1.91,z,.11,.98,1.49,"#656b5a",.087);
        const window=group(set,side*4.199,1.91,z);
        window.rotation.y=side*Math.PI*.5;
        box(window,0,0,0,1.29,.70,.031,"#92a5a8",.075,true);
        for(let j=0;j<3;j++)box(window,(j-1)*.42,-.18,.023,.26,.20,.023,"#aab295",.027);
        windows.push(window);
      }
      wire(set,[v(-1.6,2.44,4.4),v(-1.6,2.44,0),v(-1.6,2.44,-4.4)],.038,"#bfae88");
      wire(set,[v(1.6,2.44,4.4),v(1.6,2.44,0),v(1.6,2.44,-4.4)],.038,"#bfae88");
    }else{
      fixture(-2.58,-2.49,2.18,1.15,.91,"#8a684d");
      fixture(2.87,-2.90,1.88,1.21,.86,"#6e7261");
      const pantry=["kitchen","tea","bakery"].includes(spec.kind);
      const utility=["radio","signal","clock","depot"].includes(spec.kind);
      const paper=["post","records","makers"].includes(spec.kind);
      for(const side of [-1,1]){
        const x=side*2.66;
        box(set,x,1.57,-5.29,2.42,.089,.41,"#8b7660",.017,false,"wood");
        box(set,x,2.12,-5.29,2.42,.089,.42,"#8b7660",.017,false,"wood");
        for(let i=0;i<8;i++){
          const xx=x+(i-3.5)*.26,y=1.69+(i%2)*.54,z=-5.12;
          if(utility){
            box(set,xx,y,z,.20,.21,.27,colors[i%4],.034);
            box(set,xx,y+.023,z+.143,.14,.076,.03,"#e0bb75",.011,i%3===0);
          }else if(paper){
            const book=box(set,xx,y,z,.116,.36,.253,colors[(i+side+4)%4],.022,false,"cloth");
            book.rotation.z=(i%3-1)*.18;
          }else{
            sphere(set,xx,y,z,.089,.148,.098,colors[i%4],false);
            box(set,xx,y+.14,z,.15,.033,.15,"#bab398",.01);
          }
        }
      }
      if(pantry){
        fixture(-2.37,1.42,1.24,.82,.64,"#816852");
        for(const x of [-2.66,-2.15]){
          sphere(set,x,.685,1.47,.137,.037,.13,"#bfb498",false);
          sphere(set,x,.764,1.47,.078,.074,.080,id==="bakery"?"#b78a57":"#d1c09e",false);
        }
        for(let i=0;i<7;i++)sphere(set,-3.26+i*.19,1.01,-2.39,.087,.073,.11,id==="bakery"?"#b58b5e":"#cab991",false);
      }else if(utility){
        fixture(-2.44,1.05,1.56,.79,.79,"#6b7367");
        for(let i=0;i<4;i++){
          box(set,-2.88+i*.26,.93,1.04,.21,.22,.23,colors[i],.03);
          box(set,-2.88+i*.26,.95,1.17,.085,.036,.021,"#efd290",.01,i%2===0);
        }
        wire(set,[v(-2.86,.89,1),v(-2.50,.95,.82),v(-2.12,.86,1.08)],.019,"#927b62");
      }else if(spec.kind==="garden"){
        for(const x of [-2.8,2.93]){
          fixture(x,1.7,.75,.73,.51,"#93775b");
          for(let i=0;i<6;i++){
            const dx=(i-2.5)*.089;
            wire(set,[v(x,.55,1.71),v(x+dx,.87,1.72)],.016,"#718367");
            sphere(set,x+dx,.92,1.72,.082,.079,.054,i%2?"#e1cf95":"#bb9a86",false);
          }
        }
      }else{
        fixture(-2.68,1.26,1.62,.63,.63,"#9b7c62");
        for(let i=0;i<5;i++)box(set,-3.09+i*.216,.68,1.24,.17,.065,.26,colors[(i+1)%4],.018,false,"cloth");
      }
      for(let i=0;i<2;i++){
        const x=(i===0?-1:1)*2.41;
        box(set,x,2.03,-5.29,1.72,.56,.062,spec.wall,.037,false,"stone");
        box(set,x,1.88,-5.23,1.66,.075,.12,"#9a826b",.014,false,"wood");
      }
    }
    box(set,0,.051,4.74,1.48,.038,1.27,"#ab8d63",.06,false,"cloth");
    for(const signX of [-1,1])box(set,signX*.83,1.79,4.4,.14,.32,.14,"#ebcf91",.045,true);
    const note={x:0,z:-2.59};
    fixture(0,-3.24,1.0,.67,.83,"#8b6e54");
    box(set,0,.883,-3.16,.58,.018,.34,"#dfd4b3",.03);
    sign(set,spec.name.toUpperCase(),carriage?"NEXT STOP · LOWWATER":"OPEN LATE",0,2.08,-5.28,2.60,.75,"#ffedc7",carriage?"#58685e":"#656352");
    if(carriage)box(set,0,1.11,-3.35,.11,.28,.09,"#d3a56e",.032,true);
    batch(set);set.visible=false;
    return {id,set,blocks,note,windows};
  });
}

export type Flower = ReturnType<typeof makeFlower>;
export type FlowerColor = { petals:string; petalsLight:string; face:string; stem:string; gear:string; count:number };
export const flowerPalette: Record< Ward | "sonia",FlowerColor> = {
  sonia:{ petals:"#f7b64f",petalsLight:"#ffe68b",face:"#ffdd82",stem:"#739c78",gear:"#295065",count:14 },
  canal:{ petals:"#db759f",petalsLight:"#ffb9cd",face:"#ffc437",stem:"#6ca59e",gear:"#865b95",count:6 },
  market:{ petals:"#e87767",petalsLight:"#ffb05f",face:"#c2ca7a",stem:"#7ca88c",gear:"#b0637d",count:9 },
  station:{ petals:"#8479c4",petalsLight:"#c6aafa",face:"#d6b9df",stem:"#81a7a2",gear:"#586391",count:7 },
};
export function makeFlower(scene:T.Object3D, palette:FlowerColor, scale:number){
  const {petals:color,petalsLight,face,stem,gear,count}=palette;
  const root=group(scene);
  root.scale.setScalar(scale);
  const body=group(root,0,.65,0);
  sphere(body,0,.24,0,.24,.48,.22,stem);
  sphere(body,0,.25,.14,.16,.34,.11,"#b3cfad");
  const back=group(body,0,.3,-.13);
  box(back,0,0,-.11,.48,.48,.28,gear,.11,false,"cloth");
  box(back,0,.04,-.267,.35,.26,.035,"#9f9fd8",.048);
  box(back,0,.04,-.294,.18,.043,.018,"#c2f4df",.017,true);
  box(back,0,-.11,-.282,.31,.17,.08,gear,.04,false,"cloth");
  box(back,0,-.07,-.328,.25,.028,.013,"#bead91",.009);
  for(const side of [-1,1]){
    box(back,side*.235,-.06,-.13,.096,.24,.21,"#838674",.035,false,"cloth");
    box(back,side*.14,-.13,-.331,.048,.064,.021,"#a08b62",.008);
  }
  wire(back,[v(-.083,.20,-.16),v(-.072,.276,-.16),v(.064,.276,-.16),v(.083,.20,-.16)],.020,"#9c917b",false,"cloth");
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
  const rays:T.Group[]=[];
  for(let i=0;i<count;i++){
    const angle=i*Math.PI*2/count;
    const petal=group(head,Math.sin(angle)*.36,Math.cos(angle)*.36,-.022+(i%3)*.014);
    petal.rotation.z=-angle;
    petal.rotation.x=(i%3-1)*.115;
    rays.push(petal);
    const shape=new T.Shape();
    shape.moveTo(-.054,0);
    shape.bezierCurveTo(-.16,.085,-.24,.22,-.207,.351);
    shape.bezierCurveTo(-.184,.503,.121,.556,.197,.367);
    shape.bezierCurveTo(.234,.235,.157,.083,.052,0);
    shape.closePath();
    const g=new T.ExtrudeGeometry(shape,{depth:.058,steps:1,curveSegments:9,bevelEnabled:true,bevelThickness:.036,bevelSize:.040,bevelSegments:3});
    const points=g.getAttribute("position");
    for(let n=0;n<points.count;n++){
      const y=points.getY(n);
      const x=points.getX(n),u=y/.55;
      // A cupped blade with a raised midrib and a curled tip.
      const taper=count>=12?.64-.23*u:count===7?.92-.4*u:count===9?.84:1;
      points.setX(n,x*taper);
      points.setZ(n,points.getZ(n)+x*x*1.45-.14*u*u+.028*Math.cos(x*18)*u);
    }
    g.computeVertexNormals();
    const petalMat=materialsFor(i%3===0?petalsLight:color,false,"leaf");
    petalMat.roughness=.43;
    const mesh=new T.Mesh(g,petalMat);
    mesh.scale.set(1,(count===7&&i%2?.66:count===6?.84:1)*(.89+(i%4)*.047),.76);petal.add(mesh);
  }
  sphere(head,0,0,.065,.446,.422,.27,face);
  sphere(head,0,-.015,.205,.346,.326,.165,face);
  const eyeGroups=[-1,1].map(dir=>{
    const e=group(head,dir*.148,.043,.322);
    sphere(e,0,0,0,.107,.123,.039,"#fff8e8");
    sphere(e,.019,.019,.029,.069,.080,.025,"#2c2632");
    sphere(e,-.008,.051,.051,.020,.024,.009,"#fffbeb");
    sphere(head,dir*.251,-.075,.293,.069,.036,.017,"#eea6a4");
    return e;
  });
  const smile=wire(head,[v(-.072,-.103,.359),v(-.038,-.14,.365),v(.023,-.147,.37),v(.075,-.101,.358)],.014,"#6b4d44");
  const quietMouth=wire(head,[v(-.055,-.126,.362),v(0,-.123,.374),v(.056,-.128,.362)],.012,"#665147");
  quietMouth.visible=false;
  const legs=[-1,1].map(dir=>{
    const hip=v(dir*.123,.67,0);
    const calf=new T.Mesh(unitLeg,materialsFor(stem));
    const thigh=new T.Mesh(unitLeg,materialsFor(stem));
    root.add(calf,thigh);
    const shoe=group(root);
    box(shoe,0,.038,.080,.274,.058,.45,"#60554a",.028);
    box(shoe,0,.069,.083,.267,.046,.445,"#d5c7a7",.021);
    box(shoe,0,.116,.059,.25,.122,.392,gear,.055,false,"cloth");
    box(shoe,0,.113,.216,.247,.092,.151,"#a79b82",.044);
    box(shoe,0,.149,-.071,.224,.134,.123,gear,.052,false,"cloth");
    for(const side of [-1,1]){
      box(shoe,side*.128,.107,.006,.018,.038,.159,"#c5b285",.011);
      for(let i=0;i<4;i++)box(shoe,side*.131,.037,i*.092-.07,.018,.023,.047,"#4f4b42",.008);
    }
    for(let i=0;i<3;i++){
      const z=.025+i*.041;
      wire(shoe,[v(-.064,.167,z-.014),v(0,.181,z),v(.064,.167,z+.012)],.009,"#e6d5aa",false,"cloth");
    }
    return {dir,hip,calf,thigh,shoe};
  });
  root.traverse(o=>{if(o instanceof T.Mesh){o.castShadow=true;o.receiveShadow=true;}});
  return {root,body,leafs,head,rays,eyeGroups,legs,smile,quietMouth,phase:0,weight:0,airBlend:0,gaitSpeed:0};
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
  const {legs,body,head,leafs,eyeGroups}=f;
  f.gaitSpeed=T.MathUtils.damp(f.gaitSpeed,speed,13,dt);
  f.weight=T.MathUtils.damp(f.weight,T.MathUtils.clamp(speed/1.3,0,1),14,dt);
  f.airBlend=T.MathUtils.damp(f.airBlend,air?1:0,air?19:20,dt);
  const walk=f.weight, airborne=f.airBlend, gait=f.gaitSpeed;
  const run=T.MathUtils.clamp((gait-2.4)/2.5,0,1);
  f.phase=(f.phase+Math.min(1.92,gait/(2.20+run*.81))*dt*(1-airborne))%1;
  const beat=f.phase*Math.PI*2, idle=quiet?0:(1-walk)*(1-airborne)*Math.sin(t*2.4);
  body.position.y=.65+(quiet?0:Math.sin(beat*2)*.023*walk*(1-airborne))+.016*airborne-run*.036+idle*.007;
  body.rotation.x=T.MathUtils.lerp(walk*.06+run*.145,-.13,airborne);
  body.rotation.z=quiet?0:Math.sin(beat)*walk*(1-airborne)*.024;
  head.rotation.z=quiet?0:Math.sin(beat)*walk*(1-airborne)*.048+idle*.012;
  head.rotation.x=T.MathUtils.lerp(-.022*walk,.09,airborne);
  for(let i=0;i<legs.length;i++){
    const leg=legs[i];
    const contact=.65-run*.175;
    const stride=(.41+Math.min(3.8,gait)*.19)*walk;
    const {z:step,lift:stepLift,roll}=gaitStep((f.phase+i*.5)%1,contact,stride,(.105+run*.147)*walk);
    const z=T.MathUtils.lerp(step,i===0?.23:-.06,airborne);
    const lift=air?T.MathUtils.lerp(stepLift,i===0?.24:.12,airborne):stepLift*(1-airborne);
    leg.shoe.position.set(leg.dir*.142,lift,z);
    leg.shoe.rotation.x=roll*(.20+run*.23)*(1-airborne);
    ankle.set(leg.dir*.142,.12+lift,z);
    leg.hip.y=body.position.y+.02;
    knee.copy(leg.hip).lerp(ankle,.52);
    knee.z+=.102+lift*.30;
    bone(leg.thigh,leg.hip,knee);bone(leg.calf,knee,ankle);
    leafs[i].rotation.x=T.MathUtils.lerp(Math.sin(beat+i*Math.PI)*.49*walk,-.40,airborne);
    leafs[i].rotation.z=leg.dir*(airborne*.20+idle*.025);
  }
  f.rays.forEach((ray,i)=>{
    ray.rotation.x=(i%3-1)*.115+airborne*.32+(quiet?0:.038*Math.sin(t*2.3+i*.72)+.05*walk*Math.sin(beat+i));
  });
  const blinkTime=Math.abs((t+f.root.id*.71)%4.84-4.68);
  const blink=quiet?1:1-.9*(1-T.MathUtils.smoothstep(blinkTime,.008,.102));
  eyeGroups.forEach(e=>e.scale.y=blink);
}
