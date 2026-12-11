import { useEffect } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { useSettings } from '../context/SettingsContext.jsx';
import { useToast } from '../components/Overlay.jsx';

export default function useAutoLogout() {
  const { user, logout } = useAuth();
  const { settings, t } = useSettings();
  const toast = useToast();
  const uid = user?.weimingId;
  const min = Number(settings.autoLogoutMin) || 0;

  useEffect(() => {
    if (!uid || !min) return undefined;
    let timer;
    const reset = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        logout();
        toast.info(t('autologout.toast'));
      }, min * 60000);
    };
    const evs = ['pointerdown', 'keydown', 'scroll', 'touchstart'];
    evs.forEach((e) => window.addEventListener(e, reset, { passive: true }));
    reset();
    return () => {
      clearTimeout(timer);
      evs.forEach((e) => window.removeEventListener(e, reset));
    };
  }, [uid, min, logout, toast, t]);
}
