export class Score {
  private track?: HTMLAudioElement;
  private frame = 0;
  private last = 0;
  private volume = 0;
  private output = 0;
  private duck = 1;
  private talking = false;

  private effect?:HTMLAudioElement;

  cue(name:"door"|"paper"){
    if(this.volume<=0||document.hidden)return;
    this.effect?.pause();
    const sound=this.effect=new Audio("/vendor/audio/"+name+".mp3");
    sound.volume=this.volume*(name==="door"?.24:.16);
    sound.playbackRate=name==="door"?.94:1.18;
    void sound.play().catch(()=>{});
  }

  start() {
    if (document.hidden || this.volume <= 0) return;
    if (!this.track) {
      this.track = new Audio("/signal/rain.mp3");
      this.track.loop = true;
      this.track.volume = 0;
    }
    if (this.track.paused) void this.track.play().catch(() => {});
    if (!this.frame) this.frame = requestAnimationFrame(this.update);
  }

  set(volume: number, dialog: boolean) {
    this.volume = volume;
    if(!volume)this.effect?.pause();
    this.talking = dialog;
  }

  private update = (stamp: number) => {
    const audio = this.track;
    if (!audio || document.hidden) {
      this.stop();
      return;
    }
    const dt = this.last ? Math.min(.12, (stamp - this.last) / 1000) : 0;
    this.last = stamp;
    this.duck += ((this.talking ? .42 : 1) - this.duck) * Math.min(1, dt * 4.4);
    this.output += (this.volume - this.output) * Math.min(1, dt * 7.6);
    audio.volume = Math.min(1, this.output * this.duck * .77);
    if (this.volume <= 0 && this.output < .001) this.stop();
    else this.frame = requestAnimationFrame(this.update);
  };

  stop() {
    this.effect?.pause();
    cancelAnimationFrame(this.frame);
    this.frame = 0;
    this.last = 0;
    this.output = 0;
    if (this.track) {
      this.track.volume = 0;
      this.track.pause();
    }
  }
}
