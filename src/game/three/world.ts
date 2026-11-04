import * as T from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { ShaderPass } from "three/addons/postprocessing/ShaderPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { makeMaterials, type Materials } from "./materials";
import { buildRoom, type SetWorld } from "./rooms";
import { animateFlower } from "./flora";
import { places, type Camera, type Place } from "../camera";
import type { Story, Settings } from "../state";
const grade = {
  uniforms: {
    tDiffuse: { value: null },
    warm: { value: 0 },
    shade: { value: 0 },
  },
  vertexShader:
    "varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
  fragmentShader:
    "uniform sampler2D tDiffuse;uniform float warm;uniform float shade;varying vec2 vUv;void main(){vec4 p=texture2D(tDiffuse,vUv);float l=dot(p.rgb,vec3(.2126,.7152,.0722));vec3 c=mix(vec3(l),p.rgb,.78+warm*.22);c*=1.-shade*.25;c*=vec3(1.+warm*.035,1.+warm*.012,1.-warm*.025);float v=smoothstep(.82,.19,distance(vUv,vec2(.5)));c*=.94+.06*v;gl_FragColor=vec4(c,p.a);}",
};
export class World3D {
  readonly frameLimit: number;
  readonly renderer: T.WebGLRenderer;
  readonly camera = new T.PerspectiveCamera(62, 16 / 9, 0.06, 80);
  readonly scene = new T.Scene();
  readonly composer: EffectComposer;
  readonly grading: ShaderPass;
  readonly ray = new T.Raycaster();
  private m: Materials;
  private set: SetWorld;
  private env: T.Texture;
  private width = 1280;
  private height = 720;
  private warm = 0;
  private shade = 0.1;
  private bookAngle = 0;
  private meshes: T.Object3D[] = [];
  private sceneName: Story["scene"];
  private title: boolean;
  private propsVisible = "";
  private shadowTime = 0;
  constructor(canvas: HTMLCanvasElement, story: Story, title: boolean) {
    this.renderer = new T.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: "high-performance",
      alpha: false,
    });
    const gl = this.renderer.getContext(),
      debug = gl.getExtension("WEBGL_debug_renderer_info");
    const software = debug
      ? /swiftshader|llvmpipe|software/i.test(
          String(gl.getParameter(debug.UNMASKED_RENDERER_WEBGL)),
        )
      : false;
    this.frameLimit = software ? 30 : 60;
    this.renderer.setPixelRatio(
      software ? 0.85 : Math.min(devicePixelRatio, 1.5),
    );
    this.renderer.info.autoReset = false;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = T.PCFSoftShadowMap;
    this.renderer.shadowMap.autoUpdate = false;
    this.renderer.shadowMap.needsUpdate = true;
    this.renderer.toneMapping = T.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.95;
    this.renderer.outputColorSpace = T.SRGBColorSpace;
    const pmrem = new T.PMREMGenerator(this.renderer),
      room = new RoomEnvironment();
    this.env = pmrem.fromScene(room, 0.04).texture;
    room.dispose();
    pmrem.dispose();
    this.scene.environment = this.env;
    this.scene.environmentIntensity = 0.45;
    this.m = makeMaterials();
    this.set = buildRoom(story, this.m, title);
    this.scene.add(this.set.root);
    this.sceneName = story.scene;
    this.title = title;
    const target = new T.WebGLRenderTarget(1, 1, { type: T.HalfFloatType });
    target.samples = 0;
    this.composer = new EffectComposer(this.renderer, target);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.grading = new ShaderPass(grade);
    this.composer.addPass(this.grading);
    this.composer.addPass(new OutputPass());
    this.updatePalette(story, title);
    this.syncProps(story, title);
    this.collectMeshes();
  }
  private collectMeshes() {
    this.meshes = [];
    this.set.root.traverse((o) => {
      if ((o as T.Mesh).isMesh) this.meshes.push(o);
    });
  }
  private updatePalette(story: Story, title: boolean) {
    const evening = !title && story.scene === "evening";
    this.scene.background = new T.Color(evening ? "#727c87" : "#e4e7df");
    this.scene.fog = new T.Fog(evening ? "#727c87" : "#e4e7df", 17, 48);
    this.set.sun.color.set(evening ? "#c4cce8" : "#fff0d3");
    this.set.sun.intensity = evening ? 0.55 : 2.0;
    this.set.ambient.intensity = evening ? 0.65 : 0.85;
  }
  rebuild(story: Story, title: boolean) {
    const old = this.set.root;
    this.scene.remove(old);
    this.disposeRoot(old);
    this.set = buildRoom(story, this.m, title);
    this.scene.add(this.set.root);
    this.title = title;
    this.sceneName = story.scene;
    this.propsVisible = "";
    this.bookAngle = 0;
    this.updatePalette(story, title);
    this.syncProps(story, title);
    this.collectMeshes();
  }
  resize(width: number, height: number) {
    if (width < 1 || height < 1) return;
    this.width = width;
    this.height = height;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height, false);
    this.composer.setSize(width, height);
  }
  setCamera(cam: Camera, pitch: number, seated = false) {
    this.camera.position.set(cam.x, seated ? 1.17 : 1.64, cam.z);
    this.camera.rotation.order = "YXZ";
    this.camera.rotation.y = -cam.yaw;
    this.camera.rotation.x = pitch;
    this.camera.updateMatrixWorld();
  }
  anchor(id: string) {
    if (id === "pieces") {
      const piece = this.set.pieces.find((p) => p.visible);
      if (piece) {
        this.scene.updateMatrixWorld();
        return new T.Box3().setFromObject(piece).getCenter(new T.Vector3());
      }
    }
    return this.set.anchors.get(id);
  }
  colliders() {
    return this.set.solids;
  }
  doorOpenness(value: number) {
    for (const door of this.set.doors)
      door.rotation.y = -value * Math.PI * 0.48;
  }
  private visible(o: T.Object3D) {
    let node: T.Object3D | null = o;
    while (node) {
      if (!node.visible) return false;
      node = node.parent;
    }
    return true;
  }
  focused(story: Story, assisted: string | null = null): Place | null {
    const list = places(story),
      available = new Set(list.map((p) => p.id));
    this.ray.setFromCamera(new T.Vector2(0, 0), this.camera);
    this.ray.far = 3.15;
    this.scene.updateMatrixWorld();
    const hits = this.ray.intersectObjects(this.meshes, false);
    for (const hit of hits) {
      if (!this.visible(hit.object) || hit.object.userData.passThrough)
        continue;
      let id = hit.object.userData.interaction as string | undefined;
      // Aliases share one physical notebook and bag, while their story names change.
      if (id === "notebook" && available.has("journal")) id = "journal";
      if (id === "bag" && available.has("pack")) id = "pack";
      if (id && available.has(id)) return list.find((p) => p.id === id)!;
      // Actual solid geometry blocks interaction; no selecting through walls or furniture.
      if (!id || !available.has(id)) break;
    }
    // Assisted navigation aims at the same physical surface, never bypasses a blocker.
    void assisted;
    return null;
  }
  update(
    story: Story,
    settings: Settings,
    time: number,
    dt: number,
    journalOpen: boolean,
    speaker: string | null,
    title: boolean,
  ) {
    const target = story.connected
      ? 1
      : title
        ? 0.45
        : story.gardenDone
          ? 0.16
          : 0.02;
    this.warm +=
      Math.sign(target - this.warm) *
      Math.min(Math.abs(target - this.warm), dt / 4);
    const dark = title
      ? 0.02
      : story.connected
        ? 0.015
        : story.scene === "evening"
          ? 0.22
          : story.mina
            ? 0.19
            : story.incident
              ? 0.13
              : 0.025;
    this.shade += (dark - this.shade) * Math.min(1, dt * 0.8);
    this.grading.uniforms.warm.value = this.warm;
    this.grading.uniforms.shade.value = this.shade;
    this.bookAngle +=
      (Number(journalOpen) * 2.7 - this.bookAngle) * Math.min(1, dt * 6);
    this.set.bookCover.rotation.z = this.bookAngle;
    for (const f of this.set.flowers) {
      const name = f.root.name.replace("modeled-", "");
      animateFlower(
        f,
        time,
        settings.reducedMotion,
        !story.connected &&
          (name === "Sonya" || (name === "Tory" && story.tory)),
        name === speaker,
      );
    }
    this.syncProps(story, title);
    this.shadowTime += dt;
    if (this.frameLimit === 60 || this.shadowTime > 0.2) {
      this.renderer.shadowMap.needsUpdate = true;
      this.shadowTime = 0;
    }
    this.renderer.info.reset();
    this.composer.render();
  }
  private syncProps(story: Story, title: boolean) {
    const signature = `${story.pieces}:${story.carrying}:${story.bag}:${story.scene}`;
    if (signature !== this.propsVisible) {
      this.propsVisible = signature;
      this.set.pieces.forEach(
        (o, i) =>
          (o.visible =
            i >= story.pieces && !(story.carrying && i === story.pieces)),
      );
      this.set.placed.forEach((o, i) => (o.visible = i < story.pieces));
      if (story.scene === "morning" && !title)
        this.set.bag.visible = !story.bag;
    }
  }
  getDiagnostics() {
    return {
      renderer: "three-webgl",
      camera: {
        x: this.camera.position.x,
        y: this.camera.position.y,
        z: this.camera.position.z,
      },
      yaw: this.camera.rotation.y,
      pitch: this.camera.rotation.x,
      characters: this.set.flowers.map((f) => ({
        name: f.root.name,
        yaw: f.root.rotation.y,
      })),
      meshes: this.meshes.length,
      triangles: this.renderer.info.render.triangles,
      drawCalls: this.renderer.info.render.calls,
      door: this.set.doors[0]?.rotation.y ?? 0,
      book: this.bookAngle,
    };
  }
  private disposeRoot(root: T.Object3D) {
    const geometries = new Set<T.BufferGeometry>(),
      materials = new Set<T.Material>(),
      shared = new Set(Object.values(this.m));
    root.traverse((o) => {
      const mesh = o as T.Mesh;
      if (mesh.geometry) geometries.add(mesh.geometry);
      if (mesh.material)
        for (const material of Array.isArray(mesh.material)
          ? mesh.material
          : [mesh.material])
          if (!shared.has(material as T.MeshStandardMaterial))
            materials.add(material);
    });
    for (const g of geometries) g.dispose();
    for (const m of materials) {
      const map = (m as T.MeshStandardMaterial).map;
      if (map) map.dispose();
      m.dispose();
    }
  }
  dispose() {
    this.disposeRoot(this.set.root);
    for (const m of Object.values(this.m)) {
      m.map?.dispose();
      m.dispose();
    }
    this.env.dispose();
    this.composer.dispose();
    this.renderer.dispose();
  }
}
