/* Ridwan Academy Library — connects the library to the Ridwan platform: same login, same database.
   Every action the screens ask for (RA.api('...')) is answered here instead of the old PHP server. */
'use strict';
window.RA = window.RA || {};
(function (RA) {
  const NOW = () => Math.floor(Date.now() / 1000);
  const err = code => Object.assign(new Error(code), { code });
  const lc = s => String(s || '').trim().toLowerCase();
  const viewers = s => [...new Set([...(s && s.parentEmails || []), ...(s && s.studentEmail ? [s.studentEmail] : [])].map(lc))];
  const uniq = a => [...new Set(a)];
  const today = () => new Date().toISOString().slice(0, 10);
  const yday = () => new Date(Date.now() - 864e5).toISOString().slice(0, 10);

  // ───────── database: Firebase in production, the platform's demo store for local testing ─────────
  let DB = null, platformUser = null, signOut = null;
  const DEL = { __del: 1 };
  const ready = (async () => {
    const CFG = window.RIDWAN_FIREBASE;
    if (!CFG) return demo();
    const V = '10.12.2', B = `https://www.gstatic.com/firebasejs/${V}/`;
    const [{ initializeApp, getApps }, A, F] = await Promise.all([import(B + 'firebase-app.js'), import(B + 'firebase-auth.js'), import(B + 'firebase-firestore.js')]);
    const app = getApps()[0] || initializeApp(CFG);
    const au = A.getAuth(app), db = F.getFirestore(app);
    const conv = v => v === DEL ? F.deleteField() : (v && typeof v === 'object' && !Array.isArray(v)) ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, conv(x)])) : v;
    const snap = d => ({ ...d.data(), id: d.id });
    const ref = (c, id) => F.doc(db, c, id);
    DB = {
      get: async (c, id) => { try { const d = await F.getDoc(ref(c, id)); return d.exists() ? snap(d) : null; } catch (e) { if (e.code === 'permission-denied') return null; throw e; } },
      list: async (c, w = []) => (await F.getDocs(w.length ? F.query(F.collection(db, c), ...w.map(x => F.where(x[0], x[1], x[2]))) : F.collection(db, c))).docs.map(snap),
      set: (c, id, o, merge) => F.setDoc(ref(c, id), conv(o), merge ? { merge: true } : {}),
      update: (c, id, p) => F.updateDoc(ref(c, id), conv(p)),
      add: async (c, o) => (await F.addDoc(F.collection(db, c), o)).id,
      del: (c, id) => F.deleteDoc(ref(c, id)),
      batch: async ops => { const b = F.writeBatch(db); for (const o of ops) { if (o.op === 'update') b.update(ref(o.c, o.id), conv(o.d)); else b.set(ref(o.c, o.id), conv(o.d), o.merge ? { merge: true } : {}); } await b.commit(); }
    };
    await new Promise(res => { const un = A.onAuthStateChanged(au, () => { un(); res(); }); });
    platformUser = async () => {
      const fu = au.currentUser; if (!fu) return null;
      const p = await DB.get('users', fu.uid);
      if (!p || !p.role) return null;
      return { uid: fu.uid, email: lc(fu.email), name: p.name || fu.email, role: p.role, perms: p.perms || [] };
    };
    signOut = () => A.signOut(au);
  })();
  function demo() {
    // Shares the platform's demo data (localStorage "ra-demo") so both apps can be tried together.
    let S; try { S = JSON.parse(localStorage.getItem('ra-demo')) || {}; } catch (e) { S = {}; }
    const save = () => { try { const cur = JSON.parse(localStorage.getItem('ra-demo')) || {}; for (const k of Object.keys(S)) if (k.startsWith('lib')) cur[k] = S[k]; localStorage.setItem('ra-demo', JSON.stringify(cur)); } catch (e) {} };
    const reload = () => { try { const cur = JSON.parse(localStorage.getItem('ra-demo')) || {}; for (const k of Object.keys(cur)) if (!k.startsWith('lib')) S[k] = cur[k]; } catch (e) {} };
    const clone = o => o ? JSON.parse(JSON.stringify(o)) : o;
    const merge = (a, b) => { for (const [k, v] of Object.entries(b)) { if (v === DEL) delete a[k]; else if (v && typeof v === 'object' && !Array.isArray(v)) a[k] = merge(a[k] && typeof a[k] === 'object' ? a[k] : {}, v); else a[k] = v; } return a; };
    const strip = o => { if (o && typeof o === 'object' && !Array.isArray(o)) for (const k of Object.keys(o)) { if (o[k] === DEL) delete o[k]; else strip(o[k]); } return o; };
    const match = (o, w) => w.every(([f, op, v]) => op === '==' ? o[f] === v : op === 'array-contains' ? Array.isArray(o[f]) && o[f].includes(v) : op === 'in' ? v.includes(o[f]) : true);
    const T = c => (S[c] = S[c] || []);
    DB = {
      get: async (c, id) => { reload(); return clone(T(c).find(x => x.id === id) || null); },
      list: async (c, w = []) => { reload(); return T(c).filter(o => match(o, w)).map(clone); },
      set: async (c, id, o, m) => { const cur = T(c).find(x => x.id === id); if (cur && m) merge(cur, clone(o)); else { S[c] = T(c).filter(x => x.id !== id); S[c].push(strip({ ...clone(o), id })); } save(); },
      update: async (c, id, p) => { const cur = T(c).find(x => x.id === id); if (!cur) throw err('not_found'); merge(cur, p); save(); },
      add: async (c, o) => { const id = c.slice(0, 3) + Math.random().toString(36).slice(2, 9); T(c).push({ ...clone(o), id }); save(); return id; },
      del: async (c, id) => { S[c] = T(c).filter(x => x.id !== id); save(); },
      batch: async ops => { for (const o of ops) await (o.op === 'update' ? DB.update(o.c, o.id, o.d) : DB.set(o.c, o.id, o.d, o.merge)); }
    };
    platformUser = async () => { try { const u = JSON.parse(sessionStorage.getItem('ra-user')); return u ? { uid: u.uid, email: lc(u.email), name: u.name, role: u.role, perms: u.perms || [] } : null; } catch (e) { return null; } };
    signOut = async () => { try { sessionStorage.removeItem('ra-user'); } catch (e) {} };
  }

  // ───────── who is using the library ─────────
  const LIBROLE = { admin: 'admin', principal: 'admin', teacher: 'teacher', parent: 'parent', student: 'student' };
  let P = null;        // platform user
  let L = null;        // learner: { sid, name, rec }
  let PD = null;       // learner's progress document
  let KEYS = [];       // all book keys
  const isStaff = () => P && ['admin', 'principal', 'teacher'].includes(P.role);
  const actKey = () => 'ra_act_' + (P ? P.uid : '');
  RA.kids = [];

  async function resolve() {
    await ready;
    P = await platformUser();
    if (!P) return null;
    try { KEYS = (await RA.loadCatalog()).map(b => b.key); } catch (e) { KEYS = []; }
    RA.kids = [];
    let rec = null, role = LIBROLE[P.role] || 'student';
    if (P.role === 'student') rec = (await DB.list('students', [['studentEmail', '==', P.email]]).catch(() => []))[0] || null;
    if (P.role === 'parent') {
      RA.kids = (await DB.list('students', [['parentEmails', 'array-contains', P.email]]).catch(() => [])).sort((a, b) => a.name.localeCompare(b.name));
      const act = localStorage.getItem(actKey());
      rec = RA.kids.find(k => k.id === act) || null;
      if (rec) role = 'student';
    }
    L = rec ? { sid: rec.id, name: rec.name, rec } : { sid: 'u_' + P.uid, name: P.name, rec: null };
    PD = null;
    return role;
  }
  RA.actAs = sid => { if (sid) localStorage.setItem(actKey(), sid); else localStorage.removeItem(actKey()); location.hash = '#/'; location.reload(); };
  RA.learnerName = () => L && L.name;
  RA.isParentActing = () => P && P.role === 'parent' && L && L.rec;

  // Books this learner may read. A code unlocks books for the learner; each account that reads for them gets its own key.
  async function access() {
    if (isStaff()) return KEYS.slice();
    if (!L || (P.role === 'parent' && !L.rec)) return [];
    const a = await DB.get('libaccess', L.sid).catch(() => null);
    let books = (a && a.books) || [];
    const seen = JSON.parse(localStorage.getItem('ra_unl_' + P.uid) || '[]');
    for (const b of books) if (!seen.includes(b)) {
      try { await DB.set('libunlock', P.uid + '_' + b, { uid: P.uid, book: b, sid: L.sid, at: NOW() }); } catch (e) { /* already there */ }
      seen.push(b);
    }
    localStorage.setItem('ra_unl_' + P.uid, JSON.stringify(seen));
    if (books.includes('ALL')) books = KEYS.slice();
    return books.filter(k => KEYS.includes(k));
  }

  // ───────── progress document (one per learner) ─────────
  async function loadPD(force) {
    if (PD && !force) return PD;
    PD = (await DB.get('libprog', L.sid).catch(() => null)) || { rows: {}, attempts: [], review: {} };
    PD.rows = PD.rows || {}; PD.attempts = PD.attempts || []; PD.review = PD.review || {};
    return PD;
  }
  function meta() {
    const r = L.rec;
    return { sid: L.sid, name: L.name, teacherUids: (r && r.teacherUids) || [], parentEmails: r ? viewers(r) : [], classIds: (r && r.classIds) || [], updated: NOW() };
  }
  function streakPatch() {
    const t = today(); if (PD.lastDay === t) return { lastSeen: NOW() };
    const s = PD.lastDay === yday() ? (+PD.streak || 0) + 1 : 1;
    PD.lastDay = t; PD.streak = s;
    return { lastDay: t, streak: s, lastSeen: NOW() };
  }
  async function savePD(patch) { await DB.set('libprog', L.sid, { ...meta(), ...streakPatch(), ...patch }, true); }
  const rk = (b, l) => b + '_' + l;
  const rowsOut = pd => Object.entries(pd.rows || {}).map(([k, r]) => { const i = k.lastIndexOf('_'); return { book_key: k.slice(0, i), lesson: +k.slice(i + 1), ...r }; });

  // ───────── staff helpers ─────────
  let cache = {};
  const memo = (k, f, ms = 60000) => { const c = cache[k]; if (c && Date.now() - c.t < ms) return c.v; const v = f(); cache[k] = { t: Date.now(), v }; return v; };
  // the admin sees every halaqa; teachers (and a Principal without that permission) see their own
  const own = (c, f) => DB.list(c, [[f, f === 'teacherUid' ? '==' : 'array-contains', P.uid]]);
  const myStudents = () => memo('stu', () => P.role === 'teacher' ? own('students', 'teacherUids') : DB.list('students').catch(() => own('students', 'teacherUids')));
  const myClasses = () => memo('cls', () => (P.role === 'teacher' ? own('classes', 'teacherUid') : DB.list('classes').catch(() => own('classes', 'teacherUid'))).then(cs => cs.sort((a, b) => String(a.name).localeCompare(String(b.name), undefined, { numeric: true }))));
  async function classFull(id) {
    const [cls, st] = await Promise.all([myClasses(true), myStudents()]);
    const c = cls.find(x => x.id === id); if (!c) throw err('not_found');
    const members = (c.studentIds || []).map(sid => st.find(s => s.id === sid)).filter(Boolean).sort((a, b) => a.name.localeCompare(b.name));
    return { c, members };
  }
  const progOf = sid => DB.get('libprog', sid).catch(() => null);
  const classOut = (c, st) => ({ id: c.id, name: c.name, teacher: c.teacherName || '', teacher_id: c.teacherUid, live_url: c.link || '', live_time: c.schedule || c.time || '', members: (c.studentIds || []).map(sid => st.find(s => s.id === sid)).filter(Boolean).map(s => ({ id: s.id, name: s.name, username: s.code || '' })) });
  async function assignmentsFor(cid) {
    const rows = P.role === 'teacher' ? await DB.list('libassign', [['teacherUid', '==', P.uid]]) : await DB.list('libassign');
    return rows.filter(a => !cid || a.classId === cid).sort((a, b) => String(a.due || '9').localeCompare(String(b.due || '9')));
  }
  const asgOut = a => ({ id: a.id, class_id: a.classId, class_name: a.className, book_key: a.book_key, lesson: a.lesson, due: a.due || null, note: a.note || null, created_at: a.created_at });
  const pct = a => a.t ? Math.round(100 * a.s / a.t) : 0;

  // ───────── codes ─────────
  const ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const rnd = n => { const a = new Uint32Array(n); crypto.getRandomValues(a); return [...a].map(x => ABC[x % ABC.length]).join(''); };

  // ───────── actions ─────────
  const A = {
    async me() {
      const role = await resolve();
      if (!role) return { user: null };
      const books = await access();
      if (role === 'student') await loadPD();
      const user = { id: P.uid, name: role === 'student' ? L.name : P.name, role, username: P.email.split('@')[0], email: P.email, streak: PD ? +PD.streak || 0 : 0, platformRole: P.role };
      return { user, books, free: META.free };
    },
    async access() { return { books: await access(), free: META.free }; },
    async search() { return RA.FB.search(); },
    async logout() { await signOut(); },

    async progress(d) {
      const sid = d && d.student; if (sid && sid !== L.sid) { const p = await progOf(sid); return { rows: p ? rowsOut(p) : [] }; }
      return { rows: rowsOut(await loadPD(true)) };
    },
    async progress_save(d) {
      await loadPD(); const k = rk(d.book, d.lesson); const cur = PD.rows[k] || {}; const row = { updated_at: NOW() };
      if (!cur.opened_at) row.opened_at = NOW();
      if (d.read) row.read_at = NOW();
      if (d.goals !== undefined && d.goals !== null) row.goals = d.goals;
      PD.rows[k] = { ...cur, ...row }; PD.last = { book_key: d.book, lesson: +d.lesson, updated_at: NOW() };
      await savePD({ rows: { [k]: row }, last: PD.last });
      return {};
    },
    async quiz_submit(d) {
      await loadPD(true);
      const b = d.book, l = +d.lesson, kind = ['lesson', 'unit', 'review'].includes(d.kind) ? d.kind : 'lesson';
      const answers = (Array.isArray(d.answers) ? d.answers : []).slice(0, 60);
      const total = Math.max(1, answers.length), score = answers.filter(x => x && x.ok).length;
      const p = Math.round(100 * score / total), stars = p >= 100 ? 3 : p >= 75 ? 2 : p >= 50 ? 1 : 0, pass = 75;
      const res = { score, total, percent: p, stars, passed: p >= pass };
      const rv = {};
      for (const x of answers) {
        const qi = +(x.qi ?? -1); if (qi < 0) continue;
        const key = (KEYS.includes(x.book) ? x.book : b) + '_' + (+(x.lesson ?? l)) + '_' + qi; const cur = PD.review[key];
        if (!x.ok) rv[key] = [0, NOW() + 86400];
        else if (cur) { const box = (+cur[0] || 0) + 1; rv[key] = box >= 3 ? DEL : [box, NOW() + 86400 * [1, 3, 7][box]]; }
      }
      for (const [k, v] of Object.entries(rv)) { if (v === DEL) delete PD.review[k]; else PD.review[k] = v; }
      const att = { b, l, k: kind, s: score, t: total, at: NOW(), a: answers.filter(x => (x.lesson ?? l) == l && (x.book || b) === b).map(x => (+x.qi) + ':' + (x.ok ? 1 : 0)).join(',') };
      PD.attempts = [att, ...PD.attempts].slice(0, 80);
      const patch = { review: rv, attempts: PD.attempts };
      if (kind === 'lesson') {
        const k = rk(b, l), cur = PD.rows[k] || {};
        const row = { updated_at: NOW(), quiz_best: Math.max(p, +cur.quiz_best || 0), stars: Math.max(stars, +cur.stars || 0) };
        if (p >= pass && !+cur.completed) { row.completed = 1; row.completed_at = NOW(); }
        if (!cur.opened_at) row.opened_at = NOW();
        PD.rows[k] = { ...cur, ...row }; patch.rows = { [k]: row }; res.best = row.quiz_best;
        // a finished book is flagged so the teacher can nominate the student for a certificate
        const info = (RA.catalog || []).find(x => x.key === b);
        if (info && row.completed) { const done = Object.entries(PD.rows).filter(([kk, r]) => kk.startsWith(b + '_') && +r.completed && (!info.quizLessons || info.quizLessons.includes(+kk.slice(b.length + 1)))).length; if (done >= info.quiz) { patch.finished = { [b]: NOW() }; res.finishedBook = true; } }
      }
      await savePD(patch);
      return res;
    },
    async review_due() {
      await loadPD(true); const now = NOW(); const all = Object.entries(PD.review).map(([k, v]) => { const [qi, l, ...bk] = k.split('_').reverse(); return { book_key: bk.reverse().join('_'), lesson: +l, qi: +qi, box: v[0], due_at: v[1] }; }).sort((a, b) => a.due_at - b.due_at);
      return { due: all.filter(x => x.due_at <= now).slice(0, 300), later: all.filter(x => x.due_at > now).length };
    },

    // notes and drawings belong to the account that wrote them
    async notes() { const n = await DB.list('libnotes', [['uid', '==', P.uid]]); return { notes: n.sort((a, b) => b.updated_at - a.updated_at) }; },
    async note_save(d) {
      const o = { uid: P.uid, book_key: KEYS.includes(d.book) ? d.book : null, lesson: d.lesson !== undefined && d.lesson !== '' && d.lesson !== null ? +d.lesson : null, title: String(d.title || '').slice(0, 200), body: String(d.body || '').slice(0, 20000), color: String(d.color || '').slice(0, 16), updated_at: NOW() };
      if (d.id && d.id !== '0' && d.id !== 0) { await DB.update('libnotes', String(d.id), o); return { id: d.id }; }
      return { id: await DB.add('libnotes', { ...o, created_at: NOW() }) };
    },
    async note_delete(d) { await DB.del('libnotes', String(d.id)); return {}; },
    async drawing(d) { const r = await DB.get('libdraw', P.uid + '_' + d.book + '_' + d.lesson); return { data: r && r.j ? JSON.parse(r.j) : null }; },
    async drawing_save(d) { const j = JSON.stringify(d.data); if (j.length > 900000) throw err('too_large'); await DB.set('libdraw', P.uid + '_' + d.book + '_' + d.lesson, { uid: P.uid, j, updated_at: NOW() }); return {}; },

    // halaqat come from the platform
    async classes(d) {
      if (isStaff()) { const [cs, st] = await Promise.all([myClasses(true), myStudents()]); return { classes: cs.map(c => classOut(c, st)) }; }
      if (!L.rec) return { classes: [] };
      const pub = await DB.list('pub', [['parentEmails', 'array-contains', P.email]]).catch(() => []);
      return { classes: pub.filter(x => x.kind === 'class' && x.sid === L.sid).map(x => ({ id: x.classId, name: x.data.name, live_url: x.data.link || '', live_time: x.data.schedule || x.data.time || '', teacher: x.data.teacherName || '', teacher_id: x.teacherUid })) };
    },
    async class_save() { throw err('platform_only'); }, async class_delete() { throw err('platform_only'); },
    async class_add_student() { throw err('platform_only'); }, async class_remove_student() { throw err('platform_only'); },

    async assignments(d) {
      if (isStaff()) { const rows = await assignmentsFor(d && d.class_id); return { assignments: rows.map(asgOut) }; }
      if (!L.rec) return { assignments: [] };
      await loadPD();
      const rows = (await DB.list('libassign', [['emails', 'array-contains', P.email]]).catch(() => [])).filter(a => (a.sids || []).includes(L.sid));
      return { assignments: rows.map(a => { const r = PD.rows[rk(a.book_key, a.lesson)] || {}; return { ...asgOut(a), completed: r.completed || 0, quiz_best: r.quiz_best || null, read_at: r.read_at || null }; }).sort((a, b) => String(a.due || '9').localeCompare(String(b.due || '9'))) };
    },
    async assignment_save(d) {
      const { c, members } = await classFull(d.class_id);
      if (d.due && !/^\d{4}-\d{2}-\d{2}$/.test(d.due)) throw err('bad_date');
      const id = await DB.add('libassign', { classId: c.id, className: c.name, teacherUid: c.teacherUid || P.uid, book_key: d.book, lesson: +d.lesson, due: d.due || null, note: String(d.note || '').slice(0, 500) || null, created_by: P.uid, created_at: NOW(), sids: members.map(m => m.id), emails: uniq(members.flatMap(viewers)) });
      return { id };
    },
    async assignment_delete(d) { await DB.del('libassign', String(d.id)); return {}; },
    async class_report(d) {
      const { c, members } = await classFull(d.class_id);
      const progs = await Promise.all(members.map(m => progOf(m.id)));
      const progress = []; members.forEach((m, i) => { const p = progs[i]; if (p) rowsOut(p).forEach(r => progress.push({ user_id: m.id, ...r })); });
      const asg = (await assignmentsFor(c.id)).map(asgOut);
      return { members: members.map((m, i) => ({ id: m.id, name: m.name, username: m.code || '', streak: progs[i] ? +progs[i].streak || 0 : 0, last_seen: progs[i] ? progs[i].lastSeen || 0 : 0, finished: progs[i] ? progs[i].finished || {} : {} })), progress, pending_recordings: [], assignments: asg };
    },
    async student_report(d) {
      const sid = String(d.student);
      const [s, p, acc] = await Promise.all([sid.startsWith('u_') ? null : DB.get('students', sid), progOf(sid), DB.get('libaccess', sid).catch(() => null)]);
      const pd = p || { rows: {}, attempts: [] };
      let books = (acc && acc.books) || []; if (books.includes('ALL')) books = KEYS.slice();
      return { student: { id: sid, name: (s && s.name) || pd.name || '', username: (s && s.code) || '', streak: +pd.streak || 0, last_seen: pd.lastSeen || 0 }, progress: rowsOut(pd), attempts: (pd.attempts || []).slice(0, 60).map(a => ({ book_key: a.b, lesson: a.l, kind: a.k, score: a.s, total: a.t, created_at: a.at })), signatures: await sigsFor(sid, s), books, finished: pd.finished || {} };
    },
    async question_stats(d) {
      const { members } = await classFull(d.class_id); const progs = await Promise.all(members.map(m => progOf(m.id)));
      const stats = {}; let n = 0;
      for (const p of progs) for (const a of (p && p.attempts) || []) if (a.b === d.book && +a.l === +d.lesson && a.k === 'lesson') {
        n++; for (const x of String(a.a || '').split(',').filter(Boolean)) { const [qi, ok] = x.split(':'); stats[qi] = stats[qi] || { right: 0, wrong: 0 }; stats[qi][ok === '1' ? 'right' : 'wrong']++; }
      }
      return { stats, attempts: n };
    },

    // recordings and private messages are not used here (messages live on the platform)
    async audio_list() { return { audio: {} }; }, async recordings() { return { recordings: [] }; },
    async audio_upload() { throw err('no_audio'); }, async recording_upload() { throw err('no_audio'); }, async audio_delete() { return {}; }, async recording_feedback() { return {}; },
    async messages() { return { messages: [] }; }, async message_read() { return {}; }, async message_send() { throw err('platform_only'); },
    async link_code_create() { throw err('platform_only'); }, async parent_link() { throw err('platform_only'); },

    async children() {
      const kids = P.role === 'parent' ? RA.kids : [];
      const week = NOW() - 7 * 86400;
      const out = [];
      for (const k of kids) {
        const p = (await progOf(k.id)) || { rows: {}, attempts: [] };
        const rows = Object.values(p.rows || {}); const att = (p.attempts || []).filter(a => a.at > week);
        out.push({ id: k.id, name: k.name, username: k.code || '', streak: +p.streak || 0, last_seen: p.lastSeen || 0, done_week: rows.filter(r => +r.completed && r.completed_at > week).length, quizzes_week: att.length, avg_week: att.length ? Math.round(att.reduce((s, a) => s + pct(a), 0) / att.length) : null, done_total: rows.filter(r => +r.completed).length });
      }
      return { children: out };
    },
    async sign(d) {
      const sid = String(d.student); const s = sid.startsWith('u_') ? null : await DB.get('students', sid);
      await DB.add('libsig', { sid, book_key: d.book, lesson: +d.lesson, kind: d.kind === 'level' ? 'level' : 'family', signer: P.uid, signer_name: String(d.signer_name || P.name).slice(0, 120), signer_role: P.role === 'parent' ? 'parent' : 'teacher', created_at: NOW(), teacherUids: (s && s.teacherUids) || [], parentEmails: s ? viewers(s) : [] });
      return {};
    },
    async signatures() { return { signatures: await sigsFor(L.sid, L.rec) }; },

    async home() {
      const out = { unread: 0, streak: 0 };
      if (!isStaff() && L) {
        await loadPD(true); out.streak = +PD.streak || 0;
        out.review_due = Object.values(PD.review).filter(v => v[1] <= NOW()).length;
        out.last = PD.last || null; out.recordings_reviewed = 0;
        return out;
      }
      const [cs, st] = await Promise.all([myClasses(), myStudents()]);
      const mine = P.role === 'teacher' ? cs : cs.filter(c => c.teacherUid === P.uid);
      const ids = uniq(mine.flatMap(c => c.studentIds || []));
      const progs = await Promise.all(ids.slice(0, 60).map(progOf));
      const week = NOW() - 7 * 86400;
      out.classes = mine.length; out.students = ids.length; out.pending_recordings = 0;
      out.quizzes_week = progs.reduce((s, p) => s + ((p && p.attempts) || []).filter(a => a.at > week).length, 0);
      const codes = await DB.list('libcodes', [['created_by', '==', P.uid]]).catch(() => []);
      out.codes_free = codes.filter(c => !c.used_by && !c.revoked).length;
      return out;
    },
    // the bell, for learners: assignments that are due or late, and questions waiting for review (looked up at most every 10 minutes)
    async notifications() {
      if (isStaff() || !L || (P.role === 'parent' && !L.rec)) return { items: [] };
      return memo('bell', async () => {
        const out = [], t = today(), tm = new Date(Date.now() + 864e5).toISOString().slice(0, 10), wk = new Date(Date.now() - 7 * 864e5).toISOString().slice(0, 10);
        for (const a of (await A.assignments({})).assignments) {
          if (+a.completed || !a.due) continue;
          const name = ((RA.bookInfo(a.book_key) || {}).title || '') + ' · ' + RA.lessonName(a.book_key, +a.lesson), href = `#/lesson/${a.book_key}/${a.lesson}`;
          if (a.due < t && a.due >= wk) out.push({ kind: 'late', text: `واجب متأخر: ${name} (كان حتى ${a.due})`, href });
          else if (a.due === t || a.due === tm) out.push({ kind: 'due', text: `واجب ${a.due === t ? 'اليوم' : 'غدًا'}: ${name}`, href });
        }
        await loadPD(); const n = Object.values(PD.review).filter(v => v[1] <= NOW()).length;
        if (n) out.push({ kind: 'review', text: `أسئلة تنتظر المراجعة اليوم: ${n}`, href: '#/review' });
        return { items: out };
      }, 600000);
    },
    async pay_config() { const p = META.pay || {}; const show = p.show !== false; return { enabled: show, show, currency: p.currency || 'USD', prices: p.prices || Object.fromEntries(KEYS.map(k => [k, '6'])) }; },
    async prices_save(d) {
      adminOnly(); const prices = {};
      for (const [k, v] of Object.entries(d.prices || {})) { const x = String(v).trim(); if (!x || (k !== 'ALL' && !KEYS.includes(k))) continue; if (!/^\d{1,6}(\.\d{1,2})?$/.test(x) || +x <= 0) throw err('bad_price'); prices[k] = x; }
      META.pay = { currency: ['USD', 'EUR', 'GBP', 'SAR'].includes(d.currency) ? d.currency : 'USD', prices, show: !!d.show };
      await DB.set('libmeta', 'catalog', await catDoc()); return {};
    },
    async admin_overview() {
      const week = NOW() - 7 * 86400;
      const [st, te, progs, codes, acc] = await Promise.all([DB.list('students').catch(() => []), DB.list('teachers').catch(() => []), DB.list('libprog').catch(() => []), DB.list('libcodes').catch(() => []), DB.list('libaccess').catch(() => [])]);
      const by = {}; acc.forEach(a => (a.books || []).forEach(b => by[b] = (by[b] || 0) + 1));
      return { students: st.length, teachers: te.length, parents: uniq(st.flatMap(s => s.parentEmails || [])).length, active_week: progs.filter(p => (p.lastSeen || 0) > week).length,
        codes_total: codes.length, codes_used: codes.filter(c => c.used_by).length, quizzes_week: progs.reduce((s, p) => s + (p.attempts || []).filter(a => a.at > week).length, 0),
        lessons_done: progs.reduce((s, p) => s + Object.values(p.rows || {}).filter(r => +r.completed).length, 0), recordings_new: 0, audio_items: 0,
        by_book: Object.entries(by).map(([book_key, n]) => ({ book_key, n })) };
    },
    async users() { return { users: [] }; }, async user_create() { throw err('platform_only'); },
    async user_update(d) {
      if (d.unlock) { const a = await DB.get('libaccess', String(d.id)).catch(() => null); await DB.set('libaccess', String(d.id), { books: uniq([...((a && a.books) || []), d.unlock]), by: P.uid, updated: NOW() }); return {}; }
      throw err('platform_only');
    },
    async password_change() { throw err('platform_only'); }, async profile_save() { throw err('platform_only'); },
    async login() { throw err('platform_only'); }, async register() { throw err('platform_only'); },

    // access codes: a code unlocks one book (or all) for one learner
    async code_create(d) {
      const book = d.book === 'ALL' || KEYS.includes(d.book) ? d.book : null; if (!book) throw err('bad_book');
      const n = Math.max(1, Math.min(100, +d.count || 1)); const made = [];
      for (let i = 0; i < n; i++) { const code = 'RDW-' + rnd(4) + '-' + rnd(4); await DB.set('libcodes', code, { code, book_key: book, student_name: String(d.student_name || '').slice(0, 120) || null, created_by: P.uid, creator: P.name, created_at: NOW(), used_by: null, revoked: false }); made.push(code); }
      return { codes: made };
    },
    async codes_list() {
      const rows = P.role === 'teacher' ? await DB.list('libcodes', [['created_by', '==', P.uid]]) : await DB.list('libcodes');
      return { codes: rows.sort((a, b) => b.created_at - a.created_at).map(c => ({ ...c, id: c.code, revoked: c.revoked ? 1 : 0 })) };
    },
    async code_revoke(d) { await DB.update('libcodes', String(d.id), { revoked: true }); return {}; },
    async code_redeem(d) {
      let code = String(d.code || '').trim().toUpperCase(); if (!code.startsWith('RDW-')) code = 'RDW-' + code;
      if (!L || (P.role === 'parent' && !L.rec)) throw err('pick_child');
      const c = await DB.get('libcodes', code);
      if (!c || c.revoked) throw err('bad_code');
      if (c.used_by && c.used_by !== P.uid) throw err('code_used');
      const a = await DB.get('libaccess', L.sid).catch(() => null);
      const books = uniq([...((a && a.books) || []), c.book_key]);
      await DB.batch([
        { op: 'update', c: 'libcodes', id: code, d: { used_by: P.uid, used_sid: L.sid, used_name: L.name, used_at: NOW() } },
        { op: 'set', c: 'libaccess', id: L.sid, d: { books, lastCode: code, updated: NOW() } },
        { op: 'set', c: 'libunlock', id: P.uid + '_' + c.book_key, d: { uid: P.uid, book: c.book_key, sid: L.sid, at: NOW() } }
      ]);
      const seen = JSON.parse(localStorage.getItem('ra_unl_' + P.uid) || '[]'); seen.push(c.book_key); localStorage.setItem('ra_unl_' + P.uid, JSON.stringify(uniq(seen)));
      return { book: c.book_key };
    }
  };
  async function sigsFor(sid, s) {
    let rows = [];
    try {
      if (P.role === 'admin' || P.role === 'principal') rows = await DB.list('libsig', [['sid', '==', sid]]);
      else if (P.role === 'teacher') rows = (await DB.list('libsig', [['teacherUids', 'array-contains', P.uid]])).filter(x => x.sid === sid);
      else rows = (await DB.list('libsig', [['parentEmails', 'array-contains', P.email]])).filter(x => x.sid === sid);
    } catch (e) { rows = []; }
    return rows.map(x => ({ book_key: x.book_key, lesson: x.lesson, kind: x.kind, signer_name: x.signer_name, signer_role: x.signer_role, created_at: x.created_at }));
  }

  // ───────── book content (locked books come as a free preview) ─────────
  const content = {};
  async function bookDoc(key) {
    if (content[key]) return content[key];
    await ready;
    const full = isStaff() || (RA.books || []).includes(key);
    let d = full ? await DB.get('libfull', key) : null;
    if (!d) d = await DB.get('libfree', key);
    if (!d) throw err('load');
    return (content[key] = { book: withOrder(JSON.parse(d.j)), quiz: JSON.parse(d.q), rows: d.s ? JSON.parse(d.s) : [] });
  }
  // books imported before the editor existed have no "order": it is the order of their units
  const withOrder = b => { if (!b.order) b.order = (b.units || []).flatMap(u => u.lessons || []).map(Number); return b; };

  // ───────── the list of books: the shipped list, or the Admin's own order, names and new books (libmeta/catalog) ─────────
  let META = { free: 1, pay: null };
  async function catalog() {
    await ready;
    const base = await (await fetch('data/catalog.json')).json();
    const d = P ? await DB.get('libmeta', 'catalog').catch(() => null) : null;
    META = { free: d && d.free !== undefined ? +d.free : 1, pay: (d && d.pay) || null };
    const books = d && d.j ? JSON.parse(d.j) : base;
    KEYS = books.map(b => b.key);
    return books;
  }
  const catDoc = async (books, free) => ({ j: J(books || await RA.loadCatalog()), free: free ?? META.free, pay: META.pay || null, at: NOW(), by: P.uid });

  // ───────── content editor (Admin) ─────────
  // libfull/{book} and libfree/{book} always hold the finished text that readers open. Beside each book:
  //   libfull/_ed_{book}    the corrections, applied again whenever a newer version of the books is imported
  //   libfull/_hist_{book}  who changed what, with the text before and after, for undo
  //   libfull/_recent       the latest changes of all books, for the editor's start page
  const J = o => JSON.stringify(o === undefined ? null : o);
  const copy = o => JSON.parse(J(o));
  const adminOnly = () => { if (!P || P.role !== 'admin') throw err('forbidden'); };
  const MAXDOC = 950000, bytes = s => new Blob([s]).size;
  const arDig = n => String(n).replace(/\d/g, x => '٠١٢٣٤٥٦٧٨٩'[x]);
  const pathGet = (d, p) => { for (const k of p.split('.')) { if (d === null || typeof d !== 'object' || !(k in d)) return null; d = d[k]; } return d; };
  const pathSet = (d, p, v) => { const ks = p.split('.'), last = ks.pop(); let r = d; for (const k of ks) { if (r[k] === null || typeof r[k] !== 'object') r[k] = {}; r = r[k]; } r[last] = v; };
  const SECS = ['goals', 'before', 'after', 'pics', 'read', 'learn', 'apply', 'light', 'family', 'key', 'words', 'letters', 'tables'];
  const LISTSECS = ['goals', 'before', 'after', 'read', 'learn', 'apply', 'light', 'family', 'key'];
  const IMG_OK = /^img\/[A-Za-z0-9._-]+$/;

  // Numbers, unit lists and quiz lists follow the order of the lessons. A lesson's id never changes, so progress stays with it.
  function finish(d, quiz, info) {
    const lessons = {}; for (const [k, l] of Object.entries(d.lessons || {})) if (l && typeof l === 'object' && +k > 0) lessons[k] = l;
    const seen = new Set();
    const units = (d.units || []).filter(u => u && typeof u === 'object').map(u => ({ ...u, title: String(u.title || ''), lessons: (u.lessons || []).map(Number).filter(id => lessons[id] && !seen.has(id) && seen.add(id)) }));
    const order = units.flatMap(u => u.lessons), labels = Array(Math.max(0, ...Object.keys(lessons).map(Number))).fill(''); let n = 0;
    for (const id of order) { const l = lessons[id]; labels[id - 1] = l.mark || (l.checks && l.checks.length ? '✓' : arDig(++n)); }
    const out = { ...d, units, lessons, labels, order, quizLessons: order.filter(id => ((quiz.q || {})[id] || []).length) };
    if (info) for (const f of ['title', 'subject', 'level', 'color']) if (info[f] !== undefined) out[f] = info[f];
    return out;
  }
  function searchRows(b) {
    const rows = [], key = b.key;
    for (const n of b.order) {
      const l = b.lessons[n]; rows.push([key, n, 't', l.title || '', Array.isArray(l.t) ? l.t[0] || '' : '']);
      for (const s of SECS) for (const it of l[s] || []) {
        if (s === 'pics') rows.push([key, n, s, it[1] || '', it[2] || '']);
        else if (s === 'words') rows.push([key, n, s, (it[0] || '') + ': ' + (it[2] || ''), it[3] || '']);
        else if (s === 'letters') rows.push([key, n, s, (Array.isArray(it.h) ? it.h[0] : '') + ' ' + (it.chips || ''), '']);
        else if (s === 'tables') (it.rows || []).forEach(r => rows.push([key, n, s, [].concat(r[0] || []).join(' · '), r[1] || '']));
        else if (Array.isArray(it)) rows.push([key, n, s, it[0] || '', it[1] || '']);
      }
      for (const g of l.checks || []) for (const it of g[2] || []) rows.push([key, n, 'checks', it[0] || '', it[1] || '']);
    }
    return rows;
  }
  // The two documents of a book: everything, and the free preview (first lessons only).
  function bookDocs(key, b, q, free) {
    const ids = b.order.slice(0, free), rows = searchRows(b);
    const fb = copy(b); fb.locked = true;
    for (const [n, l] of Object.entries(fb.lessons)) if (!ids.includes(+n)) { if (!b.order.includes(+n)) delete fb.lessons[n]; else fb.lessons[n] = { t: l.t || null, title: l.title || '', locked: true }; }
    const fq = copy(q); fq.q = Object.fromEntries(Object.entries(fq.q || {}).filter(([n]) => ids.includes(+n))); fq.locked = true;
    const full = { key, j: J(b), q: J(q), s: J(rows), at: NOW() };
    if (bytes(full.j) + bytes(full.q) + bytes(full.s) > MAXDOC) throw err('book_full');
    return [{ op: 'set', c: 'libfull', id: key, d: full }, { op: 'set', c: 'libfree', id: key, d: { key, j: J(fb), q: J(fq), s: J(rows.filter(r => ids.includes(r[1]))), free, at: NOW() } }];
  }
  function entry(old, b) {
    let review = null; b.order.forEach(id => { if ((b.lessons[id].checks || []).length) review = id; });
    return { ...old, lessons: b.order.length, quiz: b.quizLessons.length, units: b.units.length, review, labels: b.labels, order: b.order, quizLessons: b.quizLessons };
  }

  // One editing session on one book: read, change, then save everything in one step.
  async function openBook(key, isNew) {
    adminOnly();
    const cat = copy(await RA.loadCatalog()), info = cat.find(b => b.key === key); if (!info) throw err('not_found');
    const [f, ed, hi] = isNew ? [null, null, null] : await Promise.all([DB.get('libfull', key), DB.get('libfull', '_ed_' + key), DB.get('libfull', '_hist_' + key)]);
    if (!f && !isNew) throw err('not_imported');
    const x = { key, cat, info, book: f ? withOrder(JSON.parse(f.j)) : { key, units: [], lessons: {}, order: [], labels: [], quizLessons: [] }, quiz: f ? JSON.parse(f.q) : { key, q: {} },
      eds: ed ? JSON.parse(ed.j) : [], hist: hi ? JSON.parse(hi.j) : [], fr: null, news: [], n: 0 };
    x.put = (k, path, value, lesson) => {
      const doc = k === 'quiz' ? x.quiz : k === 'cat' ? x.info : x.book;
      const old = k === 'fr' ? { en: value.en, fr: x.fr[value.en] || '' } : copy(pathGet(doc, path));
      if (J(old) === J(value)) return;
      if (k === 'fr') { if (value.fr) x.fr[value.en] = value.fr; else delete x.fr[value.en]; x.frChanged = true; } else pathSet(doc, path, copy(value));
      if (k !== 'cat') {
        x.eds = x.eds.filter(e => !(e.k === k && (e.p === path || (k !== 'fr' && value && typeof value === 'object' && e.p.startsWith(path + '.')))));
        x.eds.push({ k, p: path, v: value });
      }
      x.news.push({ id: key + '.' + NOW() + '.' + x.news.length + rnd(3), kind: k, path, lesson: lesson ?? null, old_value: J(old), new_value: J(value), created_at: NOW(), book_key: key, name: P.name }); x.n++;
    };
    x.save = async () => {
      if (!x.n) return;
      x.quiz.key = key; x.info.title = x.titleOf || x.info.title;
      x.book = finish(x.book, x.quiz, x.info); x.book.key = key;
      x.cat = x.cat.map(b => b.key === key ? entry(x.info, x.book) : b);
      let hist = [...x.news.slice().reverse(), ...x.hist]; while (hist.length > x.news.length && (hist.length > 300 || bytes(J(hist)) > MAXDOC)) hist = hist.slice(0, Math.max(x.news.length, Math.floor(hist.length * 0.8)));
      const rec = await DB.get('libfull', '_recent'), recent = [...x.news.slice().reverse().map(({ old_value, new_value, ...h }) => h), ...(rec ? JSON.parse(rec.j) : [])].slice(0, 30);
      if (bytes(J(x.eds)) > MAXDOC) throw err('book_full');
      const ops = [...bookDocs(key, x.book, x.quiz, META.free), { op: 'set', c: 'libfull', id: '_ed_' + key, d: { j: J(x.eds), at: NOW() } }, { op: 'set', c: 'libfull', id: '_hist_' + key, d: { j: J(hist), at: NOW() } },
        { op: 'set', c: 'libfull', id: '_recent', d: { j: J(recent), at: NOW() } }, { op: 'set', c: 'libmeta', id: 'catalog', d: await catDoc(x.cat) }];
      if (x.frChanged) ops.push({ op: 'set', c: 'libmeta', id: 'fr', d: { j: J(x.fr), at: NOW() } });
      await DB.batch(ops);
      delete content[key]; RA.catalog = x.cat; KEYS = x.cat.map(b => b.key);
    };
    x.needFr = async () => { if (!x.fr) { const d = await DB.get('libmeta', 'fr'); x.fr = d && d.j ? JSON.parse(d.j) : {}; } };
    return x;
  }
  function cleanSection(sec, v) {
    if (!Array.isArray(v) || v.length > 150) throw err('bad_content');
    const st = (x, max = 6000) => (typeof x === 'string' || typeof x === 'number' ? String(x) : '').trim().slice(0, max), out = [];
    for (const it of v) {
      if (!Array.isArray(it)) throw err('bad_content');
      let row;
      if (LISTSECS.includes(sec)) { row = [st(it[0]), st(it[1]), st(it[2])]; if (!row.some(Boolean)) continue; if (['read', 'learn'].includes(sec) && +it[3] === 1) row.push(1); }
      else if (sec === 'pics') { if (!IMG_OK.test(String(it[0] || ''))) throw err('bad_content'); row = [String(it[0]), st(it[1]), st(it[2]), st(it[3])]; }
      else if (sec === 'words') { row = [st(it[0], 300), st(it[1], 300), st(it[2]), st(it[3]), st(it[4])]; if (!row[0]) continue; }
      else throw err('bad_content');
      out.push(row);
    }
    return out;
  }
  function cleanQuestions(arr) {
    if (!Array.isArray(arr) || arr.length > 40) throw err('bad_content');
    const pair = p => [0, 1].map(i => String((Array.isArray(p) ? p[i] : '') ?? '').trim().slice(0, 1500));
    return arr.map(x => {
      if (!x || !['mc', 'tf', 'multi', 'match'].includes(x.t)) throw err('bad_content');
      const q = { t: x.t, q: pair(x.q) }; if (!q.q[0]) throw err('bad_question');
      if (x.t === 'match') { q.pairs = (x.pairs || []).map(p => [pair(p[0]), pair(p[1])]).filter(p => p[0][0] && p[1][0]); if (q.pairs.length < 2 || q.pairs.length > 8) throw err('bad_pairs'); }
      else {
        q.o = (x.o || []).map(pair).filter(o => o[0]); if (q.o.length < 2 || q.o.length > 8) throw err('bad_options');
        if (x.t === 'multi') { q.c = uniq([].concat(x.c ?? []).map(Number)).sort((a, b) => a - b); if (!q.c.length || q.c.some(i => !(i >= 0 && i < q.o.length))) throw err('bad_answer'); }
        else { q.c = parseInt(x.c, 10); if (!(q.c >= 0 && q.c < q.o.length)) throw err('bad_answer'); }
      }
      const e = pair(x.e); if (e[0] || e[1]) q.e = e; if (x.draft) q.draft = 1;
      return q;
    });
  }
  // A picture is made small enough for phones, then kept in the database.
  async function savePic(file) {
    adminOnly();
    if (!file || !file.size) throw err('upload_failed'); if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) throw err('bad_image_type');
    if (file.size > 15 * 1048576) throw err('too_large');
    const url = URL.createObjectURL(file), im = new Image();
    try { await new Promise((ok, no) => { im.onload = ok; im.onerror = () => no(err('upload_failed')); im.src = url; }); } finally { URL.revokeObjectURL(url); }
    let side = 1000, d = '';
    for (let q = 0.82; ; q -= 0.12) {
      const k = Math.min(1, side / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(im.width * k)); c.height = Math.max(1, Math.round(im.height * k));
      const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height);
      d = c.toDataURL('image/jpeg', Math.max(0.4, q)); if (d.length < 260000 || q < 0.45) break; side = 800;
    }
    if (d.length > 900000) throw err('too_large');
    const id = 'fb-' + NOW().toString(36) + rnd(5).toLowerCase() + '.jpg';
    await DB.set('libfree', 'img_' + id, { d, at: NOW() }); pics[id] = Promise.resolve(d);
    return { path: 'img/' + id };
  }
  const pics = {};
  const pic = async p => { const id = p.replace(/^img\//, ''); return pics[id] || (pics[id] = ready.then(() => DB.get('libfree', 'img_' + id)).then(d => (d && d.d) || '')); };

  const bookFields = d => {
    const f = { subject: String(d.subject || '').trim().slice(0, 80), subjectEn: String(d.subjectEn || '').trim().slice(0, 80), level: String(d.level || '').trim().slice(0, 80), color: String(d.color || '#1F7A5A').toUpperCase(), cover: String(d.cover || '') };
    if (!f.subject || !f.level || !/^#[0-9A-F]{6}$/.test(f.color) || (f.cover && !IMG_OK.test(f.cover))) throw err('bad_content');
    return f;
  };
  Object.assign(A, {
    async edit_get(d) {
      const x = await openBook(d.book), l = +d.lesson, b = x.book; if (!b.lessons[l]) throw err('not_found');
      return { title: x.info.title, level: x.info.level || '', count: b.order.length, order: b.order, labels: b.labels, inOrder: b.order.includes(l), lesson: b.lessons[l], quiz: (x.quiz.q || {})[l] || [], qtitle: (x.quiz.titles || [])[l - 1] ?? null,
        edited: x.eds.filter(e => e.k === 'book' && e.p.startsWith(`lessons.${l}.`)).map(e => e.p), history: x.hist.filter(h => h.lesson === l).slice(0, 80) };
    },
    async edit_save(d) {
      const x = await openBook(d.book), l = +d.lesson, kind = d.kind === 'quiz' ? 'quiz' : 'book'; if (!x.book.lessons[l]) throw err('not_found');
      for (const ch of [].concat(d.changes || [])) {
        const path = String(ch.path || ''), v = ch.value;
        if (kind === 'quiz') { if (path !== 'q.' + l) throw err('bad_content'); x.put('quiz', path, cleanQuestions(v), l); continue; }
        if (v && typeof v === 'object') { const m = new RegExp(`^lessons\\.${l}\\.([a-z]+)$`).exec(path); if (!m) throw err('bad_content'); x.put('book', path, cleanSection(m[1], v), l); continue; }
        if (!new RegExp(`^lessons\\.${l}(\\.[A-Za-z]+|\\.\\d+)+$`).test(path) || typeof v !== 'string' || v.length > 6000) throw err('bad_content');
        if (/\.pics\.\d+\.0$/.test(path) && !IMG_OK.test(v)) throw err('bad_content');
        if (pathGet(x.book, path) === null && !/\.(t|title)(\.\d+)?$/.test(path)) throw err('bad_content');
        x.put('book', path, v, l);
        if (path === `lessons.${l}.title` && Array.isArray(x.quiz.titles) && x.quiz.titles.length >= l) x.put('quiz', 'titles.' + (l - 1), v, l);
      }
      const fr = [].concat(d.fr || []).filter(p => String(p.en || '').trim()); if (fr.length) await x.needFr();
      for (const p of fr) { const en = String(p.en).trim(); x.put('fr', 'fr:' + en.slice(0, 120), { en, fr: String(p.fr || '').trim().slice(0, 1500) }, l); }
      await x.save(); return { saved: x.n };
    },
    async edit_revert(d) {
      const x = await openBook(String(d.id).split('.')[0]), h = x.hist.find(y => y.id === d.id); if (!h) throw err('not_found');
      const old = JSON.parse(h.old_value); if (h.kind === 'fr') await x.needFr();
      x.put(h.kind, h.path, old, h.lesson); if (h.kind === 'cat') x.titleOf = [x.info.subject, x.info.level].filter(Boolean).join(' · ');
      await x.save(); return {};
    },
    async edit_drafts() {
      adminOnly(); const out = [];
      for (const b of KEYS) { let q; try { q = (await bookDoc(b)).quiz.q || {}; } catch (e) { continue; } for (const l of Object.keys(q)) q[l].forEach((x, i) => { if (x.draft) out.push({ book: b, lesson: +l, qi: i, q: x.q[0], answer: x.t === 'match' ? '' : [].concat(x.c).map(j => (x.o[j] || [''])[0]).join(' / '), e: (x.e || [''])[0], en: (x.e || ['', ''])[1] || '' }); }); }
      return { drafts: out };
    },
    async edit_approve(d) {
      const x = await openBook(d.book), l = +d.lesson, arr = copy((x.quiz.q || {})[l] || []);
      arr.forEach((q, i) => { if ((d.qi === undefined || d.qi === 'all' || +d.qi === i) && q.draft) delete q.draft; });
      x.put('quiz', 'q.' + l, cleanQuestions(arr), l); await x.save(); return {};
    },
    async edit_image(fd) { return savePic(fd instanceof FormData ? fd.get('file') : fd.file); },
    async edit_recent() { adminOnly(); const r = await DB.get('libfull', '_recent'); return { recent: r ? JSON.parse(r.j) : [] }; },
    async lesson_add(d) {
      const x = await openBook(d.book), b = x.book, ui = +d.unit; const title = String(d.title || '').trim().slice(0, 300); if (!b.units[ui] || !title) throw err('bad_content');
      // a lesson number is never given twice, even after a new lesson was undone
      const id = Math.max(0, ...Object.keys(b.lessons).map(Number), ...[...x.eds.map(e => e.k === 'book' ? e.p : ''), ...x.hist.map(h => h.kind === 'book' ? h.path : '')].map(p => +(/^lessons\.(\d+)/.exec(p) || [0, 0])[1])) + 1;
      x.put('book', 'lessons.' + id, { title, t: [String(d.en || '').slice(0, 300), String(d.fr || '').slice(0, 300)], goals: [], read: [], apply: [], key: [] }, id);
      const units = copy(b.units); units[ui].lessons.splice(Math.max(0, Math.min(+d.pos || 0, units[ui].lessons.length)), 0, id);
      x.put('book', 'units', units, id); await x.save(); return { id };
    },
    async units_save(d) {
      const x = await openBook(d.book), inp = d.units; if (!Array.isArray(inp) || !inp.length || inp.length > 40) throw err('bad_content');
      const seen = new Set(); const units = inp.map((u, i) => { const ids = (u.lessons || []).map(Number); ids.forEach(id => { if (!x.book.lessons[id] || seen.has(id)) throw err('bad_content'); seen.add(id); }); return { title: String(u.title || '').trim().slice(0, 200) || 'الوحدة ' + arDig(i + 1), lessons: ids }; });
      x.put('book', 'units', units, null); await x.save(); return { saved: x.n };
    },
    async book_add(d) {
      adminOnly(); const f = bookFields(d), cat = copy(await RA.loadCatalog()); const key = 'x' + NOW().toString(36) + rnd(2).toLowerCase();
      cat.splice(Math.max(0, Math.min(+d.pos >= 0 ? +d.pos : cat.length, cat.length)), 0, { key, sub: 'new', ...f, title: f.subject + ' · ' + f.level, custom: true, lessons: 0, quiz: 0, units: 1, review: null, labels: [], order: [], quizLessons: [] });
      RA.catalog = cat; const x = await openBook(key, true); x.put('book', 'units', [{ title: 'الوحدة الأولى', lessons: [] }], null);
      try { await x.save(); } catch (e) { RA.catalog = null; throw e; } return { key };
    },
    async book_save(d) {
      const x = await openBook(d.key), f = bookFields(d), renamed = f.subject !== x.info.subject || f.level !== x.info.level;
      for (const [k, v] of Object.entries(f)) x.put('cat', k, v, null);
      if (renamed) x.titleOf = f.subject + ' · ' + f.level; await x.save(); return { key: d.key };
    },
    async book_order(d) {
      adminOnly(); const cat = await RA.loadCatalog(), keys = [].concat(d.keys || []).map(String); if (J(keys.slice().sort()) !== J(cat.map(b => b.key).sort())) throw err('bad_content');
      await DB.set('libmeta', 'catalog', await catDoc(keys.map(k => cat.find(b => b.key === k)))); return {};
    },
    // only books made here can be taken off the list; their text stays in the database
    async book_delete(d) {
      adminOnly(); const cat = await RA.loadCatalog(), b = cat.find(x => x.key === d.key); if (!b || !b.custom) throw err('forbidden');
      await DB.set('libmeta', 'catalog', await catDoc(cat.filter(x => x !== b))); return {};
    }
  });

  // ───────── importing the books from the library zip (admin) ─────────
  async function unzip(file, want) {
    const buf = new Uint8Array(await file.arrayBuffer()); const dv = new DataView(buf.buffer);
    let e = buf.length - 22; while (e >= 0 && dv.getUint32(e, true) !== 0x06054b50) e--;
    if (e < 0) throw err('bad_zip');
    let n = dv.getUint16(e + 10, true), off = dv.getUint32(e + 16, true); const out = {};
    for (let i = 0; i < n; i++) {
      if (dv.getUint32(off, true) !== 0x02014b50) throw err('bad_zip');
      const method = dv.getUint16(off + 10, true), csize = dv.getUint32(off + 20, true), nlen = dv.getUint16(off + 28, true), xlen = dv.getUint16(off + 30, true), clen = dv.getUint16(off + 32, true), loc = dv.getUint32(off + 42, true);
      const name = new TextDecoder().decode(buf.subarray(off + 46, off + 46 + nlen)); off += 46 + nlen + xlen + clen;
      const key = want(name); if (!key) continue;
      const start = loc + 30 + dv.getUint16(loc + 26, true) + dv.getUint16(loc + 28, true); const data = buf.subarray(start, start + csize);
      let raw = data;
      if (method === 8) raw = new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
      else if (method !== 0) throw err('bad_zip');
      out[key] = new TextDecoder().decode(raw);
    }
    return out;
  }
  async function importZip(file, free, log) {
    if (!P || !['admin'].includes(P.role)) throw err('forbidden');
    const files = await unzip(file, name => { let m = name.match(/api\/content\/(books|quiz)\/([a-z0-9]+)\.json$/); if (m) return m[1] + ':' + m[2]; if (/data\/fr\.json$/.test(name)) return 'fr'; return null; });
    const keys = Object.keys(files).filter(k => k.startsWith('books:')).map(k => k.slice(6)).sort();
    if (!keys.length) throw err('bad_zip');
    RA.catalog = null; let cat = copy(await RA.loadCatalog()); META.free = free;
    for (const key of keys) {
      const q = files['quiz:' + key] ? JSON.parse(files['quiz:' + key]) : { key, titles: [], q: {} }, raw = JSON.parse(files['books:' + key]);
      const ed = await DB.get('libfull', '_ed_' + key), eds = ed ? JSON.parse(ed.j) : [];
      for (const e of eds) if (e.k !== 'fr') pathSet(e.k === 'quiz' ? q : raw, e.p, e.v);
      const info = cat.find(b => b.key === key), b = finish(raw, q, info);
      await DB.batch(bookDocs(key, b, q, free));
      if (info) cat = cat.map(x => x === info ? entry(info, b) : x);
      log('✓ ' + (b.title || key) + (eds.length ? ' (مع تعديلاتك: ' + eds.length + ')' : ''));
    }
    // books made in the editor keep their text; only their free lessons are set again
    for (const c of cat.filter(c => c.custom)) { const f = await DB.get('libfull', c.key); if (f) await DB.batch(bookDocs(c.key, JSON.parse(f.j), JSON.parse(f.q), free)); }
    await DB.set('libmeta', 'catalog', await catDoc(cat));
    if (files.fr) {
      const fr = JSON.parse(files.fr);
      for (const c of cat) { const ed = await DB.get('libfull', '_ed_' + c.key); if (ed) for (const e of JSON.parse(ed.j)) if (e.k === 'fr' && e.v) { if (e.v.fr) fr[e.v.en] = e.v.fr; else delete fr[e.v.en]; } }
      await DB.set('libmeta', 'fr', { j: J(fr), at: NOW() }); log('✓ Français');
    }
    await DB.set('libmeta', 'info', { books: keys, free, at: NOW(), by: P.uid });
    for (const k of Object.keys(content)) delete content[k];
    return keys.length;
  }

  RA.FB = {
    ready,
    call: async (action, data) => { await ready; const f = A[action]; if (!f) throw err('unknown_action'); if (action !== 'me' && !P) { await resolve(); if (!P) throw err('login_required'); } try { return Object.assign({ ok: true }, await f(data || {})); } catch (e) { if (e && e.code === 'permission-denied') throw err('forbidden'); if (e && e.code === 'unavailable') throw err('offline'); throw e; } },
    content: async (kind, key) => (await bookDoc(key))[kind === 'book' ? 'book' : 'quiz'],
    importZip: (f, free, log) => importZip(f, free, log),
    fr: async () => { await ready; const d = await DB.get('libmeta', 'fr'); return d && d.j ? JSON.parse(d.j) : {}; },
    search: async () => { const out = []; for (const k of KEYS) { try { out.push(...(await bookDoc(k)).rows); } catch (e) {} } return { rows: out }; },
    catalog, pic,
    clear: () => { for (const k of Object.keys(content)) delete content[k]; cache = {}; },
    DB: () => DB, DEL
  };
})(window.RA);
