import { test, expect, type Page } from "@playwright/test";
import { initialStory, SAVE_KEY, type Story } from "../src/game/state";
async function setup(page: Page, story?: Story, instant = true) {
  await page.goto("/");
  await page.evaluate(
    ({ story, key, instant }) => {
      localStorage.clear();
      localStorage.setItem(
        "colorless.settings.v1",
        JSON.stringify({
          audio: false,
          reducedMotion: true,
          textSpeed: instant ? "instant" : "gentle",
          largeText: false,
          musicVolume: 0.55,
          voiceVolume: 0.55,
        }),
      );
      if (story)
        localStorage.setItem(key, JSON.stringify({ version: 2, story }));
    },
    { story, key: SAVE_KEY, instant },
  );
  await page.reload();
  await page.evaluate(() => document.fonts.ready);
}
async function travel(page: Page, id: string) {
  await expect(page.locator(".stage")).toHaveAttribute(
    "data-transition",
    "false",
    { timeout: 12000 },
  );
  if (await page.evaluate(() => !!document.pointerLockElement))
    await page.keyboard.press("p");
  else await page.getByRole("button", { name: "Places", exact: true }).click();
  await page.locator(`[data-place="${id}"]`).click();
  try {
    await expect(page.locator(".walking-note")).toHaveCount(0, {timeout:23000});
  } catch(e) {
    const diagnostics=await page.locator("canvas.world").getAttribute("data-diagnostics").catch(()=>null);
    throw Error(`Walking to ${id} did not finish: ${diagnostics}`,{cause:e});
  }
  try {
    await expect(page.locator(".interaction-prompt")).toBeVisible({ timeout: 5000 });
  } catch (e) {
    const diagnostics = await page.locator("canvas.world").getAttribute("data-diagnostics");
    throw Error(`No interaction prompt for ${id}: ${diagnostics}`, { cause: e });
  }
  await page.keyboard.press("e");
  await expect(page.locator(".stage")).toHaveAttribute(
    "data-transition",
    "false",
    { timeout: 12000 },
  );
  await expect
    .poll(() =>
      page.locator(".world-fade").evaluate((e) => getComputedStyle(e).opacity),
    )
    .toBe("0");
}
async function clearDialogue(page: Page, choice = 0) {
  for (let i = 0; i < 80; i++) {
    const d = page.locator(".dialogue");
    if (!(await d.count())) return;
    const choices = d.locator(".choices button");
    if (await choices.count()) await choices.nth(choice).click();
    else await page.keyboard.press("Enter");
    await page.waitForTimeout(35);
  }
  throw Error("Dialogue did not finish");
}
const tomorrow: Story = {
  ...initialStory,
  incident: true,
  blankPage: true,
  rested: true,
  scene: "tomorrow",
  bag: true,
  mina: true,
  board: true,
  tory: true,
  pieces: 3,
  gardenDone: true,
  approach: "morning",
  journalPacked: true,
};
test("complete first-person story, reflection, paper garden, bedtime, honest ending and replay", async ({
  page,
}) => {
  test.setTimeout(600000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await setup(page);
  await page.getByRole("button", { name: "Begin the story" }).click();
  await page.screenshot({ path: ".impeccable/review/bedroom.png" });
  await travel(page, "bag");
  await clearDialogue(page);
  await travel(page, "door");
  await clearDialogue(page);
  await expect(page.locator(".objective")).toContainText("blank notebook");
  await travel(page, "notebook");
  await expect(
    page.getByRole("dialog", { name: "Nothing comes out." }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Stay with the page" }).click();
  await clearDialogue(page);
  await travel(page, "door");
  await expect(page.locator(".scene-time")).toContainText("HALLWAY");
  await travel(page, "board");
  await clearDialogue(page);
  await travel(page, "mina");
  await page.screenshot({ path: ".impeccable/review/hallway.png" });
  await clearDialogue(page, 1);
  await travel(page, "outside");
  await page.screenshot({ path: ".impeccable/review/courtyard.png" });
  await travel(page, "tory");
  await page.screenshot({ path: ".impeccable/review/conversation.png" });
  await clearDialogue(page);
  for (let i = 0; i < 3; i++) {
    await travel(page, "pieces");
    await travel(page, "display");
    await clearDialogue(page);
  }
  await page.screenshot({ path: ".impeccable/review/paper-garden.png" });
  await travel(page, "home");
  await travel(page, "journal");
  await page.getByRole("button", { name: "I’d rather write it down." }).click();
  await page.getByRole("button", { name: "Keep these words" }).click();
  await clearDialogue(page);
  await travel(page, "pack");
  await clearDialogue(page);
  await travel(page, "bed");
  await expect(page.locator(".spoken")).toContainText("quilt");
  await clearDialogue(page);
  await expect(page.locator(".scene-time")).toContainText("TUESDAY", {
    timeout: 20000,
  });
  await expect
    .poll(
      () =>
        page
          .locator(".world-fade")
          .evaluate((e) => getComputedStyle(e).opacity),
      { timeout: 15000 },
    )
    .toBe("0");
  await travel(page, "route-tory");
  await clearDialogue(page);
  await travel(page, "bench");
  await page.screenshot({ path: ".impeccable/review/bench.png" });
  await clearDialogue(page);
  await expect(page.locator(".ending")).toBeVisible();
  for (let i = 0; i < 4; i++) await page.keyboard.press("Enter");
  await expect(page.locator(".end-credits")).toBeVisible();
  await page.screenshot({ path: ".impeccable/review/credits.png" });
  await page.getByRole("button", { name: "Play again" }).click();
  await page.getByRole("button", { name: "Begin again" }).click();
  await expect(page.locator(".scene-time")).toContainText("BEFORE SCHOOL");
  expect(errors).toEqual([]);
});
for (const route of ["Mina", "Tory", "Ms. Iris"])
  test(`${route} final route and restore`, async ({ page }) => {
    await setup(page, {
      ...tomorrow,
      approach:
        route === "Mina"
          ? "listen"
          : route === "Ms. Iris"
            ? "explain"
            : "written",
    });
    await page.getByRole("button", { name: "Continue your story" }).click();
    await travel(
      page,
      route === "Mina"
        ? "route-mina"
        : route === "Tory"
          ? "route-tory"
          : "route-iris",
    );
    await clearDialogue(page, 1);
    await expect(page.locator(".objective")).toContainText(route === "Ms. Iris" ? "quiet minute" : `Sit with ${route}`);
    await page.reload();
    await page.getByRole("button", { name: "Continue your story" }).click();
    await expect(page.locator(".objective")).toContainText(route === "Ms. Iris" ? "quiet minute" : `Sit with ${route}`);
  });
test("title desktop/mobile, supplied art, fullscreen, sound controls and touch movement", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await setup(page);
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.waitForTimeout(250);
  await page.screenshot({ path: ".impeccable/review/desktop.png" });
  const img = await page.request.get("/art/character-sheet.png");
  expect(img.ok()).toBe(true);
  await page.keyboard.press("f");
  await expect
    .poll(() => page.evaluate(() => !!document.fullscreenElement))
    .toBe(true);
  await page.keyboard.press("f");
  await page.getByRole("button", { name: "Settings", exact: true }).click();
  await page.getByLabel("Sound Piano and sounds").check();
  await page.getByRole("slider", { name: "Music volume" }).fill("0.35");
  await page
    .getByRole("slider", { name: "Sound effects volume" })
    .fill("0.25");
  await page.getByRole("button", { name: "Back to the story" }).click();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: ".impeccable/review/mobile.png" });
  await page.getByRole("button", { name: "Begin the story" }).click();
  await page
    .getByRole("button", { name: "Move forward" })
    .dispatchEvent("pointerdown", { pointerId: 1 });
  await page
    .getByRole("button", { name: "Move forward" })
    .dispatchEvent("pointercancel", { pointerId: 1 });
  await expect(page.locator(".portrait-hint")).toBeVisible();
  const mobilePlaces=page.getByRole("button",{name:"Find a place",exact:true});
  await expect(mobilePlaces).toBeEnabled();
  await mobilePlaces.click();
  await expect(page.locator('[data-place="notebook"]')).toBeVisible();
  await mobilePlaces.click();
  await page.screenshot({ path: ".impeccable/review/mobile-exploration.png" });
  await travel(page, "notebook");
  await expect(page.locator(".portrait-hint")).toHaveCount(0);
  await page.screenshot({ path: ".impeccable/review/mobile-dialogue.png" });
  await clearDialogue(page);
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toBeVisible();
  expect(errors).toEqual([]);
});
test("journal, mid-garden recovery, safe continue and malformed storage", async ({
  page,
}) => {
  await setup(page, {
    ...tomorrow,
    scene: "garden",
    gardenDone: false,
    connected: null,
    approach: null,
    journalPacked: false,
    rested: false,
  });
  await page.getByRole("button", { name: "Continue your story" }).click();
  await travel(page, "display");
  await clearDialogue(page);
  await travel(page, "home");
  await travel(page, "journal");
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.getByRole("button", { name: "This morning…" }).click();
  await page.screenshot({ path: ".impeccable/review/journal.png" });
  await page.getByRole("button", { name: "Keep these words" }).click();
  await clearDialogue(page);
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Save & return to title" }).click();
  await page.reload();
  await page.getByRole("button", { name: "Continue your story" }).click();
  await expect(page.locator(".objective")).toContainText("schoolbag");
  await page.evaluate((key) => localStorage.setItem(key, "invalid"), SAVE_KEY);
  await page.reload();
  await expect(
    page.getByRole("button", { name: "Continue your story" }),
  ).toHaveCount(0);
});
test("typewriter confirmation and keyboard choices stay synchronized", async ({
  page,
}) => {
  await setup(
    page,
    {
      ...initialStory,
      scene: "hallway",
      bag: true,
      incident: true,
      blankPage: true,
    },
    false,
  );
  await page.getByRole("button", { name: "Continue your story" }).click();
  await travel(page, "mina");
  await page.keyboard.press("Enter");
  await page.keyboard.press("Enter");
  await page.keyboard.press("Enter");
  await expect(page.locator(".choices")).toBeVisible();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(page.locator(".spoken .sr-only")).toContainText("Just tired.");
});

