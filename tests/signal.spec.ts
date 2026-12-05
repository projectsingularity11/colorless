import { test, expect, type Page } from "@playwright/test";
import { tower, wards, wardKeys, type TargetId, type Vec } from "../src/signal/level";

const canvas = (page:Page) => page.locator("canvas.city");
async function world(page:Page) {
  return JSON.parse((await canvas(page).getAttribute("data-world")) ?? "{}") as {
    x:string; y:string; z:string; ground:boolean; people:{ward:string;x:string;z:string}[];
  };
}
async function start(page:Page) {
  await page.addInitScript(() => localStorage.setItem("soft-signal.settings.v1", JSON.stringify({volume:0,reduced:false})));
  await page.goto("/");
  await page.getByRole("heading",{name:"Unsaid"}).waitFor();
  await page.locator("canvas[data-world]").waitFor({state:"attached",timeout:45000});
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("dialog",{name:"Settings"})).toBeVisible();
  await page.keyboard.press("Escape");
  await page.getByRole("button",{name:"New story",exact:true}).click();
  await expect(page.locator("main")).toHaveAttribute("data-view","city");
  await canvas(page).waitFor();
  await expect.poll(async()=>Number.isFinite(+(await world(page)).x)).toBe(true);
}
async function reach(page:Page, position:()=>Promise<Vec>, close=0.8) {
  for(let i=0;i<72;i++){
    const a=await world(page),b=await position();
    const dx=b.x-Number(a.x), dz=b.z-Number(a.z);
    if(Math.hypot(dx,dz)<close)return;
    const side=dx*Math.cos(.07)-dz*Math.sin(.07);
    const front=-(dx*Math.sin(.07)+dz*Math.cos(.07));
    const keys=[...(Math.abs(side)>.35?[side>0?"d":"a"]:[]),...(Math.abs(front)>.35?[front>0?"w":"s"]:[]),...(Math.hypot(dx,dz)>4?["Shift"]:[])];
    for(const k of keys)await page.keyboard.down(k);
    const before=Math.hypot(dx,dz);
    try {
      await expect.poll(async()=>{const now=await world(page);return Math.hypot(+now.x-b.x,+now.z-b.z);},{timeout:1250,intervals:[60,85,110]}).toBeLessThan(Math.max(close,before-.45));
    } catch { /* Probe another direction on the next frame report. */ }
    for(const k of keys)await page.keyboard.up(k);
  }
  throw Error("Could not reach " + JSON.stringify(await position()) + " from " + JSON.stringify(await world(page)));
}
async function interact(page:Page,id:TargetId, withChoice=false) {
  const target=page.locator(`button[data-target="${id}"]`);
  await target.waitFor({timeout:20000});
  await target.click();
  const dialogue=page.getByRole("region",{name:"Conversation"});
  await expect(dialogue).toBeVisible();
  for(let i=0;i<7;i++){
    if(!await dialogue.isVisible())break;
    if(await dialogue.locator(".answer").count()){
      expect(withChoice).toBe(true);
      await page.keyboard.press("ArrowDown");
      await page.keyboard.press("Enter");
    } else await dialogue.locator(".advance").click();
  }
  await expect(dialogue).toHaveCount(0);
}
test("walks the city, checks a patrol, tunes all three relays and finishes the broadcast",async({page})=>{
  test.setTimeout(300_000);
  await page.setViewportSize({ width: 720, height: 480 });
  const errors:string[]=[];
  page.on("pageerror",e=>errors.push(e.message));
  await start(page);
  await expect(page.getByText("Check in at the signal booth",{exact:true})).toBeVisible();
  await expect.poll(async()=>JSON.parse((await canvas(page).getAttribute("data-world"))!).smile).toBe(true);
  await reach(page,async()=>({x:0,z:9}),.54);
  await interact(page,"dispatch");
  await expect(page.getByText("Find Mina at Canal Garden",{exact:true})).toBeVisible();
  await expect.poll(async()=>JSON.parse((await canvas(page).getAttribute("data-world"))!).smile).toBe(false);
  const first=(await world(page)).people.find(p=>p.ward==="market")!;
  await expect.poll(async()=>JSON.stringify((await world(page)).people.find(p=>p.ward==="market")),{timeout:16000}).not.toBe(JSON.stringify(first));
  await reach(page,async()=>({x:1.75,z:9}),.55);
  await reach(page,async()=>({x:1.75,z:5.2}),.60);
  for(const key of wardKeys) await test.step(wards[key].district,async()=>{
    if(key==="market"){
      await reach(page,async()=>({x:-8,z:2.4}),.75);
      await reach(page,async()=>({x:0,z:2.4}),.75);
      await reach(page,async()=>({x:7.5,z:2.4}),.8);
    }
    if(key==="station"){
      await reach(page,async()=>({x:14.15,z:-7.35}),.8);
      await reach(page,async()=>({x:0,z:-7.35}),.9);
    }
    const home=wards[key].home;
    if(key!=="market")await reach(page,async()=>({x:0,z:home.z+3.2}),1);
    await reach(page,async()=>{const person=(await world(page)).people.find(p=>p.ward===key)!;return {x:+person.x,z:+person.z+1.15};},.85);
    await interact(page,key,true);
    const relay=wards[key].relay;
    const side=key==="canal"?1:-1;
    if(key==="station"){
      await reach(page,async()=>({x:3.15,z:-16.5}),.65);
      await reach(page,async()=>({x:3.15,z:relay.z}),.65);
    }else await reach(page,async()=>({x:relay.x+side*2.27,z:relay.z+1.6}),.95);
    await reach(page,async()=>({x:relay.x+side*2.08,z:relay.z}),.46);
    await interact(page,`relay-${key}`);
  });
  await expect(page.locator("main")).toHaveAttribute("data-ward-count","3");
  await reach(page,async()=>({x:0,z:-19}),1.05);
  await reach(page,async()=>({x:tower.x,z:tower.z+2.0}),.95);
  await interact(page,"tower",true);
  await expect(page.getByRole("dialog",{name:"The city hears you"})).toBeVisible();
  await page.getByRole("button",{name:"Stay a little longer"}).click();
  await page.reload();
  await expect(page.getByRole("button",{name:"Continue"})).toBeVisible();
  expect(errors).toEqual([]);
});
test("Space jumps, a map waypoint returns to play and progress survives reload",async({page})=>{
  test.setTimeout(120_000);
  await start(page);
  await canvas(page).evaluate((node)=>{
    const observer = new MutationObserver(()=>{
      const data=JSON.parse((node as HTMLCanvasElement).dataset.world||"{}");
      if(+data.y>.1)(node as HTMLCanvasElement).dataset.takeoff="yes";
      if((node as HTMLCanvasElement).dataset.takeoff==="yes"&&data.ground)(node as HTMLCanvasElement).dataset.landed="yes";
    });
    observer.observe(node,{attributes:true,attributeFilter:["data-world"]});
  });
  await page.keyboard.press("Space");
  await expect(canvas(page)).toHaveAttribute("data-takeoff","yes",{timeout:12000});
  await expect(canvas(page)).toHaveAttribute("data-landed","yes",{timeout:12000});
  await page.keyboard.press("m");
  await page.getByRole("button",{name:"Lantern Market"}).click();
  await expect(page.getByText("Check in at the signal booth",{exact:true})).toBeVisible();
  await page.reload();
  await expect(page.getByRole("button",{name:"Continue"})).toBeVisible();
  await page.getByRole("button",{name:"New story",exact:true}).click();
  await expect(page.getByRole("dialog",{name:"Start a new adventure?"})).toBeVisible();
  await page.getByRole("button",{name:"Keep my story"}).click();
  await expect(page.getByRole("button",{name:"Continue"})).toBeEnabled();
});

test("a real doorway leads into the Tea Stand and back to the street",async({page})=>{
  test.setTimeout(115_000);
  await page.setViewportSize({width:620,height:440});
  await page.addInitScript(()=>{
    localStorage.setItem("soft-signal.settings.v1",JSON.stringify({volume:0,reduced:true}));
    if(!localStorage.getItem("soft-signal.v1"))localStorage.setItem("soft-signal.v1",
      JSON.stringify({met:{},lit:[],checkedIn:true,ending:null,checkpoint:{x:-12,z:17.85,room:null}}));
  });
  await page.goto("/");
  await page.getByRole("button",{name:"Continue",exact:true}).click();
  await expect(page.locator("main")).toHaveAttribute("data-view","city");
  await page.keyboard.down("w");
  await expect(page.locator("main")).toHaveAttribute("data-room","tea",{timeout:15000});
  await page.keyboard.up("w");
  await expect(page.getByText("Explore the room")).toBeVisible();
  await page.keyboard.down("s");
  await expect(page.locator("main")).toHaveAttribute("data-room","street",{timeout:15000});
  await page.keyboard.up("s");
  await expect(page.getByText("Find Mina at Canal Garden")).toBeVisible();
});
