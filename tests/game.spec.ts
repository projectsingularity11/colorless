import { test, expect, type Page } from "@playwright/test";
import { initialStory, SAVE_KEY, type Story } from "../src/game/state";
const errors: string[] = [];
async function setup(page: Page, story?: Story) {
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  await page.evaluate(
    ({ story, key }) => {
      localStorage.clear();
      localStorage.setItem(
        "colorless.settings.v1",
        JSON.stringify({
          audio: false,
          reducedMotion: true,
          textSpeed: "instant",
          largeText: false,
        }),
      );
      if (story)
        localStorage.setItem(key, JSON.stringify({ version: 1, story }));
    },
    { story, key: SAVE_KEY },
  );
  await page.reload();
}
async function walk(page: Page, from: number, to: number) {
  if (Math.abs(from - to) < 1) return;
  await page.keyboard.down(to > from ? "d" : "a");
  await page.waitForTimeout((Math.abs(to - from) / 205) * 1000);
  await page.keyboard.up(to > from ? "d" : "a");
}
async function use(page: Page, name: string) {
  const prompt = page.getByRole("button", { name: new RegExp(name) });
  await expect(prompt).toBeVisible();
  await page.keyboard.press("e");
}
async function clearDialogue(page: Page, choice = 0) {
  for (let i = 0; i < 40; i++) {
    const d = page.locator(".dialogue");
    if (!(await d.count())) return;
    const choices = d.locator(".choices button");
    if (await choices.count()) await choices.nth(choice).click();
    else await page.keyboard.press("Enter");
    await page.waitForTimeout(45);
  }
  throw new Error("Dialogue did not finish");
}
const tomorrow: Story = {
  ...initialStory,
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
test("full keyboard story, garden, notebook, pause, continue, ending and replay", async ({
  page,
}) => {
  await setup(page);
  await page.getByRole("button", { name: "Begin the story" }).click();
  await walk(page, 480, 960);
  await use(page, "Pick up your schoolbag");
  await clearDialogue(page);
  await walk(page, 960, 1140);
  await use(page, "Leave for school");
  await clearDialogue(page);
  await expect(page.locator(".scene-time")).toContainText("HALLWAY");
  await walk(page, 180, 520);
  await use(page, "Read the notice");
  await clearDialogue(page);
  await walk(page, 520, 815);
  await use(page, "Talk to Mina");
  await expect(page.locator(".unsaid")).toContainText(
    "Not ready to say this yet.",
  );
  await clearDialogue(page, 1);
  await walk(page, 815, 1130);
  await use(page, "Go to the courtyard");
  await expect(page.locator(".scene-time")).toContainText("COURTYARD");
  await walk(page, 280, 680);
  await use(page, "Talk to Tory");
  await clearDialogue(page);
  let x = 680;
  for (let i = 0; i < 3; i++) {
    await walk(page, x, 825);
    await use(page, "Pick up a paper");
    await walk(page, 825, 1035);
    await use(page, "Place the paper");
    if (i === 2) await clearDialogue(page);
    x = 1035;
  }
  await expect(page.locator(".objective")).toContainText("evening");
  await page.screenshot({ path: ".impeccable/review/courtyard.png" });
  await walk(page, 1035, 1150);
  await use(page, "Head home");
  await walk(page, 470, 620);
  await use(page, "Open your notebook");
  await page.getByRole("button", { name: "I’d rather write it down." }).click();
  await page.getByRole("button", { name: "Keep these words" }).click();
  await clearDialogue(page);
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.getByRole("button", { name: "Save & return to title" }).click();
  await page.reload();
  await page.getByRole("button", { name: "Continue your story" }).click();
  await walk(page, 470, 960);
  await use(page, "Put your notebook in the bag");
  await clearDialogue(page);
  await use(page, "Rest until morning");
  await walk(page, 230, 700);
  await use(page, "Talk to Tory");
  await expect(page.locator(".dialogue")).toContainText(
    "Can I tell you something",
  );
  await page.keyboard.press("Enter");
  await page.keyboard.press("Enter");
  await expect(page.locator(".spoken")).toContainText(
    "I wrote something down.",
  );
  await clearDialogue(page);
  await walk(page, 700, 650);
  await use(page, "Sit with Tory");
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
  test(`${route} route and saved checkpoint`, async ({ page }) => {
    await setup(page, {
      ...tomorrow,
      approach:
        route === "Ms. Iris"
          ? "explain"
          : route === "Mina"
            ? "listen"
            : "morning",
    });
    await page.getByRole("button", { name: "Continue your story" }).click();
    const x = route === "Mina" ? 370 : route === "Tory" ? 700 : 1020;
    await walk(page, 230, x);
    await use(page, `Talk to ${route.replace(".", "\\.")}`);
    await clearDialogue(page, route === "Ms. Iris" ? 2 : 1);
    await expect(page.locator(".objective")).toContainText("Sit with Tory");
    const saved = await page.evaluate(
      (key) => JSON.parse(localStorage.getItem(key)!),
      SAVE_KEY,
    );
    expect(saved.story.connected).toBe(route);
    await page.reload();
    await page.getByRole("button", { name: "Continue your story" }).click();
    await expect(page.locator(".objective")).toContainText("Sit with Tory");
    expect(errors).toEqual([]);
  });
test("desktop and mobile composition, settings, malformed saves and held inputs", async ({
  page,
}) => {
  await setup(page);
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.screenshot({ path: ".impeccable/review/desktop.png" });
  await page.getByRole("button", { name: "Settings", exact: true }).click();
  await page.getByLabel("Sound Quiet tones").check();
  await page.getByLabel("Sound Quiet tones").uncheck();
  await page.getByLabel("Larger dialogue text").check();
  await page.getByRole("button", { name: "Back to the story" }).click();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: ".impeccable/review/mobile.png" });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page.getByRole("button", { name: "Begin the story" }).click();
  await page
    .getByRole("button", { name: "Move right", exact: true })
    .dispatchEvent("pointerdown", { pointerId: 1 });
  await page
    .getByRole("button", { name: "Move right", exact: true })
    .dispatchEvent("pointercancel", { pointerId: 1 });
  await page.setViewportSize({ width: 1280, height: 900 });
  await walk(page, 480, 960);
  await page.keyboard.down("e");
  await page.waitForTimeout(100);
  await expect(page.locator(".dialogue")).toBeVisible();
  await page.keyboard.up("e");
  await clearDialogue(page);
  await page.keyboard.press("j");
  await expect(
    page.getByRole("dialog", { name: "Your notebook" }),
  ).toBeVisible();
  await page.keyboard.press("Escape");
  await page.evaluate(
    (key) => localStorage.setItem(key, "broken-json"),
    SAVE_KEY,
  );
  await page.reload();
  await expect(
    page.getByRole("button", { name: "Continue your story" }),
  ).toHaveCount(0);
  expect(errors).toEqual([]);
});
test("paper-garden reload recovery, mobile dialogue and journal", async ({
  page,
}) => {
  await setup(page, {
    ...initialStory,
    scene: "garden",
    bag: true,
    mina: true,
    tory: true,
    pieces: 3,
  });
  await page.getByRole("button", { name: "Continue your story" }).click();
  await walk(page, 280, 1035);
  await use(page, "Look at the paper garden");
  await clearDialogue(page);
  await expect(page.locator(".objective")).toContainText("evening");
  await walk(page, 1035, 1150);
  await use(page, "Head home");
  await walk(page, 470, 620);
  await use(page, "Open your notebook");
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.getByRole("button", { name: "This morning…" }).click();
  await page.screenshot({ path: ".impeccable/review/journal.png" });
  await page.getByRole("button", { name: "Keep these words" }).click();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: ".impeccable/review/mobile-dialogue.png" });
  await page.getByRole("button", { name: "Confirm dialogue" }).click();
  await expect(page.locator(".dialogue")).toHaveCount(0);
  await page.getByRole("button", { name: "Pause game" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  expect(errors).toEqual([]);
});
test("gentle text reveals before advancing and keyboard choices remain in sync", async ({
  page,
}) => {
  await setup(page, { ...initialStory, scene: "hallway", bag: true });
  await page.evaluate(() =>
    localStorage.setItem(
      "colorless.settings.v1",
      JSON.stringify({
        audio: false,
        reducedMotion: true,
        textSpeed: "gentle",
        largeText: false,
      }),
    ),
  );
  await page.reload();
  await page.getByRole("button", { name: "Continue your story" }).click();
  await walk(page, 180, 815);
  await use(page, "Talk to Mina");
  await page.keyboard.press("Enter");
  await expect(page.locator(".choices")).toBeVisible();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(page.locator(".spoken .sr-only")).toContainText("Just tired.");
  expect(errors).toEqual([]);
});
