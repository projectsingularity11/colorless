import type { Story, Settings } from "./state";
import type { Camera, Vec, Place } from "./camera";
import { places } from "./camera";
import { drawPerson, portrait, type CharacterName } from "./art";
export interface ViewState {
  story: Story;
  settings: Settings;
  camera: Camera;
  time: number;
  warm: number;
  dark: number;
  title: boolean;
  seated: boolean;
  walking: boolean;
  near: string | null;
  width: number;
  height: number;
}
interface P3 {
  x: number;
  y: number;
  z: number;
}
interface Item extends Vec {
  y?: number;
  kind: string;
  w: number;
  h: number;
  d?: number;
  color?: string;
  name?: CharacterName;
}
let deferred: { depth: number; draw: () => void }[] | null = null;
let current: ViewState;
let ctx: CanvasRenderingContext2D;
let focal = 600;
let grain: CanvasPattern | null = null;
let randSeed = 3;
function rnd() {
  randSeed = (randSeed * 1664525 + 1013904223) >>> 0;
  return randSeed / 4294967296;
}
function cameraPoint(p: P3) {
  const dx = p.x - current.camera.x,
    dz = p.z - current.camera.z,
    s = Math.sin(current.camera.yaw),
    c = Math.cos(current.camera.yaw);
  return {
    x: dx * c + dz * s,
    y: p.y - (current.seated ? 1.12 : 1.62),
    z: dx * s - dz * c,
  };
}
function screen(p: P3) {
  return {
    x: current.width / 2 + (p.x / p.z) * focal,
    y: current.height * 0.46 - (p.y / p.z) * focal,
  };
}
export function projectPoint(p: P3, r: ViewState) {
  const dx = p.x - r.camera.x,
    dz = p.z - r.camera.z,
    s = Math.sin(r.camera.yaw),
    c = Math.cos(r.camera.yaw),
    z = dx * s - dz * c;
  const f = Math.min(r.width * 0.86, r.height * 1.02);
  return z > 0.15
    ? {
        x: r.width / 2 + ((dx * c + dz * s) / z) * f,
        y: r.height * 0.46 - ((p.y - (r.seated ? 1.12 : 1.62)) / z) * f,
        z,
      }
    : null;
}
function polygon(vertices: P3[], color: string, edge = true) {
  let points = vertices.map(cameraPoint);
  const clipped: P3[] = [];
  for (let i = 0; i < points.length; i++) {
    const a = points[i],
      b = points[(i + 1) % points.length],
      inside = a.z >= 0.13,
      next = b.z >= 0.13;
    if (inside) clipped.push(a);
    if (inside !== next) {
      const t = (0.13 - a.z) / (b.z - a.z);
      clipped.push({
        x: a.x + (b.x - a.x) * t,
        y: a.y + (b.y - a.y) * t,
        z: 0.13,
      });
    }
  }
  points = clipped;
  if (points.length < 3) return;
  const ps = points.map(screen);
  ctx.beginPath();
  ps.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  if (grain) {
    ctx.save();
    ctx.clip();
    ctx.fillStyle = grain;
    ctx.globalAlpha = 0.16;
    ctx.fillRect(0, 0, current.width, current.height);
    ctx.restore();
  }
  if (edge) {
    ctx.strokeStyle = "rgba(67,49,32,.10)";
    ctx.lineWidth = 1;
    ctx.stroke();
  }
}
function plane(
  x: number,
  z: number,
  w: number,
  h: number,
  color: string,
  y = 0,
) {
  polygon(
    [
      { x: x - w / 2, y, z },
      { x: x + w / 2, y, z },
      { x: x + w / 2, y: y + h, z },
      { x: x - w / 2, y: y + h, z },
    ],
    color,
  );
}
function box(
  x: number,
  z: number,
  w: number,
  h: number,
  d: number,
  color: string,
  y = 0,
) {
  if (deferred) {
    deferred.push({
      depth: cameraPoint({ x, y: y + h / 2, z }).z,
      draw: () => box(x, z, w, h, d, color, y),
    });
    return;
  }
  const x1 = x - w / 2,
    x2 = x + w / 2,
    z1 = z - d / 2,
    z2 = z + d / 2;
  const faces = [
    {
      p: [
        { x: x1, y, z: z1 },
        { x: x2, y, z: z1 },
        { x: x2, y: y + h, z: z1 },
        { x: x1, y: y + h, z: z1 },
      ],
      shade: 0,
    },
    {
      p: [
        { x: x2, y, z: z2 },
        { x: x1, y, z: z2 },
        { x: x1, y: y + h, z: z2 },
        { x: x2, y: y + h, z: z2 },
      ],
      shade: 0.04,
    },
    {
      p: [
        { x: x1, y, z: z2 },
        { x: x1, y, z: z1 },
        { x: x1, y: y + h, z: z1 },
        { x: x1, y: y + h, z: z2 },
      ],
      shade: 0.12,
    },
    {
      p: [
        { x: x2, y, z: z1 },
        { x: x2, y, z: z2 },
        { x: x2, y: y + h, z: z2 },
        { x: x2, y: y + h, z: z1 },
      ],
      shade: 0.07,
    },
    {
      p: [
        { x: x1, y: y + h, z: z1 },
        { x: x2, y: y + h, z: z1 },
        { x: x2, y: y + h, z: z2 },
        { x: x1, y: y + h, z: z2 },
      ],
      shade: -0.1,
    },
  ];
  faces.sort(
    (a, b) =>
      b.p.reduce((s, p) => s + cameraPoint(p).z, 0) -
      a.p.reduce((s, p) => s + cameraPoint(p).z, 0),
  );
  for (const f of faces) {
    polygon(f.p, color);
    if (f.shade > 0) {
      polygon(f.p, `rgba(58,43,30,${f.shade})`, false);
    }
  }
}
function stroke3(a: P3, b: P3, color: string, width = 1) {
  if (deferred) {
    deferred.push({
      depth: cameraPoint({
        x: (a.x + b.x) / 2,
        y: (a.y + b.y) / 2,
        z: (a.z + b.z) / 2,
      }).z,
      draw: () => stroke3(a, b, color, width),
    });
    return;
  }
  const aa = cameraPoint(a),
    bb = cameraPoint(b);
  if (aa.z < 0.14 || bb.z < 0.14) return;
  const p = screen(aa),
    q = screen(bb);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(p.x, p.y);
  ctx.lineTo(q.x, q.y);
  ctx.stroke();
}
function paperTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 192;
  canvas.height = 192;
  const c = canvas.getContext("2d")!;
  randSeed = 8;
  for (let i = 0; i < 7000; i++) {
    c.fillStyle = `rgba(74,48,22,${rnd() * 0.055})`;
    c.fillRect(rnd() * 192, rnd() * 192, 1 + rnd() * 2, 1);
  }
  for (let i = 0; i < 130; i++) {
    c.strokeStyle = "rgba(78,56,29,.035)";
    c.beginPath();
    const x = rnd() * 192,
      y = rnd() * 192;
    c.moveTo(x, y);
    c.lineTo(x + rnd() * 12, y + rnd() * 2);
    c.stroke();
  }
  return ctx.createPattern(canvas, "repeat");
}
function ellipse(
  x: number,
  y: number,
  rx: number,
  ry: number,
  color: string,
  rot = 0,
) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot, 0, Math.PI * 2);
  ctx.fill();
}
function leaf2(x: number, y: number, s: number, a: number, color: string) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(a);
  ctx.fillStyle = "#e9e0c9";
  ctx.beginPath();
  ctx.moveTo(0, 3);
  ctx.bezierCurveTo(-s, -s * 0.2, -s, -s * 1.5, 0, -s * 2);
  ctx.bezierCurveTo(s, -s * 1.5, s, -s * 0.2, 0, 3);
  ctx.fill();
  ctx.scale(0.86, 0.86);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.strokeStyle = "rgba(62,76,49,.35)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, -s * 1.8);
  ctx.stroke();
  ctx.restore();
}
function stickerText(
  text: string,
  x: number,
  y: number,
  size: number,
  color = "#4a493d",
) {
  ctx.fillStyle = color;
  ctx.font = `${size}px 'Special Elite', Georgia`;
  ctx.textAlign = "center";
  ctx.fillText(text, x, y);
}
function itemSprite(i: Item) {
  const cp = cameraPoint({ x: i.x, y: i.y ?? 0, z: i.z });
  if (cp.z < 0.3) return;
  const p = screen(cp),
    scale = focal / cp.z;
  const h = i.h * scale,
    w = i.w * scale;
  if (p.x + w < 0 || p.x - w > current.width || p.y - h > current.height)
    return;
  ctx.save();
  ctx.translate(p.x, p.y);
  const t = current.settings.reducedMotion ? 0 : current.time;
  switch (i.kind) {
    case "person":
      drawPerson(
        ctx,
        i.name!,
        0,
        0,
        h,
        (!current.story.connected && i.name === "Sonya") ||
          (i.name === "Tory" && current.story.tory),
        t,
        current.settings.reducedMotion,
      );
      break;
    case "tree": {
      ctx.fillStyle = "#e9debf";
      ctx.beginPath();
      ctx.moveTo(-w * 0.06, 0);
      ctx.lineTo(-w * 0.04, -h * 0.5);
      ctx.lineTo(-w * 0.2, -h * 0.85);
      ctx.lineTo(-w * 0.12, -h * 0.88);
      ctx.lineTo(w * 0.04, -h * 0.53);
      ctx.lineTo(w * 0.1, 0);
      ctx.fill();
      ctx.strokeStyle = "#8b7755";
      ctx.lineWidth = w * 0.06;
      ctx.beginPath();
      ctx.moveTo(0, -h * 0.03);
      ctx.lineTo(0, -h * 0.65);
      ctx.moveTo(0, -h * 0.45);
      ctx.lineTo(w * 0.28, -h * 0.79);
      ctx.stroke();
      randSeed = 70;
      for (let n = 0; n < 52; n++) {
        const a = rnd() * Math.PI * 2,
          rr = Math.sqrt(rnd());
        const x = Math.cos(a) * rr * w * 0.48,
          y = -h * 0.82 + Math.sin(a) * rr * h * 0.25;
        ellipse(x + 2, y + 5, w * 0.1, h * 0.075, "rgba(51,40,22,.10)", rnd());
        ellipse(
          x,
          y,
          w * 0.1,
          h * 0.075,
          ["#9d9f78", "#a9ad88", "#7f8e69", "#b3b58e"][n % 4],
          rnd(),
        );
      }
      for (let n = 0; n < 6; n++) {
        const x = (n - 2.5) * w * 0.13,
          y = -h * 0.62 + Math.sin(n) * h * 0.04;
        ctx.strokeStyle = "#9f8e71";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + Math.sin(t * 0.3 + n) * 2, y + h * 0.16);
        ctx.stroke();
        leaf2(
          x + Math.sin(t * 0.3 + n) * 2,
          y + h * 0.21,
          h * 0.035,
          n % 2 ? 0.4 : -0.4,
          n % 2 ? "#c0a38c" : "#d8c278",
        );
      }
      break;
    }
    case "plant": {
      ctx.fillStyle = "#b68e70";
      ctx.beginPath();
      ctx.moveTo(-w * 0.32, -h * 0.28);
      ctx.lineTo(w * 0.32, -h * 0.28);
      ctx.lineTo(w * 0.22, 0);
      ctx.lineTo(-w * 0.22, 0);
      ctx.fill();
      randSeed = 7;
      for (let n = 0; n < 9; n++)
        leaf2(
          (rnd() - 0.5) * w * 0.6,
          -h * 0.2 - rnd() * h * 0.38,
          h * 0.18,
          (rnd() - 0.5) * 1.6,
          "#899373",
        );
      break;
    }
    case "window": {
      ctx.fillStyle = "#e2dac5";
      ctx.fillRect(-w * 0.52, -h, w * 1.04, h);
      ctx.fillStyle = current.story.scene === "evening" ? "#747b91" : "#b6bfae";
      ctx.fillRect(-w * 0.45, -h * 0.94, w * 0.9, h * 0.87);
      ellipse(w * 0.15, -h * 0.74, w * 0.09, w * 0.09, "#e8dbad");
      for (let n = 0; n < 5; n++)
        leaf2(
          (n - 2) * w * 0.18,
          -h * 0.11,
          h * 0.17,
          (n - 2) * 0.3,
          "#84977e",
        );
      ctx.strokeStyle = "#e9dfc9";
      ctx.lineWidth = w * 0.035;
      ctx.beginPath();
      ctx.moveTo(0, -h * 0.94);
      ctx.lineTo(0, -h * 0.07);
      ctx.moveTo(-w * 0.45, -h * 0.48);
      ctx.lineTo(w * 0.45, -h * 0.48);
      ctx.stroke();
      break;
    }
    case "door": {
      ctx.fillStyle = "#e7dcc5";
      ctx.fillRect(-w * 0.56, -h, w * 1.12, h);
      ctx.fillStyle = "#8b977a";
      ctx.fillRect(-w * 0.5, -h * 0.96, w, h * 0.96);
      ctx.strokeStyle = "#c8cbb1";
      ctx.lineWidth = 2;
      ctx.strokeRect(-w * 0.4, -h * 0.83, w * 0.8, h * 0.7);
      ellipse(w * 0.33, -h * 0.43, w * 0.025, w * 0.025, "#d2bd87");
      ctx.fillStyle = "#e9debd";
      ctx.fillRect(-w * 0.45, -h * 0.79, w * 0.9, h * 0.12);
      stickerText(i.color || "COURTYARD", 0, -h * 0.72, Math.max(8, w * 0.085));
      break;
    }
    case "board":
    case "display": {
      ctx.fillStyle = "#8a7253";
      ctx.fillRect(-w * 0.54, -h, w * 1.08, h * 0.83);
      ctx.fillStyle = "#ccba97";
      ctx.fillRect(-w * 0.49, -h * 0.96, w * 0.98, h * 0.75);
      ctx.fillStyle = "#e8dfc7";
      ctx.fillRect(-w * 0.43, -h * 0.91, w * 0.86, h * 0.65);
      if (i.kind === "board") {
        ctx.save();
        ctx.rotate(-0.035);
        ctx.fillStyle = "#eee8d9";
        ctx.fillRect(-w * 0.38, -h * 0.84, w * 0.76, h * 0.4);
        stickerText("YOU DON’T HAVE", 0, -h * 0.74, w * 0.067);
        stickerText("TO BLOOM AT THE", 0, -h * 0.65, w * 0.067);
        stickerText("SAME TIME.", 0, -h * 0.56, w * 0.08);
        leaf2(0, -h * 0.27, h * 0.08, 0.2, "#849674");
        ctx.restore();
      } else {
        stickerText("OUR PAPER GARDEN", 0, -h * 0.84, w * 0.059);
        ctx.strokeStyle = "#8e9674";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, -h * 0.29);
        ctx.lineTo(0, -h * 0.7);
        ctx.stroke();
        if (current.story.pieces > 0)
          leaf2(-1, -h * 0.45, h * 0.09, -0.9, "#94a076");
        if (current.story.pieces > 1) {
          const img = portrait("Sonya");
          if (img) ctx.drawImage(img, -h * 0.09, -h * 0.75, h * 0.18, h * 0.17);
        }
        if (current.story.pieces > 2)
          leaf2(1, -h * 0.5, h * 0.08, 0.9, "#a7ad82");
        stickerText("the gaps can stay", 0, -h * 0.16, w * 0.075);
      }
      ctx.fillStyle = "#93866b";
      ctx.fillRect(-w * 0.45, -h * 0.19, w * 0.045, h * 0.19);
      ctx.fillRect(w * 0.4, -h * 0.19, w * 0.045, h * 0.19);
      break;
    }
    case "notebook": {
      ctx.save();
      ctx.rotate(-0.06);
      ctx.fillStyle = "#ae97a5";
      ctx.fillRect(-w * 0.5, -h, w, h);
      ctx.fillStyle = "#e8dfcd";
      ctx.fillRect(-w * 0.44, -h * 0.94, w * 0.88, h * 0.86);
      ctx.strokeStyle = "#bdb8a0";
      for (let n = 0; n < 6; n++) {
        ctx.beginPath();
        ctx.moveTo(-w * 0.3, -h * (0.75 - n * 0.1));
        ctx.lineTo(w * 0.3, -h * (0.75 - n * 0.1));
        ctx.stroke();
      }
      stickerText("one small thing", 0, -h * 0.5, w * 0.085);
      ctx.restore();
      break;
    }
    case "bag": {
      ctx.strokeStyle = "#9b8395";
      ctx.lineWidth = w * 0.055;
      ctx.beginPath();
      ctx.ellipse(0, -h * 0.78, w * 0.24, h * 0.2, 0, Math.PI, 0);
      ctx.stroke();
      ctx.fillStyle = "#b29ead";
      ctx.beginPath();
      ctx.roundRect(-w * 0.5, -h * 0.78, w, h * 0.78, w * 0.09);
      ctx.fill();
      ctx.fillStyle = "#c3b2bd";
      ctx.fillRect(-w * 0.38, -h * 0.36, w * 0.76, h * 0.27);
      ctx.strokeStyle = "#897487";
      ctx.lineWidth = 1;
      ctx.strokeRect(-w * 0.32, -h * 0.3, w * 0.64, h * 0.16);
      break;
    }
    case "photo": {
      ctx.save();
      ctx.rotate(0.035);
      ctx.fillStyle = "#eee6d7";
      ctx.fillRect(-w * 0.5, -h, w, h);
      ctx.fillStyle = "#a6ad91";
      ctx.fillRect(-w * 0.43, -h * 0.94, w * 0.86, h * 0.7);
      for (const [n, xx] of [
        ["Sonya", -0.2],
        ["Tory", 0.2],
      ] as [CharacterName, number][]) {
        const img = portrait(n);
        if (img)
          ctx.drawImage(img, xx * w - w * 0.22, -h * 0.85, w * 0.44, h * 0.5);
      }
      stickerText("a summer, once", 0, -h * 0.08, w * 0.085);
      ctx.restore();
      break;
    }
    case "poster": {
      ctx.save();
      ctx.rotate(i.x > 0 ? 0.04 : -0.025);
      ctx.fillStyle = i.color || "#d4c8ae";
      ctx.fillRect(-w * 0.5, -h, w, h);
      ctx.fillStyle = "rgba(230,206,155,.7)";
      ctx.fillRect(-w * 0.28, -h * 1.04, w * 0.56, h * 0.13);
      stickerText("bloomfield", 0, -h * 0.8, w * 0.13);
      leaf2(0, -h * 0.24, h * 0.22, 0, "#859576");
      stickerText("leave room to grow", 0, -h * 0.09, w * 0.075);
      ctx.restore();
      break;
    }
    case "lamp": {
      ctx.strokeStyle = "#89775d";
      ctx.lineWidth = w * 0.07;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -h * 0.73);
      ctx.stroke();
      ctx.fillStyle = "#d7bc85";
      ctx.beginPath();
      ctx.moveTo(-w * 0.24, -h);
      ctx.lineTo(w * 0.24, -h);
      ctx.lineTo(w * 0.48, -h * 0.68);
      ctx.lineTo(-w * 0.48, -h * 0.68);
      ctx.fill();
      ellipse(0, 0, w * 0.3, h * 0.025, "#97876d");
      break;
    }
    case "pieces": {
      for (let n = current.story.pieces; n < 3; n++) {
        if (current.story.carrying && n === current.story.pieces) continue;
        leaf2(
          (n - 1) * w * 0.27,
          -h * 0.04,
          h * 0.32,
          n * 0.7 - 0.4,
          ["#9ba382", "#b59ba7", "#c9b582"][n],
        );
      }
      ctx.fillStyle = "#655d4b";
      ctx.font = `${Math.max(9, w * 0.09)}px Caveat`;
      ctx.textAlign = "center";
      ctx.fillText("a little help?", 0, h * 0.15);
      break;
    }
    case "fountain": {
      ctx.fillStyle = "#b2b79e";
      ctx.beginPath();
      ctx.roundRect(-w * 0.4, -h * 0.6, w * 0.8, h * 0.6, w * 0.12);
      ctx.fill();
      ctx.strokeStyle = "#7e8c73";
      ctx.lineWidth = w * 0.065;
      ctx.beginPath();
      ctx.moveTo(-w * 0.1, -h * 0.61);
      ctx.lineTo(-w * 0.1, -h * 0.85);
      ctx.lineTo(w * 0.2, -h * 0.85);
      ctx.lineTo(w * 0.2, -h * 0.68);
      ctx.stroke();
      break;
    }
  }
  ctx.restore();
}
function sceneItems(r: ViewState): Item[] {
  const inside = r.story.scene === "morning" || r.story.scene === "evening";
  if (inside)
    return [
      { kind: "window", x: -4.7, z: -5.2, w: 2.3, h: 3.1 },
      {
        kind: "door",
        x: 4.7,
        z: -5.25,
        w: 1.8,
        h: 3.2,
        color:
          r.story.incident && !r.story.blankPage ? "WAIT A MOMENT" : "SCHOOL",
      },
      { kind: "notebook", x: -1.9, z: -3.9, y: 0.97, w: 0.75, h: 0.55 },
      { kind: "photo", x: 0.7, z: -5.1, y: 1.18, w: 0.85, h: 1.05 },
      { kind: "bag", x: 3.6, z: -2.3, w: 0.6, h: 0.7 },
      { kind: "plant", x: -4.8, z: -1.8, w: 1, h: 1.3 },
      { kind: "lamp", x: -0.8, z: -4.4, w: 0.6, h: 1.7 },
      { kind: "poster", x: 2.1, z: -5.2, w: 1.3, h: 1.8 },
      { kind: "poster", x: -5.7, z: -3.8, w: 0.6, h: 1.1, color: "#c1b6a7" },
    ];
  if (r.story.scene === "hallway")
    return [
      { kind: "board", x: -2.6, z: -4.6, w: 2, h: 2.7 },
      { kind: "person", name: "Mina", x: 0.6, z: -1.7, w: 1.4, h: 2.25 },
      { kind: "door", x: 4.9, z: -5.2, w: 2.2, h: 3.6 },
      { kind: "fountain", x: -4.8, z: -1.8, w: 1, h: 1.35 },
      { kind: "poster", x: 1.9, z: -5.1, w: 1.3, h: 1.9 },
      { kind: "person", name: "Blue", x: -4, z: 2.6, w: 1.1, h: 1.8 },
      { kind: "person", name: "Poppy", x: 4.5, z: 1, w: 1.1, h: 1.9 },
    ];
  const items: Item[] = [
    { kind: "tree", x: -3.8, z: -4.6, w: 5.8, h: 5.8 },
    { kind: "plant", x: -5.8, z: -0.5, w: 1.4, h: 1.7 },
    { kind: "plant", x: 5.8, z: 0.8, w: 1.2, h: 1.5 },
    { kind: "door", x: 5.2, z: -5.3, w: 1.8, h: 3.1, color: "HOME" },
    { kind: "poster", x: 2, z: -5.3, w: 1.6, h: 2.1 },
  ];
  if (r.story.scene === "garden" || r.title)
    items.push(
      { kind: "person", name: "Tory", x: -0.6, z: -1.7, w: 1.5, h: 2.3 },
      { kind: "display", x: 4.7, z: -3.6, w: 1.8, h: 2.6 },
      { kind: "pieces", x: 2.6, z: -1.6, y: 0.99, w: 1.5, h: 0.6 },
    );
  else
    items.push(
      { kind: "person", name: "Mina", x: -3.8, z: -1.2, w: 1.5, h: 2.3 },
      { kind: "person", name: "Tory", x: 0.3, z: -2.3, w: 1.5, h: 2.3 },
      { kind: "person", name: "Ms. Iris", x: 4, z: -2.3, w: 1.4, h: 2.5 },
    );
  if (r.title)
    items.push({
      kind: "person",
      name: "Sonya",
      x: 2.7,
      z: 0.6,
      w: 1.5,
      h: 2.3,
    });
  return items;
}
function furnishings(r: ViewState) {
  const inside = r.story.scene === "morning" || r.story.scene === "evening";
  if (inside) {
    box(-4.5, 1.1, 2.4, 0.6, 2.7, "#a59887");
    box(-4.5, 0.9, 2.28, 0.19, 2.4, "#b6a0ab", 0.6);
    for (let x = 0; x < 3; x++)
      for (let z = 0; z < 4; z++)
        box(
          -5.25 + x * 0.75,
          0.05 + z * 0.58,
          0.72,
          0.025,
          0.55,
          ["#baa9ad", "#9ca391", "#c8b99c"][(x + z) % 3],
          0.8,
        );
    box(-4.5, -0.14, 2.25, 0.25, 0.38, "#d5c9ad", 0.8);
    box(-2, -4.5, 2.8, 0.12, 1.3, "#ac987a", 0.85);
    for (const x of [-3.1, -0.9]) box(x, -4.5, 0.1, 0.85, 0.8, "#8e7d62");
    box(0.7, -5.3, 2.3, 0.08, 0.4, "#a6987e", 1.1);
    box(3.7, -3.1, 1.1, 0.5, 0.7, "#a9a18d");
  } else if (r.story.scene === "hallway") {
    for (let z = -4; z < 4; z += 1.05) {
      box(-6, z, 0.8, 2.65, 0.96, z % 2 ? "#a2a78d" : "#aab399");
      for (let n = 0; n < 3; n++)
        stroke3(
          { x: -5.59, y: 2.25 - n * 0.12, z: z - 0.24 },
          { x: -5.59, y: 2.25 - n * 0.12, z: z + 0.24 },
          "#73836a",
          1,
        );
    }
  } else {
    box(2.7, -1.9, 2.1, 0.12, 0.9, "#b3a083", 0.87);
    for (const x of [1.85, 3.55]) box(x, -1.9, 0.1, 0.87, 0.65, "#8d7e63");
    for (let n = 0; n < 3; n++)
      box(-0.4, -3.6, 2.7, 0.11, 0.17, "#aa9575", 0.6 + n * 0.32);
    for (const x of [-1.5, 0.7]) box(x, -3.6, 0.11, 0.65, 0.55, "#7d8066");
    for (let n = 0; n < 7; n++)
      box(-6 + n * 1.9, -5.8, 1.7, 0.5, 0.45, "#b3b09a");
  }
}
export function renderFirstPerson(c: CanvasRenderingContext2D, r: ViewState) {
  ctx = c;
  current = r;
  focal = Math.min(r.width * 0.86, r.height * 1.02);
  if (!grain) grain = paperTexture();
  randSeed = 64;
  const inside = r.story.scene === "morning" || r.story.scene === "evening";
  ctx.fillStyle = inside ? "#b5ac99" : "#c7c8b0";
  ctx.fillRect(0, 0, r.width, r.height);
  // A real perspective floor and enclosed cardboard architecture, not a panning backdrop.
  for (let z = -6; z < 8; z += 1)
    for (let x = -7; x < 7; x += 1) {
      const col = inside
        ? ["#c6baa0", "#cbbfa5", "#c4b99e"]
        : ["#c1c1a1", "#c5c3a6", "#c3c0a3"];
      polygon(
        [
          { x, y: 0, z },
          { x: x + 1, y: 0, z },
          { x: x + 1, y: 0, z: z + 1 },
          { x, y: 0, z: z + 1 },
        ],
        col[(x + z + 30) % 3],
      );
    }
  for (let n = 0; n < 7; n++) {
    const x = -5.6 + n * 1.7,
      z = -1.8 + Math.sin(n * 3.1) * 3.2,
      a = n * 0.7,
      w = 0.22 + (n % 3) * 0.055;
    const points = [
      [-0.1, 0],
      [-0.7, 0.35],
      [-0.5, 1],
      [0, 1.4],
      [0.6, 0.9],
      [0.7, 0.35],
    ].map(([px, pz]) => ({
      x: x + (px * Math.cos(a) - pz * Math.sin(a)) * w,
      y: 0.008,
      z: z + (px * Math.sin(a) + pz * Math.cos(a)) * w,
    }));
    polygon(points, ["#9ba283", "#c1ae86", "#b2a295"][n % 3]);
    stroke3(
      { x, y: 0.013, z },
      { x: x - Math.sin(a) * w, y: 0.013, z: z + Math.cos(a) * w * 1.2 },
      "#7d866b",
      0.7,
    );
  }
  plane(0, -5.8, 14, 4.7, inside ? "#c9bea5" : "#b9bba3");
  polygon(
    [
      { x: -7, y: 0, z: 7 },
      { x: -7, y: 0, z: -5.8 },
      { x: -7, y: 4.7, z: -5.8 },
      { x: -7, y: 4.7, z: 7 },
    ],
    inside ? "#b9b19e" : "#a7b39a",
  );
  polygon(
    [
      { x: 7, y: 0, z: -5.8 },
      { x: 7, y: 0, z: 7 },
      { x: 7, y: 4.7, z: 7 },
      { x: 7, y: 4.7, z: -5.8 },
    ],
    inside ? "#c2b79f" : "#b0b79d",
  );
  if (inside) {
    polygon(
      [
        { x: -7, y: 4.7, z: -5.8 },
        { x: 7, y: 4.7, z: -5.8 },
        { x: 7, y: 4.7, z: 7 },
        { x: -7, y: 4.7, z: 7 },
      ],
      "#d0c5ac",
    );
    for (let x = -6; x <= 6; x += 1.6)
      stroke3(
        { x, y: 0, z: -5.77 },
        { x, y: 3.5, z: -5.77 },
        "rgba(98,85,63,.15)",
        1,
      );
    plane(0, -5.75, 14, 0.18, "#a4967b");
  } else {
    for (let n = 0; n < 6; n++) {
      const x = -5.3 + n * 1.8;
      plane(x, -5.73, 1.2, 1.85, "#ccd0b9", 1.25);
      plane(x, -5.7, 1.05, 1.65, "#a5b39d", 1.34);
      stroke3({ x, y: 1.34, z: -5.65 }, { x, y: 2.99, z: -5.65 }, "#d8d7bc", 3);
    }
    plane(0, -5.67, 14, 0.13, "#989e82", 3.4);
    for (let n = 0; n < 13; n++) {
      const x = -6 + n;
      stroke3(
        { x, y: 3.5, z: -5.6 },
        { x: x + 0.5, y: 3.05 + Math.sin(n) * 0.12, z: -1.8 },
        "#8b8c70",
        1,
      );
    }
  }
  // Depth-sort furniture and cutouts together; people remain genuinely flat in the 3D space.
  const items = sceneItems(r);
  const jobs = items.map((i) => ({
    depth: cameraPoint({ x: i.x, y: 0, z: i.z }).z,
    draw: () => itemSprite(i),
  }));
  deferred = jobs;
  furnishings(r);
  deferred = null;
  jobs.sort((a, b) => b.depth - a.depth);
  for (const job of jobs) job.draw();
  ctx.save();
  ctx.globalCompositeOperation = "saturation";
  ctx.globalAlpha = (1 - r.warm) * 0.63;
  ctx.fillStyle = "#808080";
  ctx.fillRect(0, 0, r.width, r.height);
  ctx.restore();
  const sat = r.warm * 0.6 + 0.4; // Scene pigment changes never affect readable HTML overlays.
  if (!r.title) {
    ctx.fillStyle = `rgba(33,38,43,${Math.max(0, r.dark * (1 - r.warm * 0.72))})`;
    ctx.fillRect(0, 0, r.width, r.height);
    if (r.warm > 0.05) {
      ctx.fillStyle = `rgba(230,192,101,${r.warm * 0.09})`;
      ctx.fillRect(0, 0, r.width, r.height);
    }
  }
  if (grain) {
    ctx.save();
    ctx.globalAlpha = 0.2;
    ctx.fillStyle = grain;
    ctx.fillRect(0, 0, r.width, r.height);
    ctx.restore();
  }
  void sat;
  if (!r.title) {
    for (const place of places(r.story)) {
      const p = projectPoint({ x: place.worldX, y: 1.2, z: place.z }, r);
      if (!p || p.z > 11 || p.x < 25 || p.x > r.width - 25) continue;
      const active = place.id === r.near;
      ctx.save();
      ctx.globalAlpha = active ? 1 : 0.62;
      ctx.fillStyle = active ? "#f1e6c9" : "#e9dfc8";
      ctx.beginPath();
      ctx.arc(p.x, p.y, active ? 5 : 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#4f5545";
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.restore();
    }
    // Sonya's paper hands and notebook anchor the first-person point of view.
    const base = r.height + 30,
      bob =
        r.walking && !r.settings.reducedMotion ? Math.sin(r.time * 5) * 2 : 0;
    leaf2(
      r.width * 0.14,
      base + bob,
      Math.min(70, r.width * 0.08),
      -0.85,
      "#a0ad81",
    );
    leaf2(
      r.width * 0.86,
      base - bob,
      Math.min(70, r.width * 0.08),
      0.85,
      "#a0ad81",
    );
    ctx.save();
    ctx.translate(r.width * 0.83, r.height + 18);
    ctx.rotate(-0.18);
    ctx.fillStyle = "#a58f9f";
    ctx.fillRect(-55, -85, 95, 115);
    ctx.fillStyle = "#ded3b9";
    ctx.fillRect(-45, -77, 78, 100);
    ctx.strokeStyle = "#b7aa91";
    for (let n = 0; n < 5; n++) {
      ctx.beginPath();
      ctx.moveTo(-35, -59 + n * 13);
      ctx.lineTo(22, -59 + n * 13);
      ctx.stroke();
    }
    ctx.restore();
    ctx.strokeStyle = "rgba(241,234,211,.75)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(r.width / 2, r.height * 0.46, 3, 0, Math.PI * 2);
    ctx.stroke();
  }
}
export function hitPlace(
  story: Story,
  camera: Camera,
  width: number,
  height: number,
  px: number,
  py: number,
): Place | null {
  const r = { camera, width, height, seated: false } as ViewState;
  return (
    places(story)
      .map((p) => ({
        p,
        point: projectPoint({ x: p.worldX, y: 1.2, z: p.z }, r),
      }))
      .filter((o) => o.point && Math.hypot(o.point.x - px, o.point.y - py) < 42)
      .sort((a, b) => a.point!.z - b.point!.z)[0]?.p || null
  );
}
