import { Link } from 'react-router-dom';
import { Compass } from 'lucide-react';
import { CountUp } from '../components/Anim.jsx';
import Button from '../components/Button.jsx';
import { useSettings } from '../context/SettingsContext.jsx';

export default function NotFound() {
  const { t } = useSettings();
  return (
    <div className="page page--bare" style={{ display: 'grid', minHeight: '100dvh', alignContent: 'center' }}>
      <div className="state" style={{ gap: 'var(--s-4)' }}>
        <span className="state__icon">
          <Compass size={30} />
        </span>
        <CountUp value={404} className="display" format={(n) => String(Math.round(n))} />
        <h2>{t('notfound.title')}</h2>
        <p>{t('notfound.body')}</p>
        <Link to="/">
          <Button>{t('notfound.home')}</Button>
        </Link>
      </div>
    </div>
  );
}
