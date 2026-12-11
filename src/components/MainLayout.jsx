import { Suspense, useEffect, useRef, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { ArrowUp, WifiOff } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useSettings } from '../context/SettingsContext.jsx';
import useOnline from '../hooks/useOnline.js';
import BottomNav from './Nav.jsx';
import { PageSkeleton } from './Skeletons.jsx';
import { useToast } from './Overlay.jsx';

export default function MainLayout() {
  const { user } = useAuth();
  const { t } = useSettings();
  const toast = useToast();
  const online = useOnline();
  const { pathname } = useLocation();
  const [top, setTop] = useState(false);
  const first = useRef(true);

  useEffect(() => {
    const onScroll = () => setTop(window.scrollY > 420);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (online) toast.info(t('toast.online'));
    else toast.info(t('toast.offline'));
  }, [online]); // eslint-disable-line

  return (
    <>
      {!online && (
        <div className="offline-banner" role="status">
          <WifiOff size={14} />
          <span>{t('offline.banner')}</span>
        </div>
      )}
      <main key={pathname} className="route page-enter">
        <Suspense fallback={<PageSkeleton />}>
          <Outlet />
        </Suspense>
      </main>
      {user && <BottomNav />}
      {user && (
        <button
          type="button"
          className={`to-top ${top ? 'to-top--on' : ''}`}
          aria-label={t('ui.backTop')}
          tabIndex={top ? 0 : -1}
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        >
          <ArrowUp size={20} />
        </button>
      )}
    </>
  );
}
