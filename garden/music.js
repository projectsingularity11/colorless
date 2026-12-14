import gateUrl from "./audio/gate.mp3?url";
import rainUrl from "./audio/rain.mp3?url";
import terraceUrl from "./audio/terrace.mp3?url";
import pluckUrl from "./audio/pluck.mp3?url";
const cue = { gate: gateUrl, rain: rainUrl, terrace: terraceUrl };
let context, volume, timer;
export let enabled = localStorage.getItem("undertone-mute") !== "yes";
let chime;
export function note(pitch, duration = 0.65, delay = 0, level = 0.05) {
  if (!context || !enabled || !chime) return;
  const o = context.createBufferSource(),
    g = context.createGain(),
    start = context.currentTime + delay;
  o.buffer = chime;
  o.playbackRate.value = 2 ** ((pitch - 5) / 12);
  g.gain.setValueAtTime(level * 5, start);
  g.gain.setTargetAtTime(0.0001, start + duration * 0.65, duration * 0.08);
  o.connect(g).connect(volume);
  o.start(start);
  o.stop(start + duration);
}
const phrases = [
  [5, 12, 14, 17],
  [12, 14, 17, 21],
  [17, 16, 12, 9],
  [5, 9, 12, 7],
  [9, 7, 5, 12],
  [12, 9, 7, 5],
  [5, 8, 12, 15],
  [13, 12, 10, 8],
  [8, 7, 5, 0],
  [5, 7, 8, 15],
  [12, 8, 7, 10],
  [8, 10, 12, 5],
  [5, 9, 12, 14],
  [12, 14, 17, 16],
  [14, 12, 9, 7],
  [9, 12, 14, 17],
  [21, 19, 17, 14],
  [12, 16, 17, 5],
];
export function motif(id) {
  phrases[id].forEach((n, i) => note(n, 1.4, [0, 0.16, 0.32, 0.63][i], 0.081));
}
const tracks = new Map();
let playing;
function score(id) {
  if (!tracks.has(id)) {
    const track = new Audio(cue[id]);
    track.loop = true;
    track.volume = 0;
    tracks.set(id, track);
  }
  return tracks.get(id);
}
export function music(chapter) {
  if (!enabled) return;
  if (!context) {
    context = new AudioContext();
    fetch(pluckUrl)
      .then((r) => r.arrayBuffer())
      .then((data) => context.decodeAudioData(data))
      .then((audio) => {
        chime = audio;
      })
      .catch(() => {});
    volume = context.createGain();
    volume.connect(context.destination);
  }
  context.resume();
  function mix() {
    const c = chapter();
    const target = score(c < 2 ? "gate" : c < 4 ? "rain" : "terrace");
    if (target !== playing) {
      playing = target;
      target.currentTime = 0;
    }
    for (const track of tracks.values()) {
      const wanted = track === target && enabled && !document.hidden;
      if (wanted && track.paused) track.play().catch(() => {});
      const level = wanted
        ? document.querySelector("#dialogue").hidden
          ? 0.46
          : 0.29
        : 0;
      track.volume += Math.max(-0.022, Math.min(level - track.volume, 0.019));
      if (!track.volume && !wanted && !track.paused) track.pause();
    }
  }
  clearInterval(timer);
  mix();
  timer = setInterval(mix, 90);
}
export function toggle(chapter) {
  enabled = !enabled;
  localStorage.setItem("undertone-mute", enabled ? "no" : "yes");
  if (volume) volume.gain.value = enabled ? 1 : 0;
  if (!enabled) {
    for (const track of tracks.values()) {
      track.pause();
      track.volume = 0;
    }
    clearInterval(timer);
  } else music(chapter);
}
