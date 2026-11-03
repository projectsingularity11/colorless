import { character } from "./characters";
import type { Story, Settings } from "./state";
export const W = 1280,
  H = 720,
  FLOOR = 560;
export interface RenderState {
  story: Story;
  x: number;
  walking: boolean;
  face: number;
  warm: number;
  time: number;
  title: boolean;
  settings: Settings;
  seated: boolean;
}
let seed = 21;
function rand() {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 4294967296;
}
const blend = (a: string, b: string, t: number) => {
  const n = (s: string, i: number) => parseInt(s.slice(i, i + 2), 16);
  return (
    "#" +
    [1, 3, 5]
      .map((i) =>
        Math.round(n(a, i) * (1 - t) + n(b, i) * t)
          .toString(16)
          .padStart(2, "0"),
      )
      .join("")
  );
};
function rect(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  fill: string,
  r = 0,
) {
  c.fillStyle = fill;
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  c.fill();
}
function ellipse(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  rx: number,
  ry: number,
  fill: string,
  rotation = 0,
) {
  c.fillStyle = fill;
  c.beginPath();
  c.ellipse(x, y, rx, ry, rotation, 0, Math.PI * 2);
  c.fill();
}
function line(
  c: CanvasRenderingContext2D,
  points: number[],
  color: string,
  width = 1,
) {
  c.strokeStyle = color;
  c.lineWidth = width;
  c.beginPath();
  c.moveTo(points[0], points[1]);
  for (let i = 2; i < points.length; i += 2) c.lineTo(points[i], points[i + 1]);
  c.stroke();
}
function leaf(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  angle: number,
  color: string,
) {
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  c.fillStyle = color;
  c.beginPath();
  c.moveTo(0, 0);
  c.bezierCurveTo(-size, -size * 0.7, -size * 0.6, -size * 1.8, 0, -size * 2);
  c.bezierCurveTo(size * 0.8, -size * 1.4, size * 0.8, -size * 0.5, 0, 0);
  c.fill();
  line(c, [0, -2, 0, -size * 1.7], "rgba(71,79,64,.19)");
  c.restore();
}
function shrub(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  color: string,
) {
  for (let i = 0; i < 18; i++) {
    const a = rand() * Math.PI;
    const h = rand() * size + size * 0.2;
    line(c, [x, y, x + Math.cos(a) * h * 0.7, y - Math.sin(a) * h], color, 1);
    leaf(
      c,
      x + Math.cos(a) * h * 0.7,
      y - Math.sin(a) * h,
      h * 0.24,
      a - Math.PI / 2,
      color,
    );
  }
}
function pot(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  s: number,
  color: string,
) {
  rect(c, x - s * 0.7, y, s * 1.4, s * 0.9, color, 3);
  rect(c, x - s * 0.8, y - 3, s * 1.6, 6, color, 2);
  shrub(c, x, y, s * 2, "#87917f");
}
function bench(c: CanvasRenderingContext2D, x: number, y: number) {
  ellipse(c, x, y + 40, 132, 11, "rgba(53,58,56,.1)");
  for (let i = 0; i < 3; i++)
    rect(c, x - 111, y - 45 + i * 15, 222, 10, "#a49d8b", 3);
  rect(c, x - 118, y + 4, 236, 15, "#b7af9a", 3);
  line(c, [x - 94, y - 45, x - 94, y + 39], "#737b6d", 5);
  line(c, [x + 94, y - 45, x + 94, y + 39], "#737b6d", 5);
  line(c, [x - 105, y - 10, x - 124, y - 10, x - 124, y + 11], "#737b6d", 4);
  line(c, [x + 105, y - 10, x + 124, y - 10, x + 124, y + 11], "#737b6d", 4);
}
function paperFlower(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  color: string,
  scale = 1,
) {
  c.save();
  c.translate(x, y);
  c.scale(scale, scale);
  for (let i = 0; i < 7; i++) {
    ellipse(
      c,
      Math.sin((i * 6.28) / 7) * 15,
      Math.cos((i * 6.28) / 7) * 15,
      9,
      16,
      color,
      (-i * 6.28) / 7,
    );
  }
  ellipse(c, 0, 0, 10, 10, "#c6b88d");
  c.restore();
}
function tree(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  warm: number,
  time: number,
) {
  const trunk = "#858778";
  c.fillStyle = trunk;
  c.beginPath();
  c.moveTo(x - 37, y);
  c.bezierCurveTo(x - 12, y - 110, x - 35, y - 220, x - 65, y - 330);
  c.lineTo(x - 35, y - 338);
  c.bezierCurveTo(x - 10, y - 230, x + 16, y - 110, x + 24, y);
  c.fill();
  c.lineCap = "round";
  for (const [dx, dy, tx, ty, w] of [
    [-25, -240, -165, -385, 16],
    [-15, -280, 90, -415, 17],
    [0, -180, 177, -300, 12],
    [-10, -210, -120, -295, 11],
  ]) {
    c.strokeStyle = trunk;
    c.lineWidth = w;
    c.beginPath();
    c.moveTo(x + dx, y + dy);
    c.quadraticCurveTo(x + tx * 0.5, y + ty + 40, x + tx, y + ty);
    c.stroke();
  }
  for (let i = 0; i < 170; i++) {
    const a = rand() * Math.PI * 2,
      r = Math.sqrt(rand());
    const px = x - 5 + Math.cos(a) * r * 260,
      py = y - 380 + Math.sin(a) * r * 131;
    ellipse(
      c,
      px,
      py,
      35 + rand() * 24,
      25 + rand() * 23,
      blend(
        ["#b3b9a6", "#c2c5b4", "#a8b19b", "#c9cbb9"][i % 4],
        ["#a9b58c", "#c2c7a0", "#94a37c", "#c3c69f"][i % 4],
        warm,
      ),
      rand() * 0.5,
    );
  }
  for (let i = 0; i < 92; i++) {
    const px = x - 240 + rand() * 480,
      py = y - 490 + rand() * 220;
    leaf(
      c,
      px,
      py,
      8 + rand() * 9,
      rand() * 6.28,
      blend("#9ea891", "#8c9e72", warm),
    );
  }
  for (let i = 0; i < 6; i++) {
    const lx = x - 185 + i * 67,
      ly = y - 305 + Math.sin(i) * 35;
    line(c, [lx, ly, lx + Math.sin(time + i) * 3, ly + 65], "#8d9181", 0.7);
    leaf(
      c,
      lx + Math.sin(time + i) * 3,
      ly + 80,
      14,
      i % 2 ? 0.4 : -0.4,
      blend("#c2bdb2", i % 2 ? "#d8b779" : "#c5a7ab", warm * 0.7 + 0.1),
    );
  }
  line(
    c,
    [x - 16, y - 19, x - 9, y - 110, x - 23, y - 199],
    "rgba(61,67,58,.25)",
    1,
  );
  ellipse(c, x, y + 6, 75, 8, "rgba(82,87,72,.1)");
}
function courtyard(c: CanvasRenderingContext2D, r: RenderState) {
  const warm = r.warm,
    t = r.settings.reducedMotion ? 0 : r.time;
  rect(c, 0, 0, W, H, blend("#e3e3d9", "#e9e5d9", warm));
  // Distant, airy school architecture.
  rect(c, 0, 170, 1280, 310, "#d5d8ce");
  rect(c, 40, 148, 1200, 18, "#c7ccbf");
  for (let i = 0; i < 11; i++) {
    const x = 67 + i * 112;
    rect(c, x, 213, 67, 144, "#bac5bb", 33);
    rect(c, x + 7, 221, 53, 130, "#cbd2c6", 27);
    line(c, [x + 33, 221, x + 33, 351], "#e3e3d7", 3);
    line(c, [x + 8, 279, x + 59, 279], "#e3e3d7", 3);
    rect(c, x - 4, 357, 75, 8, "#bdc3b3");
  }
  for (let i = 0; i < 5; i++)
    line(c, [0, 392 + i * 16, 1280, 392 + i * 16], "rgba(110,120,100,.09)");
  rect(c, 0, 441, 1280, 279, "#d6d6c5");
  rect(c, 0, 477, 1280, 243, blend("#dcdacd", "#e2dcc8", warm));
  c.fillStyle = "#e9e5d8";
  c.beginPath();
  c.moveTo(0, 570);
  c.quadraticCurveTo(530, 481, 1280, 565);
  c.lineTo(1280, 650);
  c.quadraticCurveTo(620, 561, 0, 691);
  c.fill();
  for (let i = 0; i < 95; i++) {
    const x = rand() * 1280,
      y = 491 + rand() * 190;
    line(c, [x, y, x + 20 + rand() * 34, y - 1], "rgba(119,120,102,.09)");
  }
  shrub(c, 100, 477, 85, "#a0ad94");
  shrub(c, 180, 481, 67, "#a8b39b");
  shrub(c, 1170, 482, 100, "#a6b096");
  tree(c, 735, 501, warm, t);
  bench(c, 650, 515);
  // Low garden wall and little terracotta pots.
  rect(c, 0, 485, 190, 24, "#c3c7b7");
  rect(c, 0, 480, 200, 8, "#b9bfab");
  pot(c, 120, 467, 20, "#aaa28f");
  // Art table and paper display.
  if (r.story.scene === "garden" || r.title) {
    rect(c, 788, 462, 132, 12, "#aaa38d", 2);
    line(c, [803, 474, 798, 537], "#8b8b78", 5);
    line(c, [905, 474, 909, 537], "#8b8b78", 5);
    for (let i = r.story.pieces; i < 3; i++) {
      if (r.story.carrying && i === r.story.pieces) continue;
      if (i === 1) paperFlower(c, 855, 454, "#c3b3ae", 0.35);
      else leaf(c, 817 + i * 35, 461, 9, 0.6, "#bac0a6");
    }
    rect(c, 981, 345, 124, 160, "#aaa58f", 3);
    rect(c, 989, 353, 108, 144, "#e0dbca");
    line(c, [995, 505, 985, 553], "#8e907e", 5);
    line(c, [1095, 505, 1108, 553], "#8e907e", 5);
    line(c, [1037, 476, 1037, 390], "#939d80", 2);
    if (r.story.pieces > 0) leaf(c, 1037, 451, 19, -0.8, "#a9b492");
    if (r.story.pieces > 1)
      paperFlower(c, 1038, 395, blend("#c3b9ae", "#d5b77b", warm + 0.15), 0.65);
    if (r.story.pieces > 2) leaf(c, 1038, 436, 17, 0.8, "#aab48e");
  }
  if (r.story.scene === "garden" && !r.title)
    character(
      c,
      "Tory",
      680,
      FLOOR,
      t,
      warm,
      false,
      -1,
      1,
      r.settings.reducedMotion,
    );
  if (r.story.scene === "tomorrow") {
    character(
      c,
      "Mina",
      370,
      FLOOR,
      t,
      warm,
      false,
      1,
      1.04,
      r.settings.reducedMotion,
    );
    character(
      c,
      "Ms. Iris",
      1020,
      FLOOR,
      t,
      warm,
      false,
      -1,
      1.04,
      r.settings.reducedMotion,
    );
    character(
      c,
      "Tory",
      r.seated ? 696 : 700,
      r.seated ? 527 : FLOOR,
      t,
      warm,
      false,
      -1,
      r.seated ? 0.9 : 1,
      r.settings.reducedMotion,
    );
  }
  if (r.title) {
    character(
      c,
      "Sonya",
      850,
      578,
      t,
      0.18,
      false,
      -1,
      1.25,
      r.settings.reducedMotion,
    );
    character(
      c,
      "Tory",
      662,
      527,
      t,
      0.18,
      false,
      1,
      0.88,
      r.settings.reducedMotion,
    );
  }
  // Foreground stems frame the stage rather than obscure its path.
  for (let i = 0; i < 16; i++) {
    const x = i < 8 ? i * 20 - 30 : 1150 + (i - 8) * 23;
    shrub(c, x, 737, 55 + rand() * 45, blend("#929f89", "#8e9e7b", warm));
  }
  for (let i = 0; i < 14; i++) {
    const x = (i * 163 + Math.sin(t * 0.15 + i) * 24) % 1280,
      y = 185 + ((i * 71) % 340) + Math.sin(t * 0.4 + i) * 13;
    ellipse(c, x, y, 1.6, 2.4, "rgba(244,238,214,.65)", 0.4);
  }
}
function bedroom(c: CanvasRenderingContext2D, r: RenderState) {
  const evening = r.story.scene === "evening";
  rect(c, 0, 0, W, H, evening ? "#cec8c5" : "#e5e1d6");
  rect(c, 0, 475, W, 245, evening ? "#bdb6ab" : "#cdc6b7");
  for (let i = 0; i < 8; i++) {
    line(c, [0, 505 + i * 30, W, 505 + i * 30], "rgba(101,92,79,.13)");
    for (let j = 0; j < 4; j++) {
      const x = j * 344 + (i % 2) * 172;
      line(c, [x, 505 + i * 30, x + 30, 535 + i * 30], "rgba(101,92,79,.1)");
    }
  }
  rect(c, 145, 121, 222, 256, evening ? "#85899b" : "#a5b7b1", 80);
  rect(c, 155, 131, 202, 236, evening ? "#9b9caa" : "#c5d0c2", 75);
  ellipse(c, evening ? 295 : 218, 197, 22, 22, evening ? "#e0d8bc" : "#e3e1c6");
  shrub(c, 290, 351, 65, evening ? "#7b8790" : "#a0b1a0");
  line(c, [253, 137, 253, 368], "#e7e0d2", 8);
  line(c, [155, 260, 355, 260], "#e7e0d2", 8);
  rect(c, 132, 373, 248, 12, "#c1b6a5", 2);
  // Curtains.
  c.fillStyle = evening ? "#b0a8a6" : "#d4cebd";
  for (const side of [0, 1]) {
    const x = side ? 351 : 125;
    c.beginPath();
    c.moveTo(x, 111);
    c.lineTo(x + 23, 111);
    c.quadraticCurveTo(x + 8, 240, x + 34, 373);
    c.lineTo(x - 12, 373);
    c.quadraticCurveTo(x + 8, 227, x, 111);
    c.fill();
  }
  c.fillStyle = evening ? "rgba(221,199,158,.08)" : "rgba(244,236,204,.26)";
  c.beginPath();
  c.moveTo(155, 380);
  c.lineTo(357, 380);
  c.lineTo(760, 629);
  c.lineTo(246, 629);
  c.fill();
  // Bed, turned wooden posts, pieced quilt.
  rect(c, 31, 385, 145, 134, "#9e9688", 15);
  rect(c, 54, 416, 310, 91, "#dbd6c9", 16);
  rect(c, 68, 424, 84, 45, "#e8e2d5", 12);
  rect(c, 159, 429, 208, 89, evening ? "#a29aa2" : "#b2a8b0", 8);
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 2; j++) {
      rect(
        c,
        166 + i * 48,
        438 + j * 34,
        42,
        29,
        ["#b8b1b4", "#c5b9b4", "#aba8a0", "#c7c0b5"][(i + j) % 4],
        1,
      );
      line(
        c,
        [172 + i * 48, 451 + j * 34, 201 + i * 48, 451 + j * 34],
        "rgba(238,229,214,.5)",
      );
    }
  line(c, [54, 498, 54, 548], "#9e9688", 7);
  line(c, [354, 499, 354, 548], "#9e9688", 7);
  rect(c, 35, 512, 338, 13, "#aaa08e", 3);
  pot(c, 275, 438, 17, "#b0a08e");
  rect(c, 246, 451, 58, 8, "#aaa08f");
  line(c, [253, 459, 250, 506], "#8d8d7c", 3);
  line(c, [295, 459, 299, 506], "#8d8d7c", 3);
  // Desk and notebook.
  rect(c, 541, 407, 180, 14, "#b7a68f", 3);
  line(c, [553, 421, 549, 511], "#968d7a", 6);
  line(c, [708, 421, 712, 511], "#968d7a", 6);
  rect(c, 589, 392, 63, 15, "#ddd8c4", 2);
  rect(c, 589, 389, 31, 3, "#a8a28b");
  line(c, [620, 390, 620, 406], "#b5ab91");
  line(c, [657, 402, 679, 394], "#7a8170", 2);
  rect(c, 655, 337, 8, 58, "#9c927b");
  ellipse(c, 659, 338, 37, 9, "#c7b89c");
  c.fillStyle = "#c6b697";
  c.beginPath();
  c.moveTo(640, 303);
  c.lineTo(676, 303);
  c.lineTo(695, 338);
  c.lineTo(622, 338);
  c.fill();
  rect(c, 593, 451, 65, 13, "#a69b88", 3);
  line(c, [604, 464, 599, 518], "#928977", 4);
  line(c, [648, 464, 654, 518], "#928977", 4);
  // Family photo on its own narrow shelf.
  rect(c, 756, 305, 95, 9, "#a79e8b");
  rect(c, 773, 232, 62, 73, "#a29983", 2);
  rect(c, 779, 238, 50, 61, "#d8d2bc");
  for (let i = 0; i < 3; i++) {
    line(c, [789 + i * 14, 288, 789 + i * 14, 267], "#929b83", 3);
    paperFlower(c, 789 + i * 14, 259 + (i === 1 ? 5 : 0), "#bab6a4", 0.28);
  }
  // Door has an arch, inset wood panel, and a tiny botanical wreath.
  rect(c, 1062, 133, 172, 365, "#b5ad9c", 85);
  rect(c, 1071, 143, 154, 355, "#a49e90", 76);
  rect(c, 1082, 158, 132, 333, evening ? "#8c8a82" : "#bdb4a1", 65);
  line(c, [1095, 286, 1095, 468, 1199, 468, 1199, 286], "#a59c88");
  ellipse(c, 1189, 339, 4, 4, "#8a7c61");
  for (let i = 0; i < 10; i++)
    leaf(
      c,
      1148 + Math.cos(i * 0.628) * 20,
      242 + Math.sin(i * 0.628) * 20,
      6,
      i * 0.628,
      "#919981",
    );
  if (!r.story.bag || evening) {
    rect(c, 941, 477, 40, 44, "#a498a6", 7);
    line(c, [949, 478, 949, 465, 972, 465, 972, 478], "#827788", 3);
    rect(c, 946, 491, 30, 18, "#b3a6b4", 3);
  }
  ellipse(c, 656, 569, 246, 30, evening ? "#b4ada4" : "#d8cfbb");
  for (let i = 0; i < 4; i++)
    line(c, [450, 564 + i * 4, 850, 564 + i * 4], "rgba(156,145,125,.1)");
  if (evening) {
    c.fillStyle = "rgba(58,57,75,.10)";
    c.fillRect(0, 0, W, H);
  }
}
function hallway(c: CanvasRenderingContext2D, r: RenderState) {
  rect(c, 0, 0, W, H, "#dfdfd5");
  rect(c, 0, 476, W, 244, "#c6c9bc");
  c.fillStyle = "#deded0";
  c.beginPath();
  c.moveTo(0, 527);
  c.lineTo(1280, 496);
  c.lineTo(1280, 643);
  c.lineTo(0, 688);
  c.fill();
  for (let i = 0; i < 5; i++)
    line(c, [0, 507 + i * 44, 1280, 480 + i * 44], "rgba(120,130,111,.12)");
  rect(c, 0, 125, W, 15, "#c9cdbf");
  rect(c, 0, 437, W, 28, "#c0c6b5");
  rect(c, 0, 465, W, 12, "#b2bba7");
  for (let i = 0; i < 4; i++) {
    rect(c, 45 + i * 64, 236, 58, 196, "#b6c0ae", 3);
    rect(c, 50 + i * 64, 241, 48, 185, "#c3cbb9", 2);
    for (let j = 0; j < 3; j++)
      leaf(c, 72 + i * 64, 264 + j * 11, 4, 0.6, "#9aa78e");
    rect(c, 89 + i * 64, 333, 3, 16, "#8a947f", 1);
  }
  // School crest.
  c.fillStyle = "#b7bdac";
  c.beginPath();
  c.moveTo(602, 175);
  c.lineTo(652, 175);
  c.lineTo(651, 218);
  c.quadraticCurveTo(626, 252, 603, 217);
  c.fill();
  leaf(c, 627, 226, 14, 0, "#89967d");
  leaf(c, 627, 219, 10, -0.9, "#95a288");
  c.fillStyle = "#7c8973";
  c.font = "12px Georgia";
  c.textAlign = "center";
  c.fillText("BLOOMFIELD", 627, 265);
  // Noticeboard, authored slips.
  rect(c, 421, 249, 181, 143, "#a99f88", 3);
  rect(c, 429, 257, 165, 127, "#c2b59d");
  rect(c, 445, 269, 89, 90, "#e3dece");
  rect(c, 543, 277, 36, 43, "#cfc7b2");
  rect(c, 540, 329, 42, 36, "#b7bba5");
  line(c, [458, 289, 520, 289], "#9a9e89");
  line(c, [458, 297, 514, 297], "#a5a692");
  line(c, [458, 305, 520, 305], "#a5a692");
  leaf(c, 486, 350, 12, -0.2, "#acb49a");
  // Watering-can drinking fountain.
  rect(c, 322, 379, 54, 64, "#b0b9a8", 10);
  rect(c, 315, 373, 68, 13, "#a0ae99", 6);
  line(c, [338, 374, 338, 355, 361, 355, 361, 365], "#8a9984", 6);
  line(c, [329, 442, 329, 471, 368, 471, 368, 442], "#9eaa94", 3);
  // Arched windows and classroom.
  for (let i = 0; i < 2; i++) {
    const x = 680 + i * 136;
    rect(c, x, 176, 105, 180, "#b7c5b8", 52);
    rect(c, x + 7, 184, 91, 165, "#cbd4c5", 45);
    shrub(c, x + 50, 347, 60, "#a4b49e");
    line(c, [x + 52, 183, x + 52, 350], "#e3e2d4", 5);
    line(c, [x + 5, 267, x + 101, 267], "#e3e2d4", 5);
    rect(c, x - 6, 357, 118, 7, "#b0bda6");
  }
  rect(c, 1030, 188, 167, 290, "#aeb49f", 66);
  rect(c, 1040, 198, 147, 280, "#c3c6b3", 60);
  rect(c, 1064, 237, 98, 115, "#adbca9", 39);
  line(c, [1072, 292, 1155, 292], "#d4d8c4", 3);
  rect(c, 1156, 377, 5, 16, "#87967e", 2);
  c.fillStyle = "#6c7d65";
  c.font = "13px Georgia";
  c.textAlign = "center";
  c.fillText("THE COURTYARD", 1112, 165);
  bench(c, 660, 476);
  character(
    c,
    "Mina",
    815,
    FLOOR,
    r.time,
    r.warm,
    false,
    -1,
    1.08,
    r.settings.reducedMotion,
  );
  character(
    c,
    "Ms. Iris",
    170,
    462,
    r.time,
    0.05,
    false,
    1,
    0.65,
    r.settings.reducedMotion,
  );
  character(
    c,
    "Tory",
    929,
    469,
    r.time,
    0.05,
    false,
    -1,
    0.65,
    r.settings.reducedMotion,
  );
}
let paper: HTMLCanvasElement | null = null;
function texture() {
  if (paper) return paper;
  paper = document.createElement("canvas");
  paper.width = 256;
  paper.height = 256;
  const p = paper.getContext("2d")!;
  seed = 41;
  for (let i = 0; i < 15000; i++) {
    const a = rand() * 0.055;
    p.fillStyle = `rgba(67,58,43,${a})`;
    p.fillRect(rand() * 256, rand() * 256, rand() < 0.2 ? 2 : 1, 1);
  }
  return paper;
}
export function render(c: CanvasRenderingContext2D, r: RenderState) {
  seed = 123;
  c.clearRect(0, 0, W, H);
  if (r.title || r.story.scene === "garden" || r.story.scene === "tomorrow")
    courtyard(c, r);
  else if (r.story.scene === "hallway") hallway(c, r);
  else bedroom(c, r);
  if (!r.title) {
    const y = r.seated ? 527 : FLOOR;
    character(
      c,
      "Sonya",
      r.seated ? 617 : r.x,
      y,
      r.settings.reducedMotion ? 0 : r.time,
      r.warm,
      r.walking,
      r.face,
      r.seated ? 0.9 : 1,
      r.settings.reducedMotion,
    );
    if (r.story.carrying) leaf(c, r.x + 27, y - 45, 12, 0.5, "#c0b8a3");
  }
  c.save();
  const pat = c.createPattern(texture(), "repeat");
  if (pat) {
    c.fillStyle = pat;
    c.fillRect(0, 0, W, H);
  }
  c.restore();
  // Deliberately loose botanical specks at the path edge.
  seed = 83;
  for (let i = 0; i < 40; i++) {
    const x = rand() * W,
      y = 620 + rand() * 100;
    leaf(c, x, y, 3 + rand() * 3, rand() * 6, "rgba(126,139,114,.22)");
  }
}
