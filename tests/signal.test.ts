import { test } from "node:test";
import assert from "node:assert/strict";
import { conversation, dispatch, findTrail, newProgress, objective, spawn, readProgress, terrainHeight, walkable, wardKeys, wards, type Block, type Progress } from "../src/signal/level";

test("each neighborhood has independent conversation and relay states", () => {
  for (const ward of wardKeys) {
    const save = {...newProgress(),checkedIn:true};
    assert.equal(conversation(ward, save).choices?.length, 3);
    assert.match(conversation(`relay-${ward}`, save).lines[0].text, /locked/);
    save.met[ward] = 1;
    assert.equal(conversation(ward, save).choices, undefined);
    assert.match(objective(save), new RegExp(wards[ward].district));
    save.lit.push(ward);
    assert.match(conversation(`relay-${ward}`, save).lines[0].text, /holding/);
  }
});
test("the tower requires three relays and gives three closing responses", () => {
  const save = {...newProgress(),checkedIn:true};
  assert.equal(conversation("tower", save).choices, undefined);
  save.lit = [...wardKeys].reverse();
  assert.match(objective(save), /Lantern Tower/);
  assert.equal(conversation("tower", save).choices?.length, 3);
  save.ending = 2;
  assert.match(objective(save), /Take your time/);
});
test("step collision respects swept landing height and solid building footprints", () => {
  const upper: Block = {x:4,z:-4,w:2,d:3,top:.57};
  const building: Block = {x:6,z:-4,w:2,d:3};
  assert.equal(terrainHeight({x:4,z:-4},[upper],.4),0);
  assert.equal(terrainHeight({x:4,z:-4},[upper],.58),.57);
  assert.equal(walkable({x:4,z:-4},0,[upper,building]),false);
  assert.equal(walkable({x:4,z:-4},.57,[upper,building]),true);
  assert.equal(walkable({x:6,z:-4},9,[upper,building]),false);
});
test("save migration validates choices and colors and never touches earlier Colorless storage", () => {
  const storage=Object.getOwnPropertyDescriptor(globalThis,"localStorage");
  const saved = {met:{canal:1,market:10,station:2},lit:["canal","market","station"],petals:[3,3,900,1.5],ending:2};
  Object.defineProperty(globalThis,"localStorage",{configurable:true,value:{getItem:()=>JSON.stringify(saved)}});
  try{
    const expected:Progress={met:{canal:1,station:2},lit:["canal","station"],checkedIn:true,ending:null};
    assert.deepEqual(readProgress(),expected);
  }finally{if(storage)Object.defineProperty(globalThis,"localStorage",storage);else Reflect.deleteProperty(globalThis,"localStorage");}
});

test("the shift starts at the booth and breadcrumbs go around solid objects",()=>{
  const p=newProgress();
  assert.match(objective(p),/signal booth/);
  assert.equal(conversation("canal",p).choices,undefined);
  const wall={x:0,z:9,w:2,d:1.2};
  const path=findTrail(spawn,dispatch,[wall]);
  assert.ok(path.length>4);
  assert.ok(path.some(point=>Math.abs(point.x)>1));
  assert.ok(path.every(point=>walkable(point,0,[wall])));
});
