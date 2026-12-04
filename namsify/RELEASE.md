# Namsify release workflow
Vercel builds from the lockfile using Node 22, runs source tests, generates PWA icons, compiles Vite and verifies the actual dist directory. GitHub Actions workflow additionally runs a desktop/mobile browser smoke test using isolated fake responses in tests only, never in production. Production sources fetch real provider data; no demo catalog. Deleted stale compiled output and retired unused YouTube/legacy server and UI.
Before public promotion: verify live provider playback on desktop and mobile, install PWA on physical devices, check privacy and terms against actual practices, revoke previously exposed Google and Apify credentials and review provider permissions/usage. No cloud login (device-local profiles only), no native APK/IPA, no full commercial music rights, and online lyrics require configured authorized provider. Do not imply otherwise. Roll back with Vercel deployment history if necessary.

## Search and AdSense

The canonical site is [namsify.vercel.app](https://namsify.vercel.app/). The production build renders the home page and listening guide as HTML. It generates a four-page sitemap, a robots policy, share cards and a seller record at `/ads.txt`. Preview documents and the private player shell carry a noindex directive.

The public publisher ID in `client/site.config.mjs` supplies Google's verification meta tag and seller record. After those files are live at the canonical origin, use **Sites** in AdSense to verify the host and request review. Google controls site approval and ad availability.

For chip-only placements, edit this site in **Ads → By site**. Enable Auto ads and select only **Ad intents → Ad intent chips**. Deselect ad intent links and intent anchors. Turn off all overlay and in-page formats, including anchor, vignette, side-rail, banner, multiplex and related-search ads where offered. Turn off experiments that can change these selections. Preview and apply the settings to the site. Configure applicable consent messages in **Privacy & messaging** before serving ads.

Once those site settings are in place, set `NAMSIFY_ADSENSE_CHIPS_ONLY=true` for the canonical production build. During verification the default is false. The loader is limited to the public home page and guide on that origin. Other deployments, device profiles and playback pages never load the ad script. Google selects eligible text and opens its advertising dialog on a chip tap. [Google’s ad intent settings](https://support.google.com/adsense/answer/13844047) · [Consent setup](https://support.google.com/adsense/answer/13554116)
