import { useEffect, useState } from 'react';
import { AlertCircle, Flag } from 'lucide-react';
import { db } from '../api/sheets.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useSettings } from '../context/SettingsContext.jsx';
import { feedback } from '../utils/feedback.js';
import { clip, glen } from '../utils/local.js';
import Button from './Button.jsx';
import { Select } from './Field.jsx';
import { Modal, useToast } from './Overlay.jsx';

export const REASONS = ['spam', 'harass', 'hate', 'privacy', 'sexual', 'scam', 'selfharm', 'impersonation', 'illegal', 'other'];
const MAX_DETAILS = 300;

export default function ReportModal({ target, onClose }) {
  const { t, tErr } = useSettings();
  const { user, guardWrite } = useAuth();
  const toast = useToast();
  const [reason, setReason] = useState('');
  const [details, setDetails] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [last, setLast] = useState(null);

  useEffect(() => {
    if (target) {
      setLast(target);
      setReason('');
      setDetails('');
      setErr('');
      setBusy(false);
    }
  }, [target]);

  const tg = target || last;
  const fail = (msg) => {
    setErr(msg);
    feedback.error();
  };

  const submit = async () => {
    if (!reason) return fail(t('app.report.pick'));
    if (reason === 'other' && !details.trim()) return fail(t('app.report.needDetails'));
    setBusy(true);
    setErr('');
    try {
      await guardWrite({});
      await db.addReport({ type: tg.type, targetId: tg.targetId, wallId: tg.wallId || '', reason, details: details.trim(), reporterId: user.weimingId });
      toast.success(t('app.report.sent'));
      onClose();
    } catch (e) {
      if (e.code === 'duplicateReport') {
        toast.info(t('err.duplicateReport'));
        onClose();
      } else setErr(tErr(e));
    }
    setBusy(false);
  };

  const titleKey = tg?.type === 'user' ? 'app.report.user' : tg?.type === 'reply' ? 'app.report.reply' : 'app.report.confession';

  return (
    <Modal
      open={!!target}
      onClose={() => !busy && onClose()}
      title={t(titleKey)}
      footer={
        <div className="row" style={{ '--gap': 'var(--s-3)' }}>
          <Button variant="ghost" block onClick={onClose} disabled={busy}>
            {t('common.cancel')}
          </Button>
          <Button variant="danger" block icon={Flag} loading={busy} onClick={submit}>
            {t('app.report.submit')}
          </Button>
        </div>
      }
    >
      <div className="stack">
        <p className="small">{t('app.report.intro')}</p>
        <Select
          label={t('app.report.reason')}
          value={reason}
          placeholder={t('app.report.pick')}
          onChange={(v) => {
            setReason(v);
            setErr('');
          }}
          options={REASONS.map((r) => ({ value: r, label: t(`app.reason.${r}`) }))}
        />
        <label className="field">
          <span className="field__label">
            {t('app.report.details')} {reason === 'other' ? '' : `(${t('common.optional')})`}
          </span>
          <textarea className="composer__ta" rows={3} value={details} placeholder={t('app.report.detailsPh')} onChange={(e) => setDetails(clip(e.target.value, MAX_DETAILS))} />
          <span className="field__hint mono">
            {glen(details)}/{MAX_DETAILS}
          </span>
        </label>
        {err && (
          <p className="field__error" role="alert">
            <AlertCircle size={14} />
            <span>{err}</span>
          </p>
        )}
      </div>
    </Modal>
  );
}
