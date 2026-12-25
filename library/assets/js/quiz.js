/* Ridwan Academy Library — quizzes: lesson quiz, unit test and spaced review */
'use strict';
(function (RA) {
  const { esc, num, icon, api, $, $$ } = RA;
  const LET = ['أ', 'ب', 'ج', 'د', 'هـ', 'و'];
  const GENERIC = ['أَحْسَنْتَ!', 'أحسنت!', 'أَحْسَنْتِ!'];

  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  // Each question gets a fresh order of options every attempt.
  const mix = q => {
    if (q.t === 'mc' || q.t === 'multi') {
      const p = shuffle([...q.o.keys()]);
      const m = { ...q, o: p.map(k => q.o[k]), perm: p };
      if (q.c !== undefined) m.c = q.t === 'mc' ? p.indexOf(q.c) : q.c.map(k => p.indexOf(k));
      return m;
    }
    if (q.t === 'tf') return { ...q, perm: [0, 1] };
    if (q.t === 'match' && q.left) return { ...q };   // students: the server already shuffled the right column
    if (q.t === 'match') { let p = shuffle([...q.pairs.keys()]); if (p.every((v, i) => v === i) && p.length > 1) p = p.map(v => (v + 1) % p.length); return { ...q, order: p }; }
    return q;
  };

  RA.route('/quiz/:key/:n', async (key, nStr) => {
    const n = +nStr;
    const [qd, bk] = await Promise.all([RA.quizData(key), RA.book(key), RA.loadFR().catch(() => null)]);
    const qs = qd.q[n];
    if (!qs) { RA.page('الاختبار', `<div class="card empty"><p>هذا الدرس يُفتح برمز الوصول.</p><a class="btn" href="#/book/${key}">فهرس الكتاب</a></div>`, { back: '#/book/' + key }); return; }
    const items = qs.map((q, qi) => ({ q, book: key, lesson: n, qi }));
    runQuiz({ title: 'اختبار الدرس ' + (bk.labels[n - 1] || num(n)), sub: bk.lessons[n].title, items, kind: 'lesson', book: key, lesson: n, back: '#/lesson/' + key + '/' + n, nextHref: nextLesson(bk, n) });
  });

  RA.route('/unit/:key/:u', async (key, uStr) => {
    const [qd, bk] = await Promise.all([RA.quizData(key), RA.book(key), RA.loadFR().catch(() => null)]);
    const unit = bk.units[+uStr];
    const items = [];
    for (const l of unit.lessons) (qd.q[l] || []).forEach((q, qi) => items.push({ q, book: key, lesson: l, qi }));
    if (!items.length) return RA.go('#/book/' + key);
    runQuiz({ title: 'اختبار ' + unit.title.split(':')[0], sub: unit.title, items: shuffle(items).slice(0, 12), kind: 'unit', book: key, lesson: unit.lessons[0], back: '#/book/' + key });
  });

  RA.route('/review', async () => {
    const r = await api('review_due');
    if (!r.due.length) {
      RA.page('مراجعتي', `<h1 class="h1">مراجعتي</h1><div class="card empty" style="margin-top:14px"><div style="font-size:48px">🌿</div><p>لا توجد أسئلة للمراجعة الآن.${r.later ? ` عندك ${num(r.later)} سؤالًا ستعود إليك في الأيام القادمة.` : ''}</p>
        <p class="sub">كل سؤال تخطئ فيه يعود إليك بعد يوم، ثم بعد ٣ أيام، ثم بعد أسبوع، حتى تتقنه.</p><a class="btn primary" href="#/">الرئيسية</a></div>`);
      return;
    }
    await RA.loadFR().catch(() => null);
    const items = [];
    for (const d of r.due.slice(0, 15)) {
      const qd = await RA.quizData(d.book_key).catch(() => null);
      const q = qd && qd.q[d.lesson] && qd.q[d.lesson][d.qi];
      if (q) items.push({ q, book: d.book_key, lesson: +d.lesson, qi: +d.qi });
    }
    if (!items.length) return RA.go('#/');
    runQuiz({ title: 'مراجعتي اليوم', sub: num(items.length) + ' أسئلة أخطأت فيها سابقًا', items: shuffle(items), kind: 'review', book: items[0].book, lesson: items[0].lesson, back: '#/' });
  });

  function nextLesson(bk, n) { const all = bk.quizLessons; const i = all.indexOf(n); return i >= 0 && all[i + 1] ? '#/lesson/' + bk.key + '/' + all[i + 1] : null; }

  async function runQuiz(cfg) {
    const staff = RA.isStaff();
    const list = cfg.items.map(it => ({ ...it, q: mix(it.q) }));
    const st = { i: 0, picked: null, sel: {}, checked: false, mSel: null, matched: {}, mistakes: 0, wrongFlash: false, results: [], raw: [], showKey: false, res: null, pending: false };
    // Students' quizzes come without the answers: each answer is checked by the server (remote).
    const remote = q => q.t === 'match' ? !!q.left : q.c === undefined;
    const NET = e => RA.toast(e && e.code === 'offline' ? 'تحتاج اتصالًا بالإنترنت لتصحيح الإجابة.' : RA.errText(e));
    const check = (it, data) => api('quiz_check', Object.assign({ book: it.book, lesson: it.lesson, qi: it.qi }, data));
    const w = RA.page(cfg.title, '', { back: cfg.back });
    const T = p => RA.trQuiz(p && p[1]);

    const draw = () => {
      if (st.i >= list.length) return finish();
      const it = list[st.i], q = it.q;
      let answered = false, correct = false;
      const R = remote(q);
      if (q.t === 'mc' || q.t === 'tf') { answered = st.picked !== null && (!R || !!st.res); correct = R ? !!(st.res && st.res.right) : st.picked === q.c; }
      if (q.t === 'multi') { answered = st.checked && (!R || !!st.res); correct = R ? !!(st.res && st.res.right) : Object.keys(st.sel).filter(k => st.sel[k]).map(Number).sort().join() === q.c.slice().sort().join(); }
      if (q.t === 'match') { const n = R ? q.left.length : q.pairs.length; answered = Object.keys(st.matched).length === n && (!R || !!q.e || st.res !== null); correct = answered && st.mistakes === 0; }
      const kind = { mc: 'اختر الإجابة الصحيحة', tf: 'صحّ أو خطأ', multi: 'اختر كل الإجابات الصحيحة', match: 'صِل كل عبارة بما يناسبها' }[q.t];
      let body = '';
      if (q.t !== 'match') {
        body = `<div class="opts">${q.o.map((o, k) => {
          const isRight = q.c === undefined ? false : q.t === 'multi' ? q.c.includes(k) : k === q.c;
          const on = q.t === 'multi' ? !!st.sel[k] : st.picked === k;
          let cls = 'opt', mark = q.t === 'multi' ? (on ? '✓' : '') : LET[k];
          if (!answered && on) cls += ' sel';
          if (answered && isRight) { cls += ' right'; mark = '✓'; } else if (answered && on) { cls += ' wrong'; mark = '✗'; }
          if (st.showKey && isRight && !answered) cls += ' key';
          if (st.pending && on) cls += ' checking';
          return `<button class="${cls}" data-o="${k}" ${answered || st.pending ? 'disabled' : ''} aria-pressed="${on}"><span class="k">${mark}</span><span class="grow"><span class="ar">${esc(o[0])}</span>${T(o) ? `<span class="trl" style="display:block">${esc(T(o))}</span>` : ''}</span></button>`;
        }).join('')}</div>${q.t === 'multi' && !answered ? `<button class="btn primary block" style="margin-top:12px" data-check ${Object.values(st.sel).some(Boolean) ? '' : 'disabled'}>تحقّق من إجابتي</button>` : ''}`;
      } else {
        const L = R ? q.left : q.pairs.map(p => p[0]), RT = R ? q.right : null;
        const usedR = R ? new Set(Object.values(st.matched)) : null;
        const left = !R ? null : L.map((p, k) => `<button class="opt ${st.matched[k] !== undefined ? 'right' : st.mSel === k ? 'sel' : ''}" data-l="${k}" ${st.matched[k] !== undefined || st.pending ? 'disabled' : ''}><span class="grow"><span class="ar">${esc(p[0])}</span>${T(p) ? `<span class="trl" style="display:block">${esc(T(p))}</span>` : ''}</span></button>`).join('');
        const right = !R ? null : RT.map((p, k) => `<button class="opt ${usedR.has(k) ? 'right' : ''}" data-r="${k}" ${usedR.has(k) || st.pending ? 'disabled' : ''}><span class="grow"><span class="ar">${esc(p[0])}</span>${T(p) ? `<span class="trl" style="display:block">${esc(T(p))}</span>` : ''}</span></button>`).join('');
        const left0 = R ? left : q.pairs.map((p, k) => `<button class="opt ${st.matched[k] ? 'right' : st.mSel === k ? 'sel' : ''}" data-l="${k}" ${st.matched[k] ? 'disabled' : ''}><span class="grow"><span class="ar">${esc(p[0][0])}</span>${T(p[0]) ? `<span class="trl" style="display:block">${esc(T(p[0]))}</span>` : ''}</span></button>`).join('');
        const right0 = R ? right : q.order.map(k => `<button class="opt ${st.matched[k] ? 'right' : (st.showKey && st.mSel === k ? 'key' : '')}" data-r="${k}" ${st.matched[k] ? 'disabled' : ''}><span class="grow"><span class="ar">${esc(q.pairs[k][1][0])}</span>${T(q.pairs[k][1]) ? `<span class="trl" style="display:block">${esc(T(q.pairs[k][1]))}</span>` : ''}</span></button>`).join('');
        body = `<p class="sub" style="margin-top:10px">اختر عبارة من اليمين، ثم ما يناسبها من اليسار.${st.wrongFlash ? ' <b style="color:var(--red)">ليست هذه، حاول مرة أخرى.</b>' : ''}</p><div class="match"><div class="col">${left0}</div><div class="col">${right0}</div></div>`;
      }
      let fb = '';
      if (answered) {
        const ex = q.e && !GENERIC.includes(q.e[0]) ? q.e : null;
        fb = `<div class="fb ${correct ? 'good' : 'bad'}"><span style="font-size:28px">${correct ? '🌟' : '💡'}</span><div class="grow">
          <b>${correct ? 'أحسنت! إجابة صحيحة.' : (q.t === 'match' ? 'أتممتها، لكن مع ' + num(st.mistakes) + ' محاولة خاطئة.' : 'ليست هذه. الإجابة الصحيحة مُظلَّلة بالأخضر.')}</b>
          ${ex ? `<div class="ar">${esc(ex[0])}</div>${T(ex) ? `<div class="trl">${esc(T(ex))}</div>` : ''}` : ''}
          ${!correct ? `<div data-why class="sub" style="margin-top:6px"></div><a class="btn small" style="margin-top:8px" href="#/lesson/${it.book}/${it.lesson}">${icon('books', 16)} اقرأ هذا في الدرس</a>` : ''}
        </div></div><button class="btn primary block" style="margin-top:12px;min-height:54px" data-next>${st.i < list.length - 1 ? 'السؤال التالي' : 'النتيجة'}</button>`;
      }
      w.innerHTML = `<div class="quiz">
        <div class="qhead"><div><h1 class="h2">${esc(cfg.title)}</h1><div class="sub">${esc(cfg.sub || '')}</div></div>
          ${staff ? `<button class="btn small ${st.showKey ? 'primary' : ''}" data-key aria-pressed="${st.showKey}">${icon('eye', 16)} مفتاح الإجابات</button>` : ''}</div>
        <div class="steps">${list.map((_, k) => `<i class="${k < st.i ? (st.results[k] ? 'done' : 'on') : k === st.i ? 'on' : ''}" style="${k < st.i && !st.results[k] ? 'background:var(--red)' : ''}"></i>`).join('')}</div>
        <div class="qcard"><div class="row" style="justify-content:space-between"><span class="pill">${kind}</span><span class="sub">السؤال ${num(st.i + 1)} من ${num(list.length)}</span></div>
          <div class="qtext" style="margin-top:10px">${esc(q.q[0])}</div>${T(q.q) ? `<div class="qtr">${esc(T(q.q))}</div>` : ''}
          ${body}${fb}</div></div>`;
      wire(it, q, answered, correct);
      if (answered && !correct) why(it);
    };
    async function why(it) {
      const box = $('[data-why]', w); if (!box) return;
      try { const bk = await RA.book(it.book); const L = bk.lessons[it.lesson]; const k = (L.key && L.key[0]) || (L.light && L.light[0]); if (k && box.isConnected) box.innerHTML = `تذكّر من الدرس: <span class="ar" style="font-size:18px">${esc(k[0])}</span>`; } catch (_) {}
    }
    const record = (ok, raw) => { st.results[st.i] = ok; st.raw[st.i] = raw || {}; };
    function wire(it, q, answered, correct) {
      const on = (s, f) => $$(s, w).forEach(e => e.addEventListener('click', f));
      on('[data-key]', () => { st.showKey = !st.showKey; draw(); });
      const R = remote(q);
      on('[data-o]', e => {
        const k = +e.currentTarget.dataset.o;
        if (q.t === 'multi') { st.sel[k] = !st.sel[k]; draw(); return; }
        if (!R) { st.picked = k; record(k === q.c, { pick: q.perm ? q.perm[k] : k }); draw(); return; }
        if (st.pending) return;
        st.picked = k; st.pending = true; draw();
        check(it, { pick: q.perm[k] }).then(r => { q.c = q.perm.indexOf(r.c); q.e = r.e; st.res = r; record(!!r.right, { pick: q.perm[k] }); })
          .catch(x => { st.picked = null; NET(x); }).finally(() => { st.pending = false; draw(); });
      });
      on('[data-check]', () => {
        const picked = Object.keys(st.sel).filter(k => st.sel[k]).map(Number);
        const sel = picked.map(k => q.perm[k]);
        if (!R) { st.checked = true; record(picked.sort().join() === q.c.slice().sort().join(), { sel }); draw(); return; }
        if (st.pending) return;
        st.checked = true; st.pending = true; draw();
        check(it, { sel }).then(r => { q.c = r.c.map(x => q.perm.indexOf(x)); q.e = r.e; st.res = r; record(!!r.right, { sel }); })
          .catch(x => { st.checked = false; NET(x); }).finally(() => { st.pending = false; draw(); });
      });
      on('[data-l]', e => { st.mSel = +e.currentTarget.dataset.l; st.wrongFlash = false; draw(); });
      on('[data-r]', e => {
        const k = +e.currentTarget.dataset.r; if (st.mSel === null) { RA.toast('اختر عبارة من اليمين أولًا'); return; }
        if (R) {
          if (st.pending) return;
          const li = st.mSel; st.pending = true;
          check(it, { li, ri: k }).then(async r => {
            if (r.right) {
              st.matched[li] = k; st.mSel = null; st.wrongFlash = false;
              if (Object.keys(st.matched).length === q.left.length) { const d = await check(it, { done: 1 }); q.e = d.e; st.res = d; record(st.mistakes === 0, { mistakes: st.mistakes }); }
            } else { st.mistakes++; st.wrongFlash = true; }
          }).catch(NET).finally(() => { st.pending = false; draw(); });
          return;
        }
        if (k === st.mSel) { st.matched[k] = true; st.mSel = null; st.wrongFlash = false; if (Object.keys(st.matched).length === q.pairs.length) record(st.mistakes === 0, { mistakes: st.mistakes }); }
        else { st.mistakes++; st.wrongFlash = true; }
        draw();
      });
      on('[data-next]', () => { Object.assign(st, { i: st.i + 1, picked: null, sel: {}, checked: false, mSel: null, matched: {}, mistakes: 0, wrongFlash: false, res: null, pending: false }); draw(); scrollTo(0, 0); });
    }

    async function finish() {
      const score = st.results.filter(Boolean).length, total = list.length;
      const pct = Math.round(100 * score / total);
      let res = { stars: pct >= 100 ? 3 : pct >= 75 ? 2 : pct >= 50 ? 1 : 0, passed: pct >= 75, percent: pct };
      if (RA.user.role === 'student') {
        const answers = list.map((it, k) => Object.assign({ book: it.book, lesson: it.lesson, qi: it.qi, ok: !!st.results[k] }, st.raw[k] || {}));
        try { const r = await RA.save('quiz_submit', { book: cfg.book, lesson: cfg.lesson, kind: cfg.kind, answers }); if (!r.queued) res = r; } catch (_) {}
        if (cfg.kind === 'lesson') { const p = RA.prog(cfg.book, cfg.lesson) || {}; RA.setProg(cfg.book, cfg.lesson, { quiz_best: Math.max(pct, +p.quiz_best || 0), stars: Math.max(res.stars, +p.stars || 0), completed: (+p.completed || res.passed) ? 1 : 0 }); }
      }
      const wrong = list.filter((_, k) => !st.results[k]);
      w.innerHTML = `<div class="quiz"><div class="card result">
        <div class="stars" style="font-size:52px">${'★'.repeat(res.stars)}<span class="off">${'★'.repeat(3 - res.stars)}</span></div>
        <div class="big">${num(pct)}٪</div><p>${num(score)} إجابة صحيحة من ${num(total)}</p>
        <h2 class="h2">${pct === 100 ? 'ممتاز! بارك الله فيك' : res.passed ? 'أحسنت! نجحت في الاختبار' : 'محاولة جيدة! راجع الدرس ثم حاول مرة أخرى'}</h2>
        ${cfg.kind === 'lesson' && RA.user.role === 'student' ? `<p class="sub">${res.passed ? 'حُسب هذا الدرس مكتملًا ✓' : 'يُحسب الدرس مكتملًا عند ٧٥٪ أو أكثر.'}${wrong.length ? ' الأسئلة الخاطئة ستعود إليك في «مراجعتي».' : ''}</p>` : ''}
        ${staff ? '<p class="sub">وضع المعلّم: نتائجك لا تُحفظ.</p>' : ''}
        <div class="row" style="justify-content:center;margin-top:14px">
          ${wrong.length ? '<button class="btn" data-retry>أعد الأسئلة الخاطئة</button>' : ''}
          ${cfg.kind === 'lesson' ? `<a class="btn" href="#/lesson/${cfg.book}/${cfg.lesson}">العودة إلى الدرس</a>` : ''}
          ${cfg.nextHref && res.passed ? `<a class="btn primary" href="${cfg.nextHref}">الدرس التالي ${icon('next', 18)}</a>` : `<a class="btn primary" href="${cfg.kind === 'review' ? '#/' : '#/book/' + cfg.book}">${cfg.kind === 'review' ? 'الرئيسية' : 'فهرس الكتاب'}</a>`}
        </div></div></div>`;
      const rt = $('[data-retry]', w);
      if (rt) rt.onclick = () => runQuiz({ ...cfg, title: 'إعادة الأسئلة الخاطئة', items: wrong.map(x => ({ q: cfg.items.find(o => o.book === x.book && o.lesson === x.lesson && o.qi === x.qi).q, book: x.book, lesson: x.lesson, qi: x.qi })), kind: 'review' });
    }
    draw();
  }
})(window.RA);
