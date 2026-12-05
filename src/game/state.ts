export type Scene = "morning" | "hallway" | "garden" | "evening" | "tomorrow";
export type Route = "Mina" | "Tory" | "Ms. Iris";
export type Approach = "morning" | "explain" | "listen" | "written";
export interface Story {
  scene: Scene;
  incident: boolean;
  blankPage: boolean;
  rested: boolean;
  bag: boolean;
  mina: boolean;
  board: boolean;
  tory: boolean;
  pieces: number;
  carrying: boolean;
  gardenDone: boolean;
  approach: Approach | null;
  journalPacked: boolean;
  connected: Route | null;
  ended: boolean;
}
export interface Settings {
  audio: boolean;
  autoDialogue: boolean;
  reducedMotion: boolean;
  textSpeed: "gentle" | "quick" | "instant";
  largeText: boolean;
  musicVolume: number;
  voiceVolume: number;
}
export const initialStory: Story = {
  scene: "morning",
  incident: false,
  blankPage: false,
  rested: false,
  bag: false,
  mina: false,
  board: false,
  tory: false,
  pieces: 0,
  carrying: false,
  gardenDone: false,
  approach: null,
  journalPacked: false,
  connected: null,
  ended: false,
};
export const sentences: Record<Approach, string> = {
  morning: "Yesterday morning was hard. I keep thinking about it.",
  explain: "I don’t know how to explain it, but I don’t feel okay.",
  listen: "Could you listen for a minute?",
  written: "I wrote something down. Could you read it with me?",
};
export const SAVE_KEY = "colorless.story.v1";
const SETTINGS_KEY = "colorless.settings.v1";
const scenes: Scene[] = ["morning", "hallway", "garden", "evening", "tomorrow"];
export function validateSave(raw: unknown): Story | null {
  if (!raw || typeof raw !== "object") return null;
  const { version, story: s } = raw as { version?: number; story?: Story };
  if (![1, 2].includes(version ?? 0) || !s || !scenes.includes(s.scene))
    return null;
  const migrated =
    version === 1
      ? {
          ...s,
          incident: s.scene !== "morning",
          blankPage: s.scene !== "morning",
          rested: s.scene === "tomorrow",
        }
      : s;
  if (
    version === 2 &&
    [s.incident, s.blankPage, s.rested].some((v) => typeof v !== "boolean")
  )
    return null;
  if (
    version === 2 &&
    ((s.scene !== "morning" && (!s.incident || !s.blankPage)) ||
      (s.scene === "tomorrow" && !s.rested))
  )
    return null;
  for (const key of [
    "bag",
    "mina",
    "board",
    "tory",
    "carrying",
    "gardenDone",
    "journalPacked",
    "ended",
  ] as const)
    if (typeof s[key] !== "boolean") return null;
  if (
    !Number.isInteger(s.pieces) ||
    s.pieces < 0 ||
    s.pieces > 3 ||
    (s.carrying && s.pieces === 3)
  )
    return null;
  if (s.approach !== null && !Object.hasOwn(sentences, s.approach)) return null;
  if (
    s.connected !== null &&
    !["Mina", "Tory", "Ms. Iris"].includes(s.connected)
  )
    return null;
  const n = scenes.indexOf(s.scene);
  if (
    (n > 0 && !s.bag) ||
    (n > 1 && !s.mina) ||
    (n > 2 && (!s.gardenDone || s.pieces !== 3)) ||
    (n > 3 && (!s.approach || !s.journalPacked)) ||
    (s.connected && n !== 4) ||
    (s.ended && !s.connected)
  )
    return null;
  return { ...initialStory, ...migrated };
}
export function loadStory(): Story | null {
  try {
    return validateSave(JSON.parse(localStorage.getItem(SAVE_KEY) || "null"));
  } catch {
    return null;
  }
}
export function saveStory(s: Story): boolean {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify({ version: 2, story: s }));
    return true;
  } catch {
    return false;
  }
}
export function loadSettings(): Settings {
  const fallback: Settings = {
    audio: true,
    autoDialogue: true,
    reducedMotion:
      typeof matchMedia !== "undefined" &&
      matchMedia("(prefers-reduced-motion: reduce)").matches,
    textSpeed: "gentle",
    largeText: false,
    musicVolume: 0.55,
    voiceVolume: 0.55,
  };
  try {
    const s = JSON.parse(localStorage.getItem(SETTINGS_KEY) || "null");
    if (!s) return fallback;
    return {
      musicVolume:
        typeof s.musicVolume === "number" && Number.isFinite(s.musicVolume)
          ? Math.max(0, Math.min(1, s.musicVolume))
          : 0.55,
      voiceVolume:
        typeof s.voiceVolume === "number" && Number.isFinite(s.voiceVolume)
          ? Math.max(0, Math.min(1, s.voiceVolume))
          : 0.55,
      audio: typeof s.audio === "boolean" ? s.audio : fallback.audio,
      autoDialogue: typeof s.autoDialogue === "boolean" ? s.autoDialogue : false,
      reducedMotion:
        typeof s.reducedMotion === "boolean"
          ? s.reducedMotion
          : fallback.reducedMotion,
      textSpeed: ["gentle", "quick", "instant"].includes(s.textSpeed)
        ? s.textSpeed
        : fallback.textSpeed,
      largeText: typeof s.largeText === "boolean" ? s.largeText : false,
    };
  } catch {
    return fallback;
  }
}
export function saveSettings(s: Settings) {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(s));
  } catch {
    /* Play remains available without storage. */
  }
}
export type StoryEvent =
  | {
      type:
        | "incident"
        | "blankPage"
        | "rested"
        | "bag"
        | "mina"
        | "board"
        | "tory"
        | "pick"
        | "place"
        | "gardenDone"
        | "pack"
        | "end";
    }
  | { type: "scene"; scene: Scene }
  | { type: "write"; approach: Approach }
  | { type: "connect"; route: Route };
export function progress(s: Story, e: StoryEvent): Story {
  switch (e.type) {
    case "incident":
      return { ...s, incident: true };
    case "blankPage":
      return s.incident ? { ...s, blankPage: true } : s;
    case "rested":
      return s.journalPacked ? { ...s, rested: true } : s;
    case "bag":
      return { ...s, bag: true };
    case "mina":
      return { ...s, mina: true };
    case "board":
      return { ...s, board: true };
    case "tory":
      return { ...s, tory: true };
    case "pick":
      return s.tory && !s.carrying && s.pieces < 3
        ? { ...s, carrying: true }
        : s;
    case "place":
      return s.carrying ? { ...s, carrying: false, pieces: s.pieces + 1 } : s;
    case "gardenDone":
      return s.pieces === 3 ? { ...s, gardenDone: true } : s;
    case "write":
      return { ...s, approach: e.approach };
    case "pack":
      return s.approach ? { ...s, journalPacked: true } : s;
    case "connect":
      return s.scene === "tomorrow" ? { ...s, connected: e.route } : s;
    case "end":
      return s.connected ? { ...s, ended: true } : s;
    case "scene": {
      const allowed: Record<Scene, boolean> = {
        morning: false,
        hallway: s.scene === "morning" && s.bag && s.incident && s.blankPage,
        garden: s.scene === "hallway" && s.mina,
        evening: s.scene === "garden" && s.gardenDone,
        tomorrow: s.scene === "evening" && s.journalPacked && s.rested,
      };
      return allowed[e.scene] ? { ...s, scene: e.scene } : s;
    }
  }
}
