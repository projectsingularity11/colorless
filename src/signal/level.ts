import { clampWeather, hasResident, readEncounters, residentExchange, residents, steadyWeather, weatherAfter, type Encounters } from "./weather";

export type Ward = "canal" | "market" | "station";
export type Line = { speaker: string; text: string };
export type Exchange = { lines: Line[]; choices?: { text: string; reply: Line }[] };
export type Vec = { x: number; z: number };
export type Block = Vec & { w: number; d: number; top?: number; height?: number };
export type Checkpoint = Vec & { room: Room | null };

export const wards = {
  canal: { name:"Mina", district:"Canal Garden", color:"#f383b3", home:{x:-13,z:1}, relay:{x:-17,z:-4}, walk:[[-13,1],[-11,0],[-12,-2],[-14,-1]] },
  market: { name:"Tory", district:"Lantern Market", color:"#ff9966", home:{x:12,z:1}, relay:{x:17,z:-4}, walk:[[12,1],[14,1],[14,-1],[11,-1]] },
  station: { name:"Iris", district:"Skyline Station", color:"#afa2fa", home:{x:4,z:-15}, relay:{x:7,z:-19}, walk:[[4,-15],[6,-15],[5,-13],[2,-13]] },
} satisfies Record<Ward,{name:string;district:string;color:string;home:Vec;relay:Vec;walk:number[][]}>;
export const wardKeys:Ward[]=["canal","market","station"];
export const spawn={x:0,z:12};
export const dispatch={x:0,z:7.6};
export const tower={x:0,z:-25};
export const rail={x:-7.7,z:-16.27};
export const quayLocker={x:7,z:3.0};
export const quayDesk={x:0,z:-7.4};
export const quayGate={x:0,z:7.3};
const shop=(name:string,x:number,z:number,wall:string,floor:string,kind:string,note:string,stock?:{name:string;description:string})=>({name,entry:{x,z},wall,floor,kind,note,stock});

