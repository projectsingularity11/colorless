import { useEffect, useRef, useState } from "react";
import { CityEngine, type Controls, type Target } from "./engine";
import { conversation, epilogue, newProgress, nextTask, readProgress, relayWard, roomKeys, rooms, saveKey, tower, wardKeys, wards, type Checkpoint, type Exchange, type Line, type Progress, type Room, type TargetId, type Vec, type Ward } from "./level";
import { Score } from "./music";

type Sheet = "settings" | "pause" | "map" | "restart" | "ending" | "credits" | null;
type Dialogue = { id:TargetId; exchange:Exchange; index:number; reply?:Line; answer?:number };
type Preferences = { volume:number; reduced:boolean };
const preferencesKey="soft-signal.settings.v1";
function preferences():Preferences {
  try {
    const p=JSON.parse(localStorage.getItem(preferencesKey)??"null");
    if(p&&Number.isFinite(p.volume))return {volume:Math.min(1,Math.max(0,p.volume)),reduced:!!p.reduced};
  }catch { /* Use the system motion preference. */ }
  return {volume:.68,reduced:window.matchMedia("(prefers-reduced-motion: reduce)").matches};
}
function distance(a:Vec,b:Vec){ return Math.hypot(a.x-b.x,a.z-b.z); }
const regions: readonly [Vec,string][] = [
  [wards.canal.home,"Canal Garden"],[wards.market.home,"Lantern Market"],[wards.station.home,"Skyline Station"],[tower,"Lantern Tower"],
];
function area(p: Vec){
  return regions.find(([v])=>distance(p,v)<7)?.[1]??"Signal Square";
}
const face = (who:string) => who==="Mina"?"#ec87b4":who==="Tory"?"#ffaa70":who==="Iris"?"#bdabff":"#ffe294";

