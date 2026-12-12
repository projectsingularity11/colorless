import { useEffect, useRef, useState } from "react";
import type { CityEngine, Controls, Target } from "./engine";
import { frameOptions, parsePreferences, preferencesKey, scaleOptions } from "./settings";
import { weatherName } from "./weather";
import { useTitleInk } from "./titleInk";
import { activeErrand, complete, conversation, decodeProgress, epilogue, itemNames, newProgress, nextTask, quayDesk, quayGate, quayLocker, rail, readProgress, shopKeys, rooms, saveKey, stages, story, tower, wardKeys, wards, type Checkpoint, type Exchange, type Item, type Line, type Progress, type Room, type TargetId, type Vec, type Ward } from "./level";
import { Score } from "./music";

type Sheet = "settings" | "pause" | "map" | "restart" | "ending" | "credits" | "bag" | "import" | null;
type Dialogue = { id:TargetId; exchange:Exchange; index:number; reply?:Line; answer?:number };
function preferences(){
  const motion=window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  try{return parsePreferences(JSON.parse(localStorage.getItem(preferencesKey)??"null"),motion);}
  catch{return parsePreferences(null,motion);}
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
  const warmWorld=useRef<()=>Promise<CityEngine|null>>(()=>Promise.resolve(null));
  const [loading,setLoading]=useState(false);
  const [loadingLabel,setLoadingLabel]=useState("Opening the city");
  const [room,setRoom]=useState<Room|null>(null);
  const [doorCut,setDoorCut]=useState(0);
  const [imported,setImported]=useState<Progress|null>(null);
  const [saveStatus,setSaveStatus]=useState("");
  const [failure,setFailure]=useState(false);
  const [menuIndex,setMenuIndex]=useState(0);
  const [choiceIndex,setChoiceIndex]=useState(0);
  const [location,setLocation]=useState("Signal Square");
  const [waypoint,setWaypoint]=useState<Ward|null>(null);
  const [onMap,setOnMap]=useState<Vec>({x:0,z:12});
  const [mapSide,setMapSide]=useState<"square"|"quay">("square");
  const [reveal,setReveal]=useState({line:"",length:0,ready:false});
  const [notice,setNotice]=useState("");
  const [dragging,setDragging]=useState(false);
  const canvas=useRef<HTMLCanvasElement>(null);
  const engine=useRef<CityEngine|null>(null);
  const score=useRef<Score|null>(null);
  const lastPosition=useRef<Checkpoint>({x:0,z:12,room:null});
  const loadingTimer=useRef<number|undefined>(undefined);
  const savePicker=useRef<HTMLInputElement>(null);
  const controls=useRef<Controls>({keys:new Set(),jump:0,thumb:{x:0,z:0},orbit:{x:0,z:0}});
  const menu=useRef<HTMLElement>(null);
  const titleArea=useRef<HTMLElement>(null);
  const ink=useRef<SVGFEDisplacementMapElement>(null);
  useTitleInk(titleArea,ink,view==="title"&&!overlay&&!loading&&prefs.liquid&&!prefs.reduced);
  const sheet=useRef<HTMLElement>(null);
  const conversationElement=useRef<HTMLElement>(null);
  const orbitPointer=useRef<{id:number;x:number;z:number}|null>(null);
  const thumbPointer=useRef<number|null>(null);
  const noticeTimer=useRef<number|undefined>(undefined);
  const current=useRef({view,overlay,dialog,progress,prefs,target,waypoint,loading,room});
  current.current={view,overlay,dialog,progress,prefs,target,waypoint,loading,room};

  const notify=(message:string)=>{
    setNotice(message);
    window.clearTimeout(noticeTimer.current);
    noticeTimer.current=window.setTimeout(()=>setNotice(""),1950);
  };
  useEffect(()=>{
    let world:CityEngine|undefined,build:Promise<CityEngine|null>|undefined,disposed=false;
    const localScore=new Score();
    score.current=localScore;
    warmWorld.current=()=>build??=(async()=>{
      try{
        const [{CityEngine}]=await Promise.all([
          import("./engine"),
          Promise.allSettled([document.fonts.load("585 24px Fraunces"),document.fonts.load("600 14px Hanken")]),
        ]);
        if(disposed||!canvas.current)return null;
        world=new CityEngine(canvas.current,{
          read:()=>{
            const s=current.current;
            return {view:s.view,blocked:s.loading||!!s.overlay||!!s.dialog,speaker:s.dialog?.id??null,progress:s.progress,waypoint:s.waypoint,masked:s.dialog?.id==="dispatch"&&s.dialog.index>=3,reduced:s.prefs.reduced,controls:controls.current,quality:s.prefs};
          },
          target:setTarget,
          room:(next)=>{
            const s=current.current;
            if(next!==s.room&&s.view==="city"&&!s.loading&&!s.prefs.reduced)setDoorCut(n=>n+1);
            if(next!==s.room&&s.view==="city"&&!s.loading)score.current?.cue("door");
            setRoom(next);
          },
          position:(p)=>{
            lastPosition.current={x:p.x,z:p.z,room:p.room};
            setLocation(p.room?rooms[p.room].name:area(p));
          },
        });
        engine.current=world;
        return world;
      }catch(e){
        if(!disposed){console.error("The city could not load",e);setFailure(true);}
        return null;
      }
    })();
    const preload=window.setTimeout(()=>{void import("./engine").catch(()=>{});},650);
    const wake=()=>{
      if(document.hidden)localScore.stop();
      else if(current.current.view==="city")localScore.start();
    };
    document.addEventListener("visibilitychange",wake);
    return ()=>{
      document.removeEventListener("visibilitychange",wake);
      disposed=true;window.clearTimeout(preload);world?.dispose();localScore.stop();
      window.clearTimeout(noticeTimer.current);
      window.clearTimeout(loadingTimer.current);
    };
  },[]);
  useEffect(()=>{
    if(view==="city"){
      try {localStorage.setItem(saveKey,JSON.stringify({...progress,checkpoint:lastPosition.current}));} catch { /* Progress still works in memory. */ }
      setFound(progress);
    }
  },[view,progress,room]);
  useEffect(()=>{
    try{localStorage.setItem(preferencesKey,JSON.stringify(prefs));}catch { /* Controls remain usable. */ }
    score.current?.set(view==="city"?prefs.volume:0,!!dialog);
  },[view,prefs.volume,!!dialog]);
  useEffect(()=>{
    if(overlay||dialog||view==="title"||loading){
      controls.current.keys.clear();
      controls.current.thumb={x:0,z:0};
      setDragging(false);
    }
    if(overlay)sheet.current?.focus();
    else if(dialog)conversationElement.current?.focus();
  },[view,overlay,dialog?.id,loading]);
  const start=async(fresh:boolean)=>{
    if(current.current.loading)return;
    const save=fresh?newProgress():readProgress()??found??newProgress();
    lastPosition.current=save.checkpoint??{x:0,z:12,room:null};
    setLoadingLabel("Preparing the city");
    setLoading(true);setOverlay(null);setDialog(null);setTarget(null);setWaypoint(null);setNotice("");
    if(prefs.volume>0){
      score.current?.set(prefs.volume,false);
      score.current?.start();
    }
    // Yield a paint to the loading screen before building the scene and warming its shaders.
    await new Promise<void>(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve())));
    try{
      const world=await warmWorld.current();
      if(!world)return;
      setLoadingLabel("Warming the lights");
      await world.prepare(save.checkpoint);
      setProgress(save);setLocation("Signal Square");setView("city");
    }catch(e){
      console.error("The city could not prepare",e);setFailure(true);
    }finally{setLoading(false);}
  };
  const downloadSave=()=>{
    const value=readProgress();
    if(!value){setSaveStatus("There’s no saved story on this device yet.");return;}
    const blob=new Blob([JSON.stringify({format:"undertone-save",version:1,progress:value})],{type:"application/json"});
    const url=URL.createObjectURL(blob);
    const link=document.createElement("a");
    link.href=url;link.download="undertone-save.json";link.click();
    window.setTimeout(()=>URL.revokeObjectURL(url),1500);
    setSaveStatus("Save downloaded.");
  };
  const openSave=async(file:File)=>{
    setSaveStatus("");
    try{
      if(file.size>32768)throw Error();
      const data=JSON.parse(await file.text());
      const save=data?.format==="undertone-save"&&data.version===1?decodeProgress(data.progress):null;
      if(!save)throw Error();
      if(current.current.view!=="title"||current.current.overlay!=="settings")return;
      setImported(save);setOverlay("import");
    }catch{setSaveStatus("That file couldn’t be read as an Undertone save.");}
  };
  const restoreSave=()=>{
    if(!imported)return;
    try{
      localStorage.setItem(saveKey,JSON.stringify(imported));
      setFound(imported);setImported(null);setSaveStatus("Save imported. Choose Continue when you’re ready.");setOverlay("settings");
    }catch{setImported(null);setSaveStatus("This browser couldn’t store the save.");setOverlay("settings");}
  };
  const openMap=()=>{
    const place=lastPosition.current;
    setOnMap(place.room==="quay"?place:place.room?rooms[place.room].entry:place);
    setMapSide(place.room==="quay"?"quay":"square");
    setOverlay("map");
  };
  const transfer=(to:"car"|"quay"|null,p:Progress)=>{
    setLoadingLabel(to==="car"?"Boarding the Quay Line":to==="quay"?"Arriving at Lowwater Quay":"Returning to Signal Square");
    setLoading(true);setTarget(null);setWaypoint(null);
    loadingTimer.current=window.setTimeout(()=>{
      engine.current?.arrive(to);
      setProgress({...p,checkpoint:lastPosition.current});
      setLoading(false);
    },prefs.reduced?160:1050);
  };
  const interact=()=>{
    const {view,overlay,dialog,progress,target,room,loading}=current.current;
    if(view!=="city"||overlay||dialog||loading||!target)return;
    const id=target.id;
    if(id==="exit-room"){
      if(room==="quay"){
        if(progress.stage<stages.return){notify("Record the bulletin before taking the return train.");return;}
        transfer(null,complete(progress,id,room));
      }else engine.current?.leave();
      return;
    }
    if(id==="board"){transfer("car",complete(progress,id,room));return;}
    if(id==="room-note"&&room==="car"&&progress.stage!==stages.ride){transfer("quay",progress);return;}
    const entry=shopKeys.find(key=>id===`entry-${key}`);
    if(entry){engine.current?.enter(entry);return;}
    const exchange=conversation(id,progress,room);
    if(!exchange.lines.length)return;
    setChoiceIndex(0);
    setReveal({line:"",length:0,ready:false});
    score.current?.cue("paper");
    setDialog({id,exchange,index:0});
  };
  const finish=(state:Dialogue)=>{
    const {progress:p,room}=current.current;
    const next=complete(p,state.id,room,state.answer);
    setDialog(null);
    if(next===p)return;
    if(p.stage===stages.ride&&room==="car"){transfer("quay",next);return;}
    setProgress(next);setWaypoint(null);
    if(next.ending!==null){setOverlay("ending");return;}
    if(next.errand&&!p.errand)notify(`Packed ${activeErrand(next)?.parcel}`);
    if(p.coins!==next.coins||next.items.length>p.items.length){
      const item=next.items.find(value=>!p.items.includes(value));
      if(item)notify(`Packed ${displayItem(item)}${next.coins>p.coins?" and earned three coins":""}`);
      else if(next.coins>p.coins)notify("Delivered · earned two coins");
    }
  };
  const spoken=dialog?.reply??dialog?.exchange.lines[dialog.index];
  const spokenKey=spoken&&dialog?`${dialog.id}:${dialog.index}:${dialog.reply?"reply":"line"}:${spoken.text}`:"";
  const lineReady=prefs.instantText||(reveal.line===spokenKey&&reveal.ready);
  useEffect(()=>{
    if(!spoken||prefs.instantText)return;
    const line=spoken.text,begin=performance.now();
    const delay=Math.min(4400,Math.max(700,line.length*37));
    let timer=0;
    const render=()=>{
      const t=Math.min(1,(performance.now()-begin)/delay);
      setReveal({line:spokenKey,length:Math.floor(t*line.length),ready:t===1});
      if(t<1)timer=window.setTimeout(render,34);
    };
    render();
    return ()=>window.clearTimeout(timer);
  },[spokenKey,prefs.instantText]);
  const step=(choice?:number)=>{
    const d=current.current.dialog;
    if(!d||!lineReady)return;
    setReveal({line:"",length:0,ready:false});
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
      score.current?.set(volume,!!dialog);
      score.current?.start();
    }
  };
  const commands=useRef({interact,step,openMap,choiceIndex,menuIndex,start,lineReady});
  commands.current={interact,step,openMap,choiceIndex,menuIndex,start,lineReady};
  useEffect(()=>{
    const down=(e:KeyboardEvent)=>{
      if(e.ctrlKey||e.metaKey||e.altKey)return;
      const key=e.key.toLowerCase(), state=current.current;
      const api=commands.current;
      if(state.loading)return;
      if((e.target instanceof HTMLInputElement||e.target instanceof HTMLSelectElement) && key!=="escape")return;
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
        const d=state.dialog, choosing=api.lineReady&&!d.reply&&d.index===d.exchange.lines.length-1&&d.exchange.choices;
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
      if(key==="i"){e.preventDefault();if(!e.repeat)setOverlay("bag");return;}
      if(key===" "){e.preventDefault();if(!e.repeat){controls.current.keys.add(" ");controls.current.jump++;}return;}
      if(["a","w","s","d","q","r","shift","arrowleft","arrowright","arrowup","arrowdown"].includes(key)){
        e.preventDefault();controls.current.keys.add(key);
      }
    };
    const up=(e:KeyboardEvent)=>controls.current.keys.delete(e.key.toLowerCase());
    const clear=()=>{controls.current.keys.clear();controls.current.thumb={x:0,z:0};setDragging(false);};
    window.addEventListener("keydown",down);window.addEventListener("keyup",up);window.addEventListener("blur",clear);
    return ()=>{window.removeEventListener("keydown",down);window.removeEventListener("keyup",up);window.removeEventListener("blur",clear);};
  },[]);
  const choices=dialog&&!dialog.reply&&dialog.index===dialog.exchange.lines.length-1?dialog.exchange.choices:undefined;
  const game=view==="city";
  const task=nextTask(progress,lastPosition.current,waypoint,room);
  const delivery=activeErrand(progress);
  const feeling=dialog?.id==="dispatch"&&dialog.index>=3?Math.max(0,progress.weather-23):progress.weather;
  return (
    <main className={`signal ${game?"walking":"title-scene"}${prefs.reduced?" low-motion":""}${prefs.contrast?" high-contrast":""}`} data-view={view} data-ward-count={progress.lit.length} data-story-stage={progress.stage} data-weather={feeling} data-room={room??"street"}>
      <canvas ref={canvas} className="city" aria-label="Signal Square at blue hour"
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
      {!game&&!loading && <section ref={titleArea} className="title-content" aria-label="Main menu">
        <svg className="title-filter" aria-hidden="true" width="0" height="0">
          <filter id="undertone-ink" x="-18%" y="-45%" width="136%" height="190%" colorInterpolationFilters="sRGB">
            <feTurbulence type="fractalNoise" baseFrequency=".028 .072" numOctaves="2" seed="6" result="noise"/>
            <feDisplacementMap ref={ink} in="SourceGraphic" in2="noise" scale="0" xChannelSelector="R" yChannelSelector="G"/>
          </filter>
        </svg>
        <h1 aria-label="Undertone" data-ink>{Array.from("Undertone",(letter,index)=><span key={index} aria-hidden="true">{letter}</span>)}</h1>
        <nav ref={menu} aria-label="Game menu" className="start-menu">
          <button disabled={!found||failure} onClick={()=>start(false)} onFocus={()=>setMenuIndex(0)}><span data-ink>Continue</span></button>
          <button className="play" disabled={failure} onClick={()=>found?setOverlay("restart"):start(true)} onFocus={()=>setMenuIndex(found?1:0)}><span data-ink>New story</span></button>
          <button onClick={()=>setOverlay("settings")} onFocus={()=>setMenuIndex(found?2:1)}><span data-ink>Settings</span></button>
          <button onClick={()=>setOverlay("credits")} onFocus={()=>setMenuIndex(found?3:2)}><span data-ink>Credits</span></button>
        </nav>
      </section>}
      {game&&!loading&&!prefs.reduced&&doorCut>0&&<i className="door-light" key={doorCut} aria-hidden="true"/>}
      {loading&&<section className="loading-screen" role="status" aria-live="polite"><span aria-hidden="true"/><p>{loadingLabel}</p></section>}
      {failure&&<section className="load-error" role="alert"><h2>The city couldn’t start</h2><p>Undertone needs a browser with WebGL 2.</p><button onClick={()=>locationReload()}>Try again</button></section>}
      {game&&!overlay&&!loading&&<aside className="inner-weather" aria-label={`Inner weather: ${weatherName(feeling)}`}>
        <div className="weather-heading"><span className="weather-label">Inner weather</span><strong aria-live="polite">{weatherName(feeling)}</strong></div>
        <div className="weather-line" role="meter" aria-label="Sonia’s Inner weather" aria-valuenow={feeling} aria-valuemin={0} aria-valuemax={100} aria-valuetext={weatherName(feeling)}>
          <span className="weather-fill" style={{width:`${feeling}%`}}/>
          <i aria-hidden="true" style={{left:`${3+feeling*.94}%`}}/>
        </div>
      </aside>}
      {game && !overlay && !dialog && !loading && <>
        <div className="walk-display" aria-label="Current objective">
          <div className="where">{location}</div>
          <div className="guidance"><strong>{task?.text??"The city is yours to explore."}</strong>{task&&<span>{task.detail}</span>}</div>
          {notice&&<div className="notice" role="status">{notice}</div>}
        </div>
        {target&&<button className="interact" data-target={target.id} onClick={interact}><kbd>E</kbd>{target.label}</button>}
        <nav aria-label="Game controls" className="field-nav">
          <button type="button" onClick={openMap} aria-label="Open city map"><span>Map</span></button>
          <button type="button" onClick={()=>setOverlay("bag")} aria-label="Open bag"><span>Bag</span></button>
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
          <button aria-label="Jump" className="jump-touch" onPointerDown={e=>{e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);controls.current.keys.add(" ");controls.current.jump++;}} onLostPointerCapture={()=>controls.current.keys.delete(" ")} onKeyDown={e=>{if(e.key===" "||e.key==="Enter"){e.preventDefault();controls.current.jump++;}}}>↑</button>
        </div>
      </>}
      {spoken && !overlay && <section ref={conversationElement} className="dialogue-window" tabIndex={-1} aria-label="Conversation">
        <header className="speaker"><i aria-hidden="true" style={{background:face(spoken.speaker)}}/><span>{spoken.speaker}</span></header>
        <p className="spoken-line" key={spokenKey}>
          <span className="sr-only" aria-live="polite">{spoken.text}</span>
          <span className="line-height" aria-hidden="true">{spoken.text}</span>
          <span className="line-ink" aria-hidden="true">{lineReady?spoken.text:spoken.text.slice(0,reveal.line===spokenKey?reveal.length:0)}</span>
        </p>
        {choices?<div className="answers">{choices.map((c,i)=><button className={`answer${choiceIndex===i?" chosen":""}`} key={c.text} disabled={!lineReady} onFocus={()=>setChoiceIndex(i)} onClick={()=>step(i)}><span>{c.text}</span></button>)}</div>:
          <button className="advance" disabled={!lineReady} onClick={()=>step()}>{dialog!.reply||dialog!.index===dialog!.exchange.lines.length-1?"Done":"Continue"}</button>}
      </section>}
      {overlay&&<div className="veil">
        <section className={`sheet ${overlay==="map"?"map-sheet":""}`} ref={sheet} role="dialog" aria-modal="true" tabIndex={-1} aria-labelledby="sheet-title">
          <button className="close-sheet" aria-label="Close" onClick={()=>setOverlay(null)}>×</button>
          {overlay==="settings"&&<>
            <h2 id="sheet-title">Settings</h2>
            <fieldset className="setting-section"><legend>Display</legend>
              <label className="setting"><span>Render resolution</span><select value={prefs.scale} onChange={e=>{const value=e.target.value;setPrefs({...prefs,scale:value==="auto"?"auto":Number(value) as typeof prefs.scale});}}>{scaleOptions.map(value=><option key={value} value={value}>{value==="auto"?"Automatic":`${value}%`}</option>)}</select></label>
              <label className="setting"><span>Frame-rate limit</span><select value={prefs.fps} onChange={e=>{const value=e.target.value;setPrefs({...prefs,fps:value==="auto"?"auto":Number(value) as typeof prefs.fps});}}>{frameOptions.map(value=><option key={value} value={value}>{value==="auto"?"Automatic":`${value} FPS`}</option>)}</select></label>
              <label className="setting"><span>Dynamic shadows</span><input type="checkbox" checked={prefs.shadows} onChange={e=>setPrefs({...prefs,shadows:e.target.checked})}/></label>
              <label className="setting"><span>High-contrast text</span><input type="checkbox" checked={prefs.contrast} onChange={e=>setPrefs({...prefs,contrast:e.target.checked})}/></label>
            </fieldset>
            <fieldset className="setting-section"><legend>Motion and sound</legend>
              <label className="setting"><span>Volume</span><input aria-label="Volume" type="range" min="0" max="1" step=".05" value={prefs.volume} onChange={e=>setVolume(+e.target.value)} /></label>
              <label className="setting"><span>Camera sensitivity</span><input type="range" min=".55" max="1.7" step=".05" value={prefs.sensitivity} onChange={e=>setPrefs({...prefs,sensitivity:+e.target.value})}/></label>
              <label className="setting"><span>Reduced motion</span><input type="checkbox" checked={prefs.reduced} onChange={e=>setPrefs({...prefs,reduced:e.target.checked})}/></label>
              <label className="setting"><span>Liquid title effect</span><input type="checkbox" disabled={prefs.reduced} checked={prefs.liquid&&!prefs.reduced} onChange={e=>setPrefs({...prefs,liquid:e.target.checked})}/></label>
              <label className="setting"><span>Show dialogue instantly</span><input type="checkbox" checked={prefs.instantText} onChange={e=>setPrefs({...prefs,instantText:e.target.checked})}/></label>
            </fieldset>
            <dl className="keyboard-guide"><div><dt>Move</dt><dd>WASD or arrows</dd></div><div><dt>Look</dt><dd>Drag or Q / R</dd></div><div><dt>Jump / petal glide</dt><dd>Tap / hold Space</dd></div><div><dt>Talk or use</dt><dd>E</dd></div><div><dt>Map / bag</dt><dd>M / I</dd></div></dl>
            {!game&&<fieldset className="setting-section save-tools"><legend>Save file</legend>
              <p>Carry your story to a new browser or address.</p>
              <div className="sheet-actions">
                <button disabled={!found} onClick={downloadSave}>Download save</button>
                <button onClick={()=>savePicker.current?.click()}>Import save</button>
              </div>
              <input ref={savePicker} type="file" accept=".json,application/json" hidden onChange={e=>{
                const file=e.target.files?.[0];e.target.value="";if(file)void openSave(file);
              }}/>
              {saveStatus&&<p role="status">{saveStatus}</p>}
            </fieldset>}
            <button className="solid-button" onClick={()=>setOverlay(game?"pause":null)}>Back</button>
          </>}
          {overlay==="pause"&&<>
            <h2 id="sheet-title">Paused</h2>
            <div className="sheet-actions"><button className="solid-button" onClick={()=>setOverlay(null)}>Keep walking</button><button onClick={openMap}>City map</button><button onClick={()=>setOverlay("bag")}>Bag</button><button onClick={()=>setOverlay("settings")}>Settings</button><button onClick={home}>Save and return to title</button></div>
          </>}
          {overlay==="import"&&<>
            <h2 id="sheet-title">Import this save?</h2>
            <p>{found?"This will replace the story saved in this browser.":"Continue from this save on this device."}</p>
            <div className="sheet-actions"><button className="solid-button" onClick={restoreSave}>Import story</button><button onClick={()=>{setImported(null);setOverlay("settings");}}>Cancel</button></div>
          </>}
          {overlay==="restart"&&<>
            <h2 id="sheet-title">Start a new adventure?</h2><p>This will replace your current adventure.</p>
            <div className="sheet-actions"><button className="solid-button" onClick={()=>start(true)}>Start over</button><button onClick={()=>setOverlay(null)}>Keep my story</button></div>
          </>}
          {overlay==="map"&&<>
            <h2 id="sheet-title">The two shores</h2>
            <div className="map-switch" aria-label="Choose a neighborhood">
              <button aria-pressed={mapSide==="square"} onClick={()=>setMapSide("square")}>Signal Square</button>
              <button aria-pressed={mapSide==="quay"} onClick={()=>setMapSide("quay")}>Lowwater Quay</button>
            </div>
            <div className={`map-area map-${mapSide}`} aria-label={mapSide==="square"?"Map of Signal Square":"Map of Lowwater Quay"}>
              <div className="map-track" aria-hidden="true"/><div className="map-north" aria-hidden="true">N</div>
              {mapSide==="square"?<>
                {shopKeys.map(key=><i className="map-building" style={mapPosition(rooms[key].entry)} title={rooms[key].name} key={key}/>)}
                <span className="map-landmark" style={mapPosition(tower)}>Lantern Tower</span>
                <span className="map-landmark" style={mapPosition(rail)}>Quay Line</span>
                {wardKeys.map(key=><button style={mapPosition(wards[key].home)} className="map-pin" aria-pressed={waypoint===key} key={key} onClick={()=>{setWaypoint(waypoint===key?null:key);setOverlay(null);}}><i style={{background:wards[key].color}}/>{wards[key].district}</button>)}
                {task&&room!=="quay"&&<i className="map-objective" style={mapPosition(story[progress.stage].point)} aria-label="Story objective"/>}
              </>:<>
                <span className="map-landmark" style={mapPosition(quayDesk,true)}>Recording desk</span>
                <span className="map-landmark" style={mapPosition(quayLocker,true)}>Tape locker</span>
                <span className="map-landmark" style={mapPosition(quayGate,true)}>Return train</span>
                {room==="quay"&&task&&<i className="map-objective" style={mapPosition(task.point,true)} aria-label="Story objective"/>}
              </>}
              {((room==="quay")===(mapSide==="quay"))&&<div className="map-you" style={mapPosition(onMap,mapSide==="quay")} title="You" aria-label="Your location"/>}
            </div>
            <p className="map-status"><span>{task?.text??"The broadcast is complete."}</span>{room&&<span>{rooms[room].name}</span>}</p>
            <div className="sheet-actions">{waypoint&&<button onClick={()=>{setWaypoint(null);setOverlay(null);}}>Clear map pin</button>}<button className="solid-button" onClick={()=>setOverlay(null)}>Back to the city</button></div>
          </>}
          {overlay==="bag"&&<>
            <h2 id="sheet-title">Sonia’s bag</h2>
            <p className="bag-balance"><i aria-hidden="true"/><strong>{progress.coins}</strong> {progress.coins===1?"coin":"coins"}</p>
            {task&&<div className="bag-task"><span>Current errand</span><strong>{task.text}</strong></div>}
            {delivery&&<div className="bag-task"><span>Delivery · two coins</span><strong>{delivery.parcel} to {delivery.destination}</strong></div>}
            {progress.items.length?<ul className="bag-items">{progress.items.map(item=><li key={item}>{displayItem(item)}</li>)}</ul>:<p>Nothing packed yet.</p>}
            <button className="solid-button" onClick={()=>setOverlay(null)}>Back to the city</button>
          </>}
          {overlay==="ending"&&progress.ending!==null&&<>
            <h2 id="sheet-title">{progress.privateTake?"Off the air":"The city hears you"}</h2><p>{progress.privateTake?[
              "Mina comes up the long way with two bags. You carry one inside. For once she asks before she puts the kettle on.",
              "Tory fills your bowl first. Halfway through dinner you tell him about the dryer. He turns off the radio.",
              "At six you wake up anyway. The first train goes by. You turn the pillow over and sleep until Iris calls at two."
            ][progress.ending]:epilogue[progress.ending]}</p>
            <div className="sheet-actions"><button className="solid-button" onClick={()=>setOverlay(null)}>Stay a little longer</button><button onClick={()=>setOverlay("credits")}>Credits</button></div>
          </>}
          {overlay==="credits"&&<>
            <h2 id="sheet-title">Credits</h2><p>From the original Colorless. Game idea by Lynn Gameson. Original game by Assirem Benseddik.</p>
            <div className="credit-sources">
              <p>River panorama — <a href="https://polyhaven.com/a/shanghai_bund">Shanghai Bund</a> by Greg Zaal, CC0. Door and paper recordings from <a href="/vendor/audio/META-ATTRIBUTION.md">Oculus Audio Pack 01 by Oculus VR, LLC</a>, CC BY 4.0, edited for playback.</p>
              <p>Satie’s Gymnopédie No. 1, performed by Kevin MacLeod. Licensed under <a href="https://creativecommons.org/licenses/by/3.0/" target="_blank" rel="noreferrer">CC BY 3.0</a>.</p>
              <a href="/signal-credits.html" target="_blank" rel="noreferrer">Source recording and font licenses</a>
            </div>
            <button className="solid-button" onClick={()=>setOverlay(null)}>Back</button>
          </>}
        </section>
      </div>}
    </main>
  );
}
function mapPosition(p:Vec,quay=false){return {left:`${50+p.x*(quay?3.7:1.56)}%`,top:`${52+p.z*(quay?4.2:1.55)}%`};}
function displayItem(item:Item){
  const shop=shopKeys.find(key=>item===`shop-${key}`);
  return shop?rooms[shop].stock!.name:itemNames[item];
}
function locationReload(){window.location.reload();}
