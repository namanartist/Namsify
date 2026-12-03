import React,{useEffect,useState} from 'react';
import {Music2,Lock} from 'lucide-react';
import {searchRecordings,artistName} from './musicBrainz.js';
import {queryPlan} from './regionalSearch.js';
export default function GlobalCatalog({query,tracks=[]}){
 const [items,setItems]=useState([]),[busy,setBusy]=useState(false),[failed,setFailed]=useState(false);
 useEffect(()=>{const c=new AbortController();setItems([]);setBusy(false);setFailed(false);if(!query.trim())return;const timer=setTimeout(async()=>{setBusy(true);try{const records=await searchRecordings(queryPlan(query).terms[0],c.signal);if(!c.signal.aborted)setItems(records.slice(0,15))}catch{if(!c.signal.aborted)setFailed(true)}finally{if(!c.signal.aborted)setBusy(false)}},300);return()=>{clearTimeout(timer);c.abort()}},[query]);
 const norm=s=>String(s||'').toLowerCase().trim();const seen=new Set(tracks.map(t=>norm(t.title)+'|'+norm(t.artist))),unique=new Set();const results=items.filter(t=>{if(!t?.title)return false;const k=norm(t.title)+'|'+norm(artistName(t));if(seen.has(k)||unique.has(k))return false;unique.add(k);return true});
 if(!query.trim())return null;
 return <section className="ns-section ns-catalog-only"><div className="ns-sectionhead"><h2>More recordings</h2><small>Catalog only</small></div>{busy?<p role="status">Checking the wider music catalog…</p>:failed?<p>Additional catalog lookup is unavailable.</p>:!results.length?<p>No additional recordings found.</p>:<><p>These recordings are known to the music catalog, but a playable stream is not available in Namsify.</p>{results.map(t=><div key={t.id} className="ns-catalog-row"><div className="ns-catalog-art"><Music2 size={21}/></div><div><b>{t.title}</b><small>{artistName(t)}</small></div><span><Lock size={14}/> Unavailable</span></div>)}</>}</section>
}
