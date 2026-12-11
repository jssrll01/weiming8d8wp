import { Ban, LogOut } from 'lucide-react';
import Button from '../components/Button.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useSettings } from '../context/SettingsContext.jsx';

export default function Banned() {
  const { t } = useSettings();
  const { user, logout } = useAuth();
  return (
    <div className="banned">
      <div className="state page-enter" role="alertdialog" aria-modal="true" aria-labelledby="banned-title" style={{ maxWidth: 420, gap: 'var(--s-4)' }}>
        <span className="state__icon" style={{ width: 84, height: 84 }}>
          <Ban size={40} />
        </span>
        <h1 id="banned-title">{t('banned.title')}</h1>
        <p>{t('banned.body')}</p>
        {user?.weimingId && (
          <div className="stack center" style={{ '--gap': 'var(--s-1)' }}>
            <span className="small muted">{t('banned.id')}</span>
            <span className="mono display">{user.weimingId}</span>
          </div>
        )}
        <Button block variant="ghost" icon={LogOut} onClick={logout}>
          {t('banned.logout')}
        </Button>
      </div>
    </div>
  );
}
