import * as T from 'three'

// Keep ink in scene space until the offset print pass. Interface remains full-resolution.
export function printPass(gl){
 const frame=new T.WebGLRenderTarget(1,1,{colorSpace:T.SRGBColorSpace})
 const quad=new T.Scene(),ortho=new T.OrthographicCamera(-1,1,1,-1,0,1)
 const ink=new T.ShaderMaterial({
  uniforms:{plate:{value:frame.texture},pixel:{value:new T.Vector2()},mood:{value:1}},
  vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:`
  uniform sampler2D plate;
  varying vec2 v;uniform vec2 pixel;uniform float mood;
  float value(vec3 c){return dot(c,vec3(.27,.59,.14));}
  void main(){
   vec2 p=gl_FragCoord.xy;
   vec2 q=v-.5;
   vec2 dx=vec2(pixel.x,0.)*1.18,dy=vec2(0.,pixel.y)*1.18;
   vec3 c=texture2D(plate,v).rgb;
   vec3 a=texture2D(plate,v+dx).rgb,b=texture2D(plate,v-dx).rgb;
   vec3 d=texture2D(plate,v+dy).rgb,e=texture2D(plate,v-dy).rgb;
   float l=value(c);
   float edge=smoothstep(.095,.45,abs(value(a)-value(b))+abs(value(d)-value(e)));
   float u=smoothstep(.12,.65,length(q));
   c.r=mix(c.r,a.r,.31*u);
   c.b=mix(c.b,b.b,.49*u);
   vec3 shadow=vec3(.024,.018,.083),light=vec3(1.,.62,.36);
   c=c*vec3(1.11,.94,1.04)+shadow*(1.-smoothstep(.0,.4,l));
   c=mix(c,light*c,.13*smoothstep(.43,.92,l));
   c=mix(vec3(value(c)),c,mood);
   c=mix(c,vec3(.014,.008,.047),edge*.58);
   vec2 grid=mat2(.819,-.574,.574,.819)*p/5.4;
   float dots=1.-smoothstep(.155,.31,length(fract(grid)-.5));
   float hatch=smoothstep(.7,.98,sin(p.x*.81+p.y*.54));
   c*=1.-.24*dots*(1.-smoothstep(.08,.47,l))-.11*hatch*edge;
   float grain=fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));
   c*=1.-.21*dot(q,q)+.038*(grain-.5);
   gl_FragColor=vec4(max(c,vec3(.0)),1.);
   #include <colorspace_fragment>
  }`
 })
 quad.add(new T.Mesh(new T.PlaneGeometry(2,2),ink))
 return (scene,cam,cast,portrait,mood)=>{
  const w=gl.domElement.width,h=gl.domElement.height
  if(frame.width!==w||frame.height!==h){frame.setSize(w,h);ink.uniforms.pixel.value.set(1/w,1/h)}
  ink.uniforms.mood.value=mood
  gl.setRenderTarget(frame);gl.autoClear=true;gl.render(scene,cam)
  gl.autoClear=false;gl.clearDepth();gl.render(cast,portrait)
  gl.setRenderTarget(null);gl.autoClear=true;gl.render(quad,ortho)
 }
}

export const skyShader=`
 varying vec3 ray;uniform vec3 horizon,top;
 float hash(vec2 v){return fract(52.982*fract(dot(v,vec2(.06711056,.00583715))));}
 float noise(vec2 x){
  vec2 i=floor(x),a=fract(x);a=a*a*(3.-2.*a);
  return mix(mix(hash(i),hash(i+vec2(1,0)),a.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),a.x),a.y);
 }
 void main(){
  vec3 d=normalize(ray);float y=max(d.y,0.);
  vec3 c=mix(horizon,top,smoothstep(.0,.55,y));
  vec3 s=normalize(vec3(.86,.249,-.45));
  float a=max(0.,dot(s,d));
  c+=vec3(.76,.24,.035)*pow(a,9.);
  c=mix(c,vec3(1.,.96,.62),smoothstep(.995,.9955,a));
  vec2 p=d.xz/max(.08,y)*vec2(1.77,3.2);
  float f=.53*noise(p)+.29*noise(p*2.7)+.18*noise(p*6.7);
  vec3 cloud=mix(vec3(1.,.57,.39),vec3(.35,.22,.46),smoothstep(.55,.79,f));
  c=mix(c,cloud,smoothstep(.53,.56,f)*smoothstep(.045,.22,y)*.67);
  gl_FragColor=vec4(c,1.);
  #include <colorspace_fragment>
 }`