test("licensed piano decodes, streams audible audio, persists mute, and offers effects control", async ({ page }) => {
  await setup(page);
  await page.evaluate(() => {
    const native=window.AudioContext;
    const target=window as unknown as { __analyser:AnalyserNode; __sourceStarted:boolean; __hasLoop:boolean };
    window.AudioContext=class extends native {
      analyser:AnalyserNode;
      constructor(){
        super();
        this.analyser=super.createAnalyser();
        this.analyser.fftSize=2048;
        this.analyser.connect(super.destination);
        target.__analyser=this.analyser;
      }
      get destination(){ return (this.analyser||super.destination) as AudioDestinationNode; }
      createBufferSource(){
        const source=super.createBufferSource();
        const start=source.start.bind(source);
        source.start=(when,offset,duration)=>{
          target.__sourceStarted=true;
          target.__hasLoop=source.loop&&Math.abs((source.buffer?.duration??0)-25)<.12;
          return start(...[when,offset,duration].filter((n):n is number=>typeof n==="number") as []);
        };
        return source;
      }
    };
  });
  const rms=()=>page.evaluate(()=>{
    const a=(window as unknown as {__analyser:AnalyserNode}).__analyser;
    if(!a)return 0;
    const d=new Float32Array(a.fftSize);
    a.getFloatTimeDomainData(d);
    return Math.sqrt(d.reduce((s,v)=>s+v*v,0)/d.length);
  });
  await page.getByRole("button",{name:"Settings",exact:true}).click();
  await page.getByLabel("Sound Piano and sounds").check();
  await expect.poll(()=>page.evaluate(()=>(window as unknown as {__hasLoop:boolean}).__hasLoop),{timeout:20000}).toBe(true);
  await expect.poll(rms,{timeout:15000}).toBeGreaterThan(.00002);
  const effects=page.getByRole("slider",{name:"Sound effects volume"});
  await effects.press("Home");
  for(let i=0;i<4;i++) await effects.press("ArrowRight");
  await expect(effects).toHaveValue("0.2");
  await page.keyboard.press("m");
  await expect.poll(rms,{timeout:3500}).toBeLessThan(.000001);
  await page.reload();
  await page.getByRole("button",{name:"Settings",exact:true}).click();
  await expect(page.getByLabel("Sound Piano and sounds")).not.toBeChecked();
  await expect(page.getByRole("slider",{name:"Sound effects volume"})).toHaveValue("0.2");
});
test("true 3D mouse-look, fixed model orientation, physical doors and a persistent notebook", async ({
  page,
}) => {
  test.setTimeout(180000);
  await setup(page, {
    ...initialStory,
    scene: "morning",
    bag: true,
    incident: true,
    blankPage: true,
  });
  await page.getByRole("button", { name: "Continue your story" }).click();
  await page.getByRole("button", { name: "Click once to look freely" }).click();
  await expect
    .poll(() => page.evaluate(() => !!document.pointerLockElement))
    .toBe(true);
  const before = await page
    .locator("canvas.world")
    .getAttribute("data-diagnostics");
  await page.mouse.move(300, 240);
  await expect
    .poll(async () => {
      const d = JSON.parse(
        (await page.locator("canvas.world").getAttribute("data-diagnostics"))!,
      );
      return d.yaw;
    })
    .not.toBe(JSON.parse(before!).yaw);
  await page.keyboard.press("Escape");
  if (await page.getByRole("dialog", { name: "A moment to breathe" }).count())
    await page.getByRole("button", { name: "Keep going" }).click();
  await travel(page, "door");
  await expect(page.locator(".scene-time")).toContainText("HALLWAY");
  await page.keyboard.press("j");
  await page
    .getByRole("button", { name: "Collected moments", exact: true })
    .click();
  await page
    .getByRole("textbox", { name: "A page of your own" })
    .fill("My words matter. Even if I need a minute.");
  await page.getByRole("button", { name: "Keep my note" }).click();
  await expect(page.getByRole("status")).toContainText("note is kept");
  await page.reload();
  await page.getByRole("button", { name: "Continue your story" }).click();
  await page.keyboard.press("j");
  await page
    .getByRole("button", { name: "Collected moments", exact: true })
    .click();
  await expect(page.getByRole("textbox")).toHaveValue(
    "My words matter. Even if I need a minute.",
  );
});

