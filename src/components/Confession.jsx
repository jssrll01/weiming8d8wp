import { memo } from 'react';
import { Bookmark, BookmarkCheck, CloudOff, Copy, CornerDownRight, Flag, Loader2, Pin, PinOff, Reply, Trash2 } from 'lucide-react';
import { MAX_LEN } from '../api/sheets.js';
import { useSettings } from '../context/SettingsContext.jsx';
import useOnline from '../hooks/useOnline.js';
import { ANON } from '../utils/id.js';

export function CounterRing({ count, max = MAX_LEN }) {
  const { t } = useSettings();
  const r = 10;
  const c = 2 * Math.PI * r;
  const left = max - count;
  const p = Math.min(1, count / max);
  const tone = left <= 0 ? 'ring--full' : left <= 20 ? 'ring--warn' : '';
  return (
    <span className={`ring ${tone}`} role="status" aria-label={t('app.charsLeft', { n: Math.max(0, left) })}>
      <svg width="28" height="28" viewBox="0 0 28 28" aria-hidden="true">
        <circle cx="14" cy="14" r={r} className="ring__bg" />
        <circle cx="14" cy="14" r={r} className="ring__fg" strokeDasharray={c} strokeDashoffset={c * (1 - p)} transform="rotate(-90 14 14)" />
      </svg>
      <span className="ring__n mono">{left <= 20 ? Math.max(0, left) : `${count}/${max}`}</span>
    </span>
  );
}

function Act({ icon: Icon, label, onClick, on, tone }) {
  return (
    <button type="button" className={`act ${tone ? `act--${tone}` : ''}`} aria-label={label} title={label} aria-pressed={on} onClick={onClick}>
      <Icon size={17} />
    </button>
  );
}

export const ConfessionCard = memo(function ConfessionCard({ c, isOwner, isSaved, onReply, onPin, onDelete, onReport, onSave, onCopy, style }) {
  const { t, rel, fmtDateTime } = useSettings();
  const online = useOnline();
  return (
    <article className={`card cf ${c.pinned ? 'cf--pinned' : ''} ${c.pending ? 'cf--pending' : ''}`} style={style}>
      <header className="row between">
        <div className="cf__who">
          <span className="cf__name">{ANON.username}</span>
          <span className="small muted mono">{ANON.weimingId}</span>
        </div>
        <div className="row" style={{ '--gap': 'var(--s-2)' }}>
          {c.pinned && (
            <span className="chip chip--static chip--accent">
              <Pin size={12} />
              {t('app.pinned')}
            </span>
          )}
          <time className="small muted" dateTime={new Date(c.createdAt).toISOString()} title={fmtDateTime(c.createdAt)}>
            {rel(c.createdAt)}
          </time>
        </div>
      </header>
      <p className="cf__text">{c.text}</p>
      {c.reply && (
        <div className="cf__reply">
          <div className="row between">
            <span className="row small cf__rlabel">
              <CornerDownRight size={14} />
              {t('app.ownerReply')} · {rel(c.reply.createdAt)}
            </span>
            {!isOwner && onReport && <Act icon={Flag} label={t('app.report.reply')} onClick={() => onReport('reply', c)} />}
          </div>
          <p>{c.reply.text}</p>
        </div>
      )}
      {c.pending ? (
        <p className="row small muted cf__pend">
          {online ? <Loader2 size={14} className="anim-spin" /> : <CloudOff size={14} />}
          {online ? t('app.sending') : t('app.queued')}
        </p>
      ) : (
        <footer className="cf__actions">
          {isOwner && !c.reply && onReply && (
            <button type="button" className="act act--text" onClick={() => onReply(c)}>
              <Reply size={16} />
              <span>{t('app.reply')}</span>
            </button>
          )}
          {onSave && <Act icon={isSaved ? BookmarkCheck : Bookmark} label={isSaved ? t('app.unsave') : t('app.save')} on={!!isSaved} tone={isSaved ? 'on' : ''} onClick={() => onSave(c)} />}
          {onCopy && <Act icon={Copy} label={t('common.copy')} onClick={() => onCopy(c)} />}
          <span className="grow" />
          {isOwner && onPin && <Act icon={c.pinned ? PinOff : Pin} label={c.pinned ? t('app.unpin') : t('app.pin')} onClick={() => onPin(c)} />}
          {isOwner && onDelete && <Act icon={Trash2} label={t('common.delete')} onClick={() => onDelete(c)} />}
          {onReport && <Act icon={Flag} label={t('app.report.confession')} onClick={() => onReport('confession', c)} />}
        </footer>
      )}
    </article>
  );
});
