import * as T from 'three'
import {site,build} from './city'
import {bloom} from './flower'
const V=T.Vector3,clamp=T.MathUtils.clamp,damp=T.MathUtils.damp
const canvas=document.querySelector('canvas'),gl=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'})
const scene=new T.Scene(),cam=new T.PerspectiveCamera(57,1,.46,980)
const cast=new T.Scene(),portrait=new T.OrthographicCamera(-1,1,1,-1,.01,30)
portrait.position.z=9
const flowers=[0,1,2,3].map(bloom)
cast.add(...flowers)
const sun=new T.DirectionalLight('#ffe0a7',2.1),fill=new T.HemisphereLight('#dcecff','#c2a288',1.75)
sun.position.set(-140,210,-130)
scene.add(sun,fill)
const sky=new T.Mesh(new T.SphereGeometry(850,32,24),new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,uniforms:{horizon:{value:new T.Color('#ffdcad')},top:{value:new T.Color('#4a83aa')}},
  vertexShader:`varying vec3 ray;
    void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec3 ray;uniform vec3 horizon,top;
    void main(){vec3 d=normalize(ray);float a=max(0.,dot(d,normalize(vec3(.37,.17,-.84))));
      vec3 c=mix(horizon,top,smoothstep(0.,.75,d.y))+vec3(1.,.69,.32)*(.34*pow(a,32.)+2.*pow(a,2200.));
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }`
}))
scene.fog=new T.FogExp2('#eed7bd',.005)
sky.renderOrder=-5;scene.add(sky)
const routes=[
 [[1146,1005],[1270,1099],[1359,1149],[1464,1214],[1623,1328],[1719,1456],[1751,1530],[1777,1642]],
 [[1777,1642],[1777,1685],[1764,1721],[1747,1748],[1715,1787],[1632,1882],[1580,1935],[1505,1995]],
 [[1505,1995],[1401,2059],[1294,2125],[1160,2185],[1022,2240],[925,2278],[825,2318]],
 [[825,2318],[1160,2185],[1294,2125],[1505,1995],[1580,1935],[1632,1882],[1715,1787],[1747,1748],[1764,1721],[1777,1685],[1777,1642]]
]
const patterns=[
 [[0,4],[5,5],[-4,6],[3,3],[-5,4],[0,7]],
 [[-3,3],[0,3],[0,3],[4,5],[-3,3],[4,7],[0,4]],
 [[4,5],[-6,3],[4,8],[0,4],[-4,7],[5,3],[0,7]],
 [[-4,4],[4,6],[0,3],[-5,5],[4,6],[0,3],[0,3],[0,4]]
]
const keys=new Set(),target=new T.Group()
scene.add(target)
const brass=new T.MeshStandardMaterial({color:'#e9ae49',metalness:.62,roughness:.37,emissive:'#eb9f28',emissiveIntensity:.42})
target.add(new T.Mesh(new T.TorusGeometry(2.05,.055,10,72),brass))
for(let i=0;i<12;i++){
  const pin=new T.Mesh(new T.OctahedronGeometry(.16),brass),a=i*Math.PI/6
  pin.position.set(2.05*Math.cos(a),2.05*Math.sin(a),0)
  pin.rotation.z=a;target.add(pin)
}
let id=0,phase='title',step=0,route,length,path=0,speed=0,side=0,height=4
let then=0,t=0,frame=0,quiet=false,scale=1,arrive,water,done=false
let talker=0,friend=1,boost=0,tilt=0,swing=0,lean=0,pressed=false
const forward=new V(),right=new V(),pos=new V(),mark=new V(),drift=new V()
let joyX=0,joyY=0
const axisAt=(s)=>route.getTangentAt(clamp(s/length,0,1))
function point(s,x,y){
 const v=axisAt(s)
 return route.getPointAt(clamp(s/length,0,1)).add(new V(-v.z*x,y,v.x*x))
}
export function resize(){
 cam.aspect=innerWidth/innerHeight
 cam.fov=cam.aspect<.82?70:57;cam.updateProjectionMatrix()
 portrait.left=-cam.aspect;portrait.right=cam.aspect;portrait.updateProjectionMatrix()
 gl.setPixelRatio(Math.min(devicePixelRatio,1.45,1920/innerWidth)*scale)
 gl.setSize(innerWidth,innerHeight,false)
}
addEventListener('resize',resize);resize()
export function settings(p){scale=p.scale;quiet=p.quiet;resize()}
export async function load(n){
 if(!water)water=await build(scene)
 id=n;friend=n%3+1
 route=new T.CatmullRomCurve3(routes[n].map(([x,z])=>site(x,z)),false,'centripetal')
 length=route.getLength()
 sun.color.set(['#ffe2b8','#ffd2ac','#ffd6bb','#ffda9f'][id])
 sky.material.uniforms.horizon.value.set(['#ffe5c8','#c1b4cd','#efd0ba','#ffdfa7'][id])
 scene.fog.color.copy(sky.material.uniforms.horizon.value)
 sun.intensity=[1.86,1.12,1.72,2.46][id]
}
export function speak(name){
 talker=['Sonia','Mina','Tory','Iris'].indexOf(name)
 if(talker>0)friend=talker
}
export function mode(m){
 phase=m;keys.clear();joyX=joyY=0;pressed=false;speed=0;tilt=swing=0
}
export function contact(fn){arrive=fn}
export function total(){return patterns[id].length}
export function control(k,on){
 if(k===' '&&on&&!keys.has(k)&&boost<=0)boost=2.5
 if(on)keys.add(k);else keys.delete(k)
}
export function stick(x,y){joyX=x;joyY=y}
export function guide(on){pressed=on}
export function drag(x,y){swing=clamp(swing-x*.005,-1.3,1.3);tilt=clamp(tilt-y*.004,-.46,.58)}
export function reset(n){
 step=n;path=n*length/total()
 const last=patterns[id][n-1]||[0,4]
 side=last[0];height=last[1];boost=speed=0;done=false;tilt=swing=0
}
export function advance(){done=false;step++}
function travel(dt){
 const [x,y]=patterns[id][step],end=(step+1)*length/total()
 const has=(...k)=>+k.some(a=>keys.has(a))
 const steer=has('d','arrowright')-has('a','arrowleft')+joyX
 const lift=has('e','arrowup')-has('q','arrowdown')-joyY
 const sail=pressed||has('w')
 boost=Math.max(0,boost-dt)
 const approach=point(path,0,0)
 const narrow=(id===1||id===3)&&Math.hypot(approach.x+8,approach.z-9)<23
 side=clamp(side+dt*6.2*steer,narrow?-4:-8,narrow?4:8)
 height=clamp(height+dt*5.4*lift,1.6,narrow?4.7:10)
 lean=damp(lean,steer,7,dt)
 speed=damp(speed,has('s')?-4:sail?(boost>1.75?12:6.8):0,6,dt)
 path=clamp(path+dt*speed,step*length/total(),end)
 const dx=x-side,dy=y-height,dist=Math.hypot(dx,dy)
 const span=Math.ceil(end-path)
 const hint=document.querySelector('#hint')
 const dir=[Math.abs(dx)>.95?dx>0?'Right':'Left':'',Math.abs(dy)>.95?dy>0?'Rise':'Lower':''].filter(Boolean)
 if(hint){
   const message=(dist<1.52?'Aligned':dir.join(' · '))+'   /   '+span+' m'
   if(hint.textContent!==message)hint.textContent=message
   document.querySelector('#pilot').style.transform='translate('+(-dx*3)+'px,'+(dy*3)+'px)'
 }
 target.position.copy(point(end,x,y));target.lookAt(target.position.clone().add(axisAt(end)))
 brass.emissive.set(dist<1.52?'#35ff98':'#eb9f28')
 if(end-path<.15&&dist<1.52&&!done){
   done=true;arrive(step,dist<.67&&speed>3)
 }
}
function render(ms){
 requestAnimationFrame(render)
 if(!water||document.hidden||ms-then<(quiet?32:15))return
 const dt=Math.min(.135,(ms-then)/1000);then=ms
 if(!quiet)t+=dt
 if(phase==='fly')travel(dt)
 const home=phase==='title',fly=phase==='fly',vert=cam.aspect<.85
 target.visible=fly
 if(home){
   cam.position.set(-46+Math.sin(t*.13)*2,12+Math.cos(t*.13)*1.5,42)
   cam.lookAt(9,6,-5)
 }else{
   forward.copy(axisAt(path));right.set(-forward.z,0,forward.x)
   pos.copy(point(path,side,height))
   cam.position.copy(pos).addScaledVector(forward,-5.7);cam.position.y+=.85
   mark.copy(pos).addScaledVector(forward,8).addScaledVector(right,Math.tan(swing)*8)
   mark.y+=tilt*11
   cam.lookAt(mark)
   if(!(keys.has('c'))){swing=damp(swing,0,1.8,dt);tilt=damp(tilt,0,1.8,dt)}
 }
 sky.position.copy(cam.position);water(t)
 const talk=phase==='talk'
 flowers.forEach((f,i)=>{
   f.visible=i===0||talk&&i===friend
   if(!f.visible)return
   const size=home?(vert?Math.min(.28,cam.aspect*.55):.43):fly?.112:vert?cam.aspect*.31:.29
   f.scale.setScalar(size*(talk&&talker===i?1.08:1))
   const x=home?(vert?0:cam.aspect*.58):fly?0:(i?1:-1)*(vert?cam.aspect*.43:.49)
   const y=home?(vert?.48:.05):fly?-.43:.15
   f.position.set(x,y+.017*Math.sin(t*2+i),0)
   f.rotation.set(fly?-.26:0,home?-.21:fly?lean*.29:i?-.22:.22,fly?-lean*.26:.065*Math.sin(t*1.6+i))
   f.userData.pose(t,home||id===3?1:i?0:-1,talk&&talker===i)
 })
 gl.autoClear=true;gl.render(scene,cam)
 gl.autoClear=false;gl.clearDepth();gl.render(cast,portrait)
}
requestAnimationFrame(render)
