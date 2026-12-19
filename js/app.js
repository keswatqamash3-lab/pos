// الهيكل العام: الدخول، القائمة، الأدوات المشتركة، النوافذ، الفاتورة
(function () {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const r2 = n => Math.round((+n + Number.EPSILON) * 100) / 100;
  const money = n => (+n || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const sar = n => '<span class="num">' + money(n) + '</span> <span class="small mute">ر.س</span>';
  const qtyf = n => (+n || 0).toLocaleString('en-US', { maximumFractionDigits: 3 });
  const LOC = 'ar-SA-u-ca-gregory-nu-latn';
  const dt = d => d ? new Date(d).toLocaleString(LOC, { timeZone: 'Asia/Riyadh', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }) : '';
  const dshort = d => d ? new Date(d).toLocaleDateString(LOC, { timeZone: 'Asia/Riyadh', month: 'short', day: 'numeric' }) : '';
  const localDay = d => { const x = new Date(d); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); };
  const today = () => localDay(new Date());

  const ROLE = { admin: 'المالك (أدمن)', accountant: 'محاسب', branch_manager: 'مدير فرع', cashier: 'كاشير', salesperson: 'بائع', warehouse: 'أمين مستودع' };
  const PAY = { cash: 'نقداً', mada: 'مدى', visa: 'فيزا', mastercard: 'ماستركارد', transfer: 'تحويل بنكي', bank: 'بنك', credit: 'آجل' };
  const I = {
    dash: '<path d="M3 13h8V3H3zm10 8h8V11h-8zM3 21h8v-6H3zm10-18v6h8V3z"/>',
    pos: '<path d="M4 4h16v10H4zM8 18h8M12 14v4M7 8h4"/>',
    shifts: '<path d="M3 7h18v12H3zM3 11h18M16 15h2"/>',
    invoices: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6"/>',
    stock: '<path d="M3 8l9-5 9 5v8l-9 5-9-5zM3 8l9 5 9-5M12 13v8"/>',
    transfers: '<path d="M4 8h13l-3-3M20 16H7l3 3"/>',
    purchases: '<path d="M3 4h2l2 12h11l2-8H6M9 20a1 1 0 100 .1M17 20a1 1 0 100 .1"/>',
    expenses: '<path d="M12 3v18M17 7H9.5a3 3 0 000 6h5a3 3 0 010 6H7"/>',
    staff: '<path d="M16 19v-1a4 4 0 00-8 0v1M12 11a3 3 0 100-6 3 3 0 000 6zM20 19v-1a3 3 0 00-2-3M17 5a3 3 0 010 6"/>',
    accounting: '<path d="M4 4h16v16H4zM4 9h16M9 9v11"/>',
    reports: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    settings: '<path d="M12 15a3 3 0 100-6 3 3 0 000 6zM19 12l2-1-2-4-2 1-2-1-1-2h-4l-1 2-2 1-2-1-2 4 2 1v0l-2 1 2 4 2-1 2 1 1 2h4l1-2 2-1 2 1 2-4z"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>', scan: '<path d="M4 7V4h3M20 7V4h-3M4 17v3h3M20 17v3h-3M8 8v8M11 8v8M14 8v8M17 8v8"/>', hold: '<path d="M9 5v14M15 5v14"/>', ret: '<path d="M9 14l-5-5 5-5M4 9h10a6 6 0 010 12h-3"/>', back: '<path d="M9 5l7 7-7 7"/>',
    print: '<path d="M7 9V3h10v6M7 18H4v-8h16v8h-3M7 14h10v7H7z"/>', wa: '<path d="M4 20l1.3-4A8 8 0 118 18.700zM9 9c0 3 3 6 6 6l1-2-2-1-1 1c-1 0-2-1-2-2l1-1-1-2z"/>', check: '<path d="M5 12.500l4.500 4.500L19 7.500"/>', down: '<path d="M12 4v11M7 11l5 5 5-5M5 20h14"/>',
    cash: '<path d="M3 6h18v12H3zM12 9.500a2.500 2.500 0 100 5 2.500 2.500 0 000-5zM6 9v0M18 15v0"/>', card: '<path d="M3 6h18v12H3zM3 10h18M7 15h4"/>', wallet: '<path d="M4 7h14a2 2 0 012 2v9H6a2 2 0 01-2-2zM4 7V6a2 2 0 012-2h10v3M16 13h.01"/>', bank: '<path d="M3 9l9-5 9 5zM5 9v8M10 9v8M14 9v8M19 9v8M3 20h18"/>', split: '<path d="M4 5h7v6H4zM13 5h7v6h-7zM4 13h7v6H4zM16.500 13v6M13.500 16h6"/>',
    mine: '<path d="M12 12a4 4 0 100-8 4 4 0 000 8zM4 21a8 8 0 0116 0"/>',
  };
  const icon = k => '<svg class="i" aria-hidden="true" viewBox="0 0 24 24">' + (I[k] || '') + '</svg>';
  // [الشاشة، الاسم، الصلاحيات، المجموعة]
  const NAV = [
    ['pos', 'الكاشير', ['admin', 'branch_manager', 'cashier'], ''],
    ['dash', 'نظرة عامة', ['admin', 'accountant', 'branch_manager'], ''],
    ['mine', 'مبيعاتي وعمولتي', ['salesperson'], ''],
    ['invoices', 'الفواتير', ['admin', 'accountant', 'branch_manager', 'cashier', 'salesperson'], 'المبيعات'],
    ['shifts', 'الصناديق', ['admin', 'accountant', 'branch_manager', 'cashier'], 'المبيعات'],
    ['reports', 'التقارير', ['admin', 'accountant', 'branch_manager'], 'المبيعات'],
    ['stock', 'المخزون', ['admin', 'accountant', 'branch_manager', 'warehouse'], 'المخزون'],
    ['transfers', 'التحويلات', ['admin', 'branch_manager', 'warehouse'], 'المخزون'],
    ['purchases', 'المشتريات والموردون', ['admin', 'accountant', 'branch_manager', 'warehouse'], 'المخزون'],
    ['expenses', 'المصروفات', ['admin', 'accountant', 'branch_manager', 'cashier'], 'المالية'],
    ['accounting', 'المحاسبة', ['admin', 'accountant'], 'المالية'],
    ['staff', 'الموظفون والعمولات', ['admin', 'accountant', 'branch_manager'], 'الإدارة'],
    ['settings', 'الإعدادات', ['admin'], 'الإدارة'],
  ];

  // ---------- الحالة والصلاحيات ----------
  const App = { view: null, ui: {} };
  const st = () => API.state();
  const me = () => API.me();
  const isGlobal = () => ['admin', 'accountant'].includes(me().role);
  const can = (...roles) => roles.includes(me().role);
  const branchName = id => (st().branches.find(b => b.id === id) || {}).name || 'الإدارة';
  const whName = id => (st().warehouses.find(w => w.id === id) || {}).name || '';
  const staffName = id => (st().staff.find(s => s.id === id) || {}).full_name || '—';
  const prod = id => st().products.find(p => p.id === id) || {};
  const visibleBranches = () => isGlobal() ? st().branches : st().branches.filter(b => b.id === me().branch_id);
  const seesBranch = bid => isGlobal() || bid === me().branch_id;
  const visibleWarehouses = () => {
    const r = me().role;
    if (r === 'admin' || r === 'accountant') return st().warehouses;
    if (r === 'warehouse') return st().warehouses.filter(w => !w.branch_id || w.branch_id === me().branch_id);
    return st().warehouses.filter(w => w.branch_id === me().branch_id);
  };
  const digits = v => String(v == null ? '' : v).replace(/[٠-٩]/g, c => '٠١٢٣٤٥٦٧٨٩'.indexOf(c)).replace(/[۰-۹]/g, c => '۰۱۲۳۴۵۶۷۸۹'.indexOf(c)).replace(/٫/g, '.');
  const OPT = { paper: '80', logo: true, barcode: true, showSales: true, autoprint: false, requireSales: false, requireRef: false, sound: true };
  const opt = () => Object.assign({}, OPT, (st().settings || {}).options);
  const payMethods = all => (st().payment_methods || []).filter(m => all || m.active).slice().sort((a, b) => a.sort - b.sort);
  const payName = c => ((st() && st().payment_methods || []).find(m => m.code === c) || {}).name || PAY[c] || c;
  // عينة القماش: لون الصنف من اسمه، والنسيج حسب نوعه، أو صورته لو موجودة
  const COL = [['عنابي', '#6d2230'], ['زيتي', '#5d6140'], ['بيج', '#d9c6a6'], ['اسود', '#2b2826'], ['أسود', '#2b2826'], ['ابيض', '#f3efe7'], ['أبيض', '#f3efe7'], ['كحلي', '#27344f'], ['وردي', '#d8a5a4'], ['رمادي', '#9a958d'], ['بني', '#6f4e37'], ['ذهبي', '#b98d3e'], ['اخضر', '#3f6650'], ['أخضر', '#3f6650'], ['احمر', '#97312f'], ['أحمر', '#97312f'], ['سماوي', '#9cbccb'], ['ازرق', '#3f6587'], ['أزرق', '#3f6587'], ['فضي', '#b9babb'], ['موف', '#8a6f8f'], ['كريستال', '#c9d3d4'], ['خشب', '#8b6343']];
  const DYE = ['#b9a58c', '#8f7a66', '#a9b0a0', '#c7a99b', '#7d8790', '#c9b58b', '#9c7f78', '#8b9384', '#b7aaa6', '#a58a63'];
  function swatch(p, inner, style) {
    const n = p.name || ''; const c = (COL.find(x => n.includes(x[0])) || [])[1] || DYE[[...String(p.sku || n)].reduce((a, x) => a * 31 + x.charCodeAt(0) >>> 0, 7) % DYE.length];
    const photo = /^(https:|data:image\/)/.test(p.image_url || '') ? "--img:url('" + esc(p.image_url).replace(/[()'\\]/g, '') + "');" : '';
    return '<span class="swatch ' + (photo ? 'photo' : /دانتيل|شيفون|تول/.test(n) ? 'sheer' : /مخمل|سجاد/.test(n) ? 'pile' : '') + '" style="--c:' + c + ';' + photo + (style || '') + '">' + (inner || '') + '</span>';
  }
  let ac = null;
  function beep(ok) { if (!opt().sound) return; try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = ok ? 1250 : 240; g.gain.setValueAtTime(0.06, ac.currentTime); g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + (ok ? 0.09 : 0.3)); o.connect(g).connect(ac.destination); o.start(); o.stop(ac.currentTime + (ok ? 0.1 : 0.32)); } catch (e) { /* بدون صوت */ } }
  // تصدير يفتح في إكسل مباشرة
  function csv(name, rows) {
    const c = v => { v = String(v == null ? '' : v).replace(/\s+/g, ' ').trim(); if (/^[=+@\t]|^-(?![\d.])/.test(v)) v = "'" + v; return '"' + v.replace(/"/g, '""') + '"'; };
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + rows.map(r => r.map(c).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' })); a.download = name + ' ' + today() + '.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); toast('نزل ملف ' + name);
  }
  const plain = t => t.innerText.replace(/ر\.س/g, '').replace(/(\d),(?=\d{3})/g, '$1');
  const exportBtn = n => '<button class="btn sm" data-csv="' + esc(n) + '">' + icon('down') + 'تصدير إكسل</button>';

  // حسب الفترة
  function inPeriod(d, p) { const k = localDay(d); return k >= p.from && k <= p.to; }
  function periodOf(key) {
    const t = new Date(); const f = new Date();
    if (key === 'today') { } else if (key === 'yesterday') { f.setDate(f.getDate() - 1); t.setDate(t.getDate() - 1); }
    else if (key === '7d') f.setDate(f.getDate() - 6);
    else if (key === 'month') f.setDate(1);
    else if (key === '30d') f.setDate(f.getDate() - 29);
    else if (key === 'last') { f.setDate(1); f.setMonth(f.getMonth() - 1); t.setDate(0); }
    return { key, from: localDay(f), to: localDay(t) };
  }
  const PERIODS = [['today', 'اليوم'], ['yesterday', 'أمس'], ['7d', 'آخر ٧ أيام'], ['month', 'هذا الشهر'], ['30d', 'آخر ٣٠ يوم'], ['last', 'الشهر الماضي']];
  async function usePeriod(p, onPick) { if (API.ensure) { try { if (await API.ensure(p.from, () => toast('جاري تحميل الفترة…'))) toast('اكتمل التحميل'); } catch (e) { return toast(e.userMessage || e.message, true); } } onPick(p); }
  function periodChips(cur, onPick) {
    const id = 'p' + Math.random().toString(36).slice(2, 7);
    setTimeout(() => $$('#' + id + ' .chip').forEach(b => b.onclick = () => {
      if (b.dataset.k !== 'custom') return usePeriod(periodOf(b.dataset.k), onPick);
      const d = modal('<h2>فترة مخصصة</h2><div class="grid g2"><label class="f">من<input id="pf" type="date" value="' + cur.from + '" max="' + today() + '"></label><label class="f">إلى<input id="pt" type="date" value="' + cur.to + '" max="' + today() + '"></label></div><div class="row end"><button class="btn" data-close>إلغاء</button><button class="btn pri" id="ok">عرض</button></div>');
      $('#ok', d.el).onclick = () => { const f = $('#pf', d.el).value, t = $('#pt', d.el).value; if (!f || !t || f > t) return toast('تاريخ البداية لازم قبل النهاية', true); d.close(); usePeriod({ key: 'custom', from: f, to: t }, onPick); };
    }));
    return '<div class="chips" id="' + id + '">' + PERIODS.map(([k, l]) => '<button class="chip' + (cur.key === k ? ' on' : '') + '" data-k="' + k + '">' + l + '</button>').join('') + '<button class="chip' + (cur.key === 'custom' ? ' on' : '') + '" data-k="custom">' + (cur.key === 'custom' ? '<span class="num">' + cur.from + '</span> إلى <span class="num">' + cur.to + '</span>' : 'فترة مخصصة') + '</button></div>';
  }
  function branchSelect(id, cur, withAll) {
    const bs = visibleBranches();
    return '<select id="' + id + '">' + (withAll && bs.length > 1 ? '<option value="">كل الفروع</option>' : '') + bs.map(b => '<option value="' + b.id + '"' + (b.id === cur ? ' selected' : '') + '>' + esc(b.name) + '</option>').join('') + '</select>';
  }

  // ---------- رسائل ونوافذ ----------
  function toast(msg, bad) {
    $$('.toast').forEach(x => x.remove());
    const t = document.createElement('div'); t.className = 'toast' + (bad ? ' bad' : ''); t.setAttribute('role', 'status'); t.textContent = msg;
    document.body.appendChild(t); setTimeout(() => t.remove(), bad ? 4500 : 3200); return t;
  }
  function modal(html, opts = {}) {
    const m = document.createElement('div'); m.className = 'modal';
    m.innerHTML = '<div class="dlg' + (opts.wide ? ' wide' : '') + '" role="dialog" aria-modal="true">' + html + '</div>';
    document.body.appendChild(m);
    const close = () => { m.remove(); document.removeEventListener('keydown', onKey); };
    const onKey = e => { if (e.key === 'Escape' && $$('.modal').pop() === m) close(); };
    document.addEventListener('keydown', onKey);
    let down = null; m.addEventListener('pointerdown', e => { down = e.target; }); m.addEventListener('click', e => { if (e.target === m && down === m && !opts.sticky) close(); });
    $$('[data-close]', m).forEach(b => b.onclick = close);
    const f = $('input,select,textarea', m); if (f && !opts.noFocus) setTimeout(() => f.focus(), 30);
    return { el: m, close };
  }
  const busy = {};
  async function run(name, ...args) {
    // ضغطة مزدوجة على الحفظ ما تسجل العملية مرتين
    if (busy[name]) throw new Error('busy');
    busy[name] = true; document.body.classList.add('busy');
    try { const r = await API.call(name, ...args); return r; }
    catch (e) { toast(e.userMessage || e.message || 'صار خطأ', true); throw e; }
    finally { busy[name] = false; document.body.classList.toggle('busy', Object.values(busy).some(Boolean)); }
  }
  const head = (title, sub, actions) => '<div class="top"><div class="row"><button class="btn menu-btn" id="menuBtn" aria-label="القائمة">' + icon('menu') + '</button><div><h1>' + title + '</h1>' + (sub ? '<div class="mute small">' + sub + '</div>' : '') + '</div></div><div class="row">' + (actions || '') + '</div></div>';
  const bars = (rows, cls) => { const max = Math.max(1, ...rows.map(r => r[1])); return rows.length ? '<div class="bars">' + rows.map(r => '<div class="bar ' + (cls || '') + '"><span>' + esc(r[0]) + '</span><span class="t"><i style="width:' + (r[1] / max * 100).toFixed(1) + '%"></i></span><b class="num">' + (r[2] != null ? r[2] : money(r[1])) + '</b></div>').join('') + '</div>' : '<div class="empty">ما فيه بيانات في هذي الفترة</div>'; };
  const table = (headers, rows, opts = {}) => rows.length ? '<div class="scroll"><table class="' + (opts.stack ? 'stk' : '') + '"><thead><tr>' + headers.map(h => '<th>' + h + '</th>').join('') + '</tr></thead><tbody>' + rows.join('') + '</tbody>' + (opts.foot || '') + '</table></div>' : '<div class="empty">' + (opts.empty || 'لا توجد بيانات') + '</div>';
  const tr = (cells, attrs, heads) => '<tr ' + (attrs || '') + '>' + cells.map((c, i) => '<td' + (heads ? ' data-l="' + esc(heads[i]) + '"' : '') + '>' + c + '</td>').join('') + '</tr>';

  // ---------- الدخول ----------
  function loginView() {
    const root = $('#root');
document.body.className = ''; const art = '<div class="art"><span class="wordmark" role="img" aria-label="كسوة قماش"></span></div>';
    if (API.live) {
      root.innerHTML = '<div class="login">' + art + '<div class="pick"><h1>تسجيل الدخول</h1><form id="lf" class="stack" style="max-width:380px"><label class="f">الإيميل<input id="le" type="email" autocomplete="username" required></label><label class="f">كلمة المرور<input id="lp" type="password" autocomplete="current-password" required></label><button class="btn pri" id="lb">دخول</button></form><div class="row small"><button class="btn sm ghost" id="own" style="padding-inline:0">تفعيل حساب المالك</button><a href="?demo">تجربة ببيانات وهمية</a></div><p class="mute small">نسيت كلمة المرور؟ المالك يعطيك كلمة جديدة من شاشة الموظفين.</p></div></div>';
      $('#lf').onsubmit = async e => { e.preventDefault(); const b = $('#lb'); b.disabled = true; b.textContent = 'جاري الدخول…'; try { await API.signIn($('#le').value.trim(), $('#lp').value); start(); } catch (x) { toast(x.message, true); b.disabled = false; b.textContent = 'دخول'; } };
      $('#own').onclick = ownerDialog;
      return;
    }
    const groups = ['admin', 'accountant', 'warehouse', 'branch_manager', 'cashier', 'salesperson'];
    root.innerHTML = '<div class="login demo">' + art + '<div class="pick"><div class="demo-bar">نسخة معاينة: البيانات والأسماء تجريبية ومحفوظة في متصفحك فقط. في النسخة الحقيقية كل موظف يدخل بإيميله وكلمة مروره.</div><h2>اختر حساب للتجربة</h2><p class="mute small" style="margin:0">كل حساب يشوف الشاشات المسموحة له فقط حسب صلاحيته وفرعه.</p>' +
      groups.map(g => '<div><h3 style="margin-bottom:8px">' + ROLE[g] + '</h3><div class="ulist">' + API.users().filter(u => u.role === g).map(u => '<button class="ubtn" data-u="' + esc(u.id) + '"><b>' + esc(u.full_name) + '</b><span>' + esc(u.branch_id ? branchName(u.branch_id) : 'كل الفروع') + '</span></button>').join('') + '</div></div>').join('') + '</div></div>';
    $$('.ubtn').forEach(b => b.onclick = async () => { await API.signIn(b.dataset.u); start(); });
  }

  function ownerDialog() {
    const d = modal('<h2>تفعيل حساب المالك</h2><p class="mute small">يشتغل مرة وحدة برمز التفعيل، وأنت تختار كلمة المرور.</p><label class="f">الإيميل<input id="oe" type="email" autocomplete="username"></label><label class="f">رمز التفعيل<input id="ok1" autocomplete="off" dir="ltr"></label><label class="f">اسمك<input id="on"></label><label class="f">كلمة المرور الجديدة (٨ خانات أو أكثر)<input id="op" type="password" autocomplete="new-password"></label><label class="f">أعد كتابة كلمة المرور<input id="op2" type="password" autocomplete="new-password"></label><div class="row end"><button class="btn" data-close>إلغاء</button><button class="btn pri" id="ok">تفعيل</button></div>');
    $('#ok', d.el).onclick = async () => {
      const v = id => $('#' + id, d.el).value; if (v('op') !== v('op2')) return toast('كلمتا المرور غير متطابقتين', true);
      $('#ok', d.el).disabled = true;
      try { await API.setupOwner({ email: v('oe').trim(), code: v('ok1').trim(), full_name: v('on').trim(), password: v('op') }); await API.signIn(v('oe').trim(), v('op')); d.close(); start(); toast('تفعّل حساب المالك'); }
      catch (x) { toast(x.userMessage || x.message, true); $('#ok', d.el).disabled = false; }
    };
  }
  function passwordDialog() {
    const d = modal('<h2>تغيير كلمة المرور</h2><label class="f">كلمة المرور الجديدة (٨ خانات أو أكثر)<input id="np" type="password" autocomplete="new-password"></label><label class="f">أعد كتابتها<input id="np2" type="password" autocomplete="new-password"></label><div class="row end"><button class="btn" data-close>إلغاء</button><button class="btn pri" id="ok">حفظ</button></div>');
    $('#ok', d.el).onclick = async () => {
      const a = $('#np', d.el).value; if (a.length < 8) return toast('كلمة المرور لازم ٨ خانات على الأقل', true); if (a !== $('#np2', d.el).value) return toast('كلمتا المرور غير متطابقتين', true);
      try { await API.changePassword(a); d.close(); toast('تغيرت كلمة المرور'); } catch (x) { toast(x.userMessage || x.message, true); }
    };
  }

  // ---------- الإطار والتنقل ----------
  function allowed() { return NAV.filter(n => n[2].includes(me().role)); }
  function shell() {
    const root = $('#root');
let g = null;
    root.innerHTML = '<div class="app"><aside class="side" id="side"><a href="#' + allowed()[0][0] + '" aria-label="الرئيسية"><span class="wordmark"></span></a><nav class="nav" id="nav">' +
      allowed().map(n => { const t = n[3] && n[3] !== g ? '<span class="gt">' + n[3] + '</span>' : ''; g = n[3]; return t + '<a href="#' + n[0] + '" data-v="' + n[0] + '"' + (n[0] === 'pos' ? ' class="sell"' : '') + '>' + icon(n[0]) + '<span>' + n[1] + '</span></a>'; }).join('') + '</nav><div class="who"><div><b>' + esc(me().full_name) + '</b>' + ROLE[me().role] + '، ' + esc(me().branch_id ? branchName(me().branch_id) : 'كل الفروع') + '</div><div class="row"><button class="btn sm" id="out">' + (API.live ? 'تسجيل الخروج' : 'تبديل المستخدم') + '</button>' + (API.live ? '<button class="btn sm ghost" id="chp">كلمة المرور</button>' : '') + '</div></div></aside><main class="main" id="main"></main></div>';
    $('#out').onclick = async () => { await API.signOut(); location.hash = ''; loginView(); };
    const cp = $('#chp'); if (cp) cp.onclick = passwordDialog;
  }
  const drawer = on => $('#side').classList.toggle('open', on);
  document.addEventListener('click', e => { const sd = $('#side'); if (sd && sd.classList.contains('open') && !e.target.closest('#side,#menuBtn,#posMenu')) sd.classList.remove('open'); });
  function go() {
    const list = allowed(); const want = (location.hash || '').slice(1);
    const home = list.find(n => n[0] === (me().role === 'cashier' ? 'pos' : 'dash')) || list[0]; const v = list.find(n => n[0] === want) ? want : home[0];
    App.view = v; document.body.classList.toggle('posmode', v === 'pos');
    $$('#nav a').forEach(a => a.classList.toggle('on', a.dataset.v === v)); const na = $('#nav a.on'); if (na) na.scrollIntoView({ block: 'nearest' });
    $('#side').classList.remove('open');
    render();
  }
  async function render() {
    const main = $('#main'); if (!main) return;
    const sy = window.scrollY;
    try { main.innerHTML = (API.live || App.view === 'pos' ? '' : '<div class="demo-bar">نسخة تجربة ببيانات وهمية. ' + (window.KISWA_CONFIG.supabaseUrl ? '<a href="./">الدخول للنظام الحقيقي</a> ' : '') + '<button class="btn sm" id="rst">إرجاع البيانات للبداية</button></div>') + Views[App.view](); }
    catch (e) { console.error(e); main.innerHTML = '<div class="card bad">صار خطأ في عرض الصفحة: ' + esc(e.message) + '</div>'; }
    const mb = $('#menuBtn'); if (mb) mb.onclick = () => drawer();
    const rb = $('#rst'); if (rb) rb.onclick = async () => { await API.reset(); toast('رجعت البيانات التجريبية للبداية'); const id = me().id; await API.signIn(id); render(); };
    $$('[data-csv]', main).forEach(b => b.onclick = () => { const t = $$('table', main); if (!t.length) return toast('ما فيه بيانات للتصدير', true); csv(b.dataset.csv, t.flatMap(x => $$('tr', x).map(r => $$('th,td', r).map(plain)).concat([[]]))); });
    if (Views[App.view + '_bind']) Views[App.view + '_bind'](main);
    if (App.keepScroll) { window.scrollTo(0, sy); App.keepScroll = false; }
  }
  async function start() {
    if (!me()) return loginView();
    App.ui = Object.assign(App.ui, { posBranch: null, posQ: '', posCat: '' });
    if (window.K.resetCart) K.resetCart();
    shell(); go();
  }
  // تحديث تلقائي: يسحب عمليات الأجهزة الثانية، ويعيد الرسم فقط إذا المستخدم ما يكتب ولا فاتح نافذة
  async function autoRefresh() {
    if (!API.live || !me() || document.hidden || !$('#main')) return;
    let ch = false; try { ch = await API.refresh(); } catch (e) { return; }
    if (me() && !me().active) { await API.signOut(); loginView(); return toast('تم إيقاف حسابك، راجع المالك', true); }
    const a = document.activeElement; const typing = a && /^(INPUT|SELECT|TEXTAREA)$/.test(a.tagName);
    if (ch && App.view === 'pos') return K.posSync();
    if (ch && !typing && !$('.modal') && App.view !== 'settings') { App.keepScroll = true; render(); }
  }
  setInterval(autoRefresh, 45000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) autoRefresh(); });
  window.addEventListener('hashchange', () => { if (me() && $('#main')) go(); });

  const Views = {};
  window.K = { $, $$, esc, r2, money, sar, qtyf, dt, dshort, localDay, today, ROLE, PAY, App, st, me, isGlobal, can, branchName, whName, staffName, prod, visibleBranches, seesBranch, visibleWarehouses, inPeriod, periodOf, periodChips, branchSelect, toast, modal, run, head, bars, table, tr, icon, digits, opt, payMethods, payName, swatch, beep, csv, exportBtn, drawer, render, Views };

  document.addEventListener('DOMContentLoaded', async () => {
    API.onSignedOut = () => { $$('.modal').forEach(m => m.remove()); loginView(); };
    try { await API.init(); } catch (e) { toast('تعذر الاتصال: ' + e.message, true); }
    start();
  });
})();
