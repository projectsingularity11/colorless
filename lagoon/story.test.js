import test from 'node:test'
import assert from 'node:assert/strict'
import {crossings,coda,jobs,check} from './story.js'
test('every crossing offers two replies that reach a distinct ending',()=>{
  assert.equal(crossings.length,4)
  const endings=new Set()
  for(let mask=0;mask<16;mask++){
    const path=crossings.map((c,i)=>{
      const bit=(mask>>i)&1
      assert.equal(c.choices[bit].length,3)
      assert.ok(c.memories.length>=3)
      return bit
    })
    endings.add(coda(path).join(' '))
  }
  assert.equal(endings.size,16)
})
test('each stop permits retries and only accepts complete solutions',()=>{
  assert.equal(jobs.length,crossings.length)
  const solutions=[[1,2,0],[1,2],[2,0],[3,2,1,0]]
  jobs.forEach((job,i)=>{
    const solution=solutions[i]
    assert.equal(check(job,[[0,0,1,0][i]]),'retry')
    assert.equal(check(job,[solution[0],solution[0]]),'retry')
    for(let j=0;j<solution.length;j++)assert.equal(check(job,solution.slice(0,j)),'more')
    assert.equal(check(job,solution),'done')
    assert.equal(check(job,solution.slice().reverse()),job.any?'done':'retry')
  })
})

import {valid,nearest,objective,passages} from './passages.js'
test('every reachable route state offers an attainable next stop',()=>{
 function explore(id,seen){
  if(seen.at(-1)===passages[id].length-1)return
  assert.ok(objective(id,seen))
  for(const u of [0,.5,1])assert.ok(valid(id,nearest(id,u,seen),seen))
  passages[id].forEach((p,n)=>{
   if(seen.includes(n))assert.equal(valid(id,n,seen),false)
   else if(valid(id,n,seen))explore(id,[...seen,n])
  })
 }
 for(const id of [0,1,2,3])explore(id,[])
 assert.equal(valid(1,1,[0]),false)
 assert.equal(valid(1,2,[0]),false)
 assert.equal(valid(1,3,[0]),true)
 assert.equal(valid(2,3,[0,1]),false)
})
