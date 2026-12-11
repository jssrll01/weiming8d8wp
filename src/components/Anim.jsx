import { useEffect, useRef, useState } from 'react';
import { useSettings } from '../context/SettingsContext.jsx';

export function useReducedMotion() {
  const { settings } = useSettings();
  const [sys, setSys] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const fn = (e) => setSys(e.matches);
    mq.addEventListener('change', fn);
    return () => mq.removeEventListener('change', fn);
  }, []);
  return settings.reducedMotion || sys;
}

export function Typewriter({ text, speed = 45, delay = 0, className = '', onDone }) {
  const reduced = useReducedMotion();
  const [n, setN] = useState(reduced ? text.length : 0);

  useEffect(() => {
    if (reduced) {
      setN(text.length);
      return undefined;
    }
    setN(0);
    let i = 0;
    let iv;
    const st = setTimeout(() => {
      iv = setInterval(() => {
        i += 1;
        setN(i);
        if (i >= text.length) {
          clearInterval(iv);
          onDone?.();
        }
      }, speed);
    }, delay);
    return () => {
      clearTimeout(st);
      clearInterval(iv);
    };
  }, [text, reduced, speed, delay]); // eslint-disable-line

  return (
    <span className={className} aria-label={text}>
      <span aria-hidden="true">{text.slice(0, n)}</span>
      {n < text.length && <i className="caret" aria-hidden="true" />}
    </span>
  );
}

export function CountUp({ value, duration = 900, format = (n) => String(Math.round(n)), className = '' }) {
  const reduced = useReducedMotion();
  const [v, setV] = useState(reduced ? value : 0);
  const from = useRef(reduced ? value : 0);

  useEffect(() => {
    if (reduced) {
      setV(value);
      from.current = value;
      return undefined;
    }
    let raf;
    const start = performance.now();
    const a = from.current;
    const tick = (now) => {
      const p = Math.min(1, (now - start) / duration);
      const e = 1 - Math.pow(1 - p, 3);
      const cur = a + (value - a) * e;
      from.current = cur;
      setV(cur);
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, duration, reduced]);

  return <span className={`mono ${className}`}>{format(v)}</span>;
}
