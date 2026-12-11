import { store } from './storage.js';

const KEY = 'wei.attempts';

export function getLock(id) {
  const e = (store.get(KEY, {}) || {})[id];
  if (!e || !e.until) return 0;
  const left = e.until - Date.now();
  return left > 0 ? left : 0;
}

export function recordFail(id, { max = 5 } = {}) {
  const all = store.get(KEY, {}) || {};
  const e = all[id] || { count: 0, locks: 0, until: 0 };
  e.count += 1;
  let ms = 0;
  if (e.count >= max) {
    e.locks += 1;
    ms = Math.min(60000 * 2 ** (e.locks - 1), 15 * 60000);
    e.until = Date.now() + ms;
    e.count = 0;
  }
  all[id] = e;
  store.set(KEY, all);
  return { locked: ms > 0, ms, left: Math.max(0, max - e.count) };
}

export function clearFails(id) {
  const all = store.get(KEY, {}) || {};
  delete all[id];
  store.set(KEY, all);
}
