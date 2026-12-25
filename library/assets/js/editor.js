/* Ridwan Academy Library — content editor: correct lesson text, translations, pictures and quiz questions.
   Every save is kept with who made it and can be undone. Corrections live in the database, so updates keep them. */
'use strict';
(function (RA) {
  const { esc, num, icon, api, $, $$ } = RA;
  const isAr = s => /[\u0600-\u06FF]/.test(s || '');
  const SEC = {
    title: 'عنوان الدرس', t: 'ترجمة العنوان', intro: 'مقدّمة', goals: 'الأهداف', before: 'نربطها بما سبق', picHead: 'عنوان الصور', pics: 'الصورة تشرح',
    read: 'أقرأ', learn: 'أتعلّم', tables: 'الجداول', letters: 'حروف الحكم', words: 'كلماتي الجديدة', apply: 'أطبّق', light: 'إضاءة',
    family: 'تحدّي الأسرة', key: 'أهم ما تعلّمت', after: 'نربطها بما بعدها', checks: 'تقويم المستوى', doneMsg: 'رسالة الإتمام'
  };
  const ORDER = Object.keys(SEC);
  const LANGS = { t: ['English', 'Français'], pics: ['الصورة', 'العربية', 'English', 'Français'], words: ['الكلمة', 'النطق', 'المعنى', 'English', 'Français'] };
  const SKIP = ['first', 'kind', 'type', 'color', 'img', 'style'];  // settings, not text
  const KEYS = { h: 'العنوان', cols: 'الأعمدة', rows: 'الصفوف', chips: 'الحروف', note: 'ملاحظة' };
  const QT = { mc: 'اختيار من متعدد', tf: 'صح أو خطأ', multi: 'أكثر من إجابة', match: 'توصيل' };
  const canEdit = () => RA.canEdit();
  const noAccess = () => RA.page('المحتوى', `<div class="card empty"><p>تعديل المحتوى للمسؤول فقط.</p></div>`);
  const clone = o => JSON.parse(JSON.stringify(o));
  const CATF = { subject: 'اسم المادة', subjectEn: 'اسم المادة بالإنجليزية', level: 'المستوى', color: 'لون الغلاف', cover: 'صورة الغلاف', new: 'كتاب جديد', deleted: 'حذف الكتاب' };
  const label = (kind, path) => {
    if (kind === 'cat') return CATF[path] || path;
    if (path === 'units') return 'ترتيب الدروس والوحدات';
    if (/^lessons\.\d+$/.test(path)) return 'درس كامل';
    if (kind === 'fr') return 'ترجمة فرنسية لسؤال';
    if (kind === 'quiz') return path.startsWith('titles') ? 'عنوان الدرس في الاختبار' : 'أسئلة الاختبار';
    if (path === 'quizLessons') return 'قائمة الدروس التي لها اختبار';
    const p = path.split('.').slice(2);
    return (SEC[p[0]] || p[0]) + (p[1] !== undefined && /^\d+$/.test(p[1]) ? ' ' + num(+p[1] + 1) : '');
  };
  const short = v => { if (v == null) return '—'; if (typeof v === 'string') return v; if (typeof v === 'number') return String(v);
    if (Array.isArray(v) && v.length && v[0] && Array.isArray(v[0].lessons)) return RA.unitsCount(v.length) + '، ' + RA.lessonsCount(v.reduce((a, u) => a + u.lessons.length, 0));
    if (Array.isArray(v) && v.every(x => Array.isArray(x))) return num(v.length) + ' سطرًا: ' + v.map(x => x[0] || x[1] || '').filter(Boolean).slice(0, 2).join(' / ');
    if (v && typeof v === 'object' && v.title !== undefined) return 'درس: ' + v.title; if (Array.isArray(v) && v.length && v[0] && v[0].t) return num(v.length) + ' أسئلة'; if (v.en !== undefined) return v.fr || '—'; return JSON.stringify(v); };

  // ───────────── start page: books, drafts to review, latest changes ─────────────
  RA.route('/edit', async () => {
    if (!canEdit()) return noAccess();
    const [d, rc] = await Promise.all([api('edit_drafts'), api('edit_recent')]);
    const cat = RA.catalog || [];
    const admin = RA.user.role === 'admin';
    const w = RA.page('المحتوى', `<div class="row" style="justify-content:space-between"><h1 class="h1">المحتوى</h1>${admin ? `<button class="btn primary" data-newbook>${icon('plus', 18)} كتاب جديد</button>` : ''}</div>
      <p class="sub" style="max-width:70ch">صحّح الدروس وترجماتها وصورها وأسئلة اختباراتها، وأضف أسطرًا ودروسًا ووحدات في أي مكان${admin ? '، وكتبًا جديدة' : ''}. يُحفظ كل تعديل مع اسم من أجراه ويمكن التراجع عنه، ولا يضيع عند تحديث التطبيق.</p>
      ${d.drafts.length ? `<a class="card continue" href="#/edit/review" style="margin-top:14px"><div class="grow"><div class="kicker">تنتظر مراجعة معلّم</div><h2>${num(d.drafts.length)} شرحًا مقترحًا لأسئلة الاختبارات</h2><div class="sub">اقرأ كل شرح واعتمده أو صحّحه</div></div><span class="btn gold">راجِع الشروح</span></a>` : `<div class="card" style="margin-top:14px">${icon('check', 18)} اعتُمدت كل شروح الأسئلة.</div>`}
      <a class="card ed-verse-card" href="#/edit/verses" style="margin-top:12px"><span class="num" style="background:var(--green);color:#fff">﴿﴾</span><span class="grow"><b>فحص آيات القرآن الكريم</b><span class="sub" data-vsum>مقارنة كل آية في الكتب بنصّ المصحف</span></span><span class="btn small">افتح</span></a>
      <div class="section-title"><h2 class="h2">الكتب</h2>${admin ? '<span class="sub">رتّبها كما تظهر في المكتبة</span>' : ''}</div>
      <div class="grid g3">${cat.map((b, i) => `<div class="card ed-book"><span class="thumb">${RA.coverHtml(b, { noLock: true })}</span><a class="grow" href="#/edit/${b.key}"><b>${esc(b.title)}</b><span class="sub">${b.lessons ? RA.lessonsCount(b.lessons) : 'لا دروس بعد'}</span></a>
        ${admin ? `<span class="col ed-order"><button class="iconbtn ghost" data-bmv="${i}.-1" aria-label="قبل" ${i ? '' : 'disabled'}>${icon('up', 18)}</button><button class="iconbtn ghost" data-bmv="${i}.1" aria-label="بعد" ${i < cat.length - 1 ? '' : 'disabled'}>${icon('down', 18)}</button></span>` : ''}</div>`).join('')}</div>
      <div class="section-title"><h2 class="h2">آخر التعديلات</h2></div>
      <div class="card tablewrap" data-recent>${rc.recent.length ? `<table class="t"><tbody>${rc.recent.map(h => { const b = RA.bookInfo(h.book_key); return `<tr><td>${RA.fmtDate(h.created_at)}</td><td>${esc(h.name || '')}</td>
        <td>${b ? `<a href="#/edit/${b.key}${h.lesson ? '/' + h.lesson + '?tab=history' : ''}">${esc(b.title)}${h.lesson ? ' · ' + esc(RA.lessonName(b.key, h.lesson)) : ''}</a>` : esc(h.book_key === '_fr' ? 'الترجمة الفرنسية' : h.book_key)}</td><td>${esc(label(h.kind, h.path))}</td>
        <td><button class="btn small" data-rev="${h.id}">تراجع</button></td></tr>`; }).join('')}</tbody></table>` : '<p class="empty">لم يُعدَّل شيء بعد.</p>'}</div>`);
    $$('[data-rev]', w).forEach(b => b.onclick = async () => {
      if (!(await RA.confirm('إرجاع ما كان قبل هذا التعديل؟', 'تراجع'))) return;
      await api('edit_revert', { id: b.dataset.rev }); RA.clearContent(); RA.fr = null; RA.toast('أُعيد ما كان قبل التعديل'); RA.render();
    });
    $$('[data-bmv]', w).forEach(b => b.onclick = async () => {
      const [i, dir] = b.dataset.bmv.split('.').map(Number); const keys = cat.map(x => x.key);
      [keys[i], keys[i + dir]] = [keys[i + dir], keys[i]];
      await api('book_order', { keys }); RA.clearContent(); RA.render();
    });
    const nb = $('[data-newbook]', w); if (nb) nb.onclick = () => bookForm(null, cat);
    fetch('data/quran-check.json').then(r => r.json()).then(v => { const bad = v.items.filter(x => !['ok', 'noref'].includes(x.status)).length; const el = document.querySelector('[data-vsum]');
      if (el) el.textContent = `${num(v.items.length - bad)} من ${num(v.items.length)} مطابقة لنصّ المصحف` + (bad ? ` · ${num(bad)} تحتاج مراجعة معلّم` : ''); }).catch(() => {});
  }, { roles: ['admin'] });

  const COLORS = ['#1F7A5A', '#2A6F97', '#7A4E9E', '#B8741A', '#8A5A2B', '#B3412A', '#0E4434', '#3D5A80'];
  function bookForm(b, cat) {
    const cur = b || { subject: '', subjectEn: '', level: 'المستوى الأول', color: COLORS[4], cover: '' };
    let cover = cur.cover || '';
    RA.modal(b ? 'بيانات الكتاب' : 'كتاب جديد', `<form class="col" style="gap:4px">
        <label class="f" for="bs">اسم المادة</label><input class="input" id="bs" name="subject" required maxlength="80" value="${esc(cur.subject)}" placeholder="مثل: السيرة النبوية">
        <label class="f" for="be">اسم المادة بالإنجليزية (اختياري)</label><input class="input" id="be" name="subjectEn" maxlength="80" dir="ltr" value="${esc(cur.subjectEn || '')}" placeholder="Seerah">
        <label class="f" for="bl">المستوى</label><input class="input" id="bl" name="level" required maxlength="80" value="${esc(cur.level)}">
        <label class="f">لون الغلاف</label><div class="row swatches">${COLORS.map(c => `<label class="sw" style="--c:${c}"><input type="radio" name="color" value="${c}" ${c.toLowerCase() === String(cur.color).toLowerCase() ? 'checked' : ''}><span aria-label="${c}"></span></label>`).join('')}</div>
        <label class="f">صورة الغلاف (اختياري)</label><div class="row" style="gap:12px;align-items:center"><span class="thumb" style="width:64px" data-prev>${RA.coverHtml(Object.assign({}, cur, { cover }), { noLock: true })}</span>
          <label class="btn small">${icon('plus', 14)} اختر صورة<input type="file" accept="image/jpeg,image/png,image/webp" hidden data-cover></label>${cover ? '<button type="button" class="btn small" data-nocover>بلا صورة</button>' : ''}</div>
        ${b ? '' : `<label class="f" for="bp">مكانه في المكتبة</label><select class="input" id="bp" name="pos"><option value="0">أول المكتبة</option>${cat.map((x, i) => `<option value="${i + 1}" ${i === cat.length - 1 ? 'selected' : ''}>بعد «${esc(x.title)}»</option>`).join('')}</select>`}
        <div class="row" style="margin-top:12px"><button class="btn primary" type="submit">${b ? 'حفظ' : 'أنشئ الكتاب'}</button>${b && b.custom ? `<button type="button" class="btn danger" data-delbook>${icon('trash', 16)} حذف الكتاب</button>` : ''}</div></form>`, (mb, close) => {
      const f = $('form', mb);
      const prev = () => { $('[data-prev]', mb).innerHTML = RA.coverHtml({ subject: f.subject.value, level: f.level.value, color: (f.color.value || COLORS[0]), cover }, { noLock: true }); };
      f.oninput = prev;
      $('[data-cover]', mb).onchange = async e => {
        const file = e.target.files[0]; if (!file) return;
        const fd = new FormData(); fd.append('file', file);
        try { cover = (await api('edit_image', fd)).path; prev(); } catch (x) { RA.toast(RA.errText(x)); }
      };
      const nc = $('[data-nocover]', mb); if (nc) nc.onclick = () => { cover = ''; prev(); };
      const del = $('[data-delbook]', mb);
      if (del) del.onclick = async () => {
        if (!(await RA.confirm('حذف «' + b.title + '» من المكتبة؟ يختفي الكتاب عن الجميع، ورموز الدخول التي صدرت له لا تفتح شيئًا.', 'احذف الكتاب'))) return;
        await api('book_delete', { key: b.key }); close(); RA.clearContent(); RA.toast('حُذف الكتاب'); RA.go('#/edit');
      };
      f.onsubmit = async e => {
        e.preventDefault();
        const data = { subject: f.subject.value.trim(), subjectEn: f.subjectEn.value.trim(), level: f.level.value.trim(), color: f.color.value || COLORS[0], cover };
        try {
          if (b) { await api('book_save', Object.assign({ key: b.key }, data)); close(); RA.clearContent(); RA.toast('حُفظت بيانات الكتاب'); RA.render(); }
          else { const r = await api('book_add', Object.assign({ pos: +f.pos.value }, data)); close(); RA.clearContent(); RA.toast('أُنشئ الكتاب. أضف دروسه الآن.'); RA.go('#/edit/' + r.key); }
        } catch (x) { RA.toast(RA.errText(x)); }
      };
    });
  }

  // ───────────── Qur'an verses compared with a verified Mushaf text ─────────────
  const WHY = { gap: 'يحذف الاقتباس جزءًا من وسط الآية دون علامة حذف (…). أكمل الآية أو ضع «…» مكان المحذوف.', text: 'حروف الاقتباس تختلف عن نصّ المصحف. قارن الكلمات.',
    minor: 'فرق صغير في الحروف عن نصّ المصحف. راجِعه.', ref: 'نصّ الآية صحيح لكنه في موضع غير المذكور.', badref: 'لم يُعثر على هذا النص في المصحف.' };
  RA.route('/edit/verses', async () => {
    if (!canEdit()) return noAccess();
    const v = await (await fetch('data/quran-check.json')).json();
    const bad = v.items.filter(x => !['ok', 'noref'].includes(x.status));
    const where = x => { const b = RA.bookInfo(x.book); const quiz = x.path.startsWith('quiz.');
      return `<a href="#/edit/${x.book}/${x.lesson}${quiz ? '?tab=quiz' : ''}">${esc(b ? b.title : x.book)} · الدرس ${num(x.lesson)}${quiz ? ' · الاختبار' : ''}</a>`; };
    RA.page('فحص الآيات', `<h1 class="h1">فحص آيات القرآن الكريم</h1>
      <div class="grid g2" style="margin-top:12px"><div class="card stat-big"><b>${num(v.items.length - bad.length)}</b><span>من ${num(v.items.length)} آية مطابقة لنصّ المصحف حرفًا بحرف، ومعها رقم السورة والآية إن ذُكر</span></div>
        <div class="card stat-big ${bad.length ? 'warn' : ''}"><b>${num(bad.length)}</b><span>${bad.length ? 'تحتاج مراجعة معلّم' : 'لا شيء يحتاج مراجعة'}</span></div></div>
      <p class="sub" style="max-width:76ch">قُورن كل نصّ بين القوسين ﴿ ﴾ بنصّ المصحف من حيث الحروف والكلمات وموضع الآية. وقُورنت الحركات أيضًا حرفًا حرفًا، مع مراعاة الفرق بين الرسم العثماني في المصحف والرسم الإملائي في الكتب، فلم يظهر أيّ اختلاف عند آخر فحص. وإذا عدّل معلّمٌ آيةً بعد ذلك فليراجع حروفها وتشكيلها بنفسه.</p>
      ${bad.map(x => `<section class="card verse-issue" style="margin-top:12px"><div class="row" style="justify-content:space-between"><b>${where(x)}</b><span class="pill red">${esc(x.ref || x.suggest || '')}</span></div>
        <p style="margin:8px 0 4px">${esc(WHY[x.status] || '')}${x.suggest && x.status === 'ref' ? ' الموضع الصحيح: ' + esc(x.suggest) : ''}</p>
        <div class="verse-cmp"><div><span class="sub">في الكتاب</span><p class="ar">﴿${esc(x.quote)}﴾</p></div><div><span class="sub">في المصحف</span><p class="quran">${esc(x.mushaf || '')}</p></div></div>
        <a class="btn small primary" href="#/edit/${x.book}/${x.lesson}${x.path.startsWith('quiz.') ? '?tab=quiz' : ''}">تصحيح في المحرّر</a></section>`).join('')}
      <details class="card" style="margin-top:14px"><summary><b>كل الآيات المطابقة (${num(v.items.length - bad.length)})</b></summary><div class="tablewrap"><table class="t stack"><thead><tr><th>الموضع</th><th>الآية</th><th>السورة والآية</th></tr></thead><tbody>
        ${v.items.filter(x => ['ok', 'noref'].includes(x.status)).map(x => `<tr><td>${where(x)}</td><td class="ar">﴿${esc(x.quote)}﴾</td><td>${esc(x.ref || x.suggest || '')}${x.ref ? '' : ' <span class="sub">(غير مذكورة في الكتاب)</span>'}</td></tr>`).join('')}</tbody></table></div></details>
      <p class="sub" style="margin-top:12px">نصّ المصحف للمقارنة: ${esc(v.source)}، مرخّص بـ CC BY-SA 4.0.</p>`, { back: '#/edit' });
  }, { roles: ['admin'] });

  // ───────────── suggested explanations waiting for a teacher ─────────────
  RA.route('/edit/review', async (query = {}) => {
    if (!canEdit()) return noAccess();
    const d = await api('edit_drafts');
    const only = query.book || '';
    const list = d.drafts.filter(x => !only || x.book === only);
    const groups = {};
    list.forEach(x => { const k = x.book + '/' + x.lesson; (groups[k] = groups[k] || []).push(x); });
    const books = [...new Set(d.drafts.map(x => x.book))];
    const w = RA.page('مراجعة الشروح', `<div class="row" style="justify-content:space-between"><h1 class="h1">مراجعة الشروح المقترحة</h1>
        <select class="input" style="width:auto" data-filter aria-label="الكتاب"><option value="">كل الكتب (${num(d.drafts.length)})</option>${books.map(k => { const b = RA.bookInfo(k); return `<option value="${k}" ${k === only ? 'selected' : ''}>${esc(b ? b.title : k)} (${num(d.drafts.filter(x => x.book === k).length)})</option>`; }).join('')}</select></div>
      <p class="sub" style="max-width:72ch">هذه الشروح أُخذت من جمل الدرس نفسه أو كُتبت مسودةً، لتظهر للطالب بعد إجابته بدل «أحسنت!» وحدها. اقرأ كل شرح: إن كان صحيحًا فاعتمده، وإن احتاج تصحيحًا فاضغط «تعديل».</p>
      ${Object.keys(groups).length ? Object.entries(groups).map(([k, xs]) => { const [bk, n] = k.split('/'); const b = RA.bookInfo(bk);
        return `<section class="card" style="margin-top:14px"><div class="row" style="justify-content:space-between"><h2 class="h2">${esc(b ? b.title : bk)} · الدرس ${num(+n)}</h2>
          <div class="row"><a class="btn small" href="#/edit/${bk}/${n}?tab=quiz">تعديل أسئلة الدرس</a><button class="btn small primary" data-all="${k}">اعتماد الكل (${num(xs.length)})</button></div></div>
          ${xs.map(x => `<div class="ed-draft"><div class="ar">${esc(x.q)}</div>${x.answer ? `<div class="sub">${icon('check', 14)} ${esc(x.answer)}</div>` : ''}
            <div class="ed-expl"><span class="ar">${esc(x.e)}</span>${x.en ? `<span class="tr" lang="en" dir="ltr">${esc(x.en)}</span>` : ''}</div>
            <div class="row"><button class="btn small primary" data-ok="${k}/${x.qi}">${icon('check', 14)} اعتماد</button><a class="btn small" href="#/edit/${bk}/${n}?tab=quiz&q=${x.qi}">تعديل</a></div></div>`).join('')}</section>`; }).join('')
      : '<div class="card empty" style="margin-top:14px"><p>لا توجد شروح تنتظر المراجعة. أحسنتم!</p></div>'}`, { back: '#/edit' });
    $('[data-filter]', w).onchange = e => RA.go('#/edit/review' + (e.target.value ? '?book=' + e.target.value : ''));
    $$('[data-ok]', w).forEach(b => b.onclick = async () => { const [bk, n, qi] = b.dataset.ok.split('/'); b.disabled = true; await api('edit_approve', { book: bk, lesson: +n, qi: +qi }); RA.clearContent(); b.closest('.ed-draft').remove(); RA.toast('اعتُمد الشرح'); });
    $$('[data-all]', w).forEach(b => b.onclick = async () => { const [bk, n] = b.dataset.all.split('/'); b.disabled = true; await api('edit_approve', { book: bk, lesson: +n, qi: 'all' }); RA.clearContent(); RA.toast('اعتُمدت شروح الدرس'); RA.render(); });
  }, { roles: ['admin'] });

  // ───────────── one book: its units and lessons, in order ─────────────
  RA.route('/edit/:key', async (key) => {
    if (!canEdit()) return noAccess();
    const bk = await RA.book(key);
    const info = RA.bookInfo(key);
    if (!info) return RA.go('#/edit');
    const admin = RA.user.role === 'admin';
    const units = clone(bk.units);
    const removed = Object.keys(bk.lessons).map(Number).filter(id => !bk.order.includes(id));
    const name = id => esc(bk.lessons[id].title || 'درس بلا عنوان');
    const add = (ui, pos) => `<button class="ed-ins" data-add="${ui}.${pos}">${icon('plus', 14)} درس هنا</button>`;
    const w = RA.page(info.title, `<div class="ed-bookhead"><span class="thumb" style="width:76px">${RA.coverHtml(info, { noLock: true })}</span>
        <div class="grow"><h1 class="h1">${esc(info.title)}</h1><div class="sub">${bk.order.length ? RA.lessonsCount(bk.order.length) : 'لا دروس بعد'}، ${RA.unitsCount(units.length)}</div></div>
        <div class="row">${admin ? `<button class="btn small" data-info>${icon('pen', 16)} بيانات الكتاب</button>` : ''}<a class="btn small" href="#/book/${key}">${icon('eye', 16)} كما يراه الطالب</a></div></div>
      <p class="sub" style="max-width:72ch">اضغط على درس لتعديل نصّه واختباره. أضف درسًا في أي مكان، وحرّك الدروس بالأسهم؛ أرقام الدروس تتبع ترتيبها، وتقدّم الطلاب في كل درس يبقى معه.</p>
      ${units.map((u, ui) => `<section class="card ed-unit">
        <div class="row ed-unit-h"><input class="input" value="${esc(u.title)}" data-ut="${ui}" aria-label="عنوان الوحدة" maxlength="200">
          <button class="iconbtn ghost" data-umv="${ui}.-1" aria-label="الوحدة قبل" ${ui ? '' : 'disabled'}>${icon('up', 18)}</button>
          <button class="iconbtn ghost" data-umv="${ui}.1" aria-label="الوحدة بعد" ${ui < units.length - 1 ? '' : 'disabled'}>${icon('down', 18)}</button>
          ${u.lessons.length || units.length === 1 ? '' : `<button class="iconbtn ghost" data-udel="${ui}" aria-label="احذف الوحدة الفارغة">${icon('trash', 18)}</button>`}</div>
        ${add(ui, 0)}
        ${u.lessons.map((id, j) => `<div class="ed-lrow"><span class="num">${esc(bk.labels[id - 1] || '')}</span>
          <a class="grow" href="#/edit/${key}/${id}"><span class="t">${name(id)}</span><small>${esc((bk.lessons[id].t || [])[0] || '')}</small></a>
          ${bk.quizLessons.includes(id) ? '<span class="pill gray">اختبار</span>' : ''}
          <button class="iconbtn ghost" data-lmv="${ui}.${j}.-1" aria-label="قبل" ${ui || j ? '' : 'disabled'}>${icon('up', 18)}</button>
          <button class="iconbtn ghost" data-lmv="${ui}.${j}.1" aria-label="بعد" ${ui < units.length - 1 || j < u.lessons.length - 1 ? '' : 'disabled'}>${icon('down', 18)}</button>
          <button class="iconbtn ghost" data-ldel="${ui}.${j}" aria-label="احذف الدرس من الكتاب">${icon('trash', 18)}</button></div>${add(ui, j + 1)}`).join('')}
      </section>`).join('')}
      <button class="btn" data-unit style="margin-top:12px">${icon('plus', 18)} وحدة جديدة</button>
      ${removed.length ? `<details class="card" style="margin-top:14px"><summary><b>دروس محذوفة من الكتاب (${num(removed.length)})</b></summary>
        ${removed.map(id => `<div class="ed-lrow"><span class="grow">${name(id)}</span><button class="btn small" data-back="${id}">أرجعه إلى آخر الكتاب</button></div>`).join('')}</details>` : ''}`, { back: '#/edit' });
    const save = async (msg) => {
      try { await api('units_save', { book: key, units }); RA.clearContent(); if (msg) RA.toast(msg); RA.render(); }
      catch (x) { RA.toast(RA.errText(x)); }
    };
    $$('[data-ut]', w).forEach(inp => inp.onchange = () => { units[+inp.dataset.ut].title = inp.value.trim(); save('حُفظ عنوان الوحدة'); });
    $$('[data-umv]', w).forEach(b => b.onclick = () => { const [i, d] = b.dataset.umv.split('.').map(Number); [units[i], units[i + d]] = [units[i + d], units[i]]; save(); });
    $$('[data-udel]', w).forEach(b => b.onclick = () => { units.splice(+b.dataset.udel, 1); save('حُذفت الوحدة'); });
    $$('[data-lmv]', w).forEach(b => b.onclick = () => {
      const [ui, j, d] = b.dataset.lmv.split('.').map(Number); const ls = units[ui].lessons; const id = ls[j];
      if (d < 0 && j === 0) { ls.shift(); units[ui - 1].lessons.push(id); }                       // to the end of the unit before
      else if (d > 0 && j === ls.length - 1) { ls.pop(); units[ui + 1].lessons.unshift(id); }      // to the start of the unit after
      else [ls[j], ls[j + d]] = [ls[j + d], ls[j]];
      save();
    });
    $$('[data-ldel]', w).forEach(b => b.onclick = async () => {
      const [ui, j] = b.dataset.ldel.split('.').map(Number); const id = units[ui].lessons[j];
      if (!(await RA.confirm('حذف «' + bk.lessons[id].title + '» من الكتاب؟ لن يظهر للطلاب، ويمكن إرجاعه من أسفل هذه الصفحة.', 'احذف'))) return;
      units[ui].lessons.splice(j, 1); save('حُذف الدرس من الكتاب');
    });
    $$('[data-back]', w).forEach(b => b.onclick = () => { units[units.length - 1].lessons.push(+b.dataset.back); save('أُرجع الدرس'); });
    $('[data-unit]', w).onclick = () => { units.push({ title: 'الوحدة ' + num(units.length + 1), lessons: [] }); save('أُضيفت وحدة جديدة'); };
    const bi = $('[data-info]', w); if (bi) bi.onclick = () => bookForm(info, RA.catalog || []);
    $$('[data-add]', w).forEach(b => b.onclick = () => {
      const [ui, pos] = b.dataset.add.split('.').map(Number);
      RA.modal('درس جديد', `<form class="col" style="gap:4px">
          <label class="f" for="lt">عنوان الدرس</label><input class="input" id="lt" name="title" required maxlength="300">
          <label class="f" for="le">العنوان بالإنجليزية (اختياري)</label><input class="input" id="le" name="en" dir="ltr" maxlength="300">
          <label class="f" for="lf">العنوان بالفرنسية (اختياري)</label><input class="input" id="lf" name="fr" dir="ltr" maxlength="300">
          <p class="sub">يُضاف في «${esc(units[ui].title)}»${pos ? ' بعد «' + name(units[ui].lessons[pos - 1]) + '»' : ' في أولها'}. بعد إنشائه تكتب نصّه وأسئلته.</p>
          <button class="btn primary" type="submit">أنشئ الدرس</button></form>`, (mb, close) => {
        $('form', mb).onsubmit = async e => {
          e.preventDefault(); const f = e.target;
          try { const r = await api('lesson_add', { book: key, unit: ui, pos, title: f.title.value.trim(), en: f.en.value.trim(), fr: f.fr.value.trim() });
            close(); RA.clearContent(); RA.toast('أُنشئ الدرس'); RA.go(`#/edit/${key}/${r.id}`); }
          catch (x) { RA.toast(RA.errText(x)); }
        };
      });
    });
  }, { roles: ['admin'] });

  // ───────────── one lesson: text, quiz, history ─────────────
  RA.route('/edit/:key/:n', async (key, n, query) => {
    if (!canEdit()) return noAccess();
    n = +n;
    const tab = query.tab || 'text';
    const d = await api('edit_get', { book: key, lesson: n });
    const b = RA.bookInfo(key) || { title: d.title, level: d.level };
    const dirty = new Map();
    const order = d.order || [], at = order.indexOf(n), prevN = order[at - 1], nextN = order[at + 1];
    const lname = id => { const l = (d.labels || [])[id - 1] || ''; return l === '✓' ? 'المراجعة' : l === '★' ? 'التمهيد' : 'الدرس ' + (l || num(id)); };
    const head = `<div class="ed-head"><div class="grow"><div class="sub"><a href="#/edit/${key}">${esc(b.title)}</a></div><h1 class="h1">${d.inOrder === false ? 'درس محذوف' : esc(lname(n))}: ${esc(d.lesson.title || '')}</h1></div>
      <div class="row"><a class="iconbtn ghost" ${prevN ? `href="#/edit/${key}/${prevN}?tab=${tab}"` : 'aria-disabled="true"'} aria-label="الدرس السابق">${icon('back')}</a>
        <select class="input" style="width:auto" data-jump aria-label="انتقل إلى درس">${order.map(id => `<option value="${id}" ${id === n ? 'selected' : ''}>${esc(lname(id))}</option>`).join('')}${d.inOrder === false ? `<option value="${n}" selected>درس محذوف</option>` : ''}</select>
        <a class="iconbtn ghost" ${nextN ? `href="#/edit/${key}/${nextN}?tab=${tab}"` : 'aria-disabled="true"'} aria-label="الدرس التالي">${icon('next')}</a>
        <a class="btn small" href="#/lesson/${key}/${n}">${icon('eye', 16)} معاينة</a></div></div>
      <div class="seg ed-tabs" role="tablist">${[['text', 'نص الدرس'], ['quiz', 'الاختبار (' + num(d.quiz.length) + ')'], ['history', 'السجل (' + num(d.history.length) + ')']].map(([t, l]) => `<a role="tab" class="${t === tab ? 'on' : ''}" href="#/edit/${key}/${n}?tab=${t}">${l}</a>`).join('')}</div>`;
    const w = RA.page('تعديل الدرس', head + (d.inOrder === false ? '<div class="card live" style="margin-top:10px">هذا الدرس محذوف من الكتاب فلا يراه الطلاب. يمكنك إرجاعه من صفحة الكتاب.</div>' : '') + '<div data-body></div>', { back: '#/edit/' + key });
    const body = $('[data-body]', w);
    $('[data-jump]', w).onchange = e => RA.go(`#/edit/${key}/${e.target.value}?tab=${tab}`);
    // Leaving with unsaved changes asks first.
    const leave = e => { if (dirty.size) { e.preventDefault(); e.returnValue = ''; } };
    window.addEventListener('beforeunload', leave);
    RA.cleanup = () => window.removeEventListener('beforeunload', leave);

    if (tab === 'history') return drawHistory(body, d, key, n);
    if (tab === 'quiz') return drawQuiz(body, d, key, n, query);
    drawText(body, d, key, n, dirty);
  }, { roles: ['admin'] });

  // Lesson text: every piece of text becomes a field, grouped by section. In the list sections, lines can also be
  // added anywhere, moved and removed; such a section is then saved as a whole.
  const STRUCT = ['goals', 'before', 'after', 'pics', 'read', 'learn', 'apply', 'light', 'family', 'key', 'words'];
  const BLANK = sec => sec === 'words' ? ['', '', '', '', ''] : ['', '', ''];
  function drawText(body, d, key, n, dirty) {
    const orig = clone(d.lesson), L = clone(d.lesson), edited = new Set(d.edited);
    const structural = new Set();
    const rel = path => path.split('.').slice(2);            // "lessons.N.read.2.0" → ["read", "2", "0"]
    const setAt = (path, v) => { const ks = rel(path); let o = L; ks.slice(0, -1).forEach(k => o = o[k]); o[ks[ks.length - 1]] = v; };
    const field = (path, value, lab) => {
      const ar = isAr(value) || (lab === 'العربية' && !value);
      return `<div class="ed-f ${edited.has(path) ? 'was' : ''}"><label>${esc(lab)}${edited.has(path) ? ' · <span class="pill gold">معدَّل</span>' : ''}</label>
        <textarea data-p="${esc(path)}" class="${ar ? 'ar' : 'lt'}" dir="${ar ? 'rtl' : 'ltr'}" rows="1" lang="${ar ? 'ar' : 'en'}">${esc(value)}</textarea></div>`;
    };
    const pic = (path, value) => `<div class="ed-pic"><img src="${esc(RA.img(value))}" alt="" loading="lazy"><label class="btn small">${icon('plus', 14)} استبدال الصورة<input type="file" accept="image/jpeg,image/png,image/webp" hidden data-img="${esc(path)}"></label></div>`;
    const walk = (v, path, sec, labs) => {
      if (typeof v === 'string') return field(path, v, labs);
      if (Array.isArray(v)) {
        if (v.every(x => x === null || typeof x !== 'object')) {
          // a line in its languages; numbers in it are markers (such as a Qur'an verse flag), not text
          const names = LANGS[sec] || ['العربية', 'English', 'Français'];
          return `<div class="ed-item">${v.map((x, i) => typeof x !== 'string' ? '' : field(path + '.' + i, x, names[i] || (isAr(x) ? 'العربية' : 'ترجمة'))).join('')}</div>`;
        }
        return v.map((x, i) => walk(x, path + '.' + i, sec, labs + ' ' + num(i + 1))).join('');
      }
      if (v && typeof v === 'object') return `<div class="ed-item">${Object.keys(v).filter(k => !SKIP.includes(k)).map(k => walk(v[k], path + '.' + k, sec, labs + ' · ' + (KEYS[k] || k))).join('')}</div>`;
      return '';
    };
    const ins = (sec, i, first) => `<button class="ed-ins ${first ? 'first' : ''}" data-ins="${sec}.${i}">${icon('plus', 14)} ${sec === 'pics' ? (first ? 'صورة في البداية' : 'صورة هنا') : (first ? 'سطر في البداية' : 'سطر هنا')}</button>`;
    const item = (sec, it, i, count) => {
      const names = LANGS[sec] || ['العربية', 'English', 'Français'];
      const base = `lessons.${n}.${sec}.${i}`;
      return `<div class="ed-item ed-line" data-item="${sec}.${i}">${it.map((x, j) => typeof x !== 'string' ? '' : sec === 'pics' && j === 0 ? pic(base + '.0', x) : field(base + '.' + j, x, names[j] || 'ترجمة')).join('')}
        <div class="ed-tools">${['read', 'learn'].includes(sec) ? `<label class="chk"><input type="checkbox" data-verse="${sec}.${i}" ${it[3] === 1 ? 'checked' : ''}> آية قرآنية</label>` : ''}<span class="grow"></span>
          <button class="iconbtn ghost" data-mv="${sec}.${i}.-1" aria-label="انقل للأعلى" ${i ? '' : 'disabled'}>${icon('up', 18)}</button>
          <button class="iconbtn ghost" data-mv="${sec}.${i}.1" aria-label="انقل للأسفل" ${i < count - 1 ? '' : 'disabled'}>${icon('down', 18)}</button>
          <button class="iconbtn ghost" data-rm="${sec}.${i}" aria-label="احذف">${icon('trash', 18)}</button></div></div>${ins(sec, i + 1)}`;
    };
    const section = k => STRUCT.includes(k) && Array.isArray(L[k])
      ? `<section class="card ed-sec" id="sec-${k}"><div class="row" style="justify-content:space-between"><h2 class="h2">${esc(SEC[k] || k)}</h2>${structural.has(k) ? '<span class="pill gold">غير محفوظ</span>' : ''}</div>
          ${ins(k, 0, true)}${L[k].map((it, i) => item(k, it, i, L[k].length)).join('') || '<p class="sub">لا شيء في هذا القسم بعد.</p>'}</section>`
      : `<section class="card ed-sec"><h2 class="h2">${esc(SEC[k] || k)}</h2>${walk(L[k], `lessons.${n}.${k}`, k, SEC[k] || k)}</section>`;
    // What would be saved: whole sections that changed shape, and single fields elsewhere.
    const pending = () => {
      const out = [];
      const diff = (a, b, path) => {
        if (typeof b === 'string') { if (a !== b) out.push({ path, value: b }); return; }
        if (Array.isArray(b)) b.forEach((x, i) => diff(a ? a[i] : undefined, x, path + '.' + i));
        else if (b && typeof b === 'object') Object.keys(b).forEach(k => diff(a ? a[k] : undefined, b[k], path + '.' + k));
      };
      for (const k of Object.keys(L)) {
        if (structural.has(k)) out.push({ path: `lessons.${n}.${k}`, value: L[k] });
        else diff(orig[k], L[k], `lessons.${n}.${k}`);
      }
      return out;
    };
    const draw = focus => {
      const secs = ORDER.filter(k => L[k] !== undefined).concat(Object.keys(L).filter(k => !ORDER.includes(k) && !['locked', 'mark'].includes(k)));
      const missing = STRUCT.filter(k => L[k] === undefined);
      body.innerHTML = `<p class="sub">اكتب التصحيح في مكانه ثم اضغط «حفظ». أضف سطرًا أو صورة من أزرار «+»، وحرّك الأسطر بالأسهم. الحقول المعدَّلة سابقًا عليها علامة، ويمكنك التراجع عن أي تعديل من «السجل».</p>
        ${secs.map(section).join('')}
        ${missing.length ? `<div class="card row" style="gap:10px"><label class="f" for="addsec" style="margin:0">أضف قسمًا إلى الدرس</label><select class="input" id="addsec" style="width:auto" data-addsec><option value="">اختر…</option>${missing.map(k => `<option value="${k}">${esc(SEC[k])}</option>`).join('')}</select></div>` : ''}
        <input type="file" accept="image/jpeg,image/png,image/webp" hidden data-newpic>
        <div class="savebar" hidden><span data-count></span><button class="btn" data-undo>تراجع</button><button class="btn primary" data-save>${icon('check', 18)} حفظ</button></div>`;
      bind();
      upd();
      if (focus) { const t = $(`[data-item="${focus}"] textarea`, body); if (t) { t.focus(); t.scrollIntoView({ block: 'center' }); } }
    };
    const upd = () => {
      const c = pending().length; const bar = $('.savebar', body);
      bar.hidden = !c; $('[data-count]', bar).textContent = c === 1 ? 'تعديل واحد غير محفوظ' : num(c) + ' تعديلات غير محفوظة';
      if (c) dirty.set('text', c); else dirty.delete('text');
    };
    const grow = t => { t.style.height = 'auto'; t.style.height = t.scrollHeight + 2 + 'px'; };
    let picAt = null;
    const upload = async file => { const fd = new FormData(); fd.append('file', file); return (await api('edit_image', fd)).path; };
    function bind() {
      $$('textarea[data-p]', body).forEach(t => { grow(t); t.oninput = () => { grow(t); setAt(t.dataset.p, t.value); t.closest('.ed-f').classList.toggle('changed', t.value !== (rel(t.dataset.p).reduce((o, k) => o == null ? o : o[k], orig))); upd(); }; });
      $$('[data-img]', body).forEach(inp => inp.onchange = async () => {
        const f = inp.files[0]; if (!f) return;
        try { const p = await upload(f); setAt(inp.dataset.img, p); inp.closest('.ed-pic').querySelector('img').src = RA.img(p); inp.closest('.ed-pic').classList.add('changed'); upd(); RA.toast('رُفعت الصورة'); }
        catch (x) { RA.toast(RA.errText(x)); }
      });
      $$('[data-verse]', body).forEach(c => c.onchange = () => {
        const [sec, i] = c.dataset.verse.split('.'); const it = L[sec][+i];
        if (c.checked) { it[3] = 1; } else it.length = 3;
        structural.add(sec); upd();
      });
      $$('[data-mv]', body).forEach(b => b.onclick = () => {
        const [sec, i, dir] = b.dataset.mv.split('.'); const a = L[sec], x = +i, y = x + +dir;
        [a[x], a[y]] = [a[y], a[x]]; structural.add(sec); draw(sec + '.' + y);
      });
      $$('[data-rm]', body).forEach(b => b.onclick = async () => {
        const [sec, i] = b.dataset.rm.split('.');
        if (!(await RA.confirm(sec === 'pics' ? 'حذف هذه الصورة من الدرس؟' : 'حذف هذا السطر من الدرس؟', 'احذف'))) return;
        L[sec].splice(+i, 1); structural.add(sec); draw();
      });
      $$('[data-ins]', body).forEach(b => b.onclick = () => {
        const [sec, i] = b.dataset.ins.split('.');
        if (sec === 'pics') { picAt = +i; $('[data-newpic]', body).click(); return; }
        L[sec].splice(+i, 0, BLANK(sec)); structural.add(sec); draw(sec + '.' + i);
      });
      $('[data-newpic]', body).onchange = async e => {
        const f = e.target.files[0]; if (!f || picAt === null) return;
        try { const p = await upload(f); L.pics.splice(picAt, 0, [p, '', '', '']); structural.add('pics'); draw('pics.' + picAt); RA.toast('أُضيفت الصورة. اكتب شرحها.'); }
        catch (x) { RA.toast(RA.errText(x)); }
      };
      const as = $('[data-addsec]', body);
      if (as) as.onchange = () => { const k = as.value; if (!k) return; L[k] = k === 'pics' ? [] : [BLANK(k)]; structural.add(k); draw(k === 'pics' ? null : k + '.0'); if (k === 'pics') $('#sec-pics', body).scrollIntoView({ block: 'center' }); };
      $('[data-undo]', body).onclick = () => { dirty.delete('text'); RA.render(); };
      $('[data-save]', body).onclick = async e => {
        e.target.disabled = true;
        try {
          const r = await api('edit_save', { book: key, lesson: n, kind: 'book', changes: pending() });
          dirty.delete('text'); RA.clearContent(); RA.toast(r.saved ? 'حُفظ ' + num(r.saved) + ' تعديل' : 'لا تغيير'); RA.render();
        } catch (x) { RA.toast(RA.errText(x)); e.target.disabled = false; }
      };
    }
    draw();
  }

  // Quiz: questions, options, the right answer, the explanation, and the French beside each English text.
  async function drawQuiz(body, d, key, n, query) {
    const fr = clone(await RA.loadFR());
    const qs = clone(d.quiz);
    const frEdits = {};
    let changed = false;
    const frOf = en => (en in frEdits ? frEdits[en] : fr[en] || '');
    const tri = (path, pair, ph) => `<div class="ed-tri"><textarea class="ar" dir="rtl" rows="1" data-q="${path}.0" placeholder="${ph}">${esc(pair[0] || '')}</textarea>
      <input class="input lt" dir="ltr" lang="en" data-q="${path}.1" value="${esc(pair[1] || '')}" placeholder="English"><input class="input lt" dir="ltr" lang="fr" data-fr="${path}.1" value="${esc(frOf(pair[1] || ''))}" placeholder="Français"></div>`;
    const get = p => p.split('.').reduce((o, k) => o[k], qs);
    const set = (p, v) => { const ks = p.split('.'); const last = ks.pop(); ks.reduce((o, k) => o[k], qs)[last] = v; };
    const draw = () => {
      body.innerHTML = `<p class="sub">اكتب السؤال والخيارات بالعربية ومعها الترجمة، وحدّد الإجابة الصحيحة. الشرح يظهر للطالب بعد إجابته.</p>
        ${qs.map((x, i) => `<section class="card ed-q" id="q${i}"><div class="row" style="justify-content:space-between">
            <div class="row"><b>السؤال ${num(i + 1)}</b><select class="input" style="width:auto" data-type="${i}" aria-label="نوع السؤال">${Object.entries(QT).map(([t, l]) => `<option value="${t}" ${x.t === t ? 'selected' : ''}>${l}</option>`).join('')}</select>
              ${x.draft ? `<label class="pill gold" style="gap:6px"><input type="checkbox" data-approve="${i}"> اعتمدتُ الشرح</label>` : ''}</div>
            <div class="row"><button class="iconbtn ghost" data-up="${i}" aria-label="أعلى" ${i ? '' : 'disabled'}>▲</button><button class="iconbtn ghost" data-down="${i}" aria-label="أسفل" ${i < qs.length - 1 ? '' : 'disabled'}>▼</button><button class="btn small danger" data-del="${i}">حذف</button></div></div>
          <label class="f">نص السؤال</label>${tri(i + '.q', x.q, 'السؤال بالعربية')}
          ${x.t === 'match' ? `<label class="f">الأزواج (اليمين يُوصل بما يقابله)</label>${x.pairs.map((p, j) => `<div class="ed-pair">${tri(`${i}.pairs.${j}.0`, p[0], 'الطرف الأول')}<span aria-hidden="true">⟵</span>${tri(`${i}.pairs.${j}.1`, p[1], 'ما يقابله')}<button class="btn small danger" data-delp="${i}.${j}" aria-label="حذف الزوج">×</button></div>`).join('')}
              <button class="btn small" data-addp="${i}">${icon('plus', 14)} زوج جديد</button>`
            : `<label class="f">الخيارات — حدّد الصحيح${x.t === 'multi' ? 'ة (أكثر من واحد)' : ''}</label>${x.o.map((o, j) => `<div class="ed-opt"><input type="${x.t === 'multi' ? 'checkbox' : 'radio'}" name="c${i}" data-c="${i}.${j}" ${(x.t === 'multi' ? (x.c || []).includes(j) : x.c === j) ? 'checked' : ''} aria-label="الإجابة الصحيحة">${tri(`${i}.o.${j}`, o, 'الخيار بالعربية')}${x.t !== 'tf' ? `<button class="btn small danger" data-delo="${i}.${j}" aria-label="حذف الخيار">×</button>` : ''}</div>`).join('')}
              ${x.t !== 'tf' ? `<button class="btn small" data-addo="${i}">${icon('plus', 14)} خيار جديد</button>` : ''}`}
          <label class="f">الشرح بعد الإجابة</label>${tri(i + '.e', x.e || ['', ''], 'لماذا هذه هي الإجابة؟')}
        </section>`).join('')}
        <button class="btn" data-add>${icon('plus', 18)} سؤال جديد</button>
        <div class="savebar" ${changed ? '' : 'hidden'}><span>تعديلات غير محفوظة</span><button class="btn" data-undo>تراجع</button><button class="btn primary" data-save>${icon('check', 18)} حفظ الاختبار</button></div>`;
      const grow = t => { t.style.height = 'auto'; t.style.height = t.scrollHeight + 2 + 'px'; };
      const dirtyNow = () => { changed = true; $('.savebar', body).hidden = false; };
      $$('textarea[data-q], input[data-q]', body).forEach(t => { if (t.tagName === 'TEXTAREA') grow(t); t.oninput = () => {
        if (t.tagName === 'TEXTAREA') grow(t);
        const p = t.dataset.q; const ks = p.split('.'); const base = ks.slice(0, -1).join('.');
        if (!get(base)) set(base, ['', '']);
        set(p, t.value);
        if (ks[ks.length - 1] === '1') { const frIn = body.querySelector(`[data-fr="${p}"]`); if (frIn) frIn.value = frOf(t.value); }
        dirtyNow(); }; });
      $$('input[data-fr]', body).forEach(t => t.oninput = () => { const en = get(t.dataset.fr); if (en) { frEdits[en] = t.value; dirtyNow(); } });
      $$('[data-c]', body).forEach(c => c.onchange = () => { const [i, j] = c.dataset.c.split('.').map(Number); const x = qs[i];
        if (x.t === 'multi') x.c = $$(`[name=c${i}]`, body).map((el, k) => el.checked ? k : -1).filter(k => k >= 0); else x.c = j; dirtyNow(); });
      $$('[data-approve]', body).forEach(c => c.onchange = () => { const x = qs[+c.dataset.approve]; if (c.checked) delete x.draft; else x.draft = 1; dirtyNow(); });
      const re = fn => e => { fn(e.currentTarget.dataset); changed = true; draw(); };
      $$('[data-type]', body).forEach(s => s.onchange = () => { const x = qs[+s.dataset.type]; const t = s.value; x.t = t;
        if (t === 'match') { x.pairs = x.pairs || [[['', ''], ['', '']], [['', ''], ['', '']]]; delete x.o; delete x.c; }
        else { if (t === 'tf') x.o = [['صَحِيحٌ', 'True'], ['خَطَأٌ', 'False']]; else x.o = x.o && x.o.length ? x.o : [['', ''], ['', ''], ['', '']]; x.c = t === 'multi' ? [] : 0; delete x.pairs; }
        changed = true; draw(); });
      $$('[data-up]', body).forEach(b => b.onclick = re(ds => { const i = +ds.up; [qs[i - 1], qs[i]] = [qs[i], qs[i - 1]]; }));
      $$('[data-down]', body).forEach(b => b.onclick = re(ds => { const i = +ds.down; [qs[i + 1], qs[i]] = [qs[i], qs[i + 1]]; }));
      $$('[data-del]', body).forEach(b => b.onclick = async () => { if (await RA.confirm('حذف هذا السؤال؟ (يُحذف عند الحفظ)', 'احذف')) { qs.splice(+b.dataset.del, 1); changed = true; draw(); } });
      $$('[data-addo]', body).forEach(b => b.onclick = re(ds => qs[+ds.addo].o.push(['', ''])));
      $$('[data-delo]', body).forEach(b => b.onclick = re(ds => { const [i, j] = ds.delo.split('.').map(Number); const x = qs[i]; x.o.splice(j, 1);
        if (x.t === 'multi') x.c = (x.c || []).filter(k => k !== j).map(k => k > j ? k - 1 : k); else if (x.c >= x.o.length || x.c === j) x.c = 0; else if (x.c > j) x.c--; }));
      $$('[data-addp]', body).forEach(b => b.onclick = re(ds => qs[+ds.addp].pairs.push([['', ''], ['', '']])));
      $$('[data-delp]', body).forEach(b => b.onclick = re(ds => { const [i, j] = ds.delp.split('.').map(Number); qs[i].pairs.splice(j, 1); }));
      $('[data-add]', body).onclick = () => { qs.push({ t: 'mc', q: ['', ''], o: [['', ''], ['', ''], ['', '']], c: 0, e: ['', ''] }); changed = true; draw(); setTimeout(() => $(`#q${qs.length - 1} textarea`, body).focus(), 30); };
      $('[data-undo]', body).onclick = () => RA.render();
      $('[data-save]', body).onclick = async e => {
        e.target.disabled = true;
        const frs = Object.entries(frEdits).filter(([en, f]) => en && f !== (fr[en] || '')).map(([en, f]) => ({ en, fr: f }));
        try {
          const r = await api('edit_save', { book: key, lesson: n, kind: 'quiz', changes: [{ path: 'q.' + n, value: qs }], fr: frs });
          RA.clearContent(); RA.fr = null; RA.toast(r.saved ? 'حُفظ الاختبار' : 'لا تغيير'); RA.render();
        } catch (x) { RA.toast(RA.errText(x)); e.target.disabled = false; }
      };
    };
    draw();
    if (query.q !== undefined) setTimeout(() => { const el = $('#q' + query.q, body); if (el) { el.scrollIntoView({ block: 'center' }); el.classList.add('flash'); } }, 60);
    return false;
  }

  function drawHistory(body, d, key, n) {
    body.innerHTML = d.history.length ? `<div class="card tablewrap"><table class="t stack"><thead><tr><th>التاريخ</th><th>بواسطة</th><th>ماذا تغيّر</th><th>قبل</th><th>بعد</th><th></th></tr></thead><tbody>
      ${d.history.map(h => { const o = JSON.parse(h.old_value || 'null'), nw = JSON.parse(h.new_value || 'null'); return `<tr><td>${RA.fmtDate(h.created_at)}</td><td>${esc(h.name || '')}</td><td>${esc(label(h.kind, h.path))}</td>
        <td><span class="${isAr(short(o)) ? 'ar' : 'tr'} ed-was">${esc(short(o)).slice(0, 220)}</span></td><td><span class="${isAr(short(nw)) ? 'ar' : 'tr'}">${esc(short(nw)).slice(0, 220)}</span></td>
        <td><button class="btn small" data-rev="${h.id}">تراجع</button></td></tr>`; }).join('')}</tbody></table></div>
      <p class="sub">«تراجع» يعيد القيمة التي كانت قبل ذلك التعديل، ويُسجَّل هو أيضًا فيمكن الرجوع عنه.</p>` : '<div class="card empty"><p>لم يُعدَّل هذا الدرس بعد.</p></div>';
    $$('[data-rev]', body).forEach(b => b.onclick = async () => {
      if (!(await RA.confirm('إرجاع القيمة السابقة لهذا التعديل؟', 'تراجع'))) return;
      await api('edit_revert', { id: b.dataset.rev }); RA.clearContent(); RA.fr = null; RA.toast('أُعيدت القيمة السابقة'); RA.render();
    });
  }
})(window.RA);
