export type Ward = "canal" | "market" | "station";
export type Room = "tea" | "radio" | "archive";
export type TargetId = Ward | `relay-${Ward}` | `entry-${Room}` | "tower" | "dispatch" | "exit-room" | "room-note";
export type Line = { speaker: string; text: string };
export type Exchange = { lines: Line[]; choices?: { text: string; reply: Line }[] };
export type Vec = { x: number; z: number };
export type Block = Vec & { w: number; d: number; top?: number; height?: number };
export type Checkpoint = Vec & { room: Room | null };

export const wards = {
  canal: { name: "Mina", district: "Canal Garden", color: "#f383b3", home: { x: -13, z: 1 }, relay: { x: -17, z: -4 }, walk: [[-13,1],[-11,0],[-12,-2],[-14,-1]] },
  market: { name: "Tory", district: "Lantern Market", color: "#ff9966", home: { x: 12, z: 1 }, relay: { x: 17, z: -4 }, walk: [[12,1],[14,1],[14,-1],[11,-1]] },
  station: { name: "Iris", district: "Skyline Station", color: "#afa2fa", home: { x: 4, z: -15 }, relay: { x: 7, z: -19 }, walk: [[4,-15],[6,-15],[5,-13],[2,-13]] },
} satisfies Record<Ward, { name: string; district: string; color: string; home: Vec; relay: Vec; walk: number[][] }>;
export const wardKeys: Ward[] = ["canal", "market", "station"];
export const spawn = { x: 0, z: 12 };
export const dispatch = { x: 0, z: 7.6 };
export const tower = { x: 0, z: -25 };
export const rooms = {
  tea: { name:"Tea Stand", entry:{x:-12,z:16.9}, wall:"#bab29e", floor:"#9f7961", note:"By the kettle, a sign reads NO NEED TO EXPLAIN. Under it, two cups are already out." },
  radio: { name:"Radio Workshop", entry:{x:9,z:18}, wall:"#9eaaa7", floor:"#7c8077", note:"A repair slip says the silence between words is working as intended." },
  archive: { name:"Garden House", entry:{x:-15,z:-10}, wall:"#a8a799", floor:"#917b69", note:"Someone crossed out the answers on an old dispatch card and wrote, ‘Let me try that again.’" },
} satisfies Record<Room,{name:string;entry:Vec;wall:string;floor:string;note:string}>;
export const roomKeys: Room[] = ["tea","radio","archive"];

export interface Progress {
  met: Partial<Record<Ward, number>>;
  lit: Ward[];
  checkedIn: boolean;
  checkpoint?: Checkpoint;
  ending: number | null;
}
const empty = (): Progress => ({ met: {}, lit: [], checkedIn: false, ending: null });
export const newProgress = empty;
export const saveKey = "soft-signal.v1";
export function readProgress(): Progress | null {
  try {
    const value = JSON.parse(localStorage.getItem(saveKey) ?? "null");
    if (!value || typeof value !== "object" || !Array.isArray(value.lit)) return null;
    const met: Progress["met"] = {};
    for (const ward of wardKeys) {
      const n = value.met?.[ward];
      if ([0,1,2].includes(n)) met[ward] = n;
    }
    const lit = wardKeys.filter(ward => value.lit.includes(ward) && met[ward] !== undefined);
    const ending = lit.length === 3 && [0,1,2].includes(value.ending) ? value.ending : null;
    const place = value.checkpoint;
    const checkpoint: Checkpoint | undefined = place && Number.isFinite(place.x) && Number.isFinite(place.z)
      && Math.abs(place.x) < 26 && Math.abs(place.z) < 29 && (place.room === null || roomKeys.includes(place.room))
      && (place.room === null || (Math.abs(place.x)<4.5 && Math.abs(place.z)<5.5))
      ? {x:place.x,z:place.z,room:place.room} : undefined;
    return { met, lit, checkedIn: value.checkedIn === true || Object.keys(met).length > 0, ending, ...(checkpoint ? {checkpoint}: {}) };
  } catch { return null; }
}

