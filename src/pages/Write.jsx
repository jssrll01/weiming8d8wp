import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, ClipboardPaste, Lock, PenLine, Search as SearchIcon, X } from 'lucide-react';
import { db } from '../api/sheets.js';
import Button from '../components/Button.jsx';
import Composer from '../components/Composer.jsx';
import { TextField } from '../components/Field.jsx';
import { useToast } from '../components/Overlay.jsx';
import { EmptyState, ErrorState } from '../components/States.jsx';
import { RowSkeletons, UserRow } from '../components/UserRow.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useSettings } from '../context/SettingsContext.jsx';
import useDebounce from '../hooks/useDebounce.js';
import useOutbox from '../hooks/useOutbox.js';
import { blocked, drafts, parseTarget, recent } from '../utils/local.js';

export default function Write() {
  const { user } = useAuth();
  const { t, tErr } = useSettings();
  const toast = useToast();
  const nav = useNavigate();
  const me = user.weimingId;
  const restricted = user.status === 'freeze' || user.status === 'shadow banned';
  const { send } = useOutbox();
  const [q, setQ] = useState('');
  const dq = useDebounce(q.trim(), 300);
  const [res, setRes] = useState({ list: [], loading: false, err: null });
  const [tick, setTick] = useState(0);
  const [target, setTarget] = useState(null);
  const [text, setText] = useState('');
  const [posting, setPosting] = useState(false);
  const [sentTo, setSentTo] = useState(null);
  const blockedIds = useMemo(() => new Set(blocked.list(me).map((b) => b.weimingId)), [me]);
  const recents = useMemo(() => recent.list(me).filter((u) => u.weimingId !== me && !blockedIds.has(u.weimingId)).slice(0, 6), [me, blockedIds]);

  // ID, username or a pasted wall link
  useEffect(() => {
    if (!dq || target || restricted) {
      setRes({ list: [], loading: false, err: null });
      return undefined;
    }
    let alive = true;
    const pid = parseTarget(dq);
    setRes({ list: [], loading: true, err: null });
    const p = pid ? db.getPublicUser(pid).then((u) => (u ? [{ username: u.username, weimingId: u.weimingId }] : [])) : db.searchUsers(dq, 12);
    p.then((list) => alive && setRes({ list, loading: false, err: null })).catch((err) => alive && setRes({ list: [], loading: false, err }));
    return () => {
      alive = false;
    };
  }, [dq, target, restricted, tick]);

  useEffect(() => {
    if (!target) return undefined;
    const h = setTimeout(() => drafts.set(me, target.weimingId, text), 500);
    return () => clearTimeout(h);
  }, [text, target, me]);

  const pick = (u) => {
    if (u.weimingId === me) {
      toast.info(t('app.write.self'));
      return;
    }
    recent.add(me, { username: u.username, weimingId: u.weimingId });
    setTarget(u);
    setText(drafts.get(me, u.weimingId));
    setSentTo(null);
  };
  const paste = async () => {
    try {
      const s = await navigator.clipboard.readText();
      if (s) setQ(s.trim());
    } catch {
      toast.error(t('app.write.pasteFail'));
    }
  };
  const post = async () => {
    const body = text.trim();
    const to = target;
    if (!body || !to) return;
    setPosting(true);
    try {
      await send(to.weimingId, body, {
        onUndo: (txt) => {
          drafts.set(me, to.weimingId, txt);
          setText(txt);
        },
      });
      setText('');
      drafts.set(me, to.weimingId, '');
      setSentTo(to);
    } catch (e) {
      toast.error(tErr(e));
    }
    setPosting(false);
  };

  const head = (
    <header className="stack" style={{ '--gap': 'var(--s-2)' }}>
      {!restricted && <span className="eyebrow">{t(target ? 'app.write.step2' : 'app.write.step1')}</span>}
      <h1>{t('app.write.title')}</h1>
      <p>{t('app.write.sub')}</p>
    </header>
  );

  if (restricted) {
    return (
      <div className="page stack" style={{ '--gap': 'var(--s-5)' }}>
        {head}
        <EmptyState
          icon={Lock}
          title={t('app.write.lockedTitle')}
          body={t(user.status === 'freeze' ? 'app.notice.frozen' : 'app.notice.shadow')}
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
  const typing = !!q.trim() && (q.trim() !== dq || res.loading);

  return (
    <div className="page stack" style={{ '--gap': 'var(--s-5)' }}>
      {head}
      {target ? (
        <section className="stack anim-up" style={{ '--gap': 'var(--s-4)' }}>
          <UserRow u={target} onOpen={() => nav(`/u/${target.weimingId}`)} onRemove={() => setTarget(null)} removeLabel={t('app.write.change')} />
          <div className="card">
            <Composer value={text} onChange={setText} onSubmit={post} busy={posting} autoFocus placeholder={t('app.compose.phTo', { name: target.username })} hint={t('app.compose.anon')} />
          </div>
          {sentTo && (
            <div className="banner" role="status">
              <Check size={16} />
              <span className="grow">{t('app.write.sentTo', { name: sentTo.username })}</span>
              <button type="button" className="link-btn" onClick={() => nav(`/u/${sentTo.weimingId}`)}>
                {t('app.write.viewWall')}
              </button>
            </div>
          )}
        </section>
      ) : (
        <section className="stack" style={{ '--gap': 'var(--s-4)' }}>
          <TextField
            icon={SearchIcon}
            value={q}
            onChange={setQ}
            placeholder={t('app.write.ph')}
            aria-label={t('app.write.ph')}
            autoFocus
            enterKeyHint="search"
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && visible.length === 1) pick(visible[0]);
            }}
            right={
              q ? (
                <button type="button" className="icon-btn icon-btn--sm" aria-label={t('app.search.clear')} onClick={() => setQ('')}>
                  <X size={16} />
                </button>
              ) : (
                <button type="button" className="icon-btn icon-btn--sm" aria-label={t('app.write.paste')} onClick={paste}>
                  <ClipboardPaste size={16} />
                </button>
              )
            }
          />
          {!q.trim() ? (
            recents.length ? (
              <>
                <h3 className="section-title">{t('app.write.recent')}</h3>
                <div className="stack stagger" style={{ '--gap': 'var(--s-2)' }}>
                  {recents.map((u) => (
                    <UserRow key={u.weimingId} u={u} onOpen={pick} />
                  ))}
                </div>
              </>
            ) : (
              <EmptyState icon={PenLine} title={t('app.write.emptyTitle')} body={t('app.write.emptyBody')} />
            )
          ) : typing ? (
            <RowSkeletons />
          ) : res.err ? (
            <ErrorState message={tErr(res.err)} onRetry={() => setTick((x) => x + 1)} />
          ) : visible.length ? (
            <div className="stack stagger" style={{ '--gap': 'var(--s-2)' }}>
              {visible.map((u) => (
                <UserRow key={u.weimingId} u={u} badge={u.weimingId === me ? t('app.you') : ''} onOpen={pick} />
              ))}
              {hidden > 0 && <p className="small muted">{t('app.search.hiddenBlocked', { n: hidden })}</p>}
            </div>
          ) : (
            <EmptyState icon={SearchIcon} title={t('app.search.noneTitle')} body={t('app.write.noneBody')} />
          )}
        </section>
      )}
    </div>
  );
}
