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
  await page.getByRole("button", { name: "Places", exact: true }).click();
  await page.locator(`[data-place="${id}"]`).click();
  await expect(page.locator(".walking-note")).toHaveCount(0, {
    timeout: 15000,
  });
  await expect(page.locator(".interaction-prompt")).toBeVisible({
    timeout: 5000,
  });
  await page.keyboard.press("e");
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
  test.setTimeout(180000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await setup(page);
  await page.getByRole("button", { name: "Begin the story" }).click();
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
  await expect(page.locator(".scene-time")).toContainText("TUESDAY");
  await travel(page, "route-tory");
  await clearDialogue(page);
  await travel(page, "bench");
  await clearDialogue(page);
  await expect(page.locator(".ending")).toBeVisible();
  for (let i = 0; i < 4; i++) await page.keyboard.press("Enter");
  await expect(page.locator(".end-credits")).toBeVisible();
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
    await expect(page.locator(".objective")).toContainText("Sit with Tory");
    await page.reload();
    await page.getByRole("button", { name: "Continue your story" }).click();
    await expect(page.locator(".objective")).toContainText("Sit with Tory");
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
  await page.getByRole("button", { name: "Play in fullscreen" }).click();
  await expect
    .poll(() => page.evaluate(() => !!document.fullscreenElement))
    .toBe(true);
  await page.getByRole("button", { name: "Leave fullscreen" }).click();
  await page.getByRole("button", { name: "Settings", exact: true }).click();
  await page.getByLabel("Sound Original music").check();
  await page.getByRole("slider", { name: "Music volume" }).fill("0.35");
  await page
    .getByRole("slider", { name: "Character voices volume" })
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
  await expect(page.locator('.portrait-hint')).toBeVisible();
  await page.screenshot({path:'.impeccable/review/mobile-exploration.png'});
  await travel(page, "notebook");
  await expect(page.locator('.portrait-hint')).toHaveCount(0);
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

test("original score and mumble voices produce sound; master mute silences the output", async ({
  page,
}) => {
  await setup(page, {
    ...initialStory,
    scene: "hallway",
    bag: true,
    incident: true,
    blankPage: true,
  });
  await page.evaluate(() => {
    const native = window.AudioContext;
    const target = window as unknown as { __analyser: AnalyserNode };
    window.AudioContext = class extends native {
      analyser: AnalyserNode;
      constructor() {
        super();
        this.analyser = super.createAnalyser();
        this.analyser.fftSize = 2048;
        this.analyser.connect(super.destination);
        target.__analyser = this.analyser;
      }
      get destination() {
        return (this.analyser || super.destination) as AudioDestinationNode;
      }
    };
  });
  const rms = () =>
    page.evaluate(() => {
      const a = (window as unknown as { __analyser: AnalyserNode }).__analyser;
      if (!a) return 0;
      const data = new Float32Array(a.fftSize);
      a.getFloatTimeDomainData(data);
      return Math.sqrt(data.reduce((s, v) => s + v * v, 0) / data.length);
    });
  await page.getByRole("button", { name: "Settings", exact: true }).click();
  await page.getByLabel("Sound Original music").check();
  await expect.poll(rms, { timeout: 5000 }).toBeGreaterThan(0.00001);
  await page.getByRole("slider", { name: "Music volume" }).fill("0");
  await page.getByRole("button", { name: "Back to the story" }).click();
  await page.getByRole("button", { name: "Continue your story" }).click();
  await travel(page, "mina");
  await page.keyboard.press("Enter");
  await expect(page.locator(".choices")).toBeVisible();
  await expect.poll(rms, { timeout: 3000 }).toBeGreaterThan(0.00001);
  await page.keyboard.press("m");
  await expect.poll(rms, { timeout: 3000 }).toBeLessThan(0.000001);
});
