// Phone alerts (Web Push). Free Cloudflare Pages Function: checks the sender's Ridwan login, encrypts and forwards the alert.
// Nothing is stored here. The signing key is a Cloudflare secret named PUSH_KEY ("publicKey.privateKey"), never in this public code.
const PROJECT = 'ridwan-academy', SUBJECT = 'https://ridwanacademy.com';
const HOSTS = /^(fcm\.googleapis\.com|([\w-]+\.)*push\.apple\.com|([\w-]+\.)*notify\.windows\.com|([\w-]+\.)*push\.services\.mozilla\.com)$/;
const ORIGINS = ['https://ridwanacademy.com', 'https://www.ridwanacademy.com', 'https://ridwanacademy-website.pages.dev'];
const enc = new TextEncoder(), json = (o, s = 200) => new Response(JSON.stringify(o), {status: s, headers: {'content-type': 'application/json', 'cache-control': 'no-store'}});
export const b64 = u => btoa(String.fromCharCode(...new Uint8Array(u))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
export const un64 = s => Uint8Array.from(atob(String(s).replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const cat = (...a) => { const r = new Uint8Array(a.reduce((n, x) => n + x.length, 0)); let i = 0; for (const x of a) { r.set(x, i); i += x.length } return r };
const hkdf = async (salt, ikm, info, n) => new Uint8Array(await crypto.subtle.deriveBits({name: 'HKDF', hash: 'SHA-256', salt, info}, await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']), n * 8));
export function keyOf(env) { const [pub, d] = String(env.PUSH_KEY || '').trim().split('.'); if (!pub || !d) return null; const p = un64(pub); if (p.length !== 65 || p[0] !== 4 || un64(d).length !== 32) return null; return {pub, jwk: {kty: 'EC', crv: 'P-256', x: b64(p.slice(1, 33)), y: b64(p.slice(33)), d}} }
export async function vapid(key, aud) {
  const k = await crypto.subtle.importKey('jwk', key.jwk, {name: 'ECDSA', namedCurve: 'P-256'}, false, ['sign']);
  const t = b64(enc.encode('{"typ":"JWT","alg":"ES256"}')) + '.' + b64(enc.encode(JSON.stringify({aud, exp: Math.floor(Date.now() / 1000) + 43200, sub: SUBJECT})));
  return `vapid t=${t}.${b64(await crypto.subtle.sign({name: 'ECDSA', hash: 'SHA-256'}, k, enc.encode(t)))}, k=${key.pub}`;
}
// RFC 8291 (aes128gcm)
export async function seal(sub, text) {
  const ua = un64(sub.p), auth = un64(sub.a), salt = crypto.getRandomValues(new Uint8Array(16));
  const me = await crypto.subtle.generateKey({name: 'ECDH', namedCurve: 'P-256'}, true, ['deriveBits']), mine = new Uint8Array(await crypto.subtle.exportKey('raw', me.publicKey));
  const theirs = await crypto.subtle.importKey('raw', ua, {name: 'ECDH', namedCurve: 'P-256'}, false, []);
  const secret = new Uint8Array(await crypto.subtle.deriveBits({name: 'ECDH', public: theirs}, me.privateKey, 256));
  const ikm = await hkdf(auth, secret, cat(enc.encode('WebPush: info\0'), ua, mine), 32);
  const cek = await hkdf(salt, ikm, enc.encode('Content-Encoding: aes128gcm\0'), 16), nonce = await hkdf(salt, ikm, enc.encode('Content-Encoding: nonce\0'), 12);
  const body = new Uint8Array(await crypto.subtle.encrypt({name: 'AES-GCM', iv: nonce}, await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['encrypt']), cat(enc.encode(text), new Uint8Array([2]))));
  return cat(salt, new Uint8Array([0, 0, 16, 0, 65]), mine, body);
}
let JWKS = null, JAT = 0;
export async function whoIs(token, get = fetch) {
  const [h, p, s] = String(token || '').split('.'); if (!s) return null;
  const head = JSON.parse(new TextDecoder().decode(un64(h))), c = JSON.parse(new TextDecoder().decode(un64(p))), now = Date.now() / 1000;
  if (head.alg !== 'RS256' || c.aud !== PROJECT || c.iss !== 'https://securetoken.google.com/' + PROJECT || !(c.exp > now) || !(c.iat < now + 300) || !c.sub) return null;
  if (!JWKS || Date.now() - JAT > 36e5) { const r = await get('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com'); if (!r.ok) throw Error('keys'); JWKS = (await r.json()).keys; JAT = Date.now() }
  const jwk = JWKS.find(k => k.kid === head.kid); if (!jwk) { JWKS = null; return null }
  const k = await crypto.subtle.importKey('jwk', {kty: jwk.kty, n: jwk.n, e: jwk.e}, {name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256'}, false, ['verify']);
  return await crypto.subtle.verify('RSASSA-PKCS1-v1_5', k, un64(s), enc.encode(h + '.' + p)) ? c : null;
}
export const onRequestGet = ({env}) => { const k = keyOf(env); return json({ready: !!k, key: k ? k.pub : ''}) };
export async function onRequestPost({request, env}) {
  try {
    const key = keyOf(env); if (!key) return json({error: 'not set up'}, 503);
    if (!ORIGINS.includes(request.headers.get('origin') || '')) return json({error: 'origin'}, 403);
    const raw = await request.text(); if (raw.length > 20000) return json({error: 'size'}, 413);
    const me = await whoIs((request.headers.get('authorization') || '').replace(/^Bearer /, '')); if (!me) return json({error: 'login'}, 401);
    const list = (JSON.parse(raw).list || []).slice(0, 8), auds = {}; let sent = 0, gone = 0;
    await Promise.all(list.map(async x => {
      try {
        const u = new URL(x.sub.e); if (u.protocol !== 'https:' || !HOSTS.test(u.hostname)) return;
        const text = JSON.stringify({t: String(x.t || '').slice(0, 80), b: String(x.b || '').slice(0, 180), go: /^[a-z0-9]{1,20}$/i.test(x.go) ? x.go : '', l: ['en', 'fr', 'ar'].includes(x.l) ? x.l : 'en'});
        const r = await fetch(x.sub.e, {method: 'POST', body: await seal(x.sub, text), headers: {authorization: await (auds[u.origin] ??= vapid(key, u.origin)), 'content-encoding': 'aes128gcm', 'content-type': 'application/octet-stream', ttl: '43200', urgency: 'high'}});
        if (r.ok) sent++; else if (r.status === 404 || r.status === 410) gone++;
      } catch (e) {}
    }));
    return json({sent, gone, of: list.length});
  } catch (e) { return json({error: 'failed'}, 400) }
}
