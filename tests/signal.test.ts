import { test } from "node:test";
import assert from "node:assert/strict";
import { activeErrand, complete, conversation, decodeProgress, dispatch, findTrail, newProgress, nextTask, objective, roomKeys, spawn, stages, story, type Progress } from "../src/signal/level";

function through(end:number){
  let progress=newProgress();
  for(const [index,beat] of story.slice(0,end).entries()){
    const next=complete(progress,beat.id,beat.room??null,beat.choices?0:undefined);
    assert.equal(next.stage,index+1,`beat ${index}`);
    progress=next;
  }
  return progress;
}

test("the complete route earns the fare, buys the fuse and broadcasts the new recording",()=>{
  const beforeFuse=through(stages.fuse);
  assert.equal(beforeFuse.coins,3);
  assert.strictEqual(complete(beforeFuse,"room-note","tea",0),beforeFuse);
  assert.strictEqual(complete({...beforeFuse,coins:1},"room-note","radio",0).stage,stages.fuse);
  const p=through(story.length);
  assert.equal(p.coins,1);
  assert.deepEqual(p.items,["spool","permit","fuse","route","blank","recording"]);
  assert.deepEqual(p.lit,["canal","market","station"]);
  assert.equal(p.ending,0);
  assert.equal(nextTask(p,spawn),null);
  assert.match(objective(p),/explore/);
});

test("shop deliveries pay once and stock costs one coin without affecting main progress",()=>{
  const p=through(stages.route);
  const accepted=complete(p,"room-note","moss",0);
  assert.match(activeErrand(accepted)!.destination,/Paper & Post/);
  assert.strictEqual(complete(accepted,"room-note","tea"),accepted);
  const delivered=complete(accepted,"room-note","print");
  assert.equal(delivered.coins,3);
  assert.strictEqual(complete(delivered,"room-note","print"),delivered);
  const bought=complete(delivered,"room-note","print",0);
  assert.equal(bought.coins,2);
  assert.equal(bought.stage,p.stage);
  assert.ok(bought.items.includes("shop-print"));
  assert.strictEqual(complete(bought,"room-note","print",0),bought);
});

test("save migration keeps the checkpoint, validates balances, and keeps the title’s original storage",()=>{
  const prior=decodeProgress({met:{canal:1},lit:["canal"],checkpoint:{room:"tea",x:.1,z:2},ending:null});
  assert.equal(prior?.stage,1);
  assert.equal(prior?.checkpoint?.room,"tea");
  const modern:Progress={...through(stages.record),checkpoint:{room:"quay",x:10,z:-8}};
  assert.deepEqual(decodeProgress(modern),modern);
  assert.equal(decodeProgress({...modern,coins:-1})?.coins,0);
  assert.equal(decodeProgress({...modern,items:["no-item"]})?.items.length,0);
  assert.equal(decodeProgress({...modern,checkpoint:{room:"quay",x:100,z:0}})?.checkpoint,undefined);
});

test("the carriage can be reboarded and every address and stop resolves",()=>{
  assert.equal(roomKeys.length,14);
  const p=through(stages.ride);
  assert.match(nextTask(p,spawn)?.text??"",/Reboard/);
  assert.match(nextTask(p,spawn,null,"car")?.text??"",/Lowwater/);
  assert.equal(conversation("room-note",p,"car").lines.length,2);
});

test("the shift starts at the booth and breadcrumbs go around solid objects",()=>{
  const p=newProgress();
  assert.match(objective(p),/signal booth/);
  assert.equal(conversation("canal",p).choices,undefined);
  const wall={x:0,z:9,w:2,d:1.2};
  const path=findTrail(spawn,dispatch,[wall]);
  assert.ok(path.length>4);
  assert.ok(path.some(point=>Math.abs(point.x)>1));
  const roomPath=findTrail({x:0,z:4},{x:0,z:-3},[wall],q=>Math.abs(q.x)<4.25&&Math.abs(q.z)<5);
  assert.ok(roomPath.every(point=>Math.abs(point.x)<4.25&&Math.abs(point.z)<5));
});

test("shop conversations change Inner weather once and survive a save round trip",()=>{
  const p=through(stages.pickup);
  const low=complete(p,"resident","tea",0);
  const high=complete(p,"resident","tea",1);
  assert.ok(low.weather<p.weather&&high.weather>p.weather);
  assert.equal(low.encounters.tea,0);
  assert.equal(high.encounters.tea,1);
  assert.strictEqual(complete(low,"resident","tea",1),low);
  assert.deepEqual(decodeProgress(high),high);
  assert.equal(conversation("resident",high,"tea").choices,undefined);
  assert.equal(Object.keys(high.encounters).length,1);
});

test("the gait keeps planted steps and joins the swing without a velocity jump",async()=>{
  const {gaitStep}=await import("../src/signal/motion");
  for(const contact of [.475,.65]){
    const step=(phase:number)=>gaitStep(phase,contact,1,.2);
    const epsilon=.00001;
    const leave=(step(contact).z-step(contact-epsilon).z)/epsilon;
    const swing=(step(contact+epsilon).z-step(contact).z)/epsilon;
    const landing=(step(0).z-step(1-epsilon).z)/epsilon;
    assert.ok(Math.abs(leave-swing)<.001);
    assert.ok(Math.abs(leave-landing)<.001);
    assert.equal(step(contact).lift,0);
    assert.equal(step(contact/2).lift,0);
    assert.ok(Math.abs(step((contact+1)/2).lift-.2)<.0001);
  }
});
