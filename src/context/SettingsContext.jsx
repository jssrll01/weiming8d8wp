import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import zh from '../i18n/zh.js';
import en from '../i18n/en.js';
import { store } from '../utils/storage.js';
import { feedback } from '../utils/feedback.js';
import { formatDate, formatDateTime, relativeTime } from '../utils/time.js';

const DICTS = { zh, en };
const KEY = 'wei.settings';

export const DEFAULTS = {
  lang: 'zh',
  theme: 'auto',
  accent: 'vermilion',
  fontSize: 'm',
  reducedMotion: false,
  haptic: true,
  sound: false,
  layout: 'comfortable',
  cardStyle: 'paper',
  dateFormat: 'ymd',
  notifications: { replies: true, system: true },
  autoLogoutMin: 0,
};

const Ctx = createContext(null);

export function SettingsProvider({ children }) {
  const [settings, setSettings] = useState(() => ({ ...DEFAULTS, ...(store.get(KEY, {}) || {}) }));
  const [systemDark, setSystemDark] = useState(() => window.matchMedia('(prefers-color-scheme: dark)').matches);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const fn = (e) => setSystemDark(e.matches);
    mq.addEventListener('change', fn);
    return () => mq.removeEventListener('change', fn);
  }, []);

  const resolvedTheme = settings.theme === 'auto' ? (systemDark ? 'dark' : 'light') : settings.theme;

  useEffect(() => {
    const el = document.documentElement;
    el.lang = settings.lang === 'en' ? 'en' : 'zh-CN';
    el.dataset.theme = resolvedTheme;
    el.dataset.accent = settings.accent;
    el.dataset.fontsize = settings.fontSize;
    el.dataset.layout = settings.layout;
    el.dataset.card = settings.cardStyle;
    if (settings.reducedMotion) el.dataset.motion = 'reduced';
    else delete el.dataset.motion;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', resolvedTheme === 'dark' ? '#14110f' : '#f6f0e4');
    feedback.configure({ haptic: settings.haptic, sound: settings.sound });
    store.set(KEY, settings);
  }, [settings, resolvedTheme]);

  const set = useCallback((key, value) => setSettings((s) => ({ ...s, [key]: value })), []);
  const setMany = useCallback((patch) => setSettings((s) => ({ ...s, ...patch })), []);
  const reset = useCallback(() => setSettings({ ...DEFAULTS }), []);

  const dict = DICTS[settings.lang] || zh;
  const lang = settings.lang;

  const t = useCallback(
    (key, vars) => {
      let s = dict[key] ?? zh[key] ?? key;
      if (vars) Object.keys(vars).forEach((k) => (s = s.replaceAll(`{${k}}`, vars[k])));
      return s;
    },
    [dict]
  );

  const fmtDuration = useCallback(
    (ms) => {
      const sec = Math.ceil(ms / 1000);
      return sec >= 60 ? t('time.min', { n: Math.ceil(sec / 60) }) : t('time.sec', { n: sec });
    },
    [t]
  );

  // turn any thrown error into a localized message
  const tErr = useCallback(
    (e) => {
      const code = e?.code;
      if (code === 'locked') return t('err.locked', { time: fmtDuration(e.ms || 60000) });
      if (code === 'invalidCreds' && typeof e.left === 'number') return `${t('err.invalidCreds')} ${t('err.attemptsLeft', { n: e.left })}`;
      if (code === 'exists') return t('err.replyExists');
      if (code === 'config') return t('err.sheetConfig');
      if (code === 'rate' || code === 'network' || code === 'auth') return t('err.network');
      if (code && dict[`err.${code}`]) return t(`err.${code}`);
      return t('err.generic');
    },
    [t, dict, fmtDuration]
  );

  const value = useMemo(
    () => ({
      settings,
      set,
      setMany,
      reset,
      lang,
      t,
      tErr,
      resolvedTheme,
      fmtDate: (ts) => formatDate(ts, settings.dateFormat, lang),
      fmtDateTime: (ts) => formatDateTime(ts, settings.dateFormat, lang),
      rel: (ts) => relativeTime(ts, lang),
    }),
    [settings, set, setMany, reset, lang, t, tErr, resolvedTheme]
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useSettings = () => useContext(Ctx);
