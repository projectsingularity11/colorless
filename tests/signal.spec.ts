import { test, expect, type Page } from "@playwright/test";
import { dispatch, newProgress, quayDesk, quayGate, quayLocker, rail, rooms, saveKey, stages, story, tower, wards, type Checkpoint, type Progress, type TargetId } from "../src/signal/level";

const main=(page:Page)=>page.locator("main");
const target=(page:Page,id:TargetId)=>page.locator(`button[data-target="${id}"]`);
async function preferences(page:Page,instantText:boolean){
  await page.addInitScript(value=>localStorage.setItem("soft-signal.settings.v1",JSON.stringify({volume:0,reduced:true,instantText:value})),instantText);
}
async function resumeAt(page:Page,checkpoint:Checkpoint){
  await page.evaluate(({saveKey,checkpoint})=>{
    const current=JSON.parse(localStorage.getItem(saveKey)!);
    localStorage.setItem(saveKey,JSON.stringify({...current,checkpoint}));
  },{saveKey,checkpoint});
  await page.reload();
  await page.getByRole("button",{name:"Continue",exact:true}).click();
  await expect(main(page)).toHaveAttribute("data-view","city",{timeout:25000});
}
async function exchange(page:Page,id:TargetId){
  await target(page,id).click({timeout:25000});
  const dialogue=page.getByRole("region",{name:"Conversation"});
  await expect(dialogue).toBeVisible();
  for(let i=0;i<10&&await dialogue.count();i++){
    const answers=dialogue.locator(".answer");
    if(await answers.count())await answers.first().click();
    else await dialogue.locator(".advance").click();
  }
  await expect(dialogue).toHaveCount(0);
}
const street=(x:number,z:number):Checkpoint=>({x,z,room:null});

test("walks into a shop and rolls out the first bulletin before allowing advance",async({page})=>{
  test.setTimeout(130_000);
  await preferences(page,false);
  await page.goto("/");
  await expect(page.getByRole("heading",{name:"Undertone"})).toBeVisible();
  await page.getByRole("button",{name:"New story",exact:true}).click();
  await expect(main(page)).toHaveAttribute("data-view","city",{timeout:25000});
  await expect(page.locator(".guidance strong")).toHaveText(story[0].goal);
  await resumeAt(page,street(dispatch.x,dispatch.z+1.1));
  await target(page,"dispatch").click();
  const dialogue=page.getByRole("region",{name:"Conversation"});
  await expect(dialogue.locator(".advance")).toBeDisabled();
  await page.keyboard.press("Enter");
  await expect(dialogue.locator(".line-ink")).not.toHaveText(story[0].lines[1].text);
  await expect(dialogue.locator(".advance")).toBeEnabled({timeout:6000});
  await page.keyboard.press("Escape");
  await resumeAt(page,street(rooms.tea.entry.x,rooms.tea.entry.z+.75));
  await page.keyboard.down("w");
  await expect(main(page)).toHaveAttribute("data-room","tea",{timeout:8000});
  await page.keyboard.up("w");
  await page.keyboard.down("s");
  await expect(main(page)).toHaveAttribute("data-room","street",{timeout:8000});
  await page.keyboard.up("s");
});

