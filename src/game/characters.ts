export type Flower = "Sonya" | "Tory" | "Mina" | "Ms. Iris";
const mix = (a: string, b: string, t: number) => {
  const n = (s: string, i: number) => parseInt(s.slice(i, i + 2), 16);
  return (
    "#" +
    [1, 3, 5]
      .map((i) =>
        Math.round(n(a, i) * (1 - t) + n(b, i) * t)
          .toString(16)
          .padStart(2, "0"),
      )
      .join("")
  );
};
export function character(
  c: CanvasRenderingContext2D,
  name: Flower,
  x: number,
  y: number,
  time: number,
  warm: number,
  walking = false,
  face = 1,
  scale = 1,
  reduced = false,
) {
  const t = reduced ? 0 : time;
  const isSonya = name === "Sonya",
    isIris = name === "Ms. Iris";
  const sway = Math.sin(t * (name === "Tory" ? 2.3 : 1.4) + x) * 0.035,
    bob = walking ? Math.abs(Math.sin(t * 9)) * 3 : Math.sin(t * 1.7) * 1.1;
  c.save();
  c.translate(x, y);
  c.scale(scale, scale);
  c.fillStyle = "rgba(53,58,56,.13)";
  c.beginPath();
  c.ellipse(0, 1, 31, 6, 0, 0, Math.PI * 2);
  c.fill();
  c.translate(0, -bob);
  c.lineCap = "round";
  c.lineJoin = "round";
  const green = mix("#858d7e", "#789269", warm);
  c.strokeStyle = "#626e60";
  c.lineWidth = 6;
  c.beginPath();
  c.moveTo(-7, -6);
  c.lineTo(-12 + (walking ? Math.sin(t * 9) * 7 : 0), 0);
  c.moveTo(7, -6);
  c.lineTo(15 - (walking ? Math.sin(t * 9) * 7 : 0), 0);
  c.stroke();
  c.save();
  c.rotate(sway);
  c.fillStyle = green;
  c.beginPath();
  c.moveTo(-14, -61);
  c.quadraticCurveTo(-27, -30, -15, -9);
  c.quadraticCurveTo(0, -2, 15, -9);
  c.quadraticCurveTo(25, -31, 13, -61);
  c.closePath();
  c.fill();
  c.strokeStyle = "#63725e";
  c.lineWidth = 1;
  c.beginPath();
  c.moveTo(0, -55);
  c.quadraticCurveTo(-3, -30, 0, -10);
  c.stroke();
  for (const side of [-1, 1]) {
    c.save();
    c.translate(side * 12, -43);
    c.rotate(side * (0.35 + Math.sin(t * 2 + side) * 0.09));
    c.fillStyle = green;
    c.beginPath();
    c.moveTo(0, 0);
    c.quadraticCurveTo(side * 31, -21, side * 28, 5);
    c.quadraticCurveTo(side * 9, 14, 0, 0);
    c.fill();
    c.strokeStyle = "#63725e";
    c.beginPath();
    c.moveTo(side * 3, 2);
    c.lineTo(side * 23, 0);
    c.stroke();
    c.restore();
  }
  if (isIris) {
    c.fillStyle = mix("#8c8b89", "#929582", warm);
    c.beginPath();
    c.moveTo(-15, -59);
    c.lineTo(-24, -18);
    c.lineTo(0, -20);
    c.lineTo(23, -18);
    c.lineTo(14, -59);
    c.fill();
    c.strokeStyle = "#e0d9cc";
    c.beginPath();
    c.moveTo(0, -53);
    c.lineTo(0, -22);
    c.stroke();
  }
  c.strokeStyle = isSonya ? "#8a7d8d" : "#797d6c";
  c.lineWidth = 4;
  c.beginPath();
  c.moveTo(-13, -55);
  c.lineTo(16, -22);
  c.stroke();
  c.fillStyle = isSonya ? mix("#9d929f", "#a596b1", warm) : "#99917e";
  c.beginPath();
  c.roundRect(3, -35, 25, 24, 6);
  c.fill();
  c.strokeStyle = "#6c6470";
  c.lineWidth = 1;
  c.beginPath();
  c.moveTo(6, -26);
  c.lineTo(25, -26);
  c.stroke();
  c.translate(
    face * (isSonya && warm < 0.5 ? -3 : 1),
    -82 + (name === "Mina" ? -9 : 0),
  );
  c.rotate(sway + (isSonya ? (1 - warm) * -0.09 : 0));
  const petal = isSonya
    ? mix("#cec9c2", "#c9b4ca", warm)
    : name === "Tory"
      ? mix("#aca294", "#d99054", warm)
      : name === "Mina"
        ? mix("#b9b199", "#e8c86b", warm)
        : mix("#aaa3ae", "#a596bd", warm);
  const count = name === "Tory" ? 15 : isIris ? 6 : 10;
  for (let layer = name === "Tory" ? 1 : 0; layer >= 0; layer--) {
    for (let i = 0; i < count; i++) {
      c.save();
      c.rotate(
        (i * Math.PI * 2) / count + layer * 0.2 + Math.sin(t + i) * 0.015,
      );
      c.fillStyle = petal;
      c.strokeStyle = "rgba(74,66,57,.18)";
      c.lineWidth = 1;
      c.beginPath();
      c.ellipse(
        0,
        -27 - layer * 5,
        name === "Tory" ? 12 : 12.5,
        isIris ? 29 : 22,
        0,
        0,
        Math.PI * 2,
      );
      c.fill();
      c.stroke();
      c.restore();
    }
  }
  c.fillStyle = mix(
    "#c5bda9",
    name === "Tory" ? "#bd864e" : isIris ? "#dbcca8" : "#e3c77d",
    warm,
  );
  c.beginPath();
  c.ellipse(0, 0, 24, 23, 0, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = "#4d5049";
  const blink = Math.sin(t * 0.9 + x) > 0.996;
  for (const ex of [-8, 8]) {
    c.beginPath();
    c.ellipse(ex + face * 1.5, -1, 1.6, blink ? 0.6 : 2.4, 0, 0, Math.PI * 2);
    c.fill();
  }
  c.strokeStyle = "#68634f";
  c.lineWidth = 1.3;
  c.beginPath();
  c.moveTo(-4, 9);
  c.quadraticCurveTo(0, 10 + warm * 3, 4, 9);
  c.stroke();
  if (warm > 0.5) {
    c.fillStyle = "rgba(190,114,104,.18)";
    for (const ex of [-14, 14]) {
      c.beginPath();
      c.ellipse(ex, 6, 4, 2, 0, 0, Math.PI * 2);
      c.fill();
    }
  }
  c.restore();
  c.restore();
}