export const shops={
  moss:shop("Moss & Milk",-18,15,"#b6b19d","#917b65","kitchen","Each bottle has the same price. The cracked ones hold the plants.",{name:"Honey milk",description:"Wrapped in a paper sleeve so it stays warm."}),
  tea:shop("Tea Stand",-12,16.9,"#bab29e","#9f7961","tea","There are two cups by the kettle. Someone has turned their handles toward the empty chairs."),
  print:shop("Paper & Post",-7,21,"#b7a590","#a08476","post","A pile of returned envelopes is marked ‘Try again when you have the words.’",{name:"Blue postcard",description:"There’s a field on the back for a second address."}),
  radio:shop("Radio Workshop",9,18,"#9eaaa7","#7c8077","radio","A repair slip says the silence between words is working as intended."),
  soft:shop("Soft Things",15,15.25,"#bbaaa0","#a3897f","fabric","The seamstress keeps a stool by the fitting mirror for anyone who needs a minute.",{name:"Mended scarf",description:"The repair is stitched in gold thread."}),
  bakery:shop("Juniper Bakery",21,16,"#c4aa8c","#997e68","bakery","The bakers trade the misshapen rolls for stories about the day.",{name:"Juniper bun",description:"The smallest bun on the tray, with a crisp edge."}),
  archive:shop("Garden House",-15,-10,"#a8a799","#917b69","garden","There is a railway plan behind the yellow panes. Someone has drawn a cup of tea at the edge of town."),
  clock:shop("Clock House",-21,-13,"#aba394","#7e7062","clock","Someone keeps a clock here for the minutes spent with friends. It has no hands."),
  signal:shop("Signal Works",16,-10.15,"#a6aaa7","#7c817b","signal","The first transmitters had a switch marked ‘Leave the line open.’"),
  depot:shop("Line Depot",23,-10.05,"#9da4a2","#86877a","depot","A route diagram has two equal dots. None of the drawings cross out the Quay."),
  records:shop("City Records",-14,-20.9,"#aca794","#8f7663","records","The receptionist kept both copies. The one with the mistakes is the one people ask to see."),
  makers:shop("Makers Hall",15,-20.8,"#b4a995","#927b67","makers","Every bench has room for a hand that isn’t yours.",{name:"Brass button",description:"Almost an exact match for the one you lost."}),
};
export const rooms={
  ...shops,
  car:shop("Quay Line",rail.x,rail.z,"#aab4a5","#7c7462","tram","A brass handle opens the doors on the far side."),
  quay:shop("Lowwater Quay",rail.x,rail.z,"#aab4a5","#7c7462","quay","A dockside recording station wired with the older, open circuit."),
};
export type Room=keyof typeof rooms;
export const shopKeys=Object.keys(shops) as (keyof typeof shops)[];
export const roomKeys=Object.keys(rooms) as Room[];
export type TargetId=Ward | `relay-${Ward}` | `entry-${Room}` | "tower" | "dispatch" | "exit-room" | "room-note" | "board" | "quay-locker" | "resident";
const errands={
  moss:{destination:"print",parcel:"a paper-wrapped milk order",short:"Milk order"},
  soft:{destination:"makers",parcel:"the tailor’s paper pattern",short:"Paper pattern"},
  clock:{destination:"depot",parcel:"the repaired platform clock",short:"Platform clock"},
} as const;
type Errand=keyof typeof errands;
const errandKeys=Object.keys(errands) as Errand[];
export type Item="spool"|"permit"|"fuse"|"route"|"blank"|"recording"|`shop-${keyof typeof shops}`;
export const itemNames:Record<string,string>={spool:"Mina’s tape spool",permit:"Release stamp",fuse:"Porcelain fuse",route:"Quay Line route card",blank:"Blank cassette",recording:"The evening recording"};
export interface Progress {
  met:Partial<Record<Ward,number>>;
  lit:Ward[];
  checkedIn:boolean;
  checkpoint?:Checkpoint;
  ending:number|null;
  privateTake?:boolean;
  stage:number;
  coins:number;
  items:Item[];
  errand:Errand|null;
  delivered:Errand[];
  weather:number;
  encounters:Encounters;
}
export const saveKey="soft-signal.v1";
export const newProgress=():Progress=>({met:{},lit:[],checkedIn:false,ending:null,stage:0,coins:0,items:[],errand:null,delivered:[],weather:steadyWeather,encounters:{}});
export function readProgress():Progress|null{
  try{return decodeProgress(JSON.parse(localStorage.getItem(saveKey)??"null"));}catch{return null;}
}
export function decodeProgress(value:any):Progress|null{
  if(!value||typeof value!=="object"||!Array.isArray(value.lit))return null;
  const met:Progress["met"]={};
  for(const k of wardKeys)if([0,1,2].includes(value.met?.[k]))met[k]=value.met[k];
  const lit=wardKeys.filter(k=>value.lit.includes(k));
  const ending=lit.length===3&&[0,1,2].includes(value.ending)?value.ending:null;
  const checkedIn=value.checkedIn===true||Object.keys(met).length>0;
  const place=value.checkpoint;
  const roomValid=place?.room===null||roomKeys.includes(place?.room);
  const checkpoint=place&&roomValid&&Number.isFinite(place.x)&&Number.isFinite(place.z)&&
    Math.abs(place.x)<(place.room==="quay"?12:place.room?4.5:26)&&
    Math.abs(place.z)<(place.room==="quay"?11:place.room?5.5:29)
    ?{x:place.x,z:place.z,room:place.room as Room|null}:undefined;
  const coins=Number.isInteger(value.coins)?Math.max(0,Math.min(99,value.coins)):0;
  const items:Item[]=Array.isArray(value.items)?[...new Set<Item>(value.items.filter((item:unknown)=>typeof item==="string"&&
    (Object.hasOwn(itemNames,item)||shopKeys.some(key=>item===`shop-${key}`&&shops[key].stock))))]:[];
  const delivered=errandKeys.filter(key=>Array.isArray(value.delivered)&&value.delivered.includes(key));
  const errand=errandKeys.find(key=>key===value.errand&&!delivered.includes(key))??null;
  return {met,lit,checkedIn,ending,...(value.privateTake===true?{privateTake:true}:{}),...(checkpoint?{checkpoint}:{}),coins,items,errand,delivered,weather:Number.isFinite(value.weather)?clampWeather(value.weather):ending!==null?76:checkedIn?38:steadyWeather,encounters:readEncounters(value.encounters),
    stage:ending!==null?stages.finished:Number.isInteger(value.stage)&&value.stage>=0&&value.stage<stages.finished?value.stage:checkedIn?1:0};
}

