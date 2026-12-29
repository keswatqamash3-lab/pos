// مبيعات الواتساب: كل بائع يسجل طلباته (اللي ينباع على الواتساب ويندفع بالتحويل أو رابط الدفع)،
// وترتيب الفريق وعمولاته، واستيراد طلبات البرنامج القديم «تقارير مبيعات الواتساب»
(function () {
  'use strict';
  const { $, $$, esc, r2, money, digits, st, me, can, toast, modal, run, icon, App, Views } = K, ui = App.ui;
  const ask = (name, ...a) => API.live ? API.ask(name, ...a) : Promise.resolve().then(() => DemoEngine.call(name, ...a)).catch(e => { throw { userMessage: e.userMessage || e.message }; });
  const redraw = () => { if (!$('.modal')) { App.keepScroll = true; K.render(); } };
  const num = v => +digits(String(v == null ? '' : v)).replace(/[^\d.]/g, '') || 0, n = v => '<span class="num">' + v + '</span>', big = v => Math.round(+v || 0).toLocaleString('en-US');
  const ST = { new: 'جديد', processing: 'جاري التنفيذ', shipped: 'تم الشحن', done: 'مكتمل', returned: 'مرتجع', cancelled: 'ملغي', unknown: 'غير موضح' };
  const PM = { transfer: 'التحويل', tamara: 'تمارا', tabby: 'تابي', applepay: 'أبل باي', mada: 'مدى', visa: 'فيزا', link: 'رابط دفع', cash: 'نقد' };
  const PS = { paid: 'تم الدفع', unpaid: 'غير مدفوع', partial: 'دفع جزئي', unknown: 'غير موضح' };
  const off = o => o.status === 'returned' || o.status === 'cancelled';
  const boss = () => can('admin', 'accountant');
  const rate = () => +(((st().settings || {}).options || {}).wa_rate ?? 1);
  const waLink = p => { let d = digits(String(p || '')).replace(/\D/g, ''); if (/^05\d{8}$/.test(d)) d = '966' + d.slice(1); else if (/^5\d{8}$/.test(d)) d = '966' + d; return d.length >= 9 ? 'https://wa.me/' + d.replace(/^00/, '') : ''; };
  const who = o => { const s = o.seller_id && st().staff.find(x => x.id === o.seller_id); return s ? s.full_name : o.seller_name || 'بدون بائع'; };

  // ---------- تحميل الفترة ----------
  const C = { key: '', list: null, team: null, err: '', busy: false };
  const per = () => ui.waP || (ui.waP = K.periodOf('month'));
  async function load(force) {
    const p = per(), key = p.from + '|' + p.to + '|' + ((me() || {}).id || '');
    if (C.busy || (!force && C.key === key && C.list)) return;
    C.busy = true;
    try { const [l, t] = await Promise.all([ask('wa_list', p.from, p.to), ask('wa_team', p.from, p.to)]); C.list = Array.isArray(l) ? l : []; C.team = Array.isArray(t) ? t : []; C.key = key; C.err = ''; }
    catch (e) { C.err = e.userMessage || e.message || 'تعذر التحميل'; }
    finally { C.busy = false; }
    if (App.view === 'wa') redraw();
  }

  // ---------- الصفحة ----------
  Views.wa = () => {
    const p = per(), key = p.from + '|' + p.to + '|' + ((me() || {}).id || '');
    if (C.key !== key) { C.list = null; load(); }
    const head = K.head('مبيعات الواتساب', boss() ? 'طلبات فريق الواتساب وعمولاتهم' : 'طلباتك وترتيبك بين الفريق',
      (can('admin') ? '<button class="btn" id="waImp">' + icon('up') + 'استيراد من البرنامج القديم</button>' : '') + '<button class="btn" id="waX">' + icon('down') + 'تصدير إكسل</button><button class="btn pri" id="waAdd">' + icon('plus') + 'طلب جديد</button>');
    const pc = K.periodChips(p, np => { ui.waP = np; ui.waN = 0; K.render(); }, 1);
    if (!C.list) return head + pc + (C.err ? '<div class="card bad">' + esc(C.err) + '</div>' : '<div class="card"><div class="empty">جاري التحميل…</div></div>');
    const L = C.list, ok = L.filter(o => !off(o)), tot = ok.reduce((a, o) => a + +o.amount, 0), cnt = ok.length;
    // بطاقات فوق
    const byPm = {}; ok.forEach(o => { const k = o.pay_method || 'none'; (byPm[k] = byPm[k] || [0, 0])[0] += +o.amount; byPm[k][1]++; });
    const tiles = '<section class="wxs">' +
      '<div class="wxk hero"><span class="wxki">' + icon('wa') + '</span><small>المبيعات</small><b class="num">' + big(tot) + ' <i>ر.س</i></b><em>بعد استبعاد الملغي والمرتجع</em></div>' +
      '<div class="wxk"><span class="wxki">' + icon('invoices') + '</span><small>الطلبات</small><b class="num">' + cnt + '</b><em>' + (L.length - cnt ? n(L.length - cnt) + ' ملغي أو مرتجع' : 'كلها محتسبة') + '</em></div>' +
      '<div class="wxk"><span class="wxki">' + icon('reports') + '</span><small>متوسط الطلب</small><b class="num">' + big(cnt ? tot / cnt : 0) + ' <i>ر.س</i></b><em>' + n(new Set(ok.map(o => o.phone || o.customer_name)).size) + ' عميل</em></div>' +
      '<div class="wxk"><span class="wxki">' + icon('percent') + '</span><small>العمولة ' + rate() + '%</small><b class="num">' + money(tot * rate() / 100) + ' <i>ر.س</i></b><em>' + (boss() ? 'للفريق كامل' : 'من مبيعاتك') + '</em></div></section>' +
      (Object.keys(byPm).length ? '<div class="wxpm">' + Object.entries(byPm).sort((a, b) => b[1][0] - a[1][0]).map(([k, v]) => '<span><b>' + (PM[k] || 'غير محددة') + '</b>' + n(big(v[0])) + ' ر.س <small>' + n(v[1]) + ' طلب</small></span>').join('') + '</div>' : '');
    // ترتيب الفريق
    const T = C.team || [], mx = Math.max(1, ...T.map(t => +t.sales)), tt = T.reduce((a, t) => a + +t.sales, 0) || 1;
    const team = T.length ? '<section class="card wxt"><h3>' + icon('leaders') + 'ترتيب الفريق</h3><ol>' + T.map((t, i) => { const s = st().staff.find(x => x.id === t.seller_id) || { full_name: t.seller }; return '<li class="' + (t.seller_id === me().id ? 'me' : '') + '"><span class="wxr num">' + (i + 1) + '</span>' + K.avatar(s) + '<span class="wxtn"><b>' + esc(t.seller) + '</b><small>' + n(t.orders) + ' طلب · ' + Math.round(t.sales * 100 / tt) + '%</small><i class="wxbar"><i style="width:' + Math.max(3, t.sales * 100 / mx) + '%"></i></i></span><span class="wxtv"><b class="num">' + big(t.sales) + '</b><small>عمولة ' + n(money(t.sales * rate() / 100)) + '</small></span></li>'; }).join('') + '</ol></section>' : '';
    // الطلبات
    const q = (ui.waQ || '').trim().toLowerCase(), sf = ui.waS || '', mf = ui.waM || '', tf = ui.waT || '';
    let F = L.filter(o => (!sf || o.seller_id === sf) && (!mf || (o.pay_method || 'none') === mf) && (!tf || (tf === 'off' ? off(o) : o.status === tf)) && (!q || [o.no, o.customer_name, o.phone, o.items, o.note].some(v => String(v || '').toLowerCase().includes(q))));
    const PER = 25, pages = Math.max(1, Math.ceil(F.length / PER)), pg = Math.min(ui.waN || 0, pages - 1), rows = F.slice(pg * PER, pg * PER + PER);
    const sellers = [...new Map(L.filter(o => o.seller_id).map(o => [o.seller_id, who(o)]))];
    const cnts = {}; L.forEach(o => { cnts[o.status] = (cnts[o.status] || 0) + 1; });
    const tabs = [['', 'الكل', L.length]].concat(['shipped', 'done', 'processing', 'new', 'unknown'].filter(k => cnts[k]).map(k => [k, ST[k], cnts[k]])).concat(L.some(off) ? [['off', 'ملغي ومرتجع', L.filter(off).length]] : []);
    const filters = '<div class="wxf"><label class="wxq">' + icon('search') + '<input id="waQ" placeholder="ابحث برقم الطلب أو اسم العميل أو الجوال أو المنتج" value="' + esc(ui.waQ || '') + '" autocomplete="off"></label>' +
      (boss() && sellers.length > 1 ? '<select id="waS"><option value="">كل البائعين</option>' + sellers.map(([id, nm]) => '<option value="' + id + '"' + (sf === id ? ' selected' : '') + '>' + esc(nm) + '</option>').join('') + '</select>' : '') +
      '<select id="waM"><option value="">كل طرق الدفع</option>' + Object.entries(PM).concat([['none', 'غير محددة']]).map(([k, l]) => '<option value="' + k + '"' + (mf === k ? ' selected' : '') + '>' + l + '</option>').join('') + '</select></div>' +
      '<div class="chips wxtabs">' + tabs.map(([k, l, c]) => '<button class="chip' + (tf === k ? ' on' : '') + '" data-wt="' + k + '">' + l + ' ' + n(c) + '</button>').join('') + '</div>';
    const row = o => { const w = waLink(o.phone); return '<tr class="' + (off(o) ? 'wxoff' : '') + '" data-wo="' + o.id + '"><td><button class="lnk num" data-ed="' + o.id + '">' + esc(o.no) + '</button></td><td><b>' + esc(o.customer_name || '—') + '</b>' + (o.country && o.country !== 'السعودية' ? '<small class="mute"> ' + esc(o.country) + '</small>' : '') + '</td><td class="num" dir="ltr">' + esc(o.phone || '') + (w ? ' <a class="wxwa" href="' + w + '" target="_blank" rel="noopener" title="واتساب">' + icon('wa') + '</a>' : '') + '</td><td>' + esc(o.items || '') + '</td><td class="num">' + esc(o.day) + '</td><td class="num"><b>' + money(o.amount) + '</b></td><td>' + esc(who(o)) + '</td><td><span class="wxst s-' + o.status + '">' + ST[o.status] + '</span></td><td>' + (o.pay_method ? PM[o.pay_method] : '<span class="mute">—</span>') + (o.has_receipt ? ' <span title="فيه إيصال">🧾</span>' : '') + '</td></tr>'; };
    const table = rows.length ? '<div class="tbl"><table class="wxtb"><thead><tr><th>رقم الطلب</th><th>العميل</th><th>الجوال</th><th>المنتج</th><th>التاريخ</th><th>المبلغ</th><th>البائع</th><th>الحالة</th><th>الدفع</th></tr></thead><tbody>' + rows.map(row).join('') + '</tbody></table></div>'
      : '<div class="empty">' + (L.length ? 'ما فيه طلب يطابق البحث' : 'ما فيه طلبات في هالفترة') + '</div>';
    const pager = pages > 1 ? '<div class="row between wxpg"><span class="mute small">' + n(pg * PER + 1) + ' إلى ' + n(Math.min(F.length, pg * PER + PER)) + ' من ' + n(F.length) + '</span><span class="row"><button class="btn sm" data-wp="' + (pg - 1) + '"' + (pg ? '' : ' disabled') + '>السابق</button><span class="num">' + (pg + 1) + ' / ' + pages + '</span><button class="btn sm" data-wp="' + (pg + 1) + '"' + (pg < pages - 1 ? '' : ' disabled') + '>التالي</button></span></div>' : '';
    return head + pc + tiles + '<div class="wxg">' + team + '<section class="card wxo"><h3>' + icon('invoices') + 'الطلبات <small class="mute">' + n(F.length) + ' طلب · ' + n(big(F.filter(o => !off(o)).reduce((a, o) => a + +o.amount, 0))) + ' ر.س</small></h3>' + filters + table + pager + '</section></div>';
  };

  Views.wa_bind = m => {
    const a = $('#waAdd', m); if (a) a.onclick = () => edit(null);
    const im = $('#waImp', m); if (im) im.onclick = importDialog;
    const x = $('#waX', m); if (x) x.onclick = exportCsv;
    const q = $('#waQ', m); if (q) q.oninput = () => { ui.waQ = q.value; ui.waN = 0; clearTimeout(q._t); q._t = setTimeout(() => { redraw(); const z = $('#waQ'); if (z) { z.focus(); z.setSelectionRange(z.value.length, z.value.length); } }, 250); };
    const s = $('#waS', m); if (s) s.onchange = () => { ui.waS = s.value; ui.waN = 0; redraw(); };
    const pm = $('#waM', m); if (pm) pm.onchange = () => { ui.waM = pm.value; ui.waN = 0; redraw(); };
    $$('[data-wt]', m).forEach(b => b.onclick = () => { ui.waT = b.dataset.wt; ui.waN = 0; redraw(); });
    $$('[data-wp]', m).forEach(b => b.onclick = () => { ui.waN = +b.dataset.wp; redraw(); });
    $$('[data-wo]', m).forEach(r => r.onclick = e => { if (e.target.closest('a')) return; edit((C.list || []).find(o => o.id === r.dataset.wo)); });
  };

  // ---------- إضافة وتعديل ----------
  function edit(o) {
    const mine = !o || o.seller_id === me().id || boss();
    const sel = (id, map, cur, none) => '<select id="' + id + '"' + (mine ? '' : ' disabled') + '>' + (none ? '<option value="">' + none + '</option>' : '') + Object.entries(map).map(([k, l]) => '<option value="' + k + '"' + (cur === k ? ' selected' : '') + '>' + l + '</option>').join('') + '</select>';
    const staff = st().staff.filter(s => s.active !== false && ['salesperson', 'branch_manager', 'cashier', 'admin'].includes(s.role));
    const bs = st().branches.filter(b => b.active !== false), legacyB = o && o.legacy && o.legacy.branch;
    const d = modal('<div class="row between"><h2>' + (o ? 'طلب ' + esc(o.no) : 'طلب واتساب جديد') + '</h2><button class="btn sm ghost" data-close>إغلاق</button></div>' +
      '<div class="grid g2"><label class="f">اسم العميل<input id="wc" value="' + esc(o ? o.customer_name || '' : '') + '"></label><label class="f">الجوال<input id="wph" dir="ltr" inputmode="tel" value="' + esc(o ? o.phone || '' : '') + '" placeholder="05xxxxxxxx"></label></div>' +
      '<label class="f">المنتج أو تفاصيل الطلب<input id="wi" value="' + esc(o ? o.items || '' : '') + '" placeholder="مثلاً: مخمل استرتش 3 متر"></label>' +
      '<div class="grid g3"><label class="f">المبلغ (ر.س)<input id="wa" inputmode="decimal" dir="ltr" value="' + (o ? o.amount : '') + '"></label><label class="f">التاريخ<input id="wd" type="date" value="' + (o ? o.day : K.today()) + '" max="' + K.today() + '"></label><label class="f">طريقة الدفع' + sel('wm', PM, o ? o.pay_method || '' : 'transfer', 'غير محددة') + '</label></div>' +
      '<div class="grid g3"><label class="f">حالة الطلب' + sel('ws', ST, o ? o.status : 'shipped') + '</label><label class="f">حالة الدفع' + sel('wps', PS, o ? o.pay_status : 'paid') + '</label><label class="f">فرع التجهيز<select id="wb"' + (mine ? '' : ' disabled') + '><option value="">' + (legacyB ? esc(legacyB) : 'بدون') + '</option>' + bs.map(b => '<option value="' + b.id + '"' + (o && o.branch_id === b.id ? ' selected' : '') + '>' + esc(b.name) + '</option>').join('') + '</select></label></div>' +
      (boss() ? '<label class="f">البائع<select id="wsl"><option value="">' + esc(o && !o.seller_id ? who(o) : 'أنا') + '</option>' + staff.map(s => '<option value="' + s.id + '"' + (o && o.seller_id === s.id ? ' selected' : '') + '>' + esc(s.full_name) + '</option>').join('') + '</select></label>' : '') +
      '<label class="f">ملاحظة<input id="wn" value="' + esc(o ? o.note || '' : '') + '"></label><label class="sw"><input type="checkbox" id="wr"' + (o && o.has_receipt ? ' checked' : '') + '><span></span>استلمت إيصال الدفع</label>' +
      '<div class="row between">' + (o && mine ? '<span class="row">' + (off(o) ? '<button class="btn" data-st="shipped">إرجاعه طلب عادي</button>' : '<button class="btn" data-st="returned">تسجيل مرتجع</button><button class="btn" data-st="cancelled">إلغاء الطلب</button>') + (can('admin') ? '<button class="btn red" data-st="deleted">حذف</button>' : '') + '</span>' : '<span></span>') + (mine ? '<button class="btn pri" id="wok" style="min-width:150px">حفظ</button>' : '') + '</div>', { wide: true });
    const v = id => ($('#' + id, d.el) || {}).value || '';
    const ok = $('#wok', d.el); if (ok) ok.onclick = async () => {
      const p = { id: o ? o.id : '', customer_name: v('wc'), phone: digits(v('wph')).replace(/\s/g, ''), items: v('wi'), amount: num(v('wa')), day: v('wd'), pay_method: v('wm'), status: v('ws'), pay_status: v('wps'), branch_id: v('wb'), note: v('wn'), has_receipt: $('#wr', d.el).checked, seller_id: boss() ? v('wsl') || (o ? o.seller_id || '' : '') : '' };
      if (!p.amount) return toast('اكتب مبلغ الطلب', true);
      if (!p.customer_name && !p.phone) return toast('اكتب اسم العميل أو جواله', true);
      ok.disabled = true; try { await run('wa_save', p); d.close(); toast(o ? 'انحفظ التعديل' : 'انضاف الطلب'); load(true); } catch (e) { ok.disabled = false; }
    };
    $$('[data-st]', d.el).forEach(b => b.onclick = async () => {
      const s = b.dataset.st; if (s === 'deleted' && !confirm('حذف الطلب ' + o.no + ' نهائياً من القائمة؟')) return;
      try { await run('wa_set', o.id, s); d.close(); toast(s === 'deleted' ? 'انحذف الطلب' : s === 'returned' ? 'تسجل مرتجع' : s === 'cancelled' ? 'انلغى الطلب' : 'رجع طلب عادي'); load(true); } catch (e) { /* */ }
    });
  }

  // ---------- تصدير ----------
  function exportCsv() {
    const L = C.list || []; if (!L.length) return toast('ما فيه طلبات للتصدير', true);
    const H = ['رقم الطلب', 'التاريخ', 'العميل', 'الجوال', 'المنتج', 'المبلغ', 'البائع', 'حالة الطلب', 'حالة الدفع', 'طريقة الدفع', 'ملاحظة'];
    const q = v => '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"';
    const t = '\ufeff' + [H].concat(L.map(o => [o.no, o.day, o.customer_name, o.phone, o.items, o.amount, who(o), ST[o.status], PS[o.pay_status], PM[o.pay_method] || '', o.note])).map(r => r.map(q).join(',')).join('\n');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([t], { type: 'text/csv;charset=utf-8' })); a.download = 'مبيعات الواتساب ' + per().from + ' إلى ' + per().to + '.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }

  // ---------- استيراد ملف البرنامج القديم ----------
  function parseCsv(t) {
    const R = []; let r = [], f = '', q = false;
    for (let i = 0; i < t.length; i++) { const c = t[i];
      if (q) { if (c === '"') { if (t[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; }
      else if (c === '"') q = true; else if (c === ',') { r.push(f); f = ''; } else if (c === '\n' || c === '\r') { if (c === '\r' && t[i + 1] === '\n') i++; r.push(f); f = ''; if (r.some(x => x !== '')) R.push(r); r = []; } else f += c; }
    if (f || r.length) { r.push(f); if (r.some(x => x !== '')) R.push(r); }
    return R;
  }
  const IST = { 'تم الشحن': 'shipped', 'مكتمل': 'done', 'مرتجع': 'returned', 'ملغي': 'cancelled', 'جديد': 'new', 'جاري التنفيذ': 'processing', 'بانتظار المزامنة مع سلة': 'processing', 'غير موضح': 'unknown' };
  const IPM = { 'التحويل': 'transfer', 'تمارا': 'tamara', 'تابي': 'tabby', 'أبل باي': 'applepay', 'ابل باي': 'applepay', 'مدى': 'mada', 'فيزا': 'visa' };
  const IPS = { 'تم الدفع': 'paid', 'غير مدفوع': 'unpaid', 'دفع جزئي': 'partial' };
  const nz = s => String(s || '').replace(/\s+/g, '').replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه');
  function sellerOf(name) {
    const S = st().staff.filter(s => s.active !== false), k = nz(name);
    if (/^keswat/i.test(name)) return S.find(s => s.role === 'admin') || null;
    return S.find(s => nz(s.full_name) === k) || S.find(s => String(s.full_name).trim().startsWith(String(name).trim() + ' ')) || null;
  }
  function branchOf(name) {
    const B = st().branches.filter(b => b.active !== false), k = nz(name).replace(/^فرع/, '');
    if (!k) return null; const hits = B.filter(b => nz(b.name).includes(k)); return hits.length === 1 ? hits[0] : null;
  }
  function importDialog() {
    const d = modal('<div class="row between"><h2>استيراد من البرنامج القديم</h2><button class="btn sm ghost" data-close>إغلاق</button></div><p class="mute">من البرنامج القديم «تقارير مبيعات الواتساب» افتح الطلبات واضغط «تصدير الطلبات»، وبعدها اختر الملف هنا. الطلب اللي رقمه موجود يتحدث، وما يتكرر.</p><label class="btn pri" style="align-self:flex-start">' + icon('up') + 'اختيار الملف<input type="file" id="wf" accept=".csv,text/csv" hidden></label><div id="wpv"></div>', { wide: true });
    $('#wf', d.el).onchange = async e => {
      const f = e.target.files[0]; if (!f) return; const R = parseCsv(await f.text()); const H = (R.shift() || []).map(h => h.replace(/^\ufeff/, '').trim()), ix = k => H.indexOf(k);
      const need = ['رقم الطلب', 'تاريخ الطلب', 'العميل', 'المبلغ', 'البائع', 'حالة الطلب']; if (need.some(k => ix(k) < 0)) return toast('هذا مو ملف تصدير البرنامج القديم', true);
      const g = (r, k) => ix(k) < 0 ? '' : String(r[ix(k)] || '').trim(), map = new Map(), bmap = new Map();
      const rows = R.map(r => { const sn = g(r, 'البائع'), bn = g(r, 'فرع تجهيز الطلب'); if (!map.has(sn)) map.set(sn, sellerOf(sn)); if (bn && !bmap.has(bn)) bmap.set(bn, branchOf(bn)); const s = map.get(sn), b = bn ? bmap.get(bn) : null, ctry = g(r, 'الدولة');
        return { no: g(r, 'رقم الطلب'), day: g(r, 'تاريخ الطلب').slice(0, 10), customer_name: g(r, 'العميل'), phone: g(r, 'الجوال').replace(/^'/, ''), country: ctry === 'غير محددة' ? '' : ctry, items: g(r, 'المنتج'), amount: num(g(r, 'المبلغ')), seller_id: s ? s.id : '', seller_name: sn, status: IST[g(r, 'حالة الطلب')] || 'unknown', pay_status: IPS[g(r, 'حالة الدفع')] || 'unknown', pay_method: IPM[g(r, 'طريقة الدفع')] || '', source: g(r, 'المصدر') === 'واتساب' ? 'whatsapp' : 'unknown', branch_id: b ? b.id : '', note: g(r, 'ملاحظات'), has_receipt: g(r, 'يوجد إيصال') === 'نعم', store_order: g(r, 'رقم طلب المتجر الإلكتروني'), legacy: { app: 'wasl-sales-desk', status: g(r, 'حالة الطلب'), branch: bn && !b ? bn : null } }; }).filter(o => o.no && /^\d{4}-\d{2}-\d{2}$/.test(o.day));
      const okR = rows.filter(o => !off(o)), tot = r2(okR.reduce((a, o) => a + o.amount, 0)), by = {}; okR.forEach(o => { by[o.seller_name] = (by[o.seller_name] || 0) + o.amount; });
      $('#wpv', d.el).innerHTML = '<div class="wxim"><div><b class="num">' + rows.length + '</b><small>طلب</small></div><div><b class="num">' + money(tot) + '</b><small>ر.س بعد استبعاد الملغي والمرتجع</small></div></div>' +
        '<table class="wxmap"><thead><tr><th>البائع في الملف</th><th>يصير في البرنامج</th><th>المبيعات</th></tr></thead><tbody>' + [...map].map(([k, s]) => '<tr><td>' + esc(k) + '</td><td>' + (s ? esc(s.full_name) : '<span class="bad">ما لقيته (يبقى باسمه)</span>') + '</td><td class="num">' + money(by[k] || 0) + '</td></tr>').join('') + '</tbody></table>' +
        ([...bmap].some(([, b]) => !b) ? '<p class="small mute">فروع ما تحددت بالضبط (تبقى باسمها في الطلب): ' + [...bmap].filter(([, b]) => !b).map(([k]) => esc(k)).join('، ') + '</p>' : '') +
        '<div class="row end"><button class="btn pri" id="wgo">' + icon('up') + 'استيراد ' + n(rows.length) + ' طلب</button></div>';
      $('#wgo', d.el).onclick = async () => {
        const b = $('#wgo', d.el); b.disabled = true; let done = 0;
        try { for (let i = 0; i < rows.length; i += 400) { await run('wa_import', rows.slice(i, i + 400)); done = Math.min(rows.length, i + 400); b.innerHTML = 'جاري الاستيراد ' + n(done) + ' / ' + n(rows.length); } d.close(); toast('تم استيراد ' + rows.length + ' طلب'); ui.waP = K.periodOf('y-' + rows.reduce((a, o) => o.day < a ? o.day : a, '9999').slice(0, 4)); load(true); }
        catch (e) { b.disabled = false; b.textContent = 'كمّل الاستيراد'; }
      };
    };
  }
})();
