import * as T from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import type { Quality } from "./settings";
import { hasResident, residentPosition, residents, weatherSaturation } from "./weather";
import { buildCity, buildRooms, flowerPalette, gradeMaterials, makeFlower, pose, type Flower } from "./art";
import { dispatch, findTrail, isBeat, nextTask, quayGate, quayLocker, rail, shopKeys, stages, rooms, spawn, terrainHeight, tower, walkable, wardKeys, wards, type Block, type Checkpoint, type Progress, type Room, type TargetId, type Vec, type Ward } from "./level";

export type Target = { id:TargetId; label:string };
export interface Controls { keys:Set<string>; jump:number; thumb:Vec; orbit:Vec }
export type View = "title" | "city";
type Frame = { view:View; blocked:boolean; speaker:TargetId|null; progress:Progress; waypoint:Ward|null; masked:boolean; reduced:boolean; controls:Controls; quality:Quality };
type Hooks = {
  read:()=>Frame;
  target:(value:Target|null)=>void;
  room:(room:Room|null)=>void;
  position:(point:Checkpoint)=>void;
};
const clamp=(v:number,a:number,b:number)=>Math.min(b,Math.max(a,v));
const TAU=Math.PI*2;
const deltaAngle=(a:number,b:number)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));

function skyline(scene:T.Scene) {
  const atmosphere=new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,depthTest:false,
    uniforms: { skyline:{value:new T.TextureLoader().load("/signal/bund.webp")}, dawn:{value:0}, top:{value:new T.Color("#7a83ce")}, horizon:{value:new T.Color("#e7b8b8")} },
    vertexShader:`varying vec3 ray; void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`
      varying vec3 ray;
      uniform sampler2D skyline;
      uniform float dawn;
      uniform vec3 top;
      uniform vec3 horizon;
      void main(){
        vec3 d=normalize(ray);
        float h=smoothstep(-.12,.53,d.y);
        vec3 c=mix(horizon,top,h);
        vec3 sun=normalize(vec3(-.52,.33,-1.0));
        float l=max(dot(d,sun),0.);
        c+=vec3(.105,.068,.023)*pow(l,11.);
        c+=vec3(.16,.099,.035)*pow(l,38.)*(.6+dawn*.4);
        c+=vec3(.24,.16,.073)*smoothstep(.995,.998,l);
        vec2 uv=vec2(atan(d.z,d.x)*.15915494+.5,asin(clamp(d.y,-1.,1.))*.31831+.505);
        vec3 photo=pow(texture2D(skyline,uv).rgb,vec3(2.2));
        c=mix(c,photo*vec3(.68,.81,1.04),.86);
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`,
  });
  const sky=new T.Mesh(new T.SphereGeometry(125,32,20),atmosphere);
  sky.renderOrder=-100;sky.frustumCulled=false;scene.add(sky);
  return sky;
}
function atmosphereBits(scene:T.Scene) {
  const positions:number[]=[];
  const colors:number[]=[];
  for(let i=0;i<96;i++){
    positions.push(Math.sin(i*7.51)*26,1.1+(Math.sin(i*23.9)*.5+.5)*11,Math.cos(i*12.17)*32);
    const color=new T.Color(i%3===0?"#eed6ff":i%3===1?"#ffd9a2":"#e5b8dc");
    colors.push(color.r,color.g,color.b);
  }
  const g=new T.BufferGeometry();
  g.setAttribute("position",new T.Float32BufferAttribute(positions,3));
  g.setAttribute("color",new T.Float32BufferAttribute(colors,3));
  const p=new T.Points(g,new T.PointsMaterial({size:.072,transparent:true,opacity:.64,vertexColors:true,depthWrite:false}));
  scene.add(p);return p;
}

export class CityEngine {
  private scene=new T.Scene();
  private camera=new T.PerspectiveCamera(51,1,.12,220);
  private renderer:T.WebGLRenderer;
  private city;
  private interiors;
  private room:Room|null=null;
  private reflectionTarget?:T.WebGLRenderTarget;
  private roomLock=0;
  private trailClock=0;
  private trailKey="";
  private gradeStamp=-1;
  private saturation=-1;
  private residentFlowers=new Map<Room,Flower>();
  private warmup?:Promise<unknown>;
  private qualityKey="";
  private resolution=1;
  private frameLimit=60;
  private orbitLength=1;
  private orbitYaw=.07;
  private hitLabel="";
  private sky;
  private dust;
  private sun;
  private ambient;
  private sonia;
  private people;
  private pos=new T.Vector3(spawn.x,0,spawn.z);
  private aim=new T.Vector3(spawn.x,1.38,spawn.z);
  private cameraWant=new T.Vector3();
  private cameraLook=new T.Vector3();
  private motion=new T.Vector2();
  private current:TargetId|null=null;
  private width=1;
  private height=1;
  private yaw=.07;
  private pitch=.31;
  private heading=0;
  private rise=0;
  private lastGround=0;
  private soar=0;
  private lifted=false;
  private jumpIntent=-1;
  private pendingJump=-Infinity;
  private onGround=true;
  private warm=.48;
  private time=0;
  private tramVelocity=0;
  private walkTime=0;
  private last=0;
  private lastRender=0;
  private nextRender=0;
  private lastReport=0;
  private frame=0;
  private mode:View="title";
  private observer:ResizeObserver;
  private shadeLow:boolean;

  constructor(private canvas:HTMLCanvasElement,private hooks:Hooks){
    this.renderer = new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:"high-performance"});
    const gl=this.renderer.getContext();
    const ext=gl.getExtension("WEBGL_debug_renderer_info");
    this.shadeLow=ext ? /swiftshader|llvmpipe|software/i.test(String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL))) : false;
    this.configure(hooks.read().quality);
    this.renderer.outputColorSpace=T.SRGBColorSpace;
    this.renderer.toneMapping=T.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure=.78;
    this.renderer.shadowMap.type=T.PCFShadowMap;
    this.renderer.shadowMap.autoUpdate=false;
    if(!this.shadeLow){
      const capture=new T.PMREMGenerator(this.renderer);
      const softbox=new RoomEnvironment();
      this.reflectionTarget=capture.fromScene(softbox,.085);
      this.scene.environment=this.reflectionTarget.texture;
      softbox.dispose();capture.dispose();
    }
    this.scene.fog=new T.FogExp2("#263753",.009);
    this.sky=skyline(this.scene);
    this.dust=atmosphereBits(this.scene);
    this.ambient=new T.HemisphereLight("#99b8f1","#79657b",1.72);
    this.scene.add(this.ambient);
    const keyLight=new T.PointLight("#ffc68a",4.2,3.8,1.5);
    keyLight.position.set(-1,1.7,-1);
    this.camera.add(keyLight);
    this.scene.add(this.camera);
    this.sun=new T.DirectionalLight("#f6e9d5",2.93);
    this.sun.position.set(-22,38,16);
    this.sun.target.position.set(0,0,-5);
    this.sun.castShadow=true;
    this.sun.shadow.mapSize.set(this.shadeLow?640:1536,this.shadeLow?768:1536);
    this.sun.shadow.camera.left=-29;this.sun.shadow.camera.right=29;
    this.sun.shadow.camera.top=33;this.sun.shadow.camera.bottom=-33;
    this.sun.shadow.camera.far=88;this.sun.shadow.normalBias=.035;this.sun.shadow.bias=-.00035;
    this.sun.shadow.intensity=.69;
    this.scene.add(this.sun,this.sun.target);
    const rim=new T.DirectionalLight("#6ed7ff",1.65);rim.position.set(27,12,-26);this.scene.add(rim);
    this.city=buildCity(this.scene,this.shadeLow?.47:1);
    this.interiors=buildRooms(this.scene,[]);
    this.sonia=makeFlower(this.scene,flowerPalette.sonia,.81);
    this.people=wardKeys.map((name,i)=>{
      const flower=makeFlower(this.scene,flowerPalette[name],.78+i*.025);
      const home=wards[name].home;
      flower.root.position.set(home.x,0,home.z);
      return {ward:name,flower,leg:i%3,wait:.82+i*.86,pace:0};
    });
    this.camera.position.set(5,3.8,17); this.camera.lookAt(-1,2,4);
    this.observer=new ResizeObserver(this.resize);
    this.observer.observe(canvas);
    this.resize();
    this.frame=requestAnimationFrame(this.tick);
  }
  private configure(q:Quality){
    const key=`${q.scale}:${q.fps}:${q.shadows}`;
    if(key===this.qualityKey)return;
    this.qualityKey=key;
    this.resolution=q.scale==="auto"?this.shadeLow?.67:Math.min(devicePixelRatio,1.35):q.scale/100;
    this.frameLimit=q.fps==="auto"?this.shadeLow?24:60:q.fps;
    this.nextRender=0;
    this.renderer.setPixelRatio(this.resolution);
    this.renderer.shadowMap.enabled=q.shadows&&(!this.shadeLow||q.scale===100);
    this.renderer.shadowMap.needsUpdate=true;
  }
  prepare(checkpoint?:Checkpoint){
    if(checkpoint?.room)this.ensureRoom(checkpoint.room);
    if(!this.warmup){
      const interior=checkpoint?.room&&this.interiors.find(value=>value.id===checkpoint.room);
      if(interior){
        interior.set.visible=true;
        this.warmup=this.renderer.compileAsync(this.scene,this.camera);
        interior.set.visible=false;
      }else this.warmup=this.renderer.compileAsync(this.scene,this.camera);
    }
    return this.warmup;
  }
  private ensureRoom(room:Room){
    if(this.interiors.some(interior=>interior.id===room))return;
    const [interior]=buildRooms(this.scene,[room],this.shadeLow?.47:1);
    this.interiors.push(interior);
    if(hasResident(room)){
      const staff=residents[room];
      const hue=new T.Color(staff.color);
      const pale=hue.clone().lerp(new T.Color("#e2cfab"),.46);
      const variant=room.length%3;
      const flower=makeFlower(interior.set,{petals:staff.color,petalsLight:`#${pale.getHexString()}`,face:variant===0?"#b3a785":"#d8bd94",stem:variant===1?"#7d8c78":"#778b82",gear:variant===2?"#777266":"#7b796a",count:5+(room.charCodeAt(0)%4)},.74+variant*.025);
      flower.root.position.set(residentPosition.x,.038,residentPosition.z);
      flower.root.rotation.y=-.33;
      flower.root.traverse(child=>{if(child instanceof T.Mesh)child.castShadow=!this.shadeLow;});
      interior.blocks.push({...residentPosition,w:.68,d:.56,height:1.05});
      this.residentFlowers.set(room,flower);
    }
    this.gradeStamp=-1;
  }
  private get bounds():Block[]{return this.room ? this.interiors.find(interior=>interior.id===this.room)!.blocks : this.city.blocks;}
  private showRoom(room:Room|null){
    this.room=room;
    if(room)this.ensureRoom(room);
    this.interiors.forEach(interior=>{interior.set.visible=interior.id===room;});
    this.city.set.visible=this.city.dynamic.visible=!room;
    this.people.forEach(person=>{person.flower.root.visible=!room;});
    this.dust.visible=!room;
    this.renderer.shadowMap.needsUpdate=true;
    this.hooks.room(room);
  }
  enter(room:Room){
    if(this.room)return;
    this.showRoom(room);
    this.place({x:0,z:3.66,room},Math.PI);
  }
  arrive(room:"car"|"quay"|null){
    this.showRoom(room);
    const checkpoint:Checkpoint=room==="quay"?{x:0,z:6.4,room}:room==="car"?{x:0,z:3.66,room}:{x:rail.x,z:rail.z+.96,room:null};
    this.place(checkpoint,room?Math.PI:0);
    this.yaw=.07;this.orbitYaw=this.yaw;
  }
  leave(){
    if(!this.room)return;
    if(this.room==="car"){this.arrive(null);return;}
    if(this.room==="quay")return;
    const door=rooms[this.room].entry;
    this.showRoom(null);
    this.place({x:door.x,z:door.z+1.02,room:null},0);
  }
  private place(point:Checkpoint,heading:number){
    this.pos.set(point.x,0,point.z);
    this.motion.set(0,0);
    this.rise=0;this.onGround=true;
    this.heading=heading;
    this.aim.copy(this.pos).add(v(0,1.05,0));
    this.orbitLength=1;this.roomLock=this.time+.82;this.trailClock=0;this.trailKey="";
    this.city.markers.forEach(marker=>{marker.visible=false;});
    this.renderer.shadowMap.needsUpdate=true;
    this.hooks.position(point);
  }
  reset(){
    const {weather,checkpoint:stored}=this.hooks.read().progress;
    this.warm=weather/100;
    this.showRoom(stored?.room??null);
    this.place(stored&&walkable(stored,0,this.bounds)?stored:stored?.room?{x:0,z:3.55,room:stored.room}:{...spawn,room:null},stored?.room?Math.PI:0);
    this.motion.set(0,0);
    this.yaw=this.room?Math.PI:.07;this.orbitYaw=this.yaw;this.pitch=this.room?.31:.145;this.rise=0;
    this.soar=0;this.lifted=false;this.onGround=true;this.pendingJump=-Infinity;
    this.jumpIntent=this.hooks.read().controls.jump;
    this.roomLock=this.time;
    this.aim.copy(this.pos).add(v(0,1.06,0));
  }
  private resize=()=>{
    const {width,height}=this.canvas.getBoundingClientRect();
    if(width<1||height<1)return;
    this.width=width;this.height=height;
    this.camera.aspect=width/height;this.camera.updateProjectionMatrix();
    this.renderer.setSize(width,height,false);
  };
  private locomotion(state:Frame,dt:number){
    const allowed=!state.blocked;
    const {keys,thumb,orbit,jump}=state.controls;
    if(allowed && (orbit.x||orbit.z)){
      this.yaw-=orbit.x*.0054*state.quality.sensitivity;
      this.pitch=clamp(this.pitch+orbit.z*.0035*state.quality.sensitivity,-.09,.78);
    }
    orbit.x=orbit.z=0;
    const turn=Number(keys.has("r"))-Number(keys.has("q"));
    if(allowed)this.yaw+=turn*dt*1.55*state.quality.sensitivity;
    const forward=allowed?Number(keys.has("w")||keys.has("arrowup"))-Number(keys.has("s")||keys.has("arrowdown"))-thumb.z:0;
    const right=allowed?Number(keys.has("d")||keys.has("arrowright"))-Number(keys.has("a")||keys.has("arrowleft"))+thumb.x:0;
    const norm=Math.max(1,Math.hypot(forward,right));
    const outdoor=!this.room||this.room==="quay";
    const spread=allowed&&outdoor&&!this.onGround&&keys.has(" ");
    this.soar=T.MathUtils.damp(this.soar,spread?1:0,spread?8:14,dt);
    const pace=(keys.has("shift")?5.55:4.22)+this.soar*3.8;
    const wantX=(Math.cos(this.yaw)*right-Math.sin(this.yaw)*forward)*pace/norm;
    const wantZ=(-Math.sin(this.yaw)*right-Math.cos(this.yaw)*forward)*pace/norm;
    const acceleration=1-Math.exp(-dt*(this.onGround?15:5.8));
    this.motion.x=T.MathUtils.lerp(this.motion.x,wantX,acceleration);
    this.motion.y=T.MathUtils.lerp(this.motion.y,wantZ,acceleration);
    if(!allowed){
      this.motion.set(0,0);
      this.jumpIntent=jump;
      this.pendingJump=-Infinity;
      return 0;
    }
    this.walkTime+=dt;
    if(jump!==this.jumpIntent){
      this.jumpIntent=jump;
      this.pendingJump=this.walkTime+.15;
    }
    if(this.onGround)this.lastGround=this.walkTime;
    if(this.pendingJump>=this.walkTime && (this.onGround || this.walkTime-this.lastGround<.10)){
      this.pendingJump=-Infinity;this.lastGround=-Infinity;
      this.lifted=false;this.rise=4.12;this.onGround=false;
    }
    const blocks=this.bounds;
    const clear=(x:number,z:number,y:number)=>walkable({x,z},y,blocks) &&
      (this.room!==null || y>.98 || this.people.every(({flower})=>Math.hypot(x-flower.root.position.x,z-flower.root.position.z)>.59));
    const steps=Math.max(1,Math.ceil(dt/.013));
    const slice=dt/steps;
    let distance=0;
    for(let i=0;i<steps;i++){
      const old=this.pos.y;
      // A single updraft per takeoff. Releasing folds the leaves immediately.
      if(spread&&!this.lifted&&this.rise<1.3&&this.rise>0){
        this.rise=5.25;this.lifted=true;
      }
      const gravity=spread&&this.rise<=0?3.8:12.2;
      this.rise-=gravity*slice;
      if(spread)this.rise=Math.max(-1.37,this.rise);
      const next=old+(this.rise+gravity*slice*.5)*slice;
      const {x,z}=this.pos;
      const foot=Math.max(old,next);
      if(clear(x+this.motion.x*slice,z,foot))this.pos.x+=this.motion.x*slice;
      if(clear(this.pos.x,z+this.motion.y*slice,foot))this.pos.z+=this.motion.y*slice;
      distance+=Math.hypot(this.pos.x-x,this.pos.z-z);
      const ground=terrainHeight(this.pos,blocks,old+.026);
      this.onGround=this.rise<=0 && next<=ground;
      this.pos.y=this.onGround?ground:next;
      if(this.onGround)this.rise=0;
    }
    const speed=dt>0?distance/dt:0;
    if(speed>.09)this.heading+=deltaAngle(Math.atan2(this.motion.x,this.motion.y),this.heading)*(1-Math.exp(-dt*13));
    if(speed>.12&&this.onGround){
      if(this.room){
        if(this.room!=="quay"&&this.pos.z>4.95&&Math.abs(this.pos.x)<.61)this.leave();
      }else if(this.time>this.roomLock){
        const room=shopKeys.find(key=>{
          const door=rooms[key].entry;
          return Math.abs(this.pos.x-door.x)<.60&&this.pos.z<=door.z+.11&&this.pos.z>door.z-.18;
        });
        if(room)this.enter(room);
      }
    }
    return speed;
  }
  private patrol(state:Frame,dt:number){
    if(this.room)return;
    for(const info of this.people){
      const {ward,flower}=info, place=flower.root.position;
      const route=wards[ward].walk;
      const talking=state.speaker===ward || state.speaker==="tower";
      const dx=this.pos.x-place.x,dz=this.pos.z-place.z;
      const close=state.view==="city"&&Math.hypot(dx,dz)<1.95;
      let velocity=0;
      if(talking||close){
        info.pace=0;
        flower.root.rotation.y+=deltaAngle(Math.atan2(dx,dz),flower.root.rotation.y)*(1-Math.exp(-dt*8));
      }else if(!state.reduced || state.view==="city"){
        info.wait-=dt;
        if(info.wait<=0){
          const [x,z]=route[info.leg];
          const tx=x-place.x,tz=z-place.z,len=Math.hypot(tx,tz);
          if(len<.086){
            info.leg=(info.leg+1)%route.length;
            info.wait=.72+info.leg*.25;
            info.pace=0;
          }else{
            const targetPace=Math.min(1.12,.22+len*1.42);
            info.pace=T.MathUtils.lerp(info.pace,targetPace,1-Math.exp(-dt*5.5));
            const step=Math.min(dt*info.pace,len);
            const at={x:place.x+tx/len*step,z:place.z+tz/len*step};
            if(walkable(at,0,this.city.blocks,.30)){
              place.x=at.x;place.z=at.z;
              velocity=info.pace;
            }else{
              info.leg=(info.leg+1)%route.length;info.pace=0;info.wait=.6;
            }
            flower.root.rotation.y+=deltaAngle(Math.atan2(tx,tz),flower.root.rotation.y)*(1-Math.exp(-dt*8));
          }
        }
      }
      pose(flower,this.time+flower.root.id,dt,velocity,false,state.reduced);
    }
  }
  private select(state:Frame){
    let chosen:Target|null=null;
    let best=Infinity;
    const consider=(target:Target,x:number,z:number,height:number,max:number)=>{
      const d=Math.hypot(this.pos.x-x,this.pos.z-z);
      if(d>max || d>=best || Math.abs(this.pos.y-height)>1.45)return;
      // A wall blocks a nearby prompt. Platforms remain reachable from their ground-side edge.
      for(let fraction=.18;fraction<.9;fraction+=.15){
        if(!walkable({x:T.MathUtils.lerp(this.pos.x,x,fraction),z:T.MathUtils.lerp(this.pos.z,z,fraction)},Math.max(height,this.pos.y)+1.05,this.bounds,.18))return;
      }
      best=d;chosen=target;
    };
    if(state.view==="city"&&this.room){
      const interior=this.interiors.find(entry=>entry.id===this.room)!;
      if(this.room==="quay"){
        consider({id:"exit-room",label:"Board the return train"},quayGate.x,quayGate.z,0,1.85);
        if(isBeat(state.progress,"quay-locker","quay"))consider({id:"quay-locker",label:"Open the tape locker"},quayLocker.x,quayLocker.z,0,1.80);
      }else consider({id:"exit-room",label:this.room==="car"?"Return to the platform":"Go outside"},0,5.02,0,1.65);
      if(hasResident(this.room))consider({id:"resident",label:`Talk to ${residents[this.room].name}`},residentPosition.x,residentPosition.z+.54,0,1.84);
      const label=this.room==="quay"?"Use the recording desk":this.room==="car"?"Open the arrival doors":rooms[this.room].stock?"Browse the counter":"Check the counter";
      if(this.room!=="car"||state.progress.stage>=stages.ride)
        consider({id:"room-note",label},interior.note.x,interior.note.z,0,1.9);
    }else if(state.view==="city"){
      for(const room of shopKeys){const door=rooms[room].entry;consider({id:`entry-${room}`,label:`Enter ${rooms[room].name}`},door.x,door.z+.28,0,1.65);}
      if(state.progress.stage>=stages.board)consider({id:"board",label:"Board the Quay Line"},rail.x,rail.z+.16,0,1.88);
      consider({id:"dispatch",label:"Check in at the signal booth"},dispatch.x,dispatch.z+.16,0,1.95);
      for(const p of this.people){
        const info=wards[p.ward];
        consider({id:p.ward,label:`Talk to ${info.name}`},p.flower.root.position.x,p.flower.root.position.z,0,2.25);
      }
      for(const {ward,node} of this.city.relays)
        consider({id:`relay-${ward}`,label:state.progress.lit.includes(ward)?"Check relay":"Tune relay"},node.position.x,node.position.z,.9,2.8);
      consider({id:"tower",label:"Use the broadcast terminal"},tower.x,tower.z+1.48,0,2.25);
    }
    const id=(chosen as Target|null)?.id??null;
    const label=(chosen as Target|null)?.label??"";
    if(id!==this.current||label!==this.hitLabel){this.current=id;this.hitLabel=label;this.hooks.target(chosen);}
  }
  private cameraUpdate(state:Frame,dt:number){
    if(state.view==="title"){
      const compact=this.width<this.height;
      const drift=state.reduced?0:Math.sin(this.time*.15);
      this.cameraWant.set(compact?2.45:4.6,compact?2.61:3.06,compact?15.8:16.65+drift*.2);
      this.cameraLook.set(compact?1.16:-.20,compact?1.42:1.91,compact?7.74:6.25);
    }else if(state.speaker==="dispatch"){
      const front=Math.sin(this.heading), far=Math.cos(this.heading);
      this.cameraWant.set(this.pos.x+front*1.92+far*1.60,1.54,this.pos.z+far*1.92-front*1.60);
      this.cameraLook.copy(this.pos).add(v(0,1.13,0));
      this.camera.position.lerp(this.cameraWant,1-Math.exp(-dt*5));
      this.camera.lookAt(this.cameraLook);
      return;
    }else{
      const gaze=1-Math.exp(-dt*12);
      this.aim.lerp(this.cameraLook.copy(this.pos).add(v(0,1.08,0)),gaze);
      this.orbitYaw+=deltaAngle(this.yaw,this.orbitYaw)*(1-Math.exp(-dt*13));
      const distance=this.room?4.12:this.width<this.height?5.1:6.1;
      const lift=Math.sin(this.pitch)*distance+.75;
      const span=Math.cos(this.pitch)*distance;
      this.cameraWant.set(this.aim.x+Math.sin(this.orbitYaw)*span,this.aim.y+lift,this.aim.z+Math.cos(this.orbitYaw)*span);
      this.cameraLook.copy(this.aim);
      let limit=1;
      const blocks=this.bounds;
      for(let t=.17;t<=1.005;t+=.025){
        const x=T.MathUtils.lerp(this.aim.x,this.cameraWant.x,t);
        const z=T.MathUtils.lerp(this.aim.z,this.cameraWant.z,t);
        const y=T.MathUtils.lerp(this.aim.y,this.cameraWant.y,t);
        if(blocks.some(block=>Math.abs(x-block.x)<block.w*.5+.21&&Math.abs(z-block.z)<block.d*.5+.21&&y<(block.height??block.top??1.18)+.17)){
          limit=t-.045;
          break;
        }
      }
      this.orbitLength=limit<this.orbitLength?limit:T.MathUtils.lerp(this.orbitLength,limit,1-Math.exp(-dt*3.1));
      this.camera.position.copy(this.cameraLook).lerp(this.cameraWant,this.orbitLength);
      this.camera.lookAt(this.cameraLook);
      return;
    }
    this.camera.position.lerp(this.cameraWant,1-Math.exp(-dt*4));
    this.camera.lookAt(this.cameraLook);
  }
  private tick=(stamp:number)=>{
    const elapsed=this.last?Math.max(0,(stamp-this.last)/1000):.016;
    this.last=stamp;
    const dt=clamp(elapsed,.001,.125);
    this.time+=dt;
    const state=this.hooks.read();
    if(state.view!==this.mode){
      this.mode=state.view;
      if(state.view==="city")this.reset();
    }
    // The title has a black backdrop. Keep its hidden WebGL canvas idle.
    const player=state.view==="city";
    if(!player){
      this.frame=requestAnimationFrame(this.tick);
      return;
    }
    this.configure(state.quality);
    const speed=this.locomotion(state,dt);
    const flower=this.sonia;
    flower.root.position.copy(this.pos);
    if(this.room)flower.root.position.y+=this.room==="quay"?.047:.031;
    flower.root.rotation.y=this.heading;
    flower.smile.visible=!state.masked&&state.progress.weather>=55;
    flower.quietMouth.visible=!flower.smile.visible;
    pose(flower,this.time,dt,speed,!this.onGround,state.reduced);
    flower.body.rotation.x+=this.soar*.44;
    flower.head.rotation.x-=this.soar*.36;
    flower.leafs.forEach((leaf,i)=>{
      leaf.scale.set(1+this.soar*1.04,1+this.soar*.46,1);
      leaf.rotation.z+=(i?1:-1)*this.soar*(-.51);
    });
    if(!flower.smile.visible)flower.head.rotation.x+=.085;
    this.patrol(state,dt);
    const indoor=this.room&&this.residentFlowers.get(this.room);
    if(indoor){
      pose(indoor,this.time,dt,0,false,state.reduced);
      const bearing=state.speaker==="resident"?Math.atan2(this.pos.x-residentPosition.x,this.pos.z-residentPosition.z):-.33;
      indoor.root.rotation.y+=deltaAngle(bearing,indoor.root.rotation.y)*(1-Math.exp(-dt*6.1));
      if(state.speaker==="resident"&&!state.reduced){
        indoor.head.rotation.x=-.08+Math.sin(this.time*2.1)*.050;
        indoor.leafs[0].rotation.x=.25+Math.sin(this.time*2.3)*.11;
      }
    }
    const amount=clamp((state.progress.weather-(state.masked?23:0))/100,0,1);
    this.warm=T.MathUtils.damp(this.warm,amount,2.25,Math.min(elapsed,.25));
    const stampGrade=Math.round(this.warm*28);
    if(stampGrade!==this.gradeStamp){
      this.gradeStamp=stampGrade;
      const open=stampGrade/28;
      gradeMaterials(open);
      this.sky.material.uniforms.dawn.value=open*.54;
      this.sky.material.uniforms.top.value.set("#0b1529").lerp(new T.Color("#152e50"),open);
      this.sky.material.uniforms.horizon.value.set("#34405c").lerp(new T.Color("#ae6561"),open);
      (this.scene.fog as T.FogExp2).color.set("#192840").lerp(new T.Color("#435573"),open);
      this.sun.color.set("#96b6e4").lerp(new T.Color("#ffc699"),open);
      this.sun.intensity=.92+open*.63;
      this.ambient.intensity=.97+open*.30;
      this.renderer.toneMappingExposure=.75+open*.13;
    }
    this.dust.rotation.y=state.reduced?0:this.time*.009;
    const train=this.city.tram;
    const boarding=!this.room&&state.progress.stage>=stages.board&&Math.hypot(this.pos.x-rail.x,this.pos.z-rail.z)<6;
    const stop=boarding?rail.x:state.reduced?-10.4:22.1*Math.sin((this.time+6)*.102);
    const wantedVelocity=clamp((stop-train.position.x)*1.55,-3.45,3.45);
    this.tramVelocity=T.MathUtils.damp(this.tramVelocity,wantedVelocity,3.3,dt);
    train.position.x+=this.tramVelocity*dt;
    this.city.relays.forEach(({ward,ring,emblem})=>{
      const lit=state.progress.lit.includes(ward);
      ring.material.emissiveIntensity=T.MathUtils.damp(ring.material.emissiveIntensity,lit?1.02:.32,4.8,dt);
      emblem.material.emissiveIntensity=T.MathUtils.damp(emblem.material.emissiveIntensity,lit?1.16:.27,4.8,dt);
      if(!state.reduced){ring.rotation.z=this.time*.35;emblem.rotation.y=this.time*1.8;}
    });
    this.city.core.material.emissiveIntensity=T.MathUtils.damp(this.city.core.material.emissiveIntensity,.23+this.warm*1.15,6,dt);
    if(!state.reduced)this.city.towerGlow.rotation.y=this.time*.29;
    if(stamp-this.trailClock>550){
      this.trailClock=stamp;
      const task=nextTask(state.progress,this.pos,state.waypoint,this.room);
      const key=`${this.room}:${Math.round(this.pos.x)}:${Math.round(this.pos.z)}:${task?.point.x}:${task?.point.z}`;
      if(key!==this.trailKey){
        this.trailKey=key;
        const inBounds=(p:{x:number;z:number})=>!this.room||(this.room==="quay"?Math.abs(p.x)<11.35&&Math.abs(p.z)<10.35:Math.abs(p.x)<4.26&&Math.abs(p.z)<5.21);
        const route=task?findTrail(this.pos,task.point,this.bounds,inBounds):[];
        this.city.markers.forEach((marker,i)=>{
          const step=route[i+1];
          marker.visible=!!step;
          if(step){marker.position.set(step.x,this.room?.063:.015,step.z);marker.scale.setScalar(i<3?.86:.67);}
        });
      }
    }
    this.cameraUpdate(state,dt);
    this.select(state);
    if(stamp-this.lastReport>155){
      this.lastReport=stamp;
      this.canvas.dataset.world=JSON.stringify({x:this.pos.x.toFixed(2),z:this.pos.z.toFixed(2),y:this.pos.y.toFixed(2),ward:state.progress.lit.length,room:this.room,weather:state.progress.weather,fpsLimit:this.frameLimit,scale:this.resolution,shadow:this.renderer.shadowMap.enabled,smile:flower.smile.visible,camera:this.orbitLength.toFixed(2),pitch:this.pitch,yaw:this.orbitYaw,exposure:this.renderer.toneMappingExposure,glide:this.soar,ground:this.onGround,jump:this.jumpIntent,people:this.people.map(p=>({ward:p.ward,x:p.flower.root.position.x.toFixed(2),z:p.flower.root.position.z.toFixed(2)}))});
      this.hooks.position({x:this.pos.x,z:this.pos.z,room:this.room});
    }
    if(stamp>=this.nextRender-.75){
      const saturation=Math.round(weatherSaturation(this.warm*100)*1000);
      if(saturation!==this.saturation){
        this.saturation=saturation;
        this.canvas.style.setProperty("--scene-saturation",String(saturation/1000));
      }
      const interval=1000/this.frameLimit;
      this.nextRender=Math.max(this.nextRender+interval,stamp+interval*.25);
      const shadowCadence=this.shadeLow?420:155;
      this.renderer.shadowMap.needsUpdate=Math.floor(stamp/shadowCadence)!==Math.floor(this.lastRender/shadowCadence);
      this.renderer.render(this.scene,this.camera);
      this.lastRender=stamp;
    }
    this.frame=requestAnimationFrame(this.tick);
  };
  dispose(){
    cancelAnimationFrame(this.frame);
    this.observer.disconnect();
    this.scene.traverse(o=>{
      if(o instanceof T.Mesh || o instanceof T.Points){
        o.geometry.dispose();
        if (o.material?.map instanceof T.Texture) o.material.map.dispose();
        o.material.dispose();
      }
    });
    this.sky.material.uniforms.skyline.value.dispose();
    this.reflectionTarget?.dispose();
    this.renderer.dispose();
  }
}
const v=(x:number,y:number,z:number)=>new T.Vector3(x,y,z);
