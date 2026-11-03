import { useEffect, useRef } from "react";
import {
  loadArt,
  portrait,
  quietExpression,
  type CharacterName,
} from "../game/art";
export default function Portrait({
  name,
  className = "",
  quiet = false,
}: {
  name: CharacterName;
  className?: string;
  quiet?: boolean;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    let alive = true;
    void loadArt().then(() => {
      if (!alive) return;
      const c = ref.current?.getContext("2d"),
        image = portrait(name);
      if (c && image) {
        c.clearRect(0, 0, 160, 160);
        const s = Math.min(150 / image.width, 150 / image.height);
        const x = (160 - image.width * s) / 2,
          y = (160 - image.height * s) / 2;
        c.drawImage(image, x, y, image.width * s, image.height * s);
        if (quiet) {
          c.save();
          c.translate(x, y);
          quietExpression(c, name, image.width * s, image.height * s);
          c.restore();
        }
      }
    });
    return () => {
      alive = false;
    };
  }, [name, quiet]);
  return (
    <canvas
      ref={ref}
      width="160"
      height="160"
      className={`portrait-art ${className}`}
      role="img"
      aria-label={`${name}, a paper flower`}
    />
  );
}
