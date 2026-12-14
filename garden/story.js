const places = [
  [
    [-3, 28],
    [29, 12],
    [-31, -12],
    [18, -29],
    [0, -44],
  ],
  [
    [-21, 22],
    [31, 10],
    [-32, -9],
    [16, -31],
    [0, -44],
  ],
  [
    [24, 19],
    [-31, 12],
    [29, -12],
    [-19, -30],
    [0, -44],
  ],
  [
    [-24, 24],
    [32, 10],
    [-26, -9],
    [24, -28],
    [0, -44],
  ],
  [
    [26, 21],
    [-32, 10],
    [32, -8],
    [-25, -27],
    [0, -44],
  ],
  [
    [-14, 26],
    [28, 12],
    [-30, -8],
    [21, -26],
    [0, -43],
  ],
];
// Lines beginning with > are Sonya speaking. A dash is a private thought.
// A choice is a pair of lines with immediate and later consequences.
const choice = (prompt, ...answers) => ({ prompt, answers });
const action = (prompt, labels, order, hint) => ({
  prompt,
  labels,
  order,
  hint,
});
const scenes = [
  [
    "Poppy Gate",
    "Mina",
    "A bent ticket",
    [
      [
        0,
        "Meet Mina by the flags",
        `I got in, Sonya! The low part. Did you open yours?
-Yes. I read every name twice. Mine wasn’t there.`,
        choice(
          "What Sonya almost says",
          [
            "I didn’t. I thought I would.",
            "-I get as far as “I”. She’s grinning so hard.",
            "I thought I would get in.",
          ],
          [
            "I practiced every lunch for a year.",
            "-I open my mouth. Nothing comes out.",
            "I really wanted that place.",
          ],
        ),
        `>I’m fine! Show me yours.
We’re still meeting on the roof, right? Before the choir sings?
>Of course. Save me the corner piece. I’ll take the post up.`,
      ],
      [
        1,
        "Sort the festival letters",
        "@Match the three seals to send the festival post uphill.",
        action(
          "Sort the seals from left to right",
          ["Crown", "Bee", "Plum"],
          [1, 2, 0],
          "Bee, then plum, then crown.",
        ),
      ],
      [
        2,
        "Write a note for Mina",
        "-Dear Mina, I didn’t get in. I wanted to tell you before you found out some other way.",
        action(
          "Fold the words out of sight",
          ["Right edge", "Left edge", "Bottom"],
          [1, 0, 2],
          "Fold the left edge, then the right, then the bottom.",
        ),
        "-On the clean side I write, “Don’t forget the buns.”",
      ],
      [
        3,
        "Check the roof tickets",
        `@West parapet. Admits one singer and one guest.
-Last year we were both guests. I fold my half behind the buckle.`,
      ],
      [
        0,
        "Return Mina’s ticket",
        `You folded it right through both our noses.
>Improvement, I think.`,
      ],
      [
        4,
        "Ring the gate bell",
        "-The bell sounds two notes. I leave room for Mina to sing the third.",
      ],
    ],
  ],
  [
    "Orchard Ward",
    "Tory",
    "A paper mustache",
    [
      [
        0,
        "Meet Tory in the orchard",
        `I tripped at rehearsal. Now I have to fall twice for laughs instead of playing the king. Will you grab my old script?
-He bows. When I turn away, he rubs his knee.`,
      ],
      [
        1,
        "Read Tory’s new part",
        `@The fool trips, drops the letters, then exits. Repeat in scene three.
-Tory has pinned a paper mustache where his speech used to be.`,
      ],
      [
        2,
        "Mend the torn script",
        "-Tory’s old speech is torn across his favorite line.",
        action(
          "Put the torn cue in order",
          ["my name", "They remembered", "but forgot me."],
          [1, 0, 2],
          "Start with “They remembered”. Finish with “but forgot me.”",
        ),
      ],
      [
        0,
        "Bring Tory his script",
        `>I brought the king’s speech. Does your knee hurt?
Only when I stop laughing.`,
        choice(
          "How can Sonya help?",
          [
            "Did you want to do the speech?",
            "Yeah. I make jokes so nobody else gets there first.",
            "Tory does the king’s speech for the two of us. He takes a bow so deep his mustache falls off.",
          ],
          [
            "Sit beside him for a minute.",
            "Could you? Just don’t look too closely at my face.",
            "Tory leaves a space beside him on the wall and pats it twice.",
          ],
        ),
        "-Before I go, Tory writes to ask for one more try at the king’s part.",
      ],
      [
        3,
        "Read Tory’s request",
        "@Please let me try the king’s part once before you decide. I’ll still do the fall if I can wear knee pads. Tory.",
      ],
      [
        4,
        "Ring the orchard bell",
        "@Reply for Tory: Bring your crown at four. We’ll listen.",
      ],
    ],
  ],
  [
    "Violet Court",
    "Iris",
    "A purple thread",
    [
      [
        0,
        "Meet Iris in the sewing court",
        `Thirty collars by tonight. I said yes before I heard the number.
>I’ll help.
There. You did it too.`,
      ],
      [
        1,
        "Check Iris’s tally",
        "-Four ticks out of thirty. I mark a fifth, then rub it out.",
      ],
      [
        2,
        "Unpick a stitch for Iris",
        "-The apprentices can finish these if I show them which stitch to undo.",
        action(
          "Loosen the three stitches",
          ["Middle", "Knot", "Loose end"],
          [2, 0, 1],
          "Start at the loose end. Work through the middle to the knot.",
        ),
      ],
      [
        3,
        "Read the tailor’s offer",
        "@Leave the unfinished collars in the west box. The apprentices can finish after practice. No need to explain.",
      ],
      [
        0,
        "Offer Iris a hand",
        `-The apprentices can help. Iris has had their offer for three days.
If I give them back, what if they never ask me again?`,
        choice(
          "What can Sonya offer?",
          [
            "I can carry the unfinished ones.",
            "All right. I’ll write down where I stopped. Twenty-six. I hate that number.",
            "Iris waves with both hands. For once there isn’t a pin between her teeth.",
          ],
          [
            "I can stay while you ask them.",
            "Could you? I’ll do the talking or we’ll both end up sewing.",
            "Iris shows me a note from the apprentices. They’ve offered her Thursdays.",
          ],
        ),
        `You can say no to me too, you know.
>I can’t sew tonight. I’m glad I came by, though.`,
      ],
      [
        4,
        "Send the collars and ring the bell",
        "-The apprentices take the parcel. I add a line to my letter: “I keep seeing your name on the list. I keep wanting it to be mine.”",
      ],
    ],
  ],
  [
    "Rain Gallery",
    "Fern",
    "A brass key",
    [
      [
        0,
        "Shelter with Fern",
        `I need ten minutes alone. When I go quiet, everyone sends for a committee. Can you make a sign for the little room?
>Should I go?
Stay while it rains. You’re only one person.`,
      ],
      [
        2,
        "Pick up the quiet room key",
        "@West gallery. Return the key before the last bell. Please leave the chairs as you found them.",
      ],
      [
        1,
        "Make a sign for Fern",
        "-The old sign says “Come in!” Fern asked for ten minutes, not the whole day.",
        choice(
          "What should the sign say?",
          [
            "Back in ten minutes.",
            "-I draw a little clock so people know when to come back.",
            "The little clock on Fern’s sign has acquired a face and a mustache.",
          ],
          [
            "Please knock and wait.",
            "-I leave a line blank in case Fern wants to add something.",
            "Under my writing Fern has added, “Biscuits welcome.”",
          ],
        ),
      ],
      [
        0,
        "Show Fern the sign",
        `Can you leave my name off it? Last time I said I was nervous, the whole table had suggestions by supper.
>Of course. There’s something I want to tell you, but not today.
That’s a very good answer.`,
      ],
      [
        3,
        "Practice the roof signal",
        "-I used to tap on the pipe when I wanted Mina to scoot over on the roof. The beetle on the ledge can listen while I practice.",
        action(
          "Tap out our old roof signal",
          ["Long", "Short"],
          [1, 1, 0, 1],
          "Two short taps, one long, one short.",
        ),
      ],
      [
        4,
        "Ring the gallery bell",
        `@Mina: Want me to wait after rehearsal? The buns are getting a bit flat.
-I mean to write “Please wait.” I send “Go ahead.”`,
      ],
    ],
  ],
  [
    "Lantern Yard",
    "Fiona",
    "A second ribbon",
    [
      [
        0,
        "Catch up with Fiona",
        `You’ve used that sunshine voice six times today. Do I get a prize for noticing?
>I need to get on with the post.`,
      ],
      [
        1,
        "Return the choir ribbon",
        `@If you did not get a choir place, please return your ribbon here.
>The ribbon? Yes, of course. Have a lovely show!
-There’s that bright voice again. My hands won’t undo the pin.`,
      ],
      [
        3,
        "Finish the letter",
        "-I can be proud of Mina and still hate the list. I write both lines.",
        action(
          "Put both lines back on the card",
          ["for you.", "I’m happy", "I’m sad", "for me."],
          [1, 0, 2, 3],
          "“I’m happy for you.” Then “I’m sad for me.”",
        ),
      ],
      [
        2,
        "Read Mina’s note",
        "@I found your spare ribbon under the bench. It’s the one you lent me when my hands wouldn’t stop shaking. I don’t know what to say about today. I’ll be on the roof.",
      ],
      [
        0,
        "Talk to Fiona",
        `>Ask me how I am. If I say I’m fine, wait a second.
How are you, Sonya?
>Fine.
-She waits.`,
        choice(
          "If Sonya wants to try again",
          [
            "I didn’t get in.",
            "I’m sorry. I heard you practicing through the bedroom wall. I know how hard you worked.",
            "Fiona offered to walk with me to speak to our choir teacher tomorrow.",
          ],
          [
            "I don’t think I can say it.",
            "Okay. Want me to stay until you’re ready to walk?",
            "Fiona said she’d meet me outside the school counselor’s door if I wanted company.",
          ],
        ),
        `>Can you help me find someone to talk to tomorrow?
Yes. Just tell me where to meet you.`,
      ],
      [
        4,
        "Ring the lantern bell",
        "-One bell left. I can hear the choir warming up on the other side of the bridge. I head for the roof.",
      ],
    ],
  ],
  [
    "Crown Terrace",
    "Mina",
    "The folded card",
    [
      [
        1,
        "Check the spare satchel",
        `@Kindly return the spare satchel. You appear to have taken two.
-No wonder it felt heavy. I’ve been carrying Mina’s half all day.`,
      ],
      [
        2,
        "Read the note on the cake bag",
        "@I nearly said “there’s always next year.” I hated when people said that to me. So: cake. I’ll be in our usual spot even if you’re late. Mina.",
      ],
      [
        3,
        "Decide what to do with the letter",
        "-Her name fits right over the crease. I can send it straight to her, or keep it in my pocket.",
        choice(
          "What feels right to Sonya?",
          [
            "Send it privately to Mina.",
            "-The private slot clicks. My hand stays there a second longer.",
            "I read it twice. I’m glad you sent it just to me.",
          ],
          [
            "Keep it folded. Go in person.",
            "-I slip it into my pocket. I don’t have to show her to go up.",
            "You can keep the letter. I came up here to see you.",
          ],
        ),
      ],
      [
        0,
        "Meet Mina on the roof",
        `I ate the flat bun. You’re welcome.
~5`,
        choice(
          "How does Sonya start?",
          [
            "~0",
            "I wanted you there. Even when I was jumping up and down, I kept looking for you.",
            "We talk until the buns go cold.",
          ],
          [
            "Tap the roof signal.",
            "-Two short, one long, one short. She taps it back and moves over.",
            "We sit through the warm-up without saying anything.",
          ],
        ),
        "-For once, the quiet doesn’t feel like something I have to fix.",
      ],
      [
        4,
        "Ring the last bell together",
        `~6
~1
~2
~3
~4
>What do I do at lunch tomorrow?
I have fifteen minutes between choir parts. Want me to find you?
>Yeah. By the shop.
-The bell rings. Before the first note, Mina presses the bigger half of the bun into my hand.`,
      ],
    ],
  ],
];
// All 35 stop indices remain stable for saves; side notes are not required.
const sideNotes = new Set([3, 4, 7, 10, 13, 15, 19, 24, 30]);
let index = 0;
export const chapters = scenes.map(([title, friend, item, script], i) => ({
  title,
  friend,
  item,
  stops: script.map(([j, label, ...pages]) => {
    const [x, z] = places[i][j];
    return {
      x,
      z: z - 150 * i,
      label,
      optional: sideNotes.has(index++),
      kind: j === 0 ? "friend" : j === 4 ? "bell" : "post",
      pages: pages.flatMap((p) => (typeof p === "string" ? p.split("\n") : p)),
    };
  }),
}));
export const route = chapters.flatMap((c, chapter) =>
  c.stops.map((stop) => ({ ...stop, chapter })),
);
