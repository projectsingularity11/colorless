export type Ward = "canal" | "market" | "station";
export type TargetId = Ward | `relay-${Ward}` | "tower";
export type Line = { speaker: string; text: string };
export type Exchange = { lines: Line[]; choices?: { text: string; reply: Line }[] };
export type Vec = { x: number; z: number };
export type Block = Vec & { w: number; d: number; top?: number };

export const wards = {
  canal: { name: "Mina", district: "Canal Garden", color: "#f383b3", home: { x: -13, z: 1 }, relay: { x: -17, z: -4 }, walk: [[-13,1],[-11,0],[-12,-2],[-14,-1]] },
  market: { name: "Tory", district: "Lantern Market", color: "#ff9966", home: { x: 12, z: 1 }, relay: { x: 17, z: -4 }, walk: [[12,1],[14,1],[14,-1],[11,-1]] },
  station: { name: "Iris", district: "Skyline Station", color: "#afa2fa", home: { x: 4, z: -15 }, relay: { x: 7, z: -19 }, walk: [[4,-15],[6,-15],[5,-13],[2,-13]] },
} satisfies Record<Ward, { name: string; district: string; color: string; home: Vec; relay: Vec; walk: number[][] }>;
export const wardKeys: Ward[] = ["canal", "market", "station"];
export const spawn = { x: 0, z: 12 };
export const tower = { x: 0, z: -25 };
export const petals: Vec[] = [{x:-4,z:8},{x:-10,z:4},{x:-17,z:3},{x:8,z:6},{x:16,z:3},{x:17,z:-6},{x:-4,z:-11},{x:8,z:-14},{x:-4,z:-23}];

export interface Progress {
  met: Partial<Record<Ward, number>>;
  lit: Ward[];
  petals: number[];
  ending: number | null;
}
const empty = (): Progress => ({ met: {}, lit: [], petals: [], ending: null });
export const newProgress = empty;
export const saveKey = "soft-signal.v1";
export function readProgress(): Progress | null {
  try {
    const value = JSON.parse(localStorage.getItem(saveKey) ?? "null");
    if (!value || typeof value !== "object" || !Array.isArray(value.lit) || !Array.isArray(value.petals)) return null;
    const met: Progress["met"] = {};
    for (const ward of wardKeys) {
      const n = value.met?.[ward];
      if ([0,1,2].includes(n)) met[ward] = n;
    }
    const lit = wardKeys.filter(ward => value.lit.includes(ward) && met[ward] !== undefined);
    const found = [...new Set<number>(value.petals.filter((i: number) => Number.isInteger(i) && i >= 0 && i < petals.length))];
    const ending = lit.length === 3 && [0,1,2].includes(value.ending) ? value.ending : null;
    return { met, lit, petals: found, ending };
  } catch { return null; }
}

export function objective(progress: Progress) {
  if (progress.ending !== null) return "Walk the ward at your own pace.";
  if (progress.lit.length === 3) return "Take the three signals to the Lantern Tower.";
  const next = wardKeys.find(ward => progress.met[ward] !== undefined && !progress.lit.includes(ward));
  if (next) return `Tune the relay at ${wards[next].district}.`;
  return Object.keys(progress.met).length ? "Find another neighbor and their relay." : "Meet the neighbors. Start wherever you like.";
}

export function relayWard(id: TargetId): Ward | null {
  return id.startsWith("relay-") ? id.slice(6) as Ward : null;
}

export function conversation(id: TargetId, progress: Progress): Exchange {
  const relay = relayWard(id);
  if (relay) {
    const { name, district } = wards[relay];
    if (progress.lit.includes(relay)) return { lines: [{speaker: "Sonia", text: `The ${district} relay is holding its color.`}] };
    if (progress.met[relay] === undefined) return { lines: [{speaker: "Sonia", text: `The relay is locked to its old recording. ${name} might know whose voice it’s waiting for.`}] };
    return { lines: [{speaker: "Sonia", text: relayText[relay]}] };
  }
  if (id === "tower") {
    if (progress.lit.length < 3) return { lines: [{speaker: "Sonia",text: "Three dead lights. The tower is waiting for a signal from each neighborhood."}] };
    if (progress.ending !== null) return {lines: [{speaker: "Sonia",text:"You can hear the city breathing between announcements now."}]};
    return finale;
  }
  const ward = id as Ward;
  const name = wards[ward].name;
  if (progress.lit.includes(ward) || progress.met[ward] !== undefined) {
    return {lines:[{speaker:name,text:progress.lit.includes(ward) ? afterRelay[ward] : `The ${wards[ward].district} relay. Look for the little ring of light around it.`}]};
  }
  return stories[ward];
}

