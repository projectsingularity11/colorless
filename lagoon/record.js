import {TideScore} from './score'
export async function record(){
  const rate=44100
  const audio=await new TideScore().begin(.85,new OfflineAudioContext(2,rate*111,rate))
  const channels=[audio.getChannelData(0),audio.getChannelData(1)]
  let end=audio.length-1,peak=.001
  while(end>0&&Math.abs(channels[0][end])+Math.abs(channels[1][end])<.00004)end--
  end=Math.min(end+rate/2,audio.length)
  for(const channel of channels)for(const value of channel)peak=Math.max(peak,Math.abs(value))
  const wav=new DataView(new ArrayBuffer(44+end*4))
  const str=(p,s)=>[...s].forEach((c,i)=>wav.setUint8(p+i,c.charCodeAt(0)))
  const int=(p,v)=>wav.setUint32(p,v,true)
  str(0,'RIFF');int(4,36+end*4);str(8,'WAVEfmt ');int(16,16)
  int(20,131073);int(24,rate);int(28,rate*4);int(32,1048580)
  str(36,'data');int(40,end*4)
  for(let i=0;i<end;i++)for(let j=0;j<2;j++)wav.setInt16(44+i*4+j*2,channels[j][i]*30000/peak,true)
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([wav],{type:'audio/wav'}))
  a.download='The Water Between Us.wav'
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),60000)
}
