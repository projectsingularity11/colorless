import { useEffect, useRef } from "react";
import { renderFirstPerson, hitPlace } from "../game/firstPerson";
import {
  spawnCamera,
  moveCamera,
  nearestPlace,
  pathTo,
  approachPoint,
  angleTo,
  angleDifference,
  places,
  type Camera,
  type Vec,
} from "../game/camera";
import { loadArt } from "../game/art";
import { sceneInfo, type Interactable } from "../game/scenes";
import type { Story, Settings } from "../game/state";
export interface GameCanvasProps {
  story: Story;
  settings: Settings;
  title: boolean;
  blocked: boolean;
  seated: boolean;
  move: React.RefObject<number>;
  keys: React.RefObject<Set<string>>;
  onNear: (near: Interactable | null) => void;
  interactRef: React.RefObject<Interactable | null>;
  destination: string | null;
  onArrive: () => void;
  resetKey: number;
}
export default function GameCanvas(props: GameCanvasProps) {
  const canvas = useRef<HTMLCanvasElement>(null),
    latest = useRef(props),
    camera = useRef<Camera>(spawnCamera(props.story.scene)),
    path = useRef<Vec[]>([]),
    destination = useRef<string | null>(null),
    drag = useRef<{ x: number; id: number } | null>(null);
  latest.current = props;
  useEffect(() => {
    camera.current = spawnCamera(props.story.scene);
    path.current = [];
    destination.current = null;
    props.keys.current.clear();
    props.move.current = 0;
    props.onNear(null);
  }, [props.story.scene, props.resetKey]);
  useEffect(() => {
    if (!props.destination) {
      path.current = [];
      destination.current = null;
      return;
    }
    const p = places(props.story).find((p) => p.id === props.destination);
    if (p) {
      path.current = pathTo(
        props.story.scene,
        camera.current,
        approachPoint(p, props.story.scene),
      );
      destination.current = p.id;
    }
  }, [props.destination]);
  useEffect(() => {
    const c = canvas.current!,
      ctx = c.getContext("2d")!;
    void loadArt();
    let raf = 0,
      last = 0,
      time = 0,
      warm = 0,
      dark = 0.15,
      lastId = "",
      width = 1280,
      height = 720;
    const resize = () => {
      const rect = c.getBoundingClientRect();
      width = rect.width;
      height = rect.height;
      const dpr = Math.min(devicePixelRatio || 1, 2);
      c.width = Math.round(width * dpr);
      c.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    const observer = new ResizeObserver(resize);
    observer.observe(c);
    resize();
    const frame = (now: number) => {
      const dt = last ? Math.min((now - last) / 1000, 0.04) : 0;
      last = now;
      const p = latest.current,
        k = p.keys.current,
        cam = camera.current;
      const active = !document.hidden && !p.blocked && !p.title && !p.seated;
      if (!document.hidden) time += dt;
      let walking = false;
      if (active) {
        const turn =
          (k.has("arrowright") || k.has("q") ? 1 : 0) -
          (k.has("arrowleft") || k.has("z") ? 1 : 0);
        const forward =
          (k.has("w") || k.has("arrowup") ? 1 : 0) -
          (k.has("s") || k.has("arrowdown") ? 1 : 0);
        const strafe =
          p.move.current || (k.has("d") ? 1 : 0) - (k.has("a") ? 1 : 0);
        if (turn || forward || strafe) {
          path.current = [];
          destination.current = null;
          p.onArrive();
        }
        cam.yaw += turn * dt * 1.25;
        const speed = 2.5 * dt;
        moveCamera(
          cam,
          Math.sin(cam.yaw) * forward * speed +
            Math.cos(cam.yaw) * strafe * speed,
          -Math.cos(cam.yaw) * forward * speed +
            Math.sin(cam.yaw) * strafe * speed,
          p.story.scene,
        );
        walking = !!(forward || strafe);
        if (destination.current) {
          const target = places(p.story).find(
            (i) => i.id === destination.current,
          );
          const next = path.current[0];
          if (next) {
            const dx = next.x - cam.x,
              dz = next.z - cam.z,
              len = Math.hypot(dx, dz);
            if (len < 0.12) path.current.shift();
            else {
              const step = Math.min(len, dt * 4.8);
              moveCamera(
                cam,
                (dx / len) * step,
                (dz / len) * step,
                p.story.scene,
              );
              walking = true;
              const yaw = angleTo(cam, next);
              cam.yaw += angleDifference(yaw, cam.yaw) * Math.min(1, dt * 5);
            }
          } else if (target) {
            const yaw = angleTo(cam, { x: target.worldX, z: target.z });
            cam.yaw += angleDifference(yaw, cam.yaw) * Math.min(1, dt * 8);
            if (Math.abs(angleDifference(yaw, cam.yaw)) < 0.05) {
              destination.current = null;
              p.onArrive();
            }
          } else {
            destination.current = null;
            p.onArrive();
          }
        }
      }
      const n = !p.title ? nearestPlace(p.story, cam) : null;
      p.interactRef.current = n;
      const signature = n ? `${n.id}:${n.label}` : "";
      if (signature !== lastId) {
        lastId = signature;
        p.onNear(n);
      }
      const targetWarm = p.story.connected
        ? 1
        : p.story.gardenDone
          ? 0.14
          : 0.015;
      warm +=
        Math.sign(targetWarm - warm) *
        Math.min(Math.abs(targetWarm - warm), dt / 4);
      const targetDark = p.title
        ? 0.04
        : p.story.connected
          ? 0.04
          : p.story.scene === "evening"
            ? 0.3
            : p.story.mina
              ? 0.32
              : p.story.incident
                ? 0.27
                : 0.12;
      dark += (targetDark - dark) * Math.min(1, dt * 0.75);
      const viewCam = p.title ? { x: 2.2, z: 5.4, yaw: -0.12 } : cam;
      renderFirstPerson(ctx, {
        story: p.title ? { ...p.story, scene: "garden" } : p.story,
        settings: p.settings,
        camera: viewCam,
        time,
        warm: p.title ? 0.35 : warm,
        dark,
        title: p.title,
        seated: p.seated,
        walking,
        near: n?.id || null,
        width,
        height,
      });
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
    };
  }, []);
  return (
    <canvas
      ref={canvas}
      className="world"
      role="img"
      aria-label={
        props.title
          ? "A first-person scrapbook courtyard, with paper flower friends in a dimensional paper world."
          : sceneInfo[props.story.scene].description
      }
      onPointerDown={(e) => {
        if (props.blocked || props.title) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        drag.current = { x: e.clientX, id: e.pointerId };
      }}
      onPointerMove={(e) => {
        if (!drag.current || props.blocked) return;
        camera.current.yaw += (e.clientX - drag.current.x) * 0.004;
        drag.current.x = e.clientX;
      }}
      onPointerUp={(e) => {
        drag.current = null;
        const rect = e.currentTarget.getBoundingClientRect();
        const p = hitPlace(
          props.story,
          camera.current,
          rect.width,
          rect.height,
          e.clientX - rect.left,
          e.clientY - rect.top,
        );
        if (p) {
          path.current = pathTo(
            props.story.scene,
            camera.current,
            approachPoint(p, props.story.scene),
          );
          destination.current = p.id;
        }
      }}
      onPointerCancel={() => (drag.current = null)}
    />
  );
}
