import { ArrowDownUp, CalendarDays, Inbox, Share2, X } from 'lucide-react';
import { useSettings } from '../context/SettingsContext.jsx';
import { feedback } from '../utils/feedback.js';
import { ymd } from '../utils/local.js';
import Button from './Button.jsx';
import { Select } from './Field.jsx';
import { EmptyState } from './States.jsx';

const SORTS = ['newest', 'oldest', 'replied', 'unreplied'];
const FILTERS = ['all', 'replied', 'unreplied', 'saved'];
const BY = {
  newest: (a, b) => b.createdAt - a.createdAt,
  oldest: (a, b) => a.createdAt - b.createdAt,
  replied: (a, b) => !!b.reply - !!a.reply || b.createdAt - a.createdAt,
  unreplied: (a, b) => !!a.reply - !!b.reply || b.createdAt - a.createdAt,
};

// pinned always first, then the chosen sort
export function applyView(list, { sort, filter, date }, savedIds) {
  let l = list;
  if (filter === 'replied') l = l.filter((c) => c.reply);
  else if (filter === 'unreplied') l = l.filter((c) => !c.reply);
  else if (filter === 'saved') l = l.filter((c) => savedIds.has(c.id));
  if (date) l = l.filter((c) => ymd(c.createdAt) === date);
  return [...l].sort((a, b) => !!b.pinned - !!a.pinned || (BY[sort] || BY.newest)(a, b));
}

const toTs = (d) => {
  const [y, m, day] = d.split('-').map(Number);
  return new Date(y, m - 1, day).getTime();
};

export default function WallToolbar({ view, onChange, onPickDate }) {
  const { t, fmtDate } = useSettings();
  const set = (k, v) => onChange({ ...view, [k]: v });
  return (
    <div className="toolbar stack" style={{ '--gap': 'var(--s-3)' }}>
      <div className="row" style={{ '--gap': 'var(--s-2)' }}>
        <div className="grow">
          <Select icon={ArrowDownUp} value={view.sort} onChange={(v) => set('sort', v)} options={SORTS.map((s) => ({ value: s, label: t(`app.sort.${s}`) }))} />
        </div>
        <button type="button" className={`icon-btn ${view.date ? 'icon-btn--on' : ''}`} aria-label={t('app.date.title')} onClick={onPickDate}>
          <CalendarDays size={20} />
        </button>
      </div>
      <div className="chips" role="tablist" aria-label={t('app.filter.label')}>
        {FILTERS.map((f) => (
          <button
            key={f}
            type="button"
            role="tab"
            aria-selected={view.filter === f}
            className={`chip ${view.filter === f ? 'chip--on' : ''}`}
            onClick={() => {
              feedback.tap();
              set('filter', f);
            }}
          >
            {t(`app.filter.${f}`)}
          </button>
        ))}
        {view.date && (
          <button type="button" className="chip chip--on" aria-label={t('app.date.clear')} onClick={() => set('date', '')}>
            <CalendarDays size={14} />
            {fmtDate(toTs(view.date))}
            <X size={14} />
          </button>
        )}
      </div>
    </div>
  );
}

export function WallEmpty({ hasAny, own, onReset, onShare }) {
  const { t } = useSettings();
  const k = hasAny ? 'noMatch' : own ? 'emptyOwn' : 'empty';
  const action = hasAny ? (
    <Button variant="soft" onClick={onReset}>
      {t('app.wall.reset')}
    </Button>
  ) : own ? (
    <Button variant="soft" icon={Share2} onClick={onShare}>
      {t('app.share.short')}
    </Button>
  ) : null;
  return <EmptyState icon={Inbox} title={t(`app.wall.${k}Title`)} body={t(`app.wall.${k}Body`)} action={action} />;
}
