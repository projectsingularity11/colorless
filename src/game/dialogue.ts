import { sentences, type Approach, type Route } from "./state";
export interface Choice {
  text: string;
  next: string;
}
export interface Line {
  speaker: string;
  text: string;
  thought?: boolean;
  choices?: Choice[];
  privateText?: string;
  next?: string;
  tone?: "urgent";
}
export interface Conversation {
  lines: Record<string, Line>;
  start: string;
}
const sequence = (lines: [string, string, boolean?][]): Conversation => ({
  start: "0",
  lines: Object.fromEntries(
    lines.map(([speaker, text, thought], i) => [
      String(i),
      {
        speaker,
        text,
        thought,
        next: i < lines.length - 1 ? String(i + 1) : undefined,
      },
    ]),
  ),
});
export const inspections: Record<string, string> = {
  beforeSchool:
    "You look back at the notebook. Maybe one quiet minute, before carrying this into the hallway.",
  readyForBed:
    "Your words are safe in the bag. The bed is waiting. You can put the rest of today down for a while.",
  plant: "You watered it yesterday. You check the soil anyway.",
  notebook: "Half a page of thoughts. None of them finished.",
  photo:
    "The greenhouse on the field trip. You stayed behind to count the flowers by the door.",
  bag: "Notebook. Scissors. You check twice.",
  locked: "Your schoolbag is still by the door. One thing at a time.",
  fountain: "A little water. A little breath. The bell can wait a moment.",
  board:
    "Paper garden at lunch. Rooftop table. Bring scissors. Scraps welcome.",
  outsideLocked: "Mina catches your eye. Maybe just a hello, before you go.",
  tree: "The leaves have nothing to say. For a moment, that feels like company.",
  window:
    "Other windows are lighting up. Other people are having evenings too.",
  packLocked:
    "There’s a sentence waiting in your notebook. It doesn’t have to be perfect.",
  pack: "You pack the notebook with the folded corner facing up.",
};
export function inspect(id: string): Conversation {
  return sequence([
    ["Sonya", inspections[id] || "You pause for a moment.", true],
  ]);
}
export const parent = sequence([
  ["Sonya", "The mug hits the counter. You keep one hand on your bag.", true],
  ["Parent", "Sonya? I called you twice."],
  ["Sonya", "I heard. I promised Mina I’d bring the good scissors. I was just—"],
  ["Parent", "Not another thing! I’m late."],
  ["Sonya", "Sorry. I’m ready.", false],
  ["Parent", "Me too. Sorry I shouted. I’ll get the car warm."],
  ["Sonya", "The door closes. Your hand is still on the bag.", true],
]);
parent.lines["3"].tone = "urgent";
export const blankReflection = sequence([
  ["Sonya", "I was trying to…", true],
  ["Sonya", "You press until the pencil point snaps.", true],
  ["Sonya", "You fold the corner over the mark. Just enough to find it again.", true],
]);
export const mina: Conversation = {
  start: "arrival",
  lines: {
    arrival: {
      speaker: "Sonya", text: "Mina’s paper flowers are slipping out of a ripped folder. You set your bag down to catch them.", thought: true, next: "hello",
    },
    hello: {
      speaker: "Mina", text: "You brought the scissors. Of course you did. Wait. You okay?",
      choices: [
        { text: "I’m good.", next: "good" },
        { text: "Just tired.", next: "tired" },
        { text: "It’s nothing.", next: "nothing" },
      ],
      privateText: "This morning was hard.",
    },
    good: { speaker: "Sonya", text: "I’m good. Here, I’ll carry these.", next: "seat" },
    tired: { speaker: "Sonya", text: "Just tired.", next: "seat" },
    nothing: { speaker: "Sonya", text: "It’s nothing. Look, this one didn’t bend.", next: "seat" },
    seat: { speaker: "Mina", text: "Okay. Table by the window later? You don’t have to fix the other ones.", next: "slip" },
    slip: { speaker: "Sonya", text: "You hold the folder after she’s let go. In the glass, you catch yourself smiling.", thought: true },
  },
};
export const tory = sequence([
  ["Tory", "Is there a bin? This one looks like a hand that’s been sat on."],
  ["Sonya", "That’s my leaf."],
  ["Tory", "Oh. A very distinguished hand."],
  ["Sonya", "Tory picks up the leaf before you can fold it smaller.", true],
  ["Tory", "Are those the good scissors? You can make your own. I’m keeping this one."],
]);
export const gardenComplete = sequence([
  ["Sonya", "That bottom petal goes the other way."],
  ["Tory", "I know."],
  ["Sonya", "You reach for it. The glue is already drying.", true],
  ["Tory", "Leave it? I like how the light gets through."],
  ["Sonya", "You pull your hand back. For once, nothing happens.", true],
]);
export const bedtime = sequence([
  ["Sonya", "The quilt catches on your knee. The scissors are still in your bag.", true],
  ["Sonya", "You slip a finger into the fold you made that morning.", true],
  ["Sonya", "On the other side of the page, the dot has gone through.", true],
  ["Sonya", "Tomorrow, you can show them that bit first.", true],
]);
export const written = sequence([
  ["Sonya", "You keep the first version, including the bit you crossed out.", true],
]);
export function finalConversation(route: Route, approach: Approach): Conversation {
  const sentence = sentences[approach];
  const opening: [string, string, boolean?][] =
    route === "Mina"
      ? [
          ["Sonya", "When you asked yesterday, I lied. A little."],
          ["Mina", "Oh. I thought I’d bothered you."],
          ["Sonya", sentence],
        ]
      : route === "Tory"
        ? [
            ["Sonya", "Can I tell you something and not make it funny?"],
            ["Tory", "Yeah. I might still make a face."],
            ["Sonya", sentence],
          ]
        : [
            ["Sonya", "Ms. Iris? Can I miss the first minute of class?"],
            ["Ms. Iris", "Give me a second to prop the door. Is that graphite all down your thumb?"],
            ["Sonya", sentence],
          ];
  const conv = sequence(opening);
  conv.lines[String(opening.length - 1)].next = "ask";
  conv.lines.ask = {
    speaker: route,
    text: route === "Mina" ? "Do you want me to do something, or just stay?" :
      route === "Tory" ? "Okay. What do I do with my hands?" :
        "I can hear you here. The door tends to slam. Do you want to move?",
    choices: (route === "Ms. Iris"
      ? ["A quiet minute.", "Help finding the words.", "Could someone come with me?"]
      : ["Can you listen?", "Could we just sit for a bit?", "I wrote something down."])
      .map((text, i) => ({ text, next: `answer${i}` })),
  };
  const answers: Record<Route, string[]> = {
    Mina: ["Yes. I put the folder down.", "I saved the seat, remember?", "I don’t have to read it out loud, do I?"],
    Tory: ["I’m listening. The joke can wait.", "Okay. Give me half the bench.", "Even the crossed-out part? No? Okay."],
    "Ms. Iris": ["I’ll keep an eye on the door.", "You started to tell me just now. Can we go back to that bit?", "Yes. And I can explain why you’re late."],
  };
  answers[route].forEach((text, i) => {
    conv.lines[`answer${i}`] = { speaker: route, text, next: "here" };
  });
  conv.lines.here = {
    speaker: "Sonya",
    text: "You take your hand off the corner. The page stays open.",
    thought: true,
  };
  return conv;
}
export function bench(route: Route): Conversation {
  return sequence([
    ["Sonya", "The paper flower is still there. One petal holds away from the board.", true],
    route === "Mina" ? ["Mina", "I tried to fix the folder. It looks worse. Want to see?"] :
      route === "Tory" ? ["Tory", "I thought about fixing the leaf. I had breakfast instead."] :
        ["Ms. Iris", "I’ve wedged the door with the blue chair. If you hear it scrape, that’s all it is."],
    ["Sonya", "Can we stay until the bell?"],
    [route, "Yeah."],
  ]);
}
export const endingLines = [
  "The bell rings.",
  "Neither of you moves.",
  "The light catches under the paper petal.",
  "You let it stay that way.",
];
