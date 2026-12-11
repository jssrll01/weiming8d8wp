import { useEffect, useRef, useState } from 'react';
import { RotateCw } from 'lucide-react';
import { useSettings } from '../context/SettingsContext.jsx';
import { feedback } from '../utils/feedback.js';

const TRIGGER = 64;

export function PullToRefresh({ onRefresh, children }) {
  const { t } = useSettings();
  const [pull, setPull] = useState(0);
  const [busy, setBusy] = useState(false);
  const st = useRef({ y: null, v: 0, busy: false });
  const fn = useRef(onRefresh);

  useEffect(() => {
    fn.current = onRefresh;
  }, [onRefresh]);

  useEffect(() => {
    const s = st.current;
    const down = (e) => {
      if (window.scrollY > 2 || s.busy || e.touches.length > 1) return;
      s.y = e.touches[0].clientY;
    };
    const move = (e) => {
      if (s.y == null) return;
      const d = e.touches[0].clientY - s.y;
      s.v = d > 0 ? Math.min(110, d * 0.45) : 0;
      setPull(s.v);
    };
    const up = async () => {
      if (s.y == null) return;
      s.y = null;
      const hit = s.v >= TRIGGER;
      s.v = 0;
      setPull(0);
      if (!hit) return;
      feedback.tap();
      s.busy = true;
      setBusy(true);
      try {
        await fn.current?.();
      } catch {
        // the page shows its own error state
      } finally {
        s.busy = false;
        setBusy(false);
      }
    };
    window.addEventListener('touchstart', down, { passive: true });
    window.addEventListener('touchmove', move, { passive: true });
    window.addEventListener('touchend', up);
    window.addEventListener('touchcancel', up);
    return () => {
      window.removeEventListener('touchstart', down);
      window.removeEventListener('touchmove', move);
      window.removeEventListener('touchend', up);
      window.removeEventListener('touchcancel', up);
    };
  }, []);

  const y = busy ? TRIGGER : pull;
  return (
    <>
      <div
        className={`ptr ${pull > 0 && !busy ? 'ptr--drag' : ''} ${pull >= TRIGGER ? 'ptr--ready' : ''}`}
        style={{ transform: `translate3d(-50%, ${y}px, 0)`, opacity: busy ? 1 : Math.min(1, pull / TRIGGER) }}
        role="status"
        aria-label={busy ? t('common.loading') : t('app.pull')}
      >
        <RotateCw size={18} className={busy ? 'anim-spin' : ''} style={busy ? undefined : { transform: `rotate(${pull * 3}deg)` }} />
      </div>
      {children}
    </>
  );
}

export function Sentinel({ onHit, disabled = false }) {
  const ref = useRef(null);
  const fn = useRef(onHit);

  useEffect(() => {
    fn.current = onHit;
  }, [onHit]);

  useEffect(() => {
    const el = ref.current;
    if (!el || disabled || typeof IntersectionObserver === 'undefined') return undefined;
    const io = new IntersectionObserver((es) => {
      if (es[0].isIntersecting) fn.current?.();
    }, { rootMargin: '400px 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, [disabled]);

  return <div ref={ref} className="sentinel" aria-hidden="true" />;
}
