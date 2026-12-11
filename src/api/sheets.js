// ============================================================================
// src/api/sheets.js  -  the ONLY file that talks to the backend.
// Backend: Google Apps Script web app bound to the sheet (Code.gs, doPost).
// No Google key ships in this bundle, only the public web app URL.
// ============================================================================
const ENV = import.meta.env;
const API_URL = (ENV.VITE_GS_URL || '').trim();
const TTL = Number(ENV.VITE_CACHE_TTL_MS || 15000);

export const isConfigured = /^https:\/\/script\.google\.com\/.+\/exec$/.test(API_URL);
export const MAX_LEN = 150;

export const TABS = { users: 'Users', confessions: 'Confessions', replies: 'Replies', reports: 'Reports' };
export const COLS = {
  Users: ['userId', 'email', 'username', 'weimingId', 'passHash', 'passSalt', 'pinHash', 'pinSalt', 'status', 'createdAt', 'lastLoginAt', 'rulesAccepted'],
  Confessions: ['id', 'wallId', 'authorId', 'text', 'createdAt', 'pinned', 'deleted'],
  Replies: ['id', 'confessionId', 'wallId', 'authorId', 'text', 'createdAt', 'deleted'],
  Reports: ['id', 'type', 'targetId', 'wallId', 'reason', 'details', 'reporterId', 'createdAt', 'status'],
};

export class SheetsError extends Error {
  constructor(code, message, status) {
    super(message || code);
    this.code = code; // config | network | rate | auth | api | exists | denied | notFound | tooLong | empty | duplicateReport | emailTaken | usernameTaken
    this.status = status;
  }
}

/* ------------------------------ transport ------------------------------ */
// text/plain keeps this a "simple" request, so the browser sends no CORS preflight
async function call(action, payload = {}) {
  if (!isConfigured) throw new SheetsError('config', 'Backend URL is not configured');
  let res;
  try {
    res = await fetch(API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ action, ...payload }),
      redirect: 'follow',
    });
  } catch {
    throw new SheetsError('network', 'Network error');
  }
  let data;
  try {
    data = await res.json();
  } catch {
    throw new SheetsError(res.status === 429 ? 'rate' : 'api', `HTTP ${res.status}`, res.status);
  }
  if (!data || !data.ok) {
    const msg = String(data?.message || '');
    const code = data?.code && data.code !== 'api' ? data.code : /too many times|quota/i.test(msg) ? 'rate' : 'api';
    throw new SheetsError(code, msg || code, res.status);
  }
  return data.data;
}

/* ------------------------------ helpers ------------------------------ */
const toBool = (v) => v === true || /^(1|true|yes)$/i.test(String(v ?? ''));
const norm = (s) => String(s || '').trim().toLowerCase();

export function normStatus(s) {
  const v = String(s || '').trim().toLowerCase().replace(/[_-]+/g, ' ');
  if (!v || v === 'active') return 'active';
  if (v.includes('delete')) return 'deleted';
  if (v.includes('shadow')) return 'shadow banned';
  if (v.includes('total') || v === 'banned' || v === 'ban') return 'total banned';
  if (v.includes('freez') || v.includes('froze')) return 'freeze';
  return 'active';
}

function toObjects(tab, rows) {
  const cols = COLS[tab];
  const out = [];
  rows.forEach((r, i) => {
    if (!r || r.every((c) => c === '' || c == null)) return;
    const o = { _row: i + 2 };
    cols.forEach((c, idx) => (o[c] = r[idx] == null ? '' : String(r[idx])));
    if (tab === 'Users') o.status = normStatus(o.status);
    out.push(o);
  });
  return out;
}

const rowValues = (tab, obj) => COLS[tab].map((c) => String(obj[c] ?? ''));

/* ------------------------------- cache ------------------------------- */
const cache = new Map(); // tab -> { t, rows }
const inflight = new Map();

export function clearCache(tab) {
  if (tab) cache.delete(tab);
  else cache.clear();
}

