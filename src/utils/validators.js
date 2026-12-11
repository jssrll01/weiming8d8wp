export const isEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(v || '').trim());
export const isPin = (v) => /^\d{6}$/.test(String(v || ''));
export const isUsername = (v) => /^[\u4e00-\u9fa5A-Za-z0-9_]{2,16}$/.test(String(v || '').trim());
export const isPassword = (v) => typeof v === 'string' && v.length >= 8 && /[A-Za-z]/.test(v) && /\d/.test(v);
export const isWeiId = (v) => /^wei-\d{9}$/i.test(String(v || '').trim());

// 0..4
export function passwordStrength(pw = '') {
  if (!pw) return 0;
  let s = 0;
  if (pw.length >= 8) s++;
  if (pw.length >= 12) s++;
  if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) s++;
  if (/\d/.test(pw) && /[^A-Za-z0-9]/.test(pw)) s++;
  if (pw.length < 8) s = Math.min(s, 1);
  return Math.min(4, s);
}

export const MAX_LEN = 150;
