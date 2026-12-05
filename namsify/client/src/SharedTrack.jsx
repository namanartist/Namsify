import React,{useEffect,useState} from 'react';
import {resolveSharedTrack} from './sharedTrack.js';
export default function SharedTrack({reference,onPlay}){
 const [track,setTrack]=useState(null),[error,setError]=useState('');
 useEffect(()=>{const c=new AbortController();setTrack(null);setError('');resolveSharedTrack(reference,c.signal).then(t=>{if(!c.signal.aborted)setTrack(t)}).catch(e=>{if(!c.signal.aborted)setError(e.message)});return()=>c.abort()},[reference]);
 return <section className="ns-section"><h1>Shared with you.</h1>{error?<p role="alert">{error}</p>:!track?<p role="status">Finding recording…</p>:<div className="settings-card">{track.cover&&<img width="180" src={track.cover} alt="" />}<h2>{track.title}</h2><p>{track.artist}</p><button className="ns-primary" onClick={()=>onPlay(track,[track])}>Play song</button></div>}</section>
}
