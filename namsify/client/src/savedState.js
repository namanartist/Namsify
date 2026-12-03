const plain=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const str=(v,fallback='')=>typeof v==='string'?v:fallback;
const secureUrl=v=>{try{const u=new URL(v);return u.protocol==='https:'?u.href:''}catch{return ''}};
export function cleanTrack(t){
 if(!plain(t)||(typeof t.id!=='string'&&typeof t.id!=='number'))return null;
 const id=String(t.id),audio=secureUrl(t.audio);if(!id||!audio)return null;
 return {...t,id,title:str(t.title,'Untitled'),artist:str(t.artist,'Unknown artist'),genre:str(t.genre),duration:Number.isFinite(Number(t.duration))?Math.max(0,Number(t.duration)):0,cover:secureUrl(t.cover),source:secureUrl(t.source),audio};
}
export function cleanTracks(v){return Array.isArray(v)?[...new Map(v.map(cleanTrack).filter(Boolean).map(t=>[t.id,t])).values()]:[]}
export function sanitizeSaved(key,v,fallback){
 if(v==null)return fallback;
 if(['namsify_v2_liked','namsify_v2_history'].includes(key))return cleanTracks(v);
 if(key==='namsify_v2_playlists')return Array.isArray(v)?v.filter(l=>plain(l)&&typeof l.id==='string'&&typeof l.name==='string').map(l=>({...l,tracks:cleanTracks(l.tracks)})):[];
 if(key==='namsify_user')return plain(v)?{...v,name:str(v.name)}:null;
 if(key==='namsify_search_history')return Array.isArray(v)?v.filter(x=>typeof x==='string'&&x.trim()).slice(0,8):[];
 if(key==='namsify_v2_signals'){if(!plain(v))return {};return Object.fromEntries(Object.entries(v).filter(([,s])=>plain(s)).map(([id,s])=>[id,Object.fromEntries(['engaged','completed','skipped'].map(k=>[k,Math.max(0,Math.min(100,Number(s[k])||0))]))]))}
 if(key==='namsify_v2_volume')return typeof v==='number'&&Number.isFinite(v)?Math.max(0,Math.min(1,v)):fallback;
 return typeof v===typeof fallback?v:fallback;
}
