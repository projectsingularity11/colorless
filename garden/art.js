import { theatre } from "./theatre";
// Cut paper theatre. Coordinates in a 1600 x 900 spread.
let seed = 921;
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const repeat = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join("");
const path = (d, c, other = "") => `<path d="${d}" fill="${c}" ${other}/>`;
const ink = "#1c2546";
export function flower(color, face) {
  return (
    repeat(
      8,
      (i) =>
        `<ellipse cy="-13" rx="8" ry="12" transform="rotate(${45 * i})" fill="${color}"/>`,
    ) +
    `<circle r="15" fill="${face}"/>` +
    [-6, 6]
      .map(
        (x) =>
          `<circle cx="${x}" cy="-2" r="5.4" fill="white"/><ellipse cx="${x + 1.6}" cy="-3" rx="3" ry="4" fill="${ink}"/>`,
      )
      .join("") +
    path(
      "M-2 4Q0 10 3 4",
      "none",
      'stroke="#222" stroke-width="1.6" stroke-linecap="round"',
    )
  );
}
export function art() {
  diorama();
  document.querySelector("#logo").innerHTML = flower("#ffab17", "#ffe178");
  document.querySelector("h1").innerHTML = [..."Undertone"]
    .map(
      (c, i) =>
        `<b style="--i:${i};--a:${[-8, 4, -3, 5, -7, 3, -4, 5, -5][i]}deg">${c}</b>`,
    )
    .join("");
  document.querySelector("#leaves").innerHTML = repeat(
    26,
    (i) =>
      `<i style="top:${rand() * 95}%;animation-delay:-${rand() * 19}s;animation-duration:${9 + rand() * 12}s"></i>`,
  );
  const can = document.createElement("canvas");
  can.width = can.height = 240;
  const ctx = can.getContext("2d"),
    pixels = ctx.createImageData(240, 240);
  for (let i = 0; i < pixels.data.length; i += 4) {
    pixels.data[i] = pixels.data[i + 1] = pixels.data[i + 2] = rand() * 255;
    pixels.data[i + 3] = 255;
  }
  ctx.putImageData(pixels, 0, 0);
  document.body.style.setProperty("--grain", `url(${can.toDataURL()})`);
}
function diorama() {
  const petals = repeat(
    12,
    (j) =>
      `<ellipse rx="3.1" ry="8.2" cy="-10" transform="rotate(${j * 30})" fill="#f7725c"/>`,
  );
  const sprig = (
    x,
    y,
    size,
    angle,
    col,
  ) => `<g transform="translate(${x} ${y}) rotate(${angle}) scale(${size})">
 <path d="M0 0 Q-12 90 42 216" fill="none" stroke="#36574a" stroke-width="4"/>
 ${repeat(6, (j) => `<g transform="translate(${j * j * 0.68} ${j * 22 + 38}) rotate(${j % 2 ? 46 : -52}) scale(${0.51 + j * 0.06})"><path d="M0 0Q-65 -25 0 -113Q46 -53 0 0" fill="${j % 2 ? "#185647" : "#326854"}"/><path d="M0 0Q-65 -25 0 -113Q-13 -57 0 0" fill="#99bc57" opacity=".58"/></g>`)}
 ${repeat(9, (j) => `<g transform="rotate(${j * 40})"><path d="M0 0C-34 -49 -12 -63 4 -58Q33 -59 0 0" fill="${col}"/><path d="M0 0C-34 -49 -12 -63 4 -58Q-7 -42 0 0" fill="#ffefa3" opacity=".24"/></g>`)}
 <circle r="21" fill="#6b322f"/>${repeat(21, (j) => `<circle r="1.9" cx="${15 * Math.sin(j * 3)}" cy="${15 * Math.cos(j * 3)}" fill="#ffab28"/>`)}
 </g>`;
  const herbs = (cls) =>
    `<svg class="herb ${cls}" viewBox="0 0 440 330">${sprig(213, 94, 0.78, -33, "#ffba17") + sprig(336, 89, 1.06, 17, "#eb4851") + sprig(92, 201, 0.96, -36, "#fff2bc") + sprig(240, 211, 1.44, -20, "#ef4b37")}</svg>`;
  document.querySelector(".art").innerHTML = `
${theatre()}<svg class="flight" viewBox="0 0 600 600" preserveAspectRatio="none">
 <path d="M660 520 C480 516 340 377 464 362 S509 529 433 416 Q370 313 352 267" fill="none" stroke="#fff3ce" stroke-width="3"/>
</svg>
<button id="mail" aria-label="Open Mina’s letter" title="Open Mina’s letter"><span class="fold" aria-hidden="true"><i></i></span><span class="stamp" aria-hidden="true"><svg viewBox="-24 -24 48 48">${petals}<circle r="7" fill="#f78964"/></svg></span></button>
${herbs("") + herbs("near")}`;
  const stage = document.querySelector(".art"),
    day = document.querySelector("#day");
  day.onclick = () =>
    day.setAttribute("aria-pressed", String(stage.classList.toggle("evening")));
  document.querySelector("#home").onpointermove = (e) => {
    stage.style.setProperty(
      "--east",
      (e.clientX / innerWidth - 0.5) * 17 + "px",
    );
    stage.style.setProperty(
      "--lift",
      (e.clientY / innerHeight - 0.5) * 9 + "px",
    );
  };
  stage
    .querySelectorAll(".herb")
    .forEach(
      (el) =>
        (el.onclick = () =>
          !matchMedia("(prefers-reduced-motion: reduce)").matches &&
          el.animate(
            [
              { scale: "1" },
              { scale: "1.09", rotate: "-6deg" },
              { scale: "1" },
            ],
            { duration: 700 },
          )),
    );
}
