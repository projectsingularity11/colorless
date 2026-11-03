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
  plant: "You watered it yesterday. You check the soil anyway.",
  notebook: "Half a page of thoughts. None of them finished.",
  photo:
    "Everyone is smiling. You try to remember what happened just before it.",
  bag: "You slip the notebook into your satchel. A small weight against your side.",
  locked: "Your schoolbag is still by the door. One thing at a time.",
  fountain: "A little water. A little breath. The bell can wait a moment.",
  board:
    "“You don’t have to bloom at the same time as everyone else.” You keep those words for later.",
  outsideLocked: "Mina catches your eye. Maybe just a hello, before you go.",
  tree: "The leaves have nothing to say. For a moment, that feels like company.",
  window:
    "Other windows are lighting up. Other people are having evenings too.",
  packLocked:
    "There’s a sentence waiting in your notebook. It doesn’t have to be perfect.",
  pack: "You tuck the notebook into your bag. You don’t have to remember all the words by yourself.",
};
export function inspect(id: string): Conversation {
  return sequence([
    ["Sonya", inspections[id] || "You pause for a moment.", true],
  ]);
}
export const parent = sequence([
  ["Parent", "We talked about this yesterday. Why aren’t you ready?"],
  ["Sonya", "I was trying to—"],
  ["Parent", "We don’t have time for this right now."],
  ["Sonya", "The space between you goes quiet.", true],
  ["Parent", "Come on. You’ll miss the bell."],
  ["Sonya", "Maybe I should have just stayed quiet.", true],
]);
export const mina: Conversation = {
  start: "hello",
  lines: {
    hello: {
      speaker: "Mina",
      text: "Hey, Sonya. You seem quiet. Everything okay?",
      choices: [
        { text: "I’m good.", next: "good" },
        { text: "Just tired.", next: "tired" },
        { text: "It’s nothing.", next: "nothing" },
      ],
      privateText: "This morning was hard.",
    },
    good: { speaker: "Sonya", text: "I’m good.", next: "seat" },
    tired: { speaker: "Sonya", text: "Just tired.", next: "seat" },
    nothing: { speaker: "Sonya", text: "It’s nothing.", next: "seat" },
    seat: {
      speaker: "Mina",
      text: "Okay. I’ll save you a seat later.",
      next: "thought",
    },
    thought: {
      speaker: "Sonya",
      text: "That isn’t what I wanted to say.",
      thought: true,
      next: "again",
    },
    again: {
      speaker: "Sonya",
      text: "I wanted you to ask again.",
      thought: true,
    },
  },
};
export const tory = sequence([
  ["Tory", "You’ve been staring at that leaf for a while."],
  ["Sonya", "Didn’t sleep much."],
  ["Tory", "Yeah. Same."],
  ["Sonya", "A little silence. Neither of you fills it.", true],
  ["Tory", "Good news: paper flowers are terrible at homework too."],
  ["Sonya", "That joke came out really fast.", true],
  [
    "Tory",
    "Want to help? A few paper leaves, a flower. There’s room on the board.",
  ],
]);
export const gardenComplete = sequence([
  ["Tory", "There. Looks more like a garden now."],
  ["Sonya", "Even with the gaps?"],
  ["Tory", "Yeah. Those can stay."],
  ["Sonya", "Maybe I’m not the only one.", true],
]);
export const written = sequence([
  ["Sonya", "Tomorrow, maybe I could tell one person one thing.", true],
]);
export function finalConversation(
  route: Route,
  approach: Approach,
): Conversation {
  const sentence = sentences[approach];
  const opening: [string, string, boolean?][] =
    route === "Mina"
      ? [
          ["Sonya", "When you asked yesterday, I said I was fine."],
          ["Mina", "Yeah?"],
          ["Sonya", "I wasn’t. I just didn’t know how to say it."],
          ["Sonya", sentence],
        ]
      : route === "Tory"
        ? [
            [
              "Sonya",
              "Can I tell you something without making it into a joke?",
            ],
            ["Tory", "Yeah. I can try."],
            ["Sonya", sentence],
            ["Tory", "I’m glad you told me."],
            ["Tory", "I haven’t really been okay either."],
            ["Sonya", "You don’t have to make it funny."],
            ["Tory", "I don’t really know how to talk about it any other way."],
          ]
        : [
            ["Sonya", "Could I talk to you somewhere quieter?"],
            [
              "Ms. Iris",
              "Of course. You don’t have to explain it all at once.",
            ],
            ["Sonya", sentence],
          ];
  const conv = sequence(opening);
  conv.lines[String(opening.length - 1)].next = "ask";
  conv.lines.ask = {
    speaker: route,
    text:
      route === "Mina"
        ? "Thanks for telling me. Would you like to talk, or would you rather have some company?"
        : route === "Tory"
          ? "We could figure out the next bit together. What would help right now?"
          : "That sounds like a difficult morning. What would help with the next part of your day?",
    choices: (route === "Ms. Iris"
      ? [
          "A quiet minute.",
          "Help finding the words.",
          "Could someone come with me?",
        ]
      : [
          "Can you listen?",
          "Could we just sit for a bit?",
          "I wrote something down.",
        ]
    ).map((text, i) => ({ text, next: `answer${i}` })),
  };
  const answers =
    route === "Ms. Iris"
      ? [
          "Of course. Let’s find a quieter spot. You can take your time.",
          "We can start with one word, or none. I’ll help you make room for it.",
          "Yes. I can walk with you, and we can work out what you need next.",
        ]
      : [
          "I’m listening. You don’t have to tell me everything.",
          "We can just sit. You don’t have to fill the quiet.",
          "I can read it with you. Writing counts, too.",
        ];
  answers.forEach((text, i) => {
    conv.lines[`answer${i}`] = { speaker: route, text, next: "honest" };
  });
  conv.lines.honest = {
    speaker: "Sonya",
    text: "Actually… I’m not doing great.",
    next: "here",
  };
  conv.lines.here = { speaker: route, text: "Okay. I’m here." };
  return conv;
}
export const bench = sequence([
  ["Sonya", "The morning still happened.", true],
  ["Sonya", "But now someone knows.", true],
  ["Sonya", "Are we okay?"],
  ["Tory", "Not all the way."],
  [
    "Sonya",
    "For a moment, you sit with that. The leaves move above you.",
    true,
  ],
  ["Tory", "But we don’t have to do today alone."],
]);
export const endingLines = [
  "You don’t have to pretend you’re okay to deserve support.",
  "Your feelings don’t make you a burden.",
  "When you’re ready, reach out to someone you trust—a friend, a teacher, a counselor, or another supportive person.",
  "You don’t have to find every word at once.",
];
