import { store } from './storage.js';

export const glen = (s) => [...String(s || '')].length;
export const clip = (s, max) => [...String(s || '')].slice(0, max).join('');

const k = (name, u) => `wei.${name}.${u || 'anon'}`;

function listStore(name, idKey, max) {
  const api = {
    list: (u) => store.get(k(name, u), []) || [],
    has: (u, id) => api.list(u).some((x) => x[idKey] === id),
    add(u, item) {
      const next = [item, ...api.list(u).filter((x) => x[idKey] !== item[idKey])];
      store.set(k(name, u), max ? next.slice(0, max) : next);
    },
    remove(u, id) {
      const cur = api.list(u);
      const next = cur.filter((x) => x[idKey] !== id);
      store.set(k(name, u), next);
      return next.length !== cur.length;
    },
    clear: (u) => store.remove(k(name, u)),
  };
  return api;
}

export const recent = listStore('recent', 'weimingId', 12);
export const blocked = listStore('blocked', 'weimingId', 0);
export const saved = listStore('saved', 'id', 200);
export const queue = listStore('queue', 'tempId', 0);

export const drafts = {
  get: (u, wallId) => (store.get(k('drafts', u), {}) || {})[wallId] || '',
  set(u, wallId, text) {
    const all = store.get(k('drafts', u), {}) || {};
    if (text && text.trim()) all[wallId] = text;
    else delete all[wallId];
    store.set(k('drafts', u), all);
  },
  count: (u) => Object.keys(store.get(k('drafts', u), {}) || {}).length,
  clear: (u) => store.remove(k('drafts', u)),
};

export const flags = {
  get: (name, u) => !!store.get(k(name, u), false),
  set: (name, u, v) => (v ? store.set(k(name, u), true) : store.remove(k(name, u))),
};

export function wallUrl(id) {
  const base = (import.meta.env.VITE_APP_URL || window.location.origin).replace(/\/+$/, '');
  return `${base}/u/${id}`;
}

// "749294729", "wei-749294729" or any link containing /u/wei-XXXXXXXXX
export function parseTarget(input) {
  const s = String(input || '').trim();
  const m = s.match(/\/u\/(wei-\d{9})/i);
  if (m) return m[1].toLowerCase();
  const d = s.match(/^(?:wei-)?(\d{9})$/i);
  return d ? `wei-${d[1]}` : '';
}

export function ymd(ts) {
  const d = new Date(Number(ts));
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