test("all modeled interactions have reachable unobstructed surfaces", async ({
  page,
}) => {
  test.setTimeout(120000);
  await page.route("**/src/main.tsx", (r) =>
    r.fulfill({ contentType: "application/javascript", body: "" }),
  );
  await page.goto("/");
  const failures = await page.evaluate(async () => {
    const { World3D } = await import("/src/game/three/world.ts");
    const { initialStory } = await import("/src/game/state.ts");
    const { places, pathTo, spawnCamera, approachPoint, angleTo } =
      await import("/src/game/camera.ts");
    const base = {
      ...initialStory,
      incident: true,
      blankPage: true,
      bag: true,
    };
    const variants = [
      initialStory,
      { ...base, scene: "hallway" },
      { ...base, scene: "garden" },
      { ...base, scene: "garden", tory: true },
      { ...base, scene: "garden", tory: true, pieces: 1 },
      { ...base, scene: "garden", tory: true, pieces: 2 },
      { ...base, scene: "garden", tory: true, carrying: true },
      { ...base, scene: "garden", tory: true, pieces: 3, gardenDone: true },
      { ...base, scene: "evening", journalPacked: true },
      { ...base, scene: "tomorrow" },
      { ...base, scene: "tomorrow", connected: "Tory" },
    ];
    const world = new World3D(
        document.createElement("canvas"),
        initialStory,
        false,
      ),
      failures = [];
    for (const story of variants) {
      world.rebuild(story, false);
      for (const p of places(story)) {
        const a = world.anchor(p.id);
        if (!a) {
          failures.push(`${story.scene}:${p.id} missing anchor`);
          continue;
        }
        const target = { ...p, worldX: a.x, z: a.z };
        const path = pathTo(
          story.scene,
          spawnCamera(story.scene),
          approachPoint(target, story.scene, world.colliders()),
          world.colliders(),
        );
        if (!path.length) {
          failures.push(`${story.scene}:${p.id} unreachable`);
          continue;
        }
        const cam = path.at(-1),
          yaw = angleTo(cam, a),
          pitch = Math.atan2(a.y - 1.64, Math.hypot(a.x - cam.x, a.z - cam.z));
        world.setCamera({ ...cam, yaw }, pitch);
        if (world.focused(story)?.id !== p.id)
          failures.push(`${story.scene}:${p.id} obstructed`);
      }
    }
    world.dispose();
    return failures;
  });
  expect(failures).toEqual([]);
});

