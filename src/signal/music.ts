export class Score {
  private tracks: HTMLAudioElement[] = [];
  private frame = 0;
  private mix = 0;
  private wanted = 0;
  private levels = 0;
  private output = 0;
  private duck = 1;
  private talking = false;
  private last = 0;
  private on = true;

  start() {
    if (!this.tracks.length) {
      this.tracks = ["rain.mp3", "morning.mp3", "ward.mp3"].map(name => {
        const track = new Audio("/signal/" + name);
        track.loop = true;
        track.volume = 0;
        return track;
      });
    }
    if (this.on && !document.hidden) this.tracks.forEach(track => { void track.play().catch(() => {}); });
    if (!this.frame) this.frame = requestAnimationFrame(this.update);
  }
  set(volume: number, lit: number, ending: boolean, dialog: boolean) {
    this.levels = volume;
    this.wanted = ending ? 1 : [0,.19,.48,.83][lit] ?? 0;
    this.talking = dialog;
    this.on = volume > 0;
  }
  private update = (stamp: number) => {
    const dt = this.last ? Math.min(.12, (stamp-this.last)/1000) : 0;
    this.last = stamp;
    this.mix += (this.wanted-this.mix)*Math.min(1,dt*.48);
    this.duck += ((this.talking?.42:1)-this.duck)*Math.min(1,dt*4.4);
    this.output += ((document.hidden?0:this.levels)-this.output)*Math.min(1,dt*7.6);
    const gains = [Math.cos(this.mix*Math.PI/2)*.77, Math.sin(this.mix*Math.PI/2)*.70, .11];
    this.tracks.forEach((audio,i) => {
      audio.volume = Math.min(1,this.output*this.duck*gains[i]);
      if ((this.output<.001) && (document.hidden || !this.on) && !audio.paused) audio.pause();
    });
    this.frame = requestAnimationFrame(this.update);
  };
  stop() {
    cancelAnimationFrame(this.frame);
    this.frame=0;this.last=0;
    this.tracks.forEach(track => track.pause());
  }
}
