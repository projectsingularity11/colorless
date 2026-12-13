import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import fleet from './fleet.b64?raw'
import {unpack} from './city'

const V=T.Vector3
const models={}
function paint(geo,color){
 const c=new T.Color(color),data=[]
 for(let i=0;i<geo.attributes.position.count;i++)data.push(c.r,c.g,c.b)
 geo.setAttribute('color',new T.Float32BufferAttribute(data,3))
 return geo
}
function finish(geos){
 const g=mergeGeometries(geos)
 g.computeVertexNormals()
 return new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.65}))
}
export async function loadFleet(){
 const data=JSON.parse(new TextDecoder().decode(await unpack(fleet)))
 for(const [name,parts] of Object.entries(data)){
  models[name]=finish(parts.map(([color,v,f])=>{
   const geo=new T.BufferGeometry(),p=[]
   for(const face of f)for(const k of face){let [x,y,z]=v[k];p.push(x/100,z/100,y/100)}
   geo.setAttribute('position',new T.Float32BufferAttribute(p,3))
   return paint(geo,'#'+color)
  }))
 }
 for(const [i,hue] of ['#f85244','#157788','#e5972d'].entries()){
  const poles=[]
  const tube=(r1,r2,h,y,color)=>poles.push(paint(new T.CylinderGeometry(r1,r2,h,12).toNonIndexed().translate(0,y,0),color))
  tube(.22,.27,3.85,1.72,'#643d35')
  for(let j=0;j<9;j++)tube(.241,.241,.32,.93+j*.32,j%2?hue:'#fff0c9')
  tube(.31,.3,.14,3.83,'#382c41')
  tube(0,.29,.47,4.11,'#e9a042')
  models[i]=finish(poles)
 }
}
export function boat(large=false){
 const ship=new T.Group(),size=large?6:4
 ship.add(models[large?'ferry':'gondola'].clone())
 const wake=[]
 for(const sign of [-1,1])for(let j=0;j<4;j++){
  const r=new T.PlaneGeometry(.042+j*.012,2+j*.39).rotateX(-Math.PI/2).rotateY(-sign*.21)
  wake.push(paint(r.translate(sign*((large?1.33:.55)+j*.245),.085,-size*.45-j*.88),'#aeeadd'))
 }
 const foam=finish(wake);foam.material=new T.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.56,depthWrite:false,side:T.DoubleSide})
 ship.add(foam);ship.userData.foam=foam
 return ship
}
export function stop(i){
 const landing=new T.Group()
 const ferry=boat(false)
 ferry.userData.foam.visible=false
 landing.add(ferry)
 for(const z of [-3,3]){
  let pole=models[i%3].clone()
  pole.position.set(1.4,0,z)
  landing.add(pole)
 }
 return landing
}
export function letter(){
 const g=new T.Group()
 for(let i of [-1,1]){
  const page=new T.Mesh(new T.PlaneGeometry(.85,1.23),new T.MeshBasicMaterial({color:i===1?'#fff8d0':'#ffd573',side:T.DoubleSide}))
  page.position.set(.404*i,0,.1);page.rotation.y=-i*.3
  for(let j=0;j<5;j++){
   const line=new T.Mesh(new T.PlaneGeometry(.62-j*.036,.027),new T.MeshBasicMaterial({color:'#533844'}))
   line.position.set(0,.36-j*.135,.01);page.add(line)
  }
  g.add(page)
 }
 return g
}
export function life(scene,path){
 const ships=[],gulls=[],span=path.getLength()
 for(let i=0;i<13;i++){
  let hull=boat(i%4===0)
  ships.push(hull);scene.add(hull)
 }
 const wing=new T.BufferGeometry()
 wing.setAttribute('position',new T.Float32BufferAttribute([0,0,0,.54,.16,-.14,1,.02,.23,0,0,0,.54,.16,-.14,.43,.12,.16],3))
 const feathers=new T.MeshBasicMaterial({color:'#fff0d5',side:T.DoubleSide})
 for(let i=0;i<16;i++){
  const gull=new T.Group()
  for(const s of [-1,1]){
   const w=new T.Mesh(wing,feathers)
   w.scale.x=s;gull.add(w)
  }
  scene.add(gull);gulls.push(gull)
 }
 const posts=[]
 for(let i=1;i<42;i++){
  const u=i/43,r=path.getPointAt(u),f=path.getTangentAt(u)
  const side=(i%2?-1:1)*(16+Math.sin(i*4)*1.3)
  for(const delta of [-1,1]){
   const pole=models[i%3].clone()
   pole.position.copy(r).addScaledVector(new V(-f.z,0,f.x),side).addScaledVector(f,delta*2.7)
   pole.scale.y=.76+.15*Math.sin(i)
   scene.add(pole);posts.push(pole)
  }
 }
 return (t,eye)=>{
  ships.forEach((h,i)=>{
   const d=i%2?1:-1,u=((i+.55)/ships.length+d*t*(i%4?1.56:2.8)/span+1000)%1
   const p=path.getPointAt(u),f=path.getTangentAt(u)
   h.visible=p.distanceToSquared(eye)<61000
   if(!h.visible)return
   h.position.copy(p).addScaledVector(new V(-f.z,0,f.x),d*12.4)
   h.position.y=.06*Math.sin(t*2+i)
   h.rotation.set(0,Math.atan2(f.x*d,f.z*d),.026*Math.sin(t*1.68+i))
   h.userData.foam.scale.z=1+.1*Math.sin(t*3+i)
  })
  posts.forEach(p=>p.visible=p.position.distanceToSquared(eye)<34000)
  gulls.forEach((g,i)=>{
   const a=i*2.4+t*(.15+i*.003)
   g.position.set(eye.x+Math.sin(a)*(17+i),10+Math.sin(a*2)*2+i*.61,eye.z+Math.cos(a)*(17+i))
   g.rotation.y=a+Math.PI*.5
   g.children.forEach(w=>w.rotation.z=w.scale.x*(.16+.48*Math.sin(t*5+i)*Math.max(0,Math.sin(a*2))))
  })
 }
}
