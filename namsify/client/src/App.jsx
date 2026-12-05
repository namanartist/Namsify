import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Clock3, Disc3, Heart, ListMusic, Maximize2, Music2, Pause, Play, Plus, Repeat, Repeat1, Search, Shuffle, SkipBack, SkipForward, Volume2, VolumeX, X } from 'lucide-react';
import { trending } from './musicApi';
import { unifiedSearch as search, suggestPreset } from './smartAudio.js';
import PlaybackEqualizer from './PlaybackEqualizer.jsx';
import { Share2, Users } from 'lucide-react';
import { trackLink, shareLink, trackRef, decodeTrackRef } from './sharedTrack.js';
import SharedTrack from './SharedTrack.jsx';
import ListenTogether from './ListenTogether.jsx';
import { warmAudioOrigin } from './playbackWarmup.js';
import { useSaved } from './useLibrary.js';
import { recommend, preferenceTerms } from './recommend';
import { Sidebar, MobileNav, pagePath } from './WorkspaceNav.jsx';
import { CatalogFeedback, HomeView, LibraryView, MoodPicker, PageHeading, SettingsView, trackCount } from './MusicViews.jsx';
import RegionalDiscovery from './RegionalDiscovery';
import ImmersivePlayer from './ImmersivePlayer';
import GlobalCatalog from './GlobalCatalog';
import OpenArchive from './OpenArchive';
import DJStudio from './DJStudio';
import Dialog from './Dialog.jsx';
import ArtistStudio, { ArtistCatalog } from './ArtistStudio.jsx';
import { freshArtistTrack } from './artistApi.js';
import './studio.css';
import './power.css';

