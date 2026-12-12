import {chromium} from '@playwright/test'
import assert from 'node:assert/strict'
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader','--no-sandbox']})
const errors=[]
try{
 const p=await browser.newPage({viewport:{width:880,height:590},reducedMotion:'reduce'})
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,220))})
 // Exercise the real input, checkpoints and task transitions without drawing
 // thousands of identical frames on the software renderer. Local Vite only.
 await p.route('**/lagoon/world.js*',async route=>{
   const r=await route.fetch()
   const js=(await r.text()).replace('gl.autoClear=true;', 'if(window.fast) return;gl.autoClear=true;')
   await route.fulfill({response:r,body:js})
 })
 await p.goto(process.argv[2]||'http://localhost:5200')
 const hit=async key=>p.locator('[data-act='+key+']').evaluate(e=>e.click())
 await p.waitForSelector('.home')
 await hit('new');await hit('begin')
 const speak=async until=>{
   for(let n=0;n<16&&!await p.locator(until).count();n++){
     await p.locator('[data-act=next]').waitFor()
     await p.waitForTimeout(215);await hit('next')
   }
   await p.waitForSelector(until)
 }
 await p.evaluate(()=>window.fast=true)
 for(let i=0;i<4;i++){
   await speak('#sail')
   const result=await p.evaluate(async()=>{
     const setKey=(key,on)=>document.body.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{key,bubbles:true}))
     let time=performance.now()
     const old=window.requestAnimationFrame
     let frame
     window.requestAnimationFrame=f=>{if(f.name==='render'){frame=f;return 0}return old(f)}
     for(let i=0;!frame&&i<60;i++)await new Promise(r=>setTimeout(r,100))
     const keys=['w','arrowright','arrowleft','arrowup','arrowdown']
     for(let n=0;n<3000&&document.querySelector('#sail');n++){
       const hint=document.querySelector('#hint').textContent
       for(const [i,k] of keys.entries())setKey(k,i===0||hint.includes(['','Right','Left','Rise','Lower'][i]))
       frame(time+=120)
     }
     window.requestAnimationFrame=old
     old(frame)
     return document.querySelector('main').className+' '+document.querySelector('main').innerText
   })
   assert.ok(result.includes('job'),result)
   if(i===3)await hit('hide')
   await hit('pick'+[0,0,1,0][i])
   await p.waitForSelector('[role=status]')
   for(const k of [[1,2,0],[1,2],[0,2],[3,2,1,0]][i])await hit('pick'+k)
   await hit('deliver')
   await speak('.choices');await hit('answer'+(i%2))
   await p.waitForTimeout(260);await hit('next')
   console.log('Chapter complete',i+1)
 }
 await p.waitForSelector('.epilogue')
 assert.deepEqual(errors,[])
}finally{console.log(errors);await browser.close()}
