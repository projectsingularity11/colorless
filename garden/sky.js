import * as T from "three";
import { wind } from "./ripple";
// Evaluate against the view ray so the sky stays sharp at every resolution.
export function horizon(scene) {
  const storm = { value: 0 };
  const material = new T.ShaderMaterial({
    side: T.BackSide,
    depthWrite: false,
    uniforms: { wind, storm },
    vertexShader: `varying vec3 ray;
 void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `
 varying vec3 ray;
 uniform float wind,storm;
 float hash(vec2 p){vec3 h=fract(p.xyx*vec3(.1031,.103,.0973)); h+=dot(h,h.yzx+33.33);return fract((h.x+h.y)*h.z);}
 float noise(vec2 p){
 vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
 float bank(vec2 p){
 float v=0.,a=.53;
 for(int i=0;i<5;i++){v+=a*noise(p);p=mat2(1.66,1.29,-1.29,1.66)*p+4.2;a*=.49;}
 return v;}
 void main(){
 vec3 d=normalize(ray);float h=max(.0,d.y);
 vec3 sky=mix(vec3(1.,.849,.704),vec3(.268,.719,.976),smoothstep(-.04,.34,h));
 sky=mix(sky,vec3(.027,.191,.563),smoothstep(.22,1.,h));
 float sun=length(d-normalize(vec3(-.52,.51,-.87)));
 sky+=vec3(1.,.66,.33)*(.48*exp(-sun*4.)+.96*exp(-sun*15.)+1.-smoothstep(.054,.058,sun));
 vec2 p=d.xz*1.75/(h+.16)+vec2(.018*wind,1.6);
 float cirrus=bank(p*vec2(1.3,6.)+vec2(.019*wind,6.));
 sky=mix(sky,vec3(.94,.98,1.),smoothstep(.54,.8,cirrus)*.34);
 float v=bank(p)+.097*storm;
 float shade=bank(p+vec2(.07,-.115));
 vec3 c=mix(vec3(.53,.67,.86),vec3(1.,.956,.867),smoothstep(.37,.664,shade));
 c+=.18*(1.-smoothstep(.5,.59,v));
 sky=mix(sky,c,smoothstep(.484,.515,v)*smoothstep(.01,.16,h));
 sky=mix(sky,sky*vec3(.46,.55,.73)+vec3(.102,.12,.17),storm);
 gl_FragColor=vec4(sky,1.);
 }`,
  });
  const dome = new T.Mesh(new T.SphereGeometry(450, 48, 32), material);
  dome.renderOrder = 10;
  scene.add(dome);
  // Separate ridgelines wrap all the way around the horizon.
  const mountains = new T.Group();
  for (let j = 0; j < 3; j++) {
    const pos = [],
      colors = [],
      idx = [];
    const top = new T.Color([0x9aafcf, 0x7799bf, 0x627fa4][j]);
    const base = new T.Color(0xdfe5de);
    for (let n = 0; n <= 600; n++) {
      const a = (n * Math.PI) / 300,
        r = 342 - j * 50;
      const rise =
        33 +
        13 * Math.sin(11 * a + j * 7) +
        8 * Math.sin(a * 21 - j) +
        4 * Math.cos(a * 49) +
        1.95 * Math.sin(a * 137) +
        j * 2;
      const y = rise + 30 - j * 21;
      for (let m = 0; m < 3; m++) {
        const rad = r - m * 11;
        pos.push(
          rad * Math.sin(a),
          m === 0 ? -156 : m === 1 ? y * 0.41 : y,
          rad * Math.cos(a),
        );
        colors.push(
          ...top
            .clone()
            .lerp(base, m === 2 ? 0.06 + 0.075 * Math.sin(n * 1.4) : 0.67)
            .toArray(),
        );
        const k = n * 3 + m;
        if (n < 600 && m < 2) idx.push(k, k + 3, k + 1, k + 1, k + 3, k + 4);
      }
    }
    const g = new T.BufferGeometry();
    g.setIndex(idx);
    g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    mountains.add(
      new T.Mesh(
        g,
        new T.MeshBasicMaterial({
          vertexColors: true,
          side: T.DoubleSide,
          fog: false,
        }),
      ),
    );
  }
  scene.add(mountains);
  return (camera, rain) => {
    storm.value = rain;
    dome.position.copy(camera.position);
    mountains.position.copy(camera.position);
    for (const ridge of mountains.children)
      ridge.material.color.setScalar(1 - rain * 0.38);
  };
}
