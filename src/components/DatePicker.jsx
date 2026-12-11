import { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useSettings } from '../context/SettingsContext.jsx';
import { feedback } from '../utils/feedback.js';
import { ymd } from '../utils/local.js';
import Button from './Button.jsx';
import { Modal } from './Overlay.jsx';

const parse = (s) => {
  const [y, m, d] = String(s).split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
};
const monthOf = (value) => {
  const d = value ? parse(value) : new Date();
  return new Date(d.getFullYear(), d.getMonth(), 1);
};

export default function DatePicker({ open, value, onChange, onClose, marks }) {
  const { t, lang } = useSettings();
  const loc = lang === 'en' ? 'en-US' : 'zh-CN';
  const first = lang === 'en' ? 0 : 1;
  const [view, setView] = useState(() => monthOf(value));

  useEffect(() => {
    if (open) setView(monthOf(value));
  }, [open, value]);

  const title = useMemo(() => new Intl.DateTimeFormat(loc, { year: 'numeric', month: 'long' }).format(view), [loc, view]);
  const week = useMemo(() => {
    const f = new Intl.DateTimeFormat(loc, { weekday: 'short' });
    return Array.from({ length: 7 }, (_, i) => f.format(new Date(2024, 0, 7 + ((i + first) % 7))));
  }, [loc, first]);

  const offset = (view.getDay() - first + 7) % 7;
  const days = new Date(view.getFullYear(), view.getMonth() + 1, 0).getDate();
  const today = ymd(Date.now());
  const nextOff = ymd(new Date(view.getFullYear(), view.getMonth() + 1, 1)) > today;
  const move = (n) => {
    feedback.tap();
    setView((v) => new Date(v.getFullYear(), v.getMonth() + n, 1));
  };
  const pick = (d) => {
    feedback.tap();
    onChange(d);
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={t('app.date.title')}
      footer={
        <div className="row" style={{ '--gap': 'var(--s-3)' }}>
          <Button variant="ghost" block onClick={() => pick('')}>
            {t('app.date.clear')}
          </Button>
          <Button block onClick={() => pick(today)}>
            {t('app.date.today')}
          </Button>
        </div>
      }
    >
      <div className="dp">
        <div className="row between">
          <button type="button" className="icon-btn icon-btn--sm" onClick={() => move(-1)} aria-label={t('app.date.prev')}>
            <ChevronLeft size={20} />
          </button>
          <strong className="display" aria-live="polite">
            {title}
          </strong>
          <button type="button" className="icon-btn icon-btn--sm" onClick={() => move(1)} disabled={nextOff} aria-label={t('app.date.next')}>
            <ChevronRight size={20} />
          </button>
        </div>
        <div className="dp__grid dp__week">
          {week.map((w, i) => (
            <span key={i}>{w}</span>
          ))}
        </div>
        <div className="dp__grid dp__days" key={title}>
          {Array.from({ length: offset }, (_, i) => (
            <span key={`e${i}`} />
          ))}
          {Array.from({ length: days }, (_, i) => {
            const id = ymd(new Date(view.getFullYear(), view.getMonth(), i + 1));
            return (
              <button
                key={id}
                type="button"
                disabled={id > today}
                aria-pressed={id === value}
                className={`dp__day ${id === value ? 'dp__day--on' : ''} ${id === today ? 'dp__day--today' : ''}`}
                onClick={() => pick(id)}
              >
                {i + 1}
                {marks?.has(id) && <i className="dp__dot" />}
              </button>
            );
          })}
        </div>
      </div>
    </Modal>
  );
}
