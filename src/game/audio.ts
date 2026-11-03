import type { Scene, Settings } from "./state";
import type { Line } from "./dialogue";
const midi = (n: number) => 440 * 2 ** ((n - 69) / 12);
const themes: Record<
  Scene,
  { root: number; notes: number[]; chords: number[][]; tempo: number }
> = {
  morning: {
    root: 48,
    notes: [12, 19, 15, 14, 12, 7, 10, 14],
    chords: [
      [0, 3, 7],
      [8, 12, 15],
      [5, 8, 12],
      [7, 10, 14],
    ],
    tempo: 66,
  },
  hallway: {
    root: 45,
    notes: [19, 15, 12, 14, 10, 7, 12, 10],
    chords: [
      [0, 3, 7],
      [5, 8, 12],
      [3, 7, 10],
      [7, 10, 14],
    ],
    tempo: 68,
  },
  garden: {
    root: 48,
    notes: [12, 14, 19, 15, 12, 7, 10, 14],
    chords: [
      [0, 3, 7],
      [8, 12, 15],
      [5, 8, 12],
      [7, 10, 14],
    ],
    tempo: 72,
  },
  evening: {
    root: 48,
    notes: [19, 15, 14, 12, 10, 7, 12, 14],
    chords: [
      [0, 3, 7],
      [8, 12, 15],
      [5, 8, 12],
      [7, 10, 14],
    ],
    tempo: 60,
  },
  tomorrow: {
    root: 48,
    notes: [12, 16, 19, 24, 19, 16, 14, 12],
    chords: [
      [0, 4, 7],
      [5, 9, 12],
      [9, 12, 16],
      [7, 11, 14],
    ],
    tempo: 72,
  },
};
class ScrapbookAudio {
  private context: AudioContext | null = null;
  private master: GainNode | null = null;
  private music: GainNode | null = null;
  private voices: GainNode | null = null;
  private timer: number | null = null;
  private voiceTimer: number | null = null;
  private enabled = false;
  private scene: Scene = "morning";
  private connected = false;
  private step = 0;
  private next = 0;
  private settings: Pick<Settings, "musicVolume" | "voiceVolume"> = {
    musicVolume: 0.55,
    voiceVolume: 0.55,
  };
  private create() {
    if (this.context) return;
    this.context = new AudioContext();
    this.master = this.context.createGain();
    this.master.gain.value = 0;
    const compressor = this.context.createDynamicsCompressor();
    compressor.threshold.value = -18;
    compressor.ratio.value = 4;
    this.master.connect(compressor);
    compressor.connect(this.context.destination);
    this.music = this.context.createGain();
    this.music.gain.value = this.settings.musicVolume;
    this.music.connect(this.master);
    this.voices = this.context.createGain();
    this.voices.gain.value = this.settings.voiceVolume;
    this.voices.connect(this.master);
    // A short diffuse room tail, authored locally; no streamed or unlicensed samples.
    const impulse = this.context.createBuffer(
      2,
      this.context.sampleRate * 1.8,
      this.context.sampleRate,
    );
    for (let ch = 0; ch < 2; ch++) {
      const d = impulse.getChannelData(ch);
      for (let i = 0; i < d.length; i++)
        d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3) * 0.17;
    }
    const reverb = this.context.createConvolver();
    reverb.buffer = impulse;
    const wet = this.context.createGain();
    wet.gain.value = 0.22;
    this.music.connect(reverb);
    reverb.connect(wet);
    wet.connect(this.master);
    this.timer = window.setInterval(() => this.schedule(), 100);
  }
  async setEnabled(enabled: boolean) {
    this.enabled = enabled;
    try {
      if (
        enabled &&
        !this.context &&
        navigator.userActivation &&
        !navigator.userActivation.hasBeenActive
      )
        return;
      if (enabled) this.create();
      if (!this.context || !this.master) return;
      if (enabled) {
        await this.context.resume();
        if (this.next < this.context.currentTime)
          this.next = this.context.currentTime + 0.1;
      }
      this.master.gain.cancelScheduledValues(this.context.currentTime);
      this.master.gain.setTargetAtTime(
        enabled ? 0.32 : 0,
        this.context.currentTime,
        0.035,
      );
      if (!enabled) this.stopVoice();
    } catch {
      /* Silent play remains fully available. */
    }
  }
  configure(s: Settings) {
    this.settings = s;
    if (this.context) {
      this.music?.gain.setTargetAtTime(
        s.musicVolume,
        this.context.currentTime,
        0.1,
      );
      this.voices?.gain.setTargetAtTime(
        s.voiceVolume,
        this.context.currentTime,
        0.05,
      );
    }
  }
  mood(scene: Scene) {
    if (scene !== this.scene) {
      this.scene = scene;
      this.step = 0;
      if (this.context) this.next = this.context.currentTime + 0.2;
    }
  }
  connection(on: boolean) {
    this.connected = on;
  }
  private piano(
    note: number,
    t: number,
    duration: number,
    volume: number,
    soft = false,
  ) {
    const a = this.context,
      b = this.music;
    if (!a || !b) return;
    for (const [multiple, gain] of [
      [1, 1],
      [2, 0.24],
      [3, 0.07],
    ]) {
      const o = a.createOscillator(),
        g = a.createGain(),
        filter = a.createBiquadFilter();
      o.type = "sine";
      o.frequency.value = midi(note) * multiple;
      o.detune.value = multiple === 2 ? -3 : 2;
      filter.type = "lowpass";
      filter.frequency.value = soft ? 650 : 1900;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(volume * gain, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + duration);
      o.connect(filter);
      filter.connect(g);
      g.connect(b);
      o.start(t);
      o.stop(t + duration + 0.04);
    }
  }
  private schedule() {
    const a = this.context;
    if (!a || !this.enabled || a.state !== "running" || document.hidden) return;
    const theme =
      themes[
        this.connected
          ? "tomorrow"
          : this.scene === "tomorrow"
            ? "garden"
            : this.scene
      ];
    const beat = 60 / theme.tempo;
    if (this.next < a.currentTime) this.next = a.currentTime + 0.1;
    while (this.next < a.currentTime + 0.35) {
      const n = this.step % 32,
        bar = Math.floor(n / 8),
        chord = theme.chords[bar];
      if (n % 8 === 0)
        for (const tone of chord)
          this.piano(theme.root + tone, this.next, beat * 7, 0.025, true);
      if (n % 2 === 0)
        this.piano(
          theme.root + theme.notes[(n / 2 + bar) % 8],
          this.next,
          beat * 2.7,
          0.045,
        );
      if (n % 4 === 3)
        this.piano(
          theme.root + chord[(n + bar) % 3] + 12,
          this.next,
          beat * 1.5,
          0.016,
        );
      if (this.connected && n % 4 === 0)
        this.piano(
          theme.root + 24 + chord[n % 3],
          this.next + 0.06,
          beat * 2.5,
          0.018,
        );
      this.step++;
      this.next += beat / 2;
    }
  }
  note(paper = false) {
    if (!this.context || !this.enabled) return;
    this.piano(paper ? 74 : 67, this.context.currentTime, 0.28, 0.035);
  }
  private syllable(speaker: string, index: number, urgent = false) {
    const a = this.context;
    if (!a || !this.voices || !this.enabled || this.settings.voiceVolume === 0)
      return;
    const root =
      speaker === "Tory"
        ? 142
        : speaker === "Mina"
          ? 215
          : speaker === "Ms. Iris"
            ? 174
            : speaker === "Parent"
              ? 118
              : 188;
    const t = a.currentTime,
      o = a.createOscillator(),
      f = a.createBiquadFilter(),
      g = a.createGain();
    o.type = "triangle";
    o.frequency.setValueAtTime(
      root * (1 + [0, 0.12, -0.05, 0.06, -0.1][index % 5]),
      t,
    );
    o.frequency.exponentialRampToValueAtTime(root * 0.94, t + 0.115);
    f.type = "bandpass";
    f.frequency.value = [540, 780, 1060, 640][index % 4];
    f.Q.value = 1.4;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(urgent ? 0.12 : 0.085, t + 0.018);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
    o.connect(f);
    f.connect(g);
    g.connect(this.voices);
    o.start(t);
    o.stop(t + 0.14);
  }
  speak(line: Line) {
    this.stopVoice();
    if (line.thought || !this.enabled) return;
    let n = 0;
    const count = Math.min(26, Math.max(4, Math.ceil(line.text.length / 6)));
    this.syllable(line.speaker, n++, line.tone === "urgent");
    this.voiceTimer = window.setInterval(
      () => {
        if (n >= count) {
          this.stopVoice();
          return;
        }
        if (n % 5 !== 4) this.syllable(line.speaker, n, line.tone === "urgent");
        n++;
      },
      line.speaker === "Parent" ? 130 : 155,
    );
  }
  stopVoice() {
    if (this.voiceTimer !== null) {
      clearInterval(this.voiceTimer);
      this.voiceTimer = null;
    }
  }
}
export const audio = new ScrapbookAudio();
