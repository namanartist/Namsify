import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom/server.mjs';
import { createServer, loadEnv } from 'vite';
import { publicPages, publisherId, siteOrigin } from '../site.config.mjs';

const dist = 'dist';
const read = file => readFileSync(join(dist, file), 'utf8');
const write = (file, text) => writeFileSync(join(dist, file), text);
const preview = process.env.VERCEL_ENV === 'preview' || process.env.VERCEL_ENV === 'development';
const settings = loadEnv('production', process.cwd(), 'NAMSIFY_');
const chipsEnabled = !preview && settings.NAMSIFY_ADSENSE_CHIPS_ONLY === 'true';
const absolute = path => new URL(path, siteOrigin).href;
const escape = text => text.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

function replaceHead(html, tags) {
  return html.replace(/<title>[^<]*<\/title>/i, '')
    .replace(/<meta\s+name="description"[^>]*>/i, '')
    .replace('</head>', tags + '\n</head>');
}

function metadata(page) {
  const url = absolute(page.path);
  const image = absolute('/namsify-share.jpg');
  const title = escape(page.title);
  const description = escape(page.description);
  const graph = [{
    '@type': 'WebPage', '@id': url + '#page', url, name: page.title, description: page.description,
    inLanguage: 'en', isPartOf: { '@id': siteOrigin + '/#website' },
  }];
  if (page.path === '/') {
    graph.push(
      { '@type': 'WebSite', '@id': siteOrigin + '/#website', url, name: 'Namsify', inLanguage: 'en' },
      { '@type': 'WebApplication', '@id': siteOrigin + '/#app', name: 'Namsify', url, description: page.description,
        applicationCategory: 'MultimediaApplication', operatingSystem: 'Web', image },
    );
    graph[0].mainEntity = { '@id': siteOrigin + '/#app' };
  }
  const schema = JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replaceAll('<', '\\u003c');
  return [
    '<title>' + title + '</title>',
    '<meta name="description" content="' + description + '">',
    '<meta name="robots" content="' + (preview ? 'noindex,nofollow' : 'index,follow,max-image-preview:large') + '">',
    '<link rel="canonical" href="' + url + '">',
    '<meta property="og:type" content="website">',
    '<meta property="og:site_name" content="Namsify">',
    '<meta property="og:title" content="' + title + '">',
    '<meta property="og:description" content="' + description + '">',
    '<meta property="og:url" content="' + url + '">',
    '<meta property="og:image" content="' + image + '">',
    '<meta property="og:image:type" content="image/jpeg">',
    '<meta property="og:image:width" content="1200">',
    '<meta property="og:image:height" content="630">',
    '<meta property="og:image:alt" content="A stylus playing a translucent red record">',
    '<meta name="twitter:card" content="summary_large_image">',
    '<meta name="twitter:title" content="' + title + '">',
    '<meta name="twitter:description" content="' + description + '">',
    '<meta name="twitter:image" content="' + image + '">',
    '<script type="application/ld+json">' + schema + '</script>',
  ].join('\n');
}

const shell = read('index.html');
write('player.html', replaceHead(shell, '<title>Namsify player</title>\n<meta name="robots" content="noindex,nofollow">'));
const manifest = JSON.parse(read('.vite/manifest.json'));
const artwork = manifest['src/assets/turntable.webp']?.file;
if (!artwork) throw Error('The production record artwork is missing from the Vite manifest.');

// Render the actual React landing view. Its ordinary hrefs also work before JavaScript or offline.
const renderer = await createServer({ server: { middlewareMode: true, hmr: false, watch: null }, appType: 'custom' });
let landing;
try {
  const { Landing } = await renderer.ssrLoadModule('/src/EntryPages.jsx');
  landing = renderToStaticMarkup(createElement(StaticRouter, { location: '/' },
    createElement(Landing, { signedIn: false, artwork: '/' + artwork })));
} finally {
  await renderer.close();
}

for (const page of publicPages) {
  const file = page.path === '/' ? 'index.html' : page.path.slice(1);
  const source = page.path === '/'
    ? shell.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '').replace('<div id="root"></div>', '<div id="root">' + landing + '</div>')
    : read(file);
  let head = metadata(page);
  if (page.path === '/') {
    head += '\n<meta name="google-site-verification" content="qvJIaOWr4Gkg-JJvyFQHGrCYvkznjSd_eEUr4pzwq1U">';
    head += '\n<script>if(window.matchMedia("(display-mode: standalone)").matches||navigator.standalone===true)location.replace("/app");</script>';
  }
  if (page.chips) {
    head += '\n<meta name="google-adsense-account" content="' + publisherId + '">';
    head += '\n<script defer src="/public-page.js" data-origin="' + siteOrigin + '" data-chips="' + chipsEnabled + '"></script>';
  }
  write(file, replaceHead(source, head));
}

const urls = publicPages.map(page => '  <url><loc>' + absolute(page.path) + '</loc></url>');
write('sitemap.xml', ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">', ...urls, '</urlset>', ''].join('\n'));
// Allow crawlers to see noindex in the private shell and on preview pages.
write('robots.txt', 'User-agent: *\nAllow: /\n' + (preview ? '' : '\nSitemap: ' + absolute('/sitemap.xml') + '\n'));
write('ads.txt', 'google.com, ' + publisherId.slice(3) + ', DIRECT, f08c47fec0942fa0\n');
