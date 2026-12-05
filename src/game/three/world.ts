import * as T from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { ShaderPass } from "three/addons/postprocessing/ShaderPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { makeMaterials, type Materials } from "./materials";
import { buildRoom, type SetWorld } from "./rooms";
import { animateActor, releaseActor } from "./cast";
import { places, type Camera, type Place } from "../camera";
import type { Story, Settings } from "../state";
const grade = {
  uniforms: {
    tDiffuse: { value: null },
    warm: { value: 0 },
    shade: { value: 0 },
    saturation:{value:.25},
  },
  vertexShader:
    "varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
  fragmentShader:
    "uniform sampler2D tDiffuse;uniform float warm;uniform float shade;uniform float saturation;varying vec2 vUv;void main(){vec4 p=texture2D(tDiffuse,vUv);float l=dot(p.rgb,vec3(.2126,.7152,.0722));vec3 c=mix(vec3(l),p.rgb,saturation);c*=1.-shade*.25;c*=vec3(1.+warm*.035,1.+warm*.012,1.-warm*.025);float v=1.-smoothstep(.23,.74,distance(vUv,vec2(.5)));c*=.80+.20*v;gl_FragColor=vec4(c,p.a);}",
};
export class World3D {
  readonly frameLimit: number;
  private readonly software:boolean;
  readonly renderer: T.WebGLRenderer;
  readonly camera = new T.PerspectiveCamera(62, 16 / 9, 0.06, 80);
  readonly scene = new T.Scene();
  readonly composer: EffectComposer;
  readonly grading: ShaderPass;
  readonly ray = new T.Raycaster();
  private m: Materials;
  private set: SetWorld;
  private env: T.Texture;
  private skies: Record<"dull"|"warm",T.Texture>;
  private saturation=.26;
  private targetSaturation=.26;
  private width = 1280;
  private height = 720;
  private warm = 0;
  private shade = 0.1;
  private bookAngle = 0;
  private meshes: T.Object3D[] = [];
  private sceneName: Story["scene"];
  private title: boolean;
  private sharperRoof?: T.Texture;
  private requestedRoof = false;
  private rooftop = false;
  private disposed = false;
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
    this.software = software;
    this.frameLimit = software ? 28 : 60;
    this.renderer.setPixelRatio(
      software ? 0.68 : Math.min(devicePixelRatio, 1.5),
    );
    this.renderer.info.autoReset = false;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = T.PCFShadowMap;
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
    const backdropLoader = new T.TextureLoader();
    const sky = (file:string) => {
      const map = backdropLoader.load(`/vendor/sets/${file}.webp`);
      map.colorSpace = T.SRGBColorSpace;
      map.mapping = T.EquirectangularReflectionMapping;
      return map;
    };
    this.skies = {dull:sky("residential-garden"),warm:sky("garden-nook")};
    this.set = buildRoom(story, this.m, title);
    if(this.software) this.set.sun.shadow.mapSize.set(768,768);
    this.renderer.shadowMap.needsUpdate=true;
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
    const locale = title ? "title" : story.scene;
    const light = {
      title: { sky:"#43564d", sun:"#edd3a7", power:2.9, ambient:.85, env:.37, exposure:.91, saturation:.62, backdrop:.62, yaw:.24 },
      morning: {sky:"#384859", sun:"#c5d0d9", power:1.9, ambient:.83, env:.36, exposure:.96,saturation:.22,backdrop:.44,yaw:1.15},
      hallway: {sky:"#3f4a4e", sun:"#d4d2bd", power:1.80, ambient:.66, env:.35, exposure:.93,saturation:.34,backdrop:.47,yaw:.32},
      garden: {sky:"#667162", sun:"#f1dbaf", power:2.4, ambient:.78, env:.38, exposure:.95,saturation:.53,backdrop:.62,yaw:.10},
      evening: {sky:"#4b4860", sun:"#c7b7d5", power:1.45, ambient:.58, env:.40, exposure:.98,saturation:.61,backdrop:.38,yaw:.92},
      tomorrow: {sky:"#7a8777", sun:"#ffe0aa", power:2.8, ambient:.87, env:.39, exposure:1.02,saturation:.78,backdrop:.69,yaw:.10},
    }[locale];
    const warmBackdrop=locale==="garden" || locale==="tomorrow" || locale==="title";
    this.scene.background=this.skies[warmBackdrop ? "warm" : "dull"];
    if (warmBackdrop) {
      if (this.sharperRoof) this.scene.background = this.sharperRoof;
      else if (!this.requestedRoof) {
        this.requestedRoof = true;
        window.setTimeout(() => {
          if (this.disposed) return;
          new T.TextureLoader().load("/vendor/sets/school-roof.webp", (texture) => {
            if (this.disposed) { texture.dispose(); return; }
            texture.mapping = T.EquirectangularReflectionMapping;
            texture.colorSpace = T.SRGBColorSpace;
            this.sharperRoof = texture;
            const current = this.title || this.rooftop;
            if (current) this.scene.background = texture;
          });
        }, 850);
      }
    }
    this.rooftop = warmBackdrop;
    this.scene.backgroundIntensity=light.backdrop;
    this.scene.backgroundBlurriness=warmBackdrop ? 0 : 0.025;
    this.scene.backgroundRotation.y = light.yaw + (warmBackdrop ? Math.PI : 0);
    this.scene.fog=new T.FogExp2(light.sky,warmBackdrop?.021:.017);
    this.scene.environmentIntensity=light.env;
    this.renderer.toneMappingExposure=light.exposure;
    this.set.sun.color.set(light.sun);
    this.set.sun.intensity=light.power;
    this.set.ambient.intensity=light.ambient;
    this.set.ambient.color.set(warmBackdrop?"#d7e4e0":"#c2cddd");
    this.set.ambient.groundColor.set(warmBackdrop?"#927a59":"#625750");
    this.targetSaturation=light.saturation;
    this.saturation=light.saturation;
  }
  rebuild(story: Story, title: boolean) {
    const old = this.set.root;
    this.scene.remove(old);
    this.set.flowers.forEach(releaseActor);
    this.disposeRoot(old);
    this.set = buildRoom(story, this.m, title);
    if(this.software) this.set.sun.shadow.mapSize.set(768,768);
    this.renderer.shadowMap.needsUpdate=true;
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
  setCamera(cam: Camera, pitch: number, seated = false, rise = 0) {
    this.camera.position.set(cam.x, (seated ? 1.17 : 1.64) + rise, cam.z);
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
        const point = new T.Box3().setFromObject(piece).getCenter(new T.Vector3());
        point.y += 0.035;
        return point;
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
    const saturation=story.connected ? 1 : Math.min(.95,this.targetSaturation+(story.scene==="garden" ? story.pieces*.044 : 0));
    this.saturation=settings.reducedMotion?saturation:T.MathUtils.lerp(this.saturation,saturation,1-Math.exp(-1.4*dt));
    this.grading.uniforms.saturation.value=this.saturation;
    this.bookAngle +=
      (Number(journalOpen) * 2.7 - this.bookAngle) * Math.min(1, dt * 6);
    this.set.bookCover.rotation.z = this.bookAngle;
    for (const f of this.set.flowers) {
      const name = f.root.name.replace("modeled-", "");
      animateActor(f,dt,settings.reducedMotion,name===speaker,this.camera.position);
    }
    this.syncProps(story, title);
    this.shadowTime += dt;
    if (this.shadowTime > (this.software ? 0.60 : 0.067)) {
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
        loaded:f.hasModel,
        animated:Boolean(f.idle),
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
    root.userData.disposed=true;
    root.traverse((o) => {
      if(o.userData.vendorModel) return;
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
      if (map && !m.userData.externalCast) map.dispose();
      m.dispose();
    }
  }
  dispose() {
    this.disposed = true;
    this.sharperRoof?.dispose();
    this.set.flowers.forEach(releaseActor);
    this.disposeRoot(this.set.root);
    const maps=new Set<T.Texture>();
    for (const m of Object.values(this.m)) {
      if(m.map) maps.add(m.map);
      if(m.normalMap) maps.add(m.normalMap);
      m.dispose();
    }
    maps.forEach(m=>m.dispose());
    Object.values(this.skies).forEach(m=>m.dispose());
    this.env.dispose();
    this.composer.dispose();
    this.renderer.dispose();
  }
}