const time = n => {n=Math.max(0,Math.floor(Number(n)||0));return Math.floor(n/60)+':'+String(n%60).padStart(2,'0')};
function Cover({track,className=''}){const [failed,setFailed]=useState(false);useEffect(()=>setFailed(false),[track?.cover]);return <div className={'ns-cover '+className}>{track?.cover&&!failed?<img src={track.cover} alt="" loading="lazy" onError={()=>setFailed(true)}/>:<Music2 size={32}/>}</div>}
function IconBtn({label,children,active,...props}){return <button type="button" className={'ns-icon '+(active?'active':'')} title={label} aria-label={label} aria-pressed={active} {...props}>{children}</button>}
export default function App({ username, logout }){
  const route = useNavigate();
  const { '*': routePath = '' } = useParams();
  const [page = 'home', listId] = (routePath || 'home').split('/');
  function navigate(section, id) { route(pagePath(section, id)); }
  const [query,setQuery]=useState(''),[catalog,setCatalog]=useState([]),[results,setResults]=useState([]),[loading,setLoading]=useState(true),[searching,setSearching]=useState(false),[error,setError]=useState(''),[searchError,setSearchError]=useState(''),[reload,setReload]=useState(0);
  const [liked,setLiked]=useSaved('namsify_v2_liked',[]),[history,setHistory]=useSaved('namsify_v2_history',[]),[lists,setLists]=useSaved('namsify_v2_playlists',[]),[profile,setProfile]=useSaved('namsify_user',null),[auto,setAuto]=useSaved('namsify_v2_autoplay',true),[volume,setVolume]=useSaved('namsify_v2_volume',.75);
  const [newName,setNewName]=useState(''),[current,setCurrent]=useState(null),[queue,setQueue]=useState([]),[playing,setPlaying]=useState(false),[progress,setProgress]=useState(0),[duration,setDuration]=useState(0),[shuffle,setShuffle]=useState(false),[repeat,setRepeat]=useState('off'),[expanded,setExpanded]=useState(false),[showQueue,setShowQueue]=useState(false),[notice,setNotice]=useState(''),[adding,setAdding]=useState(null),[buffering,setBuffering]=useState(false);
  const failureGuard=useRef({id:null,count:0});
  const audio=useRef(null), searchRef=useRef(null), request=useRef(0), mainRef=useRef(null), miniRef=useRef(null);
  const [recentQueries,setRecentQueries]=useSaved('namsify_search_history',[]);
  const [sleepUntil,setSleepUntil]=useState(0),[sleepMinutes,setSleepMinutes]=useState(30);
  useEffect(()=>{if(!sleepUntil)return;const timer=setTimeout(()=>{audio.current?.pause();setSleepUntil(0);setNotice('Sleep timer finished.')},Math.max(0,sleepUntil-Date.now()));return()=>clearTimeout(timer)},[sleepUntil]);
  const [signals,setSignals]=useSaved('namsify_v2_signals',{}),[extra,setExtra]=useState([]);
  const session=useRef({id:null,seconds:0,engaged:false});
  const terms=preferenceTerms(liked,history,signals).join('|');
  useEffect(()=>{if(!terms){setExtra([]);return}const c=new AbortController();const timer=setTimeout(()=>Promise.allSettled(terms.split('|').slice(0,2).map(q=>search(q,c.signal))).then(rs=>{if(!c.signal.aborted)setExtra(rs.flatMap(r=>r.status==='fulfilled'?r.value:[]))}),800);return()=>{clearTimeout(timer);c.abort()}},[terms]);
  const personal=useMemo(()=>recommend([...catalog,...extra,...results],liked,history,signals),[catalog,extra,results,liked,history,signals]);
  function signal(t,field){if(!t)return;setSignals(v=>({...v,[t.id]:{...v[t.id],[field]:Math.min(100,1+(v[t.id]?.[field]||0))}}))}
  function trackProgress(e){const pos=e.currentTarget.currentTime;setProgress(pos);const s=session.current;if(!current||s.id!==current.id)return;if(!e.currentTarget.paused)s.seconds+=Math.min(1,Math.max(0,pos-(s.last||0)));s.last=pos;if(!s.engaged&&s.seconds>=30){s.engaged=true;signal(current,'engaged')}}

  useEffect(()=>{warmAudioOrigin('https://api.audius.co');const ctl=new AbortController();setLoading(true);setError('');trending(ctl.signal).then(v=>{if(ctl.signal.aborted)return;setCatalog(v);if(!v.length)setError('No available tracks right now.')}).catch(e=>{if(!ctl.signal.aborted)setError(e.message)}).finally(()=>{if(!ctl.signal.aborted)setLoading(false)});return()=>ctl.abort()},[reload]);
  useEffect(()=>{const ctl=new AbortController();const q=query.trim();setSearchError('');setResults([]);if(!q){setSearching(false);return()=>ctl.abort()}setSearching(true);const timer=setTimeout(()=>search(q,ctl.signal).then(v=>{if(!ctl.signal.aborted)setResults(v)}).catch(e=>{if(!ctl.signal.aborted)setSearchError(e.message)}).finally(()=>{if(!ctl.signal.aborted)setSearching(false)}),350);return()=>{clearTimeout(timer);ctl.abort()}},[query,reload]);
  useEffect(()=>{warmAudioOrigin(catalog[0]?.audio);},[catalog]);
  useEffect(()=>{const i=queue.findIndex(t=>t.id===current?.id);warmAudioOrigin(queue[i+1]?.audio);},[current?.id,queue]);
  useEffect(()=>{if(audio.current)audio.current.volume=Math.max(0,Math.min(1,Number(volume)||0))},[volume]);
  useEffect(()=>{if(!notice)return;const timer=setTimeout(()=>setNotice(''),5000);return()=>clearTimeout(timer)},[notice]);
  useEffect(() => {
    mainRef.current?.scrollTo({ top: 0 });
    if (page === 'search') searchRef.current?.focus();
    else mainRef.current?.focus({ preventScroll: true });
    if (page === 'dj' || page === 'together') audio.current?.pause();
    setExpanded(false);
    setShowQueue(false);
    setAdding(null);
    const titles = { home: 'Listen now', 'for-you': 'For you', dj: 'DJ Studio', profile: 'Settings',
      liked: 'Liked songs', history: 'Recently played', trending: 'Browse', archive: 'Open music' };
    document.title = (titles[page] || page[0].toUpperCase() + page.slice(1)) + ' · Namsify';
  }, [page, listId]);
  useEffect(() => {
    const element = audio.current;
    return () => {
      request.current++;
      element?.pause();
      if (element?.hasAttribute('src')) { element.removeAttribute('src'); element.load(); }
    };
  }, []);
  function rememberQuery(q){const value=q.trim();if(value)setRecentQueries(v=>[value,...v.filter(x=>typeof x==='string'&&x.toLowerCase()!==value.toLowerCase())].slice(0,8))}
  function find(q){setQuery(q);rememberQuery(q);navigate('search')}
  function toggleLike(t){if(!t)return;setLiked(v=>v.some(x=>x.id===t.id)?v.filter(x=>x.id!==t.id):[t,...v])}
  function enqueue(t){if(!t)return;setQueue(v=>v.some(x=>x.id===t.id)?v:[...v,t]);setNotice('Added to your queue')}
  async function start(t,collection){
    if(!t?.audio||!audio.current)return;failureGuard.current={id:t.id,count:0};if(page==='dj')navigate('home');
    const a=audio.current;
    if(t.provider==='Namsify Artists' && (!t.audioExpires || t.audioExpires < Date.now()+60000)){
      const pending=++request.current;
      try{t=await freshArtistTrack(t.id);if(pending!==request.current)return;}catch(e){if(pending===request.current)setNotice('Artist track unavailable.');return;}
    }
    if(current&&current.id!==t.id&&session.current.seconds>0&&session.current.seconds<15)signal(current,'skipped');session.current={id:t.id,seconds:0,engaged:false,last:0};const token=++request.current;setNotice('');setCurrent(t);setProgress(0);setDuration(t.duration||0);setBuffering(true);
    if(collection)setQueue(collection.some(x=>x.id===t.id)?collection:[t,...collection]);
    else setQueue(v=>v.some(x=>x.id===t.id)?v:[...v,t]);
    warmAudioOrigin(t.audio);a.preload='auto';a.src=t.audio;a.play().catch(e=>{if(token===request.current){setBuffering(false);setPlaying(false);if(e.name!=='AbortError')setNotice('Playback could not start. Try another track or press play again.')}});
  }
  function toggle(){const a=audio.current;if(!a)return;if(page==='dj')navigate('home');if(!current){start(queue[0] || catalog[0], queue.length ? queue : catalog);return}if(!a.paused){a.pause();return}if(a.error){start(current);return}a.play().catch(()=>setNotice('Playback unavailable. Try another track.'))}
  function recoverAudio(){setPlaying(false);setBuffering(false);if(!current||page==='dj')return;const f=failureGuard.current;if(f.id!==current.id||f.count>0){setNotice('Track unavailable. Choose another song.');return}f.count++;setNotice('Track unavailable. Press play to retry or choose another.');}
  function next(ended=false){
    if(page==='dj'||page==='together')return;if(ended&&current)signal(current,'completed');
    if(ended&&repeat==='one'&&current){start(current);return}
    const i=queue.findIndex(t=>t.id===current?.id),other=queue.filter(t=>t.id!==current?.id);
    let t=shuffle&&other.length?other[Math.floor(Math.random()*other.length)]:queue[i+1];
    if(!t&&repeat==='all')t=queue[0];
    if(!t&&auto)t=personal.find(x=>x.id!==current?.id&&!queue.some(y=>y.id===x.id));
    if(t)start(t);else{setPlaying(false);setBuffering(false);if(!ended)setNotice('You reached the end of your queue.')}
  }
  function prev(){if(audio.current&&audio.current.currentTime>3){audio.current.currentTime=0;return}const i=queue.findIndex(t=>t.id===current?.id);if(i>0)start(queue[i-1]);else if(audio.current)audio.current.currentTime=0}
  function seek(v){if(audio.current&&current&&Number.isFinite(audio.current.duration))audio.current.currentTime=Math.max(0,Math.min(Number(v),audio.current.duration))}
  function cycle(){setRepeat(v=>v==='off'?'all':v==='all'?'one':'off')}
  function createList(e){e.preventDefault();const name=newName.trim();if(!name)return;const id=crypto.randomUUID();setLists(v=>[...v,{id,name,tracks:[]}]);setNewName('');navigate('playlist', id)}
  function addToList(id,t){setLists(v=>v.map(l=>l.id===id&&!l.tracks.some(x=>x.id===t.id)?{...l,tracks:[...l.tracks,t]}:l));setAdding(null);setNotice('Saved to playlist')}
  useEffect(() => {
    function handleKey(event) {
      if (page==='together' || expanded || document.querySelector('dialog[open]') || event.target?.isContentEditable) return;
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        navigate('search');
        searchRef.current?.focus();
      } else if (event.code === 'Space' && page !== 'dj' && !event.target?.closest('input,textarea,select,button,a')) {
        event.preventDefault();
        toggle();
      }
    }
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  });
  useEffect(() => {
    if (!('mediaSession' in navigator) || !current || page==='together') return;
    const media = navigator.mediaSession;
    const handlers = {
      play: () => { if (page !== 'dj' && page !== 'together') audio.current?.play().catch(() => {}); },
      pause: () => audio.current?.pause(), nexttrack: () => next(), previoustrack: prev, seekto: e => seek(e.seekTime),
    };
    try {
      if ('MediaMetadata' in window) media.metadata = new MediaMetadata({ title: current.title, artist: current.artist, artwork: current.cover ? [{ src: current.cover }] : [] });
      media.playbackState = playing ? 'playing' : 'paused';
      for (const [action, handler] of Object.entries(handlers)) {
        try { media.setActionHandler(action, handler); } catch { /* Optional platform control. */ }
      }
    } catch { /* Media controls are optional. */ }
    return () => {
      media.metadata = null;
      for (const action of Object.keys(handlers)) {
        try { media.setActionHandler(action, null); } catch { /* Unsupported action. */ }
      }
    };
  }, [current, playing, queue, repeat, shuffle, auto, catalog, personal, page]);
  const isLiked=t=>liked.some(x=>x.id===t?.id);
  const activeList = lists.find(item => item.id === listId);
  const artists = useMemo(() => [...new Map(catalog.map(t => [t.artist, t])).values()].slice(0, 8), [catalog]);
  const retry = () => setReload(v => v + 1);

  async function shareTrack(t){try{const result=await shareLink(trackLink(t),t.title+' · Namsify');if(result)setNotice(result)}catch(e){setNotice(e.message)}}
  function openRoom(){setExpanded(false);navigate('together')}
  function trackList(items, emptyText, remove) {
    if (!items.length) return <div className="ns-empty"><Disc3 size={32} /><p>{emptyText}</p><Link className="ns-secondary" to="/app/search">Explore music</Link></div>;
    return <div className="ns-table">{items.map((track, index) => {
      const active = current?.id === track.id;
      return <div className={'ns-track' + (active ? ' current' : '')} key={track.id}>
        <button className="ns-rowmain" onClick={() => active ? toggle() : start(track, items)}
          aria-label={(active && playing ? 'Pause ' : 'Play ') + track.title}>
          <span className="ns-number">{active && playing ? <Pause size={15} /> : index + 1}</span>
          <Cover track={track} />{active && <PlaybackEqualizer playing={playing && !buffering} />}<span className="ns-title"><strong>{track.title}</strong><small>{track.artist}</small></span>
          <span className="ns-genre">{track.genre}</span><span className="ns-time">{time(track.duration)}</span>
        </button>
        <IconBtn label={isLiked(track) ? 'Unlike' : 'Like'} active={isLiked(track)} onClick={() => toggleLike(track)}><Heart size={17} fill={isLiked(track) ? 'currentColor' : 'none'} /></IconBtn>
        <IconBtn label="Add to queue" onClick={() => enqueue(track)}><ListMusic size={18} /></IconBtn>
        <IconBtn label="Add to playlist" onClick={() => setAdding(track)}><Plus size={18} /></IconBtn>
        {trackRef(track) && <IconBtn label={'Share '+track.title} onClick={()=>shareTrack(track)}><Share2 size={17}/></IconBtn>}
        {remove && <IconBtn label="Remove track" onClick={() => remove(track)}><X size={16} /></IconBtn>}
      </div>;
    })}</div>;
  }
  function tiles(items) {
    return <div className="ns-grid">{items.map(track => <button className="ns-tile" key={track.id}
      onClick={() => current?.id === track.id ? toggle() : start(track, items)}>
      <div className="ns-eq-art"><Cover track={track} />{current?.id === track.id && <PlaybackEqualizer playing={playing && !buffering} />}</div><strong>{track.title}</strong><small>{track.artist}</small>
    </button>)}</div>;
  }

  return <div className="ns-shell">
    <a href="#workspace" className="skip-link">Skip to music</a>
    <audio ref={audio} preload="auto" onPlay={() => { setPlaying(true); }}
      onPause={() => { setPlaying(false); setBuffering(false); }} onWaiting={e => { if (!e.currentTarget.paused) setBuffering(true); }}
      onPlaying={() => {
        setPlaying(true);
        setBuffering(false);
        if (current) setHistory(v => v[0]?.id === current.id ? v : [current, ...v.filter(x => x.id !== current.id)].slice(0, 50));
      }} onTimeUpdate={trackProgress}
      onLoadedMetadata={e => { if (Number.isFinite(e.currentTarget.duration)) setDuration(e.currentTarget.duration); }}
      onEnded={() => next(true)} onError={recoverAudio} />
    <Sidebar lists={lists} name={profile?.name || username} username={username} openQueue={() => setShowQueue(true)} />
    <main id="workspace" className="ns-main" ref={mainRef} tabIndex="-1"><div className="ns-content" key={page + (listId || '')}>
      {page === 'shared' && <SharedTrack reference={decodeTrackRef(listId||'')} onPlay={start}/>}
      {page === 'together' && <ListenTogether key={listId||'new'} id={listId||''} current={current} catalog={catalog} go={navigate} notify={setNotice}/>}
      {page === 'home' && <div className="ns-actions"><Link className="ns-secondary" to="/app/artists">Independent artists</Link><button className="ns-secondary" onClick={openRoom}><Users size={18}/>Listen together</button></div>}
      {page === 'home' && <HomeView {...{ catalog, loading, error, retry, find, start, tiles, personal, history, artists }} />}
      {page === 'search' && <>
        <PageHeading title="Search" />
        <form role="search" className="ns-searchbox" onSubmit={e => { e.preventDefault(); rememberQuery(query); }}>
          <Search size={22} /><input ref={searchRef} value={query} aria-label="Search music" maxLength={160}
            placeholder="Songs, artists, languages…" onChange={e => setQuery(e.target.value)} />
          {query && <IconBtn label="Clear search" onClick={() => { setQuery(''); searchRef.current?.focus(); }}><X size={18} /></IconBtn>}
        </form>
        {query.trim() && <section className="ns-section" aria-live="polite">
          {searching ? <div className="ns-empty compact-state" role="status">Searching music…</div>
            : searchError ? <div className="ns-empty compact-state" role="alert">{searchError}<button className="ns-secondary" onClick={retry}>Retry search</button></div>
            : <><h2>{results.length} {results.length === 1 ? 'result' : 'results'} for “{query}”</h2>
              {results.length ? trackList(results) : <p className="ns-empty">No playable matches. Try another title or artist.</p>}</>}
        </section>}
        {!query.trim() && recentQueries.length > 0 && <section className="ns-section">
          <div className="ns-sectionhead"><h2>Recent searches</h2><button className="ns-link" onClick={() => setRecentQueries([])}>Clear</button></div>
          <div className="artist-chips">{recentQueries.map(q => <button key={q} className="ns-secondary" onClick={() => find(q)}><Clock3 size={15} />{q}</button>)}</div>
        </section>}
        <RegionalDiscovery onSearch={find} query={query} compact />
        {!query.trim() && <MoodPicker find={find} />}
        {query.trim() && !searching && results.length < 5 && <GlobalCatalog query={query} tracks={results} />}
      </>}
      {page === 'trending' && <><PageHeading title="Browse" detail="This week’s trending tracks on Audius." />
        <CatalogFeedback {...{ loading, error, retry }} />{catalog.length > 0 && trackList(catalog)}</>}
      {page === 'archive' && <><PageHeading title="Open music" /><OpenArchive onPlay={start} onLike={toggleLike} onQueue={enqueue} /></>}
      {page === 'for-you' && <><PageHeading title="For you" detail="A mix shaped by the tracks you like, play and skip." />
        <div className="ns-actions"><button className="ns-primary" disabled={!personal.length} onClick={() => start(personal[0], personal)}><Play size={17} />Play your mix</button>
          <button className="ns-secondary" onClick={() => { setSignals({}); setHistory([]); setNotice('Listening history and signals cleared. Your likes are saved.'); }}>Reset listening signals</button></div>
        {trackList(personal, 'Play a few tracks to start shaping your mix.')}</>}
      {page === 'library' && <LibraryView {...{ liked, history, lists, newName, setNewName, createList }} openQueue={() => setShowQueue(true)} />}
      {page === 'liked' && <><PageHeading title="Liked songs" detail={trackCount(liked.length)} />{trackList(liked, 'Tap the heart beside a track to save it here.')}</>}
      {page === 'history' && <><PageHeading title="Recently played" />{trackList(history, 'Your listening history will appear here after you play a track.')}</>}
      {page === 'dj' && <DJStudio preferredPreset={suggestPreset(current?.genre)} onActivate={() => audio.current?.pause()} />}
      {page === 'playlist' && (activeList ? <>
        <PageHeading title={activeList.name} detail={trackCount(activeList.tracks.length) + ' · Playlist'} />
        <div className="ns-actions"><button className="ns-primary" disabled={!activeList.tracks.length} onClick={() => start(activeList.tracks[0], activeList.tracks)}><Play size={17} />Play playlist</button>
          <button className="ns-secondary" onClick={() => { setLists(v => v.filter(item => item.id !== listId)); navigate('library'); }}>Delete playlist</button></div>
        {trackList(activeList.tracks, 'Use the plus beside a track to add it to this playlist.', track => setLists(v => v.map(item =>
          item.id === listId ? { ...item, tracks: item.tracks.filter(t => t.id !== track.id) } : item)))}
      </> : <><PageHeading title="Playlist unavailable" /><Link className="ns-secondary" to="/app/library">Open library</Link></>)}
      {page === 'artist-studio' && <ArtistStudio onPlay={start} />}
      {page === 'artists' && <ArtistCatalog onPlay={start} renderTracks={trackList} />}
      {page === 'artist' && <ArtistCatalog artistId={listId} onPlay={start} renderTracks={trackList} />}
      {page === 'profile' && <div className="ns-actions"><Link className="ns-secondary" to="/app/artist-studio">Artist Studio · Upload music</Link></div>}
      {page === 'profile' && <SettingsView {...{ username, profile, setProfile, logout, auto, setAuto, sleepMinutes, setSleepMinutes, sleepUntil, setSleepUntil }} notify={setNotice} />}
      {!['home','search','trending','archive','for-you','library','liked','history','dj','playlist','profile','shared','together','artist-studio','artists','artist'].includes(page) &&
        <><PageHeading title="Page unavailable" /><Link className="ns-primary" to="/app">Open player</Link></>}
      <footer className="ns-footer"><Link to="/app">Namsify</Link><div><a href="https://audius.co" target="_blank" rel="noreferrer">Audius</a>
        <a href="https://archive.org" target="_blank" rel="noreferrer">Internet Archive</a><a href="/privacy.html" target="_blank" rel="noreferrer">Privacy</a><a href="/terms.html" target="_blank" rel="noreferrer">Terms</a></div></footer>
    </div></main>
    {page!=='together' && (current || queue.length > 0) && <section className="ns-player" aria-label="Music player">
      <button className="ns-playing" ref={miniRef} onClick={() => setExpanded(true)} disabled={!current} aria-label={current ? 'Expand ' + current.title : 'Nothing playing'}>
        <Cover track={current} /><span><strong>{current?.title || 'Nothing playing'}</strong><small>{current?.artist || 'Play your queue'}</small></span>{current && <PlaybackEqualizer playing={playing && !buffering} />}
      </button>
      <div className="ns-player-mid"><div className="ns-controls">
        <IconBtn label="Shuffle" active={shuffle} onClick={() => setShuffle(v => !v)}><Shuffle size={17} /></IconBtn>
        <IconBtn label="Previous" onClick={prev}><SkipBack size={19} fill="currentColor" /></IconBtn>
        <button className="ns-play" aria-label={playing ? 'Pause' : 'Play'} onClick={toggle}>{playing ? <Pause size={19} fill="currentColor" /> : <Play size={19} fill="currentColor" />}</button>
        <IconBtn label="Next" onClick={() => next()}><SkipForward size={19} fill="currentColor" /></IconBtn>
        <IconBtn label={'Repeat ' + repeat} active={repeat !== 'off'} onClick={cycle}>{repeat === 'one' ? <Repeat1 size={17} /> : <Repeat size={17} />}</IconBtn>
      </div><div className="ns-progress"><span>{time(progress)}</span><input aria-label="Playback position" type="range" min="0" max={Math.max(1,duration)}
        step=".1" value={Math.min(progress,Math.max(1,duration))} onChange={e => seek(e.target.value)} disabled={!current} /><span>{time(duration)}</span></div></div>
      <div className="ns-player-end">
        <IconBtn label="Play queue" onClick={() => setShowQueue(true)}><ListMusic size={19} /></IconBtn>
        <IconBtn label="Share song" disabled={!trackRef(current)} onClick={()=>shareTrack(current)}><Share2 size={18}/></IconBtn>
        <IconBtn label="Mute or unmute" onClick={() => setVolume(v => v ? 0 : .75)}>{volume ? <Volume2 size={18} /> : <VolumeX size={18} />}</IconBtn>
        <input aria-label="Volume" type="range" min="0" max="1" step=".01" value={volume} onChange={e => setVolume(Number(e.target.value))} />
        <IconBtn label="Expand player" disabled={!current} onClick={() => setExpanded(true)}><Maximize2 size={17} /></IconBtn>
      </div>
    </section>}
    <MobileNav />
    {notice && <div className="ns-toast" role="status">{notice}<IconBtn label="Dismiss" onClick={() => setNotice('')}><X size={16} /></IconBtn></div>}
    {expanded && current && <ImmersivePlayer track={current} playing={playing} buffering={buffering} progress={progress} duration={duration}
      volume={volume} setVolume={setVolume} toggle={toggle} next={() => next()} prev={prev} seek={seek}
      shuffle={shuffle} toggleShuffle={() => setShuffle(v => !v)} repeat={repeat} cycle={cycle}
      liked={isLiked(current)} toggleLike={() => toggleLike(current)} queue={queue} playTrack={start}
      removeTrack={id => setQueue(v => v.filter(t => t.id !== id))} onShare={trackRef(current)?()=>shareTrack(current):undefined} onTogether={openRoom}
      onClose={() => { setExpanded(false); requestAnimationFrame(() => miniRef.current?.focus()); }} />}
    {showQueue && <Dialog title="Play queue" close={() => setShowQueue(false)}>
      {current && <p className="queue-now">Playing · {current.title}</p>}
      {queue.filter(t => t.id !== current?.id).map(t => <div className="queue-row" key={t.id}>
        <button onClick={() => start(t)}><Cover track={t} /><span><strong>{t.title}</strong><small>{t.artist}</small></span></button>
        <IconBtn label={'Remove ' + t.title} onClick={() => setQueue(v => v.filter(x => x.id !== t.id))}><X size={17} /></IconBtn>
      </div>)}
      {!queue.some(t => t.id !== current?.id) && <p>Add tracks with the queue button beside a song.</p>}
    </Dialog>}
    {adding && <Dialog title="Save to playlist" close={() => setAdding(null)}>
      {lists.map(item => <button className="playlist-choice" key={item.id} onClick={() => addToList(item.id, adding)}><ListMusic size={18} />{item.name}</button>)}
      {!lists.length && <><p>Create a playlist to save this track.</p><Link className="ns-primary" to="/app/library" onClick={() => setAdding(null)}>Open library</Link></>}
    </Dialog>}
  </div>;
}
