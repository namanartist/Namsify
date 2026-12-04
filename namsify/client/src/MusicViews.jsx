import React from 'react';
import { Link } from 'react-router-dom';
import { Clock3, Disc3, Heart, Headphones, Library, ListMusic, Mic2, Play, Plus, Radio, Search, Settings, SlidersHorizontal } from 'lucide-react';
import RegionalDiscovery from './RegionalDiscovery.jsx';
import InstallApp from './InstallApp.jsx';
import turntable from './assets/turntable.webp';

export function trackCount(count) {
  return count + (count === 1 ? ' track' : ' tracks');
}

export function PageHeading({ title, detail, children }) {
  return <div className="page-heading">
    <h1>{title}</h1>{detail && <p>{detail}</p>}{children}
  </div>;
}

export function MoodPicker({ find }) {
  const moods = [['Focus', 'lofi'], ['After hours', 'ambient'], ['Get moving', 'dance'], ['Indie energy', 'indie'], ['Desi discovery', 'Hindi']];
  return <section className="ns-section">
    <h2>Browse by mood</h2>
    <div className="ns-moods">{moods.map(([label, query], i) => <button key={query} className={'ns-mood mood-' + i}
      onClick={() => find(query)}>{label}</button>)}</div>
  </section>;
}

export function CatalogFeedback({ loading, error, retry }) {
  if (loading) return <div className="ns-empty compact-state" role="status">Loading the weekly chart…</div>;
  if (error) return <div className="ns-empty compact-state" role="alert"><p>{error}</p>
    <button className="ns-secondary" onClick={retry}>Retry chart</button></div>;
  return null;
}

export function HomeView({ catalog, loading, error, retry, find, start, tiles, personal, history, artists }) {
  const featured = catalog[0];
  const date = new Intl.DateTimeFormat(undefined, { weekday: 'long', month: 'long', day: 'numeric' }).format(new Date());
  return <>
    <div className="room-title"><p className="kicker">{date}</p><h1>Listen now<span>.</span></h1></div>
    <section className="room-feature">
      <img src={turntable} alt="" />
      <div><p className="kicker"><Disc3 size={16} />Audius weekly chart</p>
        <h2>{featured?.title || <>The weekly <em>rotation.</em></>}</h2>
        {featured && <p>{featured.artist}{featured.genre && ' · ' + featured.genre}</p>}
        {featured
          ? <button className="room-play" onClick={() => start(featured, catalog)}><Play fill="currentColor" size={16} />Play track</button>
          : <Link className="room-play" to="/app/search"><Search size={17} />Search music</Link>}
      </div>
    </section>
    <CatalogFeedback loading={loading} error={error} retry={retry} />
    {catalog.length > 0 && <section className="ns-section"><div className="ns-sectionhead"><h2>Trending this week</h2><Link className="ns-link" to="/app/trending">Full chart</Link></div>{tiles(catalog.slice(0,6))}</section>}
    <RegionalDiscovery onSearch={find} />
    {personal.length > 0 && <section className="ns-section"><div className="ns-sectionhead"><h2>For you</h2><Link className="ns-link" to="/app/for-you">Open mix</Link></div>{tiles(personal.slice(0,6))}</section>}
    {history.length > 0 && <section className="ns-section"><div className="ns-sectionhead"><h2>Recently played</h2><Link className="ns-link" to="/app/history">View history</Link></div>{tiles(history.slice(0,6))}</section>}
    <MoodPicker find={find} />
    {artists.length > 0 && <section className="ns-section"><h2>Artists to explore</h2><div className="artist-chips">{artists.map(t =>
      <button className="ns-secondary" key={t.artist} onClick={() => find(t.artist)}><Headphones size={16} />{t.artist}</button>)}</div></section>}
  </>;
}

