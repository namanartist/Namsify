import { sanitizeSaved } from './savedState.js';

const fields = [
  'namsify_v2_liked', 'namsify_v2_history', 'namsify_v2_playlists', 'namsify_user',
  'namsify_v2_autoplay', 'namsify_v2_volume', 'namsify_search_history', 'namsify_v2_signals',
];
const encoder = new TextEncoder();
const decoder = new TextDecoder();
const rounds = 600000;
let database;

export const guestLibrary = {
  username: '',
  read(field) {
    try { return JSON.parse(localStorage.getItem(field)); }
    catch { return null; }
  },
  async write(field, value) {
    localStorage.setItem(field, JSON.stringify(value));
  },
  async flush() {},
};

export function hasGuestLibrary() {
  return ['namsify_v2_liked', 'namsify_v2_playlists', 'namsify_v2_history']
    .some(field => sanitizeSaved(field, guestLibrary.read(field), []).length > 0);
}

function openDatabase() {
  if (!globalThis.crypto?.subtle || !globalThis.indexedDB) {
    throw new Error('Device profiles need a secure connection and browser storage.');
  }
  if (!database) {
    database = new Promise((resolve, reject) => {
      const request = indexedDB.open('namsify-device-profiles', 2);
      request.onupgradeneeded = event => {
        if (event.oldVersion < 1) {
          request.result.createObjectStore('profiles', { keyPath: 'username' });
          const library = request.result.createObjectStore('library', { keyPath: ['username', 'field'] });
          library.createIndex('username', 'username');
        }
        if (event.oldVersion < 2) request.result.createObjectStore('session');
      };
      request.onsuccess = () => {
        request.result.onversionchange = () => { request.result.close(); database = null; };
        resolve(request.result);
      };
      request.onblocked = () => reject(new Error('Close other Namsify tabs and reopen the app to update device storage.'));
      request.onerror = () => reject(new Error('This browser could not open device storage.'));
    }).catch(error => { database = null; throw error; });
  }
  return database;
}

// Resolve only after commit, so a saved library and a newly created profile are durable together.
function transact(db, stores, mode, operation) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(stores, mode);
    const request = operation(tx);
    tx.oncomplete = () => resolve(request?.result);
    tx.onabort = () => reject(tx.error || new Error('Device storage is unavailable.'));
  });
}

async function derive(password, salt) {
  const material = await crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: rounds },
    material, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}

function parameters(username, field, iv) {
  return { name: 'AES-GCM', iv, additionalData: encoder.encode(JSON.stringify([username, field])) };
}

async function seal(key, username, field, value) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const bytes = encoder.encode(JSON.stringify(value));
  const data = await crypto.subtle.encrypt(parameters(username, field, iv), key, bytes);
  return { username, field, iv, data };
}

async function unseal(key, record) {
  const bytes = await crypto.subtle.decrypt(parameters(record.username, record.field, record.iv), key, record.data);
  return JSON.parse(decoder.decode(bytes));
}

function profileLibrary(db, username, key, values) {
  const dirty = new Map();
  let pending = Promise.resolve();
  function write(field, value) {
    values.set(field, value);
    dirty.set(field, value);
    const result = pending.then(async () => {
      if (dirty.get(field) !== value) return;
      const record = await seal(key, username, field, value);
      await transact(db, ['library'], 'readwrite', tx => tx.objectStore('library').put(record));
      if (dirty.get(field) === value) dirty.delete(field);
    });
    pending = result.catch(() => {});
    return result;
  }
  return {
    username, read: field => values.get(field), write,
    async remember() {
      await transact(db, ['session'], 'readwrite', tx => tx.objectStore('session').put({ username, key, expires: Date.now() + 30 * 86400000 }, 'active'));
    },
    get unsaved() { return dirty.size > 0; },
    async flush() {
      await pending;
      for (const [field, value] of Array.from(dirty)) await write(field, value);
    },
  };
}

export async function createProfile(handle, password, copyGuest = false) {
  const username = handle.trim().toLowerCase();
  if (!/^[a-z0-9][a-z0-9_.-]{2,31}$/.test(username)) {
    throw new Error('Use 3–32 letters, numbers, dots, dashes or underscores. Start with a letter or number.');
  }
  if (password.length < 12 || password.length > 256) throw new Error('Use a password between 12 and 256 characters.');
  const db = await openDatabase();
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const key = await derive(password, salt);
  const values = new Map();
  if (copyGuest) {
    for (const field of fields) {
      const value = guestLibrary.read(field);
      if (value != null) values.set(field, value);
    }
  }
  const name = sanitizeSaved('namsify_user', values.get('namsify_user'), null)?.name;
  values.set('namsify_user', { name: name || handle.trim() });
  const check = await seal(key, username, 'profile', username);
  const rows = await Promise.all(Array.from(values, ([field, value]) => seal(key, username, field, value)));
  try {
    await transact(db, ['profiles', 'library'], 'readwrite', tx => {
      tx.objectStore('profiles').add({ username, salt, check });
      for (const row of rows) tx.objectStore('library').add(row);
    });
  } catch (error) {
    if (error.name === 'ConstraintError') throw new Error('That username already exists on this device. Log in or choose another.');
    throw error;
  }
  return profileLibrary(db, username, key, values);
}

export async function forgetRememberedProfile() {
  const db = await openDatabase();
  await transact(db, ['session'], 'readwrite', tx => tx.objectStore('session').delete('active'));
}

export async function restoreRememberedProfile() {
  const db = await openDatabase();
  const saved = await transact(db, ['session'], 'readonly', tx => tx.objectStore('session').get('active'));
  if (!saved) return null;
  try {
    if (!Number.isFinite(saved.expires) || saved.expires <= Date.now()) throw Error('Session expired');
    const account = await transact(db, ['profiles'], 'readonly', tx => tx.objectStore('profiles').get(saved.username));
    if (!account || await unseal(saved.key, account.check) !== saved.username) throw Error('Invalid session');
    const rows = await transact(db, ['library'], 'readonly', tx => tx.objectStore('library').index('username').getAll(saved.username));
    const entries = await Promise.all(rows.map(async record => [record.field, await unseal(saved.key, record)]));
    return profileLibrary(db, saved.username, saved.key, new Map(entries));
  } catch {
    await forgetRememberedProfile();
    return null;
  }
}

export async function loginProfile(handle, password) {
  const username = handle.trim().toLowerCase();
  const db = await openDatabase();
  const account = await transact(db, ['profiles'], 'readonly', tx => tx.objectStore('profiles').get(username));
  const invalid = 'The username or password did not match a profile on this device.';
  if (!account) throw new Error(invalid);
  const key = await derive(password, account.salt);
  try { await unseal(key, account.check); }
  catch { throw new Error(invalid); }
  const records = await transact(db, ['library'], 'readonly',
    tx => tx.objectStore('library').index('username').getAll(username));
  const entries = await Promise.all(records.map(async record => [record.field, await unseal(key, record)]));
  return profileLibrary(db, username, key, new Map(entries));
}
