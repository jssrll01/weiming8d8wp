import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { db, stripUser, SheetsError } from '../api/sheets.js';
import { hashSecret, newSalt, sha256Hex, uid } from '../utils/crypto.js';
import { generateWeiId } from '../utils/id.js';
import { getLock, recordFail, clearFails } from '../utils/limiter.js';
import { store } from '../utils/storage.js';

const SESSION_KEY = 'wei.session';
const USER_CACHE = 'wei.user';
const Ctx = createContext(null);

export class AuthError extends Error {
  constructor(code, extra = {}) {
    super(code);
    this.code = code;
    Object.assign(this, extra);
  }
}

const lower = (s) => String(s || '').trim().toLowerCase();
const tokenOf = (row) => sha256Hex(`${row.passHash}:${row.weimingId}`);
const passOk = async (row, pw) => !!row && (await hashSecret(pw, row.passSalt)) === row.passHash;
const pinOk = async (row, pin) => !!row && (await hashSecret(pin, row.pinSalt)) === row.pinHash;

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);
  const lastCheck = useRef(0);

  const applyRow = useCallback((row) => {
    const safe = stripUser(row);
    setUser(safe);
    store.set(USER_CACHE, safe);
    lastCheck.current = Date.now();
    return safe;
  }, []);

  const clearSession = useCallback(() => {
    store.remove(SESSION_KEY);
    store.remove(USER_CACHE);
    setUser(null);
  }, []);

  const startSession = useCallback(
    async (row) => {
      store.set(SESSION_KEY, { id: row.weimingId, token: await tokenOf(row), at: Date.now() });
      return applyRow(row);
    },
    [applyRow]
  );

  // re-read the account from the sheet (status, deletion, password change)
  const refresh = useCallback(async () => {
    const s = store.get(SESSION_KEY, null);
    if (!s) return null;
    const row = await db.getUserByWeiId(s.id, true);
    if (!row || row.status === 'deleted' || (await tokenOf(row)) !== s.token) {
      clearSession();
      return null;
    }
    applyRow(row);
    return row;
  }, [applyRow, clearSession]);

  // app start
  useEffect(() => {
    let alive = true;
    (async () => {
      if (!store.get(SESSION_KEY, null)) {
        setReady(true);
        return;
      }
      try {
        await refresh();
      } catch (e) {
        if (e instanceof SheetsError && (e.code === 'network' || e.code === 'rate')) {
          const cached = store.get(USER_CACHE, null);
          if (cached && alive) setUser(cached);
        }
      } finally {
        if (alive) setReady(true);
      }
    })();
    return () => {
      alive = false;
    };
  }, [refresh]);

  // re-check status when the app regains focus / network
  useEffect(() => {
    const check = () => {
      if (document.visibilityState === 'hidden') return;
      if (!store.get(SESSION_KEY, null) || Date.now() - lastCheck.current < 30000) return;
      refresh().catch(() => {});
    };
    document.addEventListener('visibilitychange', check);
    window.addEventListener('online', check);
    return () => {
      document.removeEventListener('visibilitychange', check);
      window.removeEventListener('online', check);
    };
  }, [refresh]);

  // status is re-read before every write; throws AuthError when not allowed
  const guardWrite = useCallback(
    async ({ wallId } = {}) => {
      const row = await refresh();
      if (!row) throw new AuthError('sessionExpired');
      if (row.status === 'total banned') throw new AuthError('banned');
      if (wallId && wallId !== row.weimingId && (row.status === 'freeze' || row.status === 'shadow banned')) {
        throw new AuthError('frozen');
      }
      return row;
    },
    [refresh]
  );

  const login = useCallback(
    async ({ email, password, pin }) => {
      const key = `login:${lower(email)}`;
      const lock = Math.max(getLock(key), getLock('login:device'));
      if (lock) throw new AuthError('locked', { ms: lock });
      const row = await db.getUserByEmail(email, true);
      const ok = !!row && row.status !== 'deleted' && (await passOk(row, password)) && (await pinOk(row, pin));
      if (!ok) {
        const a = recordFail(key);
        recordFail('login:device', { max: 15 });
        if (a.locked) throw new AuthError('locked', { ms: a.ms });
        throw new AuthError('invalidCreds', { left: a.left });
      }
      clearFails(key);
      if (row.status === 'total banned') throw new AuthError('banned');
      db.updateUser(row.weimingId, { lastLoginAt: String(Date.now()) }).catch(() => {});
      return startSession(row);
    },
    [startSession]
  );

  const register = useCallback(
    async ({ email, password, pin, username }) => {
      const rows = await db.getUsers(true);
      if (rows.some((u) => lower(u.email) === lower(email))) throw new AuthError('emailTaken');
      if (lower(username) === 'wei' || rows.some((u) => lower(u.username) === lower(username))) throw new AuthError('usernameTaken');
      const taken = new Set(rows.map((u) => lower(u.weimingId)));
      let id;
      do {
        id = generateWeiId();
      } while (taken.has(id) || id === 'wei-000000000');
      const passSalt = newSalt();
      const pinSalt = newSalt();
      const [passHash, pinHash] = await Promise.all([hashSecret(password, passSalt), hashSecret(pin, pinSalt)]);
      const rec = {
        userId: uid('u'),
        email: lower(email),
        username: username.trim(),
        weimingId: id,
        passHash,
        passSalt,
        pinHash,
        pinSalt,
        status: 'active',
        createdAt: String(Date.now()),
        lastLoginAt: '',
        rulesAccepted: '1',
      };
      const saved = await db.createUser(rec);
      return { user: stripUser(saved), begin: () => startSession(saved) };
    },
    [startSession]
  );

  const verifyRecovery = useCallback(async ({ email, weimingId, pin }) => {
    const key = `recover:${lower(email)}`;
    const lock = getLock(key);
    if (lock) throw new AuthError('locked', { ms: lock });
    const row = await db.getUserByEmail(email, true);
    const ok = !!row && row.status !== 'deleted' && lower(row.weimingId) === lower(weimingId) && (await pinOk(row, pin));
    if (!ok) {
      const a = recordFail(key);
      if (a.locked) throw new AuthError('locked', { ms: a.ms });
      throw new AuthError('recovery');
    }
    return row;
  }, []);

  const resetPassword = useCallback(
    async ({ email, weimingId, pin, newPassword }) => {
      const row = await verifyRecovery({ email, weimingId, pin });
      const passSalt = newSalt();
      const passHash = await hashSecret(newPassword, passSalt);
      await db.updateUser(row.weimingId, { passHash, passSalt });
      clearFails(`recover:${lower(email)}`);
      clearFails(`login:${lower(email)}`);
      return true;
    },
    [verifyRecovery]
  );

  const changePassword = useCallback(
    async ({ oldPassword, newPassword }) => {
      const row = await refresh();
      if (!row) throw new AuthError('sessionExpired');
      if (!(await passOk(row, oldPassword))) throw new AuthError('wrongPassword');
      const passSalt = newSalt();
      const passHash = await hashSecret(newPassword, passSalt);
      const saved = await db.updateUser(row.weimingId, { passHash, passSalt });
      await startSession(saved);
    },
    [refresh, startSession]
  );

  const changePin = useCallback(
    async ({ password, newPin }) => {
      const row = await refresh();
      if (!row) throw new AuthError('sessionExpired');
      if (!(await passOk(row, password))) throw new AuthError('wrongPassword');
      const pinSalt = newSalt();
      const pinHash = await hashSecret(newPin, pinSalt);
      const saved = await db.updateUser(row.weimingId, { pinHash, pinSalt });
      applyRow(saved);
    },
    [refresh, applyRow]
  );

  const deleteAccount = useCallback(
    async ({ password }) => {
      const row = await refresh();
      if (!row) throw new AuthError('sessionExpired');
      if (!(await passOk(row, password))) throw new AuthError('wrongPassword');
      await db.updateUser(row.weimingId, {
        status: 'deleted',
        email: `deleted-${row.userId}@wei.invalid`,
        username: `deleted-${row.userId}`,
        passHash: '',
        pinHash: '',
      });
      clearSession();
    },
    [refresh, clearSession]
  );

  const acceptRules = useCallback(async () => {
    const row = await refresh();
    if (!row) throw new AuthError('sessionExpired');
    const saved = await db.updateUser(row.weimingId, { rulesAccepted: '1' });
    applyRow(saved);
  }, [refresh, applyRow]);

  const value = useMemo(
    () => ({
      user,
      ready,
      isBanned: user?.status === 'total banned',
      login,
      register,
      startSession,
      logout: clearSession,
      refresh,
      guardWrite,
      verifyRecovery,
      resetPassword,
      changePassword,
      changePin,
      deleteAccount,
      acceptRules,
    }),
    [user, ready, login, register, startSession, clearSession, refresh, guardWrite, verifyRecovery, resetPassword, changePassword, changePin, deleteAccount, acceptRules]
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useAuth = () => useContext(Ctx);
