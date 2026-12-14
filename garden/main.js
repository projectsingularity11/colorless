import { guide } from "./guide";
import "./style.css";
import * as T from "three";
import { cast } from "./actors";
import { art } from "./art";
import { shadow } from "./textures";
import { world, ground, limit, district, center } from "./world";
import { chapters, route } from "./story";
import { enabled, toggle, music, note } from "./music";
const $ = (s) => document.querySelector(s);
art();
const home = $("#home"),
  hud = $("#hud"),
  box = $("#overlay"),
  dialogue = $("#dialogue"),
  canvas = $("canvas");
const key = "undertone.letter.1",
  keys = new Set();
const clamp = T.MathUtils.clamp,
  { sin, cos, atan2, hypot, PI } = Math;
let state = "title",
  previous = "play",
  progress,
  land,
  actors,
  hero,
  shade,
  friend,
  friendShade;
let yaw = 0,
  tilt = 0.095,
  height = 0,
  vy = 0,
  air = 0,
  time = 0,
  last = 0,
  quality = 1,
  slow = 0;
let page = 0,
  answer = null,
  series = [],
  wrong = false,
  pick = 0,
  lock = false;
const active = () => route[progress?.step ?? 0];
const chapter = () => active()?.chapter ?? 5;
function save() {
  localStorage.setItem(key, JSON.stringify(progress));
}
function read() {
  try {
    const p = JSON.parse(localStorage.getItem(key));
    if (
      Number.isInteger(p.step) &&
      p.step >= 0 &&
      p.step <= route.length &&
      Array.isArray(p.memories)
    ) {
      const choices = route
        .slice(0, p.step)
        .flatMap((stop) => stop.pages.filter((page) => page.answers));
      if (
        p.memories.length === choices.length &&
        choices.every((page, i) =>
          page.answers.some((a) => a[2] === p.memories[i]),
        )
      )
        return p;
    }
  } catch {}
}
function buttons(parent, items) {
  parent.innerHTML = "";
  for (const [label, fn] of items) {
    const b = document.createElement("button");
    b.textContent = label;
    b.onclick = (e) => {
      e.stopPropagation();
      fn();
    };
    parent.append(b);
  }
}
function sound() {
  $("#sound").innerHTML = enabled ? "♫" : "♫̸";
  $("#sound").title = enabled ? "Mute" : "Sound on";
}
$("#sound").onclick = () => {
  toggle(chapter);
  sound();
};
function menu() {
  state = "title";
  home.hidden = false;
  canvas.hidden = box.hidden = hud.hidden = dialogue.hidden = true;
  document.exitPointerLock?.();
  keys.clear();
  const p = read();
  const items = [
    [
      "New story",
      () =>
        p
          ? panel(
              "Start over?",
              "This replaces the saved story on this browser.",
              [
                ["Start over", () => start()],
                ["Back", menu],
              ],
            )
          : start(),
    ],
    ["How to play", () => help(menu)],
    ["Credits", () => credits(menu)],
  ];
  if (p)
    items.unshift([
      p.step === route.length ? "Read the ending" : "Continue",
      () => start(p),
    ]);
  buttons($("nav"), items);
  sound();
}
function panel(title, copy, items) {
  box.hidden = false;
  box.innerHTML =
    "<article><h2>" + title + "</h2>" + copy + "<footer></footer></article>";
  buttons($("footer"), items);
}
function help(back) {
  panel(
    "How to play",
    "<p><kbd>W A S D</kbd> Move &nbsp; <kbd>Shift</kbd> Run &nbsp; <kbd>Space</kbd> Jump</p><p>Press <kbd>F</kbd> to send a folded letter ahead and turn toward your next stop. Run along its gold trail and jump for one longer stride.</p><p>Move your mouse to look around. Arrow keys also turn the camera.</p><p><kbd>E</kbd> Talk or read &nbsp; <kbd>1–4</kbd> Choose &nbsp; <kbd>Esc</kbd> Pause and open your satchel.</p><p>Your story saves after each stop on this browser.</p>",
    [["Back", back]],
  );
}
function credits(back) {
  panel(
    "Blooms for Glooms",
    "<p>A HOSA mental health promotion project from Klein High School. Original concept by Lynn Gameson and Assirem Benseddik.</p><p>Sonya and friends are based on the team’s flower designs. Made with Blender, Three.js, Web Audio and AI-assisted artwork and development.</p><p>Undertone is a fictional story about hiding feelings. If that feels familiar, a school counselor or another trusted adult can help you find support.</p>",
    [["Back", back]],
  );
}
function pause() {
  if (!["play", "talk"].includes(state)) return;
  previous = state;
  state = "pause";
  keys.clear();
  document.exitPointerLock?.();
  hud.hidden = dialogue.hidden = true;
  pausePage();
}
function pausePage() {
  const c = chapter();
  panel(
    "Sonya’s satchel",
    "<small>" +
      chapters[c].title +
      " · " +
      (progress.step + 1) +
      " / " +
      route.length +
      "</small><p>" +
      active().label +
      '</p><section class="inventory">' +
      chapters
        .map(
          (a, i) =>
            '<span class="' +
            (i < c ? "found" : "") +
            '">' +
            (i < c ? a.item : "?") +
            "</span>",
        )
        .join("") +
      "</section><p>" +
      (progress.memories.length
        ? "“" + progress.memories.at(-1) + "”"
        : "A plum stone rattles in the lining.") +
      "</p>",
    [
      ["Resume", resume],
      ["Controls", () => help(pausePage)],
      [
        enabled ? "Mute" : "Sound on",
        () => {
          toggle(chapter);
          pausePage();
        },
      ],
      [
        "Return to path",
        () => {
          previous = "play";
          progress = read();
          restore();
          resume();
        },
      ],
      ["Title screen", menu],
    ],
  );
}
function capture() {
  if (document.pointerLockElement || !canvas.requestPointerLock) return;
  try {
    canvas.requestPointerLock()?.catch(() => {});
  } catch {}
}
function resume() {
  state = previous;
  box.hidden = true;
  hud.hidden = state !== "play";
  dialogue.hidden = state !== "talk";
  capture();
}
function end() {
  state = "end";
  document.exitPointerLock?.();
  dialogue.hidden = hud.hidden = true;
  panel(
    "The next morning",
    "<p>Dear Mina,</p><p>" +
      progress.memories[6] +
      ' I still feel awful about the list. I’m glad we went up there.</p><p>Meet me by the shop at lunch? I want to tell you about the beetle.</p><p class="signed">Love, Sonya</p><hr><p>Emotional masking can mean hiding how you feel to avoid judgment or rejection. You can choose how much to share. Even “Can you sit with me?” is a way to start.</p>',
    [
      ["Credits", () => credits(end)],
      ["Title screen", menu],
    ],
  );
}
const renderer = new T.WebGLRenderer({ canvas, antialias: true });
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFShadowMap;
const camera = new T.PerspectiveCamera(55, 1, 0.045, 420),
  scene = new T.Scene();
