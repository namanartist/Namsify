import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { publisherId, siteOrigin } from '../site.config.mjs';

const loader = readFileSync(new URL('../public/public-page.js', import.meta.url), 'utf8');
function scriptsRequested(pathname, { origin = siteOrigin, enabled = true, online = true } = {}) {
  const requests = [];
  runInNewContext(loader, {
    document: {
      currentScript: { dataset: { chips: String(enabled), origin: siteOrigin } },
      querySelector: () => ({ content: publisherId }),
      createElement: () => ({}),
      head: { append: script => requests.push(script) },
    },
    location: { origin, pathname },
    navigator: { onLine: online },
  });
  return requests;
}

test('only enabled public chip documents on the production origin load AdSense', () => {
  for (const path of ['/', '/listening-guide.html']) {
    const [script, ...extra] = scriptsRequested(path);
    assert.equal(extra.length, 0);
    assert.equal(script.src, 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + publisherId);
    assert.equal(script.crossOrigin, 'anonymous');
    assert.equal(script.async, true);
  }
  for (const path of ['/login','/signup','/app','/app/library','/player.html','/privacy.html','/terms.html']) {
    assert.deepEqual(scriptsRequested(path), []);
  }
  assert.deepEqual(scriptsRequested('/', { enabled: false }), []);
  assert.deepEqual(scriptsRequested('/', { online: false }), []);
  assert.deepEqual(scriptsRequested('/', { origin: 'https://preview.example' }), []);
});