export function LibraryView({ liked, history, lists, newName, setNewName, createList, openQueue }) {
  return <>
    <PageHeading title="Your library" detail="Saved on this device." />
    <div className="library-covers">
      <Link to="/app/liked" className="library-tile favorites"><Heart /><strong>Liked songs</strong><small>{trackCount(liked.length)}</small></Link>
      <Link to="/app/history" className="library-tile recent"><Clock3 /><strong>Recently played</strong><small>{trackCount(history.length)}</small></Link>
      <Link to="/app/for-you" className="library-tile mix"><Radio /><strong>For you</strong><small>Personal mix</small></Link>
    </div>
    <section className="ns-section"><h2>Playlists</h2><form className="new-list" onSubmit={createList}>
      <label className="sr-only" htmlFor="playlist-name">Playlist name</label>
      <input id="playlist-name" value={newName} maxLength={60} onChange={e => setNewName(e.target.value)} placeholder="Name a new playlist" required />
      <button className="ns-primary" type="submit" disabled={!newName.trim()}><Plus size={17} />Create</button>
    </form>{lists.length > 0 && <div className="saved-lists">{lists.map(item => <Link to={'/app/playlist/' + encodeURIComponent(item.id)} key={item.id}>
      <ListMusic /><strong>{item.name}</strong><small>{trackCount(item.tracks.length)}</small></Link>)}</div>}</section>
    <section className="ns-section"><h2>Listening tools</h2><div className="tool-links">
      <Link to="/app/archive"><Disc3 />Open music</Link><Link to="/app/lyrics"><Mic2 />Lyrics</Link>
      <Link to="/app/dj"><SlidersHorizontal />DJ Studio</Link><button onClick={openQueue}><ListMusic />Play queue</button>
      <Link to="/app/profile"><Settings />Settings</Link>
    </div></section>
  </>;
}

export function SettingsView({ username, profile, setProfile, logout, auto, setAuto, sleepMinutes, setSleepMinutes, sleepUntil, setSleepUntil, notify }) {
  return <>
    <PageHeading title="Settings" />
    <div className="settings-grid">
      <section className="settings-card"><h2><Library size={21} />Listener profile</h2>
        <p>{username ? 'Logged in as ' + username + ' on this device.' : 'You’re listening as a guest. This library stays in this browser.'}</p>
        <label className="control-label" htmlFor="display-name">Display name</label>
        <input id="display-name" maxLength={60} value={profile?.name || ''} onChange={e => setProfile({ name: e.target.value })} placeholder={username || 'Guest'} />
        <div className="ns-actions">{username
          ? <button className="ns-secondary" onClick={logout}>Log out</button>
          : <><Link className="ns-primary" to="/login">Log in</Link><Link className="ns-secondary" to="/signup">Create a profile</Link></>}
          {profile?.name && <button className="ns-link" onClick={() => setProfile(null)}>Reset display name</button>}
        </div>
      </section>
      <section className="settings-card"><h2><Headphones size={21} />Playback</h2>
        <label className="switch-label">Continue with discovery tracks<input type="checkbox" checked={auto} onChange={e => setAuto(e.target.checked)} /></label>
        <label className="control-label" htmlFor="sleep-timer">Sleep timer</label>
        <select id="sleep-timer" value={sleepMinutes} onChange={e => setSleepMinutes(Number(e.target.value))}>{[15,30,45,60,90].map(m => <option key={m} value={m}>{m} minutes</option>)}</select>
        <div className="ns-actions"><button className="ns-secondary" onClick={() => {setSleepUntil(Date.now() + sleepMinutes * 60000); notify('Sleep timer set for ' + sleepMinutes + ' minutes.');}}>Start sleep timer</button>
          {sleepUntil > 0 && <button className="ns-link" onClick={() => setSleepUntil(0)}>Cancel timer</button>}</div>
      </section>
      <section className="settings-card"><h2>Install Namsify</h2><p>Open your player from your home screen or desktop.</p><InstallApp /></section>
    </div>
  </>;
}
