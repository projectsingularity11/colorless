import * as T from 'three'

// Follow the current after the wreath opens. The seeds start together and
// respond to small changes in the surface flow as they separate.
export function scatter(scene){
 const seeds=new T.InstancedMesh(new T.SphereGeometry(1,9,6),new T.MeshStandardMaterial({roughness:.38}),96)
 const grain=new T.Object3D(),colors=['#f7b71e','#ffce27','#fff5a3','#ed7925']
 seeds.frustumCulled=false;seeds.visible=false
 for(let i=0;i<seeds.count;i++)seeds.setColorAt(i,new T.Color(colors[i%4]))
 scene.add(seeds)
 let elapsed=0
 return (active,dt,still)=>{
   if(!active){seeds.visible=false;elapsed=0;return}
   seeds.visible=true
   elapsed=still?8:elapsed+dt
   for(let i=0;i<seeds.count;i++){
     const a=i*2.39996
     const t=Math.max(0,elapsed-i*.019)
     const r=Math.sqrt(i+1)*(.054+.27*(1-Math.exp(-.61*t)))
     const s=a+.09*Math.sin(a+t*.36)
     const x=Math.sin(s)*r,z=Math.cos(s)*r
     const drift=(1-Math.exp(-t*.133))
     grain.position.set(-23+x+drift*2.7+.09*Math.sin(t*.7+a),.09+Math.max(0,1.35-t*t*3)+.028*Math.cos(i+t*2),26+z-drift*2.6)
     grain.scale.set(.059,.026,.123)
     grain.rotation.set(.18*Math.sin(t+i),a+.21*t,.2*Math.sin(t*2+i))
     grain.updateMatrix()
     seeds.setMatrixAt(i,grain.matrix)
   }
   seeds.instanceMatrix.needsUpdate=true
 }
}
