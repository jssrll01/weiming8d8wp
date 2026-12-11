import { Check, Inbox, RotateCw, TriangleAlert, WifiOff } from 'lucide-react';
import { useSettings } from '../context/SettingsContext.jsx';
import useOnline from '../hooks/useOnline.js';
import Button from './Button.jsx';

export function EmptyState({ icon: Icon = Inbox, title, body, action }) {
  const { t } = useSettings();
  return (
    <div className="state anim-up">
      <span className="state__icon">
        <Icon size={28} />
      </span>
      <h3>{title || t('state.emptyTitle')}</h3>
      <p>{body || t('state.emptyBody')}</p>
      {action}
    </div>
  );
}

export function ErrorState({ message, onRetry }) {
  const { t } = useSettings();
  const online = useOnline();
  const Icon = online ? TriangleAlert : WifiOff;
  return (
    <div className="state anim-up" role="alert">
      <span className="state__icon">
        <Icon size={28} />
      </span>
      <h3>{online ? t('state.errorTitle') : t('state.offlineTitle')}</h3>
      <p>{message || (online ? t('state.errorBody') : t('state.offlineBody'))}</p>
      {onRetry && (
        <Button variant="soft" icon={RotateCw} onClick={onRetry}>
          {t('common.retry')}
        </Button>
      )}
    </div>
  );
}

export function SuccessMark() {
  return (
    <span className="success-mark" aria-hidden="true">
      <Check size={32} strokeWidth={3} />
    </span>
  );
}
