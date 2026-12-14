import { bend } from "./ripple";
import * as T from "three";
let seed = 31;
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const { PI, sin, cos } = Math;
function paint(n, draw) {
  const c = document.createElement("canvas");
  c.width = c.height = n;
  const g = c.getContext("2d");
  draw(g, n);
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  t.wrapS = t.wrapT = T.RepeatWrapping;
  return t;
}
function stroke(g, color, w, x, y, a, b, u, v) {
  g.beginPath();
  g.moveTo(x, y);
  g.quadraticCurveTo(a, b, u, v);
  g.lineWidth = w;
  g.strokeStyle = color;
  g.stroke();
}
function leaf(g, x, y, a, w, h, color) {
  g.save();
  g.translate(x, y);
  g.rotate(a);
  g.beginPath();
  g.moveTo(0, 0);
  g.bezierCurveTo(-w, -h * 0.38, -w * 0.43, -h * 0.8, 0, -h);
  g.quadraticCurveTo(w * 1.15, -h * 0.53, 0, 0);
  g.fillStyle = color;
  g.fill();
  stroke(g, "#fff7b744", w * 0.13, 0, 0, -w * 0.08, -h * 0.38, 0, -h * 0.77);
  g.restore();
}
function noise(g, n) {
  for (let d = 4; d <= n; d *= 2) {
    const c = document.createElement("canvas");
    c.width = c.height = d;
    const p = c.getContext("2d"),
      img = p.createImageData(d, d);
    for (let i = 0; i < img.data.length; i += 4) {
      const a = rand() * 255;
      img.data.set([a, a, a, 255], i);
    }
    p.putImageData(img, 0, 0);
    g.globalAlpha = 0.054;
    g.drawImage(c, 0, 0, n, n);
  }
  g.globalAlpha = 1;
}
export function soil() {
  const t = paint(512, (g, n) => {
    g.fillStyle = "#fffde9";
    g.fillRect(0, 0, n, n);
    noise(g, n);
    for (let j = 0; j < 3800; j++) {
      const x = rand() * n,
        y = rand() * n;
      stroke(
        g,
        j % 3 ? "#46332320" : "#fffada6a",
        0.5 + rand() * 2,
        x,
        y,
        x + 1,
        y - 2,
        x + rand() * 6 - 2,
        y - rand() * 7,
      );
    }
  });
  t.repeat.set(14, 15);
  t.anisotropy = 4;
  return t;
}
export function cloth() {
  return paint(256, (g, n) => {
    g.fillStyle = "white";
    g.fillRect(0, 0, n, n);
    noise(g, n);
    for (let i = 0; i < n; i += 4) {
      stroke(g, "#50373444", 1.5, i, 0, i + rand() * 2, 128, i, 256);
      stroke(g, "#60303155", 1, 0, i, 128, i + rand(), 256, i);
    }
  });
}
function canopy(g, n) {
  const colors = [
    "#60525a",
    "#927671",
    "#be9883",
    "#e3bf98",
    "#ffe5c3",
    "#fff4ce",
  ];
  for (let k = 0; k < 76; k++) {
    const a = rand() * 6.28,
      d = Math.sqrt(rand()) * 0.39 * n,
      x = n / 2 + cos(a) * d,
      y = n / 2 + sin(a) * d;
    stroke(g, "#655353", 3, n / 2, n * 0.59, x + 13, y + 18, x, y);
  }
  for (let k = 0; k < 145; k++) {
    const a = rand() * 6.28,
      d = Math.sqrt(rand()) * 0.38 * n,
      x = n / 2 + cos(a) * d,
      y = n / 2 + sin(a) * d;
    for (let j = 0; j < 31; j++) {
      const u = x + rand() * 60 - 30,
        v = y + rand() * 60 - 30;
      leaf(
        g,
        u,
        v,
        rand() * 4.3 - 2.15,
        9 + rand() * 10,
        14 + rand() * 19,
        colors[Math.min(5, Math.floor((1 - v / n) * 3 + rand() * 2.8))],
      );
    }
  }
}
export function plants() {
  const foliage = paint(512, canopy);
  foliage.colorSpace = T.NoColorSpace;
  const cards = (map, lit = false) => {
    const mat = new (lit ? T.MeshLambertMaterial : T.MeshBasicMaterial)({
      map,
      alphaTest: 0.48,
      side: T.DoubleSide,
    });
    mat.onBeforeCompile = (s) => {
      bend(s);
      s.vertexShader = s.vertexShader.replace(
        "#include <project_vertex>",
        `
 vec4 mid=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);
 vec4 mvPosition=mid;
 float offset=instanceMatrix[3].x+instanceMatrix[3].y;
 mvPosition.x+=.065*sin(wind*1.85+offset*.54)*(.85+position.y);
 mvPosition.y+=.035*cos(wind*2.+offset);
 vec2 push=flexAt(instanceMatrix[3].xz);
 mvPosition.xyz+=mat3(viewMatrix)*vec3(push.x,-length(push)*.32,push.y)*.44;
 mvPosition.xy+=position.xy*.08*sin(wind+offset);

 mvPosition.xy+=position.xy*vec2(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz));
 mvPosition.xy=mix(mid.xy,mvPosition.xy,smoothstep(1.1,3.4,-mid.z));
 gl_Position=projectionMatrix*mvPosition;`,
      );
    };
    return mat;
  };
  return { canopy: cards(foliage) };
}
export function shadow() {
  const map = paint(64, (g) => {
    const grad = g.createRadialGradient(32, 32, 3, 32, 32, 32);
    grad.addColorStop(0, "#260d32ae");
    grad.addColorStop(0.58, "#29133a6b");
    grad.addColorStop(1, "#32183800");
    g.fillStyle = grad;
    g.fillRect(0, 0, 64, 64);
  });
  const m = new T.Mesh(
    new T.PlaneGeometry(1.8, 1.2),
    new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false }),
  );
  m.rotation.x = -PI / 2;
  return m;
}
