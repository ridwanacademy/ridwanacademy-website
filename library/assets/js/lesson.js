/* Ridwan Academy Library — the lesson reader: story mode, full mode, text size, focus mode, drawing tools, audio */
'use strict';
(function (RA) {
  const { esc, num, icon, api, $, $$ } = RA;

  const SEC = {
    goals: ['أهدافي في هذا الدرس', 'My goals', 'Mes objectifs', '#2A7F9E', 'check'],
    before: ['نربطها بما سبق', 'Linking to before', 'Lien avec avant', '#6C8F7E', 'back'],
    after: ['نربطها بما بعدها', 'Linking to next', 'Lien avec la suite', '#5E7FA8', 'next'],
    pics: ['الصورة تشرح', 'The picture explains', 'L’image explique', '#B8901A', 'eye'],
    read: ['أقرأ', 'I read', 'Je lis', '#B8741A', 'books'],
    letters: ['حروف الحكم', 'The letters of the rule', 'Les lettres de la règle', '#A4801C', 'text'],
    learn: ['أتعلّم', 'I learn', 'J’apprends', '#1F7A5A', 'star'],
    tables: ['أقرأ من الجدول', 'Reading the tables', 'Lecture des tableaux', '#2A7F9E', 'notes'],
    apply: ['أطبّق في حياتي', 'I put it into practice', 'Je l’applique', '#C0611A', 'user'],
    light: ['إضاءة', 'Highlight', 'Éclairage', '#0F4D3A', 'star'],
    family: ['تحدّي الأسرة', 'Family challenge', 'Défi en famille', '#7A4E9E', 'family'],
    key: ['أهمّ ما تعلّمت', 'Key lessons', 'L’essentiel', '#A4801C', 'key'],
    words: ['كلماتي الجديدة', 'New words', 'Nouveaux mots', '#8A6D12', 'note']
  };
  const ORDER = ['goals', 'before', 'after', 'pics', 'read', 'letters', 'learn', 'tables', 'apply', 'light', 'family', 'key', 'words'];
  const AUDIO_SECS = ['read', 'learn', 'light', 'letters', 'tables', 'words'];
  const secTitle = k => SEC[k][0];
  const secTr = k => RA.prefs.lang === 'ar' ? '' : (RA.prefs.lang === 'fr' ? SEC[k][2] : SEC[k][1]);

  RA.route('/lesson/:key/:n', async (key, nStr, query) => {
    const n = +nStr;
    const [bk] = await Promise.all([RA.book(key), RA.loadFR().catch(() => null), RA.user.role === 'student' ? RA.loadProgress() : null]);
    const info = RA.bookInfo(key);
    const L = bk.lessons[n];
    if (!L || (bk.order && !bk.order.includes(n) && !RA.canEdit())) return RA.go('#/book/' + key);
    const unit = bk.units.find(u => u.lessons.includes(n)) || { title: '' };
    const label = bk.labels[n - 1] || num(n);
    const stu = RA.user.role === 'student', staff = RA.isStaff();
    const all = bk.order || Object.keys(bk.lessons).map(Number).sort((a, b) => a - b);
    const prevN = all[all.indexOf(n) - 1], nextN = all[all.indexOf(n) + 1];
    const hasQuiz = bk.quizLessons.includes(n);

    if (L.locked) {
      const w = RA.page(info.title, `<div class="card empty" style="max-width:560px;margin:20px auto">${icon('lock', 40)}
        <h1 class="h2" style="margin-top:10px">${esc(L.title)}</h1><p>هذا الدرس يُفتح برمز الوصول. الدرس الأول من كل كتاب مجاني للتجربة.</p>
        <div class="row" style="justify-content:center">${stu ? `<button class="btn gold" data-redeem>${icon('key', 18)} أدخل رمز الوصول</button>` : ''}<a class="btn" href="#/book/${key}">فهرس الكتاب</a></div></div>`, { back: '#/book/' + key });
      const r = $('[data-redeem]', w); if (r) r.onclick = () => RA.redeemDialog();
      return;
    }

    // State for this page
    const st = {
      story: query.sec ? false : (RA.prefs.story ?? (stu && innerWidth < 700)),
      step: 0, tool: null, color: '#FFD400', size: 4, audio: {}, recs: [], sigs: [], notes: [], classes: [],
      prog: stu ? (RA.prog(key, n) || {}) : {}, open: {}
    };
    const goalsState = (st.prog.goals && st.prog.goals.g) || [];
    const checksState = (st.prog.goals && st.prog.goals.c) || {};

    // Background data (not blocking first paint)
    const extra = Promise.all([
      api('audio_list', { book: key, lesson: n }).then(r => st.audio = r.audio).catch(() => {}),
      stu ? api('recordings', { book: key, lesson: n }).then(r => st.recs = r.recordings).catch(() => {}) : null,
      stu ? api('signatures').then(r => st.sigs = r.signatures.filter(s => s.book_key === key && +s.lesson === n)).catch(() => {}) : null,
      stu ? api('classes').then(r => st.classes = r.classes).catch(() => {}) : null,
      api('notes').then(r => st.notes = r.notes.filter(x => x.book_key === key && +x.lesson === n)).catch(() => {})
    ]);
    if (stu) RA.save('progress_save', { book: key, lesson: n });
    if (stu) RA.setProg(key, n, { opened_at: st.prog.opened_at || Date.now() / 1000 });

    // ── item rendering ──
    const pairHtml = (x, opt = {}) => {
      const verse = x[3] === 1;
      const tr = RA.tr(x);
      const hl = query.hl ? RA.highlight(x[0], query.hl) : esc(x[0]);
      return `<div class="ar ${verse ? 'verse' : ''}" ${opt.lightInk ? '' : ''}>${hl}</div>${tr ? `<div class="trl" lang="${RA.prefs.lang}">${esc(tr)}</div>` : ''}`;
    };
    const audioBtns = (sec, i, x) => {
      if (!RA.AUDIO) return '';   // voice recordings will be added later
      const ik = sec + ':' + i;
      const a = st.audio[ik];
      let h = '';
      if (a) h += `<button class="mini has" data-play="${esc(a.url)}" aria-label="استمع">${icon('play')}</button>`;
      if (staff) h += `<button class="mini rec" data-trec="${ik}" aria-label="${a ? 'أعد تسجيل الصوت' : 'سجّل صوتك لهذا المقطع'}" title="${a ? 'أعد التسجيل' : 'سجّل للطلاب'}">${icon('mic')}</button>`;
      else if (stu && (a || (x && x[3] === 1) || /^(tjw|adb)/.test(key))) {
        const mine = st.recs.find(r => r.item_key === ik);
        h += `<button class="mini ${mine ? (mine.status === 'good' ? 'has' : '') : ''}" data-srec="${ik}" aria-label="سجّل قراءتي ليسمعها المعلّم" title="سجّل قراءتي">${icon('mic')}</button>`;
      }
      return h ? `<span class="col" style="gap:6px">${h}</span>` : '';
    };
    const withAudio = (sec, i, x, inner) => AUDIO_SECS.includes(sec) ? `<div class="item"><div class="txt">${inner}</div>${audioBtns(sec, i, x)}</div>` : inner;

    const secBody = k => {
      const d = L[k];
      if (k === 'goals') return d.map((x, i) => `<div class="item goal" style="--sc:${SEC.goals[3]}">${stu ? `<button class="ck ${goalsState[i] ? 'on' : ''}" data-goal="${i}" aria-pressed="${!!goalsState[i]}" aria-label="أستطيع هذا">${goalsState[i] ? '✓' : ''}</button>` : `<span class="num">${num(i + 1)}</span>`}<div class="txt">${pairHtml(x)}</div></div>`).join('')
        + (stu ? '<p class="sub">ضع علامة ✓ عندما تستطيع تحقيق الهدف.</p>' : '');
      if (k === 'pics') return (L.picHead ? `<div class="boxy" style="text-align:center">${pairHtml(L.picHead)}</div>` : '') + `<div class="pics">${d.map(p => `<figure class="pic" style="margin:0"><img src="${esc(RA.img(p[0]))}" alt="${esc(p[1])}" loading="lazy" data-zoom><figcaption class="cap"><div class="ar">${esc(p[1])}</div>${RA.tr(p) ? `<div class="trl">${esc(RA.tr(p))}</div>` : ''}</figcaption></figure>`).join('')}</div>`;
      if (k === 'letters') return d.map((g, i) => withAudio(k, i, null, `<div class="col" style="align-items:center">${g.h ? `<div class="boxy" style="text-align:center;width:100%">${pairHtml(g.h)}</div>` : ''}<div class="chipsrow">${String(g.chips || '').split(' ').filter(Boolean).map(c => `<span class="letter">${esc(c)}</span>`).join('')}</div>${g.note ? `<div style="text-align:center">${pairHtml(g.note)}</div>` : ''}</div>`)).join('');
      if (k === 'tables') return d.map((tb, ti) => `<div class="col"><div class="boxy" style="text-align:center">${pairHtml(tb.h)}</div><div class="tablewrap"><table class="ttable"><thead><tr>${tb.cols.map(c => `<th>${esc(c)}</th>`).join('')}${staff || stu ? '<th class="sr">صوت</th>' : ''}</tr></thead><tbody>${tb.rows.map((r, ri) => {
          const tr = RA.prefs.lang === 'fr' ? r[2] : RA.prefs.lang === 'en' ? r[1] : '';
          const ab = audioBtns('tables', ti + '.' + ri, null);
          return `<tr>${r[0].map(c => `<td>${esc(c)}</td>`).join('')}${ab ? `<td style="background:transparent;width:46px">${ab}</td>` : ''}</tr>${tr ? `<tr class="rowtr"><td colspan="${r[0].length + (ab ? 1 : 0)}">${esc(tr)}</td></tr>` : ''}`; }).join('')}</tbody></table></div></div>`).join('');
      if (k === 'words') return `<div class="grid g3">${d.map((w, i) => `<button class="word" data-word="${i}" aria-expanded="false"><b>${esc(w[0])}</b><span class="tl">${esc(w[1])}</span><div class="wmean" hidden><div class="ar" style="font-size:calc(var(--fs)*.85)">${esc(w[2])}</div>${RA.prefs.lang !== 'ar' ? `<div class="trl">${esc(RA.prefs.lang === 'fr' ? w[4] : w[3])}</div>` : ''}</div><span class="sub wtap">اضغط لمعرفة المعنى</span></button>`).join('')}</div>`;
      if (k === 'light') return d.map((x, i) => `<div class="lightbox">${withAudio(k, i, x, pairHtml(x))}</div>`).join('');
      if (k === 'family') {
        const fam = st.sigs.filter(s => s.kind === 'family');
        return d.map(x => `<div class="boxy">${pairHtml(x)}</div>`).join('') + (stu ? `<div class="sign">${icon('family', 20)} ${fam.length ? `وقّع ${esc(fam.map(s => s.signer_name).join('، '))} ✓` : 'بعد أن تنجز التحدّي، يوقّع وليّ أمرك من حسابه (صفحة «أبنائي»).'}</div>` : '');
      }
      if (k === 'read' || k === 'apply' || k === 'before' || k === 'after') return d.map((x, i) => withAudio(k, i, x, `<div class="${k === 'read' ? 'boxy' : ''}">${pairHtml(x)}</div>`)).join('');
      return d.map((x, i) => withAudio(k, i, x, `<div class="goal" style="--sc:${SEC[k][3]}">${pairHtml(x)}</div>`)).join('');
    };
    const sections = ORDER.filter(k => L[k] && (Array.isArray(L[k]) ? L[k].length : true));
    const secHtml = (k, idx, collapsible) => `<section class="sec ${collapsible && st.open[k] === false ? 'collapsed' : ''}" id="sec-${k}" style="--sc:${SEC[k][3]}">
      <header ${collapsible ? `role="button" tabindex="0" data-toggle="${k}" aria-expanded="${st.open[k] !== false}"` : ''}><span class="ic">${icon(SEC[k][4], 20)}</span><h2>${secTitle(k)}${secTr(k) ? `<small>${secTr(k)}</small>` : ''}</h2>${collapsible ? `<span class="sub">${st.open[k] === false ? 'اعرض ▾' : 'إخفاء ▴'}</span>` : ''}</header>
      <div class="inner">${secBody(k)}</div></section>`;

    // Review lesson (end-of-level checklist)
    const reviewHtml = () => {
      const groups = L.checks.map((g, gi) => `<section class="sec" style="--sc:${['#2A7F9E', '#1F7A5A', '#7A4E9E', '#B8901A'][gi % 4]}"><header><span class="ic">${icon('check', 20)}</span><h2>${esc(g[0])}${RA.tr(g[1], 0) ? `<small>${esc(RA.tr(g[1], 0))}</small>` : ''}</h2></header>
        <div class="inner">${g[2].map((x, ii) => { const k = gi + '-' + ii, on = !!checksState[k]; return `<div class="item goal" style="--sc:#1F7A5A">${stu ? `<button class="ck ${on ? 'on' : ''}" data-check="${k}" aria-pressed="${on}" aria-label="أستطيع هذا">${on ? '✓' : ''}</button>` : ''}<div class="txt">${pairHtml(x)}</div></div>`; }).join('')}</div></section>`).join('');
      const total = L.checks.reduce((a, g) => a + g[2].length, 0), done = Object.values(checksState).filter(Boolean).length;
      const lv = st.sigs.filter(s => s.kind === 'level');
      return `${L.intro ? `<div class="boxy">${pairHtml(L.intro)}</div>` : ''}${groups}
        ${done >= total && L.doneMsg ? `<div class="lightbox">${pairHtml(L.doneMsg)}</div>` : ''}
        <div class="sign">${icon('cert', 20)} التوقيعات: ${lv.length ? esc(lv.map(s => s.signer_name + (s.signer_role === 'parent' ? ' (وليّ الأمر)' : ' (المعلّم)')).join('، ')) + ' ✓' : 'يوقّع المعلّم ووليّ الأمر من حسابيهما بعد المراجعة.'}</div>`;
    };

    // Story steps: first step groups the goals with the links, the last step invites the quiz
    const steps = L.checks ? [] : (() => { const s = []; const intro = sections.filter(k => ['goals', 'before', 'after'].includes(k)); if (intro.length) s.push(intro); sections.filter(k => !intro.includes(k)).forEach(k => s.push([k])); s.push(['__done']); return s; })();

    const w = RA.page(info.title, '', { back: '#/book/' + key, size: 'read' });
    const live = () => (st.classes || []).find(c => c.live_url);
    const draw = () => {
      ink.keep();
      const lv = live();
      const head = `<div class="lesson-head"><span class="n"><small>الدرس</small>${esc(label)}</span>
        <div class="grow"><div class="unitname">${esc(unit.title)}</div><h1>${esc(L.title)}</h1>${RA.tr(L.t, 0) ? `<div class="tr">${esc(RA.tr(L.t, 0))}</div>` : ''}</div></div>`;
      const bar = `<div class="lesson-bar" role="toolbar" aria-label="أدوات الدرس">
        ${L.checks ? '' : `<button class="btn ${st.story ? 'primary' : ''}" data-mode aria-pressed="${st.story}" aria-label="${st.story ? 'خطوة بخطوة' : 'الدرس كاملًا'}" title="${st.story ? 'خطوة بخطوة' : 'الدرس كاملًا'}">${icon(st.story ? 'steps' : 'notes', 18)}<span class="hide-sm">${st.story ? 'خطوة بخطوة' : 'الدرس كاملًا'}</span></button>`}
        <button class="btn" data-aa aria-label="حجم الخط واللغة">${icon('aa', 20)}<span class="hide-sm">الخط واللغة</span></button>
        <button class="btn ${st.tool !== null ? 'primary' : ''}" data-tools aria-pressed="${st.tool !== null}" aria-label="أدوات الكتابة">${icon('pen', 18)}<span class="hide-sm">أدوات</span></button>
        <button class="btn" data-note aria-label="ملاحظة">${icon('notes', 18)}<span class="hide-sm">ملاحظة</span>${st.notes.length ? ` (${num(st.notes.length)})` : ''}</button>
        <button class="btn" data-focus aria-label="ملء الشاشة بالمحتوى فقط">${icon('fit', 18)}<span class="hide-sm">${document.body.classList.contains('focus') ? 'خروج' : 'ملء الشاشة'}</span></button>
        <span class="spacer"></span>${hasQuiz ? `<a class="btn gold" href="#/quiz/${key}/${n}">${icon('quiz', 18)} اختبر نفسي</a>` : ''}
        ${st.tool !== null ? toolRow() : ''}</div>`;
      let body;
      if (L.checks) body = reviewHtml();
      else if (st.story) {
        const s = steps[st.step] || steps[0];
        body = `<div class="steps" aria-label="الخطوة ${num(st.step + 1)} من ${num(steps.length)}">${steps.map((_, i) => `<i class="${i < st.step ? 'done' : i === st.step ? 'on' : ''}"></i>`).join('')}</div>`
          + (s[0] === '__done' ? `<div class="card result"><div class="big">🌟</div><h2 class="h2">أحسنت! أنهيت قراءة الدرس</h2><p class="sub">الآن اختبر نفسك لتحصل على النجوم، ويُحسب الدرس مكتملًا عند ${num(75)}٪ أو أكثر.</p>
              <div class="row" style="justify-content:center">${hasQuiz ? `<a class="btn gold" href="#/quiz/${key}/${n}">${icon('quiz', 18)} ابدأ الاختبار</a>` : ''}${nextN ? `<a class="btn" href="#/lesson/${key}/${nextN}">الدرس التالي</a>` : ''}</div></div>`
            : `<div class="stack">${s.map(k => secHtml(k, 0, false)).join('')}</div>`)
          + `<div class="story-nav"><button class="btn" data-prev ${st.step === 0 ? 'disabled' : ''}>${icon('back', 18)} السابق</button>${st.step < steps.length - 1 ? `<button class="btn primary" data-next>التالي ${icon('next', 18)}</button>` : ''}</div>`;
      } else body = `<div class="stack">${sections.map(k => secHtml(k, 0, true)).join('')}</div><div id="endmark"></div>`;
      w.innerHTML = `${lv ? `<div class="card live" style="margin-bottom:12px"><span class="dotlive"></span><div class="grow"><b>الدرس المباشر مع ${esc(lv.teacher)}</b>${lv.live_time ? `<div class="sub">${esc(lv.live_time)}</div>` : ''}</div><a class="btn primary small" href="${esc(lv.live_url)}" target="_blank" rel="noopener">${icon('live', 18)} انضم</a></div>` : ''}
        ${head}${bar}<div class="content-wrap" id="cw">${body}<div class="layer" id="layer"><canvas id="cv-hl" style="opacity:.42"></canvas><canvas id="cv-pen"></canvas></div></div>
        ${st.notes.length ? `<div class="section-title"><h2 class="h2">ملاحظاتي على هذا الدرس</h2><a href="#/notes">كل ملاحظاتي ←</a></div><div class="grid g2">${st.notes.map(x => `<div class="card note-paper" style="background:${RA.noteColor(x.color)}"><b>${esc(x.title || 'ملاحظة')}</b><p style="white-space:pre-line;margin:6px 0 0">${esc(x.body)}</p></div>`).join('')}</div>` : ''}
        <div class="navlessons">${prevN ? `<a class="btn" href="#/lesson/${key}/${prevN}">${icon('back', 18)} الدرس السابق</a>` : '<span></span>'}
          ${nextN ? `<a class="btn primary" href="#/lesson/${key}/${nextN}">الدرس التالي ${icon('next', 18)}</a>` : `<a class="btn" href="#/book/${key}">فهرس الكتاب</a>`}</div>`;
      wire();
    };

    const toolRow = () => `<div class="toolrow">
      ${[['pen', 'قلم'], ['hl', 'تظليل'], ['text', 'نص'], ['erase', 'ممحاة']].map(([t, n]) => `<button class="toolbtn ${st.tool === t ? 'on' : ''}" data-tool="${t}" aria-pressed="${st.tool === t}" aria-label="${n}" title="${n}">${icon(t, 18)}<span class="lbl">${n}</span></button>`).join('')}
      ${staff ? `<button class="toolbtn ${st.tool === 'laser' ? 'on' : ''}" data-tool="laser" aria-pressed="${st.tool === 'laser'}" aria-label="مؤشّر" title="مؤشّر للمعلّم أثناء الشرح المباشر">${icon('laser', 18)}<span class="lbl">مؤشّر</span></button>` : ''}
      <span style="width:1px;height:28px;background:var(--line)"></span>
      ${['#FFD400', '#7ED957', '#5BB8F5', '#FF8FB1', '#D93F2B', '#18231E'].map(c => `<button class="swatch ${st.color === c ? 'on' : ''}" style="background:${c}" data-color="${c}" aria-label="لون"></button>`).join('')}
      <span style="width:1px;height:28px;background:var(--line)"></span>
      <button class="toolbtn" data-undo aria-label="تراجع" title="تراجع">${icon('undo', 18)}<span class="lbl">تراجع</span></button><button class="toolbtn" data-clear style="color:var(--red)">مسح الكل</button>
      <button class="toolbtn" data-tool="" aria-label="إغلاق الأدوات">${icon('x', 18)}</button></div>`;

    // ── events ──
    function wire() {
      const on = (sel, fn) => $$(sel, w).forEach(el => el.addEventListener('click', fn));
      on('[data-mode]', () => { st.story = !st.story; RA.setPref('story', st.story); st.step = 0; if (st.story) st.tool = null; draw(); scrollTo(0, 0); });
      on('[data-next]', () => { st.step = Math.min(steps.length - 1, st.step + 1); if (st.step === steps.length - 1) markRead(); draw(); $('#cw', w).scrollIntoView({ block: 'start' }); window.scrollBy(0, -120); });
      on('[data-prev]', () => { st.step = Math.max(0, st.step - 1); draw(); window.scrollBy(0, -9999); });
      on('[data-aa]', aaDialog);
      on('[data-note]', noteDialog);
      on('[data-focus]', () => { document.body.classList.toggle('focus'); try { if (document.body.classList.contains('focus')) document.documentElement.requestFullscreen && document.documentElement.requestFullscreen().catch(() => {}); else if (document.fullscreenElement) document.exitFullscreen(); } catch (_) {} draw(); });
      on('[data-tools]', () => { if (st.tool !== null) { st.tool = null; } else { st.tool = 'pen'; if (st.story) { st.story = false; } } draw(); });
      on('[data-tool]', e => { const t = e.currentTarget.dataset.tool; st.tool = t === '' ? null : t; draw(); });
      on('[data-color]', e => { st.color = e.currentTarget.dataset.color; draw(); });
      on('[data-undo]', () => ink.undo());
      on('[data-clear]', async () => { if (await RA.confirm('مسح كل ما رسمته على هذا الدرس؟', 'امسح')) ink.clear(); });
      on('[data-toggle]', e => { const k = e.currentTarget.dataset.toggle; st.open[k] = st.open[k] === false; draw(); });
      $$('[data-toggle]', w).forEach(h => h.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); h.click(); } }));
      on('[data-goal]', e => { const i = +e.currentTarget.dataset.goal; goalsState[i] = !goalsState[i]; saveGoals(); draw(); });
      on('[data-check]', e => { const k = e.currentTarget.dataset.check; checksState[k] = !checksState[k]; saveGoals(); draw(); });
      on('[data-word]', e => { const b = e.currentTarget; const m = $('.wmean', b); m.hidden = !m.hidden; $('.wtap', b).hidden = !m.hidden; b.setAttribute('aria-expanded', String(!m.hidden)); });
      on('[data-zoom]', e => { const img = e.currentTarget; const lb = document.createElement('div'); lb.className = 'lightbox-img'; lb.innerHTML = `<img src="${img.src}" alt="${esc(img.alt)}"><button class="iconbtn" style="position:absolute;top:12px;left:12px;color:#fff" aria-label="إغلاق">${icon('x')}</button>`; lb.onclick = () => lb.remove(); document.body.appendChild(lb); });
      on('[data-play]', e => playAudio(e.currentTarget));
      on('[data-trec]', e => RA.recorder({ mode: 'teacher', book: key, lesson: n, item: e.currentTarget.dataset.trec, existing: st.audio[e.currentTarget.dataset.trec], done: () => api('audio_list', { book: key, lesson: n }).then(r => { st.audio = r.audio; draw(); }) }));
      on('[data-srec]', e => { const ik = e.currentTarget.dataset.srec; RA.recorder({ mode: 'student', book: key, lesson: n, item: ik, ref: st.audio[ik], mine: st.recs.filter(r => r.item_key === ik), done: () => api('recordings', { book: key, lesson: n }).then(r => { st.recs = r.recordings; draw(); }) }); });
      ink.mount($('#cw', w), $('#layer', w));
      pinch($('#cw', w));
      if (!st.story && !L.checks) {
        const end = $('#endmark', w);
        if (end && 'IntersectionObserver' in window) { const io = new IntersectionObserver(es => { if (es[0].isIntersecting) { markRead(); io.disconnect(); } }); io.observe(end); }
      }
    }
    let readDone = !!st.prog.read_at;
    function markRead() { if (readDone || !stu) return; readDone = true; RA.save('progress_save', { book: key, lesson: n, read: 1 }); RA.setProg(key, n, { read_at: Date.now() / 1000 }); }
    function saveGoals() { if (!stu) return; const g = { g: goalsState, c: checksState }; RA.save('progress_save', { book: key, lesson: n, goals: g }); RA.setProg(key, n, { goals: g }); }
    let player = null;
    function playAudio(btn) {
      if (player && !player.paused && player.dataset.src === btn.dataset.play) { player.pause(); btn.innerHTML = icon('play'); return; }
      if (player) player.pause();
      $$('[data-play]', w).forEach(b => b.innerHTML = icon('play'));
      player = new Audio(btn.dataset.play); player.dataset.src = btn.dataset.play;
      btn.innerHTML = icon('stop');
      player.onended = () => btn.innerHTML = icon('play');
      player.play().catch(() => RA.toast('تعذّر تشغيل الصوت'));
    }

    // Text size: buttons, slider, two-finger pinch and Ctrl + mouse wheel all change the reading size.
    const setFs = v => { v = Math.max(16, Math.min(44, Math.round(v))); RA.setPref('fs', v); document.documentElement.style.setProperty('--fs', v + 'px'); const s = $('#fsr'); if (s) { s.value = v; $('#fsv').textContent = num(Math.round(v / 22 * 100)) + '٪'; } };
    function pinch(el) {
      let start = null;
      const d = t => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
      el.addEventListener('touchstart', e => { if (e.touches.length === 2 && !st.tool) start = { d: d(e.touches), fs: RA.prefs.fs }; }, { passive: true });
      el.addEventListener('touchmove', e => { if (start && e.touches.length === 2) { e.preventDefault(); setFs(start.fs * d(e.touches) / start.d); } }, { passive: false });
      el.addEventListener('touchend', e => { if (e.touches.length < 2) start = null; });
      el.addEventListener('wheel', e => { if (e.ctrlKey || e.metaKey) { e.preventDefault(); setFs(RA.prefs.fs * Math.exp(-e.deltaY / 400)); } }, { passive: false });
    }
    function aaDialog() {
      RA.modal('الخط واللغة والمظهر', `<label class="f" for="fsr">حجم الخط <span id="fsv">${num(Math.round(RA.prefs.fs / 22 * 100))}٪</span></label>
        <div class="row"><button class="btn" data-m aria-label="تصغير">−</button><input id="fsr" type="range" min="16" max="44" value="${RA.prefs.fs}" class="grow" style="accent-color:var(--green)"><button class="btn" data-p aria-label="تكبير">+</button></div>
        <p class="sub">على الهاتف واللوح: كبّر أو صغّر بإصبعين على الدرس. على الحاسوب: Ctrl مع عجلة الفأرة.</p>
        <label class="f" for="lg">لغة الشرح</label><select id="lg" class="input"><option value="en">English</option><option value="fr">Français</option><option value="ar">العربية فقط</option></select>
        <span class="f">المظهر (الوضع الليلي يريح العين في الظلام)</span>${RA.nightPicker()}
        <button class="btn primary block" style="margin-top:16px" data-close>تمّ</button>`, (m) => {
        RA.bindNight(m);
        $('#fsr', m).oninput = e => setFs(+e.target.value);
        $('[data-m]', m).onclick = () => setFs(RA.prefs.fs - 2); $('[data-p]', m).onclick = () => setFs(RA.prefs.fs + 2);
        const lg = $('#lg', m); lg.value = RA.prefs.lang; lg.onchange = () => { RA.setPref('lang', lg.value); draw(); };
      });
    }
    function noteDialog() {
      RA.modal('ملاحظة على الدرس', `<form><label class="f" for="qt">العنوان</label><input class="input" id="qt" name="title" value="${esc(L.title)}">
        <label class="f" for="qb">ملاحظتي</label><textarea class="input" id="qb" name="body" style="font-family:var(--read);font-size:20px"></textarea>
        <button class="btn primary block" style="margin-top:12px">حفظ في دفتري</button></form>`, (m, close) => {
        $('form', m).onsubmit = async e => { e.preventDefault(); const f = e.target; try { await api('note_save', { book: key, lesson: n, title: f.title.value, body: f.body.value, color: '#FFF4CC' }); close(); RA.toast('حُفظت في دفتر ملاحظاتي'); st.notes = (await api('notes')).notes.filter(x => x.book_key === key && +x.lesson === n); draw(); } catch (x) { RA.toast(RA.errText(x)); } };
      });
    }

    // ── drawing on the lesson (pen, highlighter, text boxes, eraser; laser pointer for teachers) ──
    const ink = (() => {
      let fetched = false, wrap, layer, cvH, cvP, drawing = false, last = null, hist = [], boxes = [], loaded = null, saveT, dot = null;
      const ctx = c => c.getContext('2d');
      const size = () => {
        const W = wrap.offsetWidth, H = wrap.offsetHeight;
        [cvH, cvP].forEach(c => { if (c.width === W && c.height === H) return; const t = document.createElement('canvas'); t.width = c.width || 1; t.height = c.height || 1; if (c.width) t.getContext('2d').drawImage(c, 0, 0); c.width = W; c.height = H; ctx(c).drawImage(t, 0, 0); });
      };
      const pos = e => { const r = wrap.getBoundingClientRect(); return { x: (e.clientX - r.left) * wrap.offsetWidth / r.width, y: (e.clientY - r.top) * wrap.offsetHeight / r.height }; };
      const seg = (a, b) => {
        const t = st.tool;
        const go = (c, wd, col, er) => { const x = ctx(c); x.save(); x.globalCompositeOperation = er ? 'destination-out' : 'source-over'; x.strokeStyle = col; x.lineWidth = wd; x.lineCap = 'round'; x.lineJoin = 'round'; x.beginPath(); x.moveTo(a.x, a.y); x.lineTo(b.x, b.y); x.stroke(); x.restore(); };
        if (t === 'pen') go(cvP, 1.5 + st.size * 1.2, st.color);
        else if (t === 'hl') go(cvH, 12 + st.size * 4, st.color);
        else if (t === 'erase') { go(cvP, 10 + st.size * 4, '#000', true); go(cvH, 10 + st.size * 4, '#000', true); }
      };
      const snap = () => { hist.push([cvH, cvP].map(c => c.width ? ctx(c).getImageData(0, 0, c.width, c.height) : null)); if (hist.length > 20) hist.shift(); };
      const dataUrl = c => { const x = ctx(c).getImageData(0, 0, c.width, c.height).data; for (let i = 3; i < x.length; i += 64) if (x[i]) return c.toDataURL('image/png'); return null; };
      const persist = () => { clearTimeout(saveT); saveT = setTimeout(() => {
        const data = { w: wrap.offsetWidth, hl: dataUrl(cvH), pen: dataUrl(cvP), boxes: boxes.map(b => ({ x: b.x, y: b.y, text: b.text, color: b.color })) };
        loaded = data; RA.save('drawing_save', { book: key, lesson: n, data });
      }, 1200); };
      const paint = d => { if (!d) return; const sc = wrap.offsetWidth / (d.w || wrap.offsetWidth);
        [['hl', cvH], ['pen', cvP]].forEach(([k, c]) => { if (!d[k]) return; const im = new Image(); im.onload = () => ctx(c).drawImage(im, 0, 0, im.width * sc, im.height * sc); im.src = d[k]; });
        boxes = (d.boxes || []).map((b, i) => ({ id: i + 1, x: b.x * sc, y: b.y * sc, text: b.text, color: b.color })); drawBoxes(); };
      const drawBoxes = () => {
        $$('.tbox', wrap).forEach(b => b.remove());
        boxes.forEach(b => {
          const el = document.createElement('div'); el.className = 'tbox'; el.style.left = b.x + 'px'; el.style.top = b.y + 'px';
          el.innerHTML = `<textarea aria-label="نص على الدرس" style="color:${b.color}">${esc(b.text)}</textarea><button class="x" aria-label="حذف">×</button>`;
          const ta = $('textarea', el); ta.oninput = () => { b.text = ta.value; persist(); };
          $('.x', el).onclick = () => { boxes = boxes.filter(x => x !== b); drawBoxes(); persist(); };
          wrap.appendChild(el);
        });
      };
      let ro;
      return {
        async mount(w2, l2) {
          wrap = w2; layer = l2; cvH = $('#cv-hl', layer); cvP = $('#cv-pen', layer);
          layer.className = 'layer' + (st.tool ? ' active t-' + st.tool : '');
          size(); if (ro) ro.disconnect(); ro = new ResizeObserver(() => size()); ro.observe(wrap);
          if (loaded === null) { try { const r = await api('drawing', { book: key, lesson: n }); if (loaded === null) loaded = r.data || false; } catch (_) { if (loaded === null) loaded = false; } fetched = true; if (layer !== l2) return; }
          if (loaded) paint(loaded);
          layer.onpointerdown = e => {
            const p = pos(e);
            if (['pen', 'hl', 'erase'].includes(st.tool)) { e.preventDefault(); snap(); drawing = true; last = p; seg(p, p); try { layer.setPointerCapture(e.pointerId); } catch (_) {} }
            else if (st.tool === 'text') { boxes.push({ id: Date.now(), x: p.x, y: p.y, text: '', color: st.color === '#FFD400' ? '#B3412A' : st.color }); drawBoxes(); const t = $$('.tbox textarea', wrap).pop(); t && t.focus(); persist(); }
          };
          layer.onpointermove = e => {
            if (drawing) { const p = pos(e); seg(last, p); last = p; }
            else if (st.tool === 'laser') { if (!dot) { dot = document.createElement('div'); dot.className = 'laser'; wrap.appendChild(dot); } const p = pos(e); dot.style.left = p.x + 'px'; dot.style.top = p.y + 'px'; }
          };
          layer.onpointerup = () => { if (drawing) { drawing = false; persist(); } };
          layer.onpointerleave = () => { if (dot) { dot.remove(); dot = null; } };
          RA.cleanup = () => { if (ro) ro.disconnect(); document.body.classList.remove('focus'); if (player) player.pause(); };
        },
        keep() { if (fetched && wrap && cvH && cvH.width) { loaded = { w: wrap.offsetWidth, hl: dataUrl(cvH), pen: dataUrl(cvP), boxes: boxes.map(b => ({ x: b.x, y: b.y, text: b.text, color: b.color })) }; } },
        undo() { const s = hist.pop(); if (!s) return; [cvH, cvP].forEach((c, i) => { if (s[i]) ctx(c).putImageData(s[i], 0, 0); }); persist(); },
        clear() { snap(); [cvH, cvP].forEach(c => ctx(c).clearRect(0, 0, c.width, c.height)); boxes = []; drawBoxes(); persist(); }
      };
    })();

    if (!query.sec) scrollTo(0, 0);
    draw();
    extra.then(() => draw());
    if (query.sec) setTimeout(() => { const s = document.getElementById('sec-' + query.sec); if (s) { s.scrollIntoView({ block: 'start' }); window.scrollBy(0, -130); } }, 60);
    return false;
  });

  // ───────────── recorder: teachers record reference audio; students record their reading ─────────────
  RA.recorder = (o) => {
    const canRec = !window.RA_DEMO && !!(navigator.mediaDevices && window.MediaRecorder);
    const title = o.mode === 'teacher' ? 'تسجيل صوت المعلّم' : 'سجّل قراءتك';
    RA.modal(title, `<div class="recorder">
        ${o.mode === 'student' && o.ref ? `<p class="sub">استمع أولًا إلى قراءة المعلّم، ثم سجّل قراءتك.</p><audio controls src="${esc(o.ref.url)}"></audio>` : ''}
        ${o.mode === 'teacher' && o.existing ? `<p class="sub">التسجيل الحالي:</p><audio controls src="${esc(o.existing.url)}"></audio>` : ''}
        ${canRec ? `<button class="recbtn" data-rec aria-label="ابدأ التسجيل">${icon('mic', 34)}</button><p data-status class="sub">اضغط للتسجيل، ثم اضغط مرة أخرى للإيقاف.</p>` : (window.RA_DEMO ? '<p class="sub">في النسخة التجريبية اختر ملفًا صوتيًا من جهازك. على موقعك يعمل زر التسجيل بالميكروفون مباشرة.</p>' : '<p class="sub">المتصفح لا يدعم التسجيل المباشر. اختر ملفًا صوتيًا من جهازك.</p>')}
        <audio controls data-preview hidden></audio>
        <label class="btn small" style="cursor:pointer">أو اختر ملفًا صوتيًا<input type="file" accept="audio/*" capture data-file hidden></label>
        <div class="row" style="width:100%"><button class="btn primary grow" data-send disabled>${o.mode === 'teacher' ? 'حفظ للطلاب' : 'أرسل إلى المعلّم'}</button>
        ${o.mode === 'teacher' && o.existing ? `<button class="btn danger" data-del>حذف</button>` : ''}</div>
        ${o.mode === 'student' && o.mine && o.mine.length ? `<div style="width:100%"><b>تسجيلاتي السابقة</b>${o.mine.map(r => `<div class="row" style="margin-top:6px"><span class="grow">${RA.fmtDate(r.created_at)} · ${r.status === 'new' ? 'بانتظار المعلّم' : r.status === 'good' ? 'ممتاز ✓' : 'أعد المحاولة'}${r.feedback ? ' — ' + esc(r.feedback) : ''}</span></div>`).join('')}</div>` : ''}
      </div>`, (m, close) => {
      let rec = null, chunks = [], blob = null, stream = null;
      const prev = $('[data-preview]', m), send = $('[data-send]', m), btn = $('[data-rec]', m), stat = $('[data-status]', m);
      const ready = b => { blob = b; prev.src = URL.createObjectURL(b); prev.hidden = false; send.disabled = false; };
      if (btn) btn.onclick = async () => {
        if (rec && rec.state === 'recording') { rec.stop(); return; }
        try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); }
        catch (_) { RA.toast('اسمح للموقع باستخدام الميكروفون من إعدادات المتصفح.'); return; }
        chunks = []; rec = new MediaRecorder(stream);
        rec.ondataavailable = e => e.data.size && chunks.push(e.data);
        rec.onstop = () => { stream.getTracks().forEach(t => t.stop()); btn.classList.remove('on'); stat.textContent = 'استمع إلى تسجيلك، ثم أرسله أو سجّل من جديد.'; ready(new Blob(chunks, { type: rec.mimeType || 'audio/webm' })); };
        rec.start(); btn.classList.add('on'); stat.textContent = 'جارٍ التسجيل… اضغط للإيقاف';
      };
      $('[data-file]', m).onchange = e => { const f = e.target.files[0]; if (f) ready(f); };
      send.onclick = async () => {
        if (!blob) return;
        send.disabled = true; send.textContent = 'جارٍ الإرسال…';
        const fd = new FormData();
        const ext = (blob.type || '').includes('mp4') ? 'm4a' : (blob.type || '').includes('ogg') ? 'ogg' : (blob.type || '').includes('mpeg') ? 'mp3' : 'webm';
        fd.append('file', blob, blob.name || ('rec.' + ext)); fd.append('book', o.book); fd.append('lesson', o.lesson); fd.append('item', o.item);
        try { await api(o.mode === 'teacher' ? 'audio_upload' : 'recording_upload', fd); close(); RA.toast(o.mode === 'teacher' ? 'حُفظ الصوت، وسيظهر للطلاب.' : 'أُرسل تسجيلك إلى المعلّم.'); o.done && o.done(); }
        catch (x) { RA.toast(RA.errText(x)); send.disabled = false; send.textContent = 'أعد المحاولة'; }
      };
      const del = $('[data-del]', m);
      if (del) del.onclick = async () => { await api('audio_delete', { id: o.existing.id }); close(); RA.toast('حُذف الصوت'); o.done && o.done(); };
      const obs = new MutationObserver(() => { if (!document.body.contains(m)) { obs.disconnect(); if (rec && rec.state === 'recording') rec.stop(); if (stream) stream.getTracks().forEach(t => t.stop()); } });
      obs.observe(document.body, { childList: true });
    });
  };
})(window.RA);
