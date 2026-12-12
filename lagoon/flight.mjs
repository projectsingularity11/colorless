import {chromium} from '@playwright/test'
import assert from 'node:assert/strict'
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader','--no-sandbox']})
const problems=[]
try{
const p=await browser.newPage({viewport:{width:720,height:480},reducedMotion:'reduce'})
p.on('pageerror',e=>problems.push(e.message))
p.on('console',m=>{if(m.type()==='error')problems.push(m.text().slice(0,200))})
await p.goto(process.argv[2]||'http://localhost:5190')
await p.locator('[data-act=new]').click()
for(let id=0;id<4;id++){
  const next=p.locator('[data-act=next]')
  async function talk(until){
    for(let i=0;i<15&&!await p.locator(until).count();i++){
      await next.waitFor()
      await p.waitForTimeout(255)
      await next.evaluate(b=>b.click())
    }
  }
  await talk('#sail')
  console.log('Flying',id)
  await p.keyboard.down('Space')
  if(!id){
    await p.waitForSelector('#sail.catch')
    await p.keyboard.up('Space')
    await p.waitForSelector('em',{timeout:8000})
    await p.keyboard.down('Space')
  }
  await next.waitFor({timeout:150000})
  await p.keyboard.up('Space')
  console.log('Arrived',id)
  await talk('.choices')
  await p.locator('[data-act=answer'+(id%2)+']').evaluate(b=>b.click())
  await p.waitForTimeout(350)
  await next.evaluate(b=>b.click())
  await p.waitForSelector('#loading',{state:'hidden'})
}
await p.waitForSelector('.epilogue')
console.log(await p.locator('.epilogue').innerText())
assert.deepEqual(problems,[])
}finally{console.log(problems);await browser.close()}
