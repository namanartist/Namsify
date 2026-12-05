import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { chromium } from 'playwright';

const base = process.env.SMOKE_URL || 'http://127.0.0.1:4173/';
const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_PATH || undefined });
const track = { id: 'fixture', title: 'Regression test track', user: { name: 'Test artist' }, duration: 6, genre: 'Electronic', is_streamable: true };

function fixtureAudio() {
  const rate = 8000;
  const data = Buffer.alloc(44 + 2 * rate * track.duration);
  data.write('RIFF', 0); data.writeUInt32LE(data.length - 8, 4); data.write('WAVEfmt ', 8);
  data.writeUInt32LE(16, 16); data.writeUInt16LE(1, 20); data.writeUInt16LE(1, 22);
  data.writeUInt32LE(rate, 24); data.writeUInt32LE(2 * rate, 28); data.writeUInt16LE(2, 32);
  data.writeUInt16LE(16, 34); data.write('data', 36); data.writeUInt32LE(data.length - 44, 40);
  return data;
}

async function checkLayout(page) {
  const overflow = await page.evaluate(() => {
    const main = document.querySelector('.ns-main');
    return document.documentElement.scrollWidth > innerWidth + 1 || (main && main.scrollWidth > main.clientWidth + 1);
  });
  assert.ok(!overflow, 'Horizontal overflow on ' + page.url());
  assert.equal(await page.locator('.ns-header,.ns-global-search').count(), 0);
}

