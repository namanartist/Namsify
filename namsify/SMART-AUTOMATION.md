# Smart playback automation
- Search uses Audius first and, if empty/unavailable, checks up to three openly licensed Archive collections and filters tracks against the search terms.
- Lyrics: automatic prefetch and synchronized display from configured provider. LRCLIB is supported as optional key-free provider via VITE_ENABLE_PUBLIC_LYRICS=true after verifying display rights. Default disabled absent authorized provider. In-memory cache only. No lyric fabrication.
- DJ: estimates tempo for local files up to 25 MB using onset autocorrelation; low confidence or decode failures fall back to manual BPM. Suggested five-band bass/EQ presets from genre/file name; manual controls retained. DSP remains local; remote stream CORS and permissions differ. No claim that bass can be applied to every streamed track.
- Existing recommendations, repeat, queue continuation, and sleep timer remain. Playback errors give recovery guidance, not an uncontrolled autoplay loop.
- Tests cover synthetic tempo, silence, relevance and presets; Vercel build and live web interaction must be checked.
