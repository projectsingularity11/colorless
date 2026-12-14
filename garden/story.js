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
        `There you are! I saved you the corner piece. I had to tell a small child it had onions in it.
>Does it?
No. I’m a little ashamed. Hey, did you open yours yet?
-She’s got the blue envelope tucked in her scarf. The corner says Royal Choir. I know because I spent breakfast cutting mine into very small squares.
>We’re going to be late for the bell run.
Sonya. Did you get in?`,
        choice(
          "What I want to say",
          [
            "I didn’t. I thought I would.",
            "-I get as far as “I”. Her face is so bright.",
            "I thought I would get in.",
          ],
          [
            "I practiced every lunch for a year.",
            "-My mouth makes the shape for “practiced”. Nothing comes out.",
            "I really wanted that place.",
          ],
        ),
        `>I’m fine! Show me yours.
I got the low part! The one where we sound like bees in a jar. I nearly woke the house up.
>Min! I knew it!
-I mean it. That’s the part that makes this so confusing.
We can still do our thing after, right? Two buns on the roof before the festival?
>Of course. I’ll meet you up there.
The first mailbag’s at the red post. Five ward bells to wake before sundown, Madam Postmaster.
>Deputy. The hat’s too big.`,
      ],
      [
        1,
        "Collect the morning post",
        `-Every year, the castle gives the choir students the night off and makes the rest of us deliver festival letters. Last year Mina and I traded half the route for a bag of plums.
-I packed two satchels this morning. One’s still got a little plum stone in the lining.
@Instructions from the postmaster
@Match each seal to its slot. Tug the brass bell to send the lot uphill. No peeking under the flaps. Especially you, Sonya.`,
        action(
          "Sort the seals from left to right",
          ["Crown", "Bee", "Plum"],
          [1, 2, 0],
          "A bee lands on a plum under the crown.",
        ),
        `-There’s a blank card stuck to the bottom. I slide it into the little pocket with the stone.`,
      ],
      [
        2,
        "Write on the blank card",
        `-Dear Mina,
-I got as far as the last four names. I went back to the top and started again. I kept thinking I’d skipped a line.
-I could give this to her. She’d know what to say. She usually does.
-Then I picture her holding that envelope behind her back for the rest of the day.`,
        action(
          "Fold the words out of sight",
          ["Right edge", "Left edge", "Bottom"],
          [1, 0, 2],
          "Left over the writing, right over left, bottom up.",
        ),
        `-I turn it over. On the clean side I write, “Don’t forget the buns.”`,
      ],
      [
        3,
        "Find the roof tickets",
        `@Two places. West parapet. Admits one singer and one guest.
-Guest. That’s new.
-There’s a dotted line down the middle. For a second I want to tear it and let the wind have my half.
-I bend it until it goes woolly instead. It fits behind the buckle of my bag.`,
      ],
      [
        0,
        "Return Mina’s half",
        `You folded it exactly where our noses are in the picture.
>Improvement, I think.
I wish you’d heard the other kids in there. One girl sang so high the window buzzed. I wanted to put my hand on it.
>Tell me everything tonight.
-I say it too fast. She looks at me for a second. Then somebody calls her name, and we both look away.`,
      ],
      [
        4,
        "Ring the gate bell",
        `@Gate mail ready. One card unaddressed. Keep or return?
-Keep. I press the folded card flat against my ribs.
-The bell answers in two notes. The space between them is exactly long enough for Mina to sing the third.`,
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
        "Find Tory in the orchard",
        `Bad news, Deputy. I’m officially too funny.
>That does sound serious.
I tripped on the stage curtain at rehearsal. The whole back row laughed. So now I’ve got to do it on purpose, twice, in front of everyone.
>I thought you did it on purpose the first time.
See? Talent. Could you grab my new part? The stage manager left it with the apple post.
-He tips an invisible hat. When I turn around he’s rubbing the same spot on his knee.`,
      ],
      [
        1,
        "Pick up the new part",
        `@Scene one. The fool enters, trips, drops letters. Pause for laughter. Exit.
@Scene three. Same again. Leave time for applause.
-A paper mustache is pinned to the script. On the back, in Tory’s careful writing, there’s a whole speech about a king who forgets his own birthday.
-I remember him trying it on us behind the shop. Mina cried a little. I did too, but I blamed the onions.`,
      ],
      [
        2,
        "Check the playbill",
        `-Someone has pasted a strip over Tory’s name. It says “and a very special surprise.”
-Three copies of the old bill are rolled up under the shelf. The king’s speech has little marks where Tory wanted to breathe.
-I hum it under my breath. He’d have been good.`,
        action(
          "Put the torn cue in order",
          ["my name", "They remembered", "but forgot me."],
          [1, 0, 2],
          "Start with “They”. The full stop goes last.",
        ),
      ],
      [
        0,
        "Bring Tory the script",
        `How many lines?
>I brought you the old one too.
Ah. Right. Here, put this on. You’ll look like the postmaster.
-He holds the mustache out. It shakes a little. I nearly give him my best postmaster voice.`,
        choice(
          "Stay with Tory",
          [
            "Did you want to do the speech?",
            "Yeah. I did. I keep making jokes about it and people keep believing me. Which I suppose is the idea.",
            "Tory does the king’s speech for the two of us. He takes a bow so deep his mustache falls off.",
          ],
          [
            "Sit beside him for a minute.",
            "We can sit. Just don’t look directly at me. I’ve got a very embarrassing face happening.",
            "Tory leaves a space beside him on the wall and pats it twice.",
          ],
        ),
        `You ever laugh so nobody gets there first?
>Sometimes I do this ridiculous bright voice.
What ridiculous bright voice?
>Exactly.
-He laughs once. This time I can hear his snort.`,
      ],
      [
        3,
        "Post Tory’s request",
        `@Please let me try the king’s part once before you decide. I’ll still do the fall if I can wear knee pads. Tory.
-He’s crossed out “sorry to be a pain” so hard the pen went through.
-I put my card beside his on the shelf. They’re the same size. His goes in. Mine goes back in my bag.`,
      ],
      [
        4,
        "Ring the orchard bell",
        `-The sound knocks a little shower of petals off the trees.
-A reply rattles down the tube before the bell stops moving.
@Bring your crown at four. We’ll listen.
-I want to find him and read it out in the voice. I leave the seal on instead.`,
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
        "Meet Iris at the sewing court",
        `Stand still. Your pocket’s coming off.
>It’s always been like that.
Yes. It’s always been coming off.
-She bites a thread in half. I used to stand this close to her every lunch while she pinned our choir hems.
I’ve been asked to fix thirty collars by tonight. I said yes before I heard the number.
>We can split them.
There. You did it too.`,
      ],
      [
        1,
        "Read the work order",
        `@Violet Court alterations. Thirty silver collars, two sleeves, one unfortunate incident involving a jam tart.
-Under the work order is a chalk tally. Five little groups of six. Iris has ticked off four collars.
-I start doing the arithmetic for how fast we could finish. I’ve got mail to carry, my own uniform to return and a roof to be on.
-I put a tick on the tally anyway. Then I rub it out.`,
      ],
      [
        2,
        "Unpick the sample",
        `-A sample collar is tacked to the post. I know this seam. Pick the wrong end and you pull the knot tighter.
-I used to come home with little bits of purple thread caught in my petals. Dad said he could always tell when I’d had a good day.`,
        action(
          "Loosen the three stitches",
          ["Middle", "Knot", "Loose end"],
          [2, 0, 1],
          "Follow the loose end through the middle to the knot.",
        ),
        `-The thread comes away in one long piece. My hands are steadier with something to do.`,
      ],
      [
        3,
        "Read the tailor’s offer",
        `@Iris, the apprentices can finish the collars after practice. Leave what you can’t do in the west box. No need to explain.
-It’s dated three days ago.
-I imagine answering this the way I’ve been answering everybody. “Thanks so much! All sorted!”
-It would take less than a minute. The collars would still be there.`,
      ],
      [
        0,
        "Give Iris the thread",
        `I saw that note. I’ve worked here two years and that’s the first time they’ve trusted me with festival silver.
>What if they think you can’t do it?
Exactly. And I can. Just maybe not by eight tonight.
-The rain starts. She tucks her sewing under my cloak. For a minute we’re a very odd tent.`,
        choice(
          "What can Sonya offer?",
          [
            "I can carry the unfinished ones.",
            "All right. I’ll write down where I stopped. Twenty-six. Oh, I hate writing that number.",
            "Iris waves with both hands. For once there isn’t a pin between her teeth.",
          ],
          [
            "I can stay while you ask them.",
            "Could you? Don’t say anything. I’ll do the talking or we’ll both end up sewing.",
            "Iris shows me a note from the apprentices. They’ve offered her Thursdays.",
          ],
        ),
        `You know you can say no to me too, right? Even if I’ve got a needle right next to your ear.
>I can’t sew tonight.
There. Didn’t even prick you.`,
      ],
      [
        4,
        "Send the silver collars",
        `-The apprentices collect the parcel. A scrap of purple thread still loops around my thumb.
-I open my card and write another line.
-I keep seeing your name on the list. I keep wanting it to be mine.
-I fold it before the rain can get to it.`,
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
        `If anybody asks, I’m inspecting the weather.
>How’s it doing?
Wet. Very thorough.
-Fern’s the one who showed us the way onto the roof. They used to lead the procession. Now they’re hiding from it.
I’ve been trying to get ten minutes on my own since breakfast. Every time I go quiet somebody sends for a committee.
>Should I go?
Stay for a bit. You’re only one person.`,
      ],
      [
        2,
        "Fetch the quiet room key",
        `@West gallery. Return before the last bell. Please leave the chairs the way you found them.
-There are two different keys on the hook. One opens the rehearsal hall. The other is polished smooth around the edges.
-I used to sit in that little room with Mina and make up terrible rhymes for the names on the honor board.
-“Dame Louise, knight of cheese.” I laugh, and I’m surprised how much it hurts.`,
      ],
      [
        1,
        "Choose a door sign",
        `-There’s a stack of signs for the gallery door. Fern asked for ten minutes. None of these say ten minutes.
-They say “Come in!” or “Out for the day.” Somebody’s left a pen dangling from a string.`,
        choice(
          "Write a sign for Fern to check",
          [
            "Back in ten minutes.",
            "-I draw the two hands of a clock beside it.",
            "The little clock on Fern’s sign has acquired a face and a mustache.",
          ],
          [
            "Please knock and wait.",
            "-I leave enough space underneath for Fern to add a line.",
            "Under my writing Fern has added, “Biscuits welcome.”",
          ],
        ),
      ],
      [
        0,
        "Ask Fern about the sign",
        `That’ll work. Can you leave my name off it?
>Of course.
I told a friend I was nervous once and by supper the whole table had suggestions. Someone brought me a chart.
>Did it have stickers?
Lovely stickers. Still wish they’d asked.
-I put the key in Fern’s hand. My thumb catches on the purple thread.
Is there something you want to tell me?
>There is. But I don’t want to tell you.
That’s a very good answer.`,
      ],
      [
        3,
        "Try the gallery speaking tube",
        `@Practice line. Disconnected from the castle. Nothing spoken here carries past this wall.
-I put my mouth to the brass funnel. There’s no one at the other end.
>Dear Mina. I…
-The sound won’t move past my teeth. My neck is hot. I look behind me. There’s a beetle on the ledge.
>Don’t look at me like that.`,
        action(
          "Tap out our old roof signal",
          ["Long", "Short"],
          [1, 1, 0, 1],
          "Two short taps, one long, one short.",
        ),
        `-The beetle walks straight into the tube. I decide to take it as encouragement.`,
      ],
      [
        4,
        "Ring the gallery bell",
        `-A slip flutters out of the return slot.
@From Mina. Do you want me to wait for you at rehearsal? I’ve got the buns. One’s a bit flat.
-Her handwriting goes uphill when she’s excited.
-I try to write “Please wait.” I send “Go ahead.”`,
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
        `Hey, sunshine. They’re looking for you at the rehearsal gate.
>Great! Who?
I don’t know. I was busy getting my picture taken with a lantern that was on fire.
>Aren’t they supposed to be?
The outside, Sonya.
-She has a little crescent of soot where her eyebrow would be.
You’ve done the sunshine voice six times today. Do I get a prize for noticing?
>I need to get on with the post.`,
      ],
      [
        1,
        "Open the rehearsal gate notice",
        `@All unsuccessful applicants should return their loaned ribbons before the evening procession. Thank you for trying out.
-It takes me three tries to undo the pin.
-A girl in a new silver collar holds the box open for me. I recognize the wobbly stitch near the hem.
>Thank you. Have a good show!
-There it goes again. That voice. I want to put my hand over my mouth.`,
      ],
      [
        3,
        "Look for a missing pin",
        `-I find my pin stuck through the corner of my letter. I unfold it on the lid of the box.
-The words are still there. Except now, under “I keep wanting it to be mine,” there’s a little rusty hole.
-I add “I’m happy for you.” Then I cross that out because it looks like a lie. Then I put it back because it isn’t.`,
        action(
          "Put both lines back on the card",
          ["for you.", "I’m happy", "I’m sad", "for me."],
          [1, 0, 2, 3],
          "“I’m happy for you.” Then “I’m sad for me.”",
        ),
      ],
      [
        2,
        "Check the return slot",
        `@For Sonya. Found this under the bench after tryouts. Thought you might want it for next year. M.
-It’s the spare ribbon I tied around Mina’s wrist when she couldn’t stop shaking.
-I’d forgotten that. I’d spent all day remembering how easy it had been for her.
-The bell above the slot gives a little hiccup. There’s a second note.
@Also, I don’t know if you want me to pretend today was normal. I’m trying. I’m bad at it.`,
      ],
      [
        0,
        "Go back to Fiona",
        `I owe you an apology. I thought I could tease you into talking. That was rotten.
>Can you ask me again?
Which bit?
>Just ask me how I am. And if I say I’m fine, can you wait a second?
How are you, Sonya?
>Fine.
-She looks at the soot on her sleeve. She rubs it with her thumb. She waits.`,
        choice(
          "Try once more",
          [
            "I didn’t get in.",
            "I’m sorry. I know how early you got up to practice. I could hear you through my bedroom wall.",
            "Fiona offered to walk with me to speak to our choir teacher tomorrow.",
          ],
          [
            "I don’t think I can say it.",
            "Okay. Do you want me to stay until you’re ready to walk? I’ve got nowhere I need to be.",
            "Fiona said she’d meet me outside the school counselor’s door if I wanted company.",
          ],
        ),
        `>Can you help me with something tomorrow?
Yes. Tell me where to meet you when you know.
-My voice sounds awful. It sounds like me.`,
      ],
      [
        4,
        "Ring the lantern bell",
        `-One bell left. The choir starts warming up across the bridge.
-I know where Mina’s voice will come in. I breathe in with her. I don’t sing.
-For the first time today I think I might actually go up to the roof.`,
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
        "Collect the last delivery",
        `@For the deputy postmaster. Kindly return the spare satchel. You appear to have taken two.
-I laugh so hard I have to put the bag down. I’ve been carrying her half of the route all day.
-At the bottom of it there’s a paper bag. There’s a square of cake inside and a little drawing of an onion.`,
      ],
      [
        2,
        "Read the back of the bag",
        `@I was going to write you something nice about next year. Then I remembered how much I hated it when people said that to me last year.
@So you get cake. And I’ll be at the usual spot even if you’re late.
@P.S. The little kid got the other corner. I’m not a monster.
-I crumble a bit of the icing between my fingers. It’s gone soft in the rain.`,
      ],
      [
        3,
        "Address the folded card",
        `-I put her name on the outside. Three lines of writing, two folds, one hole, a bit of icing. It seems like a very small thing to have carried this far.
-The public slot goes to the festival reader. The little one goes straight to the roof. Or I could take it myself.`,
        choice(
          "Who gets to see it?",
          [
            "Send it privately to Mina.",
            "-The little flap shuts. My hand stays there long after I feel the tug on the other side.",
            "I read it twice. I’m glad you sent it just to me.",
          ],
          [
            "Keep it folded. Go in person.",
            "-I tuck it behind my ticket. If I can’t get it out I can always try the taps.",
            "You can keep the letter. I came up here to see you.",
          ],
        ),
      ],
      [
        0,
        "Find Mina on the terrace",
        `I’ve eaten the flat one. You’re welcome.
>Min.
Yeah?
~5
-I look at the little gap between us. Just enough room for another person. Or a bag. Or a whole year of lunches.
>I was going to tell you before. Down at the gate.
I know. I was going to ask again. Then I thought maybe you’d be mad if I did.
>Maybe I would’ve been.
Oh.
>Can we try anyway?`,
        choice(
          "Make a little room",
          [
            "~0",
            "I know. I really wanted you there. Even when I was jumping around about getting in, I kept looking for you.",
            "We talk until the buns go cold.",
          ],
          [
            "Tap the roof signal.",
            "-Two short, one long, one short. She taps it back against my boot. She moves over until our shoulders touch.",
            "We sit through the warm-up without saying anything.",
          ],
        ),
        `>I’m so happy for you, Mina. And I’m so jealous I couldn’t even look at you this morning.
I wondered why you kept looking at my ear.
>I was trying to think of a way to say it where I still sounded nice.
You did sound nice. You sounded like you were selling me something.
-I snort. Then she does. Then I cry a little, which I was really hoping not to do.
Do you want a hug or do you want me to be furious about the list?
>Can you be furious very quietly?
-She shakes one tiny fist at the castle.`,
      ],
      [
        4,
        "Ring the last bell together",
        `-Mina puts her hand over mine on the rope. I can feel her counting us in.
~6
-Down in the courtyard, I spot our friends.
~1
~2
~3
~4
>The thing I’m scared of is tomorrow. Where do I go at lunch?
I get fifteen minutes between parts. I’ll come find you. What about the other days?
>I don’t know yet.
-This time I let the sentence end there.
-The bell rings. The choir takes a breath. In the quiet before the first note, Mina presses the bigger half of the bun into my hand.`,
      ],
    ],
  ],
];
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
      kind: j === 0 ? "friend" : j === 4 ? "bell" : "post",
      pages: pages.flatMap((p) => (typeof p === "string" ? p.split("\n") : p)),
    };
  }),
}));
export const route = chapters.flatMap((c, chapter) =>
  c.stops.map((stop) => ({ ...stop, chapter })),
);