const model = cast(),
  showLetter = guide(scene);
let vx = 0,
  vz = 0,
  phase = 0,
  lean = 0,
  landing = 0,
  send = false,
  look = false,
  followY = 0;
const aim = new T.Vector3(),
  eye = new T.Vector3(),
  focus = new T.Vector3();
let snap = true,
  draftUntil = -1,
  nextDraft = 0;

function resize() {
  renderer.setPixelRatio(
    Math.min(devicePixelRatio, 1.35, 1450 / innerWidth) * quality,
  );
  renderer.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
}
resize();
onresize = resize;
async function start(p) {
  state = "loading";
  progress = p || { step: 0, memories: [] };
  box.hidden = true;
  home.hidden = true;
  music(chapter);
  if (progress.step === route.length) {
    end();
    return;
  }
  capture();
  try {
    if (!land) {
      actors = await model;
      hero = actors[0];
      shade = shadow();
      friendShade = shadow();
      scene.add(hero.actor, shade, friendShade);
      land = world(scene, chapters);
    }
    canvas.hidden = hud.hidden = false;
    state = "play";
    restore();
    save();
    last = 0;
  } catch (e) {
    console.error(e);
    panel(
      "Couldn’t load the garden",
      "Reload to retry. Your saved story is safe.",
      [["Reload", () => location.reload()]],
    );
  }
}
function restore() {
  const p = hero.actor.position,
    prior = route[progress.step - 1];
  p.set(prior?.x ?? 0, 0, (prior?.z ?? 36) + 3);
  p.y = ground(p.x, p.z);
  height = vy = vx = vz = air = landing = lean = 0;
  draftUntil = -1;
  nextDraft = 0;
  tilt = 0.085;
  snap = true;
  look = false;
  keys.clear();
  answer = null;
  updateGoal();
  face();
  hero.actor.rotation.y = PI - yaw;
}
function updateGoal() {
  const c = chapter(),
    a = chapters[c],
    spot = a.stops.find((s) => s.kind === "friend");
  if (friend) scene.remove(friend.actor);
  friend = actors[c === 5 ? 1 : c + 1];
  scene.add(friend.actor);
  friend.actor.position.set(spot.x, ground(spot.x, spot.z), spot.z);
  if (c === 5 && active().kind === "bell") {
    const { x, z } = active();
    friend.actor.position.set(x - 1.48, ground(x - 1.48, z + 1.12), z + 1.12);
  }
  $("aside").textContent = active().label;
  $("aside")
    .getAnimations()
    .forEach((a) => a.cancel());
  $("aside").animate(
    [
      { opacity: 0 },
      { offset: 0.12, opacity: 1 },
      { offset: 0.76, opacity: 1 },
      { opacity: 0 },
    ],
    { duration: 4800 },
  );
  send = true;
}
function distance() {
  const p = hero.actor.position;
  return hypot(p.x - active().x, p.z - active().z);
}
function destination() {
  const p = hero.actor.position,
    t = active(),
    i = district(p.z);
  if (i !== t.chapter || Math.abs(p.z - center(i)) > 54) {
    const s = Math.sign(t.z - p.z);
    const z = center(i) + s * 54;
    if (Math.abs(p.z - center(i)) <= 54 && Math.abs(p.z - z) > 4)
      return { x: 0, z };
    return { x: 0, z: p.z + s * 12 };
  }
  return t;
}
function bearing() {
  const t = destination(),
    p = hero.actor.position;
  return atan2(t.x - p.x, p.z - t.z);
}
function face() {
  yaw = bearing();
  tilt = 0.095;
}
function resolve(s) {
  return s.startsWith("~") ? progress.memories[+s.slice(1)] : s;
}
function current() {
  const line = answer ?? active().pages[page];
  if (typeof line === "string" && line.startsWith("~"))
    return (line === "~5" ? "" : "-") + resolve(line);
  return line;
}
function talk() {
  if (distance() > 3.8 || height > 0.1) return;
  vx = vz = 0;
  look = false;
  keys.clear();
  state = "talk";
  page = 0;
  answer = null;
  pick = 0;
  series = [];
  wrong = false;
  hud.hidden = true;
  dialogue.hidden = false;
  drawPage();
}
function drawPage() {
  let line = current();
  if (typeof line === "string") {
    line = resolve(line);
    const prefix = line[0],
      speaker = { "-": "Sonya · to myself", ">": "Sonya", "@": "Castle post" }[
        prefix
      ];
    dialogue.innerHTML =
      "<label>" +
      (speaker || chapters[chapter()].friend) +
      "</label><div>" +
      (speaker ? line.slice(1) : line) +
      "</div><small>E &nbsp; Continue &nbsp; ▸</small>";
  } else {
    const labels = line.answers?.map((a) => resolve(a[0])) ?? line.labels;
    dialogue.innerHTML =
      "<label>" +
      line.prompt +
      "</label>" +
      (line.hint ? "<div>" + line.hint + "</div>" : "") +
      "<section>" +
      labels
        .map(
          (s, i) =>
            '<button class="' +
            (pick === i ? "chosen" : "") +
            '">' +
            (i + 1) +
            " &nbsp; " +
            s +
            "</button>",
        )
        .join("") +
      "</section><small>" +
      (line.order
        ? (wrong ? "Try again &nbsp; · &nbsp; " : "") +
          series.length +
          " / " +
          line.order.length +
          " &nbsp; · &nbsp; "
        : "") +
      "Number keys or arrows + E</small>";
  }
}
function advance(i = pick) {
  if (state !== "talk") return;
  const line = current();
  if (line.answers) {
    const result = line.answers[i];
    if (!result) return;
    progress.memories.push(result[2]);
    answer = result[1];
    note(12);
    drawPage();
    return;
  }
  if (line.order) {
    if (i >= line.labels.length) return;
    wrong = line.order[series.length] !== i;
    if (wrong) {
      series = [];
      note(-4);
    } else {
      series.push(i);
      note(7 + i * 3);
    }
    if (series.length !== line.order.length) {
      drawPage();
      return;
    }
  }
  answer = null;
  series = [];
  wrong = false;
  pick = 0;
  page++;
  if (current() !== undefined) {
    drawPage();
    return;
  }
  if (active().kind === "bell")
    [0, 7, 12, 16].forEach((n, i) => note(n, 3, i * 0.21, 0.13));
  else note(12, 1);
  progress.step++;
  save();
  if (!active()) {
    end();
    return;
  }
  state = "play";
  dialogue.hidden = true;
  hud.hidden = false;
  keys.clear();
  updateGoal();
  look = true;
}
document.addEventListener("pointerlockchange", () => {
  if (!document.pointerLockElement && lock) pause();
  lock = !!document.pointerLockElement;
});
onblur = () => {
  keys.clear();
  pause();
};
onmousemove = (e) => {
  if (state !== "play" || (!lock && Math.abs(e.movementX) > 100)) return;
  if (Math.abs(e.movementX) > 2) look = false;
  yaw += e.movementX * 0.0026;
  tilt = clamp(tilt + e.movementY * 0.002, -0.25, 0.82);
};
onclick = (e) => {
  if (state === "play") {
    if (!lock) capture();
    else talk();
  } else if (state === "talk") {
    const buttons = [...dialogue.querySelectorAll("button")];
    if (!buttons.length) advance();
    else if (buttons.includes(e.target)) advance(buttons.indexOf(e.target));
  }
};
onkeydown = (e) => {
  const k = e.code;
  if (k === "Escape") {
    if (state === "pause") resume();
    else if (state === "title") menu();
    else pause();
    return;
  }
  if (
    state === "title" &&
    k === "Enter" &&
    document.activeElement === document.body
  ) {
    (box.hidden ? $("nav button") : $("footer button"))?.click();
    return;
  }
  if (!["play", "talk"].includes(state)) return;
  e.preventDefault();
  if (e.repeat) return;
  keys.add(k);
  if (state === "talk") {
    if (["Enter", "KeyE", "Space"].includes(k)) advance();
    else if (/^Digit[1-4]$/.test(k) && typeof current() !== "string")
      advance(+k.slice(-1) - 1);
    else if (k.startsWith("Arrow") && typeof current() !== "string") {
      const n = (current().answers || current().labels).length;
      pick = (pick + n + (["ArrowLeft", "ArrowUp"].includes(k) ? -1 : 1)) % n;
      drawPage();
    }
    return;
  }
  if (k === "KeyF") {
    look = true;
    send = true;
    note(16);
    note(19, 0.65, 0.12);
  }
  if (k === "KeyE" || k === "Enter") talk();
  if (k === "Space" && !height) {
    // Catch the paper guide’s wake only on a grounded, aligned run.
    // Preserve the jump height and let normal air resistance dissipate the impulse.
    const speed = hypot(vx, vz);
    if (
      time < draftUntil &&
      time >= nextDraft &&
      speed > 4.8 &&
      (vx * sin(bearing()) - vz * cos(bearing())) / speed > 0.86
    ) {
      draftUntil = -1;
      nextDraft = time + 4;
      vx *= 2.1;
      vz *= 2.1;
      note(16, 0.48, 0.075);
      note(21, 0.42, 0.15);
    }
    vy = 7.3;
    height = 0.01;
    note(9, 0.31);
  }
};
onkeyup = (e) => keys.delete(e.code);
function move(dt) {
  const p = hero.actor.position,
    down = (k) => +keys.has(k);
  yaw += (down("ArrowRight") - down("ArrowLeft")) * dt * 2.2;
  tilt = clamp(tilt + (down("ArrowDown") - down("ArrowUp")) * dt, -0.25, 0.82);
  const forward = down("KeyW") - down("KeyS"),
    lateral = down("KeyD") - down("KeyA");
  if (look) {
    const turn = bearing() - yaw;
    yaw += atan2(sin(turn), cos(turn)) * (1 - Math.exp(-dt * 8));
    if (cos(turn) > 0.999 || down("ArrowLeft") || down("ArrowRight"))
      look = false;
  }
  const pace =
    (down("ShiftLeft") || down("ShiftRight") ? 5.95 : 3.15) /
    Math.max(1, hypot(forward, lateral));
  const spring =
    1 - Math.exp(-dt * (height ? 5 : forward || lateral ? 10 : 14));
  vx += ((sin(yaw) * forward + cos(yaw) * lateral) * pace - vx) * spring;
  vz += ((-cos(yaw) * forward + sin(yaw) * lateral) * pace - vz) * spring;
  const dx = vx * dt,
    dz = vz * dt;
  const speed = hypot(vx, vz);
  const diff = atan2(dx, dz) - hero.actor.rotation.y;
  const turn = speed > 0.14 ? atan2(sin(diff), cos(diff)) : 0;
  hero.actor.rotation.y += turn * (1 - Math.exp(-dt * 12));
  lean += (clamp(turn, -1, 1) - lean) * (1 - Math.exp(-dt * 8));
  let x = p.x + dx,
    z = clamp(p.z + dz, -798, 47);
  for (const [a, b, r] of land.blocks) {
    const len = hypot(a - x, b - z);
    if (len < r && len > 0) {
      x = a + ((x - a) * r) / len;
      z = b + ((z - b) * r) / len;
    }
  }
  x = clamp(x, -limit(z), limit(z));
  vy -= 19 * dt;
  const was = height;
  height = Math.max(0, height + vy * dt);
  if (!height) {
    if (was) landing = 1;
    vy = 0;
  }
  landing *= Math.exp(-dt * 10);
  air += (Math.min(1, height * 3) - air) * (1 - Math.exp(-dt * 16));
  const travel = hypot(x - p.x, z - p.z);
  p.set(x, ground(x, z) + height, z);
  const old = phase;
  phase += travel * ((Math.PI * 2) / (1.82 + 0.21 * speed)) * (1 - air);
  if (Math.floor(old / PI) !== Math.floor(phase / PI) && !height)
    note(-21 + (phase % 3), 0.107, 0, 0.024);
  hero.animate(
    time,
    Math.min(speed, travel / dt),
    false,
    air,
    false,
    phase,
    lean,
    landing,
  );
}
function blob(m, p) {
  const y = ground(p.x, p.z);
  m.position.set(p.x, y + 0.045, p.z);
  m.rotation.set(
    -PI / 2 - Math.atan((ground(p.x, p.z + 0.1) - y) * 10),
    Math.atan((ground(p.x + 0.1, p.z) - y) * 10),
    0,
  );
}
function follow(dt) {
  const p = hero.actor.position,
    f = friend.actor.position,
    t = active();
  const nearby = distance() <= 3.8;
  friend.actor.rotation.y = atan2(p.x - f.x, p.z - f.z);
  const speaking = state === "talk";
  friend.animate(
    time,
    0,
    speaking && typeof current() === "string" && !/^[-@>]/.test(current()),
  );
  blob(shade, p);
  blob(friendShade, f);
  if (speaking) {
    const q = new T.Vector3(t.x, ground(t.x, t.z), t.z);
    const v = q.clone().sub(p);
    v.y = 0;
    v.normalize();
    hero.actor.rotation.y = atan2(v.x, v.z);
    const line = current();
    hero.animate(
      time,
      0,
      typeof line === "string" && line.startsWith(">"),
      false,
      typeof line === "string" && line.startsWith("-"),
    );
    const mid = p.clone().lerp(q, 0.5);
    eye
      .copy(mid)
      .add(
        new T.Vector3(-v.z * 4.52 - v.x * 1.5, 2.08, v.x * 4.52 - v.z * 1.5),
      );
    aim.set(mid.x, mid.y + 1.025, mid.z);
  } else {
    const r = 6.35 * cos(tilt);
    const level = p.y - 0.61 * height;
    followY = snap
      ? level
      : followY + (level - followY) * (1 - Math.exp(-dt * 10));
    eye.set(
      p.x - sin(yaw) * r,
      followY + 2.62 + 6.35 * sin(tilt),
      p.z + cos(yaw) * r,
    );
    eye.y = Math.max(eye.y, ground(eye.x, eye.z) + 0.54);
    aim.set(p.x, followY + 2.62, p.z);
    const dest = destination(),
      v = new T.Vector3(dest.x, ground(dest.x, dest.z) + 3.26, dest.z).project(
        camera,
      );
    const m = $("#marker"),
      delta = bearing() - yaw;
    m.hidden = nearby;
    const side = cos(delta) < 0 ? Math.sign(sin(delta)) : v.x;
    m.style.left = clamp(50 + side * 50, 6, 94) + "%";
    m.style.top = clamp(50 - (cos(delta) < 0 ? 0 : v.y * 50), 18, 75) + "%";
    m.textContent = Math.abs(side) > 0.9 ? (side < 0 ? "‹" : "›") : "◇";
    $("#prompt").textContent = nearby
      ? height > 0.1
        ? "Land to interact"
        : "E   " + t.label
      : "";
  }
  const ease = snap ? 1 : 1 - Math.exp(-dt * (speaking ? 6 : 15));
  camera.position.lerp(eye, ease);
  focus.lerp(aim, ease);
  camera.lookAt(focus);
  camera.updateMatrixWorld();
  snap = false;
  if (send) draftUntil = time + 4;
  showLetter(time, p, destination(), !speaking, send);
  send = false;
  land.update(time, camera, p, chapter());
  renderer.render(scene, camera);
}
function frame(now) {
  if (!["play", "talk"].includes(state)) return;
  const dt = Math.min(0.08, (now - last) / 1000 || 0.016);
  if (last && now - last > 35) slow++;
  else slow = Math.max(0, slow - 1);
  if (slow > 22 && quality > 0.6) {
    quality *= 0.8;
    resize();
    slow = 0;
  }
  last = now;
  time += dt;
  if (state === "play") move(dt);
  follow(dt);
}
menu();
renderer.setAnimationLoop(frame);
