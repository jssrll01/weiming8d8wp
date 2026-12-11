import { useNavigate } from 'react-router-dom';
import { ArrowLeft, ChevronRight, Copy, Share2, X } from 'lucide-react';
import { useSettings } from '../context/SettingsContext.jsx';
import { feedback } from '../utils/feedback.js';
import { CountUp } from './Anim.jsx';
import { ListSkeleton, Skeleton } from './Skeletons.jsx';

export function UserRow({ u, onOpen, onRemove, removeLabel, badge }) {
  const { t } = useSettings();
  return (
    <div className="urow">
      <button
        type="button"
        className="urow__main"
        onClick={() => {
          feedback.tap();
          onOpen(u);
        }}
      >
        <span className="grow urow__text">
          <span className="urow__name">
            {u.username}
            {badge && <span className="chip chip--static chip--tiny">{badge}</span>}
          </span>
          <span className="mono small muted">{u.weimingId}</span>
        </span>
        <ChevronRight size={18} className="muted" />
      </button>
      {onRemove && (
        <button type="button" className="icon-btn icon-btn--sm" aria-label={removeLabel || t('app.recent.remove')} onClick={() => onRemove(u)}>
          <X size={16} />
        </button>
      )}
    </div>
  );
}

export function RowSkeletons({ n = 3 }) {
  return (
    <div className="stack" style={{ '--gap': 'var(--s-2)' }} aria-busy="true">
      {Array.from({ length: n }, (_, i) => (
        <div key={i} className="urow">
          <div className="urow__main">
            <span className="grow stack" style={{ '--gap': 'var(--s-2)' }}>
              <Skeleton w="40%" h={14} />
              <Skeleton w="58%" h={11} />
            </span>
          </div>
        </div>
      ))}
    </div>
  );
}

export function WallHeader({ u, own, onCopy, onShare }) {
  const { t } = useSettings();
  return (
    <header className="wall-head anim-up">
      <span className="eyebrow">{own ? t('app.wall.mine') : t('app.wall.of')}</span>
      <h1 className="wall-head__name">{u.username}</h1>
      <div className="row" style={{ '--gap': 'var(--s-2)', flexWrap: 'wrap' }}>
        <button type="button" className="chip" onClick={onCopy} aria-label={t('app.copyId')}>
          <span className="mono">{u.weimingId}</span>
          <Copy size={14} />
        </button>
        <button type="button" className="chip" onClick={onShare}>
          <Share2 size={14} />
          {t('app.share.short')}
        </button>
      </div>
    </header>
  );
}

export function WallStats({ total, replied, loading = false }) {
  const { t } = useSettings();
  const items = [
    ['app.stat.total', total],
    ['app.stat.replied', replied],
    ['app.stat.unreplied', total - replied],
  ];
  return (
    <div className="stats">
      {items.map(([k, v]) => (
        <div className="stat" key={k}>
          {loading ? <Skeleton w={36} h={26} /> : <CountUp value={v} className="stat__n display" />}
          <span className="small muted">{t(k)}</span>
        </div>
      ))}
    </div>
  );
}

export function Back() {
  const { t } = useSettings();
  const nav = useNavigate();
  return (
    <button type="button" className="icon-btn" aria-label={t('common.back')} onClick={() => (window.history.length > 1 ? nav(-1) : nav('/'))}>
      <ArrowLeft size={20} />
    </button>
  );
}

export function WallSkeleton() {
  return (
    <div className="page stack" style={{ '--gap': 'var(--s-5)' }} aria-busy="true">
      <Skeleton w={44} h={44} r="var(--r-md)" />
      <Skeleton w="30%" h={12} />
      <Skeleton w="55%" h={32} />
      <Skeleton w="45%" h={36} r="var(--r-pill)" />
      <WallStats loading total={0} replied={0} />
      <ListSkeleton count={3} />
    </div>
  );
}
