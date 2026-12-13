import * as T from 'three'
import {site,build} from './city'
import {bloom} from './flower'
import {scatter} from './scatter'
import {printPass,skyShader} from './print'
import {boat,loadFleet,stop,letter,life} from './lagoon'
import {passages,nearest,valid,objective} from './passages'
const V=T.Vector3,clamp=T.MathUtils.clamp,damp=T.MathUtils.damp
const canvas=document.querySelector('canvas'),gl=new T.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance'})
const print=printPass(gl)
const scene=new T.Scene(),cam=new T.PerspectiveCamera(57,1,.46,980)
const scatterSeeds=scatter(scene)
const cast=new T.Scene(),portrait=new T.OrthographicCamera(-1,1,1,-1,.01,30)
portrait.position.z=9
const flowers=[0,1,2,3].map(bloom)
cast.add(...flowers)
const sun=new T.DirectionalLight('#ffe0a7',2.1),fill=new T.HemisphereLight('#dcecff','#c2a288',1.75)
sun.position.set(-140,210,-130)
scene.add(sun,fill)
const sky=new T.Mesh(new T.SphereGeometry(850,32,24),new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,uniforms:{horizon:{value:new T.Color('#ffdcad')},top:{value:new T.Color('#363075')}},
  vertexShader:`varying vec3 ray;
    void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:skyShader
}))
scene.fog=new T.FogExp2('#eed7bd',.0068)
sky.renderOrder=-5;scene.add(sky)
const routes=[
 [[1146,1005],[1270,1099],[1359,1149],[1464,1214],[1623,1328],[1719,1456],[1751,1530],[1777,1642]],
 [[1777,1642],[1777,1685],[1764,1721],[1747,1748],[1715,1787],[1632,1882],[1580,1935],[1505,1995]],
 [[1505,1995],[1401,2059],[1294,2125],[1160,2185],[1022,2240],[925,2278],[825,2318]],
 [[825,2318],[1160,2185],[1294,2125],[1505,1995],[1580,1935],[1632,1882],[1715,1787],[1747,1748],[1764,1721],[1777,1685],[1777,1642]]
]
const keys=new Set(),objects=new T.Group(),player=new T.Group()
scene.add(objects,player)
const pilot=bloom(0),company=[1,2,3].map(bloom)
player.add(pilot,...company)
const lamp=new T.DirectionalLight('#ffc488',1.55)
lamp.position.set(200,100,45);scene.add(lamp)
const backdrop=new T.CatmullRomCurve3([...routes[0],...routes[1].slice(1),...routes[2].slice(1)].map(([x,z])=>site(x,z)))
let id=0,phase='title',seen=[],route,length,path=0,speed=0,side=0,height=3,near=-1,focus=0
let dirty=true
let then=0,t=0,quiet=false,scale=1,arrive,water,fleet,ferry,back=false,assisted=false
let talker=0,friend=1,tilt=0,swing=0,lean=0,pressed=false,turn=0,shade=1.1
const forward=new V(),right=new V(),pos=new V(),mark=new V()
let joyX=0,joyY=0
const axisAt=s=>route.getTangentAt(clamp(s/length,0,1))
function point(s,x,y){
 const v=axisAt(s)
 return route.getPointAt(clamp(s/length,0,1)).add(new V(-v.z*x,y,v.x*x))
}
export function resize(){
 dirty=true
 cam.aspect=innerWidth/innerHeight
 cam.fov=cam.aspect<.82?72:56;cam.updateProjectionMatrix()
 portrait.left=-cam.aspect;portrait.right=cam.aspect;portrait.updateProjectionMatrix()
 gl.setPixelRatio(Math.min(devicePixelRatio,1.25,1680/innerWidth)*scale)
 gl.setSize(innerWidth,innerHeight,false)
}
addEventListener('resize',resize);resize()
addEventListener('pageshow',()=>{dirty=true})
document.addEventListener('visibilitychange',()=>{dirty=true})
canvas.addEventListener('webglcontextrestored',resize)
export function settings(p){scale=p.scale;quiet=p.quiet;assisted=!!p.assist;resize()}
const models=[]
export async function load(n){
 if(!water){
  const [draw]=await Promise.all([build(scene),loadFleet()])
  water=draw;fleet=life(scene,backdrop)
  ferry=boat(true);ferry.scale.setScalar(.66);player.add(ferry)
  for(let i=0;i<5;i++)models.push(stop(i))
  for(let i=0;i<3;i++)models.push(letter())
 }
 id=n;friend=n%3+1
 route=new T.CatmullRomCurve3(routes[n].map(([x,z])=>site(x,z)),false,'centripetal')
 length=route.getLength()
 sun.color.set(['#ffdab6','#f6bcac','#ffe7c3','#ffd68b'][id])
 sky.material.uniforms.horizon.value.set(['#ffae81','#c389b4','#ffb29e','#ffd98f'][id])
 sky.material.uniforms.top.value.set(['#393383','#30236e','#395ba5','#3998bd'][id])
 scene.fog.color.copy(sky.material.uniforms.horizon.value)
 sun.intensity=[2.33,1.37,2.04,2.73][id]
 objects.clear()
 passages[id].forEach(([u,x,y],i)=>{
   const object=id===2&&i<3?models[5+i]:id===3&&i<3?flowersAt(i):models[i]
   object.position.copy(point(u*length,id>=2&&i<3?x:Math.sign(x)*9.4,0))
   const dir=axisAt(u*length)
   object.rotation.set(0,Math.atan2(dir.x,dir.z)+(x>0&&!(id>=2&&i<3)?Math.PI:0),0)
   if(id>=2&&i<3)object.rotation.y+=Math.PI
   objects.add(object)
 })
}
const waiting=[1,2,3].map(bloom)
function flowersAt(i){return waiting[i]}
export function speak(name){
 dirty=true
 talker=['Sonia','Mina','Tory','Iris'].indexOf(name)
 if(talker>0)friend=talker
}
export function mode(m){
 dirty=true;phase=m;keys.clear();joyX=joyY=0;pressed=back=false;speed=0;tilt=swing=0
}
export function contact(fn){arrive=fn}
export function total(){return passages[id].length}
export function control(k,on){
 if(k===' '&&on&&!keys.has(k)&&near!==-1){arrive(near);return}
 if(on)keys.add(k);else keys.delete(k)
}
export function stick(x,y){joyX=x;joyY=y}
export function guide(on,reverse=false){pressed=on;back=reverse}
export function drag(x,y){swing=clamp(swing-x*.005,-1.3,1.3);tilt=clamp(tilt-y*.004,-.46,.58)}
export function reset(list=[],checkpoint=false){
 seen=list.slice()
 const last=passages[id][seen.at(-1)]
 path=last?last[0]*length:0
 side=last?last[1]:0;height=id===1?1:last?last[2]:3
 speed=0;near=-1;tilt=swing=lean=0
 focus=nearest(id,path/length,seen)??0
}
export function advance(n){seen.push(n);near=-1;focus=nearest(id,path/length,seen)??0}
export function interact(){if(near!==-1)arrive(near)}
export function select(n){if(valid(id,n,seen))focus=n}
function altitude(i){
 const y=passages[id][i][2]
 return id>=2&&i<3?y+.58*Math.sin(t*1.6+i):y
}
function write(selector,text){
 const el=document.querySelector(selector)
 if(el&&el.textContent!==text)el.textContent=text
}
function travel(dt){
 const has=(...k)=>+k.some(a=>keys.has(a))
 const steer=has('d','arrowright')-has('a','arrowleft')+joyX
 const lift=has('e','arrowup')-has('q','arrowdown')-joyY
 const [u,x]=passages[id][focus],y=altitude(focus)
 const end=u*length
 const go=pressed||has('w'),reverse=back||has('s')
 const along=reverse?-1:go?1:0
 const assist=assisted&&along
 const approach=point(path,0,0)
 const narrow=(id===1||id===3)&&Math.hypot(approach.x+8,approach.z-9)<23
 turn=damp(turn,assist?clamp(x-side,-1,1):steer,id===1?4:12,dt)
 side=clamp(side+dt*(id===1?4.8:7.4)*turn,-7.15,7.15)
 if(id!==1){
  const glide=assist?clamp(y-height,-1,1):lift
  height=clamp(height+dt*5.6*glide,1.55,11.5)
  if(narrow)height=Math.min(height,4.7)
 }
 lean=damp(lean,turn,7,dt)
 let want=(assist?Math.sign(end-path):along)*(id===1?6.2:has('shift')?14:9.2)
 if(Math.abs(end-path)<13&&want*(end-path)>0)want*=clamp(Math.abs(end-path)/12,.19,1)
 speed=damp(speed,want,id===1?3.9:7,dt)
 path=clamp(path+dt*speed,0,length)
 if(assist&&Math.abs(end-path)<1.6){path=end;speed=0}
 const dx=x-side,dy=y-height,dz=end-path
 const dist=Math.hypot(dx,dy,dz)
 near=-1
 let best=Infinity
 passages[id].forEach(([at,across],i)=>{
  if(seen.includes(i))return
  const delta=Math.abs(path-at*length)
  if(delta<5.8&&Math.abs(side-across)<2.65&&Math.abs(altitude(i)-height)<2.15&&delta<best){
   near=i;best=delta
  }
 })
 const dir=[Math.abs(dz)>5.8?dz>0?'Forward':'Reverse':'',Math.abs(dx)>2.65?dx>0?'Right':'Left':'',Math.abs(dy)>2.15?dy>0?'Rise':'Lower':''].filter(Boolean)
 write('#hint',near===focus?passages[id][near][3]:dir.join('  ·  '))
 write('#aim',passages[id][focus][3]+'   /   '+Math.round(dist)+' m')
 write('#mission',objective(id,seen))
 const action=document.querySelector('#use')
 if(action){
   action.hidden=near<0
   if(near>=0)write('#use',passages[id][near][4])
 }
}
function render(ms){
 requestAnimationFrame(render)
 if(!water||document.hidden||(!dirty&&ms-then<1600&&phase!=='fly'&&(quiet||phase==='brief'||phase==='pause'||phase==='job'||phase==='visit'||phase==='atlas'))||ms-then<(quiet?32:15))return
 dirty=false
 const dt=Math.min(.135,(ms-then)/1000);then=ms
 if(!quiet)t+=dt
 const home=phase==='title',fly=phase==='fly',vert=cam.aspect<.85
 if(fly)travel(dt)
 objects.visible=player.visible=fly
 scatterSeeds(phase==='farewell',dt,quiet)
 if(phase==='farewell'){
   cam.position.set(-26.7,4.3,31.3)
   cam.lookAt(-22.8,.03,26.33)
 }else if(home){
   cam.position.set(-49+Math.sin(t*.11)*2,9+Math.cos(t*.13)*1.1,44)
   cam.lookAt(6,8,-4)
 }else{
   forward.copy(axisAt(path));right.set(-forward.z,0,forward.x)
   pos.copy(point(path,side,height))
   cam.position.copy(pos).addScaledVector(forward,id===1?-11:-6.5)
   cam.position.y+=id===1?4.12:1.62
   mark.copy(pos).addScaledVector(forward,8).addScaledVector(right,Math.tan(swing)*8)
   mark.y+=tilt*11+(id===1?-.82:.65)
   cam.lookAt(mark)
   if(!keys.has('c')){swing=damp(swing,0,2,dt);tilt=damp(tilt,0,2,dt)}
 }
 if(fly){
   player.position.copy(pos)
   player.rotation.y=Math.atan2(forward.x,forward.z)
   ferry.visible=id===1
   ferry.position.set(0,-.99+.05*Math.sin(t*2),0)
   ferry.rotation.set(0,lean*.18,.037*Math.sin(t*1.7)-lean*.07)
   pilot.position.set(0,(id===1?1.88:0)+.09*Math.sin(t*2),id===1?-2.73:0)
   pilot.rotation.set(0,Math.PI+lean*.32,lean*.32)
   pilot.scale.setScalar(id===1?.63:.71)
   pilot.userData.pose(t,id===3?1:id===0?-1:0,false)
   company.forEach((f,i)=>{
    f.visible=id===3&&seen.includes(i)
    if(!f.visible)return
    f.scale.setScalar(.41)
    f.position.set([1.6,-1.6,0][i],i===2?1.34:.35+.17*Math.sin(t*3+i),.47+i*.52)
    f.rotation.y=Math.PI;f.userData.pose(t,1,false)
   })
   objects.children.forEach((o,i)=>{
     o.visible=!seen.includes(i)
     if(id>=2&&i<3){
      o.position.y=altitude(i)
      o.rotation.z=.13*Math.sin(t*2+i)
      if(id===3)o.userData.pose(t,0,false)
     }else{o.position.y=.07*Math.sin(t*1.6+i);o.rotation.z=.02*Math.sin(t*2+i)}
   })
   cam.updateMatrixWorld()
   const o=objects.children[focus]
   const p=o.position.clone().add(new V(0,id>=2&&focus<3?1.38:4.6,0)).project(cam)
   const tag=document.querySelector('#aim')
   if(tag){
     const behind=p.z>1||p.z< -1
     tag.style.left=(behind?50:clamp(50+p.x*50,vert?28:14,vert?72:86))+'%'
     tag.style.top=(behind?29:clamp(50-p.y*50,vert?26:20,61))+'%'
     tag.classList.toggle('here',near===focus)
   }
 }
 sky.position.copy(cam.position);water(t,cam.position);fleet(t,cam.position)
 const talk=phase==='talk'
 flowers.forEach((f,i)=>{
   f.visible=home&&i===0||talk&&(i===0||i===friend)
   if(!f.visible)return
   const size=home?(vert?Math.min(.248,cam.aspect*.48):Math.min(.46,cam.aspect*.345)):vert?cam.aspect*.32:.288
   f.scale.setScalar(size*(talk&&talker===i?1.085:1))
   const x=home?(vert?0:cam.aspect*.538):(i?1:-1)*(vert?cam.aspect*.44:.49)
   const y=home?(vert?.629:.18):.26
   f.position.set(x,y+.023*Math.sin(t*1.95+i),0)
   f.rotation.set(.025,home?-.25:i?-.24:.24,(home?-.123:0)+.046*Math.sin(t*1.6+i))
   f.userData.pose(t,home||id===3?1:i?0:-1,talk&&talker===i)
 })
 const tone=home?1.24:[.84,.64,.94,1.25][id]
 shade=quiet?tone:damp(shade,tone,2.1,dt)
 print(scene,cam,cast,portrait,shade)
}
requestAnimationFrame(render)
