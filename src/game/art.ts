export type CharacterName =
  "Sonya" | "Tory" | "Mina" | "Ms. Iris" | "Poppy" | "Blue";
export const artCrops: Record<CharacterName, [number, number, number, number]> =
  {
    Sonya: [65, 895, 420, 380],
    Tory: [50, 60, 430, 390],
    Mina: [590, 45, 430, 405],
    "Ms. Iris": [610, 485, 390, 370],
    Poppy: [65, 485, 400, 370],
    Blue: [615, 895, 390, 380],
  };
const portraits = new Map<CharacterName, HTMLCanvasElement>();
let sheet: HTMLImageElement | null = null;
let loading: Promise<void> | null = null;
export function loadArt() {
  if (loading) return loading;
  loading = new Promise<void>((resolve) => {
    if (sheet?.complete && sheet.naturalWidth) {
      resolve();
      return;
    }
    sheet = new Image();
    sheet.onload = () => {
      for (const name of Object.keys(artCrops) as CharacterName[]) {
        const [x, y, w, h] = artCrops[name],
          canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const c = canvas.getContext("2d")!;
        c.drawImage(sheet!, x, y, w, h, 0, 0, w, h);
        const image = c.getImageData(0, 0, w, h),
          d = image.data;
        const seen = new Uint8Array(w * h),
          queue = new Int32Array(w * h);
        let head = 0,
          tail = 0;
        const add = (n: number) => {
          if (n < 0 || n >= w * h || seen[n]) return;
          seen[n] = 1;
          const k = n * 4;
          if (d[k] > 239 && d[k + 1] > 239 && d[k + 2] > 239) {
            queue[tail++] = n;
            d[k + 3] = 0;
          }
        };
        for (let i = 0; i < w; i++) {
          add(i);
          add((h - 1) * w + i);
        }
        for (let i = 0; i < h; i++) {
          add(i * w);
          add(i * w + w - 1);
        }
        while (head < tail) {
          const n = queue[head++];
          if (n % w) add(n - 1);
          if (n % w < w - 1) add(n + 1);
          add(n - w);
          add(n + w);
        }
        c.putImageData(image, 0, 0);
        portraits.set(name, canvas);
      }
      resolve();
    };
    sheet.onerror = () => resolve();
    sheet.src = "/art/character-sheet.png";
  });
  return loading;
}
export function portrait(name: CharacterName) {
  return portraits.get(name);
}
export function drawPerson(
  c: CanvasRenderingContext2D,
  name: CharacterName,
  x: number,
  feet: number,
  height: number,
  sad: boolean,
  time: number,
  reduced: boolean,
) {
  const image = portrait(name);
  if (!image) return;
  const h = height * 0.63,
    w = (h * image.width) / image.height;
  const bob = reduced ? 0 : Math.sin(time * 1.1) * height * 0.002;
  c.save();
  c.translate(x, feet + bob);
  c.fillStyle = "rgba(40,31,24,.16)";
  c.beginPath();
  c.ellipse(0, 0, height * 0.22, height * 0.035, 0, 0, Math.PI * 2);
  c.fill();
  c.lineCap = "round";
  c.strokeStyle = "#eae3cf";
  c.lineWidth = height * 0.065;
  c.beginPath();
  c.moveTo(0, -height * 0.05);
  c.lineTo(0, -height * 0.48);
  c.stroke();
  c.strokeStyle = "#799171";
  c.lineWidth = height * 0.035;
  c.stroke();
  for (const side of [-1, 1]) {
    c.save();
    c.translate(0, -height * 0.22);
    c.rotate(side * 0.75);
    c.fillStyle = "#eae3cf";
    c.beginPath();
    c.ellipse(
      side * height * 0.1,
      -height * 0.04,
      height * 0.115,
      height * 0.052,
      side * 0.4,
      0,
      Math.PI * 2,
    );
    c.fill();
    c.fillStyle = "#8d9c78";
    c.beginPath();
    c.ellipse(
      side * height * 0.1,
      -height * 0.04,
      height * 0.095,
      height * 0.034,
      side * 0.4,
      0,
      Math.PI * 2,
    );
    c.fill();
    c.restore();
  }
  c.strokeStyle = "#5a6b50";
  c.lineWidth = height * 0.024;
  c.beginPath();
  c.moveTo(-height * 0.018, -height * 0.07);
  c.lineTo(-height * 0.07, -height * 0.01);
  c.moveTo(height * 0.018, -height * 0.07);
  c.lineTo(height * 0.075, -height * 0.01);
  c.stroke();
  c.save();
  c.translate(-w / 2, -height);
  c.shadowColor = "rgba(39,30,21,.22)";
  c.shadowBlur = height * 0.025;
  c.shadowOffsetX = height * 0.015;
  c.shadowOffsetY = height * 0.014;
  c.drawImage(image, 0, 0, w, h);
  c.shadowColor = "transparent";
  if (sad) {
    const face =
      name === "Sonya"
        ? "#f6da88"
        : name === "Tory"
          ? "#c4ce69"
          : name === "Mina"
            ? "#ffbb00"
            : name === "Ms. Iris"
              ? "#d1b8da"
              : "#f1473b";
    const mx = w * 0.51,
      my = h * 0.65;
    c.fillStyle = face;
    c.beginPath();
    c.ellipse(mx, my, w * 0.082, h * 0.07, 0, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = "#393d32";
    c.lineWidth = Math.max(1.4, w * 0.012);
    c.beginPath();
    c.moveTo(mx - w * 0.035, my + h * 0.018);
    c.quadraticCurveTo(mx, my - h * 0.026, mx + w * 0.035, my + h * 0.018);
    c.stroke();
  }
  c.restore();
  // Paper satchel, with its stitched strap, sits below the original reference head.
  c.strokeStyle = "#b7a38b";
  c.lineWidth = height * 0.016;
  c.beginPath();
  c.moveTo(-height * 0.065, -height * 0.39);
  c.lineTo(height * 0.1, -height * 0.14);
  c.stroke();
  c.fillStyle = name === "Sonya" ? "#b1a0b3" : "#b79e78";
  c.beginPath();
  c.roundRect(
    height * 0.025,
    -height * 0.21,
    height * 0.135,
    height * 0.13,
    height * 0.01,
  );
  c.fill();
  c.restore();
}

export function installPaperTexture() {
  const c = document.createElement("canvas");
  c.width = 160;
  c.height = 160;
  const ctx = c.getContext("2d")!;
  let seed = 71;
  for (let i = 0; i < 1800; i++) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const x = Math.floor((seed / 4294967296) * 160);
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const y = Math.floor((seed / 4294967296) * 160);
    ctx.fillStyle = `rgba(75,48,20,${(i % 5) * 0.009})`;
    ctx.fillRect(x, y, 1 + (i % 3), 1);
  }
  document.documentElement.style.setProperty(
    "--paper-texture",
    `url(${c.toDataURL()})`,
  );
}

export function quietExpression(
  c: CanvasRenderingContext2D,
  name: CharacterName,
  w: number,
  h: number,
) {
  const face =
    name === "Sonya"
      ? "#f6da88"
      : name === "Tory"
        ? "#c4ce69"
        : name === "Mina"
          ? "#ffbb00"
          : name === "Ms. Iris"
            ? "#d1b8da"
            : "#f1473b";
  const x = w * 0.51,
    y = h * 0.65;
  c.fillStyle = face;
  c.beginPath();
  c.ellipse(x, y, w * 0.082, h * 0.07, 0, 0, Math.PI * 2);
  c.fill();
  c.strokeStyle = "#393d32";
  c.lineWidth = Math.max(1.5, w * 0.012);
  c.lineCap = "round";
  c.beginPath();
  c.moveTo(x - w * 0.035, y + h * 0.018);
  c.quadraticCurveTo(x, y - h * 0.026, x + w * 0.035, y + h * 0.018);
  c.stroke();
}