test("finishes every chapter, rides the train, spends coins and sees the credits",async({page})=>{
  test.setTimeout(260_000);
  await preferences(page,true);
  await page.addInitScript(({saveKey,p})=>{
    if(!localStorage.getItem(saveKey))localStorage.setItem(saveKey,JSON.stringify(p));
  },{saveKey,p:{...newProgress(),checkpoint:street(0,8.7)}});
  await page.goto("/");
  await page.getByRole("button",{name:"Continue",exact:true}).click();
  await exchange(page,"dispatch");
  await resumeAt(page,street(wards.canal.home.x,wards.canal.home.z+1.2));
  await exchange(page,"canal");
  await resumeAt(page,{x:0,z:-1.7,room:"tea"});
  await exchange(page,"room-note");
  await page.keyboard.press("i");
  await expect(page.getByRole("dialog",{name:"Sonia’s bag"})).toContainText("3 coins");
  await page.keyboard.press("Escape");
  await resumeAt(page,street(wards.canal.relay.x+2.13,wards.canal.relay.z));
  await exchange(page,"relay-canal");
  await resumeAt(page,{x:0,z:-1.7,room:"print"});
  await exchange(page,"room-note");
  await resumeAt(page,street(wards.market.home.x,wards.market.home.z+1.2));
  await exchange(page,"market");
  await resumeAt(page,{x:0,z:-1.7,room:"radio"});
  await exchange(page,"room-note");
  await resumeAt(page,street(wards.market.relay.x-2.13,wards.market.relay.z));
  await exchange(page,"relay-market");
  await resumeAt(page,{x:0,z:-1.7,room:"archive"});
  await exchange(page,"room-note");
  await resumeAt(page,street(wards.station.home.x,wards.station.home.z+1.3));
  await exchange(page,"station");
  await resumeAt(page,street(rail.x,rail.z+1.0));
  await target(page,"board").click();
  await expect(main(page)).toHaveAttribute("data-room","car");
  await resumeAt(page,{x:0,z:-1.7,room:"car"});
  await exchange(page,"room-note");
  await expect(main(page)).toHaveAttribute("data-room","quay");
  await resumeAt(page,{x:quayLocker.x,z:quayLocker.z+.9,room:"quay"});
  await exchange(page,"quay-locker");
  await resumeAt(page,{x:quayDesk.x,z:quayDesk.z+1.0,room:"quay"});
  await exchange(page,"room-note");
  await resumeAt(page,{x:quayGate.x,z:quayGate.z-1.0,room:"quay"});
  await target(page,"exit-room").click();
  await expect(main(page)).toHaveAttribute("data-room","street");
  await resumeAt(page,street(tower.x,tower.z+2));
  await exchange(page,"tower");
  await expect(page.getByRole("dialog",{name:"The city hears you"})).toBeVisible();
  await page.getByRole("button",{name:"Credits"}).click();
  await expect(page.getByRole("dialog",{name:"Credits"})).toBeVisible();
  const progress=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)!),saveKey) as Progress;
  expect(progress).toMatchObject({stage:stages.finished,coins:1,items:["spool","permit","fuse","route","blank","recording"],ending:0});
});

test("title ink, rendering controls, and a resident change the saved weather",async({page})=>{
  test.setTimeout(130_000);
  await page.addInitScript(({saveKey,p})=>{
    localStorage.setItem("soft-signal.settings.v1",JSON.stringify({volume:0,reduced:false,instantText:true}));
    if(!localStorage.getItem(saveKey))localStorage.setItem(saveKey,JSON.stringify(p));
  },{saveKey,p:{...newProgress(),checkpoint:{x:1.52,z:.1,room:"tea"}}});
  await page.goto("/");
  const title=page.getByRole("heading",{name:"Undertone"});
  await expect(title).toBeVisible();
  const word=await title.boundingBox();
  if(!word)throw Error("title had no layout");
  await page.mouse.move(word.x+word.width*.34,word.y+word.height*.48);
  await page.mouse.move(word.x+word.width*.61,word.y+word.height*.53,{steps:4});
  await expect.poll(async()=>+(await page.locator("feDisplacementMap").getAttribute("scale")??0),{intervals:[50,100,200],timeout:2000}).toBeGreaterThan(0);
  await page.getByRole("button",{name:"Settings",exact:true}).click();
  await page.getByLabel("Render resolution").selectOption("60");
  await page.getByLabel("Frame-rate limit").selectOption("24");
  await page.getByLabel("Dynamic shadows").uncheck();
  await page.getByLabel("High-contrast text").check();
  await page.getByRole("button",{name:"Close",exact:true}).click();
  await page.getByRole("button",{name:"Continue",exact:true}).click();
  await expect(main(page)).toHaveAttribute("data-room","tea",{timeout:45000});
  await expect(main(page)).toHaveClass(/high-contrast/);
  await expect(page.locator("canvas.city")).toHaveAttribute("data-world",/"fpsLimit":24,"scale":0.6,"shadow":false/);
  const before=+(await main(page).getAttribute("data-weather")??0);
  await exchange(page,"resident");
  await expect.poll(async()=>+(await main(page).getAttribute("data-weather")??0)).toBeLessThan(before);
  const p=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)!),saveKey) as Progress;
  expect(p.encounters.tea).toBe(0);
  expect(p.weather).toBe(before-9);
});

