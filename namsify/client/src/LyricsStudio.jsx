import React,{useEffect,useState,useRef} from 'react';
import {FileText,Music2,ArrowUpRight} from 'lucide-react';
const BASE=(import.meta.env.VITE_LYRICS_API_BASE||'').replace(/\/$/,'');
export function parseLrc(raw){
 let offset=Number(raw.match(/\[offset:([+-]?\d+)\]/i)?.[1]||0)/1000;
 const lines=[];
 for(const line of raw.split(/\r?\n/)){const stamps=[...line.matchAll(/\[(\d{1,3}):(\d{2})(?:[.:](\d{1,3}))?\]/g)];if(!stamps.length)continue;
 const text=line.replace(/\[\d{1,3}:\d{2}(?:[.:]\d{1,3})?\]/g,'').trim();
 for(const m of stamps)lines.push({time:Math.max(0,Number(m[1])*60+Number(m[2])+Number('0.'+(m[3]||'0'))+offset),text});
 }
 return lines.sort((a,b)=>a.time-b.time);
}
export default function LyricsStudio({track,progress,seek}){
 const [lines,setLines]=useState([]),[plain,setPlain]=useState(''),[status,setStatus]=useState(''),[busy,setBusy]=useState(false);const activeRef=useRef(null),controller=useRef(null);
 useEffect(()=>{controller.current?.abort();setLines([]);setPlain('');setStatus('');setBusy(false);if(!track||!BASE)return;const c=new AbortController();controller.current=c;setBusy(true);const p=new URLSearchParams({track_name:track.title,artist_name:track.artist});if(track.duration>0)p.set('duration',String(Math.round(track.duration)));
 fetch(BASE+'/get?'+p,{signal:c.signal}).then(r=>{if(r.status===404)return null;if(!r.ok)throw Error('Lyrics service unavailable');return r.json()}).then(data=>{if(c.signal.aborted)return;if(!data){setStatus('No matched lyrics');return}if(data.instrumental){setStatus('Instrumental track');return}setLines(parseLrc(data.syncedLyrics||''));setPlain(data.plainLyrics||'');if(!data.syncedLyrics&&!data.plainLyrics)setStatus('No lyrics available')}).catch(e=>{if(!c.signal.aborted)setStatus(e.message)}).finally(()=>{if(!c.signal.aborted)setBusy(false)});return()=>c.abort();
 },[track?.id]);
 const active=lines.reduce((a,l,i)=>l.time<=progress?i:a,-1);
 useEffect(()=>{activeRef.current?.scrollIntoView({block:'nearest',behavior:'smooth'})},[active]);
 async function upload(e){const file=e.target.files?.[0];if(!file)return;if(file.size>1024*1024){setStatus('Lyrics file must be under 1 MB');return}controller.current?.abort();setBusy(false);const raw=await file.text();const parsed=parseLrc(raw);setLines(parsed);setPlain(parsed.length?'':raw);setStatus('');e.target.value=''}
 return <section className="ns-lyrics"><p className="ns-eyebrow">SING ALONG / LYRICS</p><h2>{track?track.title:'No track selected'}</h2><p>{track?.artist||'Play a song to begin.'}</p>{track&&<><div className="ns-actions"><label className="ns-secondary ns-file"><FileText size={16}/> Import LRC or TXT<input type="file" accept=".lrc,.txt,text/plain" onChange={upload}/></label><a className="ns-secondary" href="https://lrclib.net/" target="_blank" rel="noreferrer">Find lyrics <ArrowUpRight size={14}/></a></div>{!BASE&&!lines.length&&!plain&&<p className="ns-lyricnote">Automatic lyrics require a configured provider authorized to display the lyrics. You can import lyrics you own or have permission to use.</p>}{busy&&<p role="status">Matching lyrics…</p>}{status&&<p role="status">{status}</p>}{lines.length>0?<div className="ns-lyricbody">{lines.map((l,i)=><button key={i} ref={i===active?activeRef:null} className={i===active?'lit':''} onClick={()=>seek(l.time)}>{l.text||'Instrumental'}</button>)}</div>:plain?<div className="ns-lyricplain">{plain}</div>:<div className="ns-empty"><Music2 size={28}/>Lyrics will appear here when available.</div>}</>}</section>
}
