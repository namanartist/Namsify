import React, { useEffect, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import App from './App.jsx';
import { AuthPage, Landing } from './EntryPages.jsx';
import { forgetRememberedProfile, restoreRememberedProfile } from './deviceProfiles.js';
import { LibraryContext } from './useLibrary.js';

const hintKey = 'namsify.profile-to-unlock';

function readHint() {
  try { return sessionStorage.getItem(hintKey) || ''; }
  catch { return ''; }
}

function Pages() {
  const [session, setSession] = useState(null);
  const [restoring, setRestoring] = useState(true);
  const standalone = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const [hint, setHint] = useState(readHint);
  const [storageError, setStorageError] = useState('');
  const location = useLocation();
  const navigate = useNavigate();
  const library = session;
  const requested = location.state?.returnTo;
  const returnTo = typeof requested === 'string' && /^\/app(?:\/|$)/.test(requested) ? requested : '/app';

  useEffect(() => {
    let active = true;
    restoreRememberedProfile().then(profile => { if (active && profile) setSession(profile); }).catch(() => {}).finally(() => { if (active) setRestoring(false); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    function warnOnExit(event) {
      if (library?.unsaved) { event.preventDefault(); event.returnValue = ''; }
    }
    window.addEventListener('beforeunload', warnOnExit);
    return () => window.removeEventListener('beforeunload', warnOnExit);
  }, [library]);

  useEffect(() => {
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', location.pathname.startsWith('/app') ? '#181719' : '#f7f4ed');
    if (!location.pathname.startsWith('/app')) window.scrollTo(0, 0);
  }, [location.pathname]);

  function remember(username) {
    setHint(username);
    try {
      if (username) sessionStorage.setItem(hintKey, username);
      else sessionStorage.removeItem(hintKey);
    } catch { /* A blocked session store only disables the username hint. */ }
  }
  function reportFailure() {
    setStorageError('Your last change could not be saved. Check the storage available to this browser.');
  }
  async function enter(profile, staySignedIn) {
    if (!profile) return;
    await forgetRememberedProfile();
    if (staySignedIn) await profile.remember();
    remember(profile.username);
    setSession(profile);
    setStorageError('');
  }
  async function logout() {
    try {
      await library.flush();
      await forgetRememberedProfile();
      setSession(null);
      setStorageError('');
      navigate('/login', { replace: true });
    } catch { reportFailure(); }
  }
  const auth = creating => session ? <Navigate replace to={returnTo} /> : <AuthPage key={creating ? 'create' : 'login'}
    creating={creating} hint={creating ? '' : hint} onSuccess={enter} />;

  if (restoring && (standalone || location.pathname !== '/')) return <main className="ns-launch-state" role="status">Opening Namsify…</main>;
  return <LibraryContext.Provider value={{ library, reportFailure }}>
    <Routes>
      <Route path="/" element={standalone ? <Navigate replace to="/app" /> : <Landing signedIn={Boolean(session)} />} />
      <Route path="/login" element={auth(false)} />
      <Route path="/signup" element={auth(true)} />
      <Route path="/app/lyrics" element={<Navigate replace to="/app" />} />
      <Route path="/app/*" element={!session
        ? <Navigate replace to="/login" state={{ returnTo: location.pathname }} />
        : <App key={library.username} username={library.username} logout={logout} />} />
      <Route path="*" element={<Navigate replace to="/" />} />
    </Routes>
    {storageError && <div className="storage-warning" role="alert">{storageError}
      <button onClick={() => setStorageError('')}>Dismiss</button></div>}
  </LibraryContext.Provider>;
}

export default function NamsifyRoutes() {
  return <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}><Pages /></BrowserRouter>;
}
