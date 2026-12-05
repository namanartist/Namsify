import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Disc3, Download, Eye, EyeOff, Headphones, Library, LockKeyhole, Search, SlidersHorizontal } from 'lucide-react';
import { createProfile, hasGuestLibrary, loginProfile } from './deviceProfiles.js';
import turntable from './assets/turntable.webp';
import { publicPages } from '../site.config.mjs';
import './entry.css';

export function Brand({ to = '/' }) {
  return <Link className="wordmark" to={to} aria-label="Namsify landing page">
    <img src="/namsify-mark.svg" width="38" height="38" alt="" />namsify<span>.</span>
  </Link>;
}

function LegalLinks() {
  return <footer className="entry-footer google-anno-skip"><span>Namsify</span><a href="/listening-guide.html">Listening guide</a><a href="/privacy.html">Privacy</a><a href="/terms.html">Terms</a></footer>;
}

const shortcuts = [
  { title: 'Music discovery', detail: 'Search by song, artist or language.', to: '/app/search', icon: Search },
  { title: 'Your library', detail: 'Keep your likes and playlists together.', to: '/app/library', icon: Library },
  { title: 'DJ Studio', detail: 'Mix your own audio on two decks.', to: '/app/dj', icon: SlidersHorizontal },
];

export function Landing({ signedIn, artwork = turntable }) {
  useEffect(() => { document.title = publicPages[0].title; }, []);
  return <main className="entry landing">
    <div className="entry-wrap">
      <div className="landing-hero">
        <div className="landing-lead">
          <Brand />
          <div className="landing-copy">
            <p className="kicker"><span className="rule" />Independent music player</p>
            <h1>Find your<br />next <em>repeat.</em></h1>
            <p className="lead-text">Discover independent music, save playlists on your device, and mix your own tracks.</p>
            <div className="entry-actions google-anno-skip">
              <Link className="button-dark" to="/app"><Headphones size={18} />{signedIn ? 'Open player' : 'Start listening'}</Link>
              <Link className="button-outline" to={signedIn ? '/app/profile' : '/login'}>{signedIn ? 'Your profile' : 'Log in'}</Link>
              <a className="button-outline" href="/android.html"><Download size={18}/>Download APK</a>
            </div>
          </div>
        </div>
        <figure className="landing-art google-anno-skip">
          <img src={artwork} alt="The stylus on a translucent red record" fetchpriority="high" />
          <Link to="/app/trending" className="art-link"><span className="art-disc"><Disc3 /></span><span><small>Audius</small><strong>Browse the weekly chart</strong></span></Link>
        </figure>
      </div>
      <nav className="entry-shortcuts google-anno-skip" aria-label="Explore Namsify">
        {shortcuts.map(({ title, detail, to, icon: Icon }) => <Link key={to} to={to}>
          <Icon size={22} strokeWidth={1.6} /><span><strong>{title}</strong><small>{detail}</small></span>
        </Link>)}
      </nav>
      <LegalLinks />
    </div>
  </main>;
}

export function AuthPage({ creating, hint, onSuccess }) {
  const [username, setUsername] = useState(hint);
  const [password, setPassword] = useState('');
  const [visible, setVisible] = useState(false);
  const [copyGuest, setCopyGuest] = useState(false);
  const [staySignedIn, setStaySignedIn] = useState(false);
  const [hasLibrary] = useState(hasGuestLibrary);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const active = useRef(true);
  const location = useLocation();
  useEffect(() => {
    document.title = (creating ? 'Create a profile' : 'Log in') + ' · Namsify';
    active.current = true;
    return () => { active.current = false; };
  }, [creating]);

  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    setError('');
    setBusy(true);
    try {
      const session = creating
        ? await createProfile(username, password, copyGuest)
        : await loginProfile(username, password);
      if (active.current) await onSuccess(session, staySignedIn);
    } catch (problem) {
      if (active.current) setError(problem.message || 'Could not open your device profile. Please try again.');
    } finally {
      if (active.current) setBusy(false);
    }
  }

  return <main className="entry auth">
    <div className="entry-wrap">
      <div className="auth-grid">
        <div className="auth-column">
          <Brand />
          <div className="auth-content">
            <p className="kicker"><LockKeyhole size={14} />Device profile</p>
            <h1>{creating ? <>Create a <em>profile.</em></> : <>Welcome <em>back.</em></>}</h1>
            <p className="lead-text">{creating ? 'Save a separate music library in this browser. Your password unlocks it on this device.' : 'Log in to the library you saved on this device.'}</p>
            <form className="auth-form" onSubmit={submit} aria-busy={busy}>
              <label htmlFor="username">Username</label>
              <input id="username" name="username" autoComplete="username" autoCapitalize="none" spellCheck="false" required
                maxLength={32} minLength={creating ? 3 : 1} placeholder="Your username"
                aria-describedby={creating ? 'handle-hint' : undefined}
                value={username} onChange={e => setUsername(e.target.value)} />
              {creating && <small id="handle-hint">3–32 characters. Letters, numbers, dots, dashes or underscores.</small>}
              <label htmlFor="password">Password</label>
              <div className="password-field">
                <input id="password" name="password" type={visible ? 'text' : 'password'} required minLength={creating ? 12 : 1}
                  maxLength={256} autoComplete={creating ? 'new-password' : 'current-password'}
                  placeholder={creating ? 'At least 12 characters' : 'Your password'}
                  aria-describedby={creating ? 'password-hint' : undefined}
                  value={password} onChange={e => setPassword(e.target.value)} />
                <button type="button" aria-label={visible ? 'Hide password' : 'Show password'} aria-pressed={visible} onClick={() => setVisible(v => !v)}>
                  {visible ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
              {creating && <small id="password-hint">Keep your password safe. Device profiles have no password recovery.</small>}
              {creating && hasLibrary && <label className="copy-guest">
                <input type="checkbox" checked={copyGuest} onChange={e => setCopyGuest(e.target.checked)} />
                Copy my guest library. The guest copy stays available.
              </label>}
              <label className="copy-guest"><input type="checkbox" checked={staySignedIn} onChange={e => setStaySignedIn(e.target.checked)} />Stay signed in on this device for 30 days</label>
              <small>Only select this on a trusted device. Logging out locks your library.</small>
              {error && <p className="form-error" role="alert">{error}</p>}
              <button type="submit" className="button-dark submit-profile" disabled={busy}>
                {busy ? 'Opening your library…' : creating ? 'Create profile' : 'Log in'}
              </button>
            </form>
            <p className="auth-switch">{creating ? 'Already have a profile?' : 'New to Namsify?'}{' '}
              <Link to={creating ? '/login' : '/signup'} state={location.state}>{creating ? 'Log in' : 'Create a profile'}</Link>
            </p>
          </div>
        </div>
        <div className="auth-art" aria-hidden="true"><img src={turntable} alt="" /></div>
      </div>
      <LegalLinks />
    </div>
  </main>;
}
