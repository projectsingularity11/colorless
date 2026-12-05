import * as T from "three";
import { buildCity, flowerPalette, makeFlower, pose } from "./art";
import { petals, spawn, terrainHeight, tower, walkable, wardKeys, wards, type Progress, type TargetId, type Vec } from "./level";

export type Target = { id:TargetId; label:string };
export interface Controls { keys:Set<string>; jump:number; thumb:Vec; orbit:Vec }
export type View = "title" | "city";
type Frame = { view:View; blocked:boolean; speaker:TargetId|null; progress:Progress; reduced:boolean; controls:Controls };
type Hooks = {
  read:()=>Frame;
  target:(value:Target|null)=>void;
  collect:(id:number)=>void;
  position:(point:Vec)=>void;
};
const clamp=(v:number,a:number,b:number)=>Math.min(b,Math.max(a,v));
const TAU=Math.PI*2;
const deltaAngle=(a:number,b:number)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));

function skyline(scene:T.Scene) {
  const atmosphere=new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,depthTest:false,
    uniforms: { dawn:{value:0}, top:{value:new T.Color("#7a83ce")}, horizon:{value:new T.Color("#e7b8b8")} },
    vertexShader:`varying vec3 ray; void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`
      varying vec3 ray;
      uniform float dawn;
      uniform vec3 top;
      uniform vec3 horizon;
      void main(){
        vec3 d=normalize(ray);
        float h=smoothstep(-.12,.53,d.y);
        vec3 c=mix(horizon,top,h);
        vec3 sun=normalize(vec3(-.52,.33,-1.0));
        float l=max(dot(d,sun),0.);
        c+=vec3(.26,.147,.043)*pow(l,11.);
        c+=vec3(.42,.244,.104)*pow(l,38.)*(.6+dawn*.4);
        c+=vec3(.75,.48,.22)*smoothstep(.996,.998,l);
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
  private camera=new T.PerspectiveCamera(51,1,.12,155);
  private renderer:T.WebGLRenderer;
  private city;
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
  private jumpIntent=-1;
  private pendingJump=-Infinity;
  private onGround=true;
  private warm=0;
  private time=0;
  private walkTime=0;
  private last=0;
  private lastRender=0;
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
    this.renderer.setPixelRatio(this.shadeLow?.80:Math.min(devicePixelRatio,1.5));
    this.renderer.outputColorSpace=T.SRGBColorSpace;
    this.renderer.toneMapping=T.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure=1.30;
    this.renderer.shadowMap.enabled=true;
    this.renderer.shadowMap.type=T.PCFShadowMap;
    this.renderer.shadowMap.autoUpdate=false;
    this.scene.fog=new T.FogExp2("#9e9bc8",.021);
    this.sky=skyline(this.scene);
    this.dust=atmosphereBits(this.scene);
    this.ambient=new T.HemisphereLight("#d7e1ff","#ba7290",2.19);
    this.scene.add(this.ambient);
    this.sun=new T.DirectionalLight("#ffe2bd",3.55);
    this.sun.position.set(-22,38,16);
    this.sun.target.position.set(0,0,-5);
    this.sun.castShadow=true;
    this.sun.shadow.mapSize.set(this.shadeLow?640:1536,this.shadeLow?768:1536);
    this.sun.shadow.camera.left=-29;this.sun.shadow.camera.right=29;
    this.sun.shadow.camera.top=33;this.sun.shadow.camera.bottom=-33;
    this.sun.shadow.camera.far=88;this.sun.shadow.normalBias=.035;this.sun.shadow.bias=-.00035;
    this.sun.shadow.intensity=.69;
    this.scene.add(this.sun,this.sun.target);
    const rim=new T.DirectionalLight("#beb6fa",1.04);rim.position.set(27,12,-26);this.scene.add(rim);
    this.city=buildCity(this.scene);
    this.sonia=makeFlower(this.scene,flowerPalette.sonia,1.19);
    this.people=wardKeys.map((name,i)=>{
      const flower=makeFlower(this.scene,flowerPalette[name],1.02+i*.045);
      const home=wards[name].home;
      flower.root.position.set(home.x,0,home.z);
      return {ward:name,flower,leg:i%3,wait:.82+i*.86};
    });
    this.camera.position.set(5,3.8,17); this.camera.lookAt(-1,2,4);
    this.observer=new ResizeObserver(this.resize);
    this.observer.observe(canvas);
    this.resize();
    this.frame=requestAnimationFrame(this.tick);
  }
  reset(){
    this.pos.set(spawn.x,0,spawn.z);
    this.motion.set(0,0);
    this.yaw=.07;this.pitch=.31;this.heading=0;this.rise=0;
    this.onGround=true;this.pendingJump=-Infinity;
    this.jumpIntent=this.hooks.read().controls.jump;
    this.aim.copy(this.pos).add(v(0,1.44,0));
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
      this.yaw-=orbit.x*.0054;
      this.pitch=clamp(this.pitch+orbit.z*.0035,.14,.78);
    }
    orbit.x=orbit.z=0;
    const turn=Number(keys.has("r"))-Number(keys.has("q"));
    if(allowed)this.yaw+=turn*dt*1.55;
    const forward=allowed?Number(keys.has("w")||keys.has("arrowup"))-Number(keys.has("s")||keys.has("arrowdown"))-thumb.z:0;
    const right=allowed?Number(keys.has("d")||keys.has("arrowright"))-Number(keys.has("a")||keys.has("arrowleft"))+thumb.x:0;
    const norm=Math.max(1,Math.hypot(forward,right));
    const pace=keys.has("shift")?5.55:4.22;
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
      this.rise=4.12;this.onGround=false;
    }
    const steps=Math.max(1,Math.ceil(dt/.013));
    const slice=dt/steps;
    let distance=0;
    for(let i=0;i<steps;i++){
      const old=this.pos.y;
      const next=old+this.rise*slice-6.1*slice*slice;
      this.rise-=12.2*slice;
      const {x,z}=this.pos;
      const foot=Math.max(old,next);
      if(walkable({x:x+this.motion.x*slice,z},foot,this.city.blocks))this.pos.x+=this.motion.x*slice;
      if(walkable({x:this.pos.x,z:z+this.motion.y*slice},foot,this.city.blocks))this.pos.z+=this.motion.y*slice;
      distance+=Math.hypot(this.pos.x-x,this.pos.z-z);
      const ground=terrainHeight(this.pos,this.city.blocks,old+.026);
      this.onGround=this.rise<=0 && next<=ground;
      this.pos.y=this.onGround?ground:next;
      if(this.onGround)this.rise=0;
    }
    const speed=dt>0?distance/dt:0;
    if(speed>.09)this.heading+=deltaAngle(Math.atan2(this.motion.x,this.motion.y),this.heading)*(1-Math.exp(-dt*13));
    return speed;
  }
  private patrol(state:Frame,dt:number){
    for(const info of this.people){
      const {ward,flower}=info, place=flower.root.position;
      const route=wards[ward].walk;
      const talking=state.speaker===ward || state.speaker==="tower";
      const dx=this.pos.x-place.x,dz=this.pos.z-place.z;
      const close=state.view==="city"&&Math.hypot(dx,dz)<1.95;
      let velocity=0;
      if(talking||close){
        flower.root.rotation.y+=deltaAngle(Math.atan2(dx,dz),flower.root.rotation.y)*(1-Math.exp(-dt*8));
      }else if(!state.reduced || state.view==="city"){
        info.wait-=dt;
        if(info.wait<=0){
          const [x,z]=route[info.leg];
          const tx=x-place.x,tz=z-place.z,len=Math.hypot(tx,tz);
          if(len<.086){
            info.leg=(info.leg+1)%route.length;
            info.wait=.55+info.leg*.22;
          }else{
            const step=Math.min(dt*1.24,len);
            place.x+=tx/len*step;place.z+=tz/len*step;
            flower.root.rotation.y+=deltaAngle(Math.atan2(tx,tz),flower.root.rotation.y)*(1-Math.exp(-dt*8));
            velocity=1.24;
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
        if(!walkable({x:T.MathUtils.lerp(this.pos.x,x,fraction),z:T.MathUtils.lerp(this.pos.z,z,fraction)},Math.max(height,this.pos.y)+1.05,this.city.blocks,.18))return;
      }
      best=d;chosen=target;
    };
    if(state.view==="city"){
      for(const p of this.people){
        const info=wards[p.ward];
        consider({id:p.ward,label:`Talk to ${info.name}`},p.flower.root.position.x,p.flower.root.position.z,0,2.25);
      }
      for(const {ward,node} of this.city.relays)
        consider({id:`relay-${ward}`,label:state.progress.lit.includes(ward)?"Check relay":"Tune relay"},node.position.x,node.position.z,.9,2.25);
      consider({id:"tower",label:"Use the broadcast terminal"},tower.x,tower.z+.82,0,2.45);
    }
    const id=(chosen as Target|null)?.id??null;
    if(id!==this.current){this.current=id;this.hooks.target(chosen);}
  }
  private cameraUpdate(state:Frame,dt:number){
    if(state.view==="title"){
      const compact=this.width<this.height;
      const drift=state.reduced?0:Math.sin(this.time*.15);
      this.cameraWant.set(compact?2.45:4.6,compact?2.61:3.06,compact?15.8:16.65+drift*.2);
      this.cameraLook.set(compact?1.16:-.20,compact?1.42:1.91,compact?7.74:6.25);
    }else{
      const gaze=1-Math.exp(-dt*12);
      this.aim.lerp(this.cameraLook.copy(this.pos).add(v(0,1.30,0)),gaze);
      const distance=this.width<this.height?5.3:6.5;
      const lift=Math.sin(this.pitch)*distance+.87;
      const span=Math.cos(this.pitch)*distance;
      this.cameraWant.set(this.aim.x+Math.sin(this.yaw)*span,this.aim.y+lift,this.aim.z+Math.cos(this.yaw)*span);
      this.cameraLook.copy(this.aim);
      for(let t=.21;t<=1;t+=.11){
        const x=T.MathUtils.lerp(this.aim.x,this.cameraWant.x,t);
        const z=T.MathUtils.lerp(this.aim.z,this.cameraWant.z,t);
        const y=T.MathUtils.lerp(this.aim.y,this.cameraWant.y,t);
        if(!walkable({x,z},y,this.city.blocks,.27)){
          this.cameraWant.lerp(this.aim,1-Math.max(.19,t-.13));
          break;
        }
      }
    }
    const ease=1-Math.exp(-dt*(state.view==="title"?4:9));
    this.camera.position.lerp(this.cameraWant,ease);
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
    const player=state.view==="city";
    const speed=player?this.locomotion(state,dt):0;
    const flower=this.sonia;
    if(player){
      flower.root.position.copy(this.pos);
      flower.root.rotation.y=this.heading;
    }else{
      flower.root.position.set(1.42,0,10.45);
      flower.root.rotation.y=.35+Math.sin(this.time*.58)*.15*Number(!state.reduced);
    }
    pose(flower,this.time,dt,speed,player&&!this.onGround,state.reduced);
    this.patrol(state,dt);
    const amount=state.view==="title"?.52:state.progress.lit.length*.2+(state.progress.ending!==null?.35:0);
    this.warm=T.MathUtils.lerp(this.warm,amount,dt*1.7);
    this.sky.material.uniforms.dawn.value=this.warm;
    this.sky.material.uniforms.top.value.set("#7a83cb").lerp(new T.Color("#7eb9e0"),this.warm);
    this.sky.material.uniforms.horizon.value.set("#dfb1c0").lerp(new T.Color("#ffc791"),this.warm);
    this.sun.color.set("#ffe0c4").lerp(new T.Color("#ffce96"),this.warm);
    this.ambient.intensity=1.95+this.warm*.44;
    this.dust.rotation.y=state.reduced?0:this.time*.009;
    if(!state.reduced)this.city.tram.position.x=-31+((this.time*2.13+7)%63);
    else this.city.tram.position.x=-10.4;
    this.city.relays.forEach(({ward,ring,emblem})=>{
      const lit=state.progress.lit.includes(ward);
      ring.material.emissiveIntensity=lit?1.8:.44;
      emblem.material.emissiveIntensity=lit?2.2:.35;
      if(!state.reduced){ring.rotation.z=this.time*.35;emblem.rotation.y=this.time*1.8;}
    });
    this.city.core.material.emissiveIntensity=.31+this.warm*2.5;
    if(!state.reduced)this.city.towerGlow.rotation.y=this.time*.29;
    this.city.tokens.forEach((g,i)=>{
      g.visible=!state.progress.petals.includes(i);
      if(!g.visible) return;
      if(!state.reduced){g.rotation.y=this.time*1.58+i;g.position.y=.62+Math.sin(this.time*2.2+i)*.09;}
      const point=petals[i];
      if(player&&!state.blocked&&this.pos.y<1.25&&Math.hypot(this.pos.x-point.x,this.pos.z-point.z)<.82){
        g.visible=false;this.hooks.collect(i);
      }
    });
    this.cameraUpdate(state,dt);
    this.select(state);
    if(stamp-this.lastReport>155){
      this.lastReport=stamp;
      this.canvas.dataset.world=JSON.stringify({x:this.pos.x.toFixed(2),z:this.pos.z.toFixed(2),y:this.pos.y.toFixed(2),ward:state.progress.lit.length,ground:this.onGround,jump:this.jumpIntent,people:this.people.map(p=>({ward:p.ward,x:p.flower.root.position.x.toFixed(2),z:p.flower.root.position.z.toFixed(2)}))});
      if(player)this.hooks.position(this.pos);
    }
    if(stamp-this.lastRender>(this.shadeLow?43:15)){
      const shadowCadence=this.shadeLow?270:90;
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
    this.renderer.dispose();
  }
}
const v=(x:number,y:number,z:number)=>new T.Vector3(x,y,z);
