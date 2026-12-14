import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { chromium } from "@playwright/test";
import { createServer } from "vite";
import { route } from "./garden/story.js";

// Accelerate travel on a test-only server. Touch contacts, on-screen buttons,
// dialogue choices, and checkpoint reloads still use the browser's actual UI.
const server = await createServer({
  cacheDir: "/tmp/undertone-vite-touch",
  server: { host: "127.0.0.1", port: 5333, hmr: false },
  plugins: [
    {
      name: "touch-route-fixture",
      transform(code, id) {
        if (!id.endsWith("/garden/main.js")) return;
        return code
          .replace(
            /renderer\.setAnimationLoop\(frame\)/,
            `
        window.touchGame = {
          pose: () => ({input: {...touch.input}, yaw, height, state, position: hero.actor.position.toArray(), step: progress.step, fov: camera.fov }),
          tick: (count) => { for(let i=0;i<count;i++){time+=1/60;move(1/60);} },
          guide: () => look,
          walk: () => {
            let stuck=0;
            for(let i=0;i<1400&&distance()>3.3;i++){
              const p=hero.actor.position.clone();
              face();
              if(stuck) yaw+=1.22;
              time+=.04;move(.04);
              if(p.distanceTo(hero.actor.position)<.06)stuck=12;
              else if(stuck)stuck--;
            }
            if(distance()>3.8) throw new Error('Stuck with touch input at '+progress.step);
            follow(1/60);
          },
          page: () => current(),
          nearBud: () => { hero.actor.position.set(5,ground(5,32),32); follow(1/60); },
          draw: () => { snap=true; window.renderTestFrame=true; follow(1/60); window.renderTestFrame=false; },
        };
      `,
          )
          .replace(
            "renderer.render(scene, camera);",
            "if(window.renderTestFrame)renderer.render(scene, camera);",
          )
          .replace(
            "    antialias: true,",
            "    antialias: true, preserveDrawingBuffer: true,",
          );
      },
    },
  ],
});
await server.listen();
const browser = await chromium.launch({
  executablePath:
    process.env.CHROMIUM_PATH ||
    (existsSync("/usr/lib/chromium/chromium")
      ? "/usr/bin/chromium"
      : undefined),
  args: ["--enable-unsafe-swiftshader"],
});
const page = await browser.newPage({
  viewport: { width: 390, height: 700 },
  deviceScaleFactor: 2.75,
  hasTouch: true,
  isMobile: true,
  reducedMotion: "reduce",
});
const errors = [];
const get = (id) => page.locator("#" + id);
const byName = (name) => page.getByRole("button", { name, exact: true });
const pose = () => page.evaluate(() => window.touchGame.pose());
page.on("pageerror", (error) => errors.push(error.message));
page.on("console", (event) => {
  if (event.type() === "error") errors.push(event.text());
});
await page.addInitScript(() => localStorage.setItem("undertone-mute", "yes"));
const cdp = await page.context().newCDPSession(page);
const dispatch = (type, touchPoints = []) =>
  cdp.send("Input.dispatchTouchEvent", { type, touchPoints });

