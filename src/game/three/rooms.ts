import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { Materials } from "./materials";
import { textMaterial } from "./materials";
import {
  rounded,
  mesh,
  sphere,
  tube,
  rod,
  leafGeometry,
  clothGeometry,
  clothHeight,
  mark,
} from "./geometry";
import { plant, tree } from "./flora";
import { actor, type ActorModel } from "./cast";
import { dress } from "./props";
import type { Scene, Story } from "../state";
import { loadArt, portrait, type CharacterName } from "../art";
import { solidLayout, type Solid } from "../layout";
import { roofSteps } from "../jump";
export interface SetWorld {
  root: T.Group;
  solids: Solid[];
  flowers: ActorModel[];
  targets: Map<string, T.Object3D>;
  anchors: Map<string, T.Vector3>;
  doors: T.Group[];
  bookCover: T.Group;
  book: T.Group;
  pieces: T.Object3D[];
  placed: T.Object3D[];
  bag: T.Group;
  sun: T.DirectionalLight;
  ambient: T.HemisphereLight;
}
function local(parent: T.Object3D, x: number, y: number, z: number) {
  const g = new T.Group();
  g.position.set(x, y, z);
  parent.add(g);
  return g;
}
function bench(
  parent: T.Object3D,
  m: Materials,
  x: number,
  z: number,
  w = 2.7,
) {
  const b = local(parent, x, 0, z);
  for (let i = 0; i < 4; i++)
    rounded(b, [w, 0.075, 0.125], m.wood, [0, 0.55, (i - 1.5) * 0.15], 0.02);
  for (let i = 0; i < 3; i++)
    rounded(b, [w, 0.13, 0.065], m.wood, [0, 0.86 + i * 0.18, -0.24], 0.023);
  for (const side of [-1, 1]) {
    rounded(
      b,
      [0.095, 0.61, 0.56],
      m.darkWood,
      [side * (w * 0.4), 0.305, 0],
      0.025,
    );
    rounded(
      b,
      [0.08, 0.8, 0.08],
      m.darkWood,
      [side * w * 0.4, 0.88, -0.24],
      0.02,
    );
    rounded(
      b,
      [0.08, 0.08, 0.59],
      m.darkWood,
      [side * w * 0.48, 0.86, 0.03],
      0.025,
    );
    rounded(
      b,
      [0.07, 0.32, 0.07],
      m.darkWood,
      [side * w * 0.48, 0.7, 0.24],
      0.02,
    );
  }
  return b;
}
function chair(parent: T.Object3D, m: Materials, x: number, z: number) {
  const c = local(parent, x, 0, z);
  rounded(c, [0.69, 0.1, 0.65], m.wood, [0, 0.51, 0], 0.04);
  for (const xx of [-0.25, 0.25])
    for (const zz of [-0.24, 0.24])
      rounded(c, [0.055, 0.49, 0.055], m.darkWood, [xx, 0.245, zz], 0.015);
  for (const xx of [-0.27, 0.27])
    rounded(c, [0.06, 0.72, 0.06], m.darkWood, [xx, 0.83, 0.25], 0.02);
  rounded(c, [0.62, 0.18, 0.07], m.wood, [0, 1.13, 0.25], 0.04);
  return c;
}
function table(
  parent: T.Object3D,
  m: Materials,
  x: number,
  z: number,
  w: number,
  d: number,
) {
  const g = local(parent, x, 0, z);
  rounded(g, [w, 0.12, d], m.wood, [0, 0.91, 0], 0.045);
  rounded(g, [w - 0.14, 0.12, d - 0.14], m.darkWood, [0, 0.78, 0], 0.025);
  for (const xx of [-w * 0.42, w * 0.42])
    for (const zz of [-d * 0.35, d * 0.35]) {
      rounded(g, [0.09, 0.78, 0.09], m.darkWood, [xx, 0.39, zz], 0.02);
    }
  return g;
}
function book(
  parent: T.Object3D,
  m: Materials,
  x: number,
  y: number,
  z: number,
) {
  const g = local(parent, x, y, z);
  g.rotation.y = -0.15;
  rounded(g, [0.64, 0.028, 0.85], m.cover, [0, 0, 0], 0.012);
  rounded(g, [0.59, 0.065, 0.78], m.paper, [0, 0.043, 0], 0.012);
  for (let n = 0; n < 4; n++)
    rounded(
      g,
      [0.591, 0.0015, 0.777],
      m.cloth,
      [0, 0.023 + n * 0.014, 0],
      0.001,
    );
  const hinge = local(g, -0.31, 0.089, 0);
  rounded(hinge, [0.64, 0.025, 0.85], m.cover, [0.31, 0, 0], 0.012);
  rounded(
    hinge,
    [0.3, 0.003, 0.19],
    textMaterial(["SONYA", "small things"], "#d7c9b1", "#4c493f", 38),
    [0.32, 0.015, -0.02],
    0.01,
  );
  const pen = mesh(
    g,
    new T.CylinderGeometry(0.008, 0.008, 0.52, 10),
    m.darkWood,
    [0.43, 0.005, 0.05],
  );
  pen.rotation.z = -Math.PI / 2 + 0.13;
  return { root: g, hinge };
}
function windowModel(
  parent: T.Object3D,
  m: Materials,
  x: number,
  z: number,
  w = 2.15,
  h = 2.5,
) {
  const g = local(parent, x, 1.1, z);
  for (const side of [-1, 1])
    rounded(
      g,
      [0.1, h + 0.12, 0.18],
      m.trim,
      [(side * w) / 2, h / 2, 0],
      0.015,
    );
  for (const yy of [0, h])
    rounded(g, [w + 0.2, 0.1, 0.18], m.trim, [0, yy, 0], 0.015);
  rounded(g, [0.065, h, 0.12], m.trim, [0, h / 2, 0.02], 0.012);
  rounded(g, [w, 0.065, 0.12], m.trim, [0, h * 0.52, 0.03], 0.012);
  const glass = mesh(g, new T.PlaneGeometry(w, h), m.glass, [0, h / 2, -0.035]);
  glass.castShadow = false;
  glass.userData.passThrough = true;
  rounded(g, [w + 0.35, 0.09, 0.36], m.wood, [0, -0.03, 0.04], 0.025);
  return g;
}
function door(
  parent: T.Object3D,
  m: Materials,
  x: number,
  z: number,
  label: string,
) {
  const g = local(parent, x, 0, z);
  const w = 1.65,
    h = 3.12;
  for (const side of [-1, 1])
    rounded(
      g,
      [0.13, h + 0.1, 0.24],
      m.trim,
      [side * (w / 2 + 0.07), h / 2, 0],
      0.015,
    );
  rounded(g, [w + 0.27, 0.13, 0.24], m.trim, [0, h + 0.03, 0], 0.015);
  const hinge = local(g, -w / 2, 0, 0);
  const doorMat = new T.MeshStandardMaterial({
    color: "#84957b",
    roughness: 0.65,
  });
  rounded(hinge, [w, h, 0.09], doorMat, [w / 2, h / 2, 0], 0.025);
  for (const y of [0.75, 2.1])
    rounded(
      hinge,
      [w - 0.26, y === 0.75 ? 1.16 : 1.13, 0.024],
      doorMat,
      [w / 2, y, 0.056],
      0.045,
    );
  rounded(hinge, [0.18, 0.06, 0.04], m.metal, [w - 0.18, 1.35, 0.085], 0.02);
  sphere(hinge, [0.045, 0.045, 0.035], m.metal, [w - 0.21, 1.35, 0.11]);
  rounded(
    hinge,
    [0.67, 0.18, 0.018],
    textMaterial([label], "#e9e2d1", "#44533e", 36),
    [w / 2, 2.5, 0.065],
    0.015,
  );
  return { root: g, hinge };
}
function poster(
  parent: T.Object3D,
  m: Materials,
  x: number,
  y: number,
  z: number,
  lines: string[],
  w = 1.05,
  h = 1.32,
) {
  const g = local(parent, x, y, z);
  g.rotation.z = x > 0 ? -0.025 : 0.015;
  rounded(g, [w + 0.07, h + 0.07, 0.065], m.wood, [0, 0, -0.025], 0.015);
  rounded(g, [w, h, 0.009], textMaterial(lines), [0, 0, 0.013], 0.003);
  for (const side of [-1, 1]) {
    const pin = sphere(g, [0.018, 0.018, 0.015], m.metal, [
      side * w * 0.4,
      h * 0.43,
      0.029,
    ]);
    pin.castShadow = false;
  }
  return g;
}
function display(parent: T.Object3D, m: Materials, x: number, z: number) {
  const g = local(parent, x, 0, z);
  rounded(g, [1.75, 1.7, 0.1], m.darkWood, [0, 1.55, 0], 0.04);
  rounded(g, [1.59, 1.54, 0.025], m.paper, [0, 1.55, 0.064], 0.015);
  for (const side of [-1, 1])
    rounded(
      g,
      [0.08, 0.73, 0.11],
      m.darkWood,
      [side * 0.65, 0.365, -0.05],
      0.018,
    );
  rounded(
    g,
    [1.32, 0.21, 0.012],
    textMaterial(["OUR PAPER GARDEN"], "#f0e7d3", "#4e5742", 29),
    [0, 2.17, 0.081],
    0.001,
  );
  tube(
    g,
    [
      [0, 0.92, 0.09],
      [0.015, 1.3, 0.09],
      [0, 1.84, 0.09],
    ],
    0.012,
    m.leaf,
  );
  const pieces: T.Object3D[] = [];
  for (const side of [-1, 1]) {
    const leaf = mesh(g, leafGeometry(0.45, 0.17), m.sageCloth, [
      0,
      side < 0 ? 1.15 : 1.4,
      0.105,
    ]);
    leaf.rotation.z = side * 0.8;
    pieces.push(leaf);
  }
  const stampMaterial=new T.MeshStandardMaterial({color:"#ebd9b5",roughness:.957,transparent:true,opacity:0});
  const stamp=mesh(g,new T.PlaneGeometry(.49,.44),stampMaterial,[.016,1.79,.107]);
  stamp.rotation.z=-.12;
  stamp.castShadow=false;
  void loadArt().then(()=>{
    if(parent.userData.disposed) return;
    const supplied=portrait("Sonya");
    if(!supplied) return;
    const map=new T.CanvasTexture(supplied);
    map.colorSpace=T.SRGBColorSpace;
    stampMaterial.map=map;
    stampMaterial.opacity=1;
    stampMaterial.alphaTest=.1;
    stampMaterial.needsUpdate=true;
  });
  pieces.splice(1,0,stamp);
  return { root: g, pieces };
}
function bed(parent: T.Object3D, m: Materials) {
  const g = local(parent, -4.5, 0, 1.1);
  const w = 2.35,
    d = 2.9;
  rounded(g, [w, 0.2, d], m.darkWood, [0, 0.42, 0], 0.07);
  for (const x of [-w * 0.45, w * 0.45])
    for (const z of [-d * 0.45, d * 0.45]) {
      rounded(g, [0.1, 0.47, 0.1], m.darkWood, [x, 0.235, z], 0.025);
      sphere(g, [0.08, 0.06, 0.08], m.wood, [x, z < 0 ? 1.13 : 0.67, z]);
      if (z < 0) rounded(g, [0.1, 0.77, 0.1], m.darkWood, [x, 0.76, z], 0.025);
    }
  rounded(g, [w, 0.48, 0.1], m.wood, [0, 0.87, -d * 0.45], 0.06);
  for (let n = 0; n < 7; n++)
    rounded(
      g,
      [0.025, 0.4, 0.025],
      m.darkWood,
      [(n - 3) * 0.26, 0.87, -d * 0.43],
      0.008,
    );
  rounded(g, [w - 0.09, 0.29, d - 0.12], m.cloth, [0, 0.66, 0], 0.12);
  const sheet = mesh(
    g,
    clothGeometry(w - 0.03, d - 0.18, 0.016),
    m.cloth,
    [0, 0.814, 0],
  );
  sheet.name = "creased-cotton-sheet";
  // The quilt's lowest fold stays above the sheet's highest crease:
  // .88 - .018 * 1.45 > .814 + .016 * 1.45.
  const quiltBase = 0.88,
    quiltAmplitude = 0.018;
  const quilt = mesh(
    g,
    clothGeometry(w + 0.015, 2.1, quiltAmplitude),
    m.quilt,
    [0, quiltBase, 0.39],
  );
  quilt.name = "draped-fabric-quilt";
  const flap = mesh(g, new T.PlaneGeometry(w + 0.015, 0.36, 35, 8), m.quilt, [
    0,
    0.7,
    d * 0.47,
  ]);
  flap.rotation.x = 0.12;
  for (const side of [-1, 1]) {
    const fold = mesh(g, new T.PlaneGeometry(2.1, 0.29, 30, 10), m.quilt, [
      side * w * 0.49,
      0.735,
      0.39,
    ]);
    fold.rotation.y = (side * Math.PI) / 2;
  }
  for (const x of [-0.55, 0.55]) {
    const pillow = rounded(
      g,
      [0.93, 0.2, 0.55],
      m.cloth,
      [x, 0.9, -0.93],
      0.095,
    );
    pillow.rotation.y = x > 0 ? -0.055 : 0.07;
    const crease = tube(
      g,
      [
        [x - 0.35, 0.985, -0.83],
        [x - 0.05, 0.995, -0.78],
        [x + 0.33, 0.985, -0.83],
      ],
      0.0025,
      m.paper,
    );
    crease.castShadow = false;
  }
  for (let i = 0; i < 5; i++) {
    const seam = tube(
      g,
      Array.from({ length: 25 }, (_, n): [number, number, number] => {
        const x = -1.1 + (n * 2.2) / 24,
          z = -0.53 + i * 0.4;
        return [
          x,
          quiltBase + clothHeight(x, z - 0.39, quiltAmplitude) + 0.003,
          z,
        ];
      }),
      0.0025,
      m.cloth,
    );
    seam.castShadow = false;
  }
  return g;
}
function curtains(parent: T.Object3D, m: Materials, x: number, z: number) {
  for (const side of [-1, 1]) {
    const geo = new T.PlaneGeometry(0.64, 2.8, 22, 40),
      p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const xx = p.getX(i),
        yy = p.getY(i);
      p.setZ(i, Math.sin(xx * 31) * 0.065 + Math.sin(yy * 1.5) * 0.025);
    }
    geo.computeVertexNormals();
    const material = m.cloth.clone();
    material.side = T.DoubleSide;
    mesh(parent, geo, material, [x + side * 1.21, 2.3, z + 0.18]);
  }
  rod(
    parent,
    new T.Vector3(x - 1.6, 3.79, z + 0.19),
    new T.Vector3(x + 1.6, 3.79, z + 0.19),
    0.025,
    0.025,
    m.metal,
  );
}
export function buildRoom(story: Story, m: Materials, title = false): SetWorld {
  const sceneName: Scene = title ? "garden" : story.scene;
  const inside = sceneName === "morning" || sceneName === "evening",
    hall = sceneName === "hallway",
    root = new T.Group(),
    targets = new Map<string, T.Object3D>(),
    anchors = new Map<string, T.Vector3>(),
    flowers: ActorModel[] = [],
    doors: T.Group[] = [];
  let bookCover = new T.Group(),
    notebook = new T.Group(),
    bag = new T.Group();
  const paperPieces: T.Object3D[] = [],
    placed: T.Object3D[] = [];
  const register = (
    id: string,
    o: T.Object3D,
    anchor: [number, number, number],
  ) => {
    mark(o, id);
    targets.set(id, o);
    anchors.set(id, new T.Vector3(...anchor));
  };
  const sun = new T.DirectionalLight(
    inside ? "#fff0d3" : "#fff0d2",
    inside ? 3.1 : 3.4,
  );
  sun.position.set(inside ? -8 : -4.5, 9, inside ? -9 : 2);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1536, 1536);
  sun.shadow.camera.left = -10;
  sun.shadow.camera.right = 10;
  sun.shadow.camera.top = 10;
  sun.shadow.camera.bottom = -10;
  sun.shadow.camera.near = 0.5;
  sun.shadow.camera.far = 35;
  sun.shadow.bias = -0.0001;
  sun.shadow.normalBias = 0.018;
  sun.shadow.radius = 3;
  root.add(sun);
  root.add(sun.target);
  const ambient = new T.HemisphereLight(
    "#e8eeeb",
    "#9b9175",
    inside ? 1.55 : 1.8,
  );
  root.add(ambient);
  const fill = new T.PointLight(sceneName === "evening" ? "#ecb388" : "#d2a685", inside ? (sceneName === "evening" ? 9 : 2.4) : 0.7, 10, 2);
  fill.position.set(inside ? -1.16 : -3, inside ? 1.54 : 3, inside ? -4.4 : 0.8);
  root.add(fill);
  // Furniture, walls and floor are lit volumes; printed surfaces are fixed to their meshes.
  rounded(
    root,
    [13.6, 0.18, 12.8],
    inside ? m.floor : hall ? m.stone : m.path,
    [0, -0.1, 0.4],
    0.04,
  ).castShadow = false;
  if (inside) {
    for (let x = -6.5; x < 6.5; x += 0.72)
      for (let z = -5.7; z < 6.5; z += 2.4) {
        const plank = rounded(
          root,
          [0.705, 0.016, 2.385],
          m.floor,
          [x + 0.35, 0.002, z + 1.18],
          0.005,
        );
        plank.castShadow = false;
      }
    const wallShape = new T.Shape();
    wallShape.moveTo(-6.7, 0);
    wallShape.lineTo(6.7, 0);
    wallShape.lineTo(6.7, 4.25);
    wallShape.lineTo(-6.7, 4.25);
    wallShape.closePath();
    for (const [x, w, y, h] of [
      [-4.7, 2.15, 1.1, 2.5],
      [4.7, 1.8, 0, 3.2],
    ]) {
      const hole = new T.Path();
      hole.moveTo(x - w / 2, y);
      hole.lineTo(x - w / 2, y + h);
      hole.lineTo(x + w / 2, y + h);
      hole.lineTo(x + w / 2, y);
      hole.closePath();
      wallShape.holes.push(hole);
    }
    mesh(
      root,
      new T.ExtrudeGeometry(wallShape, { depth: 0.18, bevelEnabled: false }),
      m.wall,
      [0, 0, -5.87],
    );
    rounded(root, [0.18, 4.25, 12.8], m.wall, [-6.7, 2.125, 0.4]);
    rounded(root, [0.18, 4.25, 12.8], m.wall, [6.7, 2.125, 0.4]);
    rounded(root, [13.5, 0.12, 12.8], m.wall, [0, 4.3, 0.4]);
    rounded(root, [13.5, 4.25, 0.18], m.wall, [0, 2.125, 6.78]);
    for (const side of [-1,1]) {
      rounded(root, [0.045, 0.95, 12.7], m.sageCloth, [side*6.59, 0.56, 0.4], 0.015);
      rounded(root, [0.08, 0.055, 12.7], m.trim, [side*6.54, 1.055, 0.4], 0.015);
    }
    for (const side of [-1, 1])
      rounded(root, [0.07, 0.16, 12.8], m.trim, [side * 6.59, 0.08, 0.4], 0.01);
    const bedroomWindow = windowModel(root, m, -4.7, -5.75);
    register("window", bedroomWindow, [-4.7, 2, -5.7]);
    curtains(root, m, -4.7, -5.75);
    const scenery = tree(m);
    scenery.position.set(-6, 0, -10);
    scenery.scale.setScalar(1.3);
    root.add(scenery);
    const wash = new T.SpotLight(sceneName==="evening"?"#a4b8df":"#d3dbdc",sceneName==="evening"?15:51, 13, .59, .48, 1.6);
    wash.position.set(-4.75,3.15,-5.35);
    wash.target.position.set(0,.55,0.4);
    root.add(wash, wash.target);
    const oldBed = bed(root, m);
    const bedHit = mesh(root, new T.BoxGeometry(2.21, 0.85, 2.7), new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false }), [-4.5, 0.425, 1.1]);
    bedHit.castShadow = false;
    register("bed", bedHit, [-4.4, 0.85, 1.6]);
    dress(root, "vintage_day_bed", [-4.5, 0, 1.1], 1.13, Math.PI / 2, oldBed, [2.8, 2.21]);
    const oldDesk = table(root, m, -2, -4.5, 2.8, 1.2);
    dress(root, "metal_office_desk", [-2, 0, -4.5], 0.94, 0, oldDesk, [2.8, 1.2]);
    dress(root, "classic_laptop", [-2.47, 0.943, -4.57], 0.28, 0.13);
    dress(root, "binder_notebook", [-3.01, 0.943, -4.13], 0.038, -0.14);
    chair(root, m, -2, -2.65);
    const rug = rounded(
      root,
      [3.1, 0.025, 2.4],
      m.sageCloth,
      [-1, 0.014, 1.9],
      0.15,
    );
    rug.castShadow = false;
    const b = book(root, m, -1.9, 0.985, -4.08);
    notebook = b.root;
    bookCover = b.hinge;
    register("notebook", b.root, [-1.9, 1.07, -4.08]);
    targets.set("journal", b.root);
    anchors.set("journal", new T.Vector3(-1.9, 1.07, -4.08));
    mark(b.root, sceneName === "evening" ? "journal" : "notebook");
    const deskLamp = local(root, -0.95, 0.98, -4.6);
    mesh(
      deskLamp,
      new T.CylinderGeometry(0.12, 0.14, 0.035, 24),
      m.metal,
      [0, 0, 0],
    );
    tube(
      deskLamp,
      [
        [0, 0, 0],
        [0, 0.38, 0],
        [-0.15, 0.57, 0],
      ],
      0.014,
      m.metal,
    );
    mesh(
      deskLamp,
      new T.ConeGeometry(0.16, 0.2, 32, 1, true),
      m.ceramic,
      [-0.16, 0.57, 0],
      [0, 0, -0.3],
    );
    dress(root,"desk_lamp_arm_01",[-0.89,0.94,-4.59],0.61,Math.PI*0.36,deskLamp);
    dress(root,"side_table_01",[-3.25,0,-1.45],0.61,Math.PI*0.12);
    const p = plant(m, 1.1);
    p.position.set(-4.8, 0, -1.8);
    root.add(p);
    const plantHit = mesh(root, new T.BoxGeometry(0.58, 0.88, 0.55), new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false }), [-4.8, 0.44, -1.8]);
    plantHit.castShadow = false;
    register("plant", plantHit, [-4.8, 0.59, -1.8]);
    dress(root, "potted_plant_04", [-4.8, 0, -1.8], 0.93, 0.12, p);

    const cabinet = local(root, 3.6, 0, -3.15);
    rounded(cabinet, [1.1, 0.73, 0.7], m.wood, [0, 0.365, 0], 0.04);
    for (let i = 0; i < 2; i++) {
      rounded(
        cabinet,
        [1.02, 0.29, 0.025],
        m.darkWood,
        [0, 0.2 + i * 0.33, 0.365],
        0.015,
      );
      sphere(cabinet, [0.03, 0.03, 0.025], m.metal, [0, 0.2 + i * 0.33, 0.4]);
    }
    bag = local(root, 3.6, 0, -2.3);
    rounded(bag, [0.48, 0.53, 0.22], m.cover, [0, 0.3, 0], 0.07);
    tube(
      bag,
      [
        [-0.12, 0.54, 0],
        [-0.1, 0.7, 0],
        [0.1, 0.7, 0],
        [0.12, 0.54, 0],
      ],
      0.018,
      m.cover,
    );
    rounded(bag, [0.38, 0.2, 0.055], m.quilt, [0, 0.22, 0.13], 0.035);
    const bagHit = mesh(bag, new T.BoxGeometry(0.56, 0.64, 0.44), new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false }), [0, 0.32, 0]);
    bagHit.castShadow = false;
    const oldBag = new T.Group();
    for (const object of [...bag.children]) if (object !== bagHit) oldBag.add(object);
    bag.add(oldBag);
    dress(bag, "schoolbag", [0, 0.011, 0], 0.64, 0.12, oldBag);
    register("bag", bag, [3.6, 0.4, -2.3]);
    targets.set("pack", bag);
    anchors.set("pack", new T.Vector3(3.6, 0.4, -2.3));
    mark(bag, sceneName === "evening" ? "pack" : "bag");
    const photo = local(root, 0.7, 1.5, -5.64);
    rounded(photo, [0.7, 0.85, 0.065], m.darkWood, [0, 0, 0], 0.025);
    const photograph = new T.TextureLoader().load("/vendor/sets/greenhouse-photo.webp");
    photograph.colorSpace = T.SRGBColorSpace;
    mesh(photo, new T.PlaneGeometry(0.59, 0.70), new T.MeshStandardMaterial({
      map: photograph, color: "#e9dec8", roughness: 0.93,
    }), [0, 0, 0.042]);
    register("photo", photo, [0.7, 1.5, -5.59]);
    poster(
      root,
      m,
      1.9,
      2.6,
      -5.6,
      ["slow mornings", "small things"],
      1.1,
      1.4,
    );
    const entry = door(root, m, 4.7, -5.74, "HOME");
    doors.push(entry.hinge);
    register("door", entry.root, [4.7, 1.45, -5.65]);
  } else {
    // Courtyard and hallway share a coherent school building, with solid deep window reveals.
    const facade = new T.Shape();
    facade.moveTo(-6.75, 0);
    facade.lineTo(6.75, 0);
    facade.lineTo(6.75, 4.8);
    facade.lineTo(-6.75, 4.8);
    facade.closePath();
    const doorX = hall ? 4.9 : 5.2;
    const opening = new T.Path();
    opening.moveTo(doorX - 0.92, 0);
    opening.lineTo(doorX - 0.92, 3.22);
    opening.lineTo(doorX + 0.92, 3.22);
    opening.lineTo(doorX + 0.92, 0);
    opening.closePath();
    facade.holes.push(opening);
    for (let i = 0; i < 5; i++) {
      const x = -5.5 + i * 2.05,
        hole = new T.Path();
      hole.moveTo(x - 0.67, 1.1);
      hole.lineTo(x - 0.67, 3.2);
      hole.lineTo(x + 0.67, 3.2);
      hole.lineTo(x + 0.67, 1.1);
      hole.closePath();
      facade.holes.push(hole);
      windowModel(root, m, x, -5.69, 1.34, 2.1);
    }
    mesh(
      root,
      new T.ExtrudeGeometry(facade, { depth: 0.22, bevelEnabled: false }),
      m.wall,
      [0, 0, -5.98],
    );

    rounded(root, [13.6, 0.22, 0.4], m.trim, [0, 3.66, -5.65]);
    rounded(root, [13.6, 0.2, 0.28], m.foundation, [0, 0.11, -5.64]);
    for (let x = -6.3; hall && x < 6.5; x += 1.3)
      for (let z = -5.3; z < 6.5; z += 1.3) {
        const tile = rounded(
          root,
          [1.275, 0.025, 1.275],
          m.stone,
          [x, 0.005, z],
          0.018,
        );
        tile.castShadow = false;
      }
    if (hall) {
      rounded(root, [0.2, 4.7, 12.8], m.wall, [-6.7, 2.35, 0.4]);
      rounded(root, [0.2, 4.7, 12.8], m.wall, [6.7, 2.35, 0.4]);
      rounded(root, [13.4, 0.12, 12.8], m.wall, [0, 4.7, 0.4]);
      rounded(root, [13.4, 4.68, 0.18], m.wall, [0, 2.34, 6.78]);
      const lamp=new T.PointLight("#d8d3b8",15,9,2);
      lamp.position.set(0.65,3.75,-0.5);
      root.add(lamp);
      for (const side of [-1,1]) {
        rounded(root, [0.05, 1.05, 12.7], m.sageCloth, [side*6.58, 0.61, 0.4], 0.02);
        rounded(root, [0.1, 0.065, 12.7], m.trim, [side*6.53, 1.17, 0.4], 0.02);
      }
      for (let z = -4; z < 3.1; z += 0.65) {
        const locker = local(root, -5.85, 0, z);
        rounded(locker, [0.85, 2.55, 0.62], m.sageCloth, [0, 1.275, 0], 0.025);
        for (let j = 0; j < 3; j++)
          rounded(
            locker,
            [0.012, 0.02, 0.31],
            m.darkWood,
            [0.436, 2.2 - j * 0.1, 0],
            0.005,
          );
        rounded(
          locker,
          [0.025, 0.16, 0.025],
          m.metal,
          [0.445, 1.25, 0.15],
          0.008,
        );
      }
      bench(root, m, 3.9, 1.6, 2.4);
      const board = local(root, -2.6, 1.8, -5.58);
      const cork = new T.MeshStandardMaterial({color: "#8f6b4b", roughness: 1});
      rounded(board, [2.04, 1.46, 0.075], m.wood, [0, 0, -0.018], 0.02);
      rounded(board, [1.92, 1.34, 0.032], cork, [0, 0, 0.025], 0.015);
      for (const note of [
        { w: 1.04, h: 0.89, x: -0.28, y: 0.09, tilt: -0.045, lines: ["PAPER GARDEN", "ROOFTOP AT LUNCH", "BRING SCISSORS"] },
        { w: 0.57, h: 0.47, x: 0.56, y: 0.28, tilt: 0.08, lines: ["SCRAPS", "WELCOME"] },
        { w: 0.56, h: 0.42, x: 0.53, y: -0.29, tilt: -0.08, lines: ["TORY", "TAPE IS UPSTAIRS"] },
      ]) {
        const card = local(board, note.x, note.y, 0.052);
        card.rotation.z = note.tilt;
        rounded(card, [note.w, note.h, 0.012], textMaterial(note.lines, "#eee0bc", "#382d22", 45), [0, 0, 0], 0.004);
        sphere(card, [0.018, 0.018, 0.011], m.metal, [0, note.h * 0.43, 0.017]);
      }
      register("board", board, [-2.6, 1.78, -5.51]);
      const fountain = local(root, -4.8, 0, -1.8);
      rounded(fountain, [0.6, 0.75, 0.45], m.ceramic, [0, 0.375, 0], 0.06);
      mesh(
        fountain,
        new T.TorusGeometry(0.26, 0.055, 10, 32),
        m.metal,
        [0, 0.81, 0],
        [Math.PI / 2, 0, 0],
      );
      tube(
        fountain,
        [
          [0, 0.82, -0.15],
          [0, 1.01, -0.15],
          [0, 1.02, 0.03],
        ],
        0.025,
        m.metal,
      );
      register("fountain", fountain, [-4.8, 0.95, -1.8]);
      const entry = door(root, m, 4.9, -5.55, "COURTYARD");
      doors.push(entry.hinge);
      register("outside", entry.root, [4.9, 1.45, -5.47]);
    } else {
      for (const side of [-1, 1]) {
        rounded(
          root,
          [0.32, 0.72, 12.6],
          m.stone,
          [side * 6.65, 0.36, 0.4],
          0.04,
        );
        rounded(
          root,
          [0.47, 0.09, 12.7],
          m.trim,
          [side * 6.65, 0.76, 0.4],
          0.035,
        );
      }
      rounded(root, [13.6, 0.38, 0.4], m.stone, [0, 0.19, 6.7], 0.04);
      const oak = tree(m);
      for(const [x,z,scale,yaw] of [
        [-5.8,-2.1,0.75,0.3],[-6.11,0.8,0.97,0.8],[-5.95,3.5,0.68,-0.2],
        [6.07,-1,0.58,0.8],[6.08,2.25,0.84,1.7],[5.92,4.85,0.71,-0.1],
      ]) dress(root,"flower_ursinia",[x,0,z],scale,yaw);
      dress(root,"potted_plant_04",[5.7,0.46,1],1.2,.55);
      dress(root,"potted_plant_04",[-5.6,0.46,-0.4],1.0,-.45);
      oak.position.set(-3.8, 0, -4.3);
      root.add(oak);
      register("tree", oak, [-3.8, 1.1, -4.3]);
      const courtBench = bench(root, m, -0.4, -3.6);
      register("bench", courtBench, [-0.4, 1.04, -3.81]);
      const worktable = table(root, m, 2.7, -1.9, 2.1, 0.9);
      dress(root, "wooden_table_02", [2.7, 0, -1.9], 0.98, 0, worktable, [2.1, 0.9]);
      if (sceneName === "garden" && !title) {
        for (const { x, z, w, d, top } of roofSteps) {
          rounded(root, [w, top - 0.035, d], m.foundation, [x, (top - 0.035) / 2, z], 0.018);
          rounded(root, [w, 0.035, d], m.wood, [x, top - 0.0175, z], 0.01);
        }
      }
      const disp = display(root, m, 4.7, -3.6);
      root.add(disp.root);
      register("display", disp.root, [4.7, 1.5, -3.5]);
      placed.push(...disp.pieces);
      const pgroup = local(root, 2.6, 1.01, -1.9);
      for (let i = 0; i < 3; i++) {
        const leaf = mesh(
          pgroup,
          leafGeometry(0.27, 0.1),
          i === 1 ? m.quilt : m.sageCloth,
          [(i - 1) * 0.28, 0, 0],
        );
        leaf.rotation.set(-Math.PI / 2, 0, i * 0.35);
        paperPieces.push(leaf);
      }
      const paperHit = mesh(pgroup, new T.BoxGeometry(0.89, 0.1, 0.34), new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false }), [0, 0.025, 0]);
      paperHit.castShadow = false;
      register("pieces", pgroup, [2.6, 1.03, -1.9]);
      const entry = door(root, m, 5.2, -5.55, "SCHOOL");
      doors.push(entry.hinge);
      register("home", entry.root, [5.2, 1.45, -5.47]);
      for (const [x, z] of [
        [-5.6, -0.4],
        [5.7, 1],
      ]) {
        rounded(root, [0.8, 0.48, 1], m.stone, [x, 0.24, z], 0.065);

      }
      for (let i = 0; i < 7; i++) {
        const x = -4.7 + i * 0.69;
        const y = 3.2 + Math.sin(i) * 0.15;
        tube(
          root,
          [
            [x, y, -4.3],
            [x, y - 0.7, -3.9],
          ],
          0.003,
          m.darkWood,
        );
        const leaf = mesh(
          root,
          leafGeometry(0.26, 0.08),
          i % 2 ? m.paper : m.quilt,
          [x, y - 0.9, -3.9],
        );
        leaf.rotation.z = i % 2 ? 0.4 : -0.4;
      }
    }
    const cast: [CharacterName, number, number, string, number][] = hall
      ? [
          ["Mina", 0.6, -1.7, "mina", -0.1],
          ["Blue", -3.8, 2.6, "classmate", 0.65],
          ["Poppy", 5.7, 1.22, "classmate", -0.5],
        ]
      : sceneName === "tomorrow"
        ? [
            ["Mina", -3.8, -1.2, "route-mina", 0.1],
            ["Tory", 0.8, -2.3, "route-tory", -0.15],
            ["Ms. Iris", 4, -2.3, "route-iris", -0.25],
          ]
        : [["Tory", -0.6, -1.7, "tory", 0.1]];
    if (title) {
      cast.splice(0, cast.length, ["Sonya", 1.44, -0.6, "title-sonya", -0.54]);
    }
    for (const [name, x, z, id, angle] of cast) {
      const f = actor(name, angle, m, hall ? 0.0175 : -0.01);
      f.root.position.x = x;
      f.root.position.z = z;
      root.add(f.root);
      flowers.push(f);
      register(id, f.root, [x, 1.6, z + 0.2]);
    }
  }
  const floorMeshes: T.Mesh[] = [];
  root.traverse((o) => {
    const object = o as T.Mesh;
    if (
      object.isMesh &&
      object.parent === root &&
      !object.castShadow &&
      object.position.y < 0.02 &&
      object.geometry
    )
      floorMeshes.push(object);
  });
  for (const material of [m.floor, m.stone]) {
    const pieces = floorMeshes.filter((o) => o.material === material);
    if (pieces.length < 2) continue;
    const geometries = pieces.map((o) => {
      o.updateMatrix();
      return o.geometry.clone().applyMatrix4(o.matrix);
    });
    const merged = mergeGeometries(geometries, false);
    if (merged) {
      const floor = new T.Mesh(merged, material);
      floor.receiveShadow = true;
      root.add(floor);
      pieces.forEach((o) => {
        root.remove(o);
        o.geometry.dispose();
      });
    }
    geometries.forEach((g) => g.dispose());
  }
  return {
    root,
    solids: sceneName === "garden" && !title ? [...solidLayout(sceneName), ...roofSteps] : solidLayout(sceneName),
    flowers,
    targets,
    anchors,
    doors,
    bookCover,
    book: notebook,
    pieces: paperPieces,
    placed,
    bag,
    sun,
    ambient,
  };
}
