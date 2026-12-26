// "Your class starts soon" alerts. The teacher's or Admin's platform leaves each class's next start times here (POST);
// the academy's small timer opens this address every five minutes (GET), and whatever is due is sent once.
// Kept in the academy's own Cloudflare storage (binding REMIND) for at most 8 days: class name, times and the phones that turned alerts on. No student names.
import {keyOf, whoIs, vapid, seal} from './push.js';
const PROJECT = 'ridwan-academy', ORIGINS = ['https://ridwanacademy.com', 'https://www.ridwanacademy.com', 'https://ridwanacademy-website.pages.dev'];
const HOSTS = /^(fcm\.googleapis\.com|([\w-]+\.)*push\.apple\.com|([\w-]+\.)*notify\.windows\.com|([\w-]+\.)*push\.services\.mozilla\.com)$/;
const json = (o, s = 200) => new Response(JSON.stringify(o), {status: s, headers: {'content-type': 'application/json', 'cache-control': 'no-store'}});
const FROM = 17 * 6e4, TO = 3 * 6e4, N = 6;   // alert between 17 and 3 minutes before the start; 6 phones in one go
const TX = {en: ['Class starts soon', (n, m) => `${n} starts in ${m} minutes`], fr: ['Cours bientôt', (n, m) => `${n} commence dans ${m} minutes`], ar: ['اقترب موعد الحصة', (n, m) => `${n}: تبدأ بعد ${m} دقيقة`]};
const name = (n, l) => l === 'ar' ? n.replace(/^halaqa\s+(\d+)$/i, 'الحلقة $1') : n;
const due = (T, now) => T.filter(t => t - now <= FROM && t - now >= TO);
export async function onRequestPost({request, env}) {
  try {
    if (!env.REMIND || !keyOf(env)) return json({error: 'not set up'}, 503);
    if (!ORIGINS.includes(request.headers.get('origin') || '')) return json({error: 'origin'}, 403);
    const raw = await request.text(); if (raw.length > 120000) return json({error: 'size'}, 413);
    const auth = request.headers.get('authorization') || '', me = await whoIs(auth.replace(/^Bearer /, '')); if (!me) return json({error: 'login'}, 401);
    let saved = 0;
    for (const x of (JSON.parse(raw).list || []).slice(0, 4)) {
      if (!/^[\w-]{1,60}$/.test(x.id)) continue;
      // only someone the database lets open this class (its teacher or the staff) may set its alerts
      const r = await fetch(`https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents/classes/${x.id}?mask.fieldPaths=name`, {headers: {authorization: auth}}); if (!r.ok) continue;
      const now = Date.now(), t = (x.t || []).map(Number).filter(v => v > now && v < now + 9 * 864e5).slice(0, 20), s = (x.s || []).filter(p => { try { const u = new URL(p.e); return u.protocol === 'https:' && HOSTS.test(u.hostname) } catch (e) { return false } }).slice(0, 80).map(p => ({e: p.e, p: String(p.p), a: String(p.a), l: TX[p.l] ? p.l : 'en', g: /^[a-z0-9]{1,20}$/i.test(p.g) ? p.g : ''}));
      if (!t.length || !s.length) await env.REMIND.delete('c:' + x.id);
      else await env.REMIND.put('c:' + x.id, JSON.stringify({n: String(x.name || '').slice(0, 60), s}), {expirationTtl: 8 * 86400, metadata: {t, c: s.length}});
      saved++;
    }
    return json({saved});
  } catch (e) { return json({error: 'failed'}, 400) }
}
export async function onRequestGet({request, env}) {
  const key = keyOf(env), j = new URL(request.url).searchParams.get('j'), now = Date.now(); if (!env.REMIND || !key) return json({ready: false});
  if (!j) {   // what is due now, in small parts
    const jobs = [], L = await env.REMIND.list({prefix: 'c:', limit: 1000});
    for (const k of L.keys) for (const t of due(k.metadata?.t || [], now)) for (let o = 0; o < (k.metadata.c || 0); o += N) jobs.push([k.name.slice(2), t, o].join('|'));
    return json({ready: true, jobs: jobs.slice(0, 45)});
  }
  const [id, t, o] = j.split('|'), mark = `s:${id}:${t}:${o}`; if (!/^[\w-]{1,60}$/.test(id) || !/^\d{13}$/.test(t) || !/^\d{1,2}$/.test(o)) return json({sent: 0});
  const {value: d, metadata: m} = await env.REMIND.getWithMetadata('c:' + id, 'json'); if (!d || !due(m?.t || [], now).includes(+t) || await env.REMIND.get(mark)) return json({sent: 0});
  await env.REMIND.put(mark, '1', {expirationTtl: 3600}); const auds = {}, min = Math.round((+t - now) / 6e4), M = min > 12 ? 15 : min; let sent = 0;
  await Promise.all(d.s.slice(+o, +o + N).map(async x => { try {
    const u = new URL(x.e); if (!HOSTS.test(u.hostname)) return;
    const r = await fetch(x.e, {method: 'POST', body: await seal(x, JSON.stringify({t: TX[x.l][0], b: TX[x.l][1](name(d.n, x.l), M), go: x.g, l: x.l})), headers: {authorization: await (auds[u.origin] ??= vapid(key, u.origin)), 'content-encoding': 'aes128gcm', 'content-type': 'application/octet-stream', ttl: '900', urgency: 'high'}});
    if (r.ok) sent++;
  } catch (e) {} }));
  return json({sent});
}
