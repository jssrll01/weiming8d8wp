const pad = (n) => String(n).padStart(2, '0');
const locale = (lang) => (lang === 'en' ? 'en-US' : 'zh-CN');

export function formatDate(ts, fmt = 'ymd', lang = 'zh') {
  const d = new Date(Number(ts));
  if (isNaN(d)) return '';
  const y = d.getFullYear();
  const m = pad(d.getMonth() + 1);
  const day = pad(d.getDate());
  switch (fmt) {
    case 'dmy': return `${day}/${m}/${y}`;
    case 'mdy': return `${m}/${day}/${y}`;
    case 'long': return new Intl.DateTimeFormat(locale(lang), { dateStyle: 'long' }).format(d);
    default: return `${y}-${m}-${day}`;
  }
}

export function formatDateTime(ts, fmt = 'ymd', lang = 'zh') {
  const d = new Date(Number(ts));
  if (isNaN(d)) return '';
  return `${formatDate(ts, fmt, lang)} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function relativeTime(ts, lang = 'zh') {
  const t = Number(ts);
  if (!t) return '';
  const diff = (t - Date.now()) / 1000;
  const rtf = new Intl.RelativeTimeFormat(locale(lang), { numeric: 'auto' });
  const abs = Math.abs(diff);
  if (abs < 45) return rtf.format(0, 'second');
  if (abs < 3600) return rtf.format(Math.round(diff / 60), 'minute');
  if (abs < 86400) return rtf.format(Math.round(diff / 3600), 'hour');
  if (abs < 86400 * 30) return rtf.format(Math.round(diff / 86400), 'day');
  if (abs < 86400 * 365) return rtf.format(Math.round(diff / (86400 * 30)), 'month');
  return rtf.format(Math.round(diff / (86400 * 365)), 'year');
}
