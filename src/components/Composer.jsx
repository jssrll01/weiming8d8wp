import { useEffect, useRef, useState } from 'react';
import { Lock, Send } from 'lucide-react';
import { MAX_LEN } from '../api/sheets.js';
import { useSettings } from '../context/SettingsContext.jsx';
import { clip, glen } from '../utils/local.js';
import Button from './Button.jsx';
import { CounterRing } from './Confession.jsx';
import { Modal } from './Overlay.jsx';

export default function Composer({ value, onChange, onSubmit, busy, disabled, notice, placeholder, submitLabel, autoFocus, hint }) {
  const { t } = useSettings();
  const ref = useRef(null);
  const n = glen(value);
  const empty = !value.trim();
  const ph = placeholder || t('app.compose.ph');

  useEffect(() => {
    if (!autoFocus || disabled) return undefined;
    const id = setTimeout(() => ref.current?.focus(), 80);
    return () => clearTimeout(id);
  }, [autoFocus, disabled]);

  const submit = (e) => {
    e?.preventDefault();
    if (busy || disabled || empty || n > MAX_LEN) return;
    onSubmit();
  };

  return (
    <form className={`composer ${disabled ? 'composer--off' : ''}`} onSubmit={submit} noValidate>
      {notice && (
        <div className="banner" role="note">
          <Lock size={16} />
          <span>{notice}</span>
        </div>
      )}
      <textarea
        ref={ref}
        className="composer__ta"
        rows={4}
        value={value}
        disabled={disabled || busy}
        placeholder={ph}
        aria-label={ph}
        onChange={(e) => onChange(clip(e.target.value, MAX_LEN))}
        onKeyDown={(e) => {
          if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') submit(e);
        }}
      />
      <div className="row between composer__bar">
        <div className="row" style={{ '--gap': 'var(--s-2)' }}>
          <CounterRing count={n} />
          {hint && <span className="small muted">{hint}</span>}
        </div>
        <Button type="submit" icon={Send} loading={busy} disabled={disabled || empty}>
          {submitLabel || t('app.compose.send')}
        </Button>
      </div>
    </form>
  );
}

export function ReplyModal({ target, onClose, onSend }) {
  const { t } = useSettings();
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [last, setLast] = useState(null);

  useEffect(() => {
    if (target) {
      setLast(target);
      setText('');
      setBusy(false);
    }
  }, [target]);

  const c = target || last;
  const send = async () => {
    setBusy(true);
    const ok = await onSend(c, text.trim());
    setBusy(false);
    if (ok) onClose();
  };

  return (
    <Modal open={!!target} onClose={() => !busy && onClose()} title={t('app.reply.title')}>
      {c && (
        <div className="stack" style={{ '--gap': 'var(--s-3)' }}>
          <blockquote className="quote">{c.text}</blockquote>
          <p className="small muted">{t('app.reply.once')}</p>
          <Composer value={text} onChange={setText} onSubmit={send} busy={busy} autoFocus placeholder={t('app.reply.ph')} submitLabel={t('app.reply')} />
        </div>
      )}
    </Modal>
  );
}
