import { randomInt } from './crypto.js';

export const ANON = { username: 'wei', weimingId: 'wei-000000000' };

export function generateWeiId() {
  let d = String(1 + randomInt(9));
  for (let i = 0; i < 8; i++) d += randomInt(10);
  return `wei-${d}`;
}

// "749294729" | "wei-749294729" -> "wei-749294729" ; otherwise ''
export function toWeiId(input) {
  const m = String(input || '').trim().match(/^(?:wei-)?(\d{9})$/i);
  return m ? `wei-${m[1]}` : '';
}
