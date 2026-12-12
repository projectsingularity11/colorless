import fs from 'node:fs'
import sharp from 'sharp'
const ph='https://dl.polyhaven.org/file/ph-assets/', git='https://raw.githubusercontent.com/'
const tasks=[]
function asset(file,url,convert=x=>x){
  tasks.push(async()=>{
    const path='tide/'+file
    if(fs.existsSync(path))return
    fs.mkdirSync(path.slice(0,path.lastIndexOf('/')),{recursive:true})
    for(let n=0;n<3;n++){
      try{
        const response=await fetch(url,{signal:AbortSignal.timeout(35000)})
        if(!response.ok)throw Error(url+' '+response.status)
        fs.writeFileSync(path,await convert(Buffer.from(await response.arrayBuffer())))
        return
      }catch(e){if(n===2)throw e}
    }
  })
}
for(const id of ['dawn_1','dawn_2','sunrise','sunset'])
  asset(id+'.webp',ph+'HDRIs/extra/Tonemapped%20JPG/venice_'+id+'.jpg',x=>sharp(x).resize(6144).webp({quality:89}).toBuffer())
for(const id of ['gazania','heliophila','ursinia']){
  const name='flower_'+id,base=ph+'Models/'
  asset(id+'/bloom.gltf',base+'gltf/1k/'+name+'/'+name+'_1k.gltf')
  asset(id+'/'+name+'.bin',base+'gltf/'+(id==='ursinia'?'4':'8')+'k/'+name+'/'+name+'.bin')
  for(const map of ['nor_gl','arm','diff']){
    const path='textures/'+name+'_'+map+'_1k.jpg'
    asset(id+'/'+path,base+'jpg/1k/'+name+'/'+path.slice(9))
  }
}
asset('serif.ttf','https://fonts.gstatic.com/s/bodonimoda/v28/aFT67PxzY382XsXX63LUYL6GYFcan6NJrKp-VPjfJMShrpsGFUt8oXzawIA.ttf')
asset('sans.ttf','https://fonts.gstatic.com/s/manrope/v23/xn7_YHE41ni1AdIRqAuZuw1Bx9mbZk7PFO_F.ttf')
for(const font of ['bodonimoda','manrope'])asset(font+'.txt',git+'google/fonts/main/ofl/'+font+'/OFL.txt')
const samples={
  harp:'Strings/Harp/KSHarp_D4_mf',
  low:'Strings/Harp/KSHarp_C3_mf',
  cello:'Strings/Cello Section/susvib/susvib_D2_v1_1',
  strings:'Strings/Violin Section/susVib/VlnEns_susVib_A3_v1',
  flute:'Woodwinds/Flute/susvib/LDFlute_susvib_C4_v1_1',
  horn:'Brass/F Horn/sus/MOHorn_sus_A2_v1_1'
}
for(const [id,path] of Object.entries(samples))asset(id+'.wav',git+'sgossner/VSCO-2-CE/440300901dfe9275fd84e0b7763af1f8443ae62e/'+path+'.wav')
await Promise.all(Array.from({length:6},async()=>{while(tasks.length)await tasks.shift()()}))