async function checkSession(viewport) {
  const mobile = viewport.width < 741;
  const context = await browser.newContext({ viewport, serviceWorkers: 'block' });
  const page = await context.newPage();
  page.setDefaultTimeout(12000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  const cors = { 'access-control-allow-origin': '*' };
  await page.route('https://api.audius.co/**', route => route.request().url().includes('/stream?')
    ? route.fulfill({ contentType: 'audio/wav', body: fixtureAudio(), headers: cors })
    : route.fulfill({ json: { data: [track] }, headers: cors }));
  await page.route('https://archive.org/**', route => route.fulfill({ json: { response: { docs: [] } }, headers: cors }));
  await page.route('https://musicbrainz.org/**', route => route.fulfill({ json: { recordings: [] }, headers: cors }));

  const heading = name => page.getByRole('heading', { name, exact: true }).waitFor();
  const link = (name, root = page) => root.getByRole('link', { name, exact: true });
  const button = (name, root = page) => root.getByRole('button', { name, exact: true });
  const nav = page.getByRole('navigation', { name: mobile ? 'Mobile navigation' : 'Main navigation' });
  const settings = () => (mobile ? link('Settings', nav) : link('Profile and settings')).click();
  async function addPlaylist(name) {
    await link('Library', nav).click();
    await page.getByLabel('Playlist name', { exact: true }).fill(name);
    await button('Create').click();
    await heading(name);
  }
  const username = 'listener';
  const password = randomUUID();
  async function login(secret) {
    await page.getByLabel('Username', { exact: true }).fill(username.toUpperCase());
    await page.getByLabel('Password', { exact: true }).fill(secret);
    await button('Log in').click();
  }

  try {
    await page.goto(base);
    await heading('Find your next repeat.');
    await checkLayout(page);
    await link('Start listening').click();
    await heading('Welcome back.');
    assert.equal(await button('Continue as guest').count(), 0);
    await link('Create a profile').click();
    await heading('Create a profile.');
    await page.getByLabel('Username', { exact: true }).fill(username);
    await page.getByLabel('Password', { exact: true }).fill(password);
    await button('Create profile').click();
    await heading(track.title);
    await checkLayout(page);
    await link('Search', nav).click();
    const search = page.getByRole('textbox', { name: 'Search music' });
    await search.fill(track.title);
    await search.press('Enter');
    await heading('1 result for “' + track.title + '”');
    await button('Like').click();
    await button('Add to queue').click();
    const player = page.getByRole('region', { name: 'Music player' });
    await button('Play queue', player).click();
    await page.getByRole('dialog', { name: 'Play queue' }).getByText(track.title).waitFor();
    await page.keyboard.press('Escape');
    await button('Play ' + track.title).click();
    await page.waitForFunction(() => document.querySelector('audio')?.currentTime > 0);
    await player.locator('.ns-equalizer[data-playing="true"]').waitFor();
    assert.equal(await page.evaluate(() => getComputedStyle(document.documentElement).overscrollBehaviorY), 'none');
    await button('Expand ' + track.title).click();
    await page.getByRole('dialog', { name: 'Now playing' }).getByRole('heading', { name: track.title }).waitFor();
    const nowPlaying = page.getByRole('dialog', { name: 'Now playing' });
    await nowPlaying.locator('.ns-equalizer[data-playing="true"]').waitFor();
    assert.equal(await nowPlaying.getByRole('button', { name: 'Lyrics', exact: true }).count(), 0);
    await button('Pause', nowPlaying).click();
    await nowPlaying.locator('.ns-equalizer[data-playing="false"]').waitFor();
    await button('Close now playing').click();
    await link('Library', nav).click();
    await page.getByRole('link', { name: /Liked songs 1 track/ }).click();
    await page.locator('.ns-track').getByText(track.title).waitFor();
    await addPlaylist('Profile cuts');
    const savedPlaylist = page.url();
    await page.reload();
    await heading('Welcome back.');
    await login('incorrect-test-password');
    await page.getByRole('alert').filter({ hasText: /did not match/ }).waitFor();
    await page.getByRole('checkbox', { name: /Stay signed in/ }).check();
    await login(password);
    await heading('Profile cuts');
    assert.equal(page.url(), savedPlaylist);
    assert.equal(await page.evaluate(() => JSON.stringify(localStorage).includes('Profile cuts')), false);
    await page.reload();
    await heading('Profile cuts');

    await settings();
    await button('Install Namsify app').click();
    await page.getByRole('dialog', { name: 'Install Namsify' }).waitFor();
    await page.keyboard.press('Escape');
    await button('Log out').click();
    await heading('Welcome back.');
    await page.goto(new URL('/app/library', base).href);
    await heading('Welcome back.');
    assert.equal(await button('Continue as guest').count(), 0);
    await link('Create a profile').click();
    await page.getByLabel('Username', { exact: true }).fill(username);
    await page.getByLabel('Password', { exact: true }).fill(randomUUID());
    await button('Create profile').click();
    await page.getByRole('alert').filter({ hasText: /already exists/ }).waitFor();
    await page.getByLabel('Username', { exact: true }).fill('second-listener');
    await page.getByRole('checkbox', { name: /Stay signed in/ }).check();
    await button('Create profile').click();
    await heading('Your library');
    assert.equal(await page.getByText('Profile cuts', { exact: true }).count(), 0);

    for (const [path, title] of [['archive','Open music'], ['for-you','For you'], ['dj','DJ Studio.'], ['history','Recently played']]) {
      await page.goto(new URL('/app/' + path, base).href);
      await heading(title);
      await checkLayout(page);
    }
    await page.goto(new URL('/app/lyrics', base).href);
    await page.waitForURL(new URL('/app', base).href);
    await heading('Listen now.');
    assert.equal(await page.getByRole('link', { name: 'Lyrics', exact: true }).count(), 0);
    await settings();
    await button('Log out').click();
    await page.goto(new URL('/app', base).href);
    await heading('Welcome back.');
    assert.deepEqual(errors, []);
  } catch (error) {
    console.error('Viewport', viewport.width, 'route', new URL(page.url()).pathname,
      'headings', await page.getByRole('heading').allTextContents(), 'alerts', await page.getByRole('alert').allTextContents());
    throw error;
  } finally { await context.close(); }
}

async function checkPublicDocuments() {
  const context = await browser.newContext({ javaScriptEnabled: false, serviceWorkers: 'block' });
  try {
    const page = await context.newPage();
    await page.goto(base);
    await page.getByRole('heading', { name: 'Find your next repeat.' }).waitFor();
    await page.getByRole('link', { name: 'Listening guide' }).click();
    await page.getByRole('heading', { name: 'Your listening guide' }).waitFor();
    await page.getByRole('link', { name: 'Search', exact: true }).click();
    assert.equal(new URL(page.url()).pathname, '/app/search');
    assert.equal(await page.locator('meta[name="robots"]').getAttribute('content'), 'noindex,nofollow');
    assert.equal(await page.locator('script[src="/public-page.js"]').count(), 0);
  } finally { await context.close(); }
}

async function checkInstalledLaunch() {
  const context = await browser.newContext({ serviceWorkers: 'block' });
  try {
    await context.addInitScript(() => Object.defineProperty(navigator, 'standalone', { value: true }));
    const page = await context.newPage();
    await page.goto(base);
    await page.getByRole('heading', { name: 'Welcome back.' }).waitFor();
    await page.getByRole('link', { name: 'Create a profile' }).click();
    await page.getByLabel('Username', { exact: true }).fill('installed-listener');
    await page.getByLabel('Password', { exact: true }).fill(randomUUID());
    await page.getByRole('checkbox', { name: /Stay signed in/ }).check();
    await page.getByRole('button', { name: 'Create profile', exact: true }).click();
    await page.getByRole('heading', { name: 'Listen now.' }).waitFor();
    await page.goto(base);
    await page.getByRole('heading', { name: 'Listen now.' }).waitFor();
    assert.equal(new URL(page.url()).pathname, '/app');
  } finally { await context.close(); }
}

async function checkOfflineLaunch() {
  const context = await browser.newContext();
  try {
    const page = await context.newPage();
    await page.goto(base);
    await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller), undefined, { timeout: 15000 });
    await context.setOffline(true);
    for (const [route, title] of [['/app/library','Welcome back.'], ['/login','Welcome back.'], ['/','Find your next repeat.']]) {
      await page.goto(new URL(route, base).href);
      await page.getByRole('heading', { name: title, exact: true }).waitFor();
    }
  } finally { await context.close(); }
}

try {
  await Promise.all([checkSession({ width: 1440, height: 900 }), checkSession({ width: 390, height: 844 })]);
  await checkPublicDocuments();
  await checkInstalledLaunch();
  await checkOfflineLaunch();
  console.log('Desktop, mobile viewport, profile isolation, fixture playback and offline PWA routes passed.');
} finally { await browser.close(); }
