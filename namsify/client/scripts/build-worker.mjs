import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const dist = 'dist';
const urls = [
  '/index.html', '/player.html', '/listening-guide.html', '/public-page.js', '/manifest.json', '/namsify-mark.svg', '/privacy.html', '/terms.html', '/policy.css',
  '/icon-192.png', '/icon-512.png', '/icon-maskable-512.png', '/apple-touch-icon.png',
  ...readdirSync(join(dist, 'assets')).sort().map(name => '/assets/' + name),
];
const template = readFileSync('public/sw.js', 'utf8');
const hash = createHash('sha256').update(template);
for (const url of urls) hash.update(url).update(readFileSync(join(dist, url)));
const version = hash.digest('hex').slice(0, 16);
writeFileSync(join(dist, 'sw.js'), template.replace("{ version: 'source', urls: [] }", JSON.stringify({ version, urls })));

// Ship the attribution for both self-hosted typefaces with their font files.
const fontLicenses = ['@fontsource-variable/dm-sans', '@fontsource/instrument-serif']
  .map(pkg => readFileSync(join('node_modules', pkg, 'LICENSE'), 'utf8'));
writeFileSync(join(dist, 'font-licenses.txt'), fontLicenses.join('\n\n'));
