import React,{useEffect,useRef,useState} from 'react';
import {Globe,ArrowUpRight,Search} from 'lucide-react';
let lastRequest=0;
const escapeLucene=s=>s.replace(/[+\-!(){}\[\]^"~*?:\\/|&]/g,'\\$&');
function links(q){const e=encodeURIComponent(q);return [['YouTube Music','https://music.youtube.com/search?q='+e],['Spotify','https://open.spotify.com/search/'+e],['Apple Music','https://music.apple.com/in/search?term='+e]]}
export default function GlobalCatalog({query}){
 const [items,setItems]=useState([]),[busy,setBusy]=useState(false),[error,setError]=useState(''),[searched,setSearched]=useState(false);const ctrl=useRef(null);
 useEffect(()=>{ctrl.current?.abort();setItems([]);setBusy(false);setError('');setSearched(false);return()=>ctrl.current?.abort()},[query]);
 async function load(){if(!query.trim()||busy)return;ctrl.current?.abort();const c=new AbortController();ctrl.current=c;setBusy(true);setError('');setSearched(true);try{
  const wait=Math.max(0,1100-(Date.now()-lastRequest));if(wait)await new Promise(r=>setTimeout(r,wait));if(c.signal.aborted)return;lastRequest=Date.now();
  const q=escapeLucene(query.trim().slice(0,160));const url=new URL('https://musicbrainz.org/ws/2/recording');url.searchParams.set('query',q);url.searchParams.set('fmt','json');url.searchParams.set('limit','25');
  const res=await fetch(url,{signal:c.signal});if(!res.ok)throw Error('Global catalog is unavailable. Try again later.');
  const data=await res.json();if(!c.signal.aborted)setItems(data.recordings||[]);
 }catch(e){if(!c.signal.aborted)setError(e.message)}finally{if(!c.signal.aborted)setBusy(false)}}
 if(!query.trim())return null;
 return <section className="ns-section ns-globalcatalog"><div className="ns-sectionhead"><div><p className="ns-eyebrow">BEYOND AUDIUS / GLOBAL DISCOVERY</p><h2><Globe size={23}/> Search the world</h2></div><button className="ns-primary" disabled={busy} onClick={load}><Search size={16}/>{busy?'Searching…':'Find releases'}</button></div><p>Find mainstream, regional and independent recordings using MusicBrainz metadata. These results are not playable inside Namsify without a licensed stream.</p><div className="ns-providerlinks">{links(query).map(([name,url])=><a className="ns-secondary" href={url} key={name} target="_blank" rel="noreferrer">{name}<ArrowUpRight size={14}/></a>)}</div>{error&&<p role="alert">{error}</p>}{searched&&!busy&&!error&&!items.length&&<p>No matching recordings found.</p>}{items.map(t=>{const artist=(t['artist-credit']||[]).map(a=>a.name||a.artist?.name||'').join(' · '),name=t.title+' '+artist;return <article key={t.id} className="ns-globalrow"><div><b>{t.title}</b><small>{artist} {t['first-release-date']?' · '+t['first-release-date']:''}</small><small>External listening only</small></div><div className="ns-providerlinks">{links(name).map(([n,u])=><a href={u} target="_blank" rel="noreferrer" key={n}>{n}<ArrowUpRight size={12}/></a>)}</div></article>})}<a href="https://musicbrainz.org" target="_blank" rel="noreferrer">Metadata: MusicBrainz</a></section>
}