test("the original orbit limits and camera-relative movement work",async({page})=>{
  test.setTimeout(100_000);
  await preferences(page,true);
  await page.addInitScript(({saveKey,p})=>{
    if(!localStorage.getItem(saveKey))localStorage.setItem(saveKey,JSON.stringify(p));
  },{saveKey,p:{...newProgress(),checkpoint:street(0,14.9)}});
  await page.goto("/");
  await page.getByRole("button",{name:"Continue",exact:true}).click();
  const canvas=page.locator("canvas.city");
  await expect(main(page)).toHaveAttribute("data-view","city",{timeout:30000});
  const camera=async()=>JSON.parse((await canvas.getAttribute("data-world"))??"{}") as {x:string;yaw:number;pitch:number};
  await expect.poll(async()=>(await camera()).pitch).toBeCloseTo(.31,2);
  await page.mouse.move(490,475);
  await page.mouse.down();
  await page.mouse.move(490,100,{steps:6});
  await page.mouse.up();
  await expect.poll(async()=>(await camera()).pitch).toBeCloseTo(.14,2);
  await page.mouse.move(490,100);
  await page.mouse.down();
  await page.mouse.move(490,475,{steps:6});
  await page.mouse.up();
  await expect.poll(async()=>(await camera()).pitch).toBeCloseTo(.78,2);
  const before=await camera();
  await page.keyboard.down("q");
  await expect.poll(async()=>(await camera()).yaw,{timeout:10000}).toBeLessThan(before.yaw-.7);
  await page.keyboard.up("q");
  await page.keyboard.down("w");
  await expect.poll(async()=>Number((await camera()).x),{timeout:10000}).toBeGreaterThan(Number(before.x)+.65);
  await page.keyboard.up("w");
});

test("an Undertone save can move to a fresh browser storage origin",async({page})=>{
  await preferences(page,true);
  await page.goto("/");
  await expect(page.getByRole("button",{name:"Continue",exact:true})).toBeDisabled();
  await page.getByRole("button",{name:"Settings",exact:true}).click();
  const source={...newProgress(),checkedIn:true,stage:2,weather:39,checkpoint:{room:"tea" as const,x:0,z:3}};
  await page.locator('input[type="file"]').setInputFiles({
    name:"undertone-save.json",mimeType:"application/json",
    buffer:Buffer.from(JSON.stringify({format:"undertone-save",version:1,progress:source})),
  });
  await expect(page.getByRole("dialog",{name:"Import this save?"})).toBeVisible();
  await page.getByRole("button",{name:"Import story",exact:true}).click();
  await expect(page.getByRole("status")).toContainText("Save imported");
  const pendingDownload=page.waitForEvent("download");
  await page.getByRole("button",{name:"Download save",exact:true}).click();
  expect((await pendingDownload).suggestedFilename()).toBe("undertone-save.json");
  await page.getByRole("button",{name:"Close",exact:true}).click();
  await page.getByRole("button",{name:"Continue",exact:true}).click();
  await expect(main(page)).toHaveAttribute("data-room","tea",{timeout:35000});
  await expect(main(page)).toHaveAttribute("data-story-stage","2");
  await expect(main(page)).toHaveAttribute("data-weather","39");
});
