class QuietAudio {
  private context: AudioContext | null = null;
  private master: GainNode | null = null;
  private warm: GainNode | null = null;
  async setEnabled(enabled: boolean) {
    try {
      if (!this.context && enabled) {
        this.context = new AudioContext();
        this.master = this.context.createGain();
        this.master.gain.value = 0;
        this.master.connect(this.context.destination);
        const tones = [130.81, 196, 261.63];
        tones.forEach((f, i) => {
          const osc = this.context!.createOscillator();
          const gain = this.context!.createGain();
          osc.type = "sine";
          osc.frequency.value = f;
          gain.gain.value = i === 0 ? 0.22 : 0.09;
          osc.connect(gain);
          gain.connect(this.master!);
          osc.start();
        });
        this.warm = this.context.createGain();
        this.warm.gain.value = 0;
        this.warm.connect(this.master);
        [164.81, 329.63].forEach((f) => {
          const o = this.context!.createOscillator();
          o.frequency.value = f;
          o.connect(this.warm!);
          o.start();
        });
      }
      if (this.context && this.master) {
        if (enabled) await this.context.resume();
        this.master.gain.setTargetAtTime(
          enabled ? 0.055 : 0,
          this.context.currentTime,
          0.15,
        );
      }
    } catch {
      /* Audio is optional. */
    }
  }
  connection(on: boolean) {
    if (this.context && this.warm)
      this.warm.gain.setTargetAtTime(on ? 0.1 : 0, this.context.currentTime, 2);
  }
  note(paper = false) {
    if (!this.context || !this.master) return;
    try {
      const o = this.context.createOscillator(),
        g = this.context.createGain(),
        t = this.context.currentTime;
      o.type = "sine";
      o.frequency.setValueAtTime(paper ? 330 : 392, t);
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(0.12, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
      o.connect(g);
      g.connect(this.master);
      o.start(t);
      o.stop(t + 0.32);
    } catch {
      /* Silent fallback. */
    }
  }
}
export const audio = new QuietAudio();