export async function getTab(tab, { force = false } = {}) {
  const c = cache.get(tab);
  if (!force && c && Date.now() - c.t < TTL) return c.rows;
  if (!force && inflight.has(tab)) return inflight.get(tab);
  const p = (async () => {
    const data = await call('read', { tabs: [tab] });
    const rows = toObjects(tab, data[tab] || []);
    cache.set(tab, { t: Date.now(), rows });
    return rows;
  })().finally(() => inflight.delete(tab));
  inflight.set(tab, p);
  return p;
}

// batched read: one request for every stale tab
export async function getTabs(tabs, { force = false } = {}) {
  const stale = tabs.filter((x) => force || !cache.get(x) || Date.now() - cache.get(x).t >= TTL);
  if (stale.length) {
    const data = await call('read', { tabs: stale });
    stale.forEach((x) => cache.set(x, { t: Date.now(), rows: toObjects(x, data[x] || []) }));
  }
  return tabs.map((x) => cache.get(x)?.rows || []);
}

export async function appendRow(tab, obj) {
  const r = await call('append', { tab, values: rowValues(tab, obj) });
  const saved = { ...obj, _row: r.row };
  if (r.weimingId) saved.weimingId = r.weimingId; // the server generates it
  if (tab === 'Users') saved.status = normStatus(saved.status);
  const c = cache.get(tab);
  if (c) c.rows = [...c.rows, saved];
  return saved;
}

export async function updateRow(tab, row, obj) {
  await call('update', { tab, row, expectId: String(obj[COLS[tab][0]] ?? ''), values: rowValues(tab, obj) });
  const saved = { ...obj, _row: row };
  if (tab === 'Users') saved.status = normStatus(saved.status);
  const c = cache.get(tab);
  if (c) c.rows = c.rows.map((r) => (r._row === row ? saved : r));
  return saved;
}

const patchRow = (tab, existing, patch) => updateRow(tab, existing._row, { ...existing, ...patch });

/* --------------------------- public user shape --------------------------- */
export function stripUser(u) {
  if (!u) return null;
  const { passHash, passSalt, pinHash, pinSalt, _row, ...safe } = u;
  return safe;
}

const pubConfession = (c) => ({
  id: c.id,
  wallId: c.wallId,
  text: c.text,
  createdAt: Number(c.createdAt) || 0,
  pinned: toBool(c.pinned),
}); // authorId is deliberately never exposed

