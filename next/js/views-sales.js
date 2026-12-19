// الشاشات: لوحة التحكم، نقطة البيع، الصناديق، الفواتير، المصروفات
(function () {
  'use strict';
  const { $, $$, esc, r2, money, sar, qtyf, dt, dshort, localDay, today, PAY, App, st, me, isGlobal, can, branchName, staffName, prod, visibleBranches, seesBranch, inPeriod, periodOf, periodChips, branchSelect, toast, modal, run, icon, payName, payMethods, opt, bars, table, tr, showReceipt, render, Views } = K;
  const ui = App.ui;
  const salesIn = (p, bid) => st().sales.filter(s => seesBranch(s.branch_id) && (!bid || s.branch_id === bid) && inPeriod(s.at, p));
  const netSales = list => r2(list.reduce((a, s) => a + (s.kind === 'invoice' ? +s.total : -s.total), 0));
  const openShiftOf = bid => st().shifts.find(s => s.branch_id === bid && s.status === 'open');
  Object.assign(K, { salesIn, netSales, openShiftOf });

  // ================= لوحة التحكم =================
  Views.dash = () => {
    const p = ui.dashP || (ui.dashP = periodOf('today'));
    const list = salesIn(p); const inv = list.filter(s => s.kind === 'invoice');
    const net = netSales(list); const vat = r2(list.reduce((a, s) => a + (s.kind === 'invoice' ? +s.vat : -s.vat), 0));
    const pays = {}; inv.forEach(s => st().sale_payments.filter(x => x.sale_id === s.id).forEach(x => { pays[x.method] = (pays[x.method] || 0) + +x.amount - (x.method === 'cash' ? +s.change_due : 0); }));
    const span = Math.round((Date.parse(p.to) - Date.parse(p.from)) / 864e5) + 1; const sh_ = d => { const x = new Date(d + 'T12:00'); x.setDate(x.getDate() - span); return localDay(x); };
    const prev = p.key === 'today' || p.key === 'yesterday' || p.key === '7d' ? netSales(salesIn({ from: sh_(p.from), to: sh_(p.to) })) : 0; const dl = prev ? Math.round((net - prev) / prev * 100) : null;
    const byB = visibleBranches().map(b => [b.name, netSales(list.filter(s => s.branch_id === b.id))]).sort((a, b) => b[1] - a[1]);
    const open = st().shifts.filter(s => s.status === 'open' && seesBranch(s.branch_id));
    const days = []; for (let i = 6; i >= 0; i--) { const d = new Date(); d.setDate(d.getDate() - i); const k = localDay(d); days.push([k, netSales(st().sales.filter(s => seesBranch(s.branch_id) && localDay(s.at) === k))]); }
    const dmax = Math.max(1, ...days.map(d => d[1]));
    const low = [];
    K.visibleWarehouses().forEach(w => st().products.forEach(pr => { const q = (st().stock[w.id] || {})[pr.id] || 0; if (q <= (pr.unit === 'متر' ? 10 : 3)) low.push([w, pr, q]); }));
    const recent = inv.slice().sort((a, b) => b.at < a.at ? -1 : 1).slice(0, 6);
    return K.head(isGlobal() ? 'نظرة عامة' : branchName(me().branch_id), '', can('admin', 'branch_manager') ? '<a class="btn pri" href="#pos">' + icon('pos') + 'فتح الكاشير</a>' : '') + periodChips(p, np => { ui.dashP = np; render(); }) +
      '<div class="grid g4" style="margin-top:12px"><div class="card kpi hero"><div class="l">صافي المبيعات شامل الضريبة</div><div class="v">' + sar(net) + '</div>' + (dl == null ? '' : '<div class="small mute"><span class="dl ' + (dl < 0 ? 'dn' : 'up') + ' num">' + (dl > 0 ? '+' : '') + dl + '%</span> عن ' + (span === 1 ? 'اليوم السابق' : 'الأيام السابقة') + '</div>') + '</div>' +
      '<div class="card kpi"><div class="l">عدد الفواتير</div><div class="v num">' + inv.length + '</div><div class="small mute">متوسط الفاتورة ' + money(inv.length ? net / inv.length : 0) + '</div></div>' +
      '<div class="card kpi"><div class="l">ضريبة القيمة المضافة</div><div class="v">' + sar(vat) + '</div></div>' +
      '<div class="card kpi"><div class="l">صناديق مفتوحة الآن</div><div class="v num">' + open.length + '</div><div class="small mute">' + open.map(s => esc(branchName(s.branch_id))).join('، ') + '</div></div></div>' +
      '<div class="grid g2" style="margin-top:14px"><div class="card"><h2>المبيعات حسب الفرع</h2><div style="margin-top:12px">' + bars(byB) + '</div></div>' +
      '<div class="card"><h2>آخر ٧ أيام</h2><div class="cols">' + days.map(d => '<div class="' + (d[0] === today() ? 'today' : '') + '" title="' + money(d[1]) + '"><span class="cv">' + (d[1] >= 1000 ? (d[1] / 1000).toFixed(1) + ' ألف' : Math.round(d[1])) + '</span><i style="height:' + (d[1] / dmax * 100) + '%"></i><span>' + dshort(d[0] + 'T12:00') + '</span></div>').join('') + '</div></div>' +
      '<div class="card"><h2>طرق الدفع</h2><div style="margin-top:12px">' + bars(Object.entries(pays).map(([k, v]) => [payName(k), r2(v)]).sort((a, b) => b[1] - a[1]), 'g') + '</div></div>' +
      '<div class="card"><h2>آخر الفواتير</h2>' + table(['الفاتورة', 'الفرع', 'الوقت', 'الإجمالي'], recent.map(s => tr(['<b class="num">' + esc(s.no) + '</b>', esc(branchName(s.branch_id)), '<span class="num">' + new Date(s.at).toLocaleTimeString('en-GB', { timeZone: 'Asia/Riyadh', hour: '2-digit', minute: '2-digit' }) + '</span>', sar(s.total)], 'class="click" data-sale="' + s.id + '"'))) + '</div></div>' +
      (low.length ? '<div class="card" style="margin-top:14px"><h2>أصناف قربت تخلص (' + low.length + ')</h2>' + table(['الصنف', 'المستودع', 'الرصيد'], low.slice(0, 12).map(([w, pr, q]) => tr([esc(pr.name), esc(w.name), '<b class="num ' + (q <= 0 ? 'bad' : 'warn') + '">' + qtyf(q) + '</b> ' + esc(pr.unit)]))) + '</div>' : '');
  };
  Views.dash_bind = m => $$('[data-sale]', m).forEach(r => r.onclick = () => showReceipt(st().sales.find(s => s.id === r.dataset.sale)));

  // ================= الصناديق =================
  function openShiftDialog(bid) {
    const d = modal('<h2>فتح الصندوق</h2><p class="mute">' + esc(branchName(bid)) + '</p><label class="f">الكاشير<input id="reg" value="الكاشير 1"></label><label class="f">النقد الافتتاحي في الدرج (ر.س)<input id="oc" inputmode="decimal" value="500"></label><div class="row end"><button class="btn" data-close>إلغاء</button><button class="btn pri" id="ok">فتح</button></div>');
    $('#ok', d.el).onclick = async () => { try { await run('open_shift', bid, $('#reg', d.el).value.trim(), +$('#oc', d.el).value || 0); d.close(); toast('انفتح الصندوق'); render(); } catch (e) { } };
  }
  const DEN = [500, 200, 100, 50, 20, 10, 5, 2, 1, 0.5, 0.25];
  function closeShiftDialog(sh) {
    const sum = API.shiftSummary(st(), sh);
    const d = modal('<h2>إقفال الصندوق ' + esc(sh.no) + '</h2><p class="mute">عدّ النقد في الدرج حسب الفئات، والنظام يحسب الفرق.</p><div class="denoms">' + DEN.map(v => '<label><span style="width:56px" class="num">' + v + '</span>×<input inputmode="numeric" data-d="' + v + '" placeholder="0"></label>').join('') + '</div>' +
      '<div class="tot"><span>النقد المتوقع</span><b class="num">' + money(sum.expected_cash) + '</b><span>النقد المعدود</span><b class="num" id="cnt">0.00</b><span>الفرق</span><b class="num" id="dif"></b></div><label class="f">ملاحظة<input id="nt"></label><div class="row end"><button class="btn" data-close>إلغاء</button><button class="btn pri" id="ok">إقفال الصندوق</button></div>', { noFocus: true });
    let counted = 0;
    const upd = () => { counted = r2($$('[data-d]', d.el).reduce((a, i) => a + (+i.value || 0) * +i.dataset.d, 0)); $('#cnt', d.el).textContent = money(counted); const df = r2(counted - sum.expected_cash); const e = $('#dif', d.el); e.textContent = (df > 0 ? '+' : '') + money(df); e.className = 'num ' + (df < 0 ? 'bad' : df > 0 ? 'warn' : 'ok'); };
    $$('[data-d]', d.el).forEach(i => i.oninput = upd); upd();
    $('#ok', d.el).onclick = async () => { try { const s = await run('close_shift', sh.id, counted, $('#nt', d.el).value); d.close(); render(); zReport(s); } catch (e) { } };
  }
  // ---------- حركة الدرج: استلام الإدارة، إيداع البنك، مسحوبات المالك ----------
  const KIND = { handover: 'تسليم للإدارة', bank: 'إيداع في البنك', owner: 'مسحوبات شخصية للمالك' };
  const n2 = v => { const x = +K.digits(v).replace(/,/g, '').replace(/[^\d.]/g, ''); return isFinite(x) ? r2(x) : 0; };
  function cashMoveDialog(sh, type) {
    const out = type === 'withdrawal', boss = can('admin', 'branch_manager'); const cash = API.shiftSummary(st(), sh).expected_cash; let kind = 'handover';
    const who = [...new Set(['المالك'].concat(me().role === 'admin' ? [me().full_name] : [], st().staff.filter(s => s.active && s.role === 'branch_manager' && s.branch_id === sh.branch_id).map(s => s.full_name)))]; const keep0 = r2(cash - +sh.opening_cash);
    const d = modal('<h2>' + (out ? 'استلام نقد من الدرج' : 'إضافة نقد للدرج') + '</h2><div class="chg"><span>الموجود في الدرج حسب النظام</span><span class="num">' + money(cash) + '</span></div>' + (boss ? '<div class="seg" id="kd">' + (out ? ['handover', 'bank', 'owner'] : ['handover', 'bank']).map(k => '<button data-k="' + k + '">' + (out ? KIND[k] : k === 'bank' ? 'من البنك' : 'من الإدارة') + '</button>').join('') + '</div>' : '') +
      '<label class="f">المبلغ (ر.س)<input id="am" inputmode="decimal" dir="ltr" autocomplete="off" style="font-size:24px;font-weight:600;min-height:56px"></label>' + (out ? '<div class="chips" style="flex-wrap:wrap">' + (keep0 > 0 ? '<button class="chip" data-a="' + keep0 + '">كل المبيعات النقدية <span class="num">' + money(keep0) + '</span></button>' : '') + [100, 500, 1000].filter(x => x < cash).map(x => '<button class="chip" data-a="' + x + '"><span class="num">' + x + '</span></button>').join('') + '</div><div id="wb"><label class="f">المستلم<input id="rv" list="wl" autocomplete="off" placeholder="اسم الشخص اللي استلم المبلغ"><datalist id="wl">' + who.map(w => '<option value="' + esc(w) + '">').join('') + '</datalist></label><div class="chips" style="flex-wrap:wrap;margin-top:8px">' + who.map(w => '<button class="chip" data-w="' + esc(w) + '">' + esc(w) + '</button>').join('') + '</div></div>' : '') + '<label class="f">ملاحظة<input id="rs" placeholder="' + (out ? 'مثال: مبيعات اليوم' : 'مثال: فكة') + '"></label><div class="row end"><button class="btn" data-close>إلغاء</button><button class="btn pri" id="ok">' + (out ? 'تسجيل الاستلام' : 'تسجيل الإضافة') + '</button></div>');
    const set = k => { kind = k; $$('#kd button', d.el).forEach(b => b.classList.toggle('on', b.dataset.k === k)); const w = $('#wb', d.el); if (w) w.hidden = k === 'bank'; }; $$('#kd button', d.el).forEach(b => b.onclick = () => set(b.dataset.k)); set('handover');
    $$('[data-a]', d.el).forEach(b => b.onclick = () => { $('#am', d.el).value = b.dataset.a; }); $$('[data-w]', d.el).forEach(b => b.onclick = () => { $('#rv', d.el).value = b.dataset.w; });
    $('#ok', d.el).onclick = async () => {
      const a = n2($('#am', d.el).value), w = out && kind !== 'bank' ? $('#rv', d.el).value.trim() : ''; if (!(a > 0)) return toast('اكتب المبلغ', true); if (out && a > cash) return toast('الموجود في الدرج ' + money(cash) + ' فقط', true); if (out && kind !== 'bank' && !w) return toast('اكتب اسم المستلم', true);
      try { const m = await run('add_cash_move', sh.id, type, a, $('#rs', d.el).value.trim(), kind, w); d.close(); render(); if (out) voucher(sh, m); else toast('انضاف المبلغ للدرج'); } catch (e) { }
    };
  }
  const moveTitle = m => m.move_type === 'deposit' ? 'إضافة نقد ' + (m.kind === 'handover' ? 'من الإدارة' : 'من البنك') : (KIND[m.kind] || KIND.bank) + (m.receiver ? '، استلمه ' + m.receiver : '');
  function printVoucher(sh, m) {
    const z = opt().paper === '58' ? '58' : '80', s = st().settings;
    K.printHTML('<div class="rcp' + (z === '58' ? ' w58' : '') + '">' + (API.live ? '' : '<div class="demo">نسخة تجريبية</div>') + '<img class="logo" src="img/logo.png" alt=""><div class="ttl">سند ' + (m.move_type === 'deposit' ? 'إضافة نقد' : 'استلام نقد') + '</div><div class="kv"><span>المنشأة</span><span>' + esc(s.company_name) + '</span><span>الفرع</span><span>' + esc(branchName(sh.branch_id)) + '</span><span>الوردية</span><b class="n">' + esc(sh.no) + '</b><span>التاريخ</span><span>' + dt(m.at) + '</span><span>النوع</span><span>' + (m.move_type === 'deposit' ? 'إضافة' : KIND[m.kind] || KIND.bank) + '</span><span>سجله</span><span>' + esc(staffName(m.created_by)) + '</span>' + (m.receiver ? '<span>المستلم</span><b>' + esc(m.receiver) + '</b>' : '') + '</div><div class="gt"><span>المبلغ</span><span><b class="n">' + money(m.amount) + '</b> ر.س</span></div>' + (m.reason ? '<div>ملاحظة: ' + esc(m.reason) + '</div>' : '') + '<div class="foot" style="margin-top:9mm;text-align:start;line-height:3">توقيع المستلم ....................<br>توقيع الكاشير ....................</div></div>', z);
  }
  function voucher(sh, m) { const d = modal('<div class="row"><span class="tick">' + icon('check') + '</span><div><h2>تسجل استلام <span class="num">' + money(m.amount) + '</span> ر.س</h2><span class="mute">' + esc(moveTitle(m)) + '</span></div></div><div class="row end"><button class="btn" data-close>إغلاق</button><button class="btn pri" id="pv">' + icon('print') + 'طباعة سند الاستلام</button></div>', { noFocus: true }); $('#pv', d.el).onclick = () => printVoucher(sh, m); }
  // كل ما خرج من الدرج أو دخله في الوردية غير المبيعات
  function drawerMoves(sh) {
    const cat = id => (st().expense_categories.find(c => c.id === id) || {}).name || 'مصروف';
    return st().cash_moves.filter(m => m.shift_id === sh.id).map(m => ({ at: m.at, t: moveTitle(m), s: m.reason, a: m.move_type === 'deposit' ? +m.amount : -m.amount, m })).concat(st().expenses.filter(e => e.shift_id === sh.id).map(e => ({ at: e.at || e.created_at, t: 'مصروف ' + cat(e.category_id), s: e.note, a: -e.amount }))).sort((a, b) => b.at < a.at ? -1 : 1);
  }
  const nonCash = s => Object.entries(s.payments).filter(([k]) => k !== 'cash' && !k.startsWith('refund_')).reduce((a, [, v]) => a + v, 0);
  function zRows(sh) {
    const s = API.shiftSummary(st(), sh); const exp = sh.status === 'closed' ? +sh.expected_cash : s.expected_cash;
    return { s, rows: [['عدد الفواتير', s.invoices], ['المبيعات', money(s.sales_total)], ['المرتجعات (' + s.returns + ')', money(s.returns_total)], ['الصافي', money(s.sales_total - s.returns_total), 1], null]
      .concat(Object.entries(s.payments).map(([k, v]) => [k.startsWith('refund_') ? 'مسترد ' + payName(k.slice(7)) : payName(k), money(v)]), [null, ['النقد الافتتاحي', money(sh.opening_cash)], ['إيداعات', money(s.deposits)], ['سحوبات', money(s.withdrawals)]].concat(st().cash_moves.filter(m => m.shift_id === sh.id && m.move_type === 'withdrawal' && m.receiver).map(m => ['استلم ' + m.receiver, money(m.amount)]), [['مصروفات من الصندوق', money(s.cash_expenses)], ['النقد المتوقع', money(exp), 1]]), sh.status === 'closed' ? [['النقد المعدود', money(sh.counted_cash), 1], ['الفرق', money(sh.cash_diff), 1]] : []) };
  }
  function zReport(sh) {
    const z = zRows(sh), t = sh.status === 'closed' ? 'تقرير الإقفال' : 'تقرير الوردية الحالي';
    const d = modal('<div class="row between"><h2>' + t + ' <span class="num">' + esc(sh.no) + '</span></h2><button class="btn sm ghost" data-close>إغلاق</button></div><p class="mute" style="margin:0">' + esc(branchName(sh.branch_id)) + '، ' + esc(sh.register_name) + '<br>فتحه ' + esc(staffName(sh.opened_by)) + ' ' + dt(sh.opened_at) + (sh.closed_at ? '<br>أقفله ' + esc(staffName(sh.closed_by)) + ' ' + dt(sh.closed_at) : '') + (sh.note ? '<br>ملاحظة: ' + esc(sh.note) : '') + '</p><table><tbody>' + z.rows.map(r => r ? '<tr><td>' + (r[2] ? '<b>' + esc(r[0]) + '</b>' : esc(r[0])) + '</td><td style="text-align:end"><' + (r[2] ? 'b' : 'span') + ' class="num' + (r[0] === 'الفرق' && +sh.cash_diff ? ' bad' : '') + '">' + r[1] + '</' + (r[2] ? 'b' : 'span') + '></td></tr>' : '').join('') + '</tbody></table><div class="row"><button class="btn pri" id="zp">' + icon('print') + 'طباعة التقرير</button></div>', { noFocus: true });
    $('#zp', d.el).onclick = () => K.printHTML('<div class="rcp' + (opt().paper === '58' ? ' w58' : '') + '"><img class="logo" src="img/logo.png" alt=""><div class="ttl">' + t + '</div><div class="kv"><span>الوردية</span><b class="n">' + esc(sh.no) + '</b><span>الفرع</span><span>' + esc(branchName(sh.branch_id)) + '</span><span>الفتح</span><span>' + dt(sh.opened_at) + '</span>' + (sh.closed_at ? '<span>الإقفال</span><span>' + dt(sh.closed_at) + '</span>' : '') + '<span>الكاشير</span><span>' + esc(staffName(sh.opened_by)) + '</span></div>' + '<div class="sum" style="border-top:1px solid #000;padding-top:2mm">' + z.rows.map(r => r ? '<span' + (r[2] ? ' style="font-weight:700"' : '') + '>' + esc(r[0]) + '</span><span class="n"' + (r[2] ? ' style="font-weight:700"' : '') + '>' + r[1] + '</span>' : '<span style="grid-column:1/-1;border-top:1px dotted #000"></span>').join('') + '</div><div class="foot" style="margin-top:8mm">توقيع الكاشير ........................</div></div>', opt().paper === '58' ? '58' : '80');
  }
  // نافذة الصندوق المفتوح: تُستخدم من شاشة الكاشير
  function shiftDialog(sh) {
    const s = API.shiftSummary(st(), sh); const mv = can('admin', 'branch_manager'), L = drawerMoves(sh);
    const d = modal('<div class="row between"><h2>صندوق ' + esc(branchName(sh.branch_id)) + '</h2><button class="btn sm ghost" data-close>إغلاق</button></div><p class="mute" style="margin:0"><span class="num">' + esc(sh.no) + '</span> فتحه ' + esc(staffName(sh.opened_by)) + ' ' + dt(sh.opened_at) + '</p>' + shiftTot(sh, s) + (L.length ? '<h3>حركة الدرج</h3><div class="mvl">' + L.map((x, i) => '<div><span><b>' + esc(x.t) + '</b><br><span class="small mute">' + dt(x.at) + (x.s ? '، ' + esc(x.s) : '') + '</span></span><b class="num ' + (x.a < 0 ? 'bad' : 'ok') + '">' + money(x.a) + '</b>' + (x.m ? '<button class="ib" data-pv="' + i + '" title="طباعة السند" aria-label="طباعة السند">' + icon('print') + '</button>' : '<span></span>') + '</div>').join('') + '</div>' : '') + '<div class="row">' + (me().role !== 'accountant' ? '<button class="btn" data-q="w">استلام نقد</button>' : '') + (mv ? '<button class="btn" data-q="d">إضافة نقد</button>' : '') + '<button class="btn" data-q="e">مصروف</button><button class="btn" data-q="x">تقرير الوردية</button>' + (me().role !== 'accountant' ? '<button class="btn pri" data-q="c">إقفال الصندوق</button>' : '') + '</div>', { noFocus: true });
    const A = { w: () => cashMoveDialog(sh, 'withdrawal'), d: () => cashMoveDialog(sh, 'deposit'), e: () => expenseDialog(sh), x: () => zReport(sh), c: () => closeShiftDialog(sh) }; $$('[data-q]', d.el).forEach(b => b.onclick = () => { d.close(); A[b.dataset.q](); }); $$('[data-pv]', d.el).forEach(b => b.onclick = () => printVoucher(sh, L[b.dataset.pv].m));
  }
  const shiftTot = (sh, s) => '<div class="tot"><span class="mute">مبيعات (' + s.invoices + ' فاتورة)</span><span class="num">' + money(s.sales_total) + '</span>' + (s.returns ? '<span class="mute">مرتجعات</span><span class="num">' + money(s.returns_total) + '</span>' : '') + '<span class="mute">نقداً</span><span class="num">' + money(s.payments.cash || 0) + '</span><span class="mute">بطاقات وغيرها</span><span class="num">' + money(nonCash(s)) + '</span><span class="mute">الافتتاحي</span><span class="num">' + money(sh.opening_cash) + '</span>' + (s.withdrawals ? '<span class="mute">سحوبات</span><span class="num">' + money(s.withdrawals) + '</span>' : '') + (s.deposits ? '<span class="mute">إيداعات</span><span class="num">' + money(s.deposits) + '</span>' : '') + (s.cash_expenses ? '<span class="mute">مصروفات</span><span class="num">' + money(s.cash_expenses) + '</span>' : '') + '<b>النقد المتوقع في الدرج</b><b class="num">' + money(s.expected_cash) + '</b></div>';
  Views.shifts = () => {
    const bs = visibleBranches();
    const open = st().shifts.filter(s => s.status === 'open' && seesBranch(s.branch_id));
    const closed = st().shifts.filter(s => s.status === 'closed' && seesBranch(s.branch_id)).sort((a, b) => b.closed_at < a.closed_at ? -1 : 1).slice(0, 40);
    const noShift = bs.filter(b => !open.some(s => s.branch_id === b.id));
    return K.head('الصناديق', 'فتح وإقفال الصناديق، واستلام النقد منها') +
      '<div class="grid g3">' + open.map(sh => { const s = API.shiftSummary(st(), sh); return '<div class="card stack"><div class="row between"><h2>' + esc(branchName(sh.branch_id)) + '</h2><span class="tag ok">مفتوح</span></div><div class="small mute">' + esc(sh.no) + '، ' + esc(sh.register_name) + '، فتحه ' + esc(staffName(sh.opened_by)) + '<br>' + dt(sh.opened_at) + '</div>' +
        shiftTot(sh, s) +
        '<div class="row">' + (me().role !== 'accountant' ? '<button class="btn sm" data-w="' + sh.id + '">استلام نقد</button>' : '') + '<button class="btn sm" data-mv="' + sh.id + '">الحركة</button><button class="btn sm" data-ex="' + sh.id + '">مصروف</button>' + (me().role !== 'accountant' ? '<button class="btn sm pri" style="flex:1 0 100%" data-close-sh="' + sh.id + '">إقفال الصندوق</button>' : '') + '</div></div>'; }).join('') +
      (me().role !== 'accountant' ? noShift.map(b => '<div class="card stack"><div class="row between"><h2>' + esc(b.name) + '</h2><span class="tag bad">مقفل</span></div><p class="mute small" style="margin:0">ما فيه صندوق مفتوح.</p><button class="btn gold" data-open="' + b.id + '">فتح الصندوق</button></div>').join('') : '') + '</div>' +
      '<div class="card" style="margin-top:14px"><h2>الصناديق المقفلة</h2>' + table(['الوردية', 'الفرع', 'الإقفال', 'المبيعات', 'المتوقع', 'المعدود', 'الفرق'], closed.map(sh => tr(['<b class="num">' + esc(sh.no) + '</b>', esc(branchName(sh.branch_id)), dt(sh.closed_at), '<span class="num">' + money((sh.totals || {}).sales_total) + '</span>', '<span class="num">' + money(sh.expected_cash) + '</span>', '<span class="num">' + money(sh.counted_cash) + '</span>', '<b class="num ' + (sh.cash_diff < 0 ? 'bad' : sh.cash_diff > 0 ? 'warn' : 'ok') + '">' + money(sh.cash_diff) + '</b>'], 'class="click" data-z="' + sh.id + '"', ['الوردية', 'الفرع', 'الإقفال', 'المبيعات', 'المتوقع', 'المعدود', 'الفرق'])), { stack: true }) + '</div>';
  };
  Views.shifts_bind = m => {
    const S = id => st().shifts.find(s => s.id === id);
    $$('[data-open]', m).forEach(b => b.onclick = () => openShiftDialog(b.dataset.open));
    $$('[data-close-sh]', m).forEach(b => b.onclick = () => closeShiftDialog(S(b.dataset.closeSh)));
    $$('[data-w]', m).forEach(b => b.onclick = () => cashMoveDialog(S(b.dataset.w), 'withdrawal'));
    $$('[data-mv]', m).forEach(b => b.onclick = () => shiftDialog(S(b.dataset.mv)));
    $$('[data-ex]', m).forEach(b => b.onclick = () => expenseDialog(S(b.dataset.ex)));
    $$('[data-x]', m).forEach(b => b.onclick = () => zReport(S(b.dataset.x)));
    $$('[data-z]', m).forEach(b => b.onclick = () => zReport(S(b.dataset.z)));
  };

  // ================= الفواتير =================
  const invList = () => {
    const p = ui.invP || (ui.invP = periodOf('today')); const q = (ui.invQ || '').trim(); const bf = ui.invB || '';
    let list = salesIn(p, bf);
    if (me().role === 'salesperson') list = list.filter(s => s.salesperson_id === me().id);
    if (q) list = list.filter(s => s.no.includes(q.toUpperCase()) || (s.customer_name || '').includes(q) || (s.customer_phone || '').includes(q));
    if (ui.invM) list = list.filter(s => st().sale_payments.some(x => x.sale_id === s.id && x.method === ui.invM));
    list = list.slice().sort((a, b) => b.at < a.at ? -1 : 1);
    return list;
  };
  Views.invoices = () => {
    const list = invList(); const p = ui.invP, q = ui.invQ || '', bf = ui.invB || '';
    const H = ['الرقم', 'النوع', 'الفرع', 'الوقت', 'البائع', 'الإجمالي', 'الحالة'];
    const STAT = { posted: '<span class="tag ok">مدفوعة</span>', returned: '<span class="tag bad">مرتجعة</span>', partially_returned: '<span class="tag warn">مرتجع جزئي</span>' };
    return K.head('الفواتير', list.length + ' فاتورة، الصافي ' + money(netSales(list)) + ' ر.س', '<button class="btn sm" id="invX">' + icon('down') + 'تصدير إكسل</button>') + periodChips(p, np => { ui.invP = np; render(); }) +
      '<div class="row" style="margin:10px 0">' + (visibleBranches().length > 1 ? branchSelect('invB', bf, true) : '') + ' <select id="invM" style="max-width:190px"><option value="">كل طرق الدفع</option>' + payMethods(true).map(x => '<option value="' + x.code + '"' + (ui.invM === x.code ? ' selected' : '') + '>' + esc(x.name) + '</option>').join('') + '</select><input id="invQ" placeholder="رقم الفاتورة أو العميل" value="' + esc(q) + '" style="flex:1"></div>' +
      '<div class="card">' + table(H, list.slice(0, 300).map(s => tr(['<b class="num">' + esc(s.no) + '</b>', s.kind === 'invoice' ? 'فاتورة' : '<span class="bad">إشعار دائن</span>', esc(branchName(s.branch_id)), dt(s.at), esc(s.salesperson_id ? staffName(s.salesperson_id) : '—'), sar(s.kind === 'invoice' ? s.total : -s.total), s.kind === 'invoice' ? STAT[s.status] : ''], 'class="click" data-sale="' + s.id + '"', H)), { stack: true, empty: 'ما فيه فواتير في هذي الفترة' }) + (list.length > 300 ? '<p class="mute small">يعرض أول ٣٠٠ فقط</p>' : '') + '</div>';
  };
  Views.invoices_bind = m => {
    const qi = $('#invQ', m); qi.oninput = () => { ui.invQ = qi.value; clearTimeout(ui.iT); ui.iT = setTimeout(() => { render(); const n = $('#invQ'); n.focus(); n.setSelectionRange(n.value.length, n.value.length); }, 300); };
    $('#invM', m).onchange = e => { ui.invM = e.target.value; render(); };
    qi.onkeydown = async e => { if (e.key === 'Enter' && /^[A-Za-z0-9]{2,6}-\d+$/.test(qi.value.trim())) { const f = await findSale(qi.value.trim().toUpperCase()); f ? openSale(f.id) : toast('ما لقينا فاتورة بهذا الرقم', true); } };
    $('#invX', m).onclick = () => { const l = invList(); K.csv('الفواتير', [['الرقم', 'النوع', 'الفرع', 'التاريخ', 'الكاشير', 'البائع', 'العميل', 'الجوال', 'طرق الدفع', 'قبل الضريبة', 'الضريبة', 'الإجمالي']].concat(l.map(s => { const g = s.kind === 'invoice' ? 1 : -1; return [s.no, g > 0 ? 'فاتورة' : 'إشعار دائن', branchName(s.branch_id), localDay(s.at), staffName(s.cashier_id), s.salesperson_id ? staffName(s.salesperson_id) : '', s.customer_name, s.customer_phone, st().sale_payments.filter(x => x.sale_id === s.id).map(x => payName(x.method) + ' ' + x.amount).join(' + '), g * s.subtotal, g * s.vat, g * s.total]; }))); };
    const bs = $('#invB', m); if (bs) bs.onchange = () => { ui.invB = bs.value; render(); };
    $$('[data-sale]', m).forEach(r => r.onclick = () => openSale(r.dataset.sale));
  };
  async function findSale(no) { return st().sales.find(x => x.no === no) || (API.findSale ? await API.findSale(no) : null); }
  function openSale(id, ret) {
    const s = st().sales.find(x => x.id === id);
    const canRet = s.kind === 'invoice' && s.status !== 'returned' && can('admin', 'branch_manager', 'cashier');
    if (ret && canRet) return returnDialog(s); if (ret) toast(s.kind === 'credit_note' ? 'هذا إشعار دائن' : s.status === 'returned' ? 'الفاتورة مرتجعة بالكامل' : 'المرتجع غير متاح لصلاحيتك', true);
    const d = showReceipt(s, canRet ? '<button class="btn danger" id="ret">' + icon('ret') + 'مرتجع</button>' : '');
    if (canRet) $('#ret', d.el).onclick = () => { d.close(); returnDialog(s); };
  }
  function returnDialog(s) {
    const items = st().sale_items.filter(i => i.sale_id === s.id);
    const paidBy = (st().sale_payments.filter(p => p.sale_id === s.id).sort((a, b) => b.amount - a.amount)[0] || {}).method;
    const done = id => r2(st().sale_items.filter(i => i.return_of_item_id === id).reduce((a, i) => a + +i.qty, 0));
    const d = modal('<h2>مرتجع من ' + esc(s.no) + '</h2><p class="mute small">اكتب الكمية المرتجعة لكل صنف. يصدر إشعار دائن مرتبط بالفاتورة ويرجع المخزون.</p>' +
      table(['الصنف', 'المباع', 'المتبقي', 'المرتجع'], items.map(i => { const left = r2(i.qty - done(i.id)); return tr([esc(i.name), qtyf(i.qty), qtyf(left), '<input inputmode="decimal" data-ri="' + i.id + '" data-max="' + left + '" value="' + (left > 0 ? qtyf(left) : 0) + '" style="width:90px"' + (left > 0 ? '' : ' disabled') + '>']); })) +
      '<label class="f">طريقة الاسترداد<select id="rm">' + payMethods().map(x => '<option value="' + x.code + '"' + (x.code === paidBy ? ' selected' : '') + '>' + esc(x.name) + (x.code === 'cash' ? ' من الصندوق' : '') + '</option>').join('') + '</select></label><div class="chg"><span>المبلغ المسترد</span><span class="num" id="rt"></span></div><div class="row end"><button class="btn" data-close>إلغاء</button><button class="btn pri" id="ok">إصدار إشعار دائن</button></div>', { noFocus: true });
    const upd = () => { $('#rt', d.el).textContent = money($$('[data-ri]', d.el).reduce((a, x) => { const i = items.find(z => z.id === x.dataset.ri); return a + (+i.qty ? i.line_total * Math.min(+x.value || 0, +x.dataset.max) / i.qty : 0); }, 0)); };
    $$('[data-ri]', d.el).forEach(x => x.oninput = upd); upd();
    $('#ok', d.el).onclick = async () => {
      const its = $$('[data-ri]', d.el).map(i => ({ sale_item_id: i.dataset.ri, qty: +i.value })).filter(x => x.qty > 0);
      if (!its.length) return toast('حدد كمية المرتجع', true); if ($$('[data-ri]', d.el).some(i => +i.value > +i.dataset.max)) return toast('كمية المرتجع أكبر من المتبقي', true);
      try { const cn = await run('return_sale', s.id, its, $('#rm', d.el).value); d.close(); render(); showReceipt(cn); toast('صدر إشعار دائن ورجع المخزون'); } catch (e) { }
    };
  }

  // ================= المصروفات =================
  function expenseDialog(sh) {
    const cats = st().expense_categories, bs = visibleBranches(); let cat = null; const cash = sh ? API.shiftSummary(st(), sh).expected_cash : 0;
    const d = modal('<h2>تسجيل مصروف' + (sh ? ' من الدرج' : '') + '</h2>' + (sh ? '<div class="chg"><span>الموجود في الدرج</span><span class="num">' + money(cash) + '</span></div>' : '<label class="f">الفرع<select id="eb">' + (isGlobal() ? '<option value="">الإدارة العامة</option>' : '') + bs.map(b => '<option value="' + b.id + '">' + esc(b.name) + '</option>').join('') + '</select></label>') +
      '<label class="f">المبلغ المدفوع (ر.س)<input id="ea" inputmode="decimal" dir="ltr" autocomplete="off" style="font-size:24px;font-weight:600;min-height:56px"></label><div><div class="small mute" style="margin-bottom:6px">البند</div><div class="cat-g">' + cats.map(c => '<button type="button" data-c="' + c.id + '">' + esc(c.name) + '</button>').join('') + '</div></div><label class="f">التفاصيل<input id="en" placeholder="مثال: ضيافة عملاء، توصيل طلب"></label>' + (sh ? '' : '<label class="f">طريقة الدفع<select id="em"><option value="bank">تحويل من البنك</option><option value="mada">بطاقة</option><option value="cash">نقداً من الإدارة</option></select></label>') +
      '<label class="sw-row"><span>معه فاتورة ضريبية<br><span class="small mute" id="vt">تنحسب ضريبتها ضمن ضريبة المدخلات</span></span><input type="checkbox" role="switch" id="ev"></label><div class="row end"><button class="btn" data-close>إلغاء</button><button class="btn pri" id="ok">حفظ المصروف</button></div>');
    const A = $('#ea', d.el), V = $('#ev', d.el); const vat = () => V.checked ? r2(n2(A.value) * 15 / 115) : 0; const upd = () => { $('#vt', d.el).textContent = V.checked && n2(A.value) ? 'منها ضريبة ' + money(vat()) + ' ر.س' : 'تنحسب ضريبتها ضمن ضريبة المدخلات'; }; A.oninput = V.onchange = upd;
    $$('[data-c]', d.el).forEach(b => b.onclick = () => { cat = b.dataset.c; $$('[data-c]', d.el).forEach(x => x.classList.toggle('on', x === b)); });
    $('#ok', d.el).onclick = async () => {
      const a = n2(A.value); if (!(a > 0)) return toast('اكتب المبلغ', true); if (!cat) return toast('اختر بند المصروف', true); if (sh && a > cash) return toast('الموجود في الدرج ' + money(cash) + ' فقط', true);
      try { await run('add_expense', { shift_id: sh ? sh.id : null, branch_id: sh ? sh.branch_id : ($('#eb', d.el).value || null), category_id: cat, amount: a, vat: vat(), pay_method: sh ? 'cash' : $('#em', d.el).value, note: $('#en', d.el).value.trim() }); d.close(); toast('انحفظ المصروف'); render(); } catch (e) { }
    };
  }
  Object.assign(K, { expenseDialog, cashMoveDialog, openShiftDialog, shiftDialog, openSale, findSale });
  Views.expenses = () => {
    const p = ui.exP || (ui.exP = periodOf('month'));
    const list = st().expenses.filter(e => (e.branch_id ? seesBranch(e.branch_id) : isGlobal()) && e.date >= p.from && e.date <= p.to).sort((a, b) => b.date < a.date ? -1 : 1);
    const cat = id => (st().expense_categories.find(c => c.id === id) || {}).name;
    const byCat = {}; list.forEach(e => byCat[cat(e.category_id)] = r2((byCat[cat(e.category_id)] || 0) + +e.amount));
    const tot = r2(list.reduce((a, e) => a + +e.amount, 0));
    const H = ['الرقم', 'التاريخ', 'الفرع', 'البند', 'المبلغ', 'الضريبة', 'الدفع', 'ملاحظة'];
    const canAdd = can('admin', 'accountant', 'branch_manager');
    return K.head('المصروفات', 'الإجمالي ' + money(tot) + ' ر.س', canAdd ? '<button class="btn pri" id="addEx">مصروف جديد</button>' + K.exportBtn('المصروفات') : '<a class="btn pri" href="#pos">مصروف من الدرج</a>') + periodChips(p, np => { ui.exP = np; render(); }) +
      '<div class="grid g2" style="margin-top:12px"><div class="card"><h2>حسب البند</h2><div style="margin-top:10px">' + bars(Object.entries(byCat).sort((a, b) => b[1] - a[1]), 'g') + '</div></div><div class="card kpi"><div class="l">إجمالي المصروفات</div><div class="v">' + sar(tot) + '</div><div class="small mute">منها ضريبة مدخلات ' + money(list.reduce((a, e) => a + +e.vat, 0)) + ' ر.س</div></div></div>' +
      '<div class="card" style="margin-top:14px">' + table(H, list.map(e => tr(['<b class="num">' + esc(e.no) + '</b>', esc(e.date), esc(e.branch_id ? branchName(e.branch_id) : 'الإدارة'), esc(cat(e.category_id)), sar(e.amount), '<span class="num">' + money(e.vat) + '</span>', (e.shift_id ? 'من الصندوق' : payName(e.pay_method)), esc(e.note || '')], '', H)), { stack: true, empty: 'ما فيه مصروفات في هذي الفترة' }) + '</div>';
  };
  Views.expenses_bind = m => { const b = $('#addEx', m); if (b) b.onclick = () => expenseDialog(null); };
})();
