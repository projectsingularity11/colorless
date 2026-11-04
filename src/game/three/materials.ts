import * as T from "three";
let seed = 71;
const random = () => {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 4294967296;
};
function surface(
  kind: "wood" | "cloth" | "paper" | "stone" | "bark",
  base: string,
) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 512;
  const c = canvas.getContext("2d")!;
  c.fillStyle = base;
  c.fillRect(0, 0, 512, 512);
  seed = kind.charCodeAt(0) * 103;
  for (let n = 0; n < 18000; n++) {
    const x = random() * 512,
      y = random() * 512;
    c.fillStyle = `rgba(${random() > 0.5 ? "255,247,226" : "49,37,22"},${random() * (kind === "cloth" ? 0.1 : 0.045)})`;
    c.fillRect(x, y, kind === "cloth" ? 1 : 2, 1);
  }
  if (kind === "wood" || kind === "bark") {
    for (let n = 0; n < 100; n++) {
      c.strokeStyle = `rgba(65,38,16,${0.025 + random() * 0.05})`;
      c.lineWidth = 0.3 + random() * 1.2;
      c.beginPath();
      const y = random() * 512;
      for (let x = 0; x <= 512; x += 8) {
        const yy =
          y + Math.sin(x * 0.022 + n) * 3 + Math.sin(x * 0.007 + n * 2) * 5;
        if (x === 0) c.moveTo(x, yy);
        else c.lineTo(x, yy);
      }
      c.stroke();
    }
  }
  if (kind === "cloth") {
    for (let n = 0; n < 256; n++) {
      c.strokeStyle = n % 2 ? "rgba(255,250,235,.06)" : "rgba(51,47,32,.045)";
      c.beginPath();
      c.moveTo(n * 2, 0);
      c.lineTo(n * 2, 512);
      c.moveTo(0, n * 2);
      c.lineTo(512, n * 2);
      c.stroke();
    }
  }
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  texture.wrapS = texture.wrapT = T.RepeatWrapping;
  texture.anisotropy = 4;
  return texture;
}
export function makeMaterials() {
  const woodMap = surface("wood", "#b69a76"),
    stoneMap = surface("stone", "#cbc6b8"),
    clothMap = surface("cloth", "#f0e9da"),
    paperMap = surface("paper", "#f0e7d6"),
    barkMap = surface("bark", "#81715a");
  const m = (
    color: T.ColorRepresentation,
    roughness = 0.75,
    extra: Partial<T.MeshStandardMaterialParameters> = {},
  ) => new T.MeshStandardMaterial({ color, roughness, ...extra });
  return {
    wood: m("#d8bf9a", 0.58, { map: woodMap }),
    darkWood: m("#927458", 0.62, { map: woodMap }),
    wall: m("#eee7db", 0.94, { map: paperMap }),
    trim: m("#e8dfcb", 0.64),
    stone: m("#e0dbcb", 0.92, { map: stoneMap }),
    floor: m("#d6bd99", 0.69, { map: woodMap }),
    cloth: m("#f1e9d7", 0.96, { map: clothMap }),
    quilt: m("#b4a2b5", 0.95, { map: clothMap }),
    sageCloth: m("#9da98e", 0.93, { map: clothMap }),
    paper: m("#faf1df", 0.93, { map: paperMap }),
    cover: m("#8b7696", 0.65),
    metal: m("#b59b65", 0.3, { metalness: 0.65 }),
    soil: m("#504736", 1),
    bark: m("#c0ad8e", 0.92, { map: barkMap }),
    leaf: m("#6c8956", 0.72, { side: T.DoubleSide }),
    leafLight: m("#96a573", 0.72, { side: T.DoubleSide }),
    ceramic: m("#b5927a", 0.34),
    glass: new T.MeshPhysicalMaterial({
      color: "#d8e8e4",
      roughness: 0.12,
      metalness: 0,
      transparent: true,
      opacity: 0.2,
      envMapIntensity: 1.2,
      side: T.DoubleSide,
      depthWrite: false,
    }),
    black: m("#343d32", 0.6),
    white: m("#fffdf4", 0.48),
  };
}
export type Materials = ReturnType<typeof makeMaterials>;
export function textMaterial(
  lines: string[],
  background = "#f1e8d6",
  ink = "#475540",
  size = 30,
) {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const x = c.getContext("2d")!;
  x.fillStyle = background;
  x.fillRect(0, 0, 512, 512);
  x.fillStyle = ink;
  x.textAlign = "center";
  x.font = `${size}px Georgia`;
  lines.forEach((line, i) =>
    x.fillText(line, 256, 210 + (i - (lines.length - 1) / 2) * size * 1.5),
  );
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  return new T.MeshStandardMaterial({ map, roughness: 0.94 });
}
