let context,
  volume,
  beat = 0,
  timer;
export let enabled = localStorage.getItem("undertone-mute") !== "yes";
export function note(pitch, duration = 0.5, delay = 0, level = 0.05) {
  if (!enabled || !context) return;
  const now = context.currentTime + delay;
  for (const [octave, amplitude] of [
    [1, 1],
    [2, 0.22],
    [3, 0.056],
  ]) {
    const o = context.createOscillator(),
      g = context.createGain();
    o.frequency.value = 220 * 2 ** (pitch / 12) * octave;
    g.gain.setValueAtTime(0, now);
    g.gain.linearRampToValueAtTime(level * amplitude, now + 0.024);
    g.gain.exponentialRampToValueAtTime(0.00001, now + duration);
    o.connect(g).connect(volume);
    o.start(now);
    o.stop(now + duration);
  }
}
export function music(chapter) {
  if (!enabled) return;
  if (!context) {
    context = new AudioContext();
    volume = context.createGain();
    volume.connect(context.destination);
  }
  context.resume();
  if (timer) return;
  timer = setInterval(() => {
    if (document.hidden || !enabled) return;
    const n = chapter(),
      bar = Math.floor(beat / 8) % 4,
      root = [5, 0, 2, -2][bar];
    if (beat % 8 === 0) note(root - 12, 4, 0, 0.063);
    if (beat % 2 === 0)
      note(root + [0, 7, 12, 7][(beat / 2) % 4], 2.3, 0, 0.028);
    if (n > 0 && [1, 4, 7].includes(beat % 8))
      note(
        [12, 14, 17, 19, 21, 24][(beat + bar) % 6] - (n === 2 ? 12 : 0),
        1.45,
        0,
        0.02,
      );
    beat++;
  }, 425);
}
export function toggle(chapter) {
  enabled = !enabled;
  localStorage.setItem("undertone-mute", enabled ? "no" : "yes");
  if (volume) volume.gain.value = enabled ? 1 : 0;
  music(chapter);
  note(12);
}
