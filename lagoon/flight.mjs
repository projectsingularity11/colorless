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
   const js=(await r.text()).replace('print(scene,cam,cast,portrait,shade)', 'if(!window.fast)print(scene,cam,cast,portrait,shade)')
   await route.fulfill({response:r,body:js})
 })
 await p.addInitScript(()=>localStorage.setItem('undertone.lagoon.1.settings',JSON.stringify({quiet:true,volume:0,scale:.6})))
 await p.goto(process.argv[2]||'http://localhost:5300')
 const hit=async key=>p.locator('[data-act='+key+']').evaluate(e=>e.click())
 await p.waitForSelector('.home',{timeout:60000})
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
   await speak('#mission')
   await hit('chart')
   await hit('focus0')
   for(let stop=0;stop<[3,3,4,4][i];stop++){
     const flight=await p.evaluate(async()=>{
       const key=(key,on)=>document.body.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{key,bubbles:true}))
       const old=window.requestAnimationFrame
       let frame,time=window.flightTime||performance.now()
       window.requestAnimationFrame=f=>{if(f.name==='render'){frame=f;return 0}return old(f)}
       for(let n=0;!frame&&n<70;n++)await new Promise(r=>setTimeout(r,80))
       frame(time+=100)
       for(let n=0;n<950&&!document.querySelector('#aim').classList.contains('here');n++){
         const hint=document.querySelector('#hint').textContent
         for(const [k,word] of Object.entries({w:'Forward',s:'Reverse',arrowright:'Right',arrowleft:'Left',arrowup:'Rise',arrowdown:'Lower'}))key(k,hint.includes(word))
         frame(time+=100)
       }
       window.requestAnimationFrame=old
       window.flightTime=time
       old(frame)
       key(' ',true);key(' ',false)
       return document.querySelector('main').innerText
     })
     assert.ok(await p.locator('[data-act=accept]').count(),flight)
     await hit('accept')
   }
   await p.waitForSelector('.work')
   if(i===3)await hit('hide')
   await hit('pick'+[0,0,1,0][i])
   await p.waitForSelector('[role=status]')
   for(const k of [[1,2,0],[1,2],[0,2],[3,2,1,0]][i])await hit('pick'+k)
   await hit('deliver')
   await speak('.choices');await hit('answer'+(i%2))
   await p.waitForTimeout(260);await hit('next')
   console.log('Chapter complete',i+1)
 }
 await hit('plant')
 await p.waitForSelector('.epilogue')
 assert.match(await p.locator('.epilogue').innerText(),/both your names/)
 assert.deepEqual(errors,[])
}finally{console.log(errors);await browser.close()}
