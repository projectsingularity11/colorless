import "./style.css";
import { art } from "./art";
import { chapters, route } from "./story";
import { enabled, toggle, music, note, motif } from "./music";
const $ = (s) => document.querySelector(s);
art();
const home = $("#home"),
  hud = $("#hud"),
  box = $("#overlay"),
  dialogue = $("#dialogue"),
  canvas = $("canvas"),
  marker = $("#marker"),
  prompt = $("#prompt");
const key = "undertone.letter.1",
  keys = new Set();
const clamp = (value, min, max) => Math.max(min, Math.min(max, value)),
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
  try {
    localStorage.setItem(key, JSON.stringify(progress));
  } catch {}
}
function read() {
  try {
    const p = JSON.parse(localStorage.getItem(key));
    if (
      p &&
      (!Array.isArray(p.buds) ||
        !p.buds.every((n) => Number.isInteger(n) && n >= 0 && n < 18))
    )
      p.buds = [];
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
    if (["New story", "Continue"].includes(label)) {
      const warm = () => loadEngine().catch(() => {});
      b.addEventListener("pointerenter", warm, { once: true });
      b.addEventListener("focus", warm, { once: true });
    }
  }
}
function sound() {
  $("#sound").innerHTML = enabled ? "♫" : "♫̸";
  $("#sound").title = enabled ? "Mute" : "Sound on";
}
$("#sound").onclick = () => {
  toggle();
  sound();
};
$("#mail").onclick = () => {
  music();
  panel(
    "For Sonya",
    '<p>I’ll meet you under the flags. Bring your choir letter. We can open them at the same time.</p><p>I know I said I’d wait. I can see the blue paper through mine and I’m sitting on my hands.</p><p class="signed">Mina</p>',
    [["Fold it back up", menu]],
  );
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
    '<article aria-labelledby="panel-title"><h2 id="panel-title">' +
    title +
    "</h2>" +
    copy +
    "<footer></footer></article>";
  buttons($("footer"), items);
}
function help(back) {
  panel(
    "How to play",
    "<p><kbd>W A S D</kbd> Move &nbsp; <kbd>Shift</kbd> Run &nbsp; <kbd>Space</kbd> Jump</p><p>Press <kbd>F</kbd> to send a folded letter ahead and turn toward your next stop. Press <kbd>Q</kbd> to twirl. Spin near a silver bud to open it and collect its melody.</p><p>Move your mouse to look around. Arrow keys also turn the camera.</p><p><kbd>E</kbd> Talk or read &nbsp; <kbd>1–4</kbd> Choose &nbsp; <kbd>Esc</kbd> Pause and open your satchel.</p><p>Your story saves after each stop on this browser.</p>",
    [["Back", back]],
  );
}
function credits(back) {
  panel(
    "Blooms for Glooms",
    "<p>A HOSA mental health promotion project from Klein High School. Original concept by Lynn Gameson and Assirem Benseddik.</p><p>Sonya and friends are based on the team’s flower designs. Made with Blender, Three.js and EZ Tree, with AI-assisted artwork and development. Original chamber score: The Water Between Us. Orchestral samples from Versilian Studios Community Edition (CC0). Silver-bud chime rendered with FluidSynth and TimGM6mb.</p><p>Undertone is a fictional story about hiding feelings. If that feels familiar, a school counselor or another trusted adult can help you find support.</p>",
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
function musicBox() {
  const collected = progress.buds || [];
  panel(
    "Silver buds",
    "<p>Press Q beside a silver bud to open it. Each garden holds three melodies.</p><div class='buds'></div>",
    [["Back", pausePage]],
  );
  const list = $(".buds");
  chapters.forEach((item, i) => {
    const row = document.createElement("div");
    const title = document.createElement("span");
    title.textContent = item.title;
    row.append(title);
    for (let j = 0; j < 3; j++) {
      const id = i * 3 + j,
        b = document.createElement("button");
      b.disabled = !collected.includes(id);
      b.textContent = b.disabled ? "·" : "♫";
      b.setAttribute("aria-label", item.title + " melody " + (j + 1));
      b.onclick = () => {
        if (!enabled) toggle();
        motif(id);
      };
      row.append(b);
    }
    list.append(row);
  });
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
      " · Melodies " +
      (progress.buds?.length || 0) +
      "/18" +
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
      ["Silver buds", musicBox],
      ["Controls", () => help(pausePage)],
      [
        enabled ? "Mute" : "Sound on",
        () => {
          toggle();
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
let renderer,
  camera,
  scene,
  showLetter,
  aim,
  eye,
  focus,
  viewPoint,
  boom,
  T,
  cast,
  shadow,
  world,
  ground,
  solveWalk,
  clearSight,
  visibleGround,
  district,
  center;
let engine;
function loadEngine() {
  return (engine ||= import("./engine").catch((error) => {
    engine = undefined;
    throw error;
  }));
}
function initializeRenderer() {
  if (renderer) return;
  camera = new T.PerspectiveCamera(65, 1, 0.135, 600);
  scene = new T.Scene();
  showLetter = createGuide(scene);
  [aim, eye, focus, viewPoint, boom] = Array.from(
    { length: 5 },
    () => new T.Vector3(),
  );
  renderer = new T.WebGLRenderer({ canvas, antialias: true });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  resize();
  renderer.setAnimationLoop(frame);
}
let createGuide;
let vx = 0,
  vz = 0,
  phase = 0,
  lean = 0,
  landing = 0,
  send = false,
  look = false,
  followY = 0;
let snap = true,
  twirl = -10,
  spin = 0;

function resize() {
  if (!renderer) return;
  renderer.setPixelRatio(
    Math.min(
      devicePixelRatio,
      1.35,
      Math.sqrt(1_290_000 / (innerWidth * innerHeight)),
    ) * quality,
  );
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
}
onresize = resize;
async function start(p) {
  state = "loading";
  progress = p || { step: 0, memories: [] };
  music();
  home.hidden = false;
  if (progress.step === route.length) {
    home.hidden = true;
    end();
    return;
  }
  capture();
  panel(
    "Opening the letter",
    '<p role="status">Getting the garden ready…</p>',
    [],
  );
  try {
    if (!land) {
      ({
        T,
        cast,
        shadow,
        world,
        ground,
        walk: solveWalk,
        clearSight,
        visibleGround,
        district,
        center,
        guide: createGuide,
      } = await loadEngine());
      initializeRenderer();
      actors = await cast();
      hero = actors[0];
      shade = shadow();
      friendShade = shadow();
      scene.add(hero.actor, shade, friendShade);
      land = world(scene, chapters);
    }
    home.hidden = box.hidden = true;
    canvas.hidden = hud.hidden = false;
    state = "play";
    restore();
    save();
    last = 0;
  } catch (e) {
    console.error(e);
    document.exitPointerLock?.();
    panel(
      "Couldn’t load the garden",
      "Your saved story is still here. Try a browser with WebGL 2 and hardware acceleration enabled.",
      [["Back to title", menu]],
    );
  }
}
function restore() {
  const p = hero.actor.position,
    prior = route[progress.step - 1];
  p.set(prior?.x ?? 0, 0, (prior?.z ?? 36) + 3);
  p.y = ground(p.x, p.z);
  height = vy = vx = vz = air = landing = lean = 0;
  twirl = -10;
  spin = 0;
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
  gradeScene();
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
  spin = 0;
  twirl = -10;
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
  if (k === "KeyQ" && time - twirl > 1.1 && !height) {
    twirl = time;
    const found = land.bloom(hero.actor.position, time, (progress.buds ||= []));
    if (found) save();
    if (found) motif(progress.buds.at(-1));
    else note(12, 0.88);
  }
  if (k === "Space" && !height) {
    vy = 7.3;
    height = 0.01;
    note(9, 0.31);
  }
};
onkeyup = (e) => keys.delete(e.code);
function move(dt) {
  hero.actor.rotation.y -= spin;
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
    (down("ShiftLeft") || down("ShiftRight") ? 9.7 : 6.15) /
    Math.max(1, hypot(forward, lateral));
  const spring =
    1 - Math.exp(-dt * (height ? 5 : forward || lateral ? 10 : 14));
  vx += ((sin(yaw) * forward + cos(yaw) * lateral) * pace - vx) * spring;
  vz += ((-cos(yaw) * forward + sin(yaw) * lateral) * pace - vz) * spring;
  const dx = vx * dt,
    dz = vz * dt;
  const { x, z } = solveWalk(
    p.x,
    p.z,
    dx,
    dz,
    height,
    land.blocks,
    friend.actor.position,
  );
  const mx = x - p.x,
    mz = z - p.z,
    travel = hypot(mx, mz);
  const speed = hypot(vx, vz);
  if (Math.abs(travel - hypot(dx, dz)) > 0.002) {
    // Drop the rejected velocity so the next input can steer off the edge.
    vx = mx / dt;
    vz = mz / dt;
  }
  const diff = atan2(mx, mz) - hero.actor.rotation.y;
  const turn = travel / dt > 0.14 ? atan2(sin(diff), cos(diff)) : 0;
  hero.actor.rotation.y += turn * (1 - Math.exp(-dt * 12));
  lean += (clamp(turn, -1, 1) - lean) * (1 - Math.exp(-dt * 5.6));
  const spinTime = (time - twirl) / 0.72;
  spin = spinTime >= 1 ? 0 : 2 * PI * T.MathUtils.smoothstep(spinTime, 0, 1);
  hero.actor.rotation.y += spin;
  vy -= 19 * dt;
  const was = height;
  height = Math.max(0, height + vy * dt);
  if (!height) {
    if (was) landing = 1;
    vy = 0;
  }
  landing *= Math.exp(-dt * 10);
  air += (Math.min(1, height * 3) - air) * (1 - Math.exp(-dt * 16));
  p.set(x, ground(x, z) + height, z);

  const old = phase;
  phase += travel * ((Math.PI * 2) / (2.04 + 0.195 * speed)) * (1 - air);
  if (Math.floor(old / PI) !== Math.floor(phase / PI) && !height)
    land.step(p, phase, hero.actor.rotation.y, time);
  hero.animate(
    time,
    Math.min(speed, travel / dt),
    false,
    air,
    false,
    phase,
    lean,
    landing,
    Math.sin(spin * 0.5),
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
  if (speaking) friend.actor.rotation.y += 0.34;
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
    hero.actor.rotation.y = atan2(v.x, v.z) - 0.38;
    const line = current();
    hero.animate(
      time,
      0,
      typeof line === "string" && line.startsWith(">"),
      false,
      typeof line === "string" && line.startsWith("-"),
    );
    const inner = typeof line === "string" && /^[->]/.test(line);
    const mid = p.clone().lerp(q, inner ? 0.36 : 0.58);
    const offset = inner ? 1.08 : -1.07;
    const range = 3.45 + 0.19 * distance();
    eye
      .copy(mid)
      .add(
        new T.Vector3(
          -v.z * range + v.x * offset,
          1.88,
          v.x * range + v.z * offset,
        ),
      );
    aim.set(mid.x, mid.y + 1.16, mid.z);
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
    eye.y = Math.max(eye.y, visibleGround(eye.x, eye.z) + 0.54);
    aim.set(p.x, followY + 2.62, p.z);
    const dest = destination(),
      v = viewPoint
        .set(dest.x, ground(dest.x, dest.z) + 3.26, dest.z)
        .project(camera),
      delta = atan2(dest.x - p.x, p.z - dest.z) - yaw,
      behind = cos(delta) < 0;
    marker.hidden = nearby;
    const side = behind ? Math.sign(sin(delta)) : v.x;
    marker.style.left = clamp(50 + side * 50, 6, 94) + "%";
    marker.style.top = clamp(50 - (behind ? 0 : v.y * 50), 18, 75) + "%";
    const glyph = Math.abs(side) > 0.9 ? (side < 0 ? "‹" : "›") : "◇";
    if (marker.textContent !== glyph) marker.textContent = glyph;
    const hint =
      !nearby && land.nearBud(p, progress.buds || [])
        ? "Q   Open the bud"
        : nearby
          ? height > 0.1
            ? "Land to interact"
            : "E   " + t.label
          : "";
    if (prompt.textContent !== hint) prompt.textContent = hint;
  }
  // Contract the boom before it passes through a solid prop.
  boom.copy(eye).sub(aim);
  const length = boom.length();
  boom.normalize();
  let room = length;
  for (const [x, z, r, h] of land.blocks) {
    if (
      speaking ||
      h !== undefined ||
      Math.abs(aim.x - x) > length + r ||
      Math.abs(aim.z - z) > length + r
    )
      continue;
    const u = x - aim.x,
      w = z - aim.z;
    const along =
      (u * boom.x + w * boom.z) / Math.max(0.01, boom.x ** 2 + boom.z ** 2);
    if (along <= 0 || along > room + r) continue;
    const across = hypot(u - along * boom.x, w - along * boom.z);
    if (across < r && hypot(u, w) > r + 0.03)
      room = Math.min(
        room,
        Math.max(1.8, along - Math.sqrt(r * r - across * across)),
      );
  }
  if (room < length) {
    eye.copy(aim).addScaledVector(boom, room);
    eye.y += Math.min(0.32, 0.12 * (length - room));
  }
  eye.lerp(aim, 1 - clearSight(aim, eye));
  const ease = snap ? 1 : 1 - Math.exp(-dt * (speaking ? 6 : 15));
  camera.position.lerp(eye, ease);
  focus.lerp(aim, ease);
  // A damped move spans different terrain than its target boom.
  camera.position.lerp(aim, 1 - clearSight(aim, camera.position));
  camera.lookAt(focus);
  camera.updateMatrixWorld();
  snap = false;

  showLetter(time, p, destination(), !speaking, send);
  send = false;
  land.update(time, camera, p, chapter(), height, progress.buds || [], dt);
  renderer.render(scene, camera);
}
function gradeScene() {
  const tint = T.MathUtils.smoothstep(progress.step, 0, route.length - 2);
  const grade =
    "saturate(" +
    (0.76 + tint * 0.24) +
    ") brightness(" +
    (0.95 + tint * 0.05) +
    ")";
  canvas.style.filter = tint >= 1 ? "" : grade;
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