/* ------------------------------ data API ------------------------------ */
export const db = {
  /* users */
  async getUsers(force = false) {
    return getTab(TABS.users, { force });
  },
  async getUserByEmail(email, force = false) {
    const rows = await getTab(TABS.users, { force });
    return rows.find((u) => norm(u.email) === norm(email)) || null;
  },
  async getUserByWeiId(id, force = false) {
    const rows = await getTab(TABS.users, { force });
    return rows.find((u) => norm(u.weimingId) === norm(id)) || null;
  },
  async createUser(user) {
    return appendRow(TABS.users, user);
  },
  async updateUser(weimingId, patch) {
    const row = await db.getUserByWeiId(weimingId, true);
    if (!row) throw new SheetsError('notFound');
    return patchRow(TABS.users, row, patch);
  },
  // public lookup: never exposes email or hashes
  async getPublicUser(weimingId) {
    const u = await db.getUserByWeiId(weimingId);
    if (!u || u.status === 'deleted' || u.status === 'total banned') return null;
    return { username: u.username, weimingId: u.weimingId, status: u.status };
  },
  // digits -> exact ID match, text -> username contains
  async searchUsers(q, limit = 20) {
    const query = String(q || '').trim();
    if (!query) return [];
    const rows = await getTab(TABS.users);
    const live = rows.filter((u) => u.status !== 'deleted' && u.status !== 'total banned');
    const digits = query.replace(/^wei-/i, '');
    if (/^\d+$/.test(digits)) {
      const id = `wei-${digits}`;
      return live.filter((u) => norm(u.weimingId) === id).map((u) => ({ username: u.username, weimingId: u.weimingId }));
    }
    const ql = norm(query);
    return live
      .filter((u) => norm(u.username).includes(ql))
      .sort((a, b) => (norm(a.username) === ql ? -1 : 0) - (norm(b.username) === ql ? -1 : 0))
      .slice(0, limit)
      .map((u) => ({ username: u.username, weimingId: u.weimingId }));
  },

  /* confessions + replies */
  async listConfessions(wallId, { force = false } = {}) {
    const [cons, reps] = await getTabs([TABS.confessions, TABS.replies], { force });
    const replyBy = new Map();
    reps.forEach((r) => {
      if (!toBool(r.deleted) && r.wallId === wallId && !replyBy.has(r.confessionId)) {
        replyBy.set(r.confessionId, { id: r.id, text: r.text, createdAt: Number(r.createdAt) || 0 });
      }
    });
    return cons
      .filter((c) => c.wallId === wallId && !toBool(c.deleted))
      .map((c) => ({ ...pubConfession(c), reply: replyBy.get(c.id) || null }))
      .sort((a, b) => b.createdAt - a.createdAt);
  },
  async addConfession({ wallId, authorId, text }) {
    const clean = String(text || '').trim();
    if (!clean) throw new SheetsError('empty');
    if ([...clean].length > MAX_LEN) throw new SheetsError('tooLong');
    const { uid } = await import('../utils/crypto.js');
    const rec = { id: uid('c'), wallId, authorId, text: clean, createdAt: String(Date.now()), pinned: '', deleted: '' };
    await appendRow(TABS.confessions, rec);
    return { ...pubConfession(rec), reply: null };
  },
  async addReply({ confessionId, authorId, text }) {
    const clean = String(text || '').trim();
    if (!clean) throw new SheetsError('empty');
    if ([...clean].length > MAX_LEN) throw new SheetsError('tooLong');
    const [cons, reps] = await getTabs([TABS.confessions, TABS.replies], { force: true });
    const con = cons.find((c) => c.id === confessionId && !toBool(c.deleted));
    if (!con) throw new SheetsError('notFound');
    if (con.wallId !== authorId) throw new SheetsError('denied'); // only the wall owner may reply
    if (reps.some((r) => r.confessionId === confessionId && !toBool(r.deleted))) throw new SheetsError('exists'); // 1 confession = 1 reply
    const { uid } = await import('../utils/crypto.js');
    const rec = { id: uid('r'), confessionId, wallId: con.wallId, authorId, text: clean, createdAt: String(Date.now()), deleted: '' };
    await appendRow(TABS.replies, rec);
    return { id: rec.id, text: clean, createdAt: Number(rec.createdAt) };
  },
  async setPinned(wallId, confessionId, pinned) {
    const rows = await getTab(TABS.confessions, { force: true });
    const target = rows.find((c) => c.id === confessionId && c.wallId === wallId);
    if (!target) throw new SheetsError('notFound');
    for (const c of rows) {
      if (c.wallId === wallId && c.id !== confessionId && toBool(c.pinned)) await patchRow(TABS.confessions, c, { pinned: '' });
    }
    await patchRow(TABS.confessions, target, { pinned: pinned ? '1' : '' });
  },
  async deleteConfession(wallId, confessionId) {
    const rows = await getTab(TABS.confessions, { force: true });
    const target = rows.find((c) => c.id === confessionId && c.wallId === wallId);
    if (!target) throw new SheetsError('notFound');
    await patchRow(TABS.confessions, target, { deleted: '1' });
  },
  async restoreConfession(wallId, confessionId) {
    const rows = await getTab(TABS.confessions, { force: true });
    const target = rows.find((c) => c.id === confessionId && c.wallId === wallId);
    if (target) await patchRow(TABS.confessions, target, { deleted: '' });
  },

  /* reports (duplicates are rejected by the server) */
  async addReport({ type, targetId, wallId = '', reason, details = '', reporterId }) {
    const { uid } = await import('../utils/crypto.js');
    return appendRow(TABS.reports, {
      id: uid('p'), type, targetId, wallId, reason, details: String(details).slice(0, 300), reporterId, createdAt: String(Date.now()), status: 'open',
    });
  },

  /* setup helper: verifies tabs + headers */
  async checkSchema() {
    return call('schema');
  },
};
