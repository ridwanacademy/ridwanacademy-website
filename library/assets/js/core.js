/* Ridwan Academy Library — core: helpers, API, state, router and the app frame */
'use strict';
window.RA = window.RA || {};
(function (RA) {
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const AN = '٠١٢٣٤٥٦٧٨٩';
  const num = n => String(n).replace(/\d/g, d => AN[d]);
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  RA.esc = esc; RA.num = num; RA.$ = $; RA.$$ = $$;

  // ── icons (inline SVG, inherit colour) ──
  const P = {
    up: '<path d="M6 15l6-6 6 6"/>',
    down: '<path d="M6 9l6 6 6-6"/>',
    trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
    steps: '<path d="M3 19h5v-5h5V9h5V4h3"/>',
    bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 8 3 8H3s3-1 3-8"/><path d="M10 20a2 2 0 0 0 4 0"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
    card: '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20M6 15h4"/>',
    chat: '<path d="M21 12a8 8 0 0 1-11.7 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/><path d="M9 11h.01M12 11h.01M15 11h.01"/>',
    save: '<path d="M5 3h11l5 5v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"/><path d="M7 3v6h8M7 21v-7h10v7"/>',
    home: '<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
    books: '<path d="M4 4h5v16H4zM10 4h5v16h-5zM16 5l4 1-3 14-4-1z"/>',
    review: '<path d="M4 12a8 8 0 1 0 3-6.2"/><path d="M4 4v5h5"/><path d="M12 8v5l3 2"/>',
    notes: '<path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5M9 12h7M9 16h5"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/>',
    class: '<circle cx="8" cy="9" r="3"/><circle cx="17" cy="9" r="3"/><path d="M2 20c.6-3 3-5 6-5s5.4 2 6 5M13 15.5c1-.4 2.3-.5 4-.5 3 0 5 2 5 5"/>',
    mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
    key: '<circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M16 7l3 3M14 9l2 2"/>',
    shield: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',
    play: '<path d="M7 4l13 8-13 8z" fill="currentColor"/>',
    stop: '<rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor"/>',
    back: '<path d="M9 5l7 7-7 7"/>',
    next: '<path d="M15 5l-7 7 7 7"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    check: '<path d="M5 12l5 5 9-10"/>',
    lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
    pen: '<path d="M3 21l3-1 12-12-2-2L4 18z"/><path d="M14 6l2 2"/>',
    hl: '<path d="M15 4l5 5-9 9H6v-5z"/><path d="M4 21h16"/>',
    text: '<path d="M5 5h14M12 5v14M9 19h6"/>',
    laser: '<circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="8"/>',
    erase: '<path d="M8 20l-5-5 10-10 7 7-8 8z"/><path d="M8 20h12"/>',
    undo: '<path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>',
    fit: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
    aa: '<path d="M3 19l5-14 5 14M5 14h6M14 19l3.5-9 3.5 9M15.2 16h4.6"/>',
    quiz: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.7v.5M12 17h.01"/>',
    star: '<path d="M12 3l2.8 5.8 6.2.9-4.5 4.4 1 6.2L12 17.4 6.5 20.3l1-6.2L3 9.7l6.2-.9z"/>',
    live: '<rect x="3" y="6" width="13" height="12" rx="2"/><path d="M16 10l5-3v10l-5-3"/>',
    out: '<path d="M15 4h4a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-4M10 16l-4-4 4-4M6 12h10"/>',
    print: '<path d="M7 9V3h10v6M7 18H4v-8h16v8h-3M7 14h10v7H7z"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    cert: '<circle cx="12" cy="9" r="6"/><path d="M8.5 14l-1.5 7 5-3 5 3-1.5-7"/>',
    note: '<path d="M4 20l1-4L16 5l3 3L8 19z"/>',
    eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    family: '<circle cx="7" cy="7" r="3"/><circle cx="17" cy="7" r="3"/><circle cx="12" cy="14" r="2.5"/><path d="M2 20c.5-3 2.5-5 5-5M22 20c-.5-3-2.5-5-5-5M8 21c.5-2 2-3 4-3s3.5 1 4 3"/>'
  };
  const icon = (n, s = 22) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[n] || ''}</svg>`;
  RA.icon = icon;

  // ── preferences kept on this device ──
  const store = {
    get(k, d) { try { const v = localStorage.getItem('ra_' + k); return v === null ? d : JSON.parse(v); } catch (_) { return d; } },
    set(k, v) { try { localStorage.setItem('ra_' + k, JSON.stringify(v)); } catch (_) {} }
  };
  RA.store = store;
  RA.prefs = { lang: store.get('lang', 'en'), fs: store.get('fs', 22), story: store.get('story', null), zoom: 1, night: store.get('night', 'off') };
  // Night reading mode: 'on', 'off', or 'auto' (follow the device).
  const darkQ = window.matchMedia ? matchMedia('(prefers-color-scheme: dark)') : null;
  RA.applyNight = () => {
    const on = RA.prefs.night === 'on' || (RA.prefs.night === 'auto' && darkQ && darkQ.matches);
    document.documentElement.toggleAttribute('data-night', !!on);
    const tc = document.querySelector('meta[name=theme-color]'); if (tc) tc.content = on ? '#0D2A20' : '#0F4D3A';
  };
  if (darkQ && darkQ.addEventListener) darkQ.addEventListener('change', () => RA.applyNight());
  RA.applyNight();
  RA.nightPicker = () => `<div class="seg night-seg" role="radiogroup" aria-label="المظهر">${[['off', '☀︎ فاتح'], ['on', '☾ ليلي'], ['auto', 'حسب الجهاز']].map(([v, l]) => `<button type="button" role="radio" aria-checked="${RA.prefs.night === v}" class="${RA.prefs.night === v ? 'on' : ''}" data-night="${v}">${l}</button>`).join('')}</div>`;
  RA.bindNight = root => root.querySelectorAll('[data-night]').forEach(b => b.onclick = () => {
    RA.setPref('night', b.dataset.night); RA.applyNight();
    root.querySelectorAll('[data-night]').forEach(x => { const on = x === b; x.classList.toggle('on', on); x.setAttribute('aria-checked', on); });
  });
  RA.setPref = (k, v) => { RA.prefs[k] = v; store.set(k, v); };

  // ── API with an offline outbox for saves ──
  // Every request goes to the platform connector (fb.js): same login and database as the Ridwan platform.
  async function api(action, data) { return RA.FB.call(action, data); }
  async function flush() {}
  RA.api = api; RA.save = (action, data) => api(action, data).catch(e => { console.warn('save', action, e); return { ok: false }; });

  // Plain-language errors for people, not codes.
  const ERR = {
    offline: 'لا يوجد اتصال بالإنترنت. حاول مرة أخرى.', wrong_login: 'اسم المستخدم أو كلمة المرور غير صحيحة.',
    too_many_attempts: 'محاولات كثيرة. انتظر ١٥ دقيقة ثم حاول.', username_taken: 'اسم المستخدم مستخدم من قبل، اختر اسمًا آخر.',
    bad_username: 'اسم المستخدم: حروف إنجليزية صغيرة وأرقام فقط (٣ أحرف على الأقل).', short_password: 'كلمة المرور ٦ أحرف على الأقل.',
    bad_code: 'الرمز غير صحيح.', code_used: 'هذا الرمز استُخدم من قبل.', student_not_found: 'لا يوجد طالب بهذا الاسم.',
    wrong_password: 'كلمة المرور الحالية غير صحيحة.', bad_url: 'رابط الدرس المباشر يجب أن يبدأ بـ https://',
    account_disabled: 'هذا الحساب موقوف. تواصل مع الإدارة.', platform_only: 'هذا يُدار من منصة الأكاديمية.', pick_child: 'اختر أولًا ابنك أو ابنتك من «أبنائي» ثم أدخل الرمز.', no_audio: 'التسجيلات الصوتية ستُضاف لاحقًا.', load: 'تعذّر تحميل الكتاب. تحقّق من الاتصال.', login_required: 'سجّل الدخول من منصة الأكاديمية.',
    bad_audio_type: 'نوع الملف الصوتي غير مدعوم.', too_large: 'الملف كبير جدًّا.', forbidden: 'ليست لديك صلاحية لهذا.',
    already_used: 'الرمز مستخدم ولا يمكن إلغاؤه.', missing_name: 'اكتب الاسم.', missing_username: 'اكتب اسم المستخدم.',
    must_agree: 'ضع علامة على الموافقة على سياسة الخصوصية للمتابعة.', cannot_delete_self: 'لا يمكنك حذف حسابك أنت.',
    has_classes: 'لهذا المعلّم فصول. احذفها أو انقلها أولًا.', not_found: 'غير موجود.', cannot_disable_self: 'لا يمكنك إيقاف حسابك أنت.',
    not_imported: 'استورد الكتب أولًا من صفحة «استيراد الكتب»، ثم عدّلها.', book_full: 'امتلأ هذا الكتاب. ضع الدروس الجديدة في كتاب آخر.',
    bad_content: 'لم يُحفظ: في التعديل شيء غير صالح.', bad_question: 'اكتب نص السؤال بالعربية.', bad_options: 'كل سؤال يحتاج خيارين على الأقل.',
    bad_answer: 'اختر الإجابة الصحيحة لكل سؤال.', bad_pairs: 'سؤال التوصيل يحتاج زوجين على الأقل.', bad_image_type: 'الصورة يجب أن تكون JPG أو PNG أو WebP.',
    upload_failed: 'لم يكتمل رفع الملف. حاول مرة أخرى.', bad_email: 'البريد الإلكتروني غير صحيح.', bad_phone: 'رقم الهاتف غير صحيح. اكتبه مع رمز الدولة.',
    mail_failed: 'لم تُرسل الرسالة. راجع إعدادات البريد.', bad_price: 'السعر يجب أن يكون رقمًا مثل 15 أو 9.99.', bad_currency: 'PayPal لا يقبل هذه العملة. استعمل عملة يقبلها مثل USD أو EUR أو GBP (الريال السعودي غير مدعوم).',
    not_for_sale: 'هذا الكتاب غير معروض للشراء الآن.', already_open: 'هذا الكتاب مفتوح لك بالفعل.', payment_unavailable: 'خدمة الدفع غير متاحة الآن. حاول بعد قليل.',
    payment_not_completed: 'لم يكتمل الدفع، ولم يُخصم منك شيء.', try_again: 'حاول مرة أخرى بعد لحظة.',
    demo_only: 'هذه الميزة تعمل على موقعك، وليس داخل النسخة التجريبية.'
  };
  RA.errText = e => ERR[e && e.code] || 'حدث خطأ. حاول مرة أخرى.';
  RA.wa = (phone, text) => { const d = String(phone || '').replace(/[٠-٩]/g, c => '٠١٢٣٤٥٦٧٨٩'.indexOf(c)).replace(/^00/, '').replace(/\D/g, ''); return d ? `https://wa.me/${d}?text=${encodeURIComponent(text)}` : ''; };

  // ── toast & modal ──
  let tt;
  RA.toast = (msg, ms = 2600) => { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('show'), ms); };
  RA.modal = (title, html, onMount) => {
    const back = document.createElement('div');
    back.className = 'modal-back';
    back.innerHTML = `<div class="modal" role="dialog" aria-modal="true" aria-label="${esc(title)}"><div class="mh"><h2>${esc(title)}</h2><button class="iconbtn" data-close aria-label="إغلاق" style="color:var(--ink)">${icon('x')}</button></div><div class="mb">${html}</div></div>`;
    const close = () => { back.remove(); document.removeEventListener('keydown', onKey); };
    const onKey = e => { if (e.key === 'Escape') close(); };
    back.addEventListener('click', e => { if (e.target === back || e.target.closest('[data-close]')) close(); });
    document.addEventListener('keydown', onKey);
    document.body.appendChild(back);
    const f = back.querySelector('input,select,textarea,button:not([data-close])'); if (f) setTimeout(() => f.focus(), 30);
    if (onMount) onMount(back.querySelector('.mb'), close);
    return close;
  };
  RA.confirm = (msg, yes = 'نعم') => new Promise(res => {
    let done = false;
    const close = RA.modal('تأكيد', `<p>${esc(msg)}</p><div class="row" style="justify-content:flex-end"><button class="btn" data-close>إلغاء</button><button class="btn danger" data-yes>${esc(yes)}</button></div>`, (m, c) => {
      m.querySelector('[data-yes]').onclick = () => { done = true; c(); res(true); };
    });
    const obs = new MutationObserver(() => { if (!document.body.contains(document.querySelector('.modal-back'))) { obs.disconnect(); if (!done) res(false); } });
    obs.observe(document.body, { childList: true });
  });

  // ── content data (cached in memory; the browser and service worker cache it too) ──
  const cache = { book: {}, quiz: {} };
  RA.catalog = null; RA.fr = null;
  // The library: books in the Admin's order, with lesson numbers that follow each book's order.
  RA.loadCatalog = async () => RA.catalog || (RA.catalog = await RA.FB.catalog());
  RA.loadFR = async () => RA.fr || (RA.fr = await RA.FB.fr());
  RA.book = async key => cache.book[key] || (cache.book[key] = await RA.FB.content('book', key));
  RA.quizData = async key => cache.quiz[key] || (cache.quiz[key] = await RA.FB.content('quiz', key));
  RA.clearContent = () => { cache.book = {}; cache.quiz = {}; RA.catalog = null; RA.fr = null; RA.FB.clear(); };
  // Arabic counted nouns: درس واحد، درسان، ٣ دروس، ١١ درسًا
  RA.count = (n, [one, two, few, many]) => n === 1 ? one : n === 2 ? two : num(n) + ' ' + (n % 100 >= 3 && n % 100 <= 10 ? few : many);
  RA.lessonsCount = n => RA.count(n, ['درس واحد', 'درسان', 'دروس', 'درسًا']);
  RA.unitsCount = n => RA.count(n, ['وحدة واحدة', 'وحدتان', 'وحدات', 'وحدة']);
  RA.bookInfo = key => (RA.catalog || []).find(b => b.key === key);
  // Lessons have a fixed id; their place and number come from the book's order.
  RA.order = key => { const b = RA.bookInfo(key); return b ? (b.order || Array.from({ length: b.lessons || 0 }, (_, i) => i + 1)) : []; };
  RA.label = (key, n) => { const b = RA.bookInfo(key); return (b && b.labels && b.labels[n - 1]) || num(n); };
  RA.lessonName = (key, n) => { const l = RA.label(key, n); return l === '✓' ? 'المراجعة' : l === '★' ? 'التمهيد' : 'الدرس ' + l; };
  RA.isFree = (key, n) => RA.order(key).slice(0, RA.free || 0).includes(+n);
  RA.canOpen = (key, lesson) => RA.isStaff() || (RA.books || []).includes(key) || RA.isFree(key, lesson);
  RA.isStaff = () => RA.user && (RA.user.role === 'teacher' || RA.user.role === 'admin');
  RA.canEdit = () => !!RA.user && RA.user.platformRole === 'admin';   // only the academy's Admin changes the books
  // Pictures added in the editor live in the database ("img/fb-…"); they are filled in after the page is drawn.
  const BLANK = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
  RA.img = p => /^img\/fb-/.test(p || '') ? BLANK + '#' + p : p;
  const fillPics = () => document.querySelectorAll('img[src*="#img/fb-"]').forEach(async im => { const p = im.src.split('#')[1]; const d = await RA.FB.pic(p).catch(() => ''); if (d && im.src.endsWith('#' + p)) im.src = d; });
  new MutationObserver(fillPics).observe(document.documentElement, { childList: true, subtree: true });
  RA.tr = (pair, i = 1) => { if (RA.prefs.lang === 'ar' || !pair) return ''; return RA.prefs.lang === 'fr' ? (pair[i + 1] || '') : (pair[i] || ''); };
  RA.trQuiz = en => { if (RA.prefs.lang === 'ar' || !en) return ''; if (RA.prefs.lang === 'fr') return (RA.fr && RA.fr[en]) || en; return en; };

  // progress for the signed-in student: {book: {lesson: row}}
  RA.progress = null;
  RA.loadProgress = async (force) => {
    if (RA.progress && !force) return RA.progress;
    const r = await api('progress');
    const m = {};
    for (const x of r.rows) (m[x.book_key] = m[x.book_key] || {})[x.lesson] = x;
    return (RA.progress = m);
  };
  RA.prog = (b, l) => ((RA.progress || {})[b] || {})[l] || null;
  RA.setProg = (b, l, patch) => { RA.progress = RA.progress || {}; const m = (RA.progress[b] = RA.progress[b] || {}); m[l] = Object.assign({ book_key: b, lesson: l }, m[l] || {}, patch); };
  RA.bookStats = (key) => {
    const info = RA.bookInfo(key); if (!info) return { done: 0, total: 0, pct: 0, stars: 0 };
    const total = info.quiz; const m = (RA.progress || {})[key] || {};
    const done = Object.values(m).filter(x => +x.completed).length;
    const stars = Object.values(m).reduce((a, x) => a + (+x.stars || 0), 0);
    return { done, total, pct: total ? Math.round(100 * done / total) : 0, stars };
  };
  RA.starsHtml = (n, max = 3) => `<span class="stars" aria-label="${n} من ${max} نجوم">${'★'.repeat(n)}<span class="off">${'★'.repeat(Math.max(0, max - n))}</span></span>`;

  // ── router ──
  const routes = [];
  RA.route = (pattern, fn, opts = {}) => routes.push({ re: new RegExp('^' + pattern.replace(/:(\w+)/g, '([^/]+)') + '$'), fn, opts });
  const go = h => { if (location.hash === h) render(); else location.hash = h; };
  RA.go = go;
  window.addEventListener('hashchange', render);
  let rendering = 0;
  async function render() {
    const id = ++rendering;
    document.body.classList.remove('focus');
    const hash = location.hash.replace(/^#/, '') || '/';
    const [path, qs] = hash.split('?');
    const query = Object.fromEntries(new URLSearchParams(qs || ''));
    for (const r of routes) {
      const m = path.match(r.re);
      if (!m) continue;
      if (!r.opts.public && !RA.user) return go('#/login');
      if (r.opts.roles && !r.opts.roles.includes(RA.user.role)) return go('#/');
      RA.cleanup && RA.cleanup(); RA.cleanup = null;
      try {
        if (!RA.catalog) await RA.loadCatalog().catch(() => {});
        const out = await r.fn(...m.slice(1).map(decodeURIComponent), query);
        if (id !== rendering) return;
        if (RA.user && +RA.user.must_change && RA.forcePassword) RA.forcePassword();
        if (out !== false) window.scrollTo(0, 0);
      } catch (e) {
        console.error(e);
        if (id === rendering) page('', `<div class="card empty"><p>${esc(RA.errText(e))}</p><button class="btn" onclick="location.reload()">إعادة التحميل</button></div>`);
      }
      return;
    }
    go('#/');
  }
  RA.render = render;

  // ── app frame: top bar, side navigation (desktop) and bottom tabs (phone/tablet) ──
  const NAV = {
    student: [['#/', 'الرئيسية', 'home'], ['#/library', 'المكتبة', 'books'], ['#/review', 'مراجعتي', 'review'], ['#/notes', 'ملاحظاتي', 'notes'], ['#/search', 'بحث', 'search']],
    teacher: [['#/', 'الرئيسية', 'home'], ['#/t/classes', 'حلقاتي', 'class'], ['#/library', 'المكتبة', 'books'], ['#/t/codes', 'الرموز', 'key'], ['#/search', 'بحث', 'search']],
    admin: [['#/', 'الرئيسية', 'home'], ['#/t/codes', 'الرموز', 'key'], ['#/library', 'المكتبة', 'books'], ['#/t/classes', 'الحلقات', 'class'], ['#/search', 'بحث', 'search']],
    parent: [['#/', 'أبنائي', 'family'], ['#/library', 'المكتبة', 'books'], ['#/me', 'حسابي', 'user']]
  };
  const PLAT = ['/app/', 'منصة الأكاديمية', 'home'];
  const EXTRA = {
    student: [['#/me', 'حسابي', 'user'], PLAT],
    teacher: [['#/notes', 'ملاحظاتي', 'notes'], ['#/me', 'حسابي', 'user'], PLAT],
    admin: [['#/notes', 'ملاحظاتي', 'notes'], ['#/me', 'حسابي', 'user'], PLAT],
    parent: [PLAT]
  };
  RA.unread = 0;
  function page(title, html, opts = {}) {
    const u = RA.user;
    const app = $('#app');
    if (!u) { app.innerHTML = html; return app; }
    const cur = '#' + (location.hash.replace(/^#/, '').split('?')[0] || '/');
    const isOn = h => h === '#/' ? cur === '#/' : cur.startsWith(h);
    const nav = NAV[u.role] || NAV.student;
    const extra = (EXTRA[u.role] || []).concat(RA.canEdit() ? [['#/edit', 'المحتوى', 'pen']] : []);
    const badge = h => h === '#/messages' && RA.unread ? `<span class="badge">${num(RA.unread)}</span>` : '';
    const back = opts.back ? `<a class="iconbtn" href="${esc(opts.back)}" aria-label="رجوع">${icon('back')}</a>` : '';
    app.innerHTML = `<div class="shell">
      <header class="topbar${opts.back ? ' has-back' : ''}">
        ${back}
        <a class="brand" href="#/"><img src="img/logo-96.png" alt="" width="38" height="38"><b class="${opts.back ? 'hide-sm' : ''}">مكتبة رضوان</b></a>
        <div class="title">${esc(title || '')}</div>
        <a class="iconbtn" href="#/search" aria-label="بحث">${icon('search')}</a>
        <a class="iconbtn" href="/app/" aria-label="منصة الأكاديمية" title="منصة الأكاديمية">${icon('home')}</a>
        ${RA.isStaff() ? '' : `<button class="iconbtn" data-bell aria-label="التنبيهات${RA.alerts && RA.alerts.length ? ': ' + num(RA.alerts.length) : ''}">${icon('bell')}${RA.alerts && RA.alerts.length ? `<span class="count">${num(Math.min(9, RA.alerts.length))}</span>` : ''}</button>`}
        <a href="#/me" aria-label="حسابي" class="avatar">${esc((u.name || '?').trim().charAt(0))}</a>
      </header>
      <div class="body">
        <nav class="sidenav" aria-label="القائمة">${nav.map(([h, t, i]) => `<a href="${h}" class="${isOn(h) ? 'on' : ''}">${icon(i)}${t}${badge(h)}</a>`).join('')}
          <div class="sep"></div>${extra.map(([h, t, i]) => `<a href="${h}" class="${isOn(h) ? 'on' : ''}">${icon(i)}${t}${badge(h)}</a>`).join('')}
          <div class="sep"></div><a href="#" data-logout>${icon('out')}خروج</a></nav>
        <main id="main" tabindex="-1"><div class="wrap${opts.size ? ' wrap-' + opts.size : ''}">${RA.isParentActing && RA.isParentActing() ? `<div class="actbar">📖 تقرأ الآن مع <b>${esc(RA.learnerName())}</b> <button class="btn small" data-actoff>رجوع إلى أبنائي</button></div>` : ''}${html}</div></main>
      </div>
      <nav class="tabs" aria-label="التنقل">${nav.map(([h, t, i]) => `<a href="${h}" class="${isOn(h) ? 'on' : ''}">${icon(i)}<span>${t}</span>${badge(h)}</a>`).join('')}</nav>
    </div>`;
    const lo = $('[data-logout]', app); if (lo) lo.onclick = e => { e.preventDefault(); RA.logout(); };
    const ao = $('[data-actoff]', app); if (ao) ao.onclick = () => RA.actAs(null);
    const bell = $('[data-bell]', app); if (bell) bell.onclick = () => RA.alertsDialog();
    return $('#main .wrap', app);
  }
  RA.page = page;
  RA.logout = async () => { try { await api('logout', {}); } catch (_) {} RA.user = null; RA.progress = null; RA.clearContent(); location.href = '/app/'; };

  // Small HTML helpers shared by views
  RA.coverHtml = (b, opts = {}) => {
    const locked = !RA.isStaff() && RA.user && RA.user.role !== 'parent' && !(RA.books || []).includes(b.key);
    return `<div class="cover" style="--c:${b.color}">${b.cover ? `<img src="${esc(RA.img(b.cover))}" alt="" loading="lazy">` : ''}
      ${locked && !opts.noLock ? `<span class="lock">${icon('lock', 14)} يحتاج رمزًا</span>` : ''}
      <span class="subj">${esc(b.subject)}</span><span class="lvl">${esc(b.level)}</span></div>`;
  };
  RA.noteColor = c => /^#[0-9a-f]{6}$/i.test(c || '') ? c : '#FFF4CC';
  RA.fmtDate = ts => { if (!ts) return ''; const d = new Date(ts * 1000); return d.toLocaleDateString('ar', { day: 'numeric', month: 'long' }); };
  RA.ago = ts => { if (!ts) return 'لم يدخل بعد'; const s = Date.now() / 1000 - ts; if (s < 3600) return 'منذ قليل'; if (s < 86400) return 'اليوم'; const d = Math.floor(s / 86400); return d === 1 ? 'أمس' : 'منذ ' + num(d) + ' أيام'; };

  // ── start ──
  async function boot() {
    document.documentElement.style.setProperty('--fs', RA.prefs.fs + 'px');
    try {
      const r = await api('me');
      await RA.loadCatalog().catch(() => {});
      RA.user = r.user; RA.books = r.books || []; RA.free = r.free || 0;
    } catch (e) { console.error(e); RA.user = null; }
    render();
  }
  RA.refreshUnread = async () => { RA.refreshAlerts(); };
  // The bell: what needs attention now (assignments due, questions to review, recordings waiting...).
  RA.alerts = [];
  RA.refreshAlerts = async () => {
    if (!RA.user || RA.isStaff()) return;
    try { const r = await api('notifications'); const before = RA.alerts.length; RA.alerts = r.items || [];
      const b = document.querySelector('[data-bell]');
      if (b && before !== RA.alerts.length) { b.innerHTML = icon('bell') + (RA.alerts.length ? `<span class="count">${num(Math.min(9, RA.alerts.length))}</span>` : ''); b.setAttribute('aria-label', 'التنبيهات: ' + num(RA.alerts.length)); }
    } catch (_) {}
  };
  setInterval(() => { if (RA.user && !RA.isStaff() && document.visibilityState === 'visible') RA.refreshAlerts(); }, 15 * 60 * 1000);
  const AL = { late: '⏰', due: '📌', review: '🔁', msg: '✉️', rec: '🎙️', week: '📊', idle: '💤', draft: '✍️' };
  RA.alertsDialog = () => RA.modal('التنبيهات', RA.alerts.length ? `<div class="alerts">${RA.alerts.map(a => `<a class="alert-row" href="${esc(a.href)}" data-close><span class="ai" aria-hidden="true">${AL[a.kind] || '•'}</span><span class="grow">${esc(a.text)}</span>${icon('next', 16)}</a>`).join('')}</div>`
    : `<div class="empty" style="text-align:center;padding:12px"><div style="font-size:40px">🌿</div><p>لا جديد الآن. أحسنت!</p></div>`);
  document.addEventListener('DOMContentLoaded', () => setTimeout(boot, 0));
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js', { scope: './' }).catch(() => {});
})(window.RA);