export const stages={checkIn:0,pickup:2,canalRadio:3,permit:4,fuse:6,marketRadio:7,route:8,board:10,ride:11,locker:12,record:13,return:14,broadcast:15,finished:16} as const;

type Beat={id:TargetId;goal:string;hint:string;point:Vec;room?:Room;lines:Line[];choices?:Exchange["choices"]};
const line=(speaker:string,text:string):Line=>({speaker,text});
const sonia=(text:string)=>line("Sonia",text);
const reply=(text:string,speaker:string,response:string)=>({text,reply:line(speaker,response)});
const counter={x:0,z:-2.58};
export const story:Beat[]=[
  {id:"dispatch",goal:"Check in at the signal booth",hint:"Follow the brass lights. Hold jump to glide.",point:dispatch,lines:[
    sonia("They put my name on the evening rota in ink. Wait till Mum hears me give the last train times."),
    line("Signal booth","Evening crew, sound check. Sonia, can you cover the early shift again tomorrow?"),
    sonia("Tomorrow? I’ve done six in a row. I was going to ask if—"),
    line("Signal booth","Sorry, we’re running late. You all right to do it?"),
    sonia("I’m fine. Put me down for it."),
    line("Signal booth","Thanks. That sounded great. We’ll run it under the volunteer appeal tonight. Both banks, after the weather."),
    sonia("I took the headset off and I was still smiling. My jaw hurt."),
  ]},
  {id:"canal",goal:"Find Mina at Canal Garden",hint:"Ask about the recorder before the last bell.",point:wards.canal.home,lines:[
    line("Mina","You came. Good. I told everyone I was fine carrying both crates, so of course everybody left."),
    sonia("I said yes again. They’re using the sound check for the appeal. Mum’s going to hear it and think I’m sleeping."),
    line("Mina","I thought you liked mornings. I’ve been telling them to give you mine. God, Sonia. How long?"),
    line("Mina","All right. My old spool’s under the kettle at the Tea Stand. Play the end at the garden relay. Just here, please."),
  ]},
  {id:"room-note",goal:"Pick up Mina’s spool at the Tea Stand",hint:"Enter the Tea Stand and check the counter.",point:rooms.tea.entry,room:"tea",lines:[
    line("Tea Stand","Mina left this spool. Could you carry the empty tin back to her light? I put three coins in it for the errand."),
    sonia("You could have left those in the till."),
    line("Tea Stand","And she could have carried both crates. Neither of you has to be that impressive."),
  ]},
  {id:"relay-canal",goal:"Play the spool at the garden relay",hint:"Use the panel beside the platform or jump up to it.",point:wards.canal.relay,lines:[
    line("Mina’s tape","I’m by the canal. A crate split open. If anyone’s still out, can you bring a bag?"),
    sonia("I was standing right there. I heard that crate go. I thought if she needed me she’d say something."),
    line("Garden speaker","Local playback ready. Network playback requires an open circuit."),
    sonia("The original notice carries the city’s stamp. Paper & Post should know whether I’m allowed to change it."),
  ]},
  {id:"room-note",goal:"Get a release stamp at Paper & Post",hint:"Take Mina’s spool into the post shop on the south street.",point:rooms.print.entry,room:"print",lines:[
    line("Post clerk","The stamp belongs to the person who made the recording. Who’s on the first tape?"),
    sonia("Mina. She said she wanted someone close by to hear it. I don’t think she wanted everyone."),
    line("Post clerk","Then mark hers ‘local.’ You can change your own bulletin. The booth kept a copy because it was built to, not because you have to leave it there."),
    sonia("Local for Mina. I’ll stamp the new recording when I know what I want it to say."),
  ]},
  {id:"market",goal:"Meet Tory at Lantern Market",hint:"Cross the square toward the market awnings.",point:wards.market.home,lines:[
    line("Tory","That stall has a thirty-lantern display. I sold exactly one today. I bought it."),
    sonia("Can your switch stop the city from playing the wrong recording?"),
    line("Tory","It can put the market on its own line, but the fuse is gone. I had one put aside at the Radio Workshop."),
    line("Tory","I’ll take a turn on the microphone if nobody asks me to make my voice sound brighter."),
  ]},
  {id:"room-note",goal:"Buy the fuse at the Radio Workshop",hint:"The fuse costs two coins. Your errand paid for it.",point:rooms.radio.entry,room:"radio",lines:[
    line("Workshop counter","Tory’s porcelain fuse. Two coins, with the diagram folded around it."),
    sonia("Does that bypass the announcement?"),
    line("Workshop counter","It gives the market a channel of its own. To change the city bulletin, go to the source."),
  ],choices:[reply("Buy the fuse · 2 coins","Workshop counter","Here. Hold it by the porcelain, especially if your hands are shaking.")]},
  {id:"relay-market",goal:"Fit the fuse at the market relay",hint:"Use the side of the platform to reach the panel.",point:wards.market.relay,lines:[
    sonia("Porcelain first. Then the little latch. There."),
    line("Tory · over the line","If anyone knows how to wind a shutter, I could use a hand closing. I can pay in soup."),
    line("Market speaker","Local playback ready. The original master is at Lowwater Quay."),
    sonia("Lowwater. Is that still on the map? The Garden House keeps the old routes."),
  ]},
  {id:"room-note",goal:"Find the Lowwater route at Garden House",hint:"The old route card is on the counter inside.",point:rooms.archive.entry,room:"archive",lines:[
    sonia("Two stops. This side and Lowwater. The map at the booth only shows us."),
    line("Garden House","Iris still takes the line when the water’s low. Take the card. Tell her there’s still a cup here for her."),
    sonia("Lowwater sends the same bulletin we hear over there. They’re getting my answer too."),
  ]},
  {id:"station",goal:"Show Iris the Quay Line card",hint:"Look for Iris below the station canopy.",point:wards.station.home,lines:[
    line("Iris","Sonia. You’re peeling the lining off that card with your thumbnail."),
    sonia("I spent twenty minutes in the station toilet yesterday. I turned the dryer on every time I started crying."),
    line("Iris","I was outside. I thought you wanted me to go away. I should’ve knocked."),
    sonia("Will you stay on the line while I make the new tape? Don’t tell me how I sound. Just stay."),
    line("Iris","I can do that. The doors are on the west platform. I’ll listen from here."),
  ]},
  {id:"board",goal:"Board the Quay Line",hint:"Follow the brass lights to the west platform.",point:rail,lines:[]},
  {id:"room-note",goal:"Ride to Lowwater Quay",hint:"Walk through the carriage and use the arrival handle.",point:{x:0,z:-2.58},room:"car",lines:[
    sonia("In the glass I can see my mouth practising the nice version. Even with nobody in the carriage."),
    line("Train conductor","Lowwater Quay. Doors on the water side. Take your time getting off."),
  ]},
  {id:"quay-locker",goal:"Find a blank cassette by the east railing",hint:"Look for the lit cabinet across the boardwalk.",point:quayLocker,room:"quay",lines:[
    sonia("There are three shelves. Weather reports. Things to sell. Things people never sent."),
    sonia("This one is blank. The label has room for a name but nothing that says how the person feels."),
    sonia("I could leave my name off. I don’t want to."),
  ]},
  {id:"room-note",goal:"Record a new bulletin at Lowwater",hint:"Follow the quay lights to the recording desk.",point:quayDesk,room:"quay",lines:[
    sonia("Sonia here. Last train from Lowwater leaves at eleven forty. Tomorrow’s six o’clock shift is open."),
    sonia("I said I’d do it. I can’t. Yesterday I fell asleep on the train and woke up back where I started."),
    line("Iris · on the return line","I’m here. There’s a clean cut after “open”. Do you want the rest to go out too?"),
  ],choices:[
    reply("Keep the whole take","Iris · on the return line","All right. I’ll meet you at the tower. I can take the six, but I need you to show me the switches."),
    reply("Just the times. The rest was for you.","Iris · on the return line","I’ve stopped the tape. Can I call you tomorrow? After lunch, I mean."),
  ]},
  {id:"exit-room",goal:"Take the train back to Signal Square",hint:"Use the return gate at the near end of the quay.",point:quayGate,room:"quay",lines:[]},
  {id:"tower",goal:"Play the new bulletin at Lantern Tower",hint:"Bring the recording to the desk at the foot of the tower.",point:{x:0,z:tower.z+1.7},lines:[
    line("Lantern Tower","Replace the scheduled evening bulletin?"),
    sonia("Yes. And take my name off tomorrow morning. I’ll wait for you to get a pen."),
  ],choices:[reply("Leave the channel open","Mina · over the line","I’m still at the canal. Someone brought a bag. Whoever you are, I saved you a cup."),reply("Stay by the microphone","Tory · over the line","Someone came to help with the shutter. We ate the soup on the steps."),reply("Listen for the Quay","Iris · over the line","I heard you all the way down the platform. I’m still here.")]},
];
export const epilogue=[
  "You carry the second cup to the window. The open line is quiet, and then someone sets down another cup on the far side of the city.",
  "The shutter clatters shut. A second voice asks whether there’s enough soup for the morning crew. Nobody rushes to answer.",
  "Across the water, a bell sounds once. Iris leaves her end of the line open. You listen until the last train has gone.",
];
export function relayWard(id:TargetId):Ward|null{
  return id.startsWith("relay-")?id.slice(6) as Ward:null;
}
export function nextTask(p:Progress,position:Vec,requested:Ward|null=null,room:Room|null=null){
  const b=story[p.stage];
  if(!b)return null;
  if(room==="quay"&&b.room!==room)return {text:"Return to Signal Square",detail:"Follow the quay back to the train gate.",point:quayGate};
  if(room&&b.room!==room){
    return {text:room==="car"?"Return to the platform":"Head back outside",detail:"The exit is by the entrance mat.",point:{x:0,z:4.76}};
  }
  if(b.room&&b.room===room){
    const point=room==="quay"||room==="car"?b.point:counter;
    return {text:b.goal,detail:b.hint,point};
  }
  if(p.stage===stages.ride&&!room)return {text:"Reboard the Quay Line",detail:"Your route card is still valid. The west platform is marked.",point:rail};
  const key=relayWard(b.id);
  const point=key?{x:b.point.x+(position.x<=b.point.x?-2.21:2.21),z:b.point.z}:b.point;
  const optional=requested&&!room?wards[requested]:null;
  return {text:b.goal,detail:optional?`Map pin: ${optional.district}. Clear it in the map to follow the story.`:b.hint,point:optional?.home??point};
}
export const objective=(p:Progress)=>nextTask(p,spawn)?.text??"The city is yours to explore.";
export function isBeat(p:Progress,id:TargetId,room:Room|null){
  const b=story[p.stage];
  return !!b&&b.id===id&&(b.room===undefined||b.room===room);
}
export function activeErrand(p:Progress){
  if(!p.errand)return null;
  const item=errands[p.errand];
  return {parcel:item.short,destination:shops[item.destination].name};
}
function offer(p:Progress,room:Room|null):Errand|undefined {
  return p.stage>stages.marketRadio&&!p.errand?errandKeys.find(key=>key===room&&!p.delivered.includes(key)):undefined;
}
const souvenir=(room:Room|null):room is keyof typeof shops=>!!room&&room in shops&&!!rooms[room].stock;
export function conversation(id:TargetId,p:Progress,room:Room|null=null):Exchange{
  if(id==="resident"&&hasResident(room))return residentExchange(room,p.encounters);
  if(isBeat(p,id,room)){
    if(p.stage===stages.broadcast&&p.privateTake)return {
      lines:[line("Lantern Tower","I’ve got the train times. Where’s the appeal?"),sonia("I didn’t agree to the appeal. Wipe the sound check. And I can’t come in tomorrow.")],
      choices:[
        reply("Call Mina","Mina","I’ll come round after I close. Can you leave the stair light on?"),
        reply("Call Tory","Tory","I’ve got soup left. Bring two bowls. The stall ones all leak."),
        reply("Call Iris","Iris","I’ve crossed your name out. No, I haven’t put mine there. Let them ring round."),
      ]
    };
    return story[p.stage];
  }
  if(id==="room-note"&&room){
    const parcel=p.errand&&errands[p.errand].destination===room?errands[p.errand]:null;
    if(parcel)return {lines:[line(rooms[room].name,`You have ${parcel.parcel}. Thank you for taking the long way around. Here are two coins for the walk.`)]};
    const job=offer(p,room),stock=rooms[room].stock;
    const buying=stock&&souvenir(room)&&p.coins>0&&!p.items.includes(`shop-${room}`)&&p.stage>stages.marketRadio;
    if(job){
      const route=errands[job];
      return {lines:[line(rooms[room].name,`Could you take ${route.parcel} to ${shops[route.destination].name}? They’ll pay you two coins when you get there.`)],choices:[
        reply("Carry the parcel",rooms[room].name,"I’ll put it in your bag. Take whatever route you like."),
        ...(buying?[reply(`Buy ${stock.name.toLowerCase()} · 1 coin`,rooms[room].name,stock.description)]:[]),
        reply("Maybe later",rooms[room].name,"That’s all right. The parcel has a place to sit."),
      ]};
    }
    if(buying&&stock){
      return {lines:[line(rooms[room].name,`${rooms[room].note} ${stock.name} is one coin, if you’d like it.`)],choices:[
        reply(`Buy ${stock.name.toLowerCase()} · 1 coin`,rooms[room].name,stock.description),
        reply("Just looking",rooms[room].name,"Come back whenever you like."),
      ]};
    }
    return {lines:[sonia(rooms[room].note)]};
  }
  if(id==="tower")return {lines:[sonia(p.ending===null?"The scheduled bulletin is still on file. I need a new recording before I touch it.":"You can hear the city breathing between announcements now.")]};
  if(id==="dispatch")return {lines:[line("Signal booth","Your check-in was received. Your bulletin stays on file until you replace it.")]};
  const relay=relayWard(id);
  if(relay)return {lines:[sonia(p.lit.includes(relay)?"Someone left the channel open.":"The panel is waiting for a recording on this line.")]};
  if(wardKeys.includes(id as Ward))return {lines:[line(wards[id as Ward].name,p.ending!==null?"I heard you on the open line. Stay a while if you want.":"I’ll be here. The next stop is marked on your map.")]};
  return {lines:[]};
}
export function complete(p:Progress,id:TargetId,room:Room|null,choice?:number):Progress{
  if(id==="resident"&&hasResident(room)&&(choice===0||choice===1)&&p.encounters[room]===undefined){
    return {...p,weather:clampWeather(p.weather+residents[room].responses[choice].shift),encounters:{...p.encounters,[room]:choice}};
  }
  if(!isBeat(p,id,room)){
    if(id!=="room-note")return p;
    if(p.errand&&errands[p.errand].destination===room)
      return {...p,errand:null,delivered:[...p.delivered,p.errand],coins:p.coins+2};
    const job=offer(p,room),item=souvenir(room)?`shop-${room}` as Item:null;
    if(job&&choice===0)return {...p,errand:job};
    return item&&choice===(job?1:0)&&p.stage>stages.marketRadio&&p.coins>0&&!p.items.includes(item)
      ?{...p,coins:p.coins-1,items:[...p.items,item]}:p;
  }
  if(p.stage===stages.fuse&&(p.coins<2||choice!==0))return p;
  if(p.stage===stages.broadcast&&(choice===undefined||!epilogue[choice]))return p;
  const next={...p,stage:p.stage+1};
  const carry=(item:Item)=>{if(!next.items.includes(item))next.items=[...next.items,item];};
  const light=(ward:Ward)=>{if(!next.lit.includes(ward))next.lit=[...next.lit,ward];};
  if(p.stage===stages.checkIn)next.checkedIn=true;
  if(p.stage===stages.pickup){next.coins+=3;carry("spool");}
  if(p.stage===stages.canalRadio)light("canal");
  if(p.stage===stages.permit)carry("permit");
  if(p.stage===stages.fuse){next.coins-=2;carry("fuse");}
  if(p.stage===stages.marketRadio)light("market");
  if(p.stage===stages.route)carry("route");
  if(p.stage===stages.ride)light("station");
  if(p.stage===stages.locker)carry("blank");
  if(p.stage===stages.record){carry("recording");if(choice===1)next.privateTake=true;}
  if(p.stage===stages.broadcast)next.ending=choice!;
  next.weather=clampWeather(p.weather+weatherAfter(p.stage,next.ending!==null));
  return next;
}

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
export function findTrail(from:Vec,to:Vec,blocks:Block[],bounds:(p:Vec)=>boolean=()=>true):Vec[] {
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
      if(parent[next]!==-1||!bounds(q)||!walkable(q,0,blocks,.40)||!walkable({x:p.x+dx*.5,z:p.z+dz*.5},0,blocks,.36))continue;
      parent[next]=i;queue[tail++]=next;
    }
  }
  const route:Vec[]=[];
  for(let i=best;i!==start;i=parent[i])route.unshift(coordinate(i));
  return route;
}
