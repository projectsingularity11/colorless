import * as T from 'three'

// Palette and silhouettes from the supplied six-flower reference sheet.
const cast=[
 ['#ffb508','#ffe09a',6],['#ff5786','#ffb820',5],
 ['#ffde70','#469ad6',5],['#9d52c3','#d9bde3',6]]
const ball=new T.SphereGeometry(1,40,24)
const ink=new T.MeshBasicMaterial({color:'#251c32'})
const dot=new T.MeshBasicMaterial({color:'#fffdf2'})
function print(color){
  return new T.ShaderMaterial({uniforms:{tint:{value:new T.Color(color)}},
    vertexShader:`varying vec3 N;
      void main(){N=normalMatrix*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 N;uniform vec3 tint;
      void main(){
        vec3 n=normalize(N);
        float l=dot(n,normalize(vec3(-.52,.83,.49)));
        float spot=1.-smoothstep(.22,.32,length(fract(mat2(.8,-.6,.6,.8)*gl_FragCoord.xy/5.)-.5));
        vec3 c=tint*(.62+.38*step(.02,l))*(1.-spot*.29*(1.-step(.3,l)));
        c=mix(c,vec3(1.,.96,.8),.34*step(.93,l));
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`})
}
export function bloom(index){
  const [petal,disc,count]=cast[index],root=new T.Group()
  function shape(parent,x,y,z,w,h,d,m,outline=0){
    if(outline)shape(parent,x,y,z-.017,w+outline,h+outline,d,ink)
    const g=new T.Mesh(ball,m);g.scale.set(w,h,d);g.position.set(x,y,z);parent.add(g);return g
  }
  const rays=[],mat=print(petal)
  for(let i=0;i<count;i++){
    const a=i*Math.PI*2/count+.26
    const ray=new T.Group()
    ray.rotation.z=a
    shape(ray,0,.59,-.1,.39,.48+.04*Math.sin(i*7),.175,mat,.026)
    root.add(ray);rays.push(ray)
  }
  shape(root,0,0,.12,.684,.592,.235,print(disc),.028)
  const eyes=[-1,1].map(s=>{
    const eye=new T.Group()
    eye.position.set(s*.226,.062,.323)
    shape(eye,0,0,0,.183,.216,.062,dot,.014)
    shape(eye,.046,.042,.055,.121,.152,.045,ink)
    shape(eye,.083,.109,.097,.035,.035,.011,dot)
    root.add(eye)
    for(let i=0;i<3;i++){
      const line=shape(root,s*(.36+i*.048),-.156,.323,.009,.04,.012,print('#db6e62'))
      line.rotation.z=-.4
    }
    return eye
  })
  const smile=new T.Mesh(new T.TorusGeometry(.108,.019,8,32,Math.PI),ink)
  smile.position.set(0,-.176,.366);root.add(smile)
  root.userData.pose=(time,mood,talk)=>{
    const blink=Math.abs((time+index*.7)%4.1-3.89)
    eyes.forEach(e=>e.scale.y=Math.max(.08,Math.min(1,blink*14)))
    smile.rotation.z=mood<0?0:Math.PI
    smile.position.y=mood<0?-.292:-.171
    smile.scale.y=(mood===0?.19:.82)+(talk?.19*Math.sin(time*12):0)
    rays.forEach((r,i)=>r.rotation.x=.085*Math.sin(time*2+i*1.4)+(mood<0?-.2:.04))
  }
  return root
}
