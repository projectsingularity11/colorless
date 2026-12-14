import { chromium } from "@playwright/test";
import { createServer } from "vite";
import { existsSync } from "node:fs";
import assert from "node:assert/strict";
import { route } from "./garden/story.js";

const required = route.flatMap((stop, index) => (stop.optional ? [] : [index]));
// Replace the draw loop on the test server to simulate travel at a fixed time step.
const server = await createServer({
  server: { port: 5317, host: "127.0.0.1", hmr: false },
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
  flower:()=>{
    const pos=hero.actor.position
    pos.set(5,ground(5,32),32)
    const q=()=>onkeydown({code:"KeyQ",preventDefault(){}})
    q();time+=2;q()
    const near=land.nearBud(pos,progress.buds)
    restore()
    return [near,read().buds]
  },
  bound:()=>{
    restore()
    keys.add("KeyW");keys.add("ShiftLeft")
    for(let j=0;j<30;j++)move(1/60)
    onkeydown({code:"KeyF",preventDefault(){}})
    const prior=hypot(vx,vz)
    onkeydown({code:"Space",preventDefault(){}})
    const speed=hypot(vx,vz)
    move(1/60)
    const v=vy
    onkeydown({code:"Space",preventDefault(){}})
    const denied=v===vy
    for(let j=0;j<55;j++)move(1/60)
    const landed=height
    restore()
    return [speed===prior&&speed>9,denied,landed]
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
  executablePath:
    process.env.CHROMIUM_PATH ||
    (existsSync("/usr/lib/chromium/chromium")
      ? "/usr/bin/chromium"
      : undefined),
  args: ["--enable-unsafe-swiftshader"],
});
try {
  for (const branch of [0, 1]) {
    const p = await b.newPage();
    const errors = [];
    p.on("console", (event) => {
      if (event.type() === "error") errors.push(event.text());
    });
    p.on("pageerror", (e) => errors.push(e));
    await p.goto(server.resolvedUrls.local[0]);
    await p.locator("#day").click();
    assert.equal(await p.locator("#day").getAttribute("aria-pressed"), "true");
    await p.locator("#mail").click();
    await p.getByText("Fold it back up").click();
    if (branch === 0) {
      await p.getByRole("button", { name: "Settings", exact: true }).click();
      await p.getByRole("radio", { name: "Slow", exact: true }).check();
      await p.getByRole("button", { name: "Back", exact: true }).click();
    } else {
      await p.emulateMedia({ reducedMotion: "reduce" });
    }
    await p.getByRole("button", { name: "New story" }).click();
    await p
      .locator("#prologue-title")
      .getByText("Six bells before sundown")
      .waitFor();
    if (branch === 0) {
      await p.getByRole("button", { name: "Next", exact: true }).click();
      assert.equal(
        await p.locator("#prologue-title").textContent(),
        "Two blue envelopes",
      );
      await p.keyboard.press("Enter");
      assert.equal(
        await p.locator("#prologue-title").textContent(),
        "The Unsent Letter",
      );
      await p.getByRole("button", { name: "Enter the garden" }).click();
    } else {
      assert.equal(
        await p
          .locator(".prologue-beat")
          .evaluate((el) => getComputedStyle(el).animationName),
        "none",
      );
      await p.getByRole("button", { name: "Skip intro" }).click();
    }
    await p.waitForFunction(() => window.game?.state() === "play");
    assert.deepEqual(await p.evaluate(() => window.game.bound()), [
      true,
      true,
      0,
    ]);
    assert.deepEqual(await p.evaluate(() => window.game.flower()), [
      false,
      [0],
    ]);
    await p.keyboard.down("Space");
    assert.ok(await p.evaluate(() => window.game.jump() > 0));
    await p.keyboard.up("Space");
    await p.evaluate(() => window.onblur());
    await p.getByText("Silver buds", { exact: true }).click();
    assert.equal(await p.locator(".buds button:enabled").count(), 1);
    await p.locator(".buds button:enabled").click();
    await p.getByText("Back", { exact: true }).click();
    await p.getByText("Return to path").click();
    for (const [visit, i] of required.entries()) {
      assert.equal(await p.evaluate(() => window.game.step()), i);
      assert.equal(
        await p.locator(".objective strong").textContent(),
        route[i].label,
      );
      await p.keyboard.down("w");
      await p.evaluate(() => window.game.walk());
      await p.keyboard.up("w");
      await p.keyboard.press("e");
      assert.equal(
        await p.evaluate(() => window.game.state()),
        "talk",
        "conversation " + i,
      );
      if (i === 0) {
        const fullText = await p
          .locator(".letter-line > .letter-space")
          .textContent();
        if (branch === 0) {
          assert.ok(
            (await p.locator(".letter-ink").textContent()).length <
              fullText.length,
          );
          await p.keyboard.press("e");
          assert.equal(await p.locator(".letter-ink").textContent(), fullText);
          assert.equal(await p.evaluate(() => window.game.step()), 0);
        } else {
          assert.equal(
            await p.locator(".letter-ink").textContent(),
            fullText,
            "reduced motion defaults to Instant",
          );
        }
        await p.keyboard.press("e");
        assert.match(
          await p.locator(".letter-line > .letter-space").textContent(),
          /My|Yes/,
        );
      }
      await p.evaluate((n) => window.game.read(n), branch);
      assert.equal(
        await p.evaluate(() => window.game.step()),
        required[visit + 1] ?? route.length,
      );
      if (i === 2) {
        // A save from the old build at a retired stop keeps its choice and
        // lands safely on the next required one, without replaying the intro.
        await p.evaluate(() => {
          const k = "undertone.letter.1";
          const saved = JSON.parse(localStorage.getItem(k));
          saved.step = 3;
          localStorage.setItem(k, JSON.stringify(saved));
        });
        await p.reload();
        await p.getByRole("button", { name: "Continue", exact: true }).click();
        await p.waitForFunction(() => window.game?.state() === "play");
        assert.equal(await p.evaluate(() => window.game.step()), 5);
        assert.equal(await p.locator("#prologue").isHidden(), true);
        if (branch === 0) {
          await p.evaluate(() => window.onblur());
          await p
            .getByRole("button", { name: "Settings", exact: true })
            .click();
          assert.equal(
            await p
              .getByRole("radio", { name: "Slow", exact: true })
              .isChecked(),
            true,
          );
          await p.getByRole("radio", { name: "Fast", exact: true }).check();
          await p.keyboard.press("Escape");
          await p.getByRole("button", { name: "Resume", exact: true }).click();
        }
      }
    }
    assert.equal(await p.evaluate(() => window.game.state()), "end");
    assert.equal(errors.length, 0, errors.join("\n"));
    console.log("Completed", required.length, "required stops, branch", branch);
    await p.close();
  }
} finally {
  await b.close();
  await server.close();
}
