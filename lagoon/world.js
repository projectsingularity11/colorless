import * as T from 'three'
import {sunflower,botanical,vista} from './flower'
const V=T.Vector3,damp=T.MathUtils.damp,clamp=T.MathUtils.clamp
const canvas=document.querySelector('canvas')
const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'})
const scene=new T.Scene(),cam=new T.PerspectiveCamera(49,1,.025,140)
const sun=new T.DirectionalLight('#ffe4b9',2.25)
sun.position.set(4,6,4)
scene.add(sun,new T.HemisphereLight('#fff7e2','#be9983',1.56))
const rim=new T.DirectionalLight('#ffd17a',2.1)
rim.position.set(-4,2,-5);scene.add(rim)
const uniforms={plate:{value:null},clock:{value:0},angle:{value:0},height:{value:9},sea:{value:0}}
const sphere=new T.Mesh(new T.SphereGeometry(84,48,32),new T.ShaderMaterial({
  side:T.BackSide,uniforms,depthWrite:false,
  vertexShader:`
    varying vec3 direction;
    void main(){
      direction=position;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
  fragmentShader:`
    uniform sampler2D plate;
    uniform float clock,angle,height,sea;
    varying vec3 direction;
    void main(){
      vec3 ray=normalize(direction);
      float floorWeight=smoothstep(.0,.38,-ray.y);
      vec3 fromCamera=cameraPosition-vec3(0.,3.,0.);
      vec3 projected=normalize(ray+fromCamera*max(0.,-ray.y)/height);
      vec3 v=normalize(mix(ray,projected,floorWeight));
      vec2 uv=vec2(.5+angle+atan(v.x,-v.z)/6.2831853,.5+asin(v.y)/3.14159265);
      float wave=smoothstep(.49,.37,uv.y)*sea;
      uv.x+=wave*.0006*sin(uv.y*1630.+clock*1.65+sin(uv.x*154.));
      vec3 c=texture2D(plate,uv).rgb;
      gl_FragColor=vec4(c*vec3(.97,.94,.91),1.);
      #include <colorspace_fragment>
    }`.replace('smoothstep(.49,.37,uv.y)','(1.-smoothstep(.37,.49,uv.y))')
}))
sphere.renderOrder=-10
scene.add(sphere)
const hero=sunflower()
scene.add(hero)
const blooms=new T.Group()
scene.add(blooms)
const at=new V(),vel=new V(),aim=new V(),want=new V(),forward=new V(),right=new V()
const trace=new T.BufferGeometry(),dust=new Float32Array(240*3)
trace.setAttribute('position',new T.BufferAttribute(dust,3))
const pollen=new T.Points(trace,new T.PointsMaterial({color:0xffda85,size:.023,transparent:true,opacity:.76,depthWrite:false,blending:T.AdditiveBlending}))
pollen.frustumCulled=false
pollen.material.onBeforeCompile=s=>{
  s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
    diffuseColor.a*=1.-smoothstep(.09,.5,length(gl_PointCoord-.5));
    #include <opaque_fragment>`)
}
scene.add(pollen)
let focus=0,speaker=0,holding=false,catchWindow=false,bonus=0
const cast=[1,3,2].map(k=>sunflower(k))
export function speak(who){
  speaker=who==='Sonia'?0:1
  const id=['Mina','Tory','Iris'].indexOf(who)
  if(id>=0&&companion!==cast[id]){
    scene.remove(companion);companion=cast[id];scene.add(companion)
  }
}
const keys=new Set()
let turn=0,yaw=0,tilt=0,look=0,time=0,then=0,phase='title',assist=false,quiet=false
let current,companion,velocity=0,chapter=0,scale=1,arrive,visited=false
const axis={x:0,z:0}
const view=['sunset','dawn_1','dawn_2','sunrise']
const angles=[.11,.23,-.247,-.12]
const waypoints=[
 [[0,1,-4],[3,2,-9],[-2,3.7,-13],[-6,1,-8],[-8,2.5,-2],[-4,1.5,3]],
 [[-1,2,-5],[-6,1,-7],[-11,3,-4],[-9,4,2],[-2,1,5],[4,2,1],[7,3,-6]],
 [[0,3,-6],[5,4,-8],[10,2,-4],[10,1,3],[4,2,7],[-4,4,6],[-8,2,1],[-6,1,-5]],
 [[0,1,-5],[-4,2,-8],[-7,4,-4],[-3,2,2],[4,1,2],[9,3,-3],[6,4,-9],[0,2,-12]]
]
let step=0
const beacon=new T.PointLight('#ffcb5d',1.8,2.4)
scene.add(beacon)
export function resize(){
  cam.aspect=innerWidth/innerHeight
  cam.fov=cam.aspect<.8?62:49
  cam.updateProjectionMatrix()
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.55,2000/innerWidth)*scale)
  renderer.setSize(innerWidth,innerHeight,false)
}
addEventListener('resize',resize)
resize()
export function settings(prefs){scale=prefs.scale;quiet=prefs.quiet;resize()}
export async function load(id){
  if(current===id)return
  const [photo,plant]=await Promise.all([vista(view[id]),botanical(['gazania','heliophila','ursinia','gazania'][id])])
  uniforms.plate.value?.dispose()
  uniforms.plate.value=photo
  uniforms.angle.value=angles[id]
  uniforms.sea.value=Number(id<2)
  current=chapter=id
  if(companion)scene.remove(companion)
  companion=cast[id%3];scene.add(companion)
  blooms.clear()
  for(const [i,xyz] of waypoints[id].entries()){
    const g=new T.Group()
    const leaves=plant.clone()
    leaves.rotation.x=1.22
    leaves.position.z=-.38
    leaves.scale.setScalar(.74)
    g.add(leaves)
    const crown=cast[id%3].clone()
    crown.scale.setScalar(.47)
    crown.position.z=.19
    g.add(crown)
    g.position.fromArray(xyz)
    g.rotation.y=i*1.9
    g.scale.setScalar(1.1)
    blooms.add(g)
  }
}
export function reset(index){
  step=index
  at.fromArray(index?waypoints[chapter][index-1]:[0,1.55,1])
  if(index)at.y+=.6
  for(const [i,g] of blooms.children.entries())g.position.y=waypoints[chapter][i][1]+.6
  vel.set(0,0,0);turn=yaw=bearing();look=tilt=0
  cam.position.set(at.x+Math.sin(turn)*3,at.y+.8,at.z+Math.cos(turn)*3)
  visited=false;velocity=0;holding=false;bonus=0
}
function goal(){return blooms.children[step]?.position}
function bearing(){const p=goal();return p?Math.atan2(at.x-p.x,at.z-p.z):yaw}
export function mode(m){
  phase=m;holding=false;keys.clear();axis.x=axis.z=0;assist=false
  canvas.classList.toggle('air',m==='fly')
}
export function contact(fn){arrive=fn}
export function total(){return waypoints[chapter].length}
export function control(k,on){if(on)keys.add(k);else keys.delete(k)}
export function stick(x,z){axis.x=x;axis.z=z}
export function guide(on){assist=on}
export function drag(x,y){turn-=x*.005;look=clamp(look+y*.003,-.4,.62)}
export function advance(){visited=false;step++;turn=bearing();look=0}
function fly(dt){
  let auto=keys.has(' ')||assist
  const pressed=(...ks)=>+ks.some(k=>keys.has(k))
  const steer=pressed('a','arrowleft')-pressed('d','arrowright')
  const walk=pressed('w','arrowup')-pressed('s','arrowdown')-axis.z
  turn+=dt*1.94*steer
  if(auto)turn+=Math.atan2(Math.sin(bearing()-turn),Math.cos(bearing()-turn))*(1-Math.exp(-dt*5))
  yaw+=Math.atan2(Math.sin(turn-yaw),Math.cos(turn-yaw))*(1-Math.exp(-dt*8))
  tilt=damp(tilt,auto?.08:look,7,dt)
  forward.set(-Math.sin(yaw),0,-Math.cos(yaw))
  right.set(Math.cos(yaw),0,-Math.sin(yaw))
  const p=goal()
  aim.copy(p)
  want.copy(aim).sub(at)
  const gap=want.length()
  const release=holding&&!auto&&catchWindow
  holding=auto
  catchWindow=gap>1.04&&gap<3.1
  const sail=document.querySelector('#sail')
  if(sail){
    const cue=auto&&catchWindow
    sail.classList.toggle('catch',cue)
    sail.textContent=cue?'Release now':auto?'Gliding…':'Hold to glide'
    document.querySelector('#hint').textContent=cue?'Release for a golden seed':auto?'Let go when the flower glows':'Hold Space to ride the wind'
  }
  bonus=Math.max(0,bonus-dt)
  if(release){bonus=1;vel.copy(want).normalize().multiplyScalar(5.5)}
  if(bonus>.25)auto=true
  if(auto)want.normalize().multiplyScalar(Math.min(bonus>0?7:4.35,gap*1.7))
  else{
    want.copy(forward).multiplyScalar(walk).addScaledVector(right,axis.x)
    want.y=pressed('e')-pressed('q')-tilt*walk*1.35
    want.clampLength(0,1).multiplyScalar(keys.has('shift')?6:3.9)
    if(gap<2)want.y+=(aim.y-at.y)*2
  }
  vel.lerp(want,1-Math.exp(-dt*4.1))
  at.addScaledVector(vel,dt)
  at.y=clamp(at.y,.46,5.9)
  at.x=clamp(at.x,-15,15);at.z=clamp(at.z,-16,15)
  velocity=vel.length()
  const delta=Math.atan2(Math.sin(bearing()-yaw),Math.cos(bearing()-yaw))
  const cursor=document.querySelector('#wind')
  if(cursor){
    cursor.style.transform='rotate('+(-delta)+'rad)'
    cursor.parentElement.querySelector('output').textContent=Math.ceil(gap)+' m'
  }
  if(gap<.94&&!visited){visited=true;arrive(step,bonus>0);bonus=0;catchWindow=false}
}
function frame(ms){
  requestAnimationFrame(frame)
  if(document.hidden||current===undefined)return
  if(ms-then<(quiet?32:15))return
  const dt=Math.min(.065,(ms-then)/1000);then=ms
  time+=quiet?0:dt
  const home=phase==='title',flight=phase==='fly'
  if(flight)fly(dt)
  uniforms.clock.value=time
  blooms.visible=flight
  companion.visible=phase==='talk'
  beacon.visible=flight
  focus=damp(focus,speaker,6,dt)
  const vertical=cam.aspect<.86
  if(home){
    cam.position.set(0,3,3.6)
    cam.lookAt(0,3.17,0)
    hero.position.set(vertical?0:Math.min(1.45,cam.aspect*.78),vertical?4.07:3.03,.12)
    hero.scale.setScalar(vertical?Math.min(.82,cam.aspect*1.37):1.05)
    hero.rotation.set(-.16+.06*Math.sin(time*.5),-.39+.09*Math.sin(time*.31),.1*Math.sin(time*.29))
  }else{
    const d=flight?3.1:2.54
    want.set(Math.sin(yaw)*d,flight?.74+tilt*2.65:.41,Math.cos(yaw)*d).add(at)
    cam.position.lerp(want,1-Math.exp(-dt*8))
    cam.lookAt(at.x,at.y+(flight?.38:.18),at.z)
    hero.position.copy(at);hero.position.y+=.056*Math.sin(time*2)
    right.set(Math.cos(yaw),0,-Math.sin(yaw))
    hero.position.addScaledVector(right,flight?(vertical?-.31:-.61):(vertical?-.36:-.69))
    if(!flight)hero.position.y+=.4-.08*focus
    if(companion.visible){
      companion.position.copy(at).addScaledVector(right,vertical?.36:.69)
      companion.position.y+=.32+.11*focus+.045*Math.cos(time*2.4)
      companion.quaternion.copy(cam.quaternion)
      companion.rotateY(-.53+.16*focus)
      companion.rotateX(-.15)
      companion.scale.setScalar((vertical?.3:.46)*(.81+focus*.22))
      companion.userData.breathe(time,.12+.14*(1-focus),.21)
    }
    hero.scale.setScalar(flight?.29:(vertical?.3:.47)*(1-focus*.21))
    hero.quaternion.copy(cam.quaternion)
    hero.rotateX(flight?-.32-.07*velocity:-.13);hero.rotateY(flight?.22:.37);hero.rotateZ(.12*Math.sin(time*1.6)-vel.dot(right)*.14+bonus*6.283)
    blooms.children.forEach((g,i)=>{
      g.visible=i===step
      g.quaternion.copy(cam.quaternion);g.rotateZ(.07*Math.sin(time*1.5+i))
      g.position.y=waypoints[chapter][i][1]+.6+.12*Math.sin(time*1.4+i)
    })
    if(goal()){beacon.position.copy(goal()).addScaledVector(forward,-1);beacon.intensity=catchWindow?4:.48}
  }
  sphere.position.copy(cam.position)
  hero.userData.breathe(time,home?.04:flight?.09:.39,quiet?0:velocity*.19)
  const center=flight?goal()||at:hero.position
  for(let i=0;i<dust.length;i+=3){
    const r=home?1.9:.25+.59*(i%47)/47
    const a=i*13.74+time*.31
    dust[i]=center.x+r*Math.sin(a)
    dust[i+1]=center.y+(home?-1.5:-.8)+((i*.751+time*.25)% (home?3.4:1.6))
    dust[i+2]=center.z+Math.cos(a)*r
  }
  trace.attributes.position.needsUpdate=true
  renderer.render(scene,cam)
}
requestAnimationFrame(frame)
