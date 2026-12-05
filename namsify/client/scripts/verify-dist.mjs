import { publicPages, publisherId, siteOrigin } from '../site.config.mjs';
import assert from 'node:assert/strict';import {readFileSync,existsSync,readdirSync,statSync} from 'node:fs';import {join} from 'node:path';
const dir='dist';const read=p=>readFileSync(join(dir,p),'utf8');const manifest=JSON.parse(read('manifest.json'));assert.equal(manifest.display,'standalone');assert.equal(manifest.scope,'/');
for(const icon of manifest.icons){const p=join(dir,icon.src.replace(/^\//,''));const b=readFileSync(p);assert.equal(b.subarray(0,8).toString('hex'),'89504e470d0a1a0a');const [w,h]=icon.sizes.split('x').map(Number);assert.equal(b.readUInt32BE(16),w);assert.equal(b.readUInt32BE(20),h)}
for(const p of ['index.html','sw.js','privacy.html','terms.html','apple-touch-icon.png'])assert.ok(existsSync(join(dir,p)),p+' missing');
const html=read('index.html');assert.match(html,/rel="manifest"/);assert.match(read('player.html'),/\/assets\/[^"]+\.js/);assert.doesNotMatch(html,/\/src\/main\.jsx/);
const secrets=[new RegExp('AI'+'za'+'[A-Za-z0-9_-]{35}'),new RegExp('apify'+'_api_'+'[A-Za-z0-9]{15,}')];function walk(d){for(const p of readdirSync(d)){const file=join(d,p);if(statSync(file).isDirectory())walk(file);else if(/\.(js|html|json|css|map)$/.test(p)){const s=readFileSync(file,'utf8');assert.ok(!secrets.some(r=>r.test(s)),'Credential pattern in build output: '+p)}}}walk(dir);console.log('Production artifact verified: entry, icons, PWA, legal pages and credential patterns');

const sitemap = read('sitemap.xml');
assert.deepEqual([...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => match[1]),
  publicPages.map(page => new URL(page.path, siteOrigin).href));
assert.equal(read('ads.txt').trim(), 'google.com, ' + publisherId.slice(3) + ', DIRECT, f08c47fec0942fa0');
assert.ok(existsSync(join(dir, 'namsify-share.jpg')));
const preview = ['preview', 'development'].includes(process.env.VERCEL_ENV);
if (!preview) assert.ok(read('robots.txt').includes('Sitemap: ' + siteOrigin + '/sitemap.xml'));
for (const page of publicPages) {
  const markup = read(page.path === '/' ? 'index.html' : page.path.slice(1));
  assert.equal((markup.match(/rel="canonical"/g) || []).length, 1);
  assert.ok(markup.includes('rel="canonical" href="' + new URL(page.path, siteOrigin).href + '"'));
  assert.ok(markup.includes('<h1>') && markup.includes('property="og:image"'));
  assert.ok(markup.includes('application/ld+json'));
  assert.ok(markup.includes('content="' + (preview ? 'noindex,nofollow' : 'index,follow,max-image-preview:large') + '"'));
  assert.equal(markup.includes('src="/public-page.js"'), Boolean(page.chips));
  if (page.chips) assert.ok(markup.includes('name="google-adsense-account" content="' + publisherId + '"'));
  if (preview) assert.ok(!markup.includes('data-chips="true"'));
}
assert.match(html, /<div id="root"><main/);
assert.match(html, /href="\/android\.html"/);
assert.ok(existsSync(join(dir,'android.html')) && existsSync(join(dir,'android-download.js')));
assert.ok(html.includes('name="google-site-verification" content="qvJIaOWr4Gkg-JJvyFQHGrCYvkznjSd_eEUr4pzwq1U"'));
assert.equal(manifest.start_url, '/app');
assert.doesNotMatch(html, /<script[^>]+src="\/assets\/[^"]+\.js"/);
const player = read('player.html');
assert.match(player, /content="noindex,nofollow"/);
assert.doesNotMatch(player, /public-page\.js|google-adsense-account|adsbygoogle|application\/ld\+json/);
console.log('Verified crawlable landing, canonical sitemap, private player, social metadata and AdSense seller record');
