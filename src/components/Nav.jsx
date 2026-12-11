import { Link, useLocation } from 'react-router-dom';
import { Home, PenLine, ScrollText, Search, Settings } from 'lucide-react';
import { useSettings } from '../context/SettingsContext.jsx';
import { feedback } from '../utils/feedback.js';

const ITEMS = [
  { to: '/', icon: Home, key: 'nav.home' },
  { to: '/search', icon: Search, key: 'nav.search' },
  { to: '/write', icon: PenLine, key: 'nav.write' },
  { to: '/rules', icon: ScrollText, key: 'nav.rules' },
  { to: '/settings', icon: Settings, key: 'nav.settings' },
];

export default function BottomNav() {
  const { t } = useSettings();
  const { pathname } = useLocation();
  const idx = ITEMS.findIndex((i) => (i.to === '/' ? pathname === '/' : pathname.startsWith(i.to)));

  return (
    <nav className="bottom-nav" aria-label="main">
      <div className="bottom-nav__inner">
        <span className={`nav__ind ${idx < 0 ? 'nav__ind--off' : ''}`} style={{ '--idx': Math.max(idx, 0) }} aria-hidden="true" />
        {ITEMS.map((it, i) => {
          const Icon = it.icon;
          return (
            <Link key={it.to} to={it.to} className={`nav__item ${i === idx ? 'nav__item--on' : ''}`} aria-current={i === idx ? 'page' : undefined} onClick={() => feedback.tap()}>
              <Icon size={22} />
              <span>{t(it.key)}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
