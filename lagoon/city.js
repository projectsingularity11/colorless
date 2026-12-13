import * as T from 'three'
import {Reflector} from 'three/addons/objects/Reflector.js'
import map from './venice.b64?raw'
import bridge from './rialto.b64?raw'
const V=T.Vector3
export async function unpack(b64){
  const raw=Uint8Array.from(atob(b64),c=>c.charCodeAt(0))
  const stream=new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate'))
  return new Uint8Array(await new Response(stream).arrayBuffer())
}
export function site(x,y,h=0){return new V((x-1747)*.42,h,(y-1748)*.42)}
const tint=['#efb989','#d77e62','#feebd3','#e8c78a','#f6d6ae','#bd7360','#df9d68','#cfad92']
function wallTexture(plaster){
  const el=document.createElement('canvas');el.width=1024;el.height=1024
  const ctx=el.getContext('2d')
  ctx.drawImage(plaster,0,0,1024,1024)
  const shade=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h)}
  shade(0,5,1024,14,'#251c1675')
  shade(0,0,1024,8,'#ded3bf')
  for(let i=0;i<4;i++){
    const x=i*256+76
    for(let j=0;j<2;j++){
      const y=73+j*494
      ctx.shadowColor='#180e11aa';ctx.shadowBlur=15;ctx.shadowOffsetY=11
      shade(x-10,y-9,124,303,'#ddd2ba')
      ctx.shadowColor='transparent'
      shade(x,y,104,283,'#212b2b')
      shade(x+8,y+9,88,256,(i+j*4)%3===1?'#ffb74f':'#26405a')
      shade(x+8,y+8,88,96,'#fff8c31c')
      for(let v=0;v<5;v++)shade(x+6,y+13+v*60,92,5,'#282524')
      shade(x+49,y,6,276,'#29291f')
      if(i!==j+1)for(const off of [-63,115]){
        shade(x+off,y,51,282,'#213932')
        for(let k=0;k<34;k++)shade(x+off+4,y+6+k*8,43,4,'#455449')
      }
      shade(x-20,y+303,146,18,'#2418156b')
      shade(x-20,y+289,146,16,'#ece1cd')
      if(i===2||i===0){
        shade(x-40,y+278,184,36,'#19181775')
        for(let j=0;j<18;j++)shade(x-38+j*10,y+208,3,87,'#242623')
        shade(x-42,y+203,186,7,'#252424')
        shade(x-45,y+292,192,16,'#f5e6cf')
      }
    }
  }
  const tex=new T.CanvasTexture(el)
  tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=4
  return tex
}
class Batch{
  p=[];uv=[];c=[]
  vertex(a,u,v,color){
    this.p.push(a.x,a.y,a.z);this.uv.push(u,v);const shade=.65+.35*Math.min(1,Math.max(0,a.y)/9)
    this.c.push(color.r*shade,color.g*shade,color.b*(.2+.8*shade))
  }
  wall(a,b,h,color,cols,rows){
    const t=new V(0,h,0),c=b.clone().add(t),d=a.clone().add(t)
    for(const [p,u,v] of [[a,0,0],[b,cols,0],[c,cols,rows],[a,0,0],[c,cols,rows],[d,0,rows]])this.vertex(p,u,v,color)
  }
  geo(){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(this.p,3))
    g.setAttribute('color',new T.Float32BufferAttribute(this.c,3))
    g.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2))
    g.computeVertexNormals()
    return g
  }
  add(scene,texture){
    const sections=new Map()
    for(let i=0;i<this.p.length;i+=9){
      const key=Math.floor(this.p[i]/105)*100+Math.floor(this.p[i+2]/105)
      if(!sections.has(key))sections.set(key,new Batch())
      const b=sections.get(key)
      for(let j=i;j<i+9;j++){b.p.push(this.p[j]);b.c.push(this.c[j])}
      for(let j=i/3*2;j<i/3*2+6;j++)b.uv.push(this.uv[j])
    }
    const material=new T.MeshStandardMaterial({map:texture,vertexColors:true,side:T.DoubleSide,roughness:.85})
    return Array.from(sections.values(),part=>{
      const mesh=new T.Mesh(part.geo(),material)
      mesh.geometry.computeBoundingSphere()
      scene.add(mesh)
      return mesh
    })
  }
}
function canal(scene,water){
  const g=water.geo()
  g.rotateX(Math.PI/2)
  const mirror=new Reflector(g,{textureWidth:512,textureHeight:288,multisample:0,clipBias:.001})
  mirror.rotateX(-Math.PI/2)
  const mat=mirror.material
  mat.side=T.DoubleSide
  mat.uniforms.t={value:0}
  mat.vertexShader='varying vec3 world;\n'+mat.vertexShader.replace('gl_Position =','world=(modelMatrix*vec4(position,1.)).xyz; gl_Position =')
  mat.fragmentShader='uniform float t; varying vec3 world;\n'+mat.fragmentShader.replace(/vec4 base = texture2DProj[^;]*;\s*gl_FragColor =[^;]*;/,`
    vec2 p=world.xz;
    p+=vec2(.51*sin(p.y*1.7+t*.4)+.17*cos(dot(p,vec2(1.9,3.2))-t),.52*sin(p.x*.87-t*.31)+.22*sin(p.y*2.53+t*.76));
    float a=sin(p.x*1.63+p.y*2.34+t*1.43+sin(p.x*.9+t));
    float b=sin(p.y*5.12-p.x*4.27-t*1.7+a);
    float c=sin(p.x*13.1+p.y*17.+t*3.+b*.85);
    vec2 d=vec2(.003*a+.001*c,.009*b+.007*a+.002*c);
    vec3 view=normalize(cameraPosition-world);
    vec3 norm=normalize(vec3(d.x*4.,1.,d.y*3.4));
    float fresnel=pow(1.-clamp(dot(view,norm),0.,1.),3.);
    vec3 reflection=texture2D(tDiffuse,clamp(vUv.xy/vUv.w+d,.001,.999)).rgb;
    vec3 water=mix(vec3(.008,.073,.13),vec3(.036,.31,.32),.42+.19*a+.15*b+.07*c);
    float shine=pow(max(0.,dot(reflect(-view,norm),normalize(vec3(.34,.39,-.84)))),135.);
    vec3 wash=mix(water,reflection,.27+fresnel*.57)+vec3(1.,.74,.36)*shine*1.8;
    gl_FragColor=vec4(mix(wash,vec3(.68,.36,.3),smoothstep(90.,310.,distance(world,cameraPosition))*.88),1.);
  `)
  scene.add(mirror)
  return time=>{mat.uniforms.t.value=time}
}
export async function build(scene){
  const loader=new T.TextureLoader()
  const [bytes,model,plaster,tiles,pavers]=await Promise.all([unpack(map),unpack(bridge),
    ...['rough_plaster_03','clay_roof_tiles_02','cobblestone_floor_08'].map(id=>loader.loadAsync('/'+id+'.jpg'))])
  for(const tex of [plaster,tiles,pavers]){
    tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4
  }
  const base=new T.Mesh(new T.PlaneGeometry(2200,2200),new T.MeshStandardMaterial({map:pavers,color:0x9c9182}))
  pavers.repeat.set(420,420);base.rotation.x=-Math.PI/2;base.position.y=-.16;base.receiveShadow=true;scene.add(base)
  let j=0
  function read(){
    let n=0,s=0,x
    do{x=bytes[j++];n|=(x&127)<<s;s+=7}while(x&128)
    return n&1?-(n+1)/2:n/2
  }
  const facades=new Batch(),roofs=new Batch(),water=new Batch(),stone=new Batch(),plain=new Batch()
  const white=new T.Color('white'),ivory=new T.Color('#e5cfac'),brick=new T.Color('#934729')
  const bridges=[]
  const ochre=new T.Color('#f15833'),strip=new T.Color('#ffe6b8'),iron=new T.Color('#392d42'),cypress=new T.Color('#197c70')
  function storefront(a,b,h,k){
    const dir=b.clone().sub(a).normalize(),n=new V(dir.z,0,-dir.x)
    const at=(x,y,z)=>a.clone().lerp(b,x).setY(y).addScaledVector(n,z)
    const quad=(a,b,c,d,color)=>{for(const p of [a,b,c,a,c,d])stone.vertex(p,0,0,color)}
    const top=Math.min(3.2,h*.42)
    if(k%4===0||k%7===2){
      for(let i=0;i<11;i++){
        const x=.07+.86*i/11,end=x+.86/11,col=i%2?strip:k%4?cypress:ochre
        const left=at(x,top-.44,1.22),right=at(end,top-.44,1.22)
        quad(at(x,top,.02),at(end,top,.02),right,left,col)
        quad(left,right,at(end,top-.7,1.22),at(x,top-.7,1.22),col)
      }
      quad(at(.07,top-.65,.04),at(.93,top-.65,.04),at(.93,.69,.04),at(.07,.69,.04),iron)
    }
    if(k%3===0){
      const y=h/Math.max(2,Math.round(h/3.5))+.12
      quad(at(.18,y,0),at(.82,y,0),at(.82,y,.88),at(.18,y,.88),strip)
      stone.wall(at(.18,y-.25,.89),at(.82,y-.25,.89),.27,strip,1,1)
      stone.wall(at(.18,y+.88,.89),at(.82,y+.88,.89),.07,iron,1,1)
      for(let i=0;i<=16;i++){
        let p=at(.18+.04*i,y,.89);stone.wall(p,p.clone().addScaledVector(dir,.049),.9,iron,1,1)
      }
    }
  }
  while(j<bytes.length){
    const type=read(),len=read()
    let x=0,z=0
    const ring=[]
    for(let k=0;k<len;k++)ring.push(site(x+=read(),z+=read()))
    if(type===-2)continue
    if(type===-1){bridges.push(ring);continue}
    if(ring[0].equals(ring.at(-1)))ring.pop()
    if(ring.length<3)continue
    const poly=ring.map(v=>new T.Vector2(v.x,v.z))
    const area=T.ShapeUtils.area(poly)
    if(area<=0)continue
    const faces=T.ShapeUtils.triangulateShape(poly,[])
    if(!type){
      for(const face of faces)for(const k of face)water.vertex(ring[k],0,0,white)
      continue
    }
    const mid=new T.Box3().setFromPoints(ring).getCenter(new V())
    const seed=Math.abs(Math.floor(mid.x*19+mid.z*13))
    if(Math.abs(mid.x*.76+mid.z*.65)<27&&Math.abs(mid.x*.65-mid.z*.76+12)<12.6)continue
    const h=type===5?8+seed%9:Math.min(type,90)
    const color=new T.Color(tint[seed%8]),roofTone=new T.Color('#eabba5').multiplyScalar(.68+(seed%7)*.06)
    const close=mid.length()<260||mid.distanceToSquared(new V(-247,0,-260))<23000
    if(mid.length()>525)continue
    for(let k=0;k<ring.length;k++){
      const a=ring[k],b=ring[(k+1)%ring.length],length=a.distanceTo(b)
      if(length<.01)continue
      a.y=b.y=-.22
      const wall=length>=2.15&&h>4
      ;(wall?facades:plain).wall(a,b,h+.22,color,Math.max(1,Math.round(length/2.6))*.25,Math.max(1,Math.round(h/3.5))*.5)
      if(close){
        if(length>4&&length<19&&h>6)storefront(a,b,h,seed+k)
        stone.wall(a.clone().add(new V(b.z-a.z,0,a.x-b.x).setLength(.06)),b.clone().add(new V(b.z-a.z,0,a.x-b.x).setLength(.06)),.87,new T.Color("#66584a"),1,1)
        const off=new V(b.z-a.z,0,a.x-b.x).setLength(.15)
        const u=a.clone().add(off),v=b.clone().add(off)
        u.y=v.y=h-.3;stone.wall(u,v,.35,ivory,1,1)
      }
    }
    for(const face of faces){
      const corners=face.map(k=>ring[k].clone().setY(h))
      const centre=corners.reduce((a,p)=>a.add(p),new V()).multiplyScalar(1/3)
      centre.y+=Math.min(2,Math.sqrt(area)*.105)
      for(let k=0;k<3;k++)for(const p of [corners[k],corners[(k+1)%3],centre])roofs.vertex(p,p.x*.28,p.z*.28,roofTone)
    }
  }
  for(const g of bridges)for(let i=1;i<g.length;i++){
    const a=g[i-1],b=g[i]
    if(Math.min(a.length(),b.length())<33||a.distanceTo(b)<.5)continue
    const n=new V(b.z-a.z,0,a.x-b.x).setLength(1.1)
    const pts=[a.clone().add(n),a.clone().sub(n),b.clone().sub(n),b.clone().add(n)]
    for(let k=0;k<4;k++)stone.wall(pts[k],pts[(k+1)%4],1.45,ivory,1,1)
    for(const k of [0,1,2,0,2,3])stone.vertex(pts[k].setY(1.45),0,0,ivory)
  }
  const colors=[new T.Color('#f5e3c4'),white,brick,new T.Color('#263d39')]
  for(const [m,verts,tris] of JSON.parse(new TextDecoder().decode(model))){
    const pp=verts.map(([x,y,z])=>new V((.758*x-.652*y)/100-8,z/100,(.652*x+.758*y)/100+9))
    for(const tri of tris)for(const k of tri)plain.vertex(pp[k],verts[k][0]/430+verts[k][1]/535,pp[k].y/4,colors[m])
  }
  const chunks=[...facades.add(scene,wallTexture(plaster.image)),...plain.add(scene,plaster),
    ...stone.add(scene,null),...roofs.add(scene,tiles)]
  const ripple=canal(scene,water)
  return (time,pos)=>{
    ripple(time)
    for(const mesh of chunks){
      const {center,radius}=mesh.geometry.boundingSphere
      mesh.visible=center.distanceToSquared(pos)<(260+radius)**2
    }
  }
}
