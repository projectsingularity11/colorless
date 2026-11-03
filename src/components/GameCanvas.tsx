import { useEffect, useRef } from "react";
import { render, W, H, FLOOR } from "../game/render";
import { nearest, sceneInfo, type Interactable } from "../game/scenes";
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
}
export default function GameCanvas(props: GameCanvasProps) {
  const canvas = useRef<HTMLCanvasElement>(null),
    latest = useRef(props),
    position = useRef(sceneInfo[props.story.scene].spawn);
  latest.current = props;
  useEffect(() => {
    position.current = sceneInfo[props.story.scene].spawn;
    props.keys.current.clear();
    props.move.current = 0;
  }, [props.story.scene]);
  useEffect(() => {
    const c = canvas.current!,
      ctx = c.getContext("2d")!;
    let raf = 0,
      last = 0,
      elapsed = 0,
      warm = 0,
      face = 1,
      lastId = "";
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      c.width = Math.round(W * dpr);
      c.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);
    const frame = (now: number) => {
      const dt = last ? Math.min((now - last) / 1000, 0.04) : 0;
      last = now;
      const p = latest.current;
      const active = !document.hidden && !p.blocked;
      if (!document.hidden) elapsed += dt;
      const k = p.keys.current;
      let direction =
        active && !p.title
          ? p.move.current ||
            (k.has("arrowright") || k.has("d") ? 1 : 0) -
              (k.has("arrowleft") || k.has("a") ? 1 : 0)
          : 0;
      if (p.seated) direction = 0;
      if (direction) face = direction;
      position.current = Math.max(
        70,
        Math.min(1200, position.current + direction * dt * 205),
      );
      const n =
        !p.title && !p.seated ? nearest(p.story, position.current) : null;
      p.interactRef.current = n;
      const signature = n ? `${n.id}:${n.label}` : "";
      if (signature !== lastId) {
        lastId = signature;
        p.onNear(n);
      }
      const target = p.story.connected
        ? 1
        : p.story.gardenDone
          ? 0.16
          : p.title
            ? 0.13
            : 0.025;
      warm +=
        Math.sign(target - warm) * Math.min(Math.abs(target - warm), dt / 4);
      render(ctx, {
        story: p.story,
        x: position.current,
        walking: !!direction,
        face,
        warm,
        time: elapsed,
        title: p.title,
        settings: p.settings,
        seated: p.seated,
      });
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
    };
  }, []);
  return (
    <canvas
      ref={canvas}
      className="world"
      role="img"
      aria-label={
        props.title
          ? "An illustrated paper garden. Sonya, a small flower, stands beneath an old tree."
          : sceneInfo[props.story.scene].description
      }
      width={W}
      height={H}
      data-floor={FLOOR}
    />
  );
}
