import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, CloudOff, Copy, Inbox, PenLine, Search, Share2 } from 'lucide-react';
import { db } from '../api/sheets.js';
import { Seal } from '../components/Brand.jsx';
import Button from '../components/Button.jsx';
import Lanterns from '../components/Lanterns.jsx';
import Onboarding, { onboarding } from '../components/Onboarding.jsx';
import { useToast } from '../components/Overlay.jsx';
import { PullToRefresh } from '../components/Scroll.jsx';
import ShareSheet from '../components/ShareSheet.jsx';
import { Skeleton } from '../components/Skeletons.jsx';
import { ErrorState } from '../components/States.jsx';
import { UserRow, WallStats } from '../components/UserRow.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useSettings } from '../context/SettingsContext.jsx';
import useOutbox from '../hooks/useOutbox.js';
import { copyText } from '../utils/clipboard.js';
import { feedback } from '../utils/feedback.js';
import { recent } from '../utils/local.js';

const greet = (h) => (h < 5 ? 'night' : h < 11 ? 'morning' : h < 14 ? 'noon' : h < 18 ? 'afternoon' : h < 23 ? 'evening' : 'night');

export default function Home() {
  const { user } = useAuth();
  const { t, tErr, rel } = useSettings();
  const toast = useToast();
  const nav = useNavigate();
  const me = user.weimingId;
  const { items: pending } = useOutbox();
  const [list, setList] = useState(null);
  const [err, setErr] = useState(null);
  const [share, setShare] = useState(false);
  const [onb, setOnb] = useState(() => !onboarding.seen(me));
  const [lantern, setLantern] = useState(false);
  const [recents, setRecents] = useState(() => recent.list(me));
  const taps = useRef({ n: 0, at: 0 });

  const load = useCallback(
    async (force = false) => {
      setErr(null);
      try {
        setList(await db.listConfessions(me, { force }));
      } catch (e) {
        setErr(e);
      }
    },
    [me]
  );
  useEffect(() => {
    load();
  }, [load]);

  const refresh = useCallback(() => load(true), [load]);
  const closeLantern = useCallback(() => setLantern(false), []);
  const tapSeal = () => {
    const now = Date.now();
    const s = taps.current;
    s.n = now - s.at < 1200 ? s.n + 1 : 1;
    s.at = now;
    feedback.tap();
    if (s.n >= 5) {
      s.n = 0;
      setLantern(true);
    }
  };
  const closeOnb = () => {
    onboarding.done(me);
    setOnb(false);
  };
  const copyId = async () => ((await copyText(me)) ? toast.success(t('toast.idCopied')) : toast.error(t('auth.copyFailed')));
  const removeRecent = (u) => {
    recent.remove(me, u.weimingId);
    setRecents(recent.list(me));
  };

  const replied = list ? list.filter((c) => c.reply).length : 0;
  const awaiting = list ? list.filter((c) => !c.reply).slice(0, 2) : [];
  const actions = [
    { k: 'app.qa.wall', icon: Inbox, go: () => nav(`/u/${me}`) },
    { k: 'app.qa.search', icon: Search, go: () => nav('/search') },
    { k: 'app.qa.write', icon: PenLine, go: () => nav('/write') },
    { k: 'app.qa.share', icon: Share2, go: () => setShare(true) },
  ];

  return (
    <PullToRefresh onRefresh={refresh}>
      <div className="page stack" style={{ '--gap': 'var(--s-6)' }}>
        <header className="home-hero row between">
          <div className="stack" style={{ '--gap': 'var(--s-1)' }}>
            <span className="eyebrow">{t(`app.greet.${greet(new Date().getHours())}`)}</span>
            <h1>{user.username}</h1>
            <button type="button" className="chip" onClick={copyId} aria-label={t('app.copyId')} style={{ alignSelf: 'flex-start' }}>
              <span className="mono">{me}</span>
              <Copy size={14} />
            </button>
          </div>
          <button type="button" className="seal-btn" onClick={tapSeal} aria-label={t('app.name')}>
            <Seal size={56} />
          </button>
        </header>

        {pending.length > 0 && (
          <div className="banner" role="status">
            <CloudOff size={16} />
            <span>{t('app.queue.count', { n: pending.length })}</span>
          </div>
        )}

        <section className="card stack anim-up">
          <div className="row between">
            <h2>{t('app.home.myWall')}</h2>
            <Button variant="plain" icon={ArrowRight} onClick={() => nav(`/u/${me}`)}>
              {t('app.home.open')}
            </Button>
          </div>
          {err ? (
            <ErrorState message={tErr(err)} onRetry={refresh} />
          ) : (
            <>
              <WallStats total={list?.length || 0} replied={replied} loading={!list} />
              {!list ? (
                <div className="stack" style={{ '--gap': 'var(--s-2)' }}>
                  <Skeleton h={14} />
                  <Skeleton w="70%" h={14} />
                </div>
              ) : awaiting.length ? (
                <div className="stack" style={{ '--gap': 'var(--s-2)' }}>
                  <span className="small muted">{t('app.home.awaiting')}</span>
                  {awaiting.map((c) => (
                    <button key={c.id} type="button" className="peek" onClick={() => nav(`/u/${me}`)}>
                      <span className="peek__text">{c.text}</span>
                      <span className="small muted">{rel(c.createdAt)}</span>
                    </button>
                  ))}
                </div>
              ) : (
                <p className="small muted">{list.length ? t('app.home.allReplied') : t('app.home.emptyWall')}</p>
              )}
            </>
          )}
        </section>

        <section className="stack">
          <h3 className="section-title">{t('app.home.quick')}</h3>
          <div className="qa stagger">
            {actions.map((a) => {
              const I = a.icon;
              return (
                <button
                  key={a.k}
                  type="button"
                  className="qa__btn"
                  onClick={() => {
                    feedback.tap();
                    a.go();
                  }}
                >
                  <I size={22} />
                  <span>{t(a.k)}</span>
                </button>
              );
            })}
          </div>
        </section>

        <section className="stack">
          <div className="row between">
            <h3 className="section-title">{t('app.recent.title')}</h3>
            {recents.length > 0 && (
              <Button
                variant="plain"
                onClick={() => {
                  recent.clear(me);
                  setRecents([]);
                }}
              >
                {t('app.recent.clear')}
              </Button>
            )}
          </div>
          {recents.length ? (
            <div className="stack stagger" style={{ '--gap': 'var(--s-2)' }}>
              {recents.slice(0, 5).map((u) => (
                <UserRow key={u.weimingId} u={u} onOpen={() => nav(`/u/${u.weimingId}`)} onRemove={removeRecent} />
              ))}
            </div>
          ) : (
            <p className="small muted">{t('app.recent.empty')}</p>
          )}
        </section>
      </div>
      <ShareSheet open={share} onClose={() => setShare(false)} target={user} />
      <Onboarding open={onb} onClose={closeOnb} />
      <Lanterns open={lantern} onClose={closeLantern} />
    </PullToRefresh>
  );
}
