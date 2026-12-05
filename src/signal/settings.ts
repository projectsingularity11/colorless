export type Resolution = "auto" | 100 | 80 | 60 | 45;
export type FrameLimit = "auto" | 60 | 45 | 30 | 24;
export type Quality = {scale:Resolution;fps:FrameLimit;shadows:boolean;sensitivity:number};
export type Preferences = Quality & {volume:number;reduced:boolean;instantText:boolean;contrast:boolean;liquid:boolean};
export const scaleOptions=["auto",100,80,60,45] as const;
export const frameOptions=["auto",60,45,30,24] as const;
export const defaultPreferences:Preferences={volume:.68,reduced:false,instantText:false,contrast:false,liquid:true,scale:"auto",fps:"auto",shadows:true,sensitivity:1};
export const preferencesKey="soft-signal.settings.v1";
export function parsePreferences(value:unknown,reduced=false):Preferences {
  const p=value&&typeof value==="object"?value as Partial<Preferences>:{};
  return {
    volume:Number.isFinite(p.volume)?Math.min(1,Math.max(0,p.volume!)):defaultPreferences.volume,
    reduced:typeof p.reduced==="boolean"?p.reduced:reduced,
    instantText:p.instantText===true,contrast:p.contrast===true,liquid:p.liquid!==false,
    scale:scaleOptions.includes(p.scale!)?p.scale!:"auto",
    fps:frameOptions.includes(p.fps!)?p.fps!:"auto",
    shadows:p.shadows!==false,
    sensitivity:Number.isFinite(p.sensitivity)?Math.min(1.7,Math.max(.55,p.sensitivity!)):1,
  };
}