test("roof takeoff, grounded return, touch jump, and save reload", async ({ page, browser }) => {
  test.setTimeout(210000);
  await page.setViewportSize({ width: 540, height: 340 });
  const roof: Story = {
    ...tomorrow, scene: "garden", rested: false, gardenDone: false, pieces: 0,
    approach: null, journalPacked: false, connected: null,
  };
  async function checkJump(target: Page, jump: () => Promise<void>) {
    const canvas = target.locator("canvas.world");
    await expect.poll(async () => JSON.parse((await canvas.getAttribute("data-diagnostics"))!).nav.active).toBe(true);
    await canvas.evaluate((element) => {
      const node = element as HTMLCanvasElement;
      node.dataset.jumpPeak = "0";
      const observer = new MutationObserver(() => {
        const frame = JSON.parse(node.dataset.diagnostics || "{}").nav?.jump;
        if (!frame) return;
        node.dataset.jumpPeak = String(Math.max(Number(node.dataset.jumpPeak), frame.height));
        if (frame.grounded && Number(node.dataset.jumpPeak) > 0.10) {
          node.dataset.jumpLanding = String(frame.height);
          observer.disconnect();
        }
      });
      observer.observe(node, { attributes: true, attributeFilter: ["data-diagnostics"] });
    });
    await jump();
    await expect(canvas).toHaveAttribute("data-jump-landing", "0", { timeout: 20000 });
  }
  await setup(page, roof);
  await page.getByRole("button", { name: "Continue your story" }).click();
  await checkJump(page, () => page.keyboard.press("Space"));
  await page.reload();
  await page.getByRole("button", { name: "Continue your story" }).click();
  await expect(page.locator(".scene-time")).toContainText("COURTYARD");
  const context = await browser.newContext({ hasTouch: true, isMobile: true, viewport: { width: 322, height: 460 } });
  try {
    const mobile = await context.newPage();
    await setup(mobile, roof);
    await mobile.getByRole("button", { name: "Continue your story" }).tap();
    await checkJump(mobile, () => mobile.getByRole("button", { name: "Jump", exact: true }).tap());
  } finally {
    await context.close();
  }
});
