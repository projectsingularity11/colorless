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
for(const id of ['rough_plaster_03','clay_roof_tiles_02','cobblestone_floor_08'])
  asset(id+'.jpg',ph+'Textures/jpg/1k/'+id+'/'+id+'_diff_1k.jpg')
asset('anton.ttf',git+'google/fonts/main/ofl/anton/Anton-Regular.ttf')
asset('caveat.ttf',git+'google/fonts/main/ofl/caveat/Caveat%5Bwght%5D.ttf')
asset('body.ttf','https://fonts.gstatic.com/s/dmsans/v17/rP2tp2ywxg089UriI5-g4vlH9VoD8CmcqZG40F9JadbnoEwAkJxhTg.ttf')
asset('label.ttf','https://fonts.gstatic.com/s/barlowcondensed/v13/HTxwL3I-JCGChYJ8VI-L6OO_au7B4873_3E.ttf')
for(const font of ['anton','caveat','dmsans','barlowcondensed'])asset(font+'.txt',git+'google/fonts/main/ofl/'+font+'/OFL.txt')
asset('riva.mp4','https://d8j0ntlcm91z4.cloudfront.net/user_3Jf655dpi7kRCv0N63IgzTzaUjE/hf_20261212_233248_3638abf5-1bc4-4fc1-8b00-ba2a404b6192.mp4')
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