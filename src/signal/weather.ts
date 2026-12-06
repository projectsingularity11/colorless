import type { Exchange, Room } from "./level";

type Resident={name:string;role:string;color:string;opening:string;responses:[{answer:string;line:string;shift:number},{answer:string;line:string;shift:number}]};
const person=(name:string,role:string,color:string,opening:string,answer:string,response:string,other:string,softer:string,weight:number):Resident=>({
  name,role,color,opening,responses:[{answer,line:response,shift:-weight},{answer:other,line:softer,shift:Math.max(4,weight-2)}],
});
export const residents={
  moss:person("Jun","milk seller","#b9a77a","The milk is warm. I made an extra one for somebody who usually takes the long way home.","I can carry the extra to somebody.","You’ve already got both hands full. If you promise anyway, I’ll be counting on you.","Can I sit with mine for a minute?","Of course. I can do the dishes around you.",8),
  tea:person("Nami","tea keeper","#c89a85","You put the cup down so carefully I thought it might be empty.","Sorry. I’m trying to be easy to have around.","I don’t need an apology. I do need the counter in a minute.","Could I keep the cup a little longer?","Keep it. The one underneath it rocks, so I use it for flowers.",9),
  print:person("Fern","post clerk","#9c9d78","Do you want the clean copy? I keep the one with crossings-out in the drawer.","The clean one. I’d rather nobody saw the first.","Right. It’ll look like you knew exactly what to say on your first try.","I’ll take the one I actually wrote.","All right. I can use a bigger envelope for the creases.",7),
  radio:person("Rowan","radio technician","#ab8f88","The bench is loud. I can unplug the soldering iron if you need to think.","Leave it on. I don’t want to hold you up.","All right. Let’s keep this quick, then.","Could you turn it off, just for a minute?","Sure. It will take the same amount of time to heat up tomorrow.",9),
  soft:person("Clove","tailor","#b78d90","The mirror by the fitting room leans back. I can straighten it if you need it.","I should probably see how it looks from every side.","Hold still. I’ve got another customer after you.","I think I just need to sit down.","You can turn the stool away from the mirror. The legs are all the same length.",7),
  bakery:person("Sol","baker","#c0a181","The last rolls are the uneven ones. No need to decide quickly.","I’ll take whatever’s least trouble.","Those are already bagged up for somebody else. Pick one before I close the case.","Can I have the crooked one with the crisp edge?","That’s the one I save for myself. Good choice.",8),
  archive:person("Lin","garden keeper","#a5a17d","I put the leaky watering can under the table. Everyone kept lifting it without asking why it was there.","I’d better take it out of your way.","Wait. Its drip is watering something. Now we’ll have to put it back.","Was there a reason you left it?","Look under it. That little thing was dry all week.",8),
  clock:person("Vale","clock repairer","#9ba48b","That clock gains four minutes a day. The owner likes arriving early.","Could you set it faster for me too?","I can. You’ll still notice the minutes after you get there.","Can I leave mine alone for today?","You can. Here, there isn’t anything to be late for.",6),
  signal:person("Lark","switchboard operator","#9ba3a1","Once in a while somebody rings just to hear another person pick up.","I’d feel bad tying up the line like that.","There is usually someone waiting. It’s hard to tell who needs it most.","Would you pick up if I did that?","If I was here, I’d pick up. I might be having dinner, but I’d pick up.",8),
  depot:person("Pip","conductor","#b09e7b","I can hold the doors, but I can’t hold the whole timetable.","I should go even if I’m not ready.","You have about a minute. It gets tight after that.","Can you tell me when the next one leaves?","Twenty past. The light at the end of the platform is for people waiting.",8),
  records:person("Ash","records keeper","#a58f91","If someone’s in the wrong ledger, we keep the line and add what they tell us.","Could you erase the part that’s wrong?","We aren’t allowed to wipe the entry. You can add a note, if you like.","Could I write the note in my own words?","Yes. Leave a margin at the bottom in case you think of something else.",7),
  makers:person("Kit","bench keeper","#ba9a79","That vice sticks when you turn it too far. I’ve been meaning to show someone.","I can probably get it open on my own.","It twists the whole table. Stop there before we lose a leg.","Can you hold the other end while I turn it?","Yes. Wait until you feel me take the weight.",8),
} satisfies Partial<Record<Room,Resident>>;

export type ResidentRoom=keyof typeof residents;
export function hasResident(room:Room|null):room is ResidentRoom{return room!==null&&Object.hasOwn(residents,room);}
export const residentPosition={x:1.53,z:-.96};
export type Encounters=Partial<Record<ResidentRoom,0|1>>;
export function readEncounters(value:unknown):Encounters{
  if(!value||typeof value!=="object")return {};
  return Object.fromEntries(Object.keys(residents).flatMap(k=>{
    const choice=(value as Record<string,unknown>)[k];
    return choice===0||choice===1?[[k,choice]]:[];
  }));
}
export const steadyWeather=60;
export const clampWeather=(n:number)=>Math.min(100,Math.max(0,n));
export function weatherSaturation(weather:number){
  // Near-monochrome after the booth, with the strongest changes in the range Sonia moves through most.
  const t=Math.min(1,Math.max(0,(weather-22)/60));
  return .025+1.795*t*t*(3-2*t);
}
export const weatherName=(n:number)=>n>=75?"Bright":n>=51?"Steady":n>=28?"Overcast":"Heavy";

export function residentExchange(room:ResidentRoom,seen:Encounters):Exchange{
  const p=residents[room], memory=seen[room];
  if(memory!==undefined)return {lines:[{speaker:p.name,text:memory===0?"You can come back through whenever you need to.":"We’ve still got a little room here."}]};
  return {lines:[{speaker:p.name,text:p.opening}],choices:p.responses.map(r=>({text:r.answer,reply:{speaker:p.name,text:r.line}}))};
}

export function weatherAfter(stage:number,ending:boolean){
  if(stage===0)return -31;
  if(ending)return 24;
  if(stage===3||stage===7||stage===9||stage===13)return 8;
  return 0;
}
