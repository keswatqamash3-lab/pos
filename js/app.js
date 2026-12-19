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
    mine: '<path d="M12 12a4 4 0 100-8 4 4 0 000 8zM4 21a8 8 0 0116 0"/>',
  };
  const icon = k => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + (I[k] || '') + '</svg>';
  const NAV = [
    ['dash', 'لوحة التحكم', ['admin', 'accountant', 'branch_manager']],
    ['pos', 'نقطة البيع', ['admin', 'branch_manager', 'cashier']],
    ['shifts', 'الصناديق', ['admin', 'accountant', 'branch_manager', 'cashier']],
    ['invoices', 'الفواتير', ['admin', 'accountant', 'branch_manager', 'cashier', 'salesperson']],
    ['stock', 'المخزون', ['admin', 'accountant', 'branch_manager', 'warehouse']],
    ['transfers', 'التحويلات', ['admin', 'branch_manager', 'warehouse']],
    ['purchases', 'المشتريات والموردون', ['admin', 'accountant', 'branch_manager', 'warehouse']],
    ['expenses', 'المصروفات', ['admin', 'accountant', 'branch_manager', 'cashier']],
    ['staff', 'الموظفون والعمولات', ['admin', 'accountant', 'branch_manager']],
    ['mine', 'مبيعاتي وعمولتي', ['salesperson']],
    ['reports', 'التقارير', ['admin', 'accountant', 'branch_manager']],
    ['accounting', 'المحاسبة', ['admin', 'accountant']],
    ['settings', 'الإعدادات', ['admin']],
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
  // حسب الفترة
  function inPeriod(d, p) { const k = localDay(d); return k >= p.from && k <= p.to; }
  function periodOf(key) {
    const t = new Date(); const f = new Date();
    if (key === 'today') { } else if (key === 'yesterday') { f.setDate(f.getDate() - 1); t.setDate(t.getDate() - 1); }
    else if (key === '7d') f.setDate(f.getDate() - 6);
    else if (key === 'month') f.setDate(1);
    else if (key === '30d') f.setDate(f.getDate() - 29);
    return { key, from: localDay(f), to: localDay(t) };
  }
  const PERIODS = [['today', 'اليوم'], ['yesterday', 'أمس'], ['7d', 'آخر ٧ أيام'], ['month', 'هذا الشهر'], ['30d', 'آخر ٣٠ يوم']];
  function periodChips(cur, onPick) {
    const id = 'p' + Math.random().toString(36).slice(2, 7);
    setTimeout(() => $$('#' + id + ' .chip').forEach(b => b.onclick = () => onPick(periodOf(b.dataset.k))));
    return '<div class="chips" id="' + id + '">' + PERIODS.map(([k, l]) => '<button class="chip' + (cur.key === k ? ' on' : '') + '" data-k="' + k + '">' + l + '</button>').join('') + '</div>';
  }
  function branchSelect(id, cur, withAll) {
    const bs = visibleBranches();
    return '<select id="' + id + '">' + (withAll && bs.length > 1 ? '<option value="">كل الفروع</option>' : '') + bs.map(b => '<option value="' + b.id + '"' + (b.id === cur ? ' selected' : '') + '>' + esc(b.name) + '</option>').join('') + '</select>';
  }

  // ---------- رسائل ونوافذ ----------
  function toast(msg, bad) {
    $$('.toast').forEach(x => x.remove());
    const t = document.createElement('div'); t.className = 'toast' + (bad ? ' bad' : ''); t.setAttribute('role', 'status'); t.textContent = msg;
    document.body.appendChild(t); setTimeout(() => t.remove(), bad ? 4500 : 2600);
  }
  function modal(html, opts = {}) {
    const m = document.createElement('div'); m.className = 'modal';
    m.innerHTML = '<div class="dlg' + (opts.wide ? ' wide' : '') + '" role="dialog" aria-modal="true">' + html + '</div>';
    document.body.appendChild(m);
    const close = () => { m.remove(); document.removeEventListener('keydown', onKey); };
    const onKey = e => { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', onKey);
    m.addEventListener('click', e => { if (e.target === m) close(); });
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
  const head = (title, sub, actions) => '<div class="top"><div class="row"><button class="btn menu-btn" id="menuBtn" aria-label="القائمة">☰</button><div><h1>' + title + '</h1>' + (sub ? '<div class="mute small">' + sub + '</div>' : '') + '</div></div><div class="row">' + (actions || '') + '</div></div>';
  const bars = (rows, cls) => { const max = Math.max(1, ...rows.map(r => r[1])); return rows.length ? '<div class="bars">' + rows.map(r => '<div class="bar ' + (cls || '') + '"><span>' + esc(r[0]) + '</span><span class="t"><i style="width:' + (r[1] / max * 100).toFixed(1) + '%"></i></span><b class="num">' + (r[2] != null ? r[2] : money(r[1])) + '</b></div>').join('') + '</div>' : '<div class="empty">ما فيه بيانات في هذي الفترة</div>'; };
  const table = (headers, rows, opts = {}) => rows.length ? '<div class="scroll"><table class="' + (opts.stack ? 'stk' : '') + '"><thead><tr>' + headers.map(h => '<th>' + h + '</th>').join('') + '</tr></thead><tbody>' + rows.join('') + '</tbody>' + (opts.foot || '') + '</table></div>' : '<div class="empty">' + (opts.empty || 'لا توجد بيانات') + '</div>';
  const tr = (cells, attrs, heads) => '<tr ' + (attrs || '') + '>' + cells.map((c, i) => '<td' + (heads ? ' data-l="' + esc(heads[i]) + '"' : '') + '>' + c + '</td>').join('') + '</tr>';

  // ---------- الفاتورة الضريبية المبسطة ----------
  function receiptHTML(sale) {
    const s = st().settings; const br = st().branches.find(b => b.id === sale.branch_id) || {};
    const items = st().sale_items.filter(i => i.sale_id === sale.id);
    const pays = st().sale_payments.filter(p => p.sale_id === sale.id);
    const orig = sale.original_sale_id ? st().sales.find(x => x.id === sale.original_sale_id) : null;
    const cn = sale.kind === 'credit_note';
    return '<div class="receipt" id="rcpt"><h3>' + esc(s.company_name) + '</h3><div class="c">' + esc(br.name || '') + '<br>' + esc(br.address || s.address || '') + '</div>' +
      '<div class="c"><b>' + (cn ? 'إشعار دائن (مرتجع)' : 'فاتورة ضريبية مبسطة') + '</b><br><span dir="ltr">Simplified Tax Invoice' + (cn ? ' – Credit Note' : '') + '</span></div><hr>' +
      '<div class="kv"><span>رقم الفاتورة</span><b dir="ltr">' + esc(sale.no) + '</b><span>التاريخ</span><span>' + dt(sale.at) + '</span><span>الرقم الضريبي</span><span dir="ltr">' + esc(s.vat_number) + '</span><span>السجل التجاري</span><span dir="ltr">' + esc(s.cr_number) + '</span>' +
      (orig ? '<span>عن الفاتورة</span><span dir="ltr">' + esc(orig.no) + '</span>' : '') +
      '<span>الكاشير</span><span>' + esc(staffName(sale.cashier_id)) + '</span>' + (sale.salesperson_id ? '<span>البائع</span><span>' + esc(staffName(sale.salesperson_id)) + '</span>' : '') +
      (sale.customer_name ? '<span>العميل</span><span>' + esc(sale.customer_name) + '</span>' : '') + '</div><hr>' +
      '<table><thead><tr><th>الصنف</th><th>الكمية</th><th>السعر</th><th>الإجمالي</th></tr></thead><tbody>' +
      items.map(i => '<tr><td>' + esc(i.name) + (+i.discount ? '<br><span style="color:#777">خصم ' + money(i.discount) + '</span>' : '') + '</td><td class="num">' + qtyf(i.qty) + '</td><td class="num">' + money(i.unit_price) + '</td><td class="num">' + money(i.line_total) + '</td></tr>').join('') +
      '</tbody></table><hr><div class="kv"><span>الإجمالي قبل الضريبة</span><b class="num">' + money(sale.subtotal) + '</b><span>ضريبة القيمة المضافة 15٪</span><b class="num">' + money(sale.vat) + '</b>' +
      (+sale.discount ? '<span>إجمالي الخصم</span><span class="num">' + money(sale.discount) + '</span>' : '') +
      '<span style="font-size:15px"><b>الإجمالي شامل الضريبة</b></span><b class="num" style="font-size:15px">' + money(sale.total) + '</b></div><hr>' +
      '<div class="kv">' + pays.map(p => '<span>' + (cn ? 'مسترد ' : '') + PAY[p.method] + '</span><span class="num">' + money(p.amount) + '</span>').join('') + (+sale.change_due ? '<span>الباقي للعميل</span><span class="num">' + money(sale.change_due) + '</span>' : '') + '</div>' +
      '<div class="qr" id="qr"></div><div class="c" style="font-size:11px;color:#555">' + esc(s.invoice_footer || '') + '</div>' +
      '<div class="c" style="font-size:10px;color:#888;margin-top:6px" dir="ltr">ICV ' + sale.icv + ' · ' + esc(String(sale.hash || '').slice(0, 16)) + '…</div></div>';
  }
  const makeQR = (el, text) => { try { new QRCode(el, { text, width: 260, height: 260, correctLevel: text.length > 200 ? QRCode.CorrectLevel.L : QRCode.CorrectLevel.M }); } catch (e) { el.textContent = 'QR'; } };
  const zatcaDevice = bid => (st().zatca_devices || []).find(d => d.branch_id === bid && d.status === 'active' && d.env === 'production');
  function showReceipt(sale, extra) {
    const dev = zatcaDevice(sale.branch_id); const unsigned = dev && sale.zatca_status === 'not_sent' && Date.parse(sale.at) >= Date.parse(dev.activated_at);
    const m = modal('<div class="row between no-print"><h2>' + (sale.kind === 'credit_note' ? 'إشعار دائن' : 'الفاتورة') + ' ' + esc(sale.no) + '</h2><button class="btn sm" data-close>إغلاق</button></div>' + receiptHTML(sale) +
      (unsigned ? '<div class="demo-bar no-print">الفاتورة انحفظت، لكن ما اكتمل توقيعها لهيئة الزكاة. <button class="btn sm" id="zre">إعادة المحاولة</button></div>' : '') + '<div class="row end no-print"><button class="btn" id="prt">طباعة</button>' + (extra || '') + '</div><p class="mute small no-print">' + (dev && !unsigned && sale.zatca_status !== 'not_sent' ? 'موقّعة لهيئة الزكاة (المرحلة الثانية).' : 'رمز QR بصيغة المرحلة الأولى لهيئة الزكاة.') + '</p>', { noFocus: true });
    makeQR($('#qr', m.el), sale.qr);
    const zr = $('#zre', m.el); if (zr) zr.onclick = async () => { zr.disabled = true; const s = await run('zatca_sign', sale.id).catch(() => null); if (s && s.zatca_status !== 'not_sent') { m.close(); showReceipt(s, extra); } else { zr.disabled = false; toast('ما اكتمل التوقيع، حاول بعد شوي', true); } };
    $('#prt', m.el).onclick = () => { try { window.print(); } catch (e) { toast('الطباعة غير متاحة في صفحة المعاينة، تشتغل في النسخة المستضافة', true); } };
    return m;
  }

  // ---------- الدخول ----------
  function weave() {
    let s = '<svg class="weave" viewBox="0 0 600 260" preserveAspectRatio="none" aria-hidden="true">';
    for (let i = 0; i < 14; i++) s += '<path d="M0 ' + (20 + i * 18) + ' C150 ' + (i * 18) + ',300 ' + (60 + i * 18) + ',600 ' + (10 + i * 18) + '" stroke="' + (i % 3 ? '#c99a3b' : '#f4efe2') + '" stroke-opacity="' + (0.15 + (i % 4) * 0.12) + '" stroke-width="' + (i % 3 ? 2 : 5) + '" fill="none"/>';
    return s + '</svg>';
  }
  function loginView() {
    const root = $('#root');
    const art = '<div class="art"><div class="logo" style="border:0"><div class="mark">ك</div><div><b>كسوة قماش</b><br><span>نظام الفروع والمحاسبة</span></div></div><div><h1>كاشير ومخزون ومحاسبة<br>لكل الفروع في مكان واحد</h1><p>نقاط البيع، فتح وإقفال الصناديق، المستودعات، المشتريات، المصروفات، عمولات البائعين، والقيود المحاسبية تلقائياً.</p></div>' + weave() + '</div>';
    if (API.live) {
      root.innerHTML = '<div class="login">' + art + '<div class="pick"><h2>تسجيل الدخول</h2><form id="lf" class="stack" style="max-width:380px"><label class="f">الإيميل<input id="le" type="email" autocomplete="username" required></label><label class="f">كلمة المرور<input id="lp" type="password" autocomplete="current-password" required></label><button class="btn pri" id="lb">دخول</button></form><div class="row small"><button class="btn sm" id="own">تفعيل حساب المالك أول مرة</button><a href="?demo">تجربة النظام ببيانات وهمية</a></div><p class="mute small">نسيت كلمة المرور؟ المالك يعطيك كلمة جديدة من شاشة الموظفين.</p></div></div>';
      $('#lf').onsubmit = async e => { e.preventDefault(); const b = $('#lb'); b.disabled = true; b.textContent = 'جاري الدخول…'; try { await API.signIn($('#le').value.trim(), $('#lp').value); start(); } catch (x) { toast(x.message, true); b.disabled = false; b.textContent = 'دخول'; } };
      $('#own').onclick = ownerDialog;
      return;
    }
    const groups = ['admin', 'accountant', 'warehouse', 'branch_manager', 'cashier', 'salesperson'];
    root.innerHTML = '<div class="login">' + art + '<div class="pick"><div class="demo-bar">نسخة معاينة: البيانات والأسماء تجريبية ومحفوظة في متصفحك فقط. في النسخة الحقيقية كل موظف يدخل بإيميله وكلمة مروره.</div><h2>اختر حساب للتجربة</h2><p class="mute small" style="margin:0">كل حساب يشوف الشاشات المسموحة له فقط حسب صلاحيته وفرعه.</p>' +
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
    root.innerHTML = '<div class="app"><aside class="side" id="side"><div class="logo"><div class="mark">ك</div><div><b>كسوة قماش</b><br><span>' + (API.live ? 'النظام' : 'نسخة معاينة') + '</span></div></div><nav class="nav" id="nav">' +
      allowed().map(n => '<a href="#' + n[0] + '" data-v="' + n[0] + '">' + icon(n[0]) + '<span>' + n[1] + '</span></a>').join('') + '</nav><div class="who"><b>' + esc(me().full_name) + '</b>' + ROLE[me().role] + ' · ' + esc(me().branch_id ? branchName(me().branch_id) : 'كل الفروع') + '<br><button class="btn sm" id="out" style="background:#fff;color:#0f3b33">' + (API.live ? 'تسجيل الخروج' : 'تبديل المستخدم') + '</button>' + (API.live ? ' <button class="btn sm" id="chp" style="background:transparent;color:#fff">كلمة المرور</button>' : '') + '</div></aside><main class="main" id="main"></main></div>';
    $('#out').onclick = async () => { await API.signOut(); location.hash = ''; loginView(); };
    const cp = $('#chp'); if (cp) cp.onclick = passwordDialog;
  }
  function go() {
    const list = allowed(); const want = (location.hash || '').slice(1);
    const v = list.find(n => n[0] === want) ? want : list[0][0];
    App.view = v;
    $$('#nav a').forEach(a => a.classList.toggle('on', a.dataset.v === v));
    $('#side').classList.remove('open');
    render();
  }
  async function render() {
    const main = $('#main'); if (!main) return;
    const sy = window.scrollY;
    try { main.innerHTML = (API.live ? '' : '<div class="demo-bar">معاينة ببيانات تجريبية: جرّب براحتك، ما يوصل شي للهيئة ولا للبنك. ' + (window.KISWA_CONFIG.supabaseUrl ? '<a href="./">الدخول للنظام الحقيقي</a> ' : '') + '<button class="btn sm" id="rst">إرجاع البيانات للبداية</button></div>') + Views[App.view](); }
    catch (e) { console.error(e); main.innerHTML = '<div class="card bad">صار خطأ في عرض الصفحة: ' + esc(e.message) + '</div>'; }
    const mb = $('#menuBtn'); if (mb) mb.onclick = () => $('#side').classList.toggle('open');
    const rb = $('#rst'); if (rb) rb.onclick = async () => { await API.reset(); toast('رجعت البيانات التجريبية للبداية'); const id = me().id; await API.signIn(id); render(); };
    if (Views[App.view + '_bind']) Views[App.view + '_bind'](main);
    if (App.keepScroll) { window.scrollTo(0, sy); App.keepScroll = false; }
  }
  async function start() {
    if (!me()) return loginView();
    App.ui = Object.assign(App.ui, { cart: null, posBranch: null });
    shell(); go();
  }
  // تحديث تلقائي: يسحب عمليات الأجهزة الثانية، ويعيد الرسم فقط إذا المستخدم ما يكتب ولا فاتح نافذة
  async function autoRefresh() {
    if (!API.live || !me() || document.hidden || !$('#main')) return;
    let ch = false; try { ch = await API.refresh(); } catch (e) { return; }
    if (me() && !me().active) { await API.signOut(); loginView(); return toast('تم إيقاف حسابك، راجع المالك', true); }
    const a = document.activeElement; const typing = a && /^(INPUT|SELECT|TEXTAREA)$/.test(a.tagName);
    if (ch && !typing && !$('.modal') && App.view !== 'settings') { App.keepScroll = true; render(); }
  }
  setInterval(autoRefresh, 45000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) autoRefresh(); });
  window.addEventListener('hashchange', () => { if (me() && $('#main')) go(); });

  const Views = {};
  window.K = { $, $$, esc, r2, money, sar, qtyf, dt, dshort, localDay, today, ROLE, PAY, App, st, me, isGlobal, can, branchName, whName, staffName, prod, visibleBranches, seesBranch, visibleWarehouses, inPeriod, periodOf, periodChips, branchSelect, toast, modal, run, head, bars, table, tr, receiptHTML, makeQR, showReceipt, render, Views };

  document.addEventListener('DOMContentLoaded', async () => {
    API.onSignedOut = () => { $$('.modal').forEach(m => m.remove()); loginView(); };
    try { await API.init(); } catch (e) { toast('تعذر الاتصال: ' + e.message, true); }
    start();
  });
})();
