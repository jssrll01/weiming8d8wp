import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AtSign, EyeOff, Hash, Link2, Search as SearchIcon, X } from 'lucide-react';
import { db } from '../api/sheets.js';
import Button from '../components/Button.jsx';
import { TextField } from '../components/Field.jsx';
import { useConfirm } from '../components/Overlay.jsx';
import { PageSkeleton } from '../components/Skeletons.jsx';
import { EmptyState, ErrorState } from '../components/States.jsx';
import { RowSkeletons, UserRow } from '../components/UserRow.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useSettings } from '../context/SettingsContext.jsx';
import useDebounce from '../hooks/useDebounce.js';
import { blocked, recent } from '../utils/local.js';

const TIPS = [
  [Hash, 'app.search.tipId'],
  [AtSign, 'app.search.tipName'],
  [Link2, 'app.search.tipLink'],
];

export default function Search() {
  const { user, refresh } = useAuth();
  const { t, tErr } = useSettings();
  const confirm = useConfirm();
  const nav = useNavigate();
  const me = user.weimingId;
  const inputRef = useRef(null);
  const [status, setStatus] = useState(null);
  const [q, setQ] = useState('');
  const dq = useDebounce(q.trim(), 300);
  const [res, setRes] = useState({ list: [], loading: false, err: null });
  const [tick, setTick] = useState(0);
  const [recents, setRecents] = useState(() => recent.list(me));
  const blockedIds = useMemo(() => new Set(blocked.list(me).map((b) => b.weimingId)), [me]);

  // shadow banned users cannot search: re-read status from the sheet first
  useEffect(() => {
    let alive = true;
    refresh()
      .then((r) => alive && setStatus(r ? r.status : 'none'))
      .catch(() => alive && setStatus('unknown'));
    return () => {
      alive = false;
    };
  }, [refresh]);
  const locked = (status === 'unknown' ? user.status : status) === 'shadow banned';

  useEffect(() => {
    if (!dq || locked || status === null) {
      setRes({ list: [], loading: false, err: null });
      return undefined;
    }
    let alive = true;
    setRes({ list: [], loading: true, err: null });
    db.searchUsers(dq, 20)
      .then((list) => alive && setRes({ list, loading: false, err: null }))
      .catch((err) => alive && setRes({ list: [], loading: false, err }));
    return () => {
      alive = false;
    };
  }, [dq, locked, status, tick]);

  const open = (u) => {
    recent.add(me, { username: u.username, weimingId: u.weimingId });
    nav(`/u/${u.weimingId}`);
  };
  const removeRecent = (u) => {
    recent.remove(me, u.weimingId);
    setRecents(recent.list(me));
  };
  const clearAll = async () => {
    const ok = await confirm({ title: t('app.recent.clearTitle'), body: t('app.recent.clearBody'), danger: true, confirmText: t('app.recent.clear') });
    if (ok) {
      recent.clear(me);
      setRecents([]);
    }
  };

  if (status === null) return <PageSkeleton />;

  const head = (
    <header className="stack" style={{ '--gap': 'var(--s-2)' }}>
      <h1>{t('app.search.title')}</h1>
      <p>{t('app.search.sub')}</p>
    </header>
  );

  if (locked) {
    return (
      <div className="page stack" style={{ '--gap': 'var(--s-5)' }}>
        {head}
        <EmptyState
          icon={EyeOff}
          title={t('app.search.lockedTitle')}
          body={t('app.search.lockedBody')}
          action={
            <Button variant="soft" onClick={() => nav(`/u/${me}`)}>
              {t('app.write.toMyWall')}
            </Button>
          }
        />
      </div>
    );
  }

  const visible = res.list.filter((u) => !blockedIds.has(u.weimingId));
  const hidden = res.list.length - visible.length;
  const digits = dq.replace(/^wei-/i, '');
  const badId = /^\d+$/.test(digits) && digits.length !== 9;
  const stem = dq.toLowerCase().slice(0, 2);
  const sugg = stem ? recents.filter((u) => u.username.toLowerCase().includes(stem) || u.weimingId.includes(digits.slice(0, 3))).slice(0, 3) : [];
  const typing = !!q.trim() && (q.trim() !== dq || res.loading);

  return (
    <div className="page stack" style={{ '--gap': 'var(--s-5)' }}>
      {head}
      <TextField
        ref={inputRef}
        icon={SearchIcon}
        value={q}
        onChange={setQ}
        placeholder={t('app.search.ph')}
        aria-label={t('common.search')}
        autoFocus
        enterKeyHint="search"
        autoCapitalize="off"
        autoCorrect="off"
        spellCheck={false}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && visible.length === 1) open(visible[0]);
        }}
        right={
          q && (
            <button
              type="button"
              className="icon-btn icon-btn--sm"
              aria-label={t('app.search.clear')}
              onClick={() => {
                setQ('');
                inputRef.current?.focus();
              }}
            >
              <X size={16} />
            </button>
          )
        }
      />

      {!q.trim() ? (
        <>
          <section className="stack">
            <div className="row between">
              <h3 className="section-title">{t('app.recent.title')}</h3>
              {recents.length > 0 && (
                <Button variant="plain" onClick={clearAll}>
                  {t('app.recent.clear')}
                </Button>
              )}
            </div>
            {recents.length ? (
              <div className="stack stagger" style={{ '--gap': 'var(--s-2)' }}>
                {recents.map((u) => (
                  <UserRow key={u.weimingId} u={u} onOpen={open} onRemove={removeRecent} />
                ))}
              </div>
            ) : (
              <p className="small muted">{t('app.recent.empty')}</p>
            )}
          </section>
          <section className="card stack" style={{ '--gap': 'var(--s-3)' }}>
            <h3 className="section-title">{t('app.search.tips')}</h3>
            {TIPS.map(([I, k]) => (
              <p key={k} className="row small">
                <I size={16} className="muted" />
                <span>{t(k)}</span>
              </p>
            ))}
          </section>
        </>
      ) : typing ? (
        <RowSkeletons />
      ) : res.err ? (
        <ErrorState message={tErr(res.err)} onRetry={() => setTick((x) => x + 1)} />
      ) : visible.length ? (
        <div className="stack stagger" style={{ '--gap': 'var(--s-2)' }}>
          {visible.map((u) => (
            <UserRow key={u.weimingId} u={u} badge={u.weimingId === me ? t('app.you') : ''} onOpen={open} />
          ))}
          {hidden > 0 && <p className="small muted">{t('app.search.hiddenBlocked', { n: hidden })}</p>}
        </div>
      ) : (
        <>
          <EmptyState icon={SearchIcon} title={t('app.search.noneTitle')} body={badId ? t('app.search.idHint') : t('app.search.noneBody')} />
          {hidden > 0 && <p className="small muted">{t('app.search.hiddenBlocked', { n: hidden })}</p>}
          {sugg.length > 0 && (
            <section className="stack" style={{ '--gap': 'var(--s-2)' }}>
              <h3 className="section-title">{t('app.search.suggest')}</h3>
              {sugg.map((u) => (
                <UserRow key={u.weimingId} u={u} onOpen={open} />
              ))}
            </section>
          )}
        </>
      )}
    </div>
  );
}
