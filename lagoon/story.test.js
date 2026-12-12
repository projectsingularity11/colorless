import test from 'node:test'
import assert from 'node:assert/strict'
import {crossings,coda} from './story.js'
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
