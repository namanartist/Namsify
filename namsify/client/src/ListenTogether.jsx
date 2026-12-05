import React,{useEffect,useRef,useState} from 'react';
import { Link } from 'react-router-dom';
import { trackRef, resolveSharedTrack, shareLink } from './sharedTrack.js';
import PlaybackEqualizer from './PlaybackEqualizer.jsx';

async function api(input,signal){
 const deadline=AbortSignal.timeout(8000);
 const res=await fetch('/api/listen-room',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(input),signal:signal?AbortSignal.any([signal,deadline]):deadline,cache:'no-store'});
 const data=await res.json().catch(()=>({}));
 if(!res.ok)throw Object.assign(Error(data.error||'Listening rooms unavailable.'),{status:res.status});
 return data;
}
const hostKey=id=>'namsify-room-host:'+id;
function readHost(id){try{return sessionStorage.getItem(hostKey(id))||''}catch{return ''}}
function targetPosition(state){return Math.max(0,state.position+(state.playing?Math.max(0,state.serverNow-state.updatedAt)/1000:0))}
export default function ListenTogether({id,current,catalog,go,notify}){
 const [selection,setSelection]=useState(''),[host,setHost]=useState(()=>readHost(id)),[state,setState]=useState(null),[track,setTrack]=useState(null),[error,setError]=useState(''),[busy,setBusy]=useState(false),[enabled,setEnabled]=useState(false),[playing,setPlaying]=useState(false);
 const audio=useRef(null),latest=useRef(null),pending=useRef(null),loaded=useRef(''),clock=useRef(0),failed=useRef(false),lastWrite=useRef(0),hostRestored=useRef(''),kick=useRef(()=>{});
 const options=[...new Map([current,...catalog].filter(t=>trackRef(t)).map(t=>[trackRef(t),t])).entries()];
 useEffect(()=>{setHost(readHost(id));setState(null);setTrack(null);setError('');setEnabled(false);latest.current=null;loaded.current='';pending.current=null;failed.current=false},[id]);
 function apply(s,started){latest.current=s;clock.current=performance.now()-Math.min(1000,Math.max(0,(performance.now()-started)/2));setState(s)}
 async function create(){
  const ref=selection||trackRef(current)||options[0]?.[0];if(!ref)return;
  setBusy(true);setError('');
  try{const result=await api({action:'create',track:ref,playing:false,position:0});sessionStorage.setItem(hostKey(result.id),result.host);go('together',result.id)}
  catch(e){setError(e.message)}finally{setBusy(false)}
 }
 useEffect(()=>{
  if(!id)return;let alive=true,running=false,terminal=false;const controller=new AbortController();let timer;
  async function poll(){
   if(!alive||running||terminal)return;running=true;clearTimeout(timer);const started=performance.now();
   try{
    const change=pending.current;
    const el=audio.current;
    let data;
    if(host&&change){
     data=await api({action:'update',id,host,...change},controller.signal);
     if(pending.current===change)pending.current=null;lastWrite.current=performance.now();
    }else if(host&&latest.current&&el&&loaded.current===latest.current.track&&!el.paused&&performance.now()-lastWrite.current>=10000){
     data=await api({action:'update',id,host,track:loaded.current,position:el.currentTime||0,playing:!el.seeking&&el.readyState>=3},controller.signal);lastWrite.current=performance.now();
    }else data=await api({action:'read',id},controller.signal);
    if(alive){apply(data.state,started);if(!failed.current)setError('')}
   }catch(e){if(alive){setError(e.message);if(e.status===404||e.status===400||e.status===403){terminal=true;audio.current?.pause();}else if(!host)audio.current?.pause();}}
   finally{running=false;if(alive&&!terminal)timer=setTimeout(poll,pending.current&&host?150:host?2000:1000)}
  }
  kick.current=()=>{if(!running&&!terminal)poll()};poll();return()=>{alive=false;kick.current=()=>{};controller.abort();clearTimeout(timer)}
 },[id,host]);
 useEffect(()=>{
  if(!state?.track)return;let alive=true;const c=new AbortController();const ref=state.track;
  audio.current?.pause();setTrack(null);loaded.current='';failed.current=false;hostRestored.current='';
  (options.find(([key])=>key===ref)?Promise.resolve(options.find(([key])=>key===ref)[1]):resolveSharedTrack(ref,c.signal)).then(t=>{if(alive){loaded.current=ref;setTrack(t)}}).catch(e=>{if(alive){failed.current=true;setError(e.message)}});
  return()=>{alive=false;c.abort()}
 },[state?.track]);
 function sync(force=false){
  const el=audio.current,s=latest.current;
  if(!el||!s||!track||loaded.current!==s.track||host||!enabled&&!force)return;
  if(el.readyState<1){if(force&&s.playing)el.play().catch(()=>setEnabled(false));return;}
  const position=targetPosition(s)+(s.playing?(performance.now()-clock.current)/1000:0);
  const capped=Number.isFinite(el.duration)?Math.min(position,Math.max(0,el.duration-.05)):position;
  if(Math.abs(el.currentTime-capped)>.85)el.currentTime=capped;
  if(s.playing&&el.paused&&(!Number.isFinite(el.duration)||position<el.duration))el.play().catch(()=>{setEnabled(false);});
  else if(!s.playing&&!el.paused)el.pause();
 }
 useEffect(()=>{sync()},[state,track,enabled]);
 function publish(nextPlaying){
  const el=audio.current;
  if(!host||!el||!loaded.current||loaded.current!==latest.current?.track||(pending.current&&pending.current.track!==loaded.current))return;
  pending.current={track:loaded.current,position:el.currentTime||0,playing:nextPlaying};kick.current();
 }
 async function endRoom(){setBusy(true);try{await api({action:'end',id,host});try{sessionStorage.removeItem(hostKey(id))}catch{}go('home')}catch(e){setError(e.message)}finally{setBusy(false)}}
 function choose(ref){if(!host||!ref)return;audio.current?.pause();pending.current={track:ref,position:0,playing:false};kick.current();}
 async function invite(){try{const msg=await shareLink(new URL('/app/together/'+id,location.origin).href,'Listen together on Namsify');if(msg)notify(msg)}catch(e){setError(e.message)}}
 if(!id)return <section className="ns-section"><h1>Listen together.</h1><p>Start a private listening room and invite other phones or laptops. Each device streams from the original music provider.</p><div className="settings-card"><label className="control-label" htmlFor="room-track">Start with a song</label><select id="room-track" value={selection||trackRef(current)||options[0]?.[0]||''} onChange={e=>setSelection(e.target.value)}>{!options.length&&<option value="">Choose a track in the player first</option>}{options.map(([ref,t])=><option key={ref} value={ref}>{t.title} — {t.artist}</option>)}</select><div className="ns-actions"><button className="ns-primary" disabled={busy||!options.length} onClick={create}>{busy?'Creating…':'Create listening room'}</button></div>{error&&<p role="alert">{error}</p>}</div></section>;
 return <section className="ns-section"><h1>Listen together.</h1><p>{host?'You are the host. Control the song, play, pause and seek.':'Following the host. Tap enable playback to start listening.'}</p><div className="ns-actions"><button className="ns-secondary" onClick={invite}>Share room link</button>{host?<button className="ns-secondary" disabled={busy} onClick={endRoom}>End room</button>:<Link className="ns-secondary" to="/app">Leave room</Link>}</div><div className="settings-card">
 {error&&<p role="alert">{error}</p>}{!state&&!error&&<p role="status">Connecting…</p>}
 {track&&<><h2>{track.title}</h2><p>{track.artist}</p><PlaybackEqualizer playing={playing} large/><audio key={state.track} ref={audio} src={track.audio} preload="auto" controls={Boolean(host)} onLoadedMetadata={()=>{if(host&&hostRestored.current!==loaded.current&&latest.current?.track===loaded.current){hostRestored.current=loaded.current;const el=audio.current;el.currentTime=Math.min(targetPosition(latest.current),Number.isFinite(el.duration)?Math.max(0,el.duration-.05):Infinity);publish(false);}else sync()}} onPlaying={()=>{setPlaying(true);publish(true)}} onPause={()=>{setPlaying(false);publish(false)}} onWaiting={()=>{setPlaying(false);publish(false)}} onSeeked={()=>publish(!audio.current?.paused&&audio.current?.readyState>=3)} onEnded={()=>{setPlaying(false);publish(false)}} onError={()=>setError('This recording could not play on this device.')}/>
 {!host&&<label className="control-label">Volume<input type="range" aria-label="Room volume" min="0" max="1" step=".01" defaultValue="1" onChange={e=>{if(audio.current)audio.current.volume=Number(e.target.value)}}/></label>}
 {!host&&<button className="ns-primary" onClick={()=>{setEnabled(true);sync(true)}}>{enabled?'Resync playback':'Enable playback'}</button>}</>}
 {host&&<><label className="control-label" htmlFor="room-next-track">Change song</label><select id="room-next-track" value={state?.track||''} onChange={e=>choose(e.target.value)}><option value={state?.track||''}>{track?.title||'Current song'}</option>{options.filter(([ref])=>ref!==state?.track).map(([ref,t])=><option key={ref} value={ref}>{t.title} — {t.artist}</option>)}</select></>}
 <p>Synchronization is approximate and depends on network conditions, browser autoplay rules and audio output latency.</p>
 </div></section>
}
