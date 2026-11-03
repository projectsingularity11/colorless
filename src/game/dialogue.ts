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
  [
    "Sonya",
    "A mug lands on the counter with a hard little sound. You stop with one hand on your bag.",
    true,
  ],
  [
    "Parent",
    "Sonya. We have been over this. I called you twice. Why are you still not ready?",
  ],
  ["Sonya", "I heard. I was trying to finish getting my things—"],
  ["Parent", "Then why am I still waiting? We cannot do this every morning!"],
  [
    "Sonya",
    "The last words rise so sharply that you pull your leaves close. The room feels smaller than it did a moment ago.",
    true,
  ],
  ["Sonya", "I didn’t mean to make us late. I just couldn’t find—"],
  [
    "Parent",
    "I’m already late, Sonya. I need you to listen when I ask you to do something.",
  ],
  [
    "Sonya",
    "You look at a loose thread on your bag. You had a whole sentence a moment ago. Now you can only find the beginning.",
    true,
  ],
  ["Sonya", "Okay."],
  [
    "Parent",
    "I’m not trying to upset you. I’m just frustrated. Please. Get ready.",
  ],
  [
    "Sonya",
    "The voice gets quieter. Your chest doesn’t. Even an ordinary sound from the kitchen feels too close.",
    true,
  ],
  ["Parent", "I’ll be by the door. We need to leave in a minute."],
  [
    "Sonya",
    "You nod. It is easier than explaining why you’ve forgotten how to move.",
    true,
  ],
  [
    "Sonya",
    "There’s a minute before you have to leave. Your notebook is still open on the desk.",
    true,
  ],
]);
parent.lines["3"].tone = "urgent";
export const blankReflection = sequence([
  [
    "Sonya",
    "The page is blank. You touch the corner, as if it might tell you where a thought is supposed to begin.",
    true,
  ],
  [
    "Sonya",
    "I’m upset. That should be a small enough sentence. But upset about what? The words? The volume? The way my own answer disappeared?",
    true,
  ],
  [
    "Sonya",
    "You press the pencil down. It leaves a dot, and then a short line. Nothing that looks like an explanation.",
    true,
  ],
  [
    "Sonya",
    "Maybe I’m making too much of it. Maybe I should be ready by now. Maybe both of those thoughts are just the same voice wearing different clothes.",
    true,
  ],
  [
    "Sonya",
    "The clock keeps its steady little sound. You listen until you can feel your feet against the floor again.",
    true,
  ],
  [
    "Sonya",
    "You don’t write a sentence. You fold the page’s corner instead. A tiny mark that says: something happened here.",
    true,
  ],
  ["Sonya", "I don’t understand it yet. It still happened.", true],
]);
export const mina: Conversation = {
  start: "arrival",
  lines: {
    arrival: {
      speaker: "Sonya",
      text: "The hallway has its usual sounds: lockers, shoes, somebody laughing around the corner. You practice an ordinary face before Mina turns toward you.",
      thought: true,
      next: "hello",
    },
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
      next: "check",
    },
    check: {
      speaker: "Mina",
      text: "We’re making the paper display after class. You don’t have to be good at cutting leaves. I’m definitely not.",
      next: "laugh",
    },
    laugh: {
      speaker: "Sonya",
      text: "You make a small laugh in the right place. It almost sounds like yours.",
      thought: true,
      next: "reply",
    },
    reply: {
      speaker: "Sonya",
      text: "Yeah. Maybe I’ll come by.",
      next: "space",
    },
    space: {
      speaker: "Mina",
      text: "I’d like that. And if you need a quieter seat, the one beside me is still yours.",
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
      text: "I wanted you to ask again. But she asked, and I said I was fine. How was she supposed to know there was another answer underneath?",
      thought: true,
      next: "mask",
    },
    mask: {
      speaker: "Sonya",
      text: "The smile takes effort to keep in place. You carry it past the lockers, like something full that you’re trying not to spill.",
      thought: true,
      next: "cost",
    },
    cost: {
      speaker: "Sonya",
      text: "If I look okay, maybe I won’t have to explain. But if I look okay… nobody will know I need them.",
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
  [
    "Tory",
    "I kept trying to make every leaf the same size. Then there wasn’t room for any of them.",
  ],
  ["Sonya", "This one’s a little crooked."],
  ["Tory", "Looks like it’s reaching for the light."],
  [
    "Sonya",
    "You leave a little white space between the pieces. The page can breathe. Maybe a person can, too.",
    true,
  ],
  ["Sonya", "Maybe I’m not the only one.", true],
]);
export const bedtime = sequence([
  [
    "Sonya",
    "The quilt settles around you. The room has become a collection of familiar shapes: the lamp, the curtain, the bag with your words inside.",
    true,
  ],
  [
    "Sonya",
    "You replay the morning, but this time you think of all the things you could have said. They arrive so easily now that nobody is asking.",
    true,
  ],
  [
    "Sonya",
    "I wish I’d said: please don’t speak so loudly. I wish I’d said: I am trying. I wish I didn’t have to earn a softer voice.",
    true,
  ],
  [
    "Sonya",
    "Then Mina’s question returns. Everything okay? You imagine a pause before the automatic answer. Just enough space to choose another one.",
    true,
  ],
  [
    "Sonya",
    "And Tory, holding a paper leaf up to the light. Even with the gaps? Yeah. Those can stay.",
    true,
  ],
  [
    "Sonya",
    "Tomorrow doesn’t have to contain the whole explanation. Maybe it can hold one sentence. Or a page offered without a speech.",
    true,
  ],
  [
    "Sonya",
    "You can hear the house settling. You let one breath finish before asking for the next. The unfinished things can wait here with you.",
    true,
  ],
  [
    "Sonya",
    "I’m not ready for everything. I might be ready for one small thing.",
    true,
  ],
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
