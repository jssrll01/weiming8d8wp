import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Ban, Flag, Inbox, Lock, UserX } from 'lucide-react';
import { TABS, clearCache, db } from '../api/sheets.js';
import Button from '../components/Button.jsx';
import Composer, { ReplyModal } from '../components/Composer.jsx';
import { ConfessionCard } from '../components/Confession.jsx';
import DatePicker from '../components/DatePicker.jsx';
import { useToast } from '../components/Overlay.jsx';
import ReportModal from '../components/ReportModal.jsx';
import { PullToRefresh, Sentinel } from '../components/Scroll.jsx';
import ShareSheet from '../components/ShareSheet.jsx';
import { EmptyState, ErrorState } from '../components/States.jsx';
import { Back, WallHeader, WallSkeleton, WallStats } from '../components/UserRow.jsx';
import WallToolbar, { WallEmpty, applyView } from '../components/WallToolbar.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useSettings } from '../context/SettingsContext.jsx';
import useOutbox from '../hooks/useOutbox.js';
import useWallActions from '../hooks/useWallActions.js';
import { toWeiId } from '../utils/id.js';
import { drafts, recent, ymd } from '../utils/local.js';

const PAGE = 10;

export default function Wall() {
  const id = toWeiId(useParams().weiId);
  const { user } = useAuth();
  const { t, tErr } = useSettings();
  const toast = useToast();
  const nav = useNavigate();
  const me = user.weimingId;
  const own = id === me;
  const restricted = user.status === 'freeze' || user.status === 'shadow banned';
  const { items: queued, sent, send } = useOutbox();
  const [wall, setWall] = useState(null);
  const [list, setList] = useState([]);
  const [phase, setPhase] = useState('loading');
  const [err, setErr] = useState(null);
  const [view, setView] = useState({ sort: 'newest', filter: 'all', date: '' });
  const [count, setCount] = useState(PAGE);
  const [modal, setModal] = useState({ dp: false, share: false, report: null, reply: null });
  const [text, setText] = useState(() => drafts.get(me, id));
  const [posting, setPosting] = useState(false);
  const [draftSaved, setDraftSaved] = useState(false);
  const listRef = useRef(list);
  const sentRef = useRef(sent);

  useEffect(() => {
    listRef.current = list;
  }, [list]);

  const load = useCallback(
    async (force = false) => {
      if (!id) {
        setPhase('missing');
        return;
      }
      if (force) clearCache(TABS.users);
      try {
        const [u, l] = await Promise.all([db.getPublicUser(id), db.listConfessions(id, { force })]);
        if (!u) {
          setPhase('missing');
          return;
        }
        setWall(u);
        setList(l);
        setErr(null);
        setPhase('ready');
        if (u.weimingId !== me) recent.add(me, { username: u.username, weimingId: u.weimingId });
      } catch (e) {
        setErr(e);
        setPhase((p) => (p === 'ready' ? p : 'error'));
        if (force) toast.error(tErr(e));
      }
    },
    [id, me, toast, tErr]
  );

  useEffect(() => {
    load();
  }, [load]);

  // a queued confession to this wall was delivered: refetch
  useEffect(() => {
    if (sent !== sentRef.current) {
      sentRef.current = sent;
      load(true);
    }
  }, [sent, load]);

  // draft autosave per wall
  useEffect(() => {
    if (own) return undefined;
    const h = setTimeout(() => {
      drafts.set(me, id, text);
      setDraftSaved(!!text.trim());
    }, 500);
    return () => clearTimeout(h);
  }, [text, me, id, own]);

  useEffect(() => {
    setCount(PAGE);
  }, [view]);

  const act = useWallActions({ id, wall, listRef, setList, reload: load });
  const all = useMemo(() => applyView(list, view, act.savedIds), [list, view, act.savedIds]);
  const marks = useMemo(() => new Set(list.map((c) => ymd(c.createdAt))), [list]);
  const more = useCallback(() => setCount((n) => n + PAGE), []);
  const refresh = useCallback(() => load(true), [load]);
  const setM = useCallback((k, v) => setModal((m) => ({ ...m, [k]: v })), []);
  const onReply = useCallback((c) => setM('reply', c), [setM]);
  const onReport = useCallback((type, c) => setM('report', { type, targetId: type === 'reply' ? c.reply.id : c.id, wallId: id }), [setM, id]);
  const pending = queued
    .filter((q) => q.wallId === id)
    .map((q) => ({ id: q.tempId, text: q.text, createdAt: q.createdAt, pending: true, pinned: false, reply: null }));
  const replied = list.filter((c) => c.reply).length;

  const post = async () => {
    const body = text.trim();
    if (!body) return;
    setPosting(true);
    try {
      await send(id, body, {
        onUndo: (txt) => {
          drafts.set(me, id, txt);
          setText(txt);
        },
      });
      setText('');
      drafts.set(me, id, '');
      setDraftSaved(false);
    } catch (e) {
      toast.error(tErr(e));
    }
    setPosting(false);
  };

  if (phase === 'loading') return <WallSkeleton />;
  if (phase !== 'ready') {
    return (
      <div className="page stack" style={{ '--gap': 'var(--s-5)' }}>
        <Back />
        {phase === 'missing' ? (
          <EmptyState
            icon={Inbox}
            title={t('app.wall.missingTitle')}
            body={t('app.wall.missingBody')}
            action={
              <Button variant="soft" onClick={() => nav('/search')}>
                {t('app.wall.goSearch')}
              </Button>
            }
          />
        ) : (
          <ErrorState
            message={tErr(err)}
            onRetry={() => {
              setPhase('loading');
              load(true);
            }}
          />
        )}
      </div>
    );
  }

  const shown = all.slice(0, count);
  return (
    <PullToRefresh onRefresh={refresh}>
      <div className="page stack" style={{ '--gap': 'var(--s-5)' }}>
        <div className="row between">
          <Back />
          {!own && (
            <div className="row" style={{ '--gap': 'var(--s-2)' }}>
              <button type="button" className="icon-btn" aria-label={t('app.report.user')} onClick={() => setM('report', { type: 'user', targetId: id, wallId: id })}>
                <Flag size={18} />
              </button>
              <button type="button" className={`icon-btn ${act.isBlocked ? 'icon-btn--on' : ''}`} aria-label={t(act.isBlocked ? 'app.block.undo' : 'app.block.do')} onClick={act.toggleBlock}>
                <UserX size={18} />
              </button>
            </div>
          )}
        </div>
        <WallHeader u={wall} own={own} onCopy={act.copyId} onShare={() => setM('share', true)} />
        {act.isBlocked ? (
          <EmptyState
            icon={Ban}
            title={t('app.block.hiddenTitle')}
            body={t('app.block.hiddenBody')}
            action={
              <Button variant="soft" onClick={act.toggleBlock}>
                {t('app.block.undo')}
              </Button>
            }
          />
        ) : (
          <>
            <WallStats total={list.length} replied={replied} />
            {own && restricted && (
              <div className="banner" role="note">
                <Lock size={16} />
                <span>{t('app.notice.ownOk')}</span>
              </div>
            )}
            {!own && (
              <section className="card stack anim-up" style={{ '--gap': 'var(--s-3)' }}>
                <h3>{t('app.compose.title', { name: wall.username })}</h3>
                <Composer
                  value={text}
                  onChange={setText}
                  onSubmit={post}
                  busy={posting}
                  disabled={restricted}
                  notice={restricted ? t(user.status === 'freeze' ? 'app.notice.frozen' : 'app.notice.shadow') : ''}
                  hint={draftSaved ? t('app.draftSaved') : t('app.compose.anon')}
                />
              </section>
            )}
            <WallToolbar view={view} onChange={setView} onPickDate={() => setM('dp', true)} />
            {pending.map((c) => (
              <ConfessionCard key={c.id} c={c} />
            ))}
            {shown.length ? (
              <div className="stack anim-fade" style={{ '--gap': 'var(--s-4)' }}>
                {shown.map((c, i) => (
                  <ConfessionCard
                    key={c.id}
                    c={c}
                    isOwner={own}
                    isSaved={act.savedIds.has(c.id)}
                    onReply={onReply}
                    onPin={act.onPin}
                    onDelete={act.onDelete}
                    onReport={onReport}
                    onSave={act.onSave}
                    onCopy={act.onCopy}
                    style={{ '--i': i % PAGE }}
                  />
                ))}
                {count < all.length ? (
                  <>
                    <Sentinel onHit={more} />
                    <Button variant="ghost" block onClick={more}>
                      {t('app.loadMore')}
                    </Button>
                  </>
                ) : all.length > PAGE ? (
                  <p className="small muted end-note">{t('app.end')}</p>
                ) : null}
              </div>
            ) : (
              <WallEmpty hasAny={list.length > 0} own={own} onReset={() => setView((v) => ({ ...v, filter: 'all', date: '' }))} onShare={() => setM('share', true)} />
            )}
          </>
        )}
      </div>
      <DatePicker open={modal.dp} value={view.date} marks={marks} onChange={(d) => setView((v) => ({ ...v, date: d }))} onClose={() => setM('dp', false)} />
      <ShareSheet open={modal.share} onClose={() => setM('share', false)} target={wall} />
      <ReportModal target={modal.report} onClose={() => setM('report', null)} />
      <ReplyModal target={modal.reply} onClose={() => setM('reply', null)} onSend={act.sendReply} />
    </PullToRefresh>
  );
}
