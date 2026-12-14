import { chromium } from "@playwright/test";
import { createServer } from "vite";
import { existsSync } from "node:fs";
import assert from "node:assert/strict";
// Replace the draw loop on the test server to simulate travel at a fixed time step.
const server = await createServer({
  server: { port: 5317, host: "127.0.0.1" },
  plugins: [
    {
      name: "test-controls",
      transform(code, id) {
        if (!id.endsWith("/garden/main.js")) return;
        return code.replace(
          /renderer\.setAnimationLoop\(frame\)/,
          `
 window.game={
  step:()=>progress.step,state:()=>state,
  jump:()=>{move(.06);return height},
  bound:()=>{
    restore()
    keys.add("KeyW");keys.add("ShiftLeft")
    for(let j=0;j<30;j++)move(1/60)
    draftUntil=time+4
    onkeydown({code:"Space",preventDefault(){}})
    const speed=hypot(vx,vz)
    move(1/60)
    const v=vy
    onkeydown({code:"Space",preventDefault(){}})
    const denied=v===vy
    for(let j=0;j<55;j++)move(1/60)
    const landed=height
    restore()
    return [speed>10,denied,landed]
  },
  walk:()=>{
   let stuck=0
   for(let i=0;i<1400&&distance()>3.3;i++){
    const p=hero.actor.position.clone()
    face()
    if(stuck)yaw+=1.22
    move(.04)
    if(p.distanceTo(hero.actor.position)<.06)stuck=12
    else if(stuck)stuck--
   }
   if(distance()>3.8)throw new Error('Stuck at '+progress.step+' '+hero.actor.position.toArray())
  },
  read:(branch)=>{
   for(let j=0;state==='talk'&&j<80;j++){
    const line=current()
    if(line.order&&series.length===0)advance((line.order[0]+1)%line.labels.length)
    advance(line.order?line.order[series.length]:branch)
   }
  }
 }`,
        );
      },
    },
  ],
});
await server.listen();
const b = await chromium.launch({
  executablePath: existsSync("/usr/bin/chromium")
    ? "/usr/bin/chromium"
    : undefined,
  args: ["--enable-unsafe-swiftshader"],
});
try {
  for (const branch of [0, 1]) {
    const p = await b.newPage();
    const errors = [];
    p.on("pageerror", (e) => errors.push(e));
    await p.goto(server.resolvedUrls.local[0]);
    await p.locator("nav button").first().click();
    await p.waitForFunction(() => window.game?.state() === "play");
    assert.deepEqual(await p.evaluate(() => window.game.bound()), [
      true,
      true,
      0,
    ]);
    await p.keyboard.down("Space");
    assert.ok(await p.evaluate(() => window.game.jump() > 0));
    await p.keyboard.up("Space");
    await p.evaluate(() => window.onblur());
    await p.getByText("Return to path").click();
    for (let i = 0; i < 35; i++) {
      await p.keyboard.down("w");
      await p.evaluate(() => window.game.walk());
      await p.keyboard.up("w");
      await p.keyboard.press("e");
      assert.equal(
        await p.evaluate(() => window.game.state()),
        "talk",
        "conversation " + i,
      );
      await p.evaluate((n) => window.game.read(n), branch);
      assert.equal(await p.evaluate(() => window.game.step()), i + 1);
      if (i === 7) {
        await p.reload();
        await p.getByText("Continue", { exact: true }).click();
        await p.waitForFunction(() => window.game?.state() === "play");
      }
    }
    assert.equal(await p.evaluate(() => window.game.state()), "end");
    assert.equal(errors.length, 0, errors.join("\n"));
    console.log("Completed 35 stops, branch", branch);
    await p.close();
  }
} finally {
  await b.close();
  await server.close();
}
