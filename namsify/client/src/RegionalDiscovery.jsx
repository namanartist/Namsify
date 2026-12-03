import React from 'react';
import {ArrowUpRight,Music2} from 'lucide-react';
import {REGIONS,queryPlan} from './regionalSearch.js';
export default function RegionalDiscovery({onSearch,query='',compact=false}){
 const region=queryPlan(query).region;
 return <section className={'ns-regional '+(compact?'compact':'')}><div className="ns-sectionhead"><div><p className="ns-eyebrow">YOUR LANGUAGE. YOUR SOUND.</p><h2>{region?region.label+' music':'Explore Indian music'}</h2></div></div><div className="ns-region-grid">{REGIONS.map(r=><button className={'ns-region region-'+r.id+(region?.id===r.id?' chosen':'')} key={r.id} onClick={()=>onSearch(r.label)} aria-pressed={region?.id===r.id}><span className="ns-region-native" lang={r.id==='punjabi'?'pa':'hi'}>{r.native}</span><strong>{r.label}</strong><ArrowUpRight size={19}/></button>)}</div>{region&&<div className="ns-region-artists"><p className="ns-eyebrow">SEARCH BY ARTIST</p><div>{region.artists.map(a=><button key={a} className="ns-secondary" onClick={()=>onSearch(a)}><Music2 size={14}/>{a}</button>)}</div><p className="ns-region-note">Artist suggestions are search shortcuts, not a guarantee of available songs.</p></div>}</section>
}
