import type { Scene, Story } from "./state";
export interface Interactable {
  id: string;
  x: number;
  label: string;
}
export const sceneInfo: Record<
  Scene,
  { time: string; name: string; description: string; spawn: number }
> = {
  morning: {
    time: "MONDAY · BEFORE SCHOOL",
    name: "A quiet beginning",
    description:
      "First-person view from Sonya’s eyes. Explore a dimensional paper bedroom. A quilted bed, a small plant, a photograph, and a desk with a notebook. Her schoolbag waits by the door on the right.",
    spawn: 480,
  },
  hallway: {
    time: "MONDAY · THE HALLWAY",
    name: "Between the words",
    description:
      "A botanical school hallway with leaf-vented lockers, a bulletin board, a watering-can fountain, and Mina beside the classroom door.",
    spawn: 180,
  },
  garden: {
    time: "MONDAY · THE COURTYARD",
    name: "Room for the gaps",
    description:
      "A courtyard beneath an old tree. Tory waits by an art table with three paper pieces. A paper-garden display stands on the right.",
    spawn: 280,
  },
  evening: {
    time: "MONDAY · AFTER EVERYTHING",
    name: "A little room on the page",
    description:
      "The bedroom in evening light. The notebook on the desk is open. Sonya can try writing one sentence, then put it in her schoolbag.",
    spawn: 470,
  },
  tomorrow: {
    time: "TUESDAY · THE COURTYARD",
    name: "One honest sentence",
    description:
      "The courtyard again. Mina stands on the left, Tory by the bench in the middle, and Ms. Iris on the right. Sonya may approach any of them.",
    spawn: 230,
  },
};
export function objective(s: Story): string {
  switch (s.scene) {
    case "morning":
      return s.incident && !s.blankPage
        ? "Find a quiet moment with the blank notebook."
        : s.bag
          ? "Head to the door."
          : "Find your schoolbag.";
    case "hallway":
      return s.mina ? "Find a quiet moment outside." : "Say hello to Mina.";
    case "garden":
      return !s.tory
        ? "Find Tory beneath the tree."
        : s.gardenDone
          ? "Let the afternoon turn to evening."
          : s.carrying
            ? "Add your paper piece to the display."
            : `Make a little paper garden. ${s.pieces} of 3 pieces placed.`;
    case "evening":
      return !s.approach
        ? "Try a sentence in your notebook."
        : s.journalPacked
          ? "Lie down. Make a little room for tomorrow."
          : "Put the notebook in your schoolbag.";
    case "tomorrow":
      return s.connected
        ? s.connected === "Ms. Iris" ? "Take a quiet minute at the bench." : `Sit with ${s.connected} for a little while.`
        : "Choose someone. Try one honest sentence.";
  }
}
export function interactables(s: Story): Interactable[] {
  switch (s.scene) {
    case "morning":
      return [
        { id: "plant", x: 270, label: "Check the plant" },
        {
          id: "notebook",
          x: 620,
          label:
            s.incident && !s.blankPage
              ? "Sit with the empty page"
              : "Read the notebook",
        },
        { id: "photo", x: 800, label: "Look at the photograph" },
        ...(!s.bag
          ? [{ id: "bag", x: 960, label: "Pick up your schoolbag" }]
          : []),
        { id: "door", x: 1140, label: "Leave for school" },
      ];
    case "hallway":
      return [
        { id: "fountain", x: 300, label: "Take a sip" },
        { id: "board", x: 520, label: "Read the notice" },
        ...(!s.mina ? [{ id: "mina", x: 815, label: "Talk to Mina" }] : []),
        { id: "outside", x: 1130, label: "Go to the courtyard" },
      ];
    case "garden":
      return [
        ...(!s.tory ? [{ id: "tory", x: 680, label: "Talk to Tory" }] : []),
        ...(s.tory && !s.gardenDone
          ? s.carrying
            ? [{ id: "display", x: 1035, label: "Place the paper piece" }]
            : s.pieces < 3
              ? [
                  {
                    id: "pieces",
                    x: 825,
                    label: `Pick up a paper ${s.pieces === 1 ? "flower" : "leaf"}`,
                  },
                ]
              : [{ id: "display", x: 1035, label: "Look at the paper garden" }]
          : []),
        { id: "tree", x: 400, label: "Listen to the tree" },
        ...(s.gardenDone ? [{ id: "home", x: 1150, label: "Head home" }] : []),
      ];
    case "evening":
      return [
        { id: "journal", x: 620, label: "Open your notebook" },
        {
          id: "pack",
          x: 960,
          label: s.journalPacked
            ? "Your notebook is packed"
            : "Put your notebook in the bag",
        },
        { id: "window", x: 250, label: "Look outside" },
        ...(s.journalPacked
          ? [{ id: "bed", x: 400, label: "Rest until morning" }]
          : []),
      ];
    case "tomorrow":
      return s.connected
        ? [{ id: "bench", x: 650, label: "Sit on the bench" }]
        : [
            { id: "route-mina", x: 370, label: "Talk to Mina" },
            { id: "route-tory", x: 700, label: "Talk to Tory" },
            { id: "route-iris", x: 1020, label: "Talk to Ms. Iris" },
            { id: "tree", x: 520, label: "Take a breath" },
          ];
  }
}
export function nearest(s: Story, x: number): Interactable | null {
  return (
    interactables(s)
      .filter((i) => Math.abs(i.x - x) < 110)
      .sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x))[0] || null
  );
}