export function Signal() {
  const [found,setFound]=useState(readProgress);
  const [progress,setProgress]=useState<Progress>(()=>found??newProgress());
  const [prefs,setPrefs]=useState(preferences);
  const [view,setView]=useState<"title"|"city">("title");
  const [overlay,setOverlay]=useState<Sheet>(null);
  const [dialog,setDialog]=useState<Dialogue|null>(null);
  const [target,setTarget]=useState<Target|null>(null);
  const [ready,setReady]=useState(false);
  const [loading,setLoading]=useState(false);
  const [room,setRoom]=useState<Room|null>(null);
  const [failure,setFailure]=useState(false);
  const [menuIndex,setMenuIndex]=useState(0);
  const [choiceIndex,setChoiceIndex]=useState(0);
  const [location,setLocation]=useState("Signal Square");
  const [waypoint,setWaypoint]=useState<Ward|null>(null);
  const [onMap,setOnMap]=useState<Vec>({x:0,z:12});
  const [notice,setNotice]=useState("");
  const [dragging,setDragging]=useState(false);
  const canvas=useRef<HTMLCanvasElement>(null);
  const engine=useRef<CityEngine|null>(null);
  const score=useRef<Score|null>(null);
  const lastPosition=useRef<Checkpoint>({x:0,z:12,room:null});
  const loadingTimer=useRef<number|undefined>(undefined);
  const controls=useRef<Controls>({keys:new Set(),jump:0,thumb:{x:0,z:0},orbit:{x:0,z:0}});
  const menu=useRef<HTMLElement>(null);
  const sheet=useRef<HTMLElement>(null);
  const conversationElement=useRef<HTMLElement>(null);
  const orbitPointer=useRef<{id:number;x:number;z:number}|null>(null);
  const thumbPointer=useRef<number|null>(null);
  const noticeTimer=useRef<number|undefined>(undefined);
  const current=useRef({view,overlay,dialog,progress,prefs,target,ready,waypoint,loading,room});
  current.current={view,overlay,dialog,progress,prefs,target,ready,waypoint,loading,room};

  const notify=(message:string)=>{
    setNotice(message);
    window.clearTimeout(noticeTimer.current);
    noticeTimer.current=window.setTimeout(()=>setNotice(""),1950);
  };
  useEffect(()=>{
    let world:CityEngine|undefined;
    const localScore=new Score();
    score.current=localScore;
    try{
      world=new CityEngine(canvas.current!,{
        read:()=>{
          const s=current.current;
          return {view:s.view,blocked:!!s.overlay||!!s.dialog,speaker:s.dialog?.id??null,progress:s.progress,waypoint:s.waypoint,masked:s.dialog?.id==="dispatch"&&s.dialog.index>=3,reduced:s.prefs.reduced,controls:controls.current};
        },
        target:setTarget,
        room:setRoom,
        position:(p)=>{
          lastPosition.current={x:p.x,z:p.z,room:p.room};
          setLocation(p.room ? rooms[p.room].name : area(p));
        },
      });
      engine.current=world;
      setReady(true);
    }catch(e){
      console.error("The city could not load",e);setFailure(true);
    }
    const wake=()=>{ if(!document.hidden&&current.current.view==="city"&&current.current.prefs.volume>0)localScore.start(); };
    document.addEventListener("visibilitychange",wake);
    return ()=>{
      document.removeEventListener("visibilitychange",wake);
      world?.dispose();localScore.stop();
      window.clearTimeout(noticeTimer.current);
      window.clearTimeout(loadingTimer.current);
    };
  },[]);
  useEffect(()=>{
    if(view==="city"){
      try {localStorage.setItem(saveKey,JSON.stringify({...progress,checkpoint:lastPosition.current}));} catch { /* Progress still works in memory. */ }
      setFound(progress);
    }
  },[view,progress]);
  useEffect(()=>{
    try{localStorage.setItem(preferencesKey,JSON.stringify(prefs));}catch { /* Controls remain usable. */ }
    score.current?.set(view==="city"?prefs.volume:0,progress.lit.length,progress.ending!==null,!!dialog);
  },[view,prefs,progress.lit.length,progress.ending,!!dialog]);
  useEffect(()=>{
    if(overlay||dialog||view==="title"||loading){
      controls.current.keys.clear();
      controls.current.thumb={x:0,z:0};
      setDragging(false);
    }
    if(overlay)sheet.current?.focus();
    else if(dialog)conversationElement.current?.focus();
  },[view,overlay,dialog?.id,loading]);
  const start=(fresh:boolean)=>{
    if(!current.current.ready||current.current.loading)return;
    const save=fresh?newProgress():readProgress()??found??newProgress();
    lastPosition.current=save.checkpoint??{x:0,z:12,room:null};
    setLoading(true);setOverlay(null);setDialog(null);setTarget(null);setWaypoint(null);setNotice("");
    if(prefs.volume>0){
      score.current?.set(prefs.volume,save.lit.length,save.ending!==null,false);
      score.current?.start();
    }
    loadingTimer.current=window.setTimeout(()=>{
      setProgress(save);setLocation("Signal Square");setView("city");setLoading(false);
    },prefs.reduced?140:560);
  };
  const openMap=()=>{
    const place=lastPosition.current;
    setOnMap(place.room?rooms[place.room].entry:place);
    setOverlay("map");
  };
  const interact=()=>{
    const {view,overlay,dialog,progress,target}=current.current;
    if(view!=="city"||overlay||dialog||!target)return;
    if(target.id==="exit-room"){engine.current?.leave();return;}
    const entry=roomKeys.find(key=>target.id===`entry-${key}`);
    if(entry){engine.current?.enter(entry);return;}
    const exchange=conversation(target.id,progress,current.current.room);
    setChoiceIndex(0);
    setDialog({id:target.id,exchange,index:0});
  };
  const finish=(state:Dialogue)=>{
    const id=state.id, which=relayWard(id);
    const p=current.current.progress;
    if(id==="dispatch"&&!p.checkedIn){
      setProgress({...p,checkedIn:true});
    }else if(which&&p.met[which]!==undefined&&!p.lit.includes(which)){
      setProgress({...p,lit:[...p.lit,which]});
      notify(`${wards[which].district} is back on the air`);
      if(waypoint===which)setWaypoint(null);
    }else if(id==="tower"&&state.answer!==undefined&&p.lit.length===3){
      setProgress({...p,ending:state.answer});
      setOverlay("ending");
    }else if(id!=="tower"&&!which&&state.answer!==undefined){
      const ward=id as Ward;
      setProgress({...p,met:{...p.met,[ward]:state.answer}});
      setWaypoint(ward);
    }
    setDialog(null);
  };
  const step=(choice?:number)=>{
    const d=current.current.dialog;
    if(!d)return;
    if(d.reply){finish(d);return;}
    if(d.index<d.exchange.lines.length-1){
      setDialog({...d,index:d.index+1});
      return;
    }
    if(d.exchange.choices){
      const n=choice??choiceIndex;
      setDialog({...d,answer:n,reply:d.exchange.choices[n].reply});
      return;
    }
    finish(d);
  };
  const home=()=>{
    try {localStorage.setItem(saveKey,JSON.stringify({...progress,checkpoint:lastPosition.current}));}catch { /* Continue in memory. */ }
    setView("title");setOverlay(null);setDialog(null);setTarget(null);setMenuIndex(0);setWaypoint(null);
  };
  const setVolume=(volume:number)=>{
    setPrefs(p=>({...p,volume}));
    if(volume>0 && view==="city"){
      score.current?.set(volume,progress.lit.length,progress.ending!==null,!!dialog);
      score.current?.start();
    }
  };
  const commands=useRef({interact,step,openMap,choiceIndex,menuIndex,start});
  commands.current={interact,step,openMap,choiceIndex,menuIndex,start};
  useEffect(()=>{
    const down=(e:KeyboardEvent)=>{
      if(e.ctrlKey||e.metaKey||e.altKey)return;
      const key=e.key.toLowerCase(), state=current.current;
      const api=commands.current;
      if(state.loading)return;
      if(e.target instanceof HTMLInputElement && key!=="escape")return;
      if(key==="escape"){
        e.preventDefault();
        if(e.repeat)return;
        if(state.overlay){setOverlay(null);return;}
        if(state.dialog){setDialog(null);return;}
        if(state.view==="city")setOverlay("pause");
        return;
      }
      if(state.overlay)return;
      if(state.view==="title"){
        const buttons=Array.from(menu.current?.querySelectorAll<HTMLButtonElement>("button:not(:disabled)")??[]);
        if(key==="arrowdown"||key==="arrowup"){
          e.preventDefault();
          const focused=buttons.indexOf(document.activeElement as HTMLButtonElement);
          const selected=focused>=0?focused:api.menuIndex;
          const next=(selected+(key==="arrowdown"?1:-1)+buttons.length)%buttons.length;
          setMenuIndex(next);buttons[next]?.focus();
        }else if((key==="enter"||key===" ")&&!(e.target instanceof HTMLButtonElement)){
          e.preventDefault();if(!e.repeat)buttons[api.menuIndex]?.click();
        }
        return;
      }
      if(state.dialog){
        const d=state.dialog, choosing=!d.reply&&d.index===d.exchange.lines.length-1&&d.exchange.choices;
        if(choosing&&(key==="arrowdown"||key==="arrowup"||key==="w"||key==="s")){
          e.preventDefault();
          const next=(api.choiceIndex+(key==="arrowdown"||key==="s"?1:-1)+choosing.length)%choosing.length;
          setChoiceIndex(next);
          conversationElement.current?.querySelectorAll<HTMLButtonElement>(".answer")[next]?.focus();
        }else if(key==="e"||key==="enter"||key===" "){
          if((key==="enter"||key===" ")&&e.target instanceof HTMLButtonElement&&e.target.closest(".dialogue-window"))return;
          e.preventDefault();if(!e.repeat)api.step();
        }
        return;
      }
      if((key==="enter"||key===" ")&&e.target instanceof HTMLButtonElement)return;
      if(key==="e"){e.preventDefault();if(!e.repeat)api.interact();return;}
      if(key==="m"){e.preventDefault();if(!e.repeat)api.openMap();return;}
      if(key===" "){e.preventDefault();if(!e.repeat)controls.current.jump++;return;}
      if(["a","w","s","d","q","r","shift","arrowleft","arrowright","arrowup","arrowdown"].includes(key)){
        e.preventDefault();controls.current.keys.add(key);
      }
    };
    const up=(e:KeyboardEvent)=>controls.current.keys.delete(e.key.toLowerCase());
    const clear=()=>{controls.current.keys.clear();controls.current.thumb={x:0,z:0};setDragging(false);};
    window.addEventListener("keydown",down);window.addEventListener("keyup",up);window.addEventListener("blur",clear);
    return ()=>{window.removeEventListener("keydown",down);window.removeEventListener("keyup",up);window.removeEventListener("blur",clear);};
  },[]);
  const spoken=dialog?.reply??dialog?.exchange.lines[dialog.index];
  const choices=dialog&&!dialog.reply&&dialog.index===dialog.exchange.lines.length-1?dialog.exchange.choices:undefined;
  const game=view==="city";
  const task=nextTask(progress,lastPosition.current,waypoint);
  return (
    <main className={`signal ${game?"walking":"title-scene"}${prefs.reduced?" low-motion":""}`} data-view={view} data-ward-count={progress.lit.length} data-room={room??"street"}>
      <canvas ref={canvas} className="city" aria-label="A stylized flower city at twilight"
        onContextMenu={e=>e.preventDefault()}
        onPointerDown={e=>{
          if(!game||overlay||dialog)return;
          orbitPointer.current={id:e.pointerId,x:e.clientX,z:e.clientY};
          e.currentTarget.setPointerCapture(e.pointerId);setDragging(true);
        }}
        onPointerMove={e=>{
          const p=orbitPointer.current;
          if(!p||e.pointerId!==p.id)return;
          controls.current.orbit.x+=e.clientX-p.x;controls.current.orbit.z+=e.clientY-p.z;
          p.x=e.clientX;p.z=e.clientY;
        }}
        onLostPointerCapture={()=>{orbitPointer.current=null;setDragging(false);}}
        onPointerCancel={()=>{orbitPointer.current=null;setDragging(false);}}
        onPointerUp={()=>{orbitPointer.current=null;setDragging(false);}}
      />
      {!game&&!loading && <section className="title-content" aria-label="Main menu">
        <h1>Unsaid</h1>
        <nav ref={menu} aria-label="Game menu" className="start-menu">
          <button disabled={!ready||!found} onClick={()=>start(false)} onFocus={()=>setMenuIndex(0)}>Continue</button>
          <button className="play" disabled={!ready} onClick={()=>found?setOverlay("restart"):start(true)} onFocus={()=>setMenuIndex(found?1:0)}>New story</button>
          <button onClick={()=>setOverlay("settings")} onFocus={()=>setMenuIndex(found?2:1)}>Settings</button>
          <button onClick={()=>setOverlay("credits")} onFocus={()=>setMenuIndex(found?3:2)}>Credits</button>
        </nav>
      </section>}
      {loading&&<section className="loading-screen" role="status" aria-live="polite"><span aria-hidden="true"/><p>Opening the city</p></section>}
      {failure&&<section className="load-error" role="alert"><h2>The city couldn’t start</h2><p>Unsaid needs a browser with WebGL 2.</p><button onClick={()=>locationReload()}>Try again</button></section>}
      {game && !overlay && !dialog && <>
        <div className="walk-display">
          <div className="where"><i aria-hidden="true"/> {location}</div>
          <div className="guidance"><strong>{room?"Explore the room":task?.text??"The city is yours to explore."}</strong>{(room||task)&&<span>{room?"Read the note or leave through the doorway.":task?.detail}</span>}</div>
          {notice&&<div className="notice" role="status">{notice}</div>}
        </div>
        {target&&<button className="interact" data-target={target.id} onClick={interact}><kbd>E</kbd>{target.label}</button>}
        <nav aria-label="Game controls" className="field-nav">
          <button type="button" onClick={openMap} aria-label="Open city map"><span>Map</span></button>
          <button type="button" onClick={()=>setOverlay("pause")} aria-label="Pause game"><span>Pause</span></button>
        </nav>
        <div className="walk-controls" aria-label="Touch controls">
          <button aria-label="Move" className={`joystick${dragging?" dragging":""}`}
            onPointerDown={e=>{
              thumbPointer.current=e.pointerId;e.currentTarget.setPointerCapture(e.pointerId);
              const b=e.currentTarget.getBoundingClientRect();
              controls.current.thumb={x:(e.clientX-b.x-b.width/2)/(b.width/2),z:(e.clientY-b.y-b.height/2)/(b.height/2)};
            }}
            onPointerMove={e=>{
              if(thumbPointer.current!==e.pointerId)return;
              const b=e.currentTarget.getBoundingClientRect();
              controls.current.thumb={x:(e.clientX-b.x-b.width/2)/(b.width/2),z:(e.clientY-b.y-b.height/2)/(b.height/2)};
            }}
            onLostPointerCapture={()=>{thumbPointer.current=null;controls.current.thumb={x:0,z:0};}}
            onPointerUp={()=>{thumbPointer.current=null;controls.current.thumb={x:0,z:0};}}
            onPointerCancel={()=>{thumbPointer.current=null;controls.current.thumb={x:0,z:0};}}><i/></button>
          <button aria-label="Jump" className="jump-touch" onPointerDown={e=>{e.preventDefault();controls.current.jump++;}} onKeyDown={e=>{if(e.key===" "||e.key==="Enter"){e.preventDefault();controls.current.jump++;}}}>↑</button>
        </div>
      </>}
      {spoken && !overlay && <section ref={conversationElement} className="dialogue-window" tabIndex={-1} aria-label="Conversation">
        <header className="speaker"><i style={{background:face(spoken.speaker)}}/>{spoken.speaker}</header>
        <p key={spoken.text} aria-live="polite">{spoken.text}</p>
        {choices?<div className="answers">{choices.map((c,i)=><button className={`answer${choiceIndex===i?" chosen":""}`} key={c.text} onFocus={()=>setChoiceIndex(i)} onClick={()=>step(i)}><span>{c.text}</span></button>)}</div>:
          <button className="advance" onClick={()=>step()}>{dialog!.reply||dialog!.index===dialog!.exchange.lines.length-1?"Done":"Continue"}</button>}
      </section>}
      {overlay&&<div className="veil">
        <section className={`sheet ${overlay==="map"?"map-sheet":""}`} ref={sheet} role="dialog" aria-modal="true" tabIndex={-1} aria-labelledby="sheet-title">
          <button className="close-sheet" aria-label="Close" onClick={()=>setOverlay(null)}>×</button>
          {overlay==="settings"&&<>
            <h2 id="sheet-title">Settings</h2>
            <label className="setting"><span>Volume</span><input aria-label="Volume" type="range" min="0" max="1" step=".05" value={prefs.volume} onChange={e=>setVolume(+e.target.value)} /></label>
            <label className="setting"><span>Reduced motion</span><input type="checkbox" checked={prefs.reduced} onChange={e=>setPrefs({...prefs,reduced:e.target.checked})}/></label>
            <dl className="keyboard-guide"><div><dt>Move</dt><dd>WASD or arrows</dd></div><div><dt>Look</dt><dd>Drag or Q / R</dd></div><div><dt>Jump</dt><dd>Space</dd></div><div><dt>Talk or use</dt><dd>E</dd></div><div><dt>Map</dt><dd>M</dd></div></dl>
            <button className="solid-button" onClick={()=>setOverlay(game?"pause":null)}>Back</button>
          </>}
          {overlay==="pause"&&<>
            <h2 id="sheet-title">Paused</h2>
            <div className="sheet-actions"><button className="solid-button" onClick={()=>setOverlay(null)}>Keep walking</button><button onClick={openMap}>City map</button><button onClick={()=>setOverlay("settings")}>Settings</button><button onClick={home}>Save and return to title</button></div>
          </>}
          {overlay==="restart"&&<>
            <h2 id="sheet-title">Start a new adventure?</h2><p>This will replace your current adventure.</p>
            <div className="sheet-actions"><button className="solid-button" onClick={()=>start(true)}>Start over</button><button onClick={()=>setOverlay(null)}>Keep my story</button></div>
          </>}
          {overlay==="map"&&<>
            <h2 id="sheet-title">City map</h2>
            <div className="map-area" aria-label="Map of the city">
              <div className="map-track" aria-hidden="true"/>
              <div className="map-north" aria-hidden="true">N ↑</div>
              <div className="map-tower" aria-label="Lantern Tower" style={mapPosition(tower)}>✳</div>
              {wardKeys.map(key=><button style={mapPosition(wards[key].home)} className={`map-pin${progress.lit.includes(key)?" complete":""}`} aria-pressed={waypoint===key} key={key} onClick={()=>{setWaypoint(key);setOverlay(null);}}><i style={{background:wards[key].color}}/>{wards[key].district}</button>)}
              <div className="map-you" style={mapPosition(onMap)} title="You" aria-label="Your location"/>
            </div>
            <p className="map-status"><span>Relays {progress.lit.length} / 3</span>{room&&<span>Inside {rooms[room].name}</span>}</p>
            <button className="solid-button" onClick={()=>setOverlay(null)}>Back to the city</button>
          </>}
          {overlay==="ending"&&progress.ending!==null&&<>
            <h2 id="sheet-title">The city hears you</h2><p>{epilogue[progress.ending]}</p>
            <div className="sheet-actions"><button className="solid-button" onClick={()=>setOverlay(null)}>Stay a little longer</button><button onClick={()=>setOverlay("credits")}>Credits</button></div>
          </>}
          {overlay==="credits"&&<>
            <h2 id="sheet-title">Credits</h2><p>From the original Colorless. Game idea by Lynn Gameson. Original game by Assirem Benseddik.</p>
            <div className="credit-sources">
              <p>Satie’s Gymnopédie No. 1 and Bach’s Prelude in C, BWV 846, performed by Kevin MacLeod. Both licensed under <a href="https://creativecommons.org/licenses/by/3.0/" target="_blank" rel="noreferrer">CC BY 3.0</a>.</p>
              <p>AMB Outside 1 by Kresiek The Furry, CC0.</p>
              <a href="/signal-credits.html" target="_blank" rel="noreferrer">Source recordings and font licenses</a>
            </div>
            <button className="solid-button" onClick={()=>setOverlay(null)}>Back</button>
          </>}
        </section>
      </div>}
    </main>
  );
}
function mapPosition(p:Vec){return {left:`${50+p.x*1.56}%`,top:`${52+p.z*1.55}%`};}
function locationReload(){window.location.reload();}
