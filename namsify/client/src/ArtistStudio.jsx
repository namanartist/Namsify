import React,{useEffect,useState} from 'react';
import { Link } from 'react-router-dom';
import { Mic2, Upload, Music2, Play, Trash2 } from 'lucide-react';
import { PageHeading } from './MusicViews.jsx';
import { artistConfigured, artistAuth, logoutArtist, readArtist, saveArtist, artistTracks, ownTracks, publishArtistTrack, deleteArtistTrack, freshArtistTrack } from './artistApi.js';
import './artist.css';
const emptyRelease={title:'',genre:'',language:'',audio:null,cover:null,rights:false};
const message=e=>e instanceof Error?e.message:'Something went wrong. Please try again.';
export function ArtistCatalog({artistId,renderTracks}){
 const [tracks,setTracks]=useState([]),[artist,setArtist]=useState(null),[query,setQuery]=useState(''),[status,setStatus]=useState('Loading releases…');
 useEffect(()=>{
  if(!artistConfigured){setStatus('Independent artist services are not available yet.');return;}
  const c=new AbortController();setStatus('Loading releases…');setTracks([]);setArtist(null);
  Promise.all([artistTracks(artistId,c.signal),artistId?readArtist(artistId,undefined,c.signal):null]).then(([rows,profile])=>{
   if(c.signal.aborted)return;setTracks(rows);setArtist(profile);setStatus(artistId&&!profile?'Artist profile unavailable.':'');
  }).catch(e=>{if(!c.signal.aborted)setStatus(message(e));});
  return()=>c.abort();
 },[artistId]);
 const visible=tracks.filter(t=>[t.title,t.artist,t.genre,t.language].join(' ').toLowerCase().includes(query.trim().toLowerCase()));
 const profiles=[...new Map(tracks.map(t=>[t.artistId,t.artist])).entries()];
 return <><PageHeading title={artistId?(artist?.name||'Artist profile'):'Independent artists'} detail={artistId?(artist?.bio||'Original music'):'Discover music released directly by independent artists.'}/>
 <div className="ns-actions"><Link className="ns-secondary" to={artistId?'/app/artists':'/app/artist-studio'}>{artistId?'All artists':'Become an artist'}</Link></div>
 {status?<div className="ns-empty" role="status">{status}</div>:<>
 {!artistId&&<div className="artist-chips">{profiles.map(([id,name])=><Link className="ns-secondary" key={id} to={'/app/artist/'+id}>{name}</Link>)}</div>}
 <div className="artist-panel"><label>Find a release<input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Song, artist, genre or language" /></label></div>
 {renderTracks(visible,'No published releases match.')}
 </>}</>;
}
export default function ArtistStudio({onPlay}){
 const [session,setSession]=useState(null),[email,setEmail]=useState(''),[password,setPassword]=useState(''),[creating,setCreating]=useState(false);
 const [profile,setProfile]=useState(null),[name,setName]=useState(''),[bio,setBio]=useState(''),[releases,setReleases]=useState([]);
 const [release,setRelease]=useState(emptyRelease),[fileKey,setFileKey]=useState(0),[busy,setBusy]=useState(false),[status,setStatus]=useState('');
 const token=session?.access_token,id=session?.user?.id;
 async function load(s){const [p,r]=await Promise.all([readArtist(s.user.id,s.access_token),ownTracks(s.user.id,s.access_token)]);setProfile(p);setName(p?.name||'');setBio(p?.bio||'');setReleases(r);}
 async function run(task){setBusy(true);setStatus('');try{await task()}catch(e){setStatus(message(e))}finally{setBusy(false)}}
 function auth(e){e.preventDefault();run(async()=>{const s=await artistAuth(email.trim(),password,creating);setPassword('');if(!s?.access_token){setStatus('Check your email to verify the account, then sign in.');setCreating(false);return;}await load(s);setSession(s);});}
 function edit(k,v){setRelease(r=>({...r,[k]:v}));}
 function save(e){e.preventDefault();run(async()=>{const p=await saveArtist(id,name.trim(),bio.trim(),token);setProfile(p[0]);setStatus('Artist profile saved.');});}
 function publish(e){e.preventDefault();run(async()=>{await publishArtistTrack({...release,artistId:id},token,setStatus);setRelease(emptyRelease);setFileKey(k=>k+1);setStatus('Release published.');setReleases(await ownTracks(id,token));});}
 function remove(row){if(!window.confirm('Remove this release from Namsify?'))return;run(async()=>{await deleteArtistTrack(row,token);setReleases(await ownTracks(id,token));setStatus('Release removed.');});}
 return <><PageHeading title="Artist Studio" detail="Your music. Your stage. Release original tracks directly on Namsify." />
 <div className="ns-actions"><Link className="ns-secondary" to="/app/artists"><Music2 size={18}/>Discover artists</Link></div>
 {!artistConfigured?<div className="ns-empty" role="status"><Mic2 size={32}/>Artist publishing is not available until cloud services are connected.</div>:<>
 {!session?<form className="artist-panel" onSubmit={auth}><h2>{creating?'Create an artist account':'Sign in as an artist'}</h2><p>Artist accounts are separate from device listener profiles.</p><label>Email<input type="email" required value={email} onChange={e=>setEmail(e.target.value)} autoComplete="email"/></label><label>Password<input type="password" minLength={creating?12:1} required value={password} onChange={e=>setPassword(e.target.value)} autoComplete={creating?'new-password':'current-password'}/></label><button className="ns-primary" disabled={busy}>{creating?'Create artist account':'Sign in'}</button><button type="button" className="ns-secondary" disabled={busy} onClick={()=>{setCreating(v=>!v);setStatus('')}}>{creating?'Already have an account?':'Become an artist'}</button></form>:<>
 <form className="artist-panel" onSubmit={save}><h2>Artist profile</h2><label>Artist / stage name<input required minLength={2} maxLength={80} value={name} onChange={e=>setName(e.target.value)}/></label><label>Biography<textarea maxLength={1000} rows={4} value={bio} onChange={e=>setBio(e.target.value)}/></label><div className="ns-actions"><button className="ns-primary" disabled={busy}>Save profile</button>{profile&&<Link className="ns-secondary" to={'/app/artist/'+id}>Public profile</Link>}<button type="button" className="ns-secondary" disabled={busy} onClick={()=>run(async()=>{try{await logoutArtist(token)}finally{setSession(null);setProfile(null);setReleases([]);setRelease(emptyRelease);setName('');setBio('');}})}>Sign out</button></div></form>
 {profile&&<><form className="artist-panel" onSubmit={publish}><h2><Upload size={20}/> Upload a song</h2><label>Song title<input required maxLength={120} value={release.title} onChange={e=>edit('title',e.target.value)}/></label><div className="artist-columns"><label>Genre<input maxLength={60} value={release.genre} onChange={e=>edit('genre',e.target.value)}/></label><label>Language<input maxLength={60} value={release.language} onChange={e=>edit('language',e.target.value)}/></label></div><label>Audio (MP3, M4A, WAV · up to 20 MB)<input key={'audio'+fileKey} type="file" required accept=".mp3,.m4a,.wav,audio/mpeg,audio/mp4,audio/wav" onChange={e=>edit('audio',e.target.files[0]||null)}/></label><label>Cover art (optional · JPEG, PNG, WebP · up to 3 MB)<input key={'cover'+fileKey} type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>edit('cover',e.target.files[0]||null)}/></label><label className="artist-check"><input type="checkbox" required checked={release.rights} onChange={e=>edit('rights',e.target.checked)}/>I own or have permission to distribute this recording and artwork, and understand it will be publicly available.</label><button className="ns-primary" disabled={busy}><Upload size={18}/>Publish song</button></form>
 <section className="artist-panel"><h2>Your releases</h2>{!releases.length&&<p>No releases yet.</p>}{releases.map(row=><div className="artist-release" key={row.id}><div><strong>{row.title}</strong><small>Published · {row.genre||'Independent'}</small></div><button className="ns-secondary" disabled={busy} onClick={()=>run(async()=>onPlay(await freshArtistTrack('artist:'+row.id)))} aria-label={'Play '+row.title}><Play size={18}/></button><button className="ns-secondary" disabled={busy} onClick={()=>remove(row)} aria-label={'Remove '+row.title}><Trash2 size={18}/></button></div>)}</section></>}
 </>}
 </>}{status&&<div className="artist-panel" role="status" aria-live="polite">{status}</div>}</>;
}