export type Task = { text:string; detail:string; point:Vec };
export function nextTask(progress: Progress, position:Vec, requested:Ward|null=null):Task | null {
  if (progress.ending !== null) return null;
  if (!progress.checkedIn) return {text:"Check in at the signal booth",detail:"Follow the lit markers across the square.",point:dispatch};
  if (progress.lit.length === 3) return {text:"Broadcast from Lantern Tower",detail:"The three relays are ready. Head to the tower.",point:{x:tower.x,z:tower.z+1.7}};
  const ward = requested&&!progress.lit.includes(requested) ? requested :
    wardKeys.find(key=>progress.met[key]!==undefined&&!progress.lit.includes(key)) ?? wardKeys.find(key=>!progress.lit.includes(key))!;
  const place=wards[ward];
  if(progress.met[ward]!==undefined)
    return {text:`Tune the relay at ${place.district}`,detail:"Use the street-side panel or jump up the steps.",point:{x:place.relay.x+(position.x<=place.relay.x?-2.22:2.22),z:place.relay.z}};
  return {text:`Find ${place.name} at ${place.district}`,detail:"Follow the markers and talk to them.",point:place.home};
}
export function objective(progress: Progress) {
  return nextTask(progress,spawn)?.text ?? "The broadcast is over. Take your time.";
}
export function relayWard(id: TargetId): Ward | null {
  return id.startsWith("relay-") ? id.slice(6) as Ward : null;
}

export function conversation(id: TargetId, progress: Progress, room:Room|null=null): Exchange {
  if (id==="dispatch") return progress.checkedIn
    ? {lines:[{speaker:"Signal booth",text:"Check-in complete. Status: fine."}]}
    : {lines:[
      {speaker:"Sonia",text:"First shift. Three stops, one microphone. I even got here early."},
      {speaker:"Signal booth",text:"Before you go, tell us how you’re doing."},
      {speaker:"Sonia",text:"I’m excited. I’m also a little scared. Can it be both?"},
      {speaker:"Signal booth",text:"One answer only. Hold your smile until the light turns green."},
      {speaker:"Sonia",text:"I’m fine. …There. It took that one."},
    ]};
  if(id==="room-note")return {lines:[{speaker:"Sonia",text:room?rooms[room].note:"You leave the note where you found it."}]};
  if(id.startsWith("entry-")||id==="exit-room")return {lines:[]};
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
  if (!progress.checkedIn) return {lines:[{speaker:name,text:"First shift? The booth in the square has your route. I’ll be here."}]};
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
      {speaker:"Sonia", text:"The booth took ‘fine’ from me. Your board said the same thing."},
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

// The route uses pedestrian clearance and stops on the nearest reachable square.
export function findTrail(from:Vec,to:Vec,blocks:Block[]):Vec[] {
  const width=55,size=width*61;
  const clamp=(v:number,a:number,b:number)=>Math.max(a,Math.min(v,b));
  const index=(p:Vec)=>clamp(Math.round(p.x)+27,0,width-1)+width*clamp(Math.round(p.z)+30,0,60);
  const coordinate=(i:number)=>({x:i%width-27,z:Math.floor(i/width)-30});
  const start=index(from), queue=new Int16Array(size), parent=new Int16Array(size);
  parent.fill(-1);parent[start]=start;queue[0]=start;
  let head=0,tail=1,best=start;
  const score=(i:number)=>{const p=coordinate(i);return (p.x-to.x)**2+(p.z-to.z)**2;};
  while(head<tail){
    const i=queue[head++], p=coordinate(i);
    if(score(i)<score(best))best=i;
    if(score(i)<.45)break;
    for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){
      const q={x:p.x+dx,z:p.z+dz}, next=index(q);
      if(parent[next]!==-1||!walkable(q,0,blocks,.40)||!walkable({x:p.x+dx*.5,z:p.z+dz*.5},0,blocks,.36))continue;
      parent[next]=i;queue[tail++]=next;
    }
  }
  const route:Vec[]=[];
  for(let i=best;i!==start;i=parent[i])route.unshift(coordinate(i));
  return route;
}