const relayText: Record<Ward,string> = {
  canal: "Mina’s breath comes through first. You leave that part in.",
  market: "The word “help” sits there in blue light. No one rushes to clear it.",
  station: "The new announcement goes out with a pause big enough to stand in.",
};
const afterRelay: Record<Ward,string> = {
  canal: "Someone brought me a chair. I don’t know what to do with that yet. I’m sitting in it.",
  market: "We sold exactly one lantern. I was trying to do the work of ten flowers for that.",
  station: "There’s a quiet line on the new board. People are using it.",
};
const stories: Record<Ward, Exchange> = {
  canal: {
    lines: [
      {speaker:"Mina", text:"Hold this wire? Wait. If you let go and it goes dark, that’s on me."},
      {speaker:"Sonia", text:"Your board said everything was fine."},
      {speaker:"Mina", text:"You can set it to say that every morning. Saves about twenty seconds."},
    ],
    choices: [
      {text:"I’ve been doing that too.",reply:{speaker:"Mina",text:"Yeah? I hate that I’m glad to hear that. Let’s put a different recording up."}},
      {text:"I can hold this. I can’t fix it alone.",reply:{speaker:"Mina",text:"Good. We have two hands and a relay that takes four. Tell it that."}},
      {text:"Could we leave the light off for a minute?",reply:{speaker:"Mina",text:"I keep thinking everyone will notice. Okay. Let them notice the new signal when it goes up."}},
    ],
  },
  market: {
    lines: [
      {speaker:"Tory",text:"Terrific night. Sold one lantern. It was to myself."},
      {speaker:"Sonia",text:"You took your name off the board."},
      {speaker:"Tory",text:"There’s no setting for ‘I need someone to take the next shift.’ Just green lights and an apology."},
    ],
    choices:[
      {text:"Put your name back. I’ll wait with you.",reply:{speaker:"Tory",text:"Okay. Don’t make me do a brave speech about it."}},
      {text:"Let’s give the relay that missing setting.",reply:{speaker:"Tory",text:"A whole button for ‘help’? I’d buy that. You know, if I hadn’t bought this lantern."}},
      {text:"I told everyone I’d cover tonight. I can’t.",reply:{speaker:"Tory",text:"Then we both say it. It’ll sound much worse in my voice, which might help."}},
    ],
  },
  station: {
    lines:[
      {speaker:"Iris",text:"Sonia. Did you know you’re peeling the lining off that ticket with your thumbnail?"},
      {speaker:"Sonia",text:"The announcements are too loud tonight."},
      {speaker:"Iris",text:"We lost the quiet waiting room when they redid the platform. I have the key to the old one."},
    ],
    choices:[
      {text:"Could we open it?",reply:{speaker:"Iris",text:"Yes. I’ll turn the fan on first. It gets stuffy when the door’s shut."}},
      {text:"Can we make that part of the announcement?",reply:{speaker:"Iris",text:"I can record it. Can you leave a few seconds after ‘if you need it’?"}},
      {text:"I want to stand here for a bit.",reply:{speaker:"Iris",text:"I can stand with you. When you’re ready, the station relay needs the new message."}},
    ],
  },
};
const finale: Exchange = {
  lines:[
    {speaker:"Sonia",text:"Three green lights. I know exactly what the old recording would say."},
    {speaker:"Mina",text:"The microphone is on. I can take a step back if you want."},
  ],
  choices:[
    {text:"I’m having a hard night.",reply:{speaker:"Mina",text:"Okay. I’ll leave my light on a little longer."}},
    {text:"Can someone stay for a minute?",reply:{speaker:"Tory",text:"You’ve got a minute. You’ve got the whole bench, if you want it."}},
    {text:"I don’t have the words yet.",reply:{speaker:"Iris",text:"Then we’ll leave a pause in the announcement."}},
  ],
};
export const epilogue = [
  "The crossing lights stay green. Yours gets to be whatever color it is.",
  "There’s room beside you on the bench. The whole city can wait a minute.",
  "The first thing the city hears is quiet. Someone stays to hear the rest.",
];

export function terrainHeight(p: Vec, blocks: Block[], ceiling = Infinity) {
  return blocks.reduce((height, b) => {
    if (b.top === undefined || b.top > ceiling || Math.abs(p.x - b.x) > b.w / 2 || Math.abs(p.z - b.z) > b.d / 2) return height;
    return Math.max(height, b.top);
  }, 0);
}
export function walkable(p: Vec, foot: number, blocks: Block[], radius = .29) {
  if (Math.abs(p.x) > 26 || Math.abs(p.z) > 29) return false;
  return !blocks.some(b => {
    if (b.top !== undefined && b.top <= foot + .025) return false;
    const x = Math.max(Math.abs(p.x-b.x)-b.w/2,0);
    const z = Math.max(Math.abs(p.z-b.z)-b.d/2,0);
    return x*x+z*z < radius*radius;
  });
}
