const enc = new TextEncoder();
const toHex = (buf) => Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');

export async function sha256Hex(str) {
  return toHex(await crypto.subtle.digest('SHA-256', enc.encode(str)));
}

export function newSalt(bytes = 16) {
  const a = new Uint8Array(bytes);
  crypto.getRandomValues(a);
  return toHex(a);
}

// salted, iterated SHA-256 (Web Crypto)
export async function hashSecret(secret, salt, rounds = 2000) {
  let h = await sha256Hex(`${salt}:${secret}`);
  for (let i = 1; i < rounds; i++) h = await sha256Hex(`${salt}:${h}`);
  return h;
}

export function randomInt(max) {
  const lim = Math.floor(0x100000000 / max) * max;
  const a = new Uint32Array(1);
  do {
    crypto.getRandomValues(a);
  } while (a[0] >= lim);
  return a[0] % max;
}

export function uid(prefix = '') {
  return prefix + Date.now().toString(36) + Array.from({ length: 4 }, () => randomInt(36).toString(36)).join('');
}
