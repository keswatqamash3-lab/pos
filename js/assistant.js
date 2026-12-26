// المساعد الذكي: أسئلة بالعربي عن المبيعات والمخزون والموظفين والأرباح، والجواب بالأرقام والرسوم من بيانات البرنامج نفسها
(function () {
  'use strict';
  const { $, $$, esc, st, me, toast, icon, App, Views } = K;
  const ui = App.ui;
  const KEY = () => 'kiswa-ai-' + ((me() || {}).id || '');
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY()) || '[]'); } catch (e) { return []; } };
  const save = l => { try { localStorage.setItem(KEY(), JSON.stringify(l.slice(-30))); } catch (e) { /* مساحة */ } };
  let busy = false, warmT = 0;
  const SUG = [
    ['المبيعات', ['كم بعنا اليوم في كل فرع مقارنة بنفس اليوم الأسبوع اللي فات؟', 'وش أكثر 10 أصناف مبيعاً هالشهر؟', 'أي فرع نقص هالشهر عن الشهر اللي قبله وليش؟', 'كم نسبة المبيعات بالشبكة مقابل الكاش هالشهر؟']],
    ['المخزون', ['وش الأصناف اللي قربت تخلص في الفروع؟', 'كم باقي من جلال الصلاة الزيتي في كل فرع والمستودع الرئيسي؟', 'وش الأصناف اللي ما انباعت من 30 يوم وعندنا منها كمية؟', 'وش أكثر الأصناف اللي انطلبت من المتجر الإلكتروني؟']],
    ['الموظفين', ['مين أفضل 5 بائعين هالشهر وكم متوسط فاتورتهم؟', 'كم فواتير كل بائع اليوم؟', 'مين أكثر موظف يعطي خصومات هالشهر؟', 'وش فروقات الصندوق في كل فرع هالشهر؟']],
    ['الأرباح', ['كم مجمل الربح التقريبي هالشهر لكل قسم؟', 'كم المصروفات هالشهر حسب النوع؟', 'وش أكثر الأصناف ربحاً؟', 'قارن مبيعات هالأسبوع بالأسبوع اللي قبله يوم بيوم']],
  ];

  // تنسيق بسيط: عريض، قوائم، عناوين
  const md = t => esc(t).split('\n').map(l => {
    l = l.replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
    if (/^#{1,3}\s/.test(l)) return '<h4>' + l.replace(/^#+\s/, '') + '</h4>';
    if (/^\s*[-•*]\s/.test(l)) return '<li>' + l.replace(/^\s*[-•*]\s/, '') + '</li>';
    if (/^\s*\d+[.)]\s/.test(l)) return '<li class="nl">' + l.replace(/^\s*/, '') + '</li>';
    return l.trim() ? '<p>' + l + '</p>' : '';
  }).join('').replace(/(<li[^>]*>.*?<\/li>)+/g, m => '<ul>' + m + '</ul>');

  const fmt = n => Math.abs(n) >= 1000 ? Math.round(n).toLocaleString('en-US') : String(+(+n).toFixed(2));
  const COL = ['#3d5d76', '#c9a043', '#6f93b0', '#2b7459', '#b04540', '#946a2c', '#8aa4b8'];
  function chart(c) {
    const L = c.labels || [], S = (c.series || []).slice(0, 4), W = 640, Hh = 260, P = { l: 48, r: 12, t: 16, b: 54 };
    if (!L.length || !S.length) return '';
    if (c.kind === 'pie') {
      const v = S[0].values.map(x => Math.max(0, +x || 0)), t = v.reduce((a, x) => a + x, 0) || 1; let a0 = -Math.PI / 2;
      const arcs = v.map((x, i) => { const a1 = a0 + x / t * Math.PI * 2, r = 100, cx = 130, cy = 130, big = a1 - a0 > Math.PI ? 1 : 0, p = 'M' + cx + ' ' + cy + ' L' + (cx + r * Math.cos(a0)) + ' ' + (cy + r * Math.sin(a0)) + ' A' + r + ' ' + r + ' 0 ' + big + ' 1 ' + (cx + r * Math.cos(a1)) + ' ' + (cy + r * Math.sin(a1)) + ' Z'; a0 = a1; return '<path d="' + p + '" fill="' + COL[i % COL.length] + '"/>'; }).join('');
      return '<figure class="aic"><figcaption>' + esc(c.title) + '</figcaption><div class="aipie"><svg viewBox="0 0 260 260" width="220" height="220"><circle cx="130" cy="130" r="100" fill="#eef3f7"/>' + arcs + '<circle cx="130" cy="130" r="52" fill="var(--card)"/></svg><ul>' + L.map((l, i) => '<li><i style="background:' + COL[i % COL.length] + '"></i>' + esc(l) + ' <b class="num">' + (v[i] / t * 100).toFixed(0) + '%</b></li>').join('') + '</ul></div></figure>';
    }
    const all = S.flatMap(s => s.values.map(Number)), mx = Math.max(0, ...all), mn = Math.min(0, ...all), rg = (mx - mn) || 1, iw = W - P.l - P.r, ih = Hh - P.t - P.b, y = v => P.t + ih - (v - mn) / rg * ih, n = L.length;
    const grid = [0, .25, .5, .75, 1].map(f => { const v = mn + rg * f, yy = y(v); return '<line x1="' + P.l + '" x2="' + (W - P.r) + '" y1="' + yy + '" y2="' + yy + '" stroke="#e4ebf0"/><text x="' + (P.l - 6) + '" y="' + (yy + 4) + '" text-anchor="end" font-size="10.5" fill="#6b7985">' + fmt(v) + '</text>'; }).join('');
    const step = iw / n, every = Math.ceil(n / 12), X = i => P.l + step * (n - 1 - i);
    const xl = L.map((l, i) => i % every ? '' : '<text x="' + (X(i) + step / 2) + '" y="' + (Hh - P.b + 16) + '" text-anchor="middle" font-size="10.5" fill="#6b7985">' + esc(String(l).slice(0, 14)) + '</text>').join('');
    let marks = '';
    if (c.kind === 'line') marks = S.map((s, k) => '<polyline fill="none" stroke="' + COL[k] + '" stroke-width="2.5" stroke-linejoin="round" points="' + s.values.map((v, i) => (X(i) + step / 2) + ',' + y(+v || 0)).join(' ') + '"/>' + s.values.map((v, i) => '<circle cx="' + (X(i) + step / 2) + '" cy="' + y(+v || 0) + '" r="3" fill="' + COL[k] + '"><title>' + esc(L[i] + ': ' + fmt(+v || 0)) + '</title></circle>').join('')).join('');
    else { const bw = Math.max(3, step * .72 / S.length); marks = S.map((s, k) => s.values.map((v, i) => { const x0 = X(i) + (step - bw * S.length) / 2 + bw * (S.length - 1 - k), yv = y(+v || 0), y0 = y(0); return '<rect x="' + x0 + '" y="' + Math.min(yv, y0) + '" width="' + (bw - 1) + '" height="' + Math.max(1, Math.abs(y0 - yv)) + '" rx="3" fill="' + COL[k] + '"><title>' + esc(L[i] + ': ' + fmt(+v || 0)) + '</title></rect>'; }).join('')).join(''); }
    return '<figure class="aic"><figcaption>' + esc(c.title) + (c.unit ? ' <small>(' + esc(c.unit) + ')</small>' : '') + '</figcaption><svg viewBox="0 0 ' + W + ' ' + Hh + '" preserveAspectRatio="xMidYMid meet" direction="ltr">' + grid + marks + xl + '</svg>' + (S.length > 1 ? '<div class="ail">' + S.map((s, k) => '<span><i style="background:' + COL[k] + '"></i>' + esc(s.name) + '</span>').join('') + '</div>' : '') + '</figure>';
  }
  const table = t => '<figure class="ait"><figcaption>' + esc(t.title) + '</figcaption><div class="tbl"><table><thead><tr>' + (t.columns || []).map(c => '<th>' + esc(c) + '</th>').join('') + '</tr></thead><tbody>' + (t.rows || []).slice(0, 200).map(r => '<tr>' + r.map(v => '<td>' + (typeof v === 'number' ? '<span class="num">' + fmt(v) + '</span>' : esc(v == null ? '' : v)) + '</td>').join('') + '</tr>').join('') + '</tbody></table></div></figure>';

  const SR = window.SpeechRecognition || window.webkitSpeechRecognition, TTS = 'speechSynthesis' in window;
  let rec = null, speaking = -1;
  const plain = t => String(t || '').replace(/```[\s\S]*?```/g, '').replace(/[*_#>`|]/g, '').replace(/\n{2,}/g, '. ').replace(/\s+/g, ' ').trim();
  function speak(i) {
    if (!TTS) return; const sy = window.speechSynthesis; sy.cancel();
    if (speaking === i) { speaking = -1; if (App.view === 'ai') K.render(); return; }
    const x = (ui.aiL || [])[i]; if (!x || !x.text) return;
    const u = new SpeechSynthesisUtterance(plain(x.text)); u.lang = 'ar-SA'; u.rate = 1;
    const v = sy.getVoices().filter(v => /^ar/i.test(v.lang)); if (v.length) u.voice = v.find(v => /SA/i.test(v.lang)) || v[0];
    u.onend = u.onerror = () => { if (speaking === i) { speaking = -1; if (App.view === 'ai') K.render(); } };
    speaking = i; sy.speak(u); if (App.view === 'ai') K.render();
  }
  // المايك: يكتب كلامك في الخانة ويكمل يسمع حتى لو سكتت، وما يرسل شي.
  // اضغط المايك مرة ثانية عشان يوقف، وبعدها راجع الكلام واضغط إرسال.
  let want = false;
  const PH = 'اكتب سؤالك… مثلاً: كم بعنا من السجاد هالأسبوع في كل فرع؟';
  function listen() {
    if (want || rec) { want = false; if (rec) rec.stop(); return; }
    if (TTS) { window.speechSynthesis.cancel(); speaking = -1; }
    want = true; hear();
  }
  function hear() {
    const b = $('#aiM'), q = $('#aiQ'); if (!b || !q || !want) { want = false; return; }
    const r = new SR(); r.lang = 'ar-SA'; r.interimResults = true; r.continuous = true; r.maxAlternatives = 1;
    const base = q.value.trim(); let fin = '';
    r.onstart = () => { rec = r; b.classList.add('on'); b.title = 'اضغط عشان توقف التسجيل'; q.placeholder = 'أسمعك… تكلم وأنا أكتب، واضغط المايك لما تخلص'; };
    r.onresult = e => { let mid = ''; fin = ''; for (let k = 0; k < e.results.length; k++) { const t = e.results[k][0].transcript; if (e.results[k].isFinal) fin += t + ' '; else mid += t; } q.value = ((base ? base + ' ' : '') + fin + mid).replace(/\s+/g, ' ').trimStart(); ui.aiDraft = q.value; q.dispatchEvent(new Event('input')); };
    r.onerror = e => { if (e.error === 'not-allowed' || e.error === 'service-not-allowed') { want = false; toast('اسمح للبرنامج يستخدم المايك من إعدادات المتصفح'); } else if (e.error === 'audio-capture') { want = false; toast('ما لقيت مايك في الجهاز'); } };
    r.onend = () => {
      rec = null; q.value = q.value.trim(); ui.aiDraft = q.value;
      if (want && q.isConnected) { setTimeout(hear, 150); return; } // المتصفح وقف بعد سكوت طويل: نكمل نسمع
      want = false; b.classList.remove('on'); b.title = 'اضغط وتكلم'; q.placeholder = PH; if (q.value) { q.focus(); q.setSelectionRange(q.value.length, q.value.length); }
    };
    try { r.start(); } catch (e) { rec = null; want = false; b.classList.remove('on'); toast('تعذر تشغيل المايك'); }
  }

  const ACI = { closing: '🧾', invoice: '🧾', report: '📄', whatsapp: '💬' };
  const actsHtml = (m, i) => (m.actions || []).length ? '<div class="aiac">' + m.actions.map((a, j) => '<button class="btn ' + (a.kind === 'whatsapp' || a.kind === 'report' ? 'pri' : '') + '" data-ac="' + i + ':' + j + '">' + (ACI[a.kind] || '') + ' ' + esc(a.label || 'افتح') + '</button>').join('') + '</div>' : '';
  function inner(m, i) {
    if (m.live) return (m.text ? '<div class="aitx">' + md(m.text) + '<i class="aicur"></i></div>' : '<div class="aiwait"><i></i><i></i><i></i><span>' + esc(m.status || 'أفكر…') + '</span></div>') + (m.charts || []).map(chart).join('') + (m.tables || []).map(table).join('') + actsHtml(m, i);
    const steps = m.steps || [];
    return '<div class="aitx">' + md(m.text || '') + '</div>' + (m.charts || []).map(chart).join('') + (m.tables || []).map(table).join('') + actsHtml(m, i) +
      '<div class="aif">' + (steps.length ? '<details><summary>كيف حسبتها (' + steps.length + ' ' + (steps.length === 1 ? 'استعلام' : 'استعلامات') + ')</summary><ol>' + steps.map(s => '<li>' + esc(s.purpose || 'استعلام') + (s.error ? ' <span class="bad">· تعذر</span>' : ' <span class="mute">· ' + s.rows + ' صف</span>') + '<code dir="ltr">' + esc(s.query || '') + '</code></li>').join('') + '</ol></details>' : '') + '<span class="aifb">' + '<button class="btn sm ghost" data-rp="' + i + '">📄 PDF وواتساب</button>' + (TTS ? '<button class="btn sm ghost" data-sp="' + i + '">' + (speaking === i ? '■ إيقاف' : '🔊 اسمع') + '</button>' : '') + '<button class="btn sm ghost" data-cp="' + i + '">' + icon('clip') + 'نسخ</button></span></div>';
  }
  function msgHtml(m, i) {
    if (m.role === 'q') return '<div class="aim q"><div class="aib">' + esc(m.text) + '</div></div>';
    if (m.error) return '<div class="aim a err"><div class="aib">' + esc(m.error) + '</div></div>';
    return '<div class="aim a' + (m.live ? ' live' : '') + '" data-i="' + i + '"><span class="aiav">' + icon('ai') + '</span><div class="aib">' + inner(m, i) + '</div></div>';
  }

  Views.ai = () => {
    const L = ui.aiL || (ui.aiL = load()), ready = API.live && st().settings.ai_ready;
    const head = K.head('المساعد الذكي', 'اسأل بالعربي عن المبيعات والمخزون والموظفين والأرباح، ويجاوبك من بيانات البرنامج', L.length ? '<button class="btn" id="aiN">' + icon('plus') + 'محادثة جديدة</button>' : '');
    const off = !API.live ? '<div class="card"><p>المساعد يشتغل في النسخة الحقيقية فقط.</p></div>' : !ready ? '<div class="card aioff"><span class="aiav big">' + icon('ai') + '</span><div><h3>فعّل المساعد الذكي</h3><p class="mute">المساعد يحتاج مفتاح Claude من حساب Anthropic (نفس مفتاح قراءة الفواتير). المالك يضيفه مرة وحدة من الإعدادات ← الذكاء الاصطناعي، والتكلفة تنخصم من رصيد حسابكم هناك حسب الاستخدام.</p>' + (K.can('admin') ? '<button class="btn pri" id="aiSet">' + icon('settings') + 'افتح الإعدادات</button>' : '') + '</div></div>' : '';
    if (off) return head + off;
    const empty = '<div class="aie"><span class="aiav big">' + icon('ai') + '</span><h2>هلا ' + esc(K.shortName((me() || {}).full_name || '')) + '، وش تبي تعرف؟</h2><p class="mute">أقرأ كل الفواتير والمخزون والمصروفات في الفروع، وأرد بالأرقام والرسوم. ما أعدّل أي شيء.</p><div class="aisg">' + SUG.map(([t, qs]) => '<div><h4>' + t + '</h4>' + qs.map(q => '<button class="aisq" data-q="' + esc(q) + '">' + esc(q) + '</button>').join('') + '</div>').join('') + '</div></div>';
    return head + '<div class="aiw"><div class="ail2" id="aiLog">' + (L.length ? L.map(msgHtml).join('') : empty) + '' + '</div>' +
      '<form class="aiin" id="aiF"><textarea id="aiQ" rows="1" placeholder="اكتب سؤالك… مثلاً: كم بعنا من السجاد هالأسبوع في كل فرع؟" maxlength="1500"' + (busy ? ' disabled' : '') + '>' + esc(ui.aiDraft || '') + '</textarea>' + (SR ? '<button type="button" class="btn aimic' + (want ? ' on' : '') + '" id="aiM"' + (busy ? ' disabled' : '') + ' aria-label="تكلم بدل الكتابة" title="اضغط وتكلم"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg></button>' : '') + '<button class="btn pri" id="aiS"' + (busy ? ' disabled' : '') + ' aria-label="إرسال"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5M11 6l-6 6 6 6"/></svg></button></form></div>';
  };
  Views.ai_bind = m => {
    if (API.aiWarm && Date.now() - warmT > 180000) { warmT = Date.now(); API.aiWarm(); }
    const lg = $('#aiLog', m); if (lg) lg.scrollTop = lg.scrollHeight;
    const s = $('#aiSet', m); if (s) s.onclick = () => { ui.seTab = 'ai'; location.hash = 'settings'; };
    const n = $('#aiN', m); if (n) n.onclick = () => { ui.aiL = []; save([]); K.render(); };
    $$('[data-q]', m).forEach(b => b.onclick = () => ask(b.dataset.q));
    $$('[data-cp]', m).forEach(b => b.onclick = async () => { const x = (ui.aiL || [])[+b.dataset.cp]; try { await navigator.clipboard.writeText(x.text || ''); toast('انتسخ الجواب'); } catch (e) { /* */ } });
    $$('[data-sp]', m).forEach(b => b.onclick = () => speak(+b.dataset.sp));
    bindActs(m);
    $$('[data-rp]', m).forEach(b => b.onclick = () => report(+b.dataset.rp));
    const mic = $('#aiM', m); if (mic) mic.onclick = () => listen();
    const f = $('#aiF', m), q = $('#aiQ', m); if (!f) return;
    const fit = () => { q.style.height = 'auto'; q.style.height = Math.min(160, q.scrollHeight) + 'px'; }; fit();
    q.oninput = () => { ui.aiDraft = q.value; fit(); };
    q.onfocus = () => { if (API.aiWarm && Date.now() - warmT > 180000) { warmT = Date.now(); API.aiWarm(); } };
    q.onkeydown = e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); f.requestSubmit(); } };
    f.onsubmit = e => { e.preventDefault(); want = false; if (rec) rec.abort(); const v = q.value.trim(); if (v) ask(v); };
    if (!busy && window.matchMedia('(pointer:fine)').matches) q.focus();
  };
  // يحدّث رسالة الجواب الحية فقط بدون إعادة رسم الصفحة
  let raf = 0;
  function paint() {
    if (raf) return; raf = requestAnimationFrame(() => {
      raf = 0; const L = ui.aiL || [], i = L.length - 1, el = document.querySelector('.aim.a.live[data-i="' + i + '"] .aib'); if (!el) return;
      el.innerHTML = inner(L[i], i); bindActs(el.closest('.aim'));
      const lg = $('#aiLog'); if (lg && lg.scrollHeight - lg.scrollTop - lg.clientHeight < 220) lg.scrollTop = lg.scrollHeight;
    });
  }
  async function ask(q) {
    if (busy) return; const L = ui.aiL || (ui.aiL = load());
    const hist = []; for (let i = 0; i < L.length - 1; i++) if (L[i].role === 'q' && L[i + 1].role === 'a' && !L[i + 1].error) hist.push({ q: L[i].text, a: L[i + 1].text });
    const a = { role: 'a', live: true, text: '', status: 'أفكر…', charts: [], tables: [], actions: [] };
    L.push({ role: 'q', text: q }, a); ui.aiDraft = ''; busy = true; K.render();
    const t0 = Date.now();
    try {
      const r = await API.aiStream(q, hist.slice(-6), e => {
        if (e.t === 'text') a.text += e.d; else if (e.t === 'clear') a.text = ''; else if (e.t === 'step') { a.text = ''; a.status = 'أجيب البيانات: ' + e.d; }
        else if (e.t === 'chart') a.charts.push(e.d); else if (e.t === 'table') a.tables.push(e.d); else if (e.t === 'action') a.actions.push(e.d);
        paint();
      });
      Object.assign(a, { text: r.answer, charts: r.charts || a.charts, tables: r.tables || a.tables, actions: r.actions || a.actions, steps: r.steps, secs: Math.round((Date.now() - t0) / 100) / 10 });
    } catch (e) { const k = L.indexOf(a); L[k] = { role: 'a', error: e.userMessage || (/fetch|network/i.test(e.message || '') ? 'تأكد من الإنترنت وحاول مرة ثانية' : e.message) || 'صار خطأ، حاول مرة ثانية' }; }
    delete a.live; delete a.status; busy = false; save(L);
    if (App.view === 'ai') K.render(); else toast('وصل جواب المساعد الذكي');
  }
  // أزرار الإجراءات اللي يجهزها المساعد
  function bindActs(root) {
    if (!root) return;
    $$('[data-ac]', root).forEach(b => b.onclick = () => {
      const [i, j] = b.dataset.ac.split(':').map(Number), a = (((ui.aiL || [])[i] || {}).actions || [])[j]; if (!a) return;
      if (a.kind === 'closing') { const sh = st().shifts.find(x => x.id === a.id || x.no === a.id); if (sh) K.zReport(sh); else toast('ما لقيت الإقفال في البيانات المحملة، افتحه من التقارير ← الإقفالات', true); }
      else if (a.kind === 'invoice') { (async () => { let x = st().sales.find(v => v.id === a.id || v.no === a.id); if (!x && API.findSale && !/^[0-9a-f-]{36}$/i.test(a.id || '')) x = await API.findSale(String(a.id).toUpperCase()).catch(() => null); if (x) K.openSale(x.id); else toast('ما لقيت الفاتورة، ابحث برقمها في قائمة الفواتير', true); })(); }
      else if (a.kind === 'report') report(i);
      else if (a.kind === 'whatsapp') { let ph = String(a.phone || '').replace(/\D/g, ''); if (/^05\d{8}$/.test(ph)) ph = '966' + ph.slice(1); else if (/^5\d{8}$/.test(ph)) ph = '966' + ph; window.open('https://wa.me/' + ph + '?text=' + encodeURIComponent(a.text || plain(((ui.aiL || [])[i] || {}).text)), '_blank'); }
    });
  }
  // الجواب كتقرير PDF أنيق: معاينة وإرسال بالواتساب وتنزيل وطباعة
  function report(i) {
    const L = ui.aiL || [], m = L[i]; if (!m || !m.text) return; const q = (L[i - 1] || {}).role === 'q' ? L[i - 1].text : '';
    const day = new Date().toLocaleDateString('ar-SA-u-nu-latn-ca-gregory', { timeZone: 'Asia/Riyadh', day: 'numeric', month: 'long', year: 'numeric' });
    const B = [{ h: '<div class="zs airq"><h4>السؤال</h4><p>' + esc(q) + '</p></div>' }, { h: '<div class="zs aird">' + md(m.text) + '</div>' }]
      .concat((m.charts || []).map(c => ({ h: '<div class="zs">' + chart(c) + '</div>' })))
      .concat((m.tables || []).map(t => ({ t: esc(t.title), c: 'mv', head: (t.columns || []).map(esc), rows: (t.rows || []).slice(0, 200).map(r => r.map(v => typeof v === 'number' ? '<span class="num">' + fmt(v) + '</span>' : esc(v == null ? '' : v))) })));
    K.paper({ title: 'تقرير المساعد الذكي', sub: esc(q.slice(0, 90)) + '، ' + day, html: () => K.layout(B, ['تقرير المساعد الذكي', day]), name: ('تقرير ' + (q.slice(0, 40) || 'المساعد') + ' ' + K.today()).replace(/[\\/:*?"<>|؟?()]/g, ' ').replace(/\s+/g, ' ').trim().normalize('NFC'), note: plain(m.text), side: '<p class="mute small">الجواب والرسوم والجداول في ملف PDF جاهز للواتساب أو الطباعة.</p>', wa: 'إرسال التقرير بالواتساب' });
  }
  K.aiAsk = q => { location.hash = 'ai'; setTimeout(() => ask(q), 200); };
})();
