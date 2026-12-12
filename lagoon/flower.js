import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
const V=T.Vector3
const texture=new T.TextureLoader()
const load=new GLTFLoader()
const models={}
export async function botanical(name){
  if(!models[name])models[name]=load.loadAsync('/'+name+'/bloom.gltf')
  const g=(await models[name]).scene
  const bouquet=new T.Group()
  g.children.slice(0,3).forEach((plant,i)=>{
    const clone=plant.clone()
    clone.position.set(0,0,0)
    const size=new T.Box3().setFromObject(clone).getSize(new V())
    clone.scale.multiplyScalar((i===0?1:.67)/Math.max(size.y,size.x,size.z))
    const box=new T.Box3().setFromObject(clone)
    clone.position.copy(box.getCenter(new V())).multiplyScalar(-1)
    clone.position.y=-box.min.y
    clone.position.x+=(i===0?0:i===1?-.23:.24)
    clone.position.z=i*.087
    bouquet.add(clone)
  })
  return bouquet
}
function rayGeometry(kind){
  // Cross sections of a cupped ray floret, with an uneven, three-toothed tip.
  const g=new T.PlaneGeometry(1,1,14,20),pos=g.attributes.position,uv=g.attributes.uv
  const colors=[]
  for(let i=0;i<pos.count;i++){
    const x=uv.getX(i)*2-1,t=uv.getY(i),u=t*Math.PI
    const width=[.126,.33,.49,.23][kind]*(.16+.84*Math.pow(Math.sin(u*(kind===3?.98:.90)),kind===2?.38:.68))
    const y=.22+t*.8-(kind===2?.17:.055)*x*x*t**6+.021*Math.cos(x*8)*t**8
    const ribs=.006*Math.sin(x*17+t*.91)+.002*Math.cos(x*42)
    pos.setXYZ(i,x*width,y,.065*Math.sin(u*1.6)+[.04,.068,.19,.09][kind]*x*x+.032*x*t+ribs)
    const c=new T.Color(['#8f3006','#791640','#311428','#25125a'][kind]).lerp(new T.Color(['#f5a308','#eb72ab','#cb2418','#6053db'][kind]),Math.min(1,t*3.7))
    c.lerp(new T.Color(['#ffe478','#ffdae7','#ff734a','#cdc7ff'][kind]),t**1.6).multiplyScalar(.92+ribs*12)
    colors.push(c.r,c.g,c.b)
  }
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.computeVertexNormals()
  return g
}
export function sunflower(kind=0){
  const head=new T.Group(),petals=[],g=rayGeometry(kind)
  const mat=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.56,emissive:0x612400,emissiveIntensity:.24})
  mat.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      float veins=sin(vUv.x*146.+sin(vUv.y*6.)*.6);
      float dust=fract(sin(dot(floor(vUv*vec2(196.,550.)),vec2(12.9898,78.233)))*43758.5453);
      diffuseColor.rgb*=.92+.10*veins+.21*dust+.035*sin(vUv.x*560.);
    `)
  }
  mat.defines={USE_UV:''}
  const count=[47,15,9,12][kind]
  for(let i=0;i<count;i++){
    const spin=new T.Group(),p=new T.Mesh(g,mat)
    spin.rotation.z=kind?i*Math.PI*2/count+.042*Math.sin(i*2.3):i*2.399963
    spin.position.z=i%2?-.048:0
    p.scale.set(1+.13*Math.cos(i*8),.93+.12*Math.sin(i*31)+.043*Math.cos(i*73),1)
    spin.add(p);head.add(spin);petals.push(p)
  }
  const centre=new T.Mesh(new T.SphereGeometry(.416,64,32),new T.MeshStandardMaterial({color:'#391b0d'}))
  centre.scale.setScalar([1,.58,.45,.42][kind]);centre.scale.z*=.43;head.add(centre)
  const seeds=new T.InstancedMesh(new T.IcosahedronGeometry(.013,0),new T.MeshStandardMaterial({roughness:.8}),1350)
  const o=new T.Object3D()
  for(let i=0;i<seeds.count;i++){
    const r=Math.sqrt(i/seeds.count),a=i*2.399963
    o.position.set(.413*r*Math.sin(a),.413*r*Math.cos(a),.178*Math.sqrt(1-r*r)+.007)
    o.rotation.set(-.45*r*Math.cos(a),.45*r*Math.sin(a),a)
    o.scale.set(.9,.87,.7+r**6*2.2);o.updateMatrix()
    seeds.setMatrixAt(i,o.matrix)
    seeds.setColorAt(i,new T.Color(kind===1?'#ef9621':kind===3?'#f1b948':r>.9?'#e28a0a':r>.74?'#592709':'#2e1d12').multiplyScalar(.48+.8*Math.sin(i*36)**2))
  }
  seeds.scale.copy(centre.scale);seeds.scale.z/=.43;head.add(seeds)
  head.userData.breathe=(time,fold,wind)=>{
    petals.forEach((p,i)=>{
      p.rotation.x=(i%2?-.22:.09)+.19*Math.sin(31*i)+kind*.05+fold*.68+wind*.18*Math.sin(time*5+i*2.4)+.035*Math.cos(time*1.4+i)
      p.rotation.y=.19*Math.sin(i*39)+.12*wind
    })
  }
  return head
}
export async function vista(name){
  const photo=await texture.loadAsync('/'+name+'.webp')
  photo.colorSpace=T.SRGBColorSpace
  photo.wrapS=T.RepeatWrapping
  photo.anisotropy=4
  return photo
}
