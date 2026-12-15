/* Ridwan Academy Library — teacher, overseer (admin) and parent pages */
'use strict';
(function (RA) {
  const { esc, num, icon, api, $, $$ } = RA;
  const bookOpts = (sel, withAll) => (withAll ? `<option value="ALL" ${sel === 'ALL' ? 'selected' : ''}>كل الكتب (اشتراك كامل)</option>` : '') + (RA.catalog || []).map(b => `<option value="${b.key}" ${b.key === sel ? 'selected' : ''}>${esc(b.title)}</option>`).join('');
  const stat = (n, label) => `<div class="stat"><b>${typeof n === 'number' ? num(n) : esc(n)}</b><span>${esc(label)}</span></div>`;

  // ───────────── teacher home ─────────────
  RA.teacherHome = async () => {
    const [h, c] = await Promise.all([api('home'), api('classes')]);
    RA.unread = h.unread || 0;
    RA.page('الرئيسية', `<div class="hello"><h1 class="h1">السلام عليكم، أستاذ ${esc(RA.user.name.split(' ')[0])}</h1></div>
      <div class="grid g4" style="margin-top:14px">${stat(h.students, 'طلاب في حلقاتي')}${stat(h.classes, 'حلقات')}${stat(h.quizzes_week, 'اختبارات هذا الأسبوع')}${stat(h.codes_free, 'رموز غير مستخدمة')}</div>
      <div class="grid g2" style="margin-top:16px">
        <section class="card col"><h2 class="h2">ابدأ من هنا</h2>
          <a class="btn primary" href="#/t/classes">${icon('class', 18)} حلقاتي: التقدّم والواجبات</a>
          <a class="btn" href="#/t/codes">${icon('key', 18)} أنشئ رموز وصول للطلاب</a>
          <a class="btn" href="#/library">${icon('books', 18)} افتح الكتب واشرح (المؤشّر والقلم في أدوات الدرس)</a></section>
        <section class="card col"><h2 class="h2">دروسي المباشرة</h2>${c.classes.length ? c.classes.map(x => `<div class="row"><span class="grow"><b>${esc(x.name)}</b><div class="sub">${num(x.members.length)} طالبًا${x.live_time ? ' · ' + esc(x.live_time) : ''}</div></span>
            ${x.live_url ? `<a class="btn small primary" href="${esc(x.live_url)}" target="_blank" rel="noopener">${icon('live', 16)} ابدأ</a>` : '<a class="btn small" href="#/t/class/' + x.id + '">أضف رابطًا</a>'}</div>`).join('') : '<p class="sub">لم تنشئ فصلًا بعد.</p><a class="btn" href="#/t/classes">أنشئ فصلًا</a>'}</section>
      </div>
      <div class="card" style="margin-top:16px"><h2 class="h2">تسجيل الصوت للطلاب</h2><p class="sub">افتح أي درس، وستجد زر الميكروفون 🎙 بجانب الآيات والأذكار وأمثلة التجويد. سجّل قراءتك مرة واحدة، فيسمعها كل الطلاب ويقلّدونها، ثم يرسلون تسجيلاتهم إليك.</p></div>`);
  };

  // ───────────── classes ─────────────
  RA.route('/t/classes', async () => {
    const c = await api('classes', RA.user.role === 'admin' ? { all: 1 } : undefined);
    const w = RA.page('حلقاتي', `<div class="row" style="justify-content:space-between"><h1 class="h1">حلقاتي</h1><a class="btn" href="/app/">تُدار الحلقات من المنصة</a></div>
      <div class="grid g2" style="margin-top:14px">${c.classes.length ? c.classes.map(x => `<a class="card col" href="#/t/class/${x.id}" style="color:var(--ink)"><div class="row"><b class="grow" style="font-size:18px">${esc(x.name)}</b><span class="pill">${num(x.members.length)} طالبًا</span></div>
        <span class="sub">${x.teacher ? 'المعلّم: ' + esc(x.teacher) : ''}${x.live_time ? ' · ' + esc(x.live_time) : ''}</span>${x.live_url ? `<span class="pill gold">${icon('live', 14)} رابط الدرس المباشر جاهز</span>` : ''}</a>`).join('') : '<p class="card empty">لا توجد حلقات بعد. تُضاف الحلقات والطلاب من منصة الأكاديمية.</p>'}</div>`);
  }, { roles: ['teacher', 'admin'] });

  const classDialog = (x = {}) => RA.modal(x.id ? 'تعديل الحلقة' : 'حلقة جديدة', `<form>
      <label class="f" for="cn">اسم الحلقة</label><input class="input" id="cn" name="name" value="${esc(x.name || '')}" placeholder="مثال: التوحيد ١ — مجموعة المساء" required>
      <label class="f" for="cu">رابط الدرس المباشر (Zoom أو Google Meet)</label><input class="input" id="cu" name="live_url" dir="ltr" value="${esc(x.live_url || '')}" placeholder="https://meet.google.com/...">
      <label class="f" for="ct">موعد الدرس</label><input class="input" id="ct" name="live_time" value="${esc(x.live_time || '')}" placeholder="مثال: السبت والثلاثاء ٥ مساءً">
      <div class="err" hidden></div><button class="btn primary block" style="margin-top:14px">حفظ</button></form>`, (m, close) => {
    $('form', m).onsubmit = async e => { e.preventDefault(); const f = e.target; try { const r = await api('class_save', { id: x.id || 0, name: f.name.value, live_url: f.live_url.value, live_time: f.live_time.value }); close(); RA.go('#/t/class/' + r.id); RA.render(); } catch (er) { const b = $('.err', f); b.textContent = RA.errText(er); b.hidden = false; } };
  });

  RA.route('/t/class/:id', async (id, query) => {
    const tab = query.tab || 'students';
    const r = await api('class_report', { class_id: id });
    const all = await api('classes', RA.user.role === 'admin' ? { all: 1 } : undefined);
    const cls = all.classes.find(c => c.id == id);
    if (!cls) return RA.go('#/t/classes');
    const tabs = [['students', 'الطلاب والتقدّم'], ['assign', 'الواجبات'], ['questions', 'تحليل الأسئلة']];
    const byUser = {}; r.progress.forEach(p => (byUser[p.user_id] = byUser[p.user_id] || []).push(p));
    const pend = {}; r.pending_recordings.forEach(p => pend[p.user_id] = +p.n);
    let body = '';
    if (tab === 'students') {
      body = `${r.members.length ? `<div class="tablewrap"><table class="t"><thead><tr><th>الطالب</th><th>دروس مكتملة</th><th>متوسط الاختبارات</th><th>الواجبات</th><th>آخر دخول</th><th></th></tr></thead><tbody>${r.members.map(s => {
          const ps = byUser[s.id] || []; const done = ps.filter(p => +p.completed).length; const avg = ps.length ? Math.round(ps.reduce((a, p) => a + (+p.quiz_best || 0), 0) / Math.max(1, ps.filter(p => +p.quiz_best).length || 1)) : 0;
          const asgDone = r.assignments.filter(a => ps.some(p => p.book_key === a.book_key && +p.lesson === +a.lesson && +p.completed)).length;
          return `<tr><td><a href="#/t/student/${s.id}"><b>${esc(s.name)}</b></a><div class="sub code">${esc(s.username)}</div></td><td>${num(done)}</td><td>${avg ? num(avg) + '٪' : '—'}</td>
            <td>${num(asgDone)} / ${num(r.assignments.length)}</td><td>${RA.ago(s.last_seen)} ${+s.streak > 1 ? '🔥' + num(s.streak) : ''}</td>
            <td><div class="row" style="gap:6px;flex-wrap:wrap">${Object.keys(s.finished || {}).map(bk => `<a class="btn small gold" href="/app/#nominate=${encodeURIComponent(s.id)}|book|${encodeURIComponent((RA.bookInfo(bk) || {}).title || bk)}">🏅 ${esc((RA.bookInfo(bk) || {}).subject || '')} · ${esc(RA.user.role === 'admin' ? 'رشّح' : 'رشّح للشهادة')}</a>`).join('')}</div></td></tr>`; }).join('')}</tbody></table></div>` : '<p class="empty">لا يوجد طلاب في هذه الحلقة بعد. يُضاف الطلاب من منصة الأكاديمية.</p>'}`;
    } else if (tab === 'assign') {
      body = `<form class="card col" data-asg style="box-shadow:none"><h2 class="h2">واجب جديد</h2>
          <div class="row"><div class="grow"><label class="f" for="ab">الكتاب</label><select class="input" id="ab" name="book">${bookOpts('')}</select></div>
          <div style="flex:1 1 220px"><label class="f" for="al">الدرس</label><select class="input" id="al" name="lesson"></select></div>
          <div style="width:170px"><label class="f" for="ad">آخر موعد</label><input class="input" id="ad" name="due" type="date"></div></div>
          <label class="f" for="an">ملاحظة للطلاب (اختياري)</label><input class="input" id="an" name="note" placeholder="مثال: اقرأ الدرس وسجّل الآية واختبر نفسك">
          <button class="btn primary" style="margin-top:10px">أرسل الواجب للحلقة</button></form>
        <div class="stack" style="margin-top:12px">${r.assignments.length ? r.assignments.map(a => { const b = RA.bookInfo(a.book_key); const done = r.members.filter(s => (byUser[s.id] || []).some(p => p.book_key === a.book_key && +p.lesson === +a.lesson && +p.completed)).length;
          return `<div class="card row"><span class="grow"><b>${esc(b ? b.title : a.book_key)} · الدرس ${num(a.lesson)}</b><div class="sub">${a.due ? 'حتى ' + esc(a.due) : 'بلا موعد'}${a.note ? ' · ' + esc(a.note) : ''}</div>
            <div class="bar" style="margin-top:6px"><i style="width:${r.members.length ? Math.round(100 * done / r.members.length) : 0}%"></i></div><span class="sub">أكمله ${num(done)} من ${num(r.members.length)}</span></span>
            <a class="btn small" href="#/t/class/${id}?tab=questions&book=${a.book_key}&lesson=${a.lesson}">الأسئلة</a><button class="btn small danger" data-delasg="${a.id}">حذف</button></div>`; }).join('') : '<p class="empty">لا توجد واجبات.</p>'}</div>`;
    } else {
      const bkey = query.book || (r.assignments[0] && r.assignments[0].book_key) || 'twh1'; const ln = +(query.lesson || (r.assignments[0] && r.assignments[0].lesson) || 1);
      const [qs, qd] = await Promise.all([api('question_stats', { class_id: id, book: bkey, lesson: ln }), RA.quizData(bkey)]);
      const questions = qd.q[ln] || [];
      body = `<form class="row" data-qs><select class="input grow" name="book" aria-label="الكتاب">${bookOpts(bkey)}</select><input class="input" style="width:100px" type="number" min="1" name="lesson" value="${ln}" aria-label="الدرس"><button class="btn">اعرض</button></form>
        <p class="sub">${num(qs.attempts)} محاولة من طلاب هذه الحلقة. الأسئلة ذات النسبة المنخفضة تحتاج إعادة شرح.</p>
        <div class="stack">${questions.map((q, i) => { const s = qs.stats[i] || { right: 0, wrong: 0 }; const t = s.right + s.wrong; const p = t ? Math.round(100 * s.right / t) : null;
          return `<div class="card"><div class="row"><span class="grow ar" style="font-size:19px">${esc(q.q[0])}</span><span class="pill ${p === null ? 'gray' : p >= 75 ? '' : p >= 50 ? 'gold' : 'red'}">${p === null ? 'لا محاولات' : num(p) + '٪ صحيح'}</span></div></div>`; }).join('') || '<p class="empty">لا أسئلة لهذا الدرس.</p>'}</div>`;
    }
    const w = RA.page(cls.name, `<div class="row" style="justify-content:space-between"><div><h1 class="h1">${esc(cls.name)}</h1><div class="sub">${num(r.members.length)} طالبًا${cls.live_time ? ' · ' + esc(cls.live_time) : ''}</div></div>
        <div class="row">${cls.live_url ? `<a class="btn primary" href="${esc(cls.live_url)}" target="_blank" rel="noopener">${icon('live', 18)} ابدأ الدرس المباشر</a>` : ''}</div></div>
      <div class="row" role="tablist" style="margin:14px 0;gap:8px">${tabs.map(([k, t]) => `<a class="chip ${tab === k ? 'on' : ''}" href="#/t/class/${id}?tab=${k}" role="tab">${t}</a>`).join('')}</div>
      <div class="card">${body}</div>`, { back: '#/t/classes' });
    const add = $('[data-add]', w); if (add) add.onsubmit = async e => { e.preventDefault(); try { const x = await api('class_add_student', { class_id: id, username: add.username.value }); RA.toast('أُضيف ' + x.student.name); RA.render(); } catch (er) { RA.toast(RA.errText(er)); } };
    $$('[data-rm]', w).forEach(b => b.onclick = async () => { if (await RA.confirm('إزالة الطالب من هذه الحلقة؟', 'أزل')) { await api('class_remove_student', { class_id: id, student: b.dataset.rm }); RA.render(); } });
    $$('[data-msg]', w).forEach(b => b.onclick = () => RA.messageDialog(b.dataset.msg, b.dataset.name));
    const asg = $('[data-asg]', w);
    if (asg) {
      const fill = async () => { const bk = await RA.book(asg.book.value); asg.lesson.innerHTML = bk.quizLessons.map(l => `<option value="${l}">${esc(bk.labels[l - 1])} — ${esc(bk.lessons[l].title)}</option>`).join(''); };
      asg.book.onchange = fill; fill();
      asg.onsubmit = async e => { e.preventDefault(); try { await api('assignment_save', { class_id: id, book: asg.book.value, lesson: asg.lesson.value, due: asg.due.value, note: asg.note.value }); RA.toast('أُرسل الواجب'); RA.render(); } catch (er) { RA.toast(RA.errText(er)); } };
    }
    $$('[data-delasg]', w).forEach(b => b.onclick = async () => { await api('assignment_delete', { id: b.dataset.delasg }); RA.render(); });
    const qf = $('[data-qs]', w); if (qf) qf.onsubmit = e => { e.preventDefault(); RA.go(`#/t/class/${id}?tab=questions&book=${qf.book.value}&lesson=${qf.lesson.value}`); };
  }, { roles: ['teacher', 'admin'] });

  RA.messageDialog = (to, name) => RA.modal('رسالة إلى ' + name, `<form><textarea class="input" name="body" placeholder="اكتب ملاحظتك أو تشجيعك…" required></textarea>
      <label class="row" style="margin-top:8px;gap:8px"><input type="checkbox" name="parents" checked> أرسلها أيضًا إلى وليّ الأمر المرتبط</label>
      <button class="btn primary block" style="margin-top:12px">إرسال</button></form>`, (m, close) => {
    $('form', m).onsubmit = async e => { e.preventDefault(); const f = e.target; try { await api('message_send', { to, body: f.body.value, parents: f.parents.checked ? 1 : 0 }); close(); RA.toast('أُرسلت الرسالة'); } catch (er) { RA.toast(RA.errText(er)); } };
  });

  // ───────────── one student's report (teachers, overseer and parents) ─────────────
  RA.studentReport = async (sid, backHref) => {
    const r = await api('student_report', { student: sid });
    const s = r.student;
    const by = {}; r.progress.forEach(p => (by[p.book_key] = by[p.book_key] || []).push(p));
    const books = (RA.catalog || []).filter(b => by[b.key] || r.books.includes(b.key));
    const canSign = RA.user.role === 'parent' || RA.isStaff();
    // Family challenges and level reviews that still need a signature from this viewer
    const signed = new Set(r.signatures.map(x => x.book_key + ':' + x.lesson + ':' + x.kind + ':' + x.signer_role));
    const myRole = RA.user.role === 'parent' ? 'parent' : RA.user.role;
    const toSign = [];
    for (const b of books) {
      const bk = await RA.book(b.key).catch(() => null); if (!bk) continue;
      for (const p of by[b.key] || []) {
        const L = bk.lessons[p.lesson]; if (!L || L.locked) continue;
        if (L.family && +p.completed && RA.user.role === 'parent' && !signed.has(b.key + ':' + p.lesson + ':family:parent')) toSign.push({ b, n: +p.lesson, kind: 'family', text: L.family[0][0], title: L.title });
        if (L.checks && p.opened_at && !signed.has(b.key + ':' + p.lesson + ':level:' + myRole)) toSign.push({ b, n: +p.lesson, kind: 'level', text: 'تقويم نهاية المستوى', title: L.title });
      }
    }
    const w = RA.page(s.name, `<div class="row" style="justify-content:space-between"><div><h1 class="h1">${esc(s.name)}</h1><div class="sub"><span class="code">${esc(s.username)}</span> · آخر دخول: ${RA.ago(s.last_seen)} · 🔥 ${num(s.streak || 0)}</div></div>
        ${RA.user.role === 'admin' ? `<button class="btn" data-unl>${icon('key', 18)} افتح كتابًا بدون رمز</button>` : ''}${Object.keys(r.finished || {}).length && RA.isStaff() ? Object.keys(r.finished).map(bk => `<a class="btn gold" href="/app/#nominate=${encodeURIComponent(sid)}|book|${encodeURIComponent((RA.bookInfo(bk) || {}).title || bk)}">🏅 رشّح لشهادة ${esc((RA.bookInfo(bk) || {}).title || bk)}</a>`).join('') : ''}</div>
      ${toSign.length && canSign ? `<div class="section-title"><h2 class="h2">بانتظار توقيعك</h2></div><div class="stack">${toSign.map((x, i) => `<div class="card sign" style="background:#F1E8F7"><span class="grow"><b>${esc(x.b.title)} · ${esc(x.title)}</b><div class="ar" style="font-size:17px">${esc(x.text)}</div></span><button class="btn primary small" data-sign="${i}">${icon('check', 16)} أوقّع أنّه أنجزه</button></div>`).join('')}</div>` : ''}
      <div class="section-title"><h2 class="h2">التقدّم في الكتب</h2></div>
      <div class="grid g2">${books.map(b => { const ps = by[b.key] || []; const done = ps.filter(p => +p.completed).length; const pct = b.quiz ? Math.round(100 * done / b.quiz) : 0;
        return `<div class="card"><b>${esc(b.title)}</b>${r.books.includes(b.key) ? '' : ' <span class="pill gray">غير مفتوح</span>'}<div class="bar" style="margin:8px 0"><i style="width:${pct}%"></i></div>
          <span class="sub">${num(done)} من ${num(b.quiz)} درسًا · النجوم ${num(ps.reduce((a, p) => a + (+p.stars || 0), 0))}</span>
          <details style="margin-top:8px"><summary class="sub" style="cursor:pointer">تفاصيل الدروس</summary><div class="tablewrap"><table class="t"><tbody>${ps.sort((a, b2) => a.lesson - b2.lesson).map(p => `<tr><td>الدرس ${num(p.lesson)}</td><td>${+p.completed ? '<span class="pill">مكتمل</span>' : p.read_at ? '<span class="pill gold">قرأه</span>' : '<span class="pill gray">فتحه</span>'}</td><td>${+p.quiz_best ? num(p.quiz_best) + '٪' : '—'}</td><td>${RA.starsHtml(+p.stars || 0)}</td></tr>`).join('')}</tbody></table></div></details></div>`; }).join('') || '<p class="card empty">لم يبدأ أي كتاب بعد.</p>'}</div>
      <div class="section-title"><h2 class="h2">آخر الاختبارات</h2></div>
      <div class="card tablewrap">${r.attempts.length ? `<table class="t"><thead><tr><th>الكتاب والدرس</th><th>النوع</th><th>النتيجة</th><th>التاريخ</th></tr></thead><tbody>${r.attempts.map(a => { const b = RA.bookInfo(a.book_key); return `<tr><td>${esc(b ? b.title : a.book_key)} · ${num(a.lesson)}</td><td>${{ lesson: 'درس', unit: 'وحدة', review: 'مراجعة' }[a.kind] || ''}</td><td>${num(a.score)}/${num(a.total)}</td><td>${RA.fmtDate(a.created_at)}</td></tr>`; }).join('')}</tbody></table>` : '<p class="empty">لا توجد اختبارات بعد.</p>'}</div>`, { back: backHref });
    const ub = $('[data-unl]', w); if (ub) ub.onclick = () => RA.modal('فتح كتاب للطالب بدون رمز', `<form><select class="input" name="book">${bookOpts('twh1', true)}</select><button class="btn primary block" style="margin-top:10px">افتح</button></form>`, (m, close) => {
      $('form', m).onsubmit = async e => { e.preventDefault(); await api('user_update', { id: sid, unlock: e.target.book.value }); close(); RA.toast('فُتح الكتاب للطالب'); RA.render(); };
    });
    $$('[data-sign]', w).forEach(b => b.onclick = async () => { const x = toSign[+b.dataset.sign]; await api('sign', { student: sid, book: x.b.key, lesson: x.n, kind: x.kind, signer_name: RA.user.name }); RA.toast('تمّ التوقيع، جزاك الله خيرًا'); RA.render(); });
  };
  RA.route('/t/student/:id', id => RA.studentReport(id, '#/t/classes'), { roles: ['teacher', 'admin'] });

  // ───────────── recordings to review ─────────────
  RA.route('/t/recordings', async (query) => {
    const status = query.status || 'new';
    const r = await api('recordings', { status });
    const w = RA.page('تسجيلات الطلاب', `<h1 class="h1">تسجيلات الطلاب</h1><p class="sub">استمع، ثم اختر «ممتاز» أو «أعد المحاولة» واكتب ملاحظة قصيرة. يرى الطالب ردّك فورًا.</p>
      <div class="row" style="margin:12px 0;gap:8px">${[['new', 'جديدة'], ['retry', 'طُلبت إعادتها'], ['good', 'ممتازة'], ['all', 'الكل']].map(([k, t]) => `<a class="chip ${status === k ? 'on' : ''}" href="#/t/recordings?status=${k}">${t}</a>`).join('')}</div>
      <div class="stack">${r.recordings.length ? r.recordings.map(x => { const b = RA.bookInfo(x.book_key); return `<div class="card col" data-id="${x.id}">
        <div class="row"><b class="grow">${esc(x.student)}</b><span class="sub">${RA.fmtDate(x.created_at)}</span></div>
        <a class="sub" href="#/lesson/${x.book_key}/${x.lesson}?sec=${x.item_key.split(':')[0]}">${esc(b ? b.title : '')} · الدرس ${num(x.lesson)} · ${esc(RA.SECN[x.item_key.split(':')[0]] || '')}</a>
        <audio controls preload="none" src="api/?a=rec_file&id=${x.id}"></audio>
        <input class="input" placeholder="ملاحظة للطالب (اختياري)" value="${esc(x.feedback || '')}" data-fb aria-label="ملاحظة">
        <div class="row"><button class="btn primary" data-st="good">${icon('check', 18)} ممتاز</button><button class="btn" data-st="retry">${icon('review', 18)} أعد المحاولة</button></div></div>`; }).join('') : '<p class="card empty">لا توجد تسجيلات هنا.</p>'}</div>`);
    $$('[data-st]', w).forEach(b => b.onclick = async () => { const c = b.closest('[data-id]'); await api('recording_feedback', { id: c.dataset.id, status: b.dataset.st, feedback: $('[data-fb]', c).value }); RA.toast('أُرسل ردّك'); c.remove(); });
  }, { roles: ['teacher', 'admin'] });

  // ───────────── access codes ─────────────
  RA.route('/t/codes', async () => {
    const r = await api('codes_list');
    const free = r.codes.filter(c => !c.used_by && !+c.revoked);
    const w = RA.page('رموز الوصول', `<h1 class="h1">رموز الوصول</h1><p class="sub">كل رمز يفتح كتابًا واحدًا (أو كل الكتب) لطالب واحد. المعلّمون يدخلون مجانًا ولا يحتاجون رموزًا.</p>
      <form class="card" data-make style="margin-top:12px"><div class="row"><div class="grow"><label class="f" for="cb">الكتاب</label><select class="input" id="cb" name="book">${bookOpts('twh1', true)}</select></div>
        <div style="width:110px"><label class="f" for="cc">العدد</label><input class="input" id="cc" name="count" type="number" min="1" max="100" value="1"></div>
        <div class="grow"><label class="f" for="cs">اسم الطالب (اختياري)</label><input class="input" id="cs" name="student_name"></div></div>
        <button class="btn primary" style="margin-top:12px">${icon('key', 18)} أنشئ الرموز</button><div data-new style="margin-top:10px"></div></form>
      <div class="section-title"><h2 class="h2">الرموز (${num(r.codes.length)}) · غير مستخدمة ${num(free.length)}</h2><button class="btn small" data-print>${icon('print', 16)} اطبع غير المستخدمة</button></div>
      <div class="card tablewrap"><table class="t"><thead><tr><th>الرمز</th><th>الكتاب</th><th>لمن</th><th>الحالة</th>${RA.user.role === 'admin' ? '<th>أنشأه</th>' : ''}<th></th></tr></thead><tbody>${r.codes.map(c => { const b = c.book_key === 'ALL' ? { title: 'كل الكتب' } : RA.bookInfo(c.book_key) || { title: c.book_key };
        return `<tr><td class="code"><b>${esc(c.code)}</b></td><td>${esc(b.title)}</td><td>${esc(c.student_name || '')}</td><td>${+c.revoked ? '<span class="pill gray">ملغى</span>' : c.used_by ? `<span class="pill">استخدمه ${esc(c.used_name)}</span>` : '<span class="pill gold">متاح</span>'}</td>
          ${RA.user.role === 'admin' ? `<td>${esc(c.creator || '')}</td>` : ''}<td>${!c.used_by && !+c.revoked ? `<button class="btn small" data-copy="${esc(c.code)}">نسخ</button> <button class="btn small danger" data-rev="${c.id}">إلغاء</button>` : ''}</td></tr>`; }).join('')}</tbody></table></div>`);
    const f = $('[data-make]', w);
    f.onsubmit = async e => { e.preventDefault(); try { const x = await api('code_create', { book: f.book.value, count: f.count.value, student_name: f.student_name.value }); $('[data-new]', f).innerHTML = `<div class="okbox">الرموز الجديدة:<div class="code" style="font-size:18px;font-weight:700;margin-top:6px">${x.codes.map(esc).join('<br>')}</div></div>`; setTimeout(() => RA.render(), 6000); } catch (er) { RA.toast(RA.errText(er)); } };
    $$('[data-copy]', w).forEach(b => b.onclick = () => { navigator.clipboard && navigator.clipboard.writeText(b.dataset.copy); RA.toast('نُسخ الرمز'); });
    $$('[data-rev]', w).forEach(b => b.onclick = async () => { if (await RA.confirm('إلغاء هذا الرمز؟', 'ألغِ')) { await api('code_revoke', { id: b.dataset.rev }); RA.render(); } });
    $('[data-print]', w).onclick = () => { const win = window.open('', '_blank'); win.document.write(`<html dir="rtl"><head><meta charset="utf-8"><title>رموز الوصول</title><style>body{font-family:sans-serif}.c{display:inline-block;width:45%;margin:8px;padding:14px;border:2px dashed #C9A227;border-radius:12px}b{font-family:monospace;font-size:20px;direction:ltr;display:block}</style></head><body>${free.map(c => `<div class="c">مكتبة أكاديمية رضوان<br>${esc(c.book_key === 'ALL' ? 'كل الكتب' : (RA.bookInfo(c.book_key) || {}).title)}<b>${esc(c.code)}</b>${esc(c.student_name || '')}</div>`).join('')}</body></html>`); win.document.close(); win.print(); };
  }, { roles: ['teacher', 'admin'] });

  // ───────────── overseer ─────────────
  RA.adminHome = async () => {
    const o = await api('admin_overview');
    RA.page('لوحة الإدارة', `<h1 class="h1">لوحة إدارة المكتبة</h1>
      <div class="grid g4" style="margin-top:14px">${stat(o.students, 'طالبًا')}${stat(o.teachers, 'معلّمًا')}${stat(o.parents, 'وليّ أمر')}${stat(o.active_week, 'نشطون هذا الأسبوع')}${stat(o.codes_used + ' / ' + o.codes_total, 'رموز مستخدمة')}${stat(o.quizzes_week, 'اختبارات هذا الأسبوع')}${stat(o.lessons_done, 'دروس أُكملت')}</div>
      <div class="grid g2" style="margin-top:16px"><section class="card col"><h2 class="h2">إدارة</h2>
        <a class="btn primary" href="#/t/codes">${icon('key', 18)} كل رموز الوصول</a><a class="btn" href="#/a/import">${icon('books', 18)} استيراد الكتب أو تحديثها</a>
        <a class="btn" href="#/t/classes">${icon('class', 18)} كل الحلقات وتقدّم الطلاب</a><a class="btn" href="/app/">${icon('shield', 18)} المعلّمون والطلاب وأولياء الأمور (المنصة)</a></section>
        <section class="card"><h2 class="h2">الاشتراكات حسب الكتاب</h2><div class="tablewrap"><table class="t"><tbody>${o.by_book.length ? o.by_book.map(x => `<tr><td>${esc(x.book_key === 'ALL' ? 'كل الكتب' : (RA.bookInfo(x.book_key) || {}).title || x.book_key)}</td><td>${num(x.n)}</td></tr>`).join('') : '<tr><td class="sub">لا اشتراكات بعد.</td></tr>'}</tbody></table></div></section></div>`);
  };

  RA.route('/a/import', async () => {
    const w = RA.page('استيراد الكتب', `<h1 class="h1">استيراد الكتب</h1>
      <p class="sub">اختر ملف المكتبة المضغوط (ridwan-library.zip). تُقرأ الكتب على جهازك وتُحفظ في قاعدة بيانات المنصة، ولا تُنشر في أي مكان آخر. استخدم هذه الصفحة أيضًا عند تحديث الكتب لاحقًا.</p>
      <form class="card col" data-imp style="margin-top:12px"><label class="f" for="zf">ملف المكتبة (zip)</label><input class="input" id="zf" type="file" accept=".zip,application/zip" required>
        <label class="f" for="fl">عدد الدروس المجانية في كل كتاب</label><input class="input" id="fl" type="number" min="0" max="5" value="1" style="width:100px">
        <button class="btn primary" style="margin-top:12px">${icon('books', 18)} استورد الكتب</button></form>
      <div class="card" style="margin-top:12px"><div data-log class="sub">—</div></div>`);
    const f = $('[data-imp]', w), log = $('[data-log]', w);
    f.onsubmit = async e => { e.preventDefault(); const file = $('#zf', w).files[0]; if (!file) return; const btn = $('button', f); btn.disabled = true; log.innerHTML = '';
      const add = t => { log.innerHTML += `<div>${esc(t)}</div>`; };
      try { const n = await RA.FB.importZip(file, Math.max(0, Math.min(5, +$('#fl', w).value || 0)), add); add('🎉 تمّ استيراد ' + n + ' كتابًا.'); RA.clearContent(); RA.toast('تمّ'); }
      catch (x) { add('⚠️ ' + (x.code === 'bad_zip' ? 'هذا ليس ملف المكتبة الصحيح.' : RA.errText(x))); }
      btn.disabled = false; };
  }, { roles: ['admin'] });

  RA.route('/a/users', async (query) => {
    const role = query.role || 'teacher';
    const r = await api('users', { role: role === 'all' ? '' : role, q: query.q || '' });
    const roleName = { teacher: 'معلّم', admin: 'مشرف', student: 'طالب', parent: 'وليّ أمر' };
    const w = RA.page('المستخدمون', `<div class="row" style="justify-content:space-between"><h1 class="h1">المستخدمون</h1><button class="btn gold" data-new>${icon('plus', 18)} حساب معلّم جديد</button></div>
      <div class="row" style="margin:12px 0;gap:8px">${[['teacher', 'المعلّمون'], ['student', 'الطلاب'], ['parent', 'أولياء الأمور'], ['admin', 'المشرفون'], ['all', 'الكل']].map(([k, t]) => `<a class="chip ${role === k ? 'on' : ''}" href="#/a/users?role=${k}">${t}</a>`).join('')}
        <form class="row grow" data-q style="min-width:220px"><input class="input grow" name="q" placeholder="بحث بالاسم" value="${esc(query.q || '')}" aria-label="بحث"></form></div>
      <div class="card tablewrap"><table class="t"><thead><tr><th>الاسم</th><th>اسم المستخدم</th><th>الدور</th><th>آخر دخول</th><th></th></tr></thead><tbody>${r.users.map(u => `<tr><td><b>${esc(u.name)}</b>${+u.disabled ? ' <span class="pill red">موقوف</span>' : ''}</td><td class="code">${esc(u.username)}</td><td>${roleName[u.role]}</td><td>${RA.ago(u.last_seen)}</td>
        <td><div class="row" style="gap:6px">${u.role === 'student' ? `<a class="btn small" href="#/a/student/${u.id}">التقرير</a><button class="btn small" data-unlock="${u.id}">افتح كتابًا</button>` : ''}<button class="btn small" data-pw="${u.id}">كلمة مرور</button>${u.id != RA.user.id ? `<button class="btn small ${+u.disabled ? '' : 'danger'}" data-dis="${u.id}" data-v="${+u.disabled ? 0 : 1}">${+u.disabled ? 'تفعيل' : 'إيقاف'}</button>` : ''}</div></td></tr>`).join('') || '<tr><td colspan="5" class="empty">لا يوجد.</td></tr>'}</tbody></table></div>`);
    const qf = $('[data-q]', w); qf.onsubmit = e => { e.preventDefault(); RA.go(`#/a/users?role=${role}&q=${encodeURIComponent(qf.q.value)}`); };
    $('[data-new]', w).onclick = () => RA.modal('حساب جديد', `<form><label class="f" for="ur">الدور</label><select class="input" id="ur" name="role"><option value="teacher">معلّم (مجاني، كل الكتب)</option><option value="admin">مشرف عام</option></select>
        <label class="f" for="un">الاسم</label><input class="input" id="un" name="name" required><label class="f" for="uu">اسم المستخدم (بالإنجليزية)</label><input class="input" id="uu" name="username" dir="ltr" required>
        <label class="f" for="up">كلمة مرور مؤقتة</label><input class="input" id="up" name="password" type="text" dir="ltr" required><p class="sub">أرسل الاسم وكلمة المرور للمعلّم، واطلب منه تغييرها من «حسابي».</p>
        <div class="err" hidden></div><button class="btn primary block" style="margin-top:10px">إنشاء</button></form>`, (m, close) => {
      $('form', m).onsubmit = async e => { e.preventDefault(); const f = e.target; try { await api('user_create', Object.fromEntries(new FormData(f))); close(); RA.toast('أُنشئ الحساب'); RA.render(); } catch (er) { const b = $('.err', f); b.textContent = RA.errText(er); b.hidden = false; } };
    });
    $$('[data-pw]', w).forEach(b => b.onclick = () => RA.modal('كلمة مرور جديدة', `<form><input class="input" name="password" dir="ltr" placeholder="٦ أحرف على الأقل" required><button class="btn primary block" style="margin-top:10px">حفظ</button></form>`, (m, close) => {
      $('form', m).onsubmit = async e => { e.preventDefault(); try { await api('user_update', { id: b.dataset.pw, password: e.target.password.value }); close(); RA.toast('تغيّرت كلمة المرور'); } catch (er) { RA.toast(RA.errText(er)); } };
    }));
    $$('[data-dis]', w).forEach(b => b.onclick = async () => { await api('user_update', { id: b.dataset.dis, disabled: +b.dataset.v }); RA.render(); });
    $$('[data-unlock]', w).forEach(b => b.onclick = () => RA.modal('فتح كتاب للطالب بدون رمز', `<form><select class="input" name="book">${bookOpts('twh1', true)}</select><button class="btn primary block" style="margin-top:10px">افتح</button></form>`, (m, close) => {
      $('form', m).onsubmit = async e => { e.preventDefault(); await api('user_update', { id: b.dataset.unlock, unlock: e.target.book.value }); close(); RA.toast('فُتح الكتاب للطالب'); };
    }));
  }, { roles: ['admin'] });
  RA.route('/a/student/:id', id => RA.studentReport(id, '#/a/users?role=student'), { roles: ['admin'] });

  // ───────────── parents ─────────────
  RA.parentHome = async () => {
    const r = await api('children');
    const w = RA.page('أبنائي', `<h1 class="h1">أبنائي</h1><p class="sub">اقرأ مع ابنك أو ابنتك، وتابع تقدّمهما، ووقّع تحدّيات الأسرة.</p>
      <div class="grid g2" style="margin-top:14px">${r.children.length ? r.children.map(k => `<div class="card col"><div class="row"><span class="avatar">${esc(k.name.charAt(0))}</span><b class="grow" style="font-size:19px">${esc(k.name)}</b><span class="streak">🔥 ${num(k.streak || 0)}</span></div>
        <div class="grid" style="grid-template-columns:repeat(3,1fr);gap:8px">${stat(k.done_week, 'دروس أكملها هذا الأسبوع')}${stat(k.quizzes_week, 'اختبارات')}${stat(k.avg_week === null ? '—' : num(k.avg_week) + '٪', 'متوسط الدرجات')}</div>
        <span class="sub">آخر دخول: ${RA.ago(k.last_seen)} · مجموع الدروس المكتملة ${num(k.done_total)}</span>
        <div class="row"><button class="btn primary" data-act="${esc(k.id)}">📖 اقرأ مع ${esc(k.name.split(' ')[0])}</button><a class="btn small" href="#/p/child/${k.id}">التقرير والتوقيعات ←</a></div></div>`).join('')
        : '<p class="card empty">لا يظهر أبناء بعد. تأكّد أن بريدك مسجّل لدى الأكاديمية.</p>'}</div>`);
    $$('[data-act]', w).forEach(b => b.onclick = () => RA.actAs(b.dataset.act));
  };;
  RA.route('/p/child/:id', id => RA.studentReport(id, '#/'), { roles: ['parent'] });
})(window.RA);
