const configured=(import.meta.env.VITE_LYRICS_API_BASE||'').replace(/\/$/,'');
const usePublic=import.meta.env.VITE_ENABLE_PUBLIC_LYRICS==='true';
const BASE=configured||(usePublic?'https://lrclib.net/api':'');
export const lyricsEnabled=Boolean(BASE);
const cache=new Map();
export async function fetchLyrics(track,signal){
 if(!BASE||!track?.title||!track?.artist)return null;
 const key=track.id+'|'+track.title+'|'+track.artist;if(cache.has(key))return cache.get(key);
 const p=new URLSearchParams({track_name:track.title,artist_name:track.artist});if(track.duration>0)p.set('duration',String(Math.round(track.duration)));
 const deadline=AbortSignal.timeout(12000);const res=await fetch(BASE+'/get?'+p,{signal:signal?AbortSignal.any([signal,deadline]):deadline,headers:usePublic&&!configured?{'Lrclib-App-Id':'Namsify/5.0 (https://github.com/namanartist/Namsify)'}:{}});
 if(res.status===404)return null;if(!res.ok)throw Error('Lyrics service unavailable');
 const data=await res.json();const result={instrumental:data.instrumental===true,syncedLyrics:typeof data.syncedLyrics==='string'?data.syncedLyrics:'',plainLyrics:typeof data.plainLyrics==='string'?data.plainLyrics:''};
 if(cache.size>=40)cache.delete(cache.keys().next().value);cache.set(key,result);return result
}
