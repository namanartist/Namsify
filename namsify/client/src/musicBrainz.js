import {videoId} from './youtubeId.js';
let tail=Promise.resolve(),last=0;
const escapeLucene=s=>s.replace(/[+\-!(){}\[\]^"~*?:\\/|&]/g,'\\$&');
function queued(path,params,signal){
 const task=tail.catch(()=>{}).then(async()=>{
  const wait=Math.max(0,1150-(Date.now()-last));if(wait)await new Promise(r=>setTimeout(r,wait));
  if(signal?.aborted)throw new DOMException('Aborted','AbortError');
  last=Date.now();const url=new URL('https://musicbrainz.org/ws/2/'+path);
  url.search=new URLSearchParams({...params,fmt:'json'}).toString();
  const res=await fetch(url,{signal,headers:{Accept:'application/json'}});
  if(!res.ok)throw Error('MusicBrainz is temporarily unavailable. Try again or open YouTube Music.');
  return res.json();
 });tail=task.catch(()=>{});return task;
}
export async function searchRecordings(query,signal){
 const q=escapeLucene(String(query||'').trim().slice(0,160));if(!q)return [];
 const data=await queued('recording',{query:q,limit:'25'},signal);
 return Array.isArray(data.recordings)?data.recordings:[];
}
export function artistName(t){return (t['artist-credit']||[]).map(a=>(a.name||a.artist?.name||'')+(a.joinphrase||'')).join('')||'Unknown artist'}
export async function linkedVideos(id,signal){
 if(!/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id||''))return [];
 const data=await queued('recording/'+id,{inc:'url-rels'},signal);
 const ids=(data.relations||[]).filter(r=>!r.ended).map(r=>videoId(r.url?.resource||'')).filter(Boolean);
 return [...new Set(ids)];
}
export function ytMusicSearch(q){return 'https://music.youtube.com/search?q='+encodeURIComponent(q)}
