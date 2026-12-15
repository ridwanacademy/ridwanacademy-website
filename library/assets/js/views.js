/* Ridwan Academy Library — student-facing pages: login, home, library, book, search, notes, certificate, account, messages */
'use strict';
(function (RA) {
  const { esc, num, icon, api, $, $$ } = RA;

  // ───────────── login / sign up ─────────────
  RA.route('/login', async () => {
    if (RA.user) return RA.go('#/');
    document.getElementById('app').innerHTML = `<div class="auth">
      <div class="hero"><img src="img/logo-192.png" alt="شعار أكاديمية رضوان" width="96" height="96"><h1>مكتبة أكاديمية رضوان</h1>
        <p>كتب التوحيد والفقه والتجويد والأذكار والآداب في مكان واحد: اقرأ، واستمع، واختبر نفسك، وتابع تقدّمك.</p></div>
      <div class="panel"><div><div class="card" style="text-align:center">
        <h2 class="h2">ادخل بحسابك في منصة الأكاديمية</h2>
        <p class="sub">المكتبة تستخدم الحساب نفسه: الطالب، ووليّ الأمر، والمعلّم.</p>
        <a class="btn primary block" style="margin-top:14px" href="/app/?next=library">دخول · Sign in · Connexion</a>
        <p class="sub" style="margin-top:12px">ليس لديك حساب؟ تواصل مع الأكاديمية.</p></div></div></div></div>`;
  }, { public: true });

  // ───────────── home ─────────────
  RA.route('/', async () => {
    const role = RA.user.role;
    if (role === 'teacher') return RA.teacherHome();
    if (role === 'admin') return RA.adminHome();
    if (role === 'parent') return RA.parentHome();
    const [, h, cls, asg] = await Promise.all([RA.loadProgress(true), api('home'), api('classes'), api('assignments')]);
    RA.unread = h.unread || 0;
    const cat = RA.catalog || [];
    const mine = cat.filter(b => RA.books.includes(b.key));
    const u = RA.user;
    let cont = '';
    if (h.last) {
      const b = RA.bookInfo(h.last.book_key);
      if (b) {
        const bk = await RA.book(b.key).catch(() => null);
        const l = bk && bk.lessons[h.last.lesson];
        cont = `<a class="card continue" href="#/lesson/${b.key}/${h.last.lesson}">
          <div class="grow"><div class="kicker">تابع من حيث توقّفت</div><h2>${esc(l ? l.title : '')}</h2><div class="sub">${esc(b.title)}</div></div>
          <span class="btn gold">أكمل القراءة</span></a>`;
      }
    } else {
      const first = mine[0] || cat[0];
      if (first) cont = `<a class="card continue" href="#/book/${first.key}"><div class="grow"><div class="kicker">ابدأ رحلتك</div><h2>${esc(first.title)}</h2><div class="sub">الدرس الأول ينتظرك</div></div><span class="btn gold">ابدأ الآن</span></a>`;
    }
    const live = cls.classes.filter(c => c.live_url).map(c => `<div class="card live"><span class="dotlive"></span><div class="grow"><b>الدرس المباشر: ${esc(c.name)}</b><div class="sub">${esc(c.teacher)}${c.live_time ? ' · ' + esc(c.live_time) : ''}</div></div>
      <a class="btn primary small" href="${esc(c.live_url)}" target="_blank" rel="noopener">${icon('live', 18)} انضم</a></div>`).join('');
    const today = new Date().toISOString().slice(0, 10);
    const todo = asg.assignments.filter(a => !+a.completed);
    const asgHtml = todo.length ? todo.slice(0, 6).map(a => {
      const b = RA.bookInfo(a.book_key); const late = a.due && a.due < today;
      return `<a class="lessonrow" href="#/lesson/${a.book_key}/${a.lesson}"><span class="num open">${num(a.lesson)}</span>
        <span class="t" style="font-family:var(--ui);font-size:15px"><b>${esc(b ? b.title : a.book_key)}</b><small>${a.note ? esc(a.note) : 'اقرأ الدرس ثم اختبر نفسك'}</small></span>
        ${a.due ? `<span class="pill ${late ? 'red' : 'gold'}">${late ? 'متأخر' : 'حتى'} ${esc(a.due)}</span>` : ''}</a>`;
    }).join('') : '<p class="empty">لا توجد واجبات الآن. أحسنت!</p>';
    const books = mine.length ? mine.map(b => { const s = RA.bookStats(b.key); return `<a class="card" href="#/book/${b.key}" style="display:flex;gap:12px;align-items:center">
        <span class="num" style="background:${b.color};color:#fff">${esc(b.subject.charAt(0))}</span>
        <span class="grow"><b>${esc(b.title)}</b><div class="bar" style="margin:6px 0"><i style="width:${s.pct}%"></i></div><span class="sub">${num(s.done)} من ${num(s.total)} درسًا · ${RA.starsHtml(Math.min(3, Math.round(s.stars / Math.max(1, s.done))))}</span></span></a>`; }).join('')
      : `<div class="card"><p>لم تفتح أي كتاب بعد. أدخل رمز الوصول الذي أعطتك إيّاه الأكاديمية.</p><button class="btn gold" data-redeem>${icon('key', 18)} أدخل رمز الوصول</button></div>`;
    const badges = RA.badges();
    const w = RA.page('الرئيسية', `
      <div class="hello"><h1 class="h1">السلام عليكم، ${esc(u.name.split(' ')[0])}</h1>
        <span class="streak" title="أيام متتالية من التعلّم">🔥 ${+h.streak > 1 ? num(h.streak) + ' أيام متتالية' : 'يومك الأول — عُد غدًا لتبدأ سلسلتك'}</span></div>
      <div class="stack" style="margin-top:14px">${cont}${live}</div>
      <div class="grid g2" style="margin-top:16px">
        <section class="card"><div class="row" style="justify-content:space-between"><h2 class="h2">واجباتي</h2><span class="pill gold">${num(todo.length)}</span></div><div style="margin:8px -18px -18px">${asgHtml}</div></section>
        <section class="card col"><h2 class="h2">مراجعتي اليوم</h2>
          ${h.review_due ? `<p>عندك <b>${num(h.review_due)}</b> سؤالًا أخطأت فيها سابقًا. راجعها الآن لتثبت في ذاكرتك.</p><a class="btn primary" href="#/review">${icon('review', 18)} ابدأ المراجعة</a>`
            : '<p class="sub">لا توجد أسئلة للمراجعة اليوم. الأسئلة التي تخطئ فيها تعود إليك بعد يوم، ثم بعد ٣ أيام، ثم بعد أسبوع.</p>'}
          ${RA.unread ? `<a class="btn" href="#/messages">${icon('mail', 18)} رسائل جديدة من المعلّم (${num(RA.unread)})</a>` : ''}
          ${h.recordings_reviewed ? `<a class="btn" href="#/me">${icon('mic', 18)} المعلّم استمع إلى ${num(h.recordings_reviewed)} من تسجيلاتك</a>` : ''}
        </section>
      </div>
      <div class="section-title"><h2 class="h2">كتبي وتقدّمي</h2><a href="#/library">كل الكتب ←</a></div>
      <div class="grid g2">${books}</div>
      ${badges.length ? `<div class="section-title"><h2 class="h2">أوسمتي</h2></div><div class="card badges">${badges.map(b => `<span class="badge-ic"><i>${b.icon}</i>${esc(b.name)}</span>`).join('')}</div>` : ''}
    `);
    const r = $('[data-redeem]', w); if (r) r.onclick = () => RA.redeemDialog();
  });

  // Badges: a medal for each finished unit and a crown for each finished book.
  RA.badges = () => {
    const out = [];
    for (const b of RA.catalog || []) {
      const m = (RA.progress || {})[b.key]; if (!m) continue;
      const bk = RA.bookCache && RA.bookCache[b.key];
      const s = RA.bookStats(b.key);
      if (s.total && s.done >= s.total) out.push({ icon: '👑', name: 'أتممتُ ' + b.subject + ' ' + b.level.replace('المستوى ', '') });
      else if (s.done >= 5) out.push({ icon: '🏅', name: num(s.done) + ' دروس في ' + b.subject });
    }
    return out;
  };

  RA.redeemDialog = (preset) => RA.modal('أدخل رمز الوصول', `<form><p class="sub">الرمز يفتح لك كتابًا كاملًا. تحصل عليه من الأكاديمية بعد الاشتراك.</p>
      <label class="f" for="rc">رمز الوصول</label><input id="rc" class="input code" name="code" placeholder="RDW-XXXX-XXXX" value="${esc(preset || '')}" autocapitalize="characters" required>
      <div class="err" hidden></div><button class="btn primary block" style="margin-top:14px">افتح الكتاب</button></form>`, (m, close) => {
    const f = $('form', m);
    f.onsubmit = async e => {
      e.preventDefault();
      try {
        const r = await api('code_redeem', { code: f.code.value });
        const me = await api('me'); RA.books = me.books; RA.clearContent();
        close(); RA.toast('تمّ فتح الكتاب. بالتوفيق!');
        RA.go(r.book && r.book !== 'ALL' ? '#/book/' + r.book : '#/library');
      } catch (x) { const er = $('.err', f); er.textContent = RA.errText(x); er.hidden = false; }
    };
  });

  // ───────────── library ─────────────
  RA.route('/library', async (q) => {
    const cat = RA.catalog || [];
    if (RA.user.role === 'student') await RA.loadProgress();
    let subj = RA.store.get('libSubj', 'all');
    const subjects = [...new Set(cat.map(b => b.subject))];
    const w = RA.page('المكتبة', '');
    const draw = () => {
      const list = cat.filter(b => subj === 'all' || b.subject === subj);
      w.innerHTML = `<div class="row" style="justify-content:space-between"><div><h1 class="h1">مكتبة أكاديمية رضوان</h1><p class="sub">${num(cat.length)} كتابًا · اختر كتابًا لتبدأ</p></div>
          ${RA.user.role === 'student' ? `<button class="btn gold" data-redeem>${icon('key', 18)} عندي رمز وصول</button>` : ''}</div>
        <div class="row" role="group" aria-label="المواد" style="margin:14px 0;gap:8px">
          <button class="chip ${subj === 'all' ? 'on' : ''}" data-s="all">كل الكتب</button>
          ${subjects.map(s => `<button class="chip ${subj === s ? 'on' : ''}" data-s="${esc(s)}">${esc(s)}</button>`).join('')}</div>
        <div class="g-books">${list.map(b => { const s = RA.user.role === 'student' ? RA.bookStats(b.key) : null;
          return `<a class="bookcard" href="#/book/${b.key}">${RA.coverHtml(b)}
            ${s ? `<div class="bar"><i style="width:${s.pct}%"></i></div>` : ''}
            <div class="meta"><span>${num(b.quiz)} درسًا</span>${s && s.done ? `<span>${num(s.done)} مكتمل</span>` : `<span>${num(b.units)} وحدات</span>`}</div></a>`; }).join('')}</div>`;
      $$('[data-s]', w).forEach(c => c.onclick = () => { subj = c.dataset.s; RA.store.set('libSubj', subj); draw(); });
      const r = $('[data-redeem]', w); if (r) r.onclick = () => RA.redeemDialog();
    };
    draw();
  });

  // ───────────── book contents ─────────────
  RA.route('/book/:key', async (key) => {
    const [bk] = await Promise.all([RA.book(key), RA.user.role === 'student' ? RA.loadProgress() : null]);
    RA.bookCache = RA.bookCache || {}; RA.bookCache[key] = bk;
    const info = RA.bookInfo(key);
    const stu = RA.user.role === 'student';
    const asg = stu ? (await api('assignments')).assignments.filter(a => a.book_key === key) : [];
    const s = stu ? RA.bookStats(key) : null;
    const open = RA.canOpen(key, 9999);
    let next = 1;
    if (stu) for (const n of bk.quizLessons) { if (!+(RA.prog(key, n) || {}).completed) { next = n; break; } next = n; }
    const lessonRow = n => {
      const l = bk.lessons[n]; const p = RA.prog(key, n) || {};
      const can = RA.canOpen(key, n);
      const due = asg.find(a => +a.lesson === n && !+a.completed);
      const isReview = !!l.checks || (bk.labels[n - 1] === '✓');
      let cls = 'num', mark = esc(bk.labels[n - 1] || num(n));
      if (+p.completed) { cls += ' done'; mark = icon('check', 18); } else if (p.opened_at) cls += ' open';
      return `<a class="lessonrow" href="#/lesson/${key}/${n}"><span class="${cls}">${mark}</span>
        <span class="t">${esc(l.title)}<small>${esc(RA.tr(l.t, 0) || '')}</small></span>
        ${due ? `<span class="pill gold">واجب</span>` : ''}${+p.stars ? RA.starsHtml(+p.stars) : ''}
        ${!can ? `<span class="pill gray">${icon('lock', 14)}</span>` : (n <= (RA.free || 0) && !open && !RA.isStaff() ? '<span class="pill">مجاني</span>' : '')}
        ${isReview ? '<span class="pill gold">تقويم</span>' : ''}</a>`;
    };
    const unitDone = u => stu && u.lessons.filter(n => bk.quizLessons.includes(n)).every(n => +(RA.prog(key, n) || {}).completed);
    const w = RA.page(info.title, `
      <div class="bookhead">${RA.coverHtml(info)}
        <div class="col" style="gap:8px"><h1 class="h1">${esc(info.subject)}</h1><div class="sub">${esc(info.level)} · ${num(info.quiz)} درسًا · ${num(info.units)} وحدات</div>
          ${s ? `<div class="bar"><i style="width:${s.pct}%"></i></div><div class="sub">أكملت ${num(s.done)} من ${num(s.total)} (${num(s.pct)}٪)</div>` : ''}
          <div class="row">${open ? `<a class="btn primary" href="#/lesson/${key}/${next}">${s && s.done ? 'تابع الدرس ' + num(next) : 'ابدأ الدرس الأول'}</a>`
            : `<a class="btn primary" href="#/lesson/${key}/1">جرّب الدرس الأول مجانًا</a>${stu ? `<button class="btn gold" data-redeem>${icon('key', 18)} افتح الكتاب برمز</button>` : ''}`}
            ${s && s.total && s.done >= s.total ? `<a class="btn gold" href="#/cert/${key}">${icon('cert', 18)} شهادتي</a>` : ''}</div></div></div>
      <div class="stack" style="margin-top:18px">${bk.units.map((u, i) => `<details class="card unit" ${i < 2 || u.lessons.includes(next) ? 'open' : ''}>
        <summary>${unitDone(u) ? '🏅' : ''}<span>${esc(u.title)}</span><span class="pill gray">${num(u.lessons.length)}</span><span class="chev">▾</span></summary>
        ${u.lessons.map(lessonRow).join('')}
        ${u.lessons.filter(n => bk.quizLessons.includes(n)).length > 1 && RA.canOpen(key, u.lessons[u.lessons.length - 1]) ? `<div class="lessonrow" style="justify-content:flex-end"><a class="btn small" href="#/unit/${key}/${i}">${icon('quiz', 18)} اختبار الوحدة</a></div>` : ''}
      </details>`).join('')}</div>`, { back: '#/library' });
    const r = $('[data-redeem]', w); if (r) r.onclick = () => RA.redeemDialog();
  });

  // ───────────── search across the books ─────────────
  const norm = s => String(s || '').replace(/[ً-ٰٟۖ-ۭـ]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي').toLowerCase();
  RA.norm = norm;
  let searchRows = null;
  const SECN = { t: 'عنوان الدرس', goals: 'الأهداف', before: 'نربطها بما سبق', after: 'نربطها بما بعدها', pics: 'الصورة تشرح', read: 'أقرأ', learn: 'أتعلّم', apply: 'أطبّق', light: 'إضاءة', family: 'تحدّي الأسرة', key: 'أهم ما تعلّمت', words: 'كلماتي الجديدة', letters: 'حروف الحكم', tables: 'الجداول', checks: 'التقويم' };
  RA.SECN = SECN;
  RA.route('/search', async (query) => {
    const w = RA.page('البحث في الكتب', `<h1 class="h1">البحث في الكتب</h1><p class="sub">اكتب كلمة أو جملة، مع التشكيل أو بدونه.</p>
      <form class="row" style="margin:12px 0"><input class="input grow" name="q" type="search" placeholder="مثال: الوضوء، الإخلاص، النون الساكنة" value="${esc(query.q || '')}" aria-label="كلمة البحث"><button class="btn primary">${icon('search', 18)} بحث</button></form>
      <div class="row" role="group" aria-label="نطاق البحث" style="gap:8px" id="scopes"></div><div id="res" style="margin-top:14px"><p class="empty">جارٍ تحميل الفهرس…</p></div>`);
    if (!searchRows) searchRows = (await api('search')).rows.map(r => r.concat([norm(r[3])]));
    let scope = query.s || 'all';
    const subjects = [...new Set((RA.catalog || []).map(b => b.subject))];
    const f = $('form', w);
    const run = () => {
      const term = f.q.value.trim(); const nt = norm(term);
      $('#scopes', w).innerHTML = ['all', ...subjects].map(s => `<button type="button" class="chip ${scope === s ? 'on' : ''}" data-s="${esc(s)}">${s === 'all' ? 'كل الكتب' : esc(s)}</button>`).join('');
      $$('[data-s]', w).forEach(c => c.onclick = () => { scope = c.dataset.s; run(); });
      const res = $('#res', w);
      if (nt.length < 2) { res.innerHTML = '<p class="empty">اكتب كلمتين أو حرفين على الأقل.</p>'; return; }
      const hits = searchRows.filter(r => r[5].includes(nt) && (scope === 'all' || (RA.bookInfo(r[0]) || {}).subject === scope)).slice(0, 200);
      res.innerHTML = `<p class="sub">${num(hits.length)}${hits.length === 200 ? '+' : ''} نتيجة</p>` + (hits.length ? `<div class="stack">${hits.map(r => {
        const b = RA.bookInfo(r[0]) || { title: r[0], color: '#999' };
        return `<a class="card hit" href="#/lesson/${r[0]}/${r[1]}?sec=${r[2]}&hl=${encodeURIComponent(term)}"><span style="width:6px;align-self:stretch;border-radius:3px;background:${b.color}"></span>
          <span class="grow"><span class="where">${esc(b.title)} · الدرس ${num(r[1])} · ${esc(SECN[r[2]] || '')}</span><div class="ar">${RA.highlight(r[3], term)}</div></span></a>`; }).join('')}</div>` : '<p class="empty">لا توجد نتائج. جرّب كلمة أخرى.</p>');
    };
    f.onsubmit = e => { e.preventDefault(); history.replaceState(null, '', '#/search?q=' + encodeURIComponent(f.q.value)); run(); };
    run();
  });
  // Highlight a term inside Arabic text while ignoring diacritics.
  RA.highlight = (text, term) => {
    const nt = norm(term); if (!nt) return esc(text);
    let map = [], plain = '';
    for (let i = 0; i < text.length; i++) { const n = norm(text[i]); for (const ch of n) { plain += ch; map.push(i); } }
    const at = plain.indexOf(nt);
    if (at < 0) return esc(text);
    const s = map[at], e = map[at + nt.length - 1] + 1;
    let end = e; while (end < text.length && /[ً-ٰٟ]/.test(text[end])) end++;
    return esc(text.slice(0, s)) + '<mark>' + esc(text.slice(s, end)) + '</mark>' + esc(text.slice(end));
  };

  // ───────────── notes ─────────────
  RA.route('/notes', async (query) => {
    let notes = (await api('notes')).notes;
    let cur = query.new ? { id: 0, book_key: query.book || '', lesson: query.lesson || '', title: '', body: '', color: '#FFF4CC' } : (notes[0] || null);
    let filter = '';
    const w = RA.page('ملاحظاتي', '');
    const COLORS = ['#FFF4CC', '#E3F2E9', '#E4F2F7', '#F9E1EA'];
    const draw = () => {
      const list = notes.filter(n => !filter || RA.norm(n.title + n.body).includes(RA.norm(filter)));
      w.innerHTML = `<div class="row" style="justify-content:space-between"><h1 class="h1">دفتر ملاحظاتي</h1><button class="btn gold" data-new>${icon('plus', 18)} ملاحظة جديدة</button></div>
        <div class="notes-layout" style="margin-top:14px">
          <aside class="col"><input class="input" placeholder="ابحث في ملاحظاتي…" value="${esc(filter)}" data-filter aria-label="بحث في الملاحظات">
            ${list.length ? list.map(n => { const b = RA.bookInfo(n.book_key); return `<button class="notecard ${cur && cur.id === n.id ? 'on' : ''}" style="background:${esc(n.color || '#fff')}" data-id="${n.id}">
              <b>${esc(n.title || 'بلا عنوان')}</b>${b ? `<span class="sub">${esc(b.title)}${n.lesson ? ' · الدرس ' + num(n.lesson) : ''}</span>` : ''}<p>${esc(n.body)}</p></button>`; }).join('') : '<p class="empty">لا توجد ملاحظات بعد.</p>'}</aside>
          <section class="card">${cur ? `<form class="col" style="gap:4px">
            <label class="f" for="nt">عنوان الملاحظة</label><input class="input" id="nt" name="title" value="${esc(cur.title)}">
            <div class="row"><div class="grow"><label class="f" for="nb">الكتاب</label><select class="input" id="nb" name="book"><option value="">بلا كتاب</option>${(RA.catalog || []).map(b => `<option value="${b.key}" ${b.key === cur.book_key ? 'selected' : ''}>${esc(b.title)}</option>`).join('')}</select></div>
              <div style="width:110px"><label class="f" for="nl">الدرس</label><input class="input" id="nl" name="lesson" type="number" min="1" value="${esc(cur.lesson || '')}"></div></div>
            <label class="f">لون الملاحظة</label><div class="row">${COLORS.map(c => `<button type="button" class="swatch ${cur.color === c ? 'on' : ''}" style="background:${c}" data-c="${c}" aria-label="لون"></button>`).join('')}</div>
            <label class="f" for="nx">نص الملاحظة</label><textarea class="input" id="nx" name="body" style="min-height:220px;background:${esc(cur.color)};font-family:var(--read);font-size:20px">${esc(cur.body)}</textarea>
            <div class="row" style="margin-top:10px"><button class="btn primary">حفظ</button>${cur.id ? `<button type="button" class="btn danger" data-del>حذف</button>` : ''}
              ${cur.book_key && cur.lesson ? `<a class="btn" href="#/lesson/${cur.book_key}/${cur.lesson}">افتح الدرس</a>` : ''}</div></form>` : '<p class="empty">اختر ملاحظة أو أنشئ واحدة جديدة.</p>'}</section></div>`;
      $('[data-new]', w).onclick = () => { cur = { id: 0, book_key: '', lesson: '', title: '', body: '', color: COLORS[0] }; draw(); };
      const fi = $('[data-filter]', w); fi.oninput = () => { filter = fi.value; const pos = fi.selectionStart; draw(); const f2 = $('[data-filter]', w); f2.focus(); f2.setSelectionRange(pos, pos); };
      $$('[data-id]', w).forEach(b => b.onclick = () => { cur = notes.find(n => n.id == b.dataset.id); draw(); });
      $$('[data-c]', w).forEach(b => b.onclick = () => { const f = $('form', w); Object.assign(cur, { title: f.title.value, body: f.body.value, book_key: f.book.value, lesson: f.lesson.value, color: b.dataset.c }); draw(); });
      const form = $('form', w);
      if (form) form.onsubmit = async e => {
        e.preventDefault();
        const d = { id: cur.id || 0, title: form.title.value, body: form.body.value, book: form.book.value, lesson: form.lesson.value, color: cur.color };
        try { const r = await api('note_save', d); RA.toast('حُفظت الملاحظة'); notes = (await api('notes')).notes; cur = notes.find(n => n.id == r.id) || null; draw(); }
        catch (x) { RA.toast(RA.errText(x)); }
      };
      const del = $('[data-del]', w);
      if (del) del.onclick = async () => { if (!(await RA.confirm('حذف هذه الملاحظة؟', 'احذف'))) return; await api('note_delete', { id: cur.id }); notes = notes.filter(n => n.id !== cur.id); cur = notes[0] || null; draw(); };
    };
    draw();
  });

  // ───────────── certificate ─────────────
  RA.route('/cert/:key', async (key) => {
    await RA.loadProgress();
    const info = RA.bookInfo(key); const s = RA.bookStats(key);
    const done = s.total && s.done >= s.total;
    RA.page('الشهادة', `<div class="card empty" style="max-width:600px;margin:20px auto"><div style="font-size:52px">${done ? '🎉' : '📘'}</div>
      ${done ? `<h1 class="h2">مبارك! أتممت ${esc(info.title)}</h1><p>أخبرنا معلّمك تلقائيًا. يرشّحك المعلّم، ويعتمد المدير والإدارة، ثم تصدر شهادتك الرسمية من الأكاديمية وتظهر في لوحة الشرف بإذن الله.</p>`
        : `<p>تُصدر الأكاديمية الشهادة بعد إكمال كل دروس الكتاب بنجاح (${num(s.done)} من ${num(s.total)}).</p>`}
      <div class="row" style="justify-content:center"><a class="btn primary" href="#/book/${key}">العودة إلى الكتاب</a>${done ? '<a class="btn" href="/app/">منصة الأكاديمية</a>' : ''}</div></div>`, { back: '#/book/' + key });
  });

  // ───────────── account ─────────────
  RA.route('/me', async () => {
    const u = RA.user;
    const roleName = { student: 'طالب', teacher: 'معلّم', admin: 'إدارة', parent: 'وليّ أمر' }[u.role] || '';
    const w = RA.page('حسابي', `<h1 class="h1">حسابي</h1>
      <div class="grid g2" style="margin-top:14px">
        <section class="card col"><h2 class="h2">${esc(u.name)}</h2><p class="sub">${esc(roleName)} · <span dir="ltr">${esc(u.email || '')}</span></p>
          <p class="sub">الاسم وكلمة المرور تُغيَّر من منصة الأكاديمية.</p><a class="btn" href="/app/">منصة الأكاديمية</a></section>
        ${u.role === 'student' ? `<section class="card col"><h2 class="h2">رموز الوصول</h2><p class="sub">الكتب المفتوحة: ${esc((RA.books || []).map(k => (RA.bookInfo(k) || {}).title).join('، ') || 'لا شيء بعد')}</p><button class="btn gold" data-redeem>${icon('key', 18)} أدخل رمزًا</button></section>` : ''}
        ${RA.kids && RA.kids.length ? `<section class="card col"><h2 class="h2">اقرأ مع</h2>${RA.kids.map(k => `<button class="btn" data-act="${esc(k.id)}">📖 ${esc(k.name)}</button>`).join('')}</section>` : ''}
      </div>
      <button class="btn danger" style="margin-top:18px" data-out>${icon('out', 18)} تسجيل الخروج</button>`);
    const rd = $('[data-redeem]', w); if (rd) rd.onclick = () => RA.redeemDialog();
    $$('[data-act]', w).forEach(b => b.onclick = () => RA.actAs(b.dataset.act));
    $('[data-out]', w).onclick = () => RA.logout();
  });

  // ───────────── messages ─────────────
  RA.route('/messages', async () => { location.href = '/app/'; return false; });
})(window.RA);
