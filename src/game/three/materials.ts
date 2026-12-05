import * as T from "three";
function sourceTexture(file:string, {normal=false,repeat=1}={}) {
  const map=new T.TextureLoader().load(`/vendor/sets/${file}.webp`);
  map.colorSpace=normal ? T.NoColorSpace : T.SRGBColorSpace;
  map.wrapS=map.wrapT=T.RepeatWrapping;
  map.repeat.set(repeat,repeat);
  map.anisotropy=4;
  return map;
}
export function makeMaterials() {
  const woodMap=sourceTexture("wood");
  const woodNormal=sourceTexture("wood-normal",{normal:true});
  const stoneMap=sourceTexture("cobble");
  const stoneNormal=sourceTexture("cobble-normal",{normal:true});
  const clothMap=sourceTexture("cloth");
  const clothNormal=sourceTexture("cloth-normal",{normal:true});
  const wall=sourceTexture("plaster",{repeat:0.38});
  const wallNormal=sourceTexture("plaster-normal",{normal:true,repeat:0.38});
  const pathMap=sourceTexture("cobble",{repeat:5});
  const pathNormal=sourceTexture("cobble-normal",{repeat:5,normal:true});
  const m = (
    color: T.ColorRepresentation,
    roughness = 0.75,
    extra: Partial<T.MeshStandardMaterialParameters> = {},
  ) => new T.MeshStandardMaterial({ color, roughness, ...extra });
  return {
    wood: m("#d5b68f", 0.71, { map: woodMap, normalMap:woodNormal, normalScale:new T.Vector2(0.55,0.55) }),
    darkWood: m("#977754", 0.82, { map: woodMap, normalMap:woodNormal, normalScale:new T.Vector2(0.45,0.45) }),
    wall: m("#aba58e", 0.98, { normalMap:wallNormal, normalScale:new T.Vector2(0.075,0.075) }),
    foundation: m("#b9ae96", 0.92, { map: wall, normalMap:wallNormal, normalScale:new T.Vector2(0.12,0.12) }),
    trim: m("#e8dfcb", 0.64),
    stone: m("#acb5a1", 0.95, { map: stoneMap, normalMap:stoneNormal, normalScale:new T.Vector2(0.56,0.56) }),
    path: m("#dac9a1", 0.96, {map:pathMap,normalMap:pathNormal,normalScale:new T.Vector2(0.85,0.85)}),
    floor: m("#bd9c74", 0.81, { map: woodMap, normalMap:woodNormal,normalScale:new T.Vector2(0.45,0.45) }),
    cloth: m("#ded5b9", 0.97, {normalMap:clothNormal,normalScale:new T.Vector2(0.32,0.32) }),
    quilt: m("#ae8890", 0.98, { map: clothMap, normalMap:clothNormal,normalScale:new T.Vector2(0.56,0.56) }),
    sageCloth: m("#87947e", 0.97, {normalMap:clothNormal,normalScale:new T.Vector2(0.22,0.22) }),
    paper: m("#f3e7cc", 0.97),
    cover: m("#8b7696", 0.65),
    metal: m("#b59b65", 0.3, { metalness: 0.65 }),
    soil: m("#504736", 1),
    bark: m("#9a8066", 0.94, {map:woodMap,normalMap:woodNormal}),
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
