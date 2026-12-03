# Namsify Black Edition — production checklist
This release adds a black-first design, original vector icon, YouTube music-video discovery, direct YouTube/YouTube Music video-link playback, and an audio-only sleep timer. Existing Audius, MusicBrainz, recommendation, lyrics import and DJ features remain.
 
## Deploy
The repository supports Vercel Root Directory unset (repo root), namsify, or namsify/client. Each config builds the lockfile-backed Vite app with npm ci. Set Node.js 22. Optionally set the server-only YOUTUBE_API_KEY in Vercel Settings → Environment Variables and enable YouTube Data API v3 in Google Cloud. Restrict the key to the YouTube Data API. Do not expose a VITE_ key or commit credentials. Optional VITE_LYRICS_API_BASE remains an authorized lyrics endpoint.
 
## Prelaunch
- Verify npm ci, npm run build, and node --test tests/*.test.js in namsify/client. Vercel build command runs the unit tests before Vite.
- Check root directory and deployment logs, real Audius playback, YouTube search, direct video URL, visible player and external fallback. API quota and availability vary. Configure shared edge rate limiting on /api/youtube/search before public release; the in-memory limiter is only a best-effort local safeguard.
- Verify official YouTube branding on the video discovery page, embed visibility, Google/YouTube policy requirements, and privacy/terms text against actual hosting practices. No downloading, audio-only YouTube playback, ad blocking, hidden/background video, remixing or universal catalog claim.
- Test DJ uploads, EQ, lyrics import, responsive layouts and PWA install on supported browsers. The new SVG is the favicon and manifest icon; verify iOS home-screen behavior.
- No multi-device account sync, paid Spotify catalog, lossless guarantees, or automatic rights-cleared lyric provider included.

## Key-free mode
YOUTUBE_API_KEY is optional. When the official search endpoint is unavailable, returns no videos, or is not configured, the video discovery page automatically searches public MusicBrainz recording metadata. User-triggered relationship lookups can identify community-linked YouTube URLs; those videos open in the official visible player if allowed. Otherwise use the external YouTube Music search or paste a video link. No unofficial YouTube scraping, shared API keys, or audio extraction. MusicBrainz is rate-limited (shared per-page queue, at least 1.15 seconds between requests), and is not a complete video index. Check MusicBrainz usage terms and service limits before a high-traffic commercial launch. Verify live fallback and video links in a browser before merging.

## Build recovery
Both Vercel projects reported failure on 94b77cd. Found client manifest/lockfile mismatch (Tailwind 4 and @tailwindcss/vite declared, Tailwind 3 in lock). The app uses plain CSS, so align package.json with the committed lockfile and explicitly install dev dependencies. Add a root package manifest, explicit custom framework configuration and Node 22 for both deployment roots. Unit tests now run before build. The private Vercel logs are not accessible through GitHub; verify actual build results before merging.
