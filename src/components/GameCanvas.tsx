import { useEffect, useRef, useState } from "react";
import { World3D } from "../game/three/world";
import {
  spawnCamera,
  moveCamera,
  pathTo,
  approachPoint,
  angleTo,
  angleDifference,
  places,
  type Camera,
  type Vec,
} from "../game/camera";
import { sceneInfo, type Interactable } from "../game/scenes";
import type { Story, Settings, Scene } from "../game/state";
import { canJump, moveOnRoof, spawnJump } from "../game/jump";
export interface GameCanvasProps {
  story: Story;
  settings: Settings;
  title: boolean;
  blocked: boolean;
  seated: boolean;
  move: React.RefObject<number>;
  jumpRequest: React.RefObject<number>;
  keys: React.RefObject<Set<string>>;
  onNear: (near: Interactable | null) => void;
  interactRef: React.RefObject<Interactable | null>;
  destination: string | null;
  onArrive: () => void;
  resetKey: number;
  journalOpen: boolean;
  menuOpen: boolean;
  speaker: string | null;
  pendingScene: Scene | null;
  onExitComplete: () => void;
  onInteract: () => void;
}
const ease = (t: number) => t * t * (3 - 2 * t);
export default function GameCanvas(props: GameCanvasProps) {
  const canvas = useRef<HTMLCanvasElement>(null),
    fade = useRef<HTMLDivElement>(null),
    latest = useRef(props),
    world = useRef<World3D | null>(null),
    builtKey = useRef(""),
    camera = useRef<Camera>(spawnCamera(props.story.scene)),
    pitch = useRef(0),
    jump = useRef(spawnJump()),
    jumpInput = useRef({ seen: -Infinity, received: -Infinity }),
    path = useRef<Vec[]>([]),
    destination = useRef<string | null>(null),
    drag = useRef<{ x: number; y: number } | null>(null),
    desiredLock = useRef(false),
    exit = useRef<{
      time: number;
      start: Camera;
      pitch: number;
      next: Scene;
    } | null>(null),
    entering = useRef(0);
  const [locked, setLocked] = useState(false),
    [failure, setFailure] = useState<string | null>(null);
  latest.current = props;
  const capture = () => {
    if (latest.current.blocked || latest.current.title) return;
    desiredLock.current = true;
    try {
      const request = canvas.current?.requestPointerLock();
      request?.catch(() => {
        desiredLock.current = false;
      });
    } catch {
      desiredLock.current = false;
    }
  };
  useEffect(() => {
    const c = canvas.current!;
    let engine: World3D;
    try {
      engine = new World3D(c, latest.current.story, latest.current.title);
      world.current = engine;
      builtKey.current = `${latest.current.story.scene}:${latest.current.title}:${latest.current.resetKey}`;
    } catch {
      setFailure(
        "This browser could not start WebGL. Enable hardware acceleration or try a current browser to play the 3D game.",
      );
      return;
    }
    let raf = 0,
      last = 0,
      time = 0,
      lastId = "",
      renderTime = 0;
    const observer = new ResizeObserver(() => {
      const r = c.getBoundingClientRect();
      engine.resize(r.width, r.height);
    });
    observer.observe(c);
    const rect = c.getBoundingClientRect();
    engine.resize(rect.width, rect.height);
    const pointerChange = () => {
      const has = document.pointerLockElement === c;
      setLocked(has);
      if (!has && !latest.current.blocked && !latest.current.pendingScene)
        desiredLock.current = false;
    };
    const look = (e: MouseEvent) => {
      if (
        document.pointerLockElement !== c ||
        latest.current.blocked ||
        exit.current
      )
        return;
      camera.current.yaw += e.movementX * 0.0022;
      pitch.current = Math.max(
        -1.2,
        Math.min(1.2, pitch.current - e.movementY * 0.002),
      );
    };
    document.addEventListener("pointerlockchange", pointerChange);
    document.addEventListener("mousemove", look);
    const frame = (now: number) => {
      const elapsed = last ? Math.max(0, (now-last)/1000) : 0;
      const dt = Math.min(elapsed,0.12);
      last = now;
      const p = latest.current,
        k = p.keys.current,
        cam = camera.current;
      const active =
        !document.hidden &&
        !p.blocked &&
        !p.title &&
        !p.seated &&
        !exit.current &&
        entering.current <= 0;
      time += document.hidden ? 0 : dt;
      if(p.pendingScene && p.settings.reducedMotion) {
        if(fade.current) fade.current.style.opacity="0";
        p.onExitComplete();
      } else if (p.pendingScene && !exit.current) {
        exit.current = {
          time: 0,
          start: { ...cam },
          pitch: pitch.current,
          next: p.pendingScene,
        };
        path.current = [];
        destination.current = null;
        if (document.pointerLockElement === c) document.exitPointerLock();
      }
      if (exit.current) {
        const transition = exit.current;
        transition.time += Math.min(0.6,elapsed);
        const t = transition.time;
        const isBed = p.story.scene === "evening";
        engine.doorOpenness(isBed ? 0 : ease(Math.min(1, t / 0.9)));
        const doorId =
          p.story.scene === "morning"
            ? "door"
            : p.story.scene === "hallway"
              ? "outside"
              : "home";
        const anchor = engine.anchor(doorId);
        if (anchor && !isBed) {
          const move = ease(Math.max(0, Math.min(1, (t - 0.5) / 1.1)));
          cam.x = Tlerp(transition.start.x, anchor.x, move);
          cam.z = Tlerp(transition.start.z, anchor.z - 0.35, move);
          cam.yaw =
            transition.start.yaw +
            angleDifference(
              angleTo(transition.start, { x: anchor.x, z: anchor.z }),
              transition.start.yaw,
            ) *
              ease(Math.min(1, t / 0.75));
          pitch.current = transition.pitch * (1 - ease(Math.min(1, t / 0.7)));
        }
        if (fade.current)
          fade.current.style.opacity = String(
            ease(Math.max(0, Math.min(1, (t - 0.75) / 0.8))),
          );
        if (t >= 1.6) {
          exit.current = null;
          entering.current = 0.75;
          if (fade.current) fade.current.style.opacity = "1";
          p.onExitComplete();
        }
      } else if (entering.current > 0) {
        entering.current = Math.max(0, entering.current - Math.min(0.6,elapsed));
        if (fade.current)
          fade.current.style.opacity = String(ease(entering.current / 0.75));
      }
      if (active) {
        const turn =
            (k.has("arrowright") ? 1 : 0) - (k.has("arrowleft") ? 1 : 0),
          forward =
            (k.has("w") || k.has("arrowup") ? 1 : 0) -
            (k.has("s") || k.has("arrowdown") ? 1 : 0),
          strafe =
            p.move.current || (k.has("d") ? 1 : 0) - (k.has("a") ? 1 : 0);
        if (turn || forward || strafe) {
          path.current = [];
          destination.current = null;
          p.onArrive();
        }
        cam.yaw += turn * dt * 1.25;
        const length = Math.max(1, Math.hypot(forward, strafe)),
          speed = (2.55 * dt) / length;
        const dx = Math.sin(cam.yaw) * forward * speed + Math.cos(cam.yaw) * strafe * speed;
        const dz = -Math.cos(cam.yaw) * forward * speed + Math.sin(cam.yaw) * strafe * speed;
        if (canJump(p.story.scene)) {
          const intent = p.jumpRequest.current;
          if (jumpInput.current.seen !== intent) {
            jumpInput.current = { seen: intent, received: Number.isFinite(intent) ? time : -Infinity };
          }
          const request = destination.current ? -Infinity : jumpInput.current.received;
          moveOnRoof(jump.current, cam, dx, dz, dt, p.story.scene, engine.colliders(), request, time);
        } else moveCamera(cam, dx, dz, p.story.scene, engine.colliders());
        if (destination.current) {
          const target = places(p.story).find(
              (i) => i.id === destination.current,
            ),
            next = path.current[0];
          if (next) {
            const dx = next.x - cam.x,
              dz = next.z - cam.z,
              len = Math.hypot(dx, dz);
            if (len < 0.12) path.current.shift();
            else {
              const step = Math.min(len, dt * 4.2);
              moveCamera(
                cam,
                (dx / len) * step,
                (dz / len) * step,
                p.story.scene,
                engine.colliders().filter((solid) => solid.top === undefined || solid.top > jump.current.height + 0.001),
              );
              cam.yaw +=
                angleDifference(angleTo(cam, next), cam.yaw) *
                Math.min(1, dt * 5);
              pitch.current *= 1 - Math.min(1, dt * 3);
            }
          } else if (target) {
            const point = engine.anchor(target.id);
            const yaw = angleTo(cam, {
              x: point?.x ?? target.worldX,
              z: point?.z ?? target.z,
            });
            const desiredPitch = point
              ? Math.atan2(
                  point.y - 1.64 - jump.current.height,
                  Math.hypot(point.x - cam.x, point.z - cam.z),
                )
              : 0;
            cam.yaw += angleDifference(yaw, cam.yaw) * Math.min(1, dt * 8);
            pitch.current +=
              (desiredPitch - pitch.current) * Math.min(1, dt * 8);
            if (
              Math.abs(angleDifference(yaw, cam.yaw)) < 0.025 &&
              Math.abs(desiredPitch - pitch.current) < 0.025
            ) {
              destination.current = null;
              p.onArrive();
            }
          } else {
            destination.current = null;
            p.onArrive();
          }
        }
      }
      const portrait = c.clientWidth < c.clientHeight;
      const view = p.title
        ? portrait ? { x: 1.1, z: 2.5, yaw: 0.1 } : { x: -0.15, z: 3.2, yaw: -0.12 }
        : cam;
      engine.setCamera(view, p.title ? (portrait ? -0.24 : -0.078) : pitch.current, p.seated, p.title ? 0 : jump.current.height);
      const n = !p.title && !exit.current ? engine.focused(p.story) : null;
      p.interactRef.current = n;
      const signature = n ? `${n.id}:${n.label}` : "";
      if (signature !== lastId) {
        lastId = signature;
        p.onNear(n);
      }
      renderTime += dt;
      const frameLimit = p.menuOpen || p.title ? 12 : engine.frameLimit;
      if (renderTime >= 1 / frameLimit) {
        engine.update(
          p.story,
          p.settings,
          time,
          renderTime,
          p.journalOpen,
          p.speaker,
          p.title,
        );
        renderTime = 0;
      }
      c.dataset.diagnostics = JSON.stringify({
        ...engine.getDiagnostics(),
        nav: {
          remaining: path.current.length,
          target: destination.current,
          cam: { ...cam },
          active,
          jump: { height: jump.current.height, grounded: jump.current.grounded },
          entering: entering.current,
        },
      });
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
      document.removeEventListener("pointerlockchange", pointerChange);
      document.removeEventListener("mousemove", look);
      if (document.pointerLockElement === c) document.exitPointerLock();
      engine.dispose();
      world.current = null;
    };
  }, []);
  useEffect(() => {
    camera.current = spawnCamera(props.story.scene);
    pitch.current = 0;
    jump.current = spawnJump();
    jumpInput.current = { seen: -Infinity, received: -Infinity };
    props.jumpRequest.current = -Infinity;
    path.current = [];
    destination.current = null;
    exit.current = null;
    entering.current = props.title || props.settings.reducedMotion ? 0 : 0.65;
    if(fade.current && entering.current===0) fade.current.style.opacity = "0";
    props.keys.current.clear();
    props.move.current = 0;
    props.onNear(null);
    const key = `${props.story.scene}:${props.title}:${props.resetKey}`;
    if (key !== builtKey.current) {
      world.current?.rebuild(props.story, props.title);
      builtKey.current = key;
    }
  }, [props.story.scene, props.resetKey, props.title]);
  useEffect(() => {
    if (!props.destination) {
      path.current = [];
      destination.current = null;
      return;
    }
    const p = places(props.story).find((i) => i.id === props.destination);
    if (p && world.current) {
      const solids = world.current.colliders(),
        anchor = world.current.anchor(p.id),
        physical = { ...p, worldX: anchor?.x ?? p.worldX, z: anchor?.z ?? p.z };
      path.current = pathTo(
        props.story.scene,
        camera.current,
        approachPoint(physical, props.story.scene, solids),
        solids,
      );
      destination.current = p.id;
    }
  }, [props.destination]);
  useEffect(() => {
    if (props.blocked || props.title) {
      if (document.pointerLockElement === canvas.current)
        document.exitPointerLock();
    } else if (desiredLock.current) capture();
  }, [props.blocked, props.title]);
  return (
    <>
      <canvas
        ref={canvas}
        className="world"
        role="img"
        aria-label={
          props.title
            ? "Sonya faces the courtyard garden in late-afternoon light."
            : sceneInfo[props.story.scene].description
        }
        onClick={() => {
          if (document.pointerLockElement === canvas.current) {
            if (props.interactRef.current) props.onInteract();
          } else capture();
        }}
        onPointerDown={(e) => {
          if (e.pointerType === "mouse" || props.blocked) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          drag.current = { x: e.clientX, y: e.clientY };
        }}
        onPointerMove={(e) => {
          if (!drag.current || props.blocked) return;
          camera.current.yaw += (e.clientX - drag.current.x) * 0.004;
          pitch.current = Math.max(
            -1.2,
            Math.min(1.2, pitch.current - (e.clientY - drag.current.y) * 0.003),
          );
          drag.current = { x: e.clientX, y: e.clientY };
        }}
        onPointerUp={() => (drag.current = null)}
        onPointerCancel={() => (drag.current = null)}
      />
      <div ref={fade} className="world-fade" aria-hidden="true" />
      {!props.title && !props.blocked && !props.pendingScene && (
        <>
          <div
            className={`reticle ${props.interactRef.current ? "reticle-active" : ""}`}
            aria-hidden="true"
          />
          {!locked && (
            <button className="mouse-capture-hint" onClick={capture}>
              Click once to look freely <span>Esc releases the cursor</span>
            </button>
          )}
        </>
      )}
      {failure && (
        <section className="webgl-error" role="alert">
          <h2>3D graphics couldn’t start</h2>
          <p>{failure}</p>
          <button onClick={() => location.reload()}>Try again</button>
        </section>
      )}
    </>
  );
}
function Tlerp(a: number, b: number, t: number) {
  return a + (b - a) * t;
}
