import type { Scene, Settings } from "./state";

const tracks = {
  sadness: ["/vendor/audio/sadness.ogg", "/vendor/audio/sadness.m4a"],
  paper: ["/vendor/audio/paper.mp3"],
  roof: ["/vendor/audio/roof-ambience.mp3"],
  door: ["/vendor/audio/door.mp3"],
} as const;
type Cue = keyof typeof tracks;
const level:Record<Scene,number> = {morning:0.58,hallway:0.35,garden:0.63,evening:0.49,tomorrow:0.68};

/** Uses only licensed recordings. The loop is decoded once, so there is no media seek at the seam. */
class ColorlessAudio {
  private context:AudioContext|null=null;
  private master:GainNode|null=null;
  private music:GainNode|null=null;
  private effects:GainNode|null=null;
  private ambience:GainNode|null=null;
  private roofStarted=false;
  private buffers=new Map<Cue,Promise<AudioBuffer|null>>();
  private soundtrack=false;
  private enabled=false;
  private scene:Scene="morning";
  private connected=false;
  private speaking=false;
  private settings:Pick<Settings,"musicVolume"|"voiceVolume">={musicVolume:.55,voiceVolume:.55};

  private create() {
    if(this.context) return;
    const context=new AudioContext();
    const master=context.createGain(), music=context.createGain(), effects=context.createGain();
    const ambience=context.createGain();
    ambience.gain.value=0;
    ambience.connect(master);
    this.ambience=ambience;
    master.gain.value=0;
    music.gain.value=this.musicLevel();
    effects.gain.value=this.settings.voiceVolume*.38;
    music.connect(master);
    effects.connect(master);
    const limiter=context.createDynamicsCompressor();
    limiter.threshold.value=-13;
    limiter.ratio.value=3.1;
    limiter.attack.value=.005;
    master.connect(limiter);
    limiter.connect(context.destination);
    this.context=context;
    this.master=master;
    this.music=music;
    this.effects=effects;
  }
  private musicLevel() {
    return level[this.scene] * this.settings.musicVolume * (this.connected ? 1.07 : 1) * (this.speaking ? 0.54 : 1);
  }
  private buffer(cue:Cue) {
    const context=this.context;
    if(!context) return Promise.resolve(null);
    const found=this.buffers.get(cue);
    if(found) return found;
    const request=(async()=>{
      for(const url of tracks[cue]){
        try {
          const response=await fetch(url);
          if(!response.ok) continue;
          return await context.decodeAudioData(await response.arrayBuffer());
        } catch { /* The next format or silent play can still work. */ }
      }
      this.buffers.delete(cue);
      return null;
    })();
    this.buffers.set(cue,request);
    return request;
  }
  private async loop() {
    if(this.soundtrack || !this.context || !this.music) return;
    this.soundtrack=true;
    const data=await this.buffer("sadness");
    if(!data || !this.context || !this.music){
      this.soundtrack=false;
      return;
    }
    const source=this.context.createBufferSource();
    source.buffer=data;
    source.loop=true;
    source.connect(this.music);
    source.start();
  }
  async setEnabled(enabled:boolean){
    this.enabled=enabled;
    try {
      if(enabled && !this.context && typeof navigator.userActivation!=="undefined" && !navigator.userActivation.hasBeenActive) return;
      if(enabled) this.create();
      if(!this.context || !this.master) return;
      const at=this.context.currentTime;
      this.master.gain.cancelScheduledValues(at);
      this.master.gain.setTargetAtTime(enabled?.83:0,at,enabled?.035:.013);
      if(enabled) {
        await this.context.resume();
        void this.loop();
        this.syncLevels();
        void this.buffer("door");
        void this.buffer("paper");
      }
    } catch { /* A denied gesture does not prevent silent exploration. */ }
  }
  private async startRoof() {
    if (this.roofStarted || !this.context || !this.ambience) return;
    this.roofStarted = true;
    const buffer = await this.buffer("roof");
    if (!buffer) { this.roofStarted = false; return; }
    const source = this.context.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    source.connect(this.ambience);
    source.start();
  }
  private syncLevels() {
    if(!this.context) return;
    this.music?.gain.setTargetAtTime(this.musicLevel(),this.context.currentTime,this.speaking ? .12 : .42);
    this.effects?.gain.setTargetAtTime(this.settings.voiceVolume*.38,this.context.currentTime,.05);
    const onRoof = this.scene === "garden" || this.scene === "tomorrow";
    this.ambience?.gain.setTargetAtTime(onRoof ? this.settings.voiceVolume * (this.speaking ? .10 : .23) : 0, this.context.currentTime, .65);
    if (onRoof && this.enabled) void this.startRoof();
  }
  configure(s:Settings){ this.settings=s; this.syncLevels(); }
  mood(scene:Scene){ this.scene=scene; this.syncLevels(); }
  connection(value:boolean){ this.connected=value; this.syncLevels(); }
  dialogue(value:boolean){ this.speaking=value; this.syncLevels(); }
  private async cue(name:"door"|"paper",scale:number) {
    if(!this.enabled || !this.context || !this.effects || this.settings.voiceVolume===0) return;
    const buffer=await this.buffer(name);
    if(!buffer || !this.enabled || !this.context || !this.effects) return;
    const cue=this.context.createBufferSource();
    cue.buffer=buffer;
    const trim=this.context.createGain();
    trim.gain.value=scale;
    cue.connect(trim);
    trim.connect(this.effects);
    cue.start();
    cue.onended=()=>{cue.disconnect();trim.disconnect();};
  }
  note(paper=false){ if(paper) void this.cue("paper",.72); }
  door(){ void this.cue("door",.43); }

}
export const audio = new ColorlessAudio();
