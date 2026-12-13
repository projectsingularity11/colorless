import * as T from 'three'

// Palette and silhouettes from the supplied six-flower reference sheet.
const cast=[
 ['#ffb508','#ffe09a',6],['#ff5786','#ffb820',5],
 ['#ffde70','#469ad6',5],['#9d52c3','#d9bde3',6]]
const ball=new T.SphereGeometry(1,24,16)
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
  const foliage=print(['#24a776','#308858','#19868e','#519648'][index])
  const scarf=print(['#f44543','#ba204f','#ef932d','#d14086'][index])
  const body=new T.Group()
  root.add(body)
  function leaf(parent,x,y,z,l,w,rot){
    const group=new T.Group()
    group.position.set(x,y,z);group.rotation.z=rot;parent.add(group)
    const petiole=new T.Shape()
    petiole.moveTo(0,0)
    petiole.bezierCurveTo(-w*1.5,l*.32,-w*.74,l*.68,0,l)
    petiole.bezierCurveTo(w*.66,l*.68,w*1.27,l*.24,0,0)
    const blade=new T.ExtrudeGeometry(petiole,{depth:.042,bevelEnabled:true,bevelSize:.025,bevelThickness:.02,bevelSegments:2,curveSegments:8})
    const edge=new T.Mesh(blade,ink);edge.scale.set(1.13,1.03,1);edge.position.z=-.027
    group.add(edge,new T.Mesh(blade,foliage))
    shape(group,0,l*.37,.078,.012,l*.39,.01,ink)
    return group
  }
  shape(body,0,-1.01,-.16,.195,.47,.15,foliage,.03)
  const leaves=[leaf(body,-.08,-1.26,-.08,.96,.232,1.23),leaf(body,.08,-1.25,-.08,.79,.236,-1.16)]
  leaf(body,0,-1.13,-.17,.61,.195,2.72)
  leaf(body,0,-1.14,-.18,.51,.21,-2.53)
  const ribbon=new T.Group()
  body.add(ribbon);ribbon.position.set(.17,-.977,.068)
  for(const [i,a] of [.19,.76].entries()){
    const tail=shape(ribbon,.31,-.1-i*.23,0,.41-i*.074,.084,.067,scarf,.025)
    tail.rotation.z=-a
  }
  const collar=shape(body,0,-.925,.07,.313,.138,.163,scarf,.022)
  collar.rotation.z=-.14
  shape(body,.246,-.99,.153,.094,.093,.094,scarf,.02)
  shape(body,-.074,-1.087,.055,.119,.119,.099,print('#ffbd48'),.016)
  const glint=print('#ffde69')
  for(let i=0;i<count;i++){
    const a=i*Math.PI*2/count+[.26,.05,.53,-.13][index]
    const ray=new T.Group()
    ray.rotation.z=a
    shape(ray,0,.604,-.1,[.39,.47,.41,.337][index],.48+.05*Math.sin(i*7+index),.175,mat,.032)
    if(!index)shape(ray,.126,.865,.034,.052,.099,.015,glint).rotation.z=-.51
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
  const brows=[-1,1].map(s=>shape(root,s*.226,.32,.335,.092,.016,.015,ink))
  const smile=new T.Mesh(new T.TorusGeometry(.108,.019,8,32,Math.PI),ink)
  smile.position.set(0,-.176,.366);root.add(smile)
  root.userData.pose=(time,mood,talk)=>{
    ribbon.rotation.z=.26*Math.sin(time*3)-.18
    leaves.forEach((l,i)=>l.rotation.z=(i?-1:1)*(1.25+.15*Math.sin(time*2.8+i*.54)+(mood<0?.25:0)))
    brows.forEach((b,i)=>{b.rotation.z=(i?1:-1)*(mood<0?-.46:-.086);b.position.y=.358+(talk?.018*Math.sin(time*10):0)})
    const blink=Math.abs((time+index*.7)%4.1-3.89)
    eyes.forEach(e=>e.scale.y=Math.max(.08,Math.min(1,blink*14)))
    smile.rotation.z=mood<0?0:Math.PI
    smile.position.y=mood<0?-.292:-.171
    smile.scale.y=(mood===0?.19:.82)+(talk?.19*Math.sin(time*12):0)
    rays.forEach((r,i)=>r.rotation.x=.085*Math.sin(time*2+i*1.4)+(mood<0?-.2:.04))
  }
  return root
}
