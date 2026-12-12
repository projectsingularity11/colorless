// The Water Between Us • original chamber score, 6/8, concert pitch.
// Four phrases, with a separate descant and orchestration for each crossing.
const roots={harp:62,low:48,cello:50,strings:69,flute:72,horn:57}
const harmony=[
 [38,45,53,60,64],[34,41,53,57,62],[41,48,57,60,65],[36,43,52,55,62],
 [38,45,53,57,64],[43,50,58,62,65],[34,41,53,60,62],[33,40,55,61,64],
 [41,48,53,57,60],[40,48,55,60,64],[38,45,53,60,65],[34,41,53,57,60],
 [31,43,53,58,62],[36,43,52,60,62],[41,48,57,60,67],[33,45,52,57,61],
 [34,41,53,57,65],[36,43,55,60,64],[38,45,53,60,69],[40,47,55,62,67],
 [41,48,57,60,65],[43,50,58,62,69],[45,52,57,60,67],[34,41,53,60,65],
 [43,50,58,62,65],[38,45,53,57,64],[36,43,53,60,62],[36,43,52,58,60],
 [41,48,53,60,69],[36,43,55,60,67],[34,41,53,57,65],[38,45,53,60,64]]
const melody=[[69,72],[74],[72,69],[67],[65,69],[70,69],[65],[64,61],
 [65,72],[76,74],[72],[69,65],[67,70],[72,67],[69],[64],
 [77,81],[79],[77,76],[74,71],[72],[74,77],[76,72],[69],
 [70,74],[69],[67,65],[64],[65,72],[67],[65,62],[64]]
export class TideScore {
  samples={}
  bar=0
  chapter=0
  async begin(volume,offline){
    if(this.ctx){this.gain(volume);return this.ctx.resume()}
    const c=this.ctx=offline||new AudioContext()
    if(!offline)await c.resume()
    this.master=c.createGain()
    this.master.connect(c.createDynamicsCompressor()).connect(c.destination)
    this.gain(volume)
    const echo=c.createDelay(),send=c.createGain(),lp=c.createBiquadFilter()
    echo.delayTime.value=.47;send.gain.value=.24;lp.frequency.value=2800
    this.send=send;send.connect(echo).connect(lp).connect(this.master);lp.connect(send)
    await Promise.all(Object.keys(roots).map(async k=>{
      const a=await c.decodeAudioData(await (await fetch('/'+k+'.wav')).arrayBuffer())
      let peak=0
      for(let i=0;i<a.numberOfChannels;i++)for(const n of a.getChannelData(i))peak=Math.max(peak,Math.abs(n))
      this.samples[k]={a,peak}
    }))
    this.next=c.currentTime+.12
    if(offline){
      for(let i=0;i<32;i++){
        this.chapter=Math.floor(i/8)
        this.schedule(true)
      }
      for(const note of [38,45,53,57,62])this.play(note<50?'cello':'harp',note,this.next,5,.14)
      return c.startRendering()
    }
    this.schedule()
    this.timer=setInterval(()=>this.schedule(),180)
  }
  gain(v){this.master?.gain.setTargetAtTime(v*.78,this.ctx.currentTime,.15)}
  play(k,midi,time,len,amp){
    if(!this.samples[k])return
    const c=this.ctx,{a,peak}=this.samples[k],s=c.createBufferSource(),g=c.createGain()
    s.buffer=a;s.playbackRate.value=2**((midi-roots[k])/12)
    const attack=['low','harp'].includes(k)?.008:Math.min(.64,len*.24)
    g.gain.setValueAtTime(0,time)
    g.gain.linearRampToValueAtTime(amp/peak,time+attack)
    g.gain.setTargetAtTime(0,time+len*.68,len*.14)
    s.connect(g);g.connect(this.master);g.connect(this.send)
    s.start(time);s.stop(time+len*1.6)
  }
  chime(n){if(this.ctx)this.play('harp',[74,77,81,84][n%4],this.ctx.currentTime,2,.16)}
  schedule(render=false){
    if(!render&&this.ctx.currentTime+.72<this.next)return
    const b=this.bar++%32,t=Math.max(this.next,this.ctx.currentTime+.02)
    const beat=.493+.045*Math.cos(b*.39)+(b%8===7?.065:0)
    this.next=t+6*beat
    const h=harmony[b],phrase=Math.floor(b/8),level=this.chapter
    const voice=(k,n,at,d,v)=>this.play(k,n,t+at*beat,d*beat,v)
    voice('cello',h[0],0,7.8,.19)
    if(level>0||phrase===2)voice('horn',h[1]+12,.09,7,.085)
    const pattern=[[1,2,4,3],[2,3,4,2,3],[1,3,2,4,3,2],[2,4,3]][(phrase+level)%4]
    pattern.forEach((i,j)=>voice(i<2?'low':'harp',h[i],j+.03*(j%2),4.3,.13-j*.009))
    const line=melody[b]
    line.forEach((note,i)=>voice(phrase===1||level===2?'flute':'strings',note,i*3,line.length===1?7.6:4.4,.16))
    if(level>=2||phrase===2)voice('strings',h[2]+12,.12,7.7,.085)
    if(level>=3&&b%2===0)voice('flute',h[3]+12,2,4,.10)
  }
}