async function go(direction = -50) {
  const box = await get("touch-stick").boundingBox();
  assert.ok(box);
  const point = { x: box.x + box.width / 2, y: box.y + box.height / 2, id: 1 };
  await dispatch("touchStart", [point]);
  const pushed = { ...point, y: point.y + direction };
  await dispatch("touchMove", [pushed]);
  return pushed;
}
async function fit() {
  const { width, height } = page.viewportSize();
  for (const id of [
    "touch-stick",
    "touch-guide",
    "touch-pause",
    "touch-jump",
    "touch-twirl",
  ]) {
    const box = await get(id).boundingBox();
    assert.ok(
      box &&
        box.x >= 0 &&
        box.y >= 0 &&
        box.x + box.width <= width + 1 &&
        box.y + box.height <= height + 1,
      `${id} must fit ${width}x${height}`,
    );
    assert.ok(box.width >= 44 && box.height >= 44);
  }
}
try {
  await page.goto(server.resolvedUrls.local[0]);
  await byName("New story").tap();
  await byName("Next").tap();
  await byName("Next").tap();
  await byName("Enter the garden").tap();
  await get("touch-stick").waitFor();
  await fit();
  assert.equal((await pose()).fov, 76);
  assert.equal(await page.evaluate(() => document.pointerLockElement), null);

  // Real two-finger browser input: walk with the left thumb while turning with
  // the right. Interrupted gestures must release both controls.
  const initial = await pose();
  const walking = await go();
  assert.ok((await pose()).input.y < -0.85);
  const pointer = { x: 283, y: 300, id: 2 };
  assert.equal(
    await page.evaluate(
      ({ x, y }) => document.elementFromPoint(x, y)?.id,
      pointer,
    ),
    "touch-look",
  );
  await dispatch("touchStart", [walking, pointer]);
  await dispatch("touchMove", [walking, { ...pointer, x: 302 }]);
  await dispatch("touchMove", [walking, { ...pointer, x: 325 }]);
  await page.waitForFunction(
    (yaw) => Math.abs(window.touchGame.pose().yaw - yaw) > 0.11,
    initial.yaw,
    { timeout: 3000 },
  );
  const steered = await pose();
  assert.ok(steered.input.y < -0.85);
  assert.ok(Math.abs(steered.yaw - initial.yaw) > 0.11);
  await page.evaluate(() => window.touchGame.tick(20));
  assert.ok(
    Math.hypot(
      ...(await pose()).position.map((p, i) => p - initial.position[i]),
    ) > 0.5,
  );
  await dispatch("touchCancel");
  assert.deepEqual((await pose()).input, { x: 0, y: 0 });
  await byName("Jump").tap();
  assert.ok((await pose()).height > 0);
  await page.evaluate(() => window.touchGame.tick(75));
  assert.equal((await pose()).height, 0);
  await byName("Guide to next stop").tap();
  assert.equal(await page.evaluate(() => window.touchGame.guide()), true);

  await page.evaluate(() => window.touchGame.nearBud());
  await byName("Open bud").tap();
  assert.deepEqual(
    await page.evaluate(
      () => JSON.parse(localStorage.getItem("undertone.letter.1")).buds,
    ),
    [0],
  );
  await byName("Pause and open satchel").tap();
  await byName("Settings").tap();
  assert.equal(
    await page.getByRole("radio", { name: "Instant" }).isChecked(),
    true,
  );
  await page.getByText("Fast", { exact: true }).tap();
  assert.equal(
    await page.getByRole("radio", { name: "Fast" }).isChecked(),
    true,
  );
  await page.getByText("Instant", { exact: true }).tap();
  await byName("Back").tap();
  await byName("Return to path").tap();

  if (process.env.TOUCH_SCREENSHOTS) {
    await page.evaluate(() => window.touchGame.draw());
    await page.screenshot({ path: "/tmp/undertone-touch-portrait.jpg" });
  }
  await page.setViewportSize({ width: 740, height: 365 });
  await fit();
  assert.equal((await pose()).fov, 65);
  if (process.env.TOUCH_SCREENSHOTS) {
    await page.evaluate(() => window.touchGame.draw());
    await page.screenshot({ path: "/tmp/undertone-touch-landscape.jpg" });
  }
  await page.setViewportSize({ width: 360, height: 635 });
  await fit();

  for (const [index, stop] of route.entries()) {
    if (stop.optional) continue;
    assert.equal((await pose()).step, index);
    assert.equal(
      await page.locator(".objective strong").textContent(),
      stop.label,
    );
    await go();
    await page.evaluate(() => window.touchGame.walk());
    await dispatch("touchEnd");
    await get("touch-act").tap();
    assert.equal((await pose()).state, "talk");
    if (index === 0 && process.env.TOUCH_SCREENSHOTS) {
      await page.evaluate(() => window.touchGame.draw());
      await page.screenshot({ path: "/tmp/undertone-touch-dialogue.jpg" });
    }
    let choices = 0;
    for (let i = 0; i < 18 && (await pose()).state === "talk"; i++) {
      const line = await page.evaluate(() => window.touchGame.page());
      if (line.order) {
        const button = (n) => page.locator(".letter-choices button").nth(n);
        if (!choices)
          await button((line.order[0] + 1) % line.labels.length).tap();
        await button(line.order[choices++]).tap();
      } else if (line.answers) {
        await page.locator(".letter-choices button").last().tap();
        choices = 0;
      } else {
        await page.locator(".letter-next").tap();
        choices = 0;
      }
    }
    assert.notEqual((await pose()).state, "talk");
    if (index === 2) {
      await page.reload();
      await byName("Continue").tap();
      await get("touch-stick").waitFor();
      assert.equal((await pose()).step, 5);
      assert.equal(await get("prologue").isHidden(), true);
    }
  }
  assert.equal((await pose()).state, "end");
  assert.equal(
    await page.getByText("The next morning", { exact: true }).isVisible(),
    true,
  );
  assert.equal(await page.evaluate(() => visualViewport.scale), 1);
  assert.deepEqual(errors, []);
  console.log(
    "Touch route passed all 26 stops; two-finger input, rotation, pause, jump, buds, save reload, ending.",
  );
} finally {
  await browser.close();
  await server.close();
}
