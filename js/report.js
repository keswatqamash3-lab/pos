// تقرير المبيعات للإدارة: أي فترة وأي فرع، ورقة A4 مصممة (PDF، واتساب، طباعة)
(function () {
  'use strict';
  const { esc, r2, money, qtyf, localDay, st, branchName, staffName, prod, payName, dt } = K;
  const N = v => '<span class="n">' + v + '</span>', add = (a, f) => r2(a.reduce((x, v) => x + (+f(v) || 0), 0)), MON = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
  const day = (iso, n) => { const d = new Date(iso + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }, span = p => Math.round((Date.parse(p.to) - Date.parse(p.from)) / 864e5) + 1;
  const nice = iso => +iso.slice(8) + ' ' + MON[+iso.slice(5, 7) - 1] + ' ' + iso.slice(0, 4);
  const pct = (v, all) => all > 0 ? Math.max(0, Math.min(100, v / all * 100)) : 0;

  function reportData(p, bid) {
    const S = st(), sales = K.salesIn(p, bid), ids = new Map(sales.map(s => [s.id, s])), sg = s => s.kind === 'invoice' ? 1 : -1; const inv = sales.filter(s => s.kind === 'invoice'), back = sales.filter(s => s.kind !== 'invoice');
    const group = (key, name) => { const m = new Map(); sales.forEach(s => { const k = key(s) || '', g = m.get(k) || { id: k, name: name(k), n: 0, net: 0 }; if (s.kind === 'invoice') g.n++; g.net = r2(g.net + sg(s) * s.total); m.set(k, g); }); return [...m.values()].sort((a, b) => b.net - a.net); };
    const goods = new Map(), cats = new Map(); let cogs = 0, nocost = 0, disc = 0;
    S.sale_items.forEach(i => { const s = ids.get(i.sale_id); if (!s) return; const q = sg(s), P = prod(i.product_id) || {}, k = P.model_id || i.product_id || i.name, g = goods.get(k) || { name: P.model_name || i.name, unit: P.unit || '', q: 0, v: 0 }; g.q = Math.round((g.q + q * i.qty) * 1000) / 1000; g.v = r2(g.v + q * i.line_total); goods.set(k, g); const c = P.category || 'أخرى'; cats.set(c, r2((cats.get(c) || 0) + q * i.line_total)); cogs += q * i.qty * i.unit_cost; if (!+i.unit_cost) nocost += q * i.line_total; if (q > 0) disc += Math.max(0, i.qty * i.unit_price - i.line_total); });
    const ways = new Map(); S.sale_payments.forEach(x => { const s = ids.get(x.sale_id); if (s) ways.set(x.method, r2((ways.get(x.method) || 0) + sg(s) * x.amount)); }); const ch = add(inv, s => s.change_due); if (ch) ways.set('cash', r2((ways.get('cash') || 0) - ch));
    const days = new Map(); sales.forEach(s => { const k = localDay(s.at), d = days.get(k) || { d: k, n: 0, net: 0 }; if (s.kind === 'invoice') d.n++; d.net = r2(d.net + sg(s) * s.total); days.set(k, d); });
    const exp = S.expenses.filter(e => e.date >= p.from && e.date <= p.to && (bid ? e.branch_id === bid : e.branch_id ? K.seesBranch(e.branch_id) : K.isGlobal())), ec = new Map(); exp.forEach(e => { const n = (S.expense_categories.find(c => c.id === e.category_id) || {}).name || 'مصروف'; ec.set(n, r2((ec.get(n) || 0) + (e.amount - (+e.vat || 0)))); });
    const gross = add(inv, s => s.total), ret = add(back, s => s.total), net = r2(gross - ret), vat = add(sales, s => sg(s) * s.vat), base = r2(net - vat);
    return { p, bid, inv: inv.length, rets: back.length, gross, ret, net, vat, base, disc: r2(disc), cogs: r2(cogs), profit: r2(base - cogs), nocost: r2(nocost), expenses: add([...ec.values()], v => v), ec: [...ec].sort((a, b) => b[1] - a[1]), branches: group(s => s.branch_id, branchName), team: group(s => s.salesperson_id, k => k ? staffName(k) : 'بدون بائع'), ways: [...ways].filter(w => w[1]).map(([c, v]) => ({ name: payName(c), net: v })).sort((a, b) => b.net - a.net), cats: [...cats].sort((a, b) => b[1] - a[1]), goods: [...goods.values()].sort((a, b) => b.v - a.v), days };
  }
  const costNote = R => 'أصناف بمبيعات ' + '<span class="num n">' + money(R.nocost) + '</span>' + ' ر.س ما انكتب رأس مالها، فالربح الحقيقي أقل من المكتوب.';
  // الفترة اللي قبلها بنفس عدد الأيام، للمقارنة
  function before(p) {
    const n = span(p), back = { q: 3, m: 1, l: 1, y: 12 }[p.key[0]]; if (!back || p.key === 'custom') return { key: 'custom', from: day(p.from, -n), to: day(p.from, -1) };
    const d = new Date(p.from + 'T12:00:00Z'); d.setUTCMonth(d.getUTCMonth() - back); const from = d.toISOString().slice(0, 10), end = day(p.from, -1), to = day(from, n - 1); return { key: 'custom', from, to: p.key === 'last' || to > end ? end : to };
  }
  // الأعمدة: بالأيام لين ٣١ يوم، وبعدها بالأسابيع، وبعدها بالشهور
  function columns(R) {
    const n = span(R.p), L = []; const val = (a, b) => { let v = 0; R.days.forEach(d => { if (d.d >= a && d.d <= b) v += d.net; }); return r2(v); };
    if (n <= 31) for (let i = 0; i < n; i++) { const d = day(R.p.from, i); L.push([+d.slice(8) + (n <= 8 ? ' ' + MON[+d.slice(5, 7) - 1] : ''), val(d, d)]); }
    else if (n <= 100) for (let a = R.p.from; a <= R.p.to; a = day(a, 7)) { const b = day(a, 6) > R.p.to ? R.p.to : day(a, 6); L.push([+a.slice(8) + '/' + +a.slice(5, 7), val(a, b)]); }
    else for (let a = R.p.from; a <= R.p.to;) { const e = new Date(Date.UTC(+a.slice(0, 4), +a.slice(5, 7), 0)).toISOString().slice(0, 10); L.push([MON[+a.slice(5, 7) - 1], val(a, e)]); a = day(e, 1); }
    return { t: n <= 31 ? 'المبيعات حسب اليوم' : n <= 100 ? 'المبيعات حسب الأسبوع' : 'المبيعات حسب الشهر', L };
  }
  function chart(R) {
    const { t, L } = columns(R), mx = Math.max(1, ...L.map(x => x[1])), top = L.findIndex(x => x[1] === mx), few = L.length <= 14; const lab = v => v >= 1000 ? (v / 1000).toFixed(1) + ' ألف' : Math.round(v);
    return '<div class="zs"><h4>' + t + '</h4><div class="zch">' + L.map((x, i) => '<div class="' + (i === top ? 'x' : '') + '">' + (x[1] > 0 && (few || i === top) ? '<span>' + lab(x[1]) + '</span>' : '') + '<i style="height:' + (Math.max(0, x[1]) / mx * 122).toFixed(1) + 'px"></i></div>').join('') + '</div><div class="zcl">' + L.map(x => '<span>' + x[0] + '</span>').join('') + '</div></div>';
  }
  function blocks(R, B4, detail) {
    const kv = (a, b) => '<div><span>' + a + '</span><b>' + b + '</b></div>', tile = (t, v, sub, c) => '<div class="' + (c || '') + '"><span>' + t + '</span><b>' + N(v) + '</b><small>' + (sub || '&nbsp;') + '</small></div>';
    const bar = (v, mx, all) => '<div class="zbar"><i style="width:' + (Math.max(0, v) / mx * 100).toFixed(1) + '%"></i></div>' + N(pct(v, all).toFixed(0) + '%'); const tbl = (t, c, h, l) => ({ t, c, head: [h, 'الفواتير', 'الصافي', 'النسبة'], rows: l.map(x => ['<b>' + esc(x.name) + '</b>', N(x.n), N(money(x.net)), bar(x.net, Math.max(1, l[0].net), R.net)]) });
    const df = B4 && B4.net > 0 ? (R.net - B4.net) / B4.net * 100 : null; const lines = (l, t, v) => l.map(r => '<span' + (r[2] ? ' class="m"' : '') + '>' + r[0] + '</span>' + N(money(r[1]))).join('') + '<b>' + t + '</b><b class="n">' + money(v) + '</b>';
    const O = [{ h: '<div class="zb"><img src="img/logo-white.png" alt=""><div class="t"><b>تقرير المبيعات</b><span>' + esc(K.periodName(R.p)) + '، ' + esc(R.bid ? branchName(R.bid) : K.isGlobal() ? 'كل الفروع' : branchName(K.me().branch_id)) + '</span></div></div><div class="zg"></div><div class="zi">' + kv('من', nice(R.p.from)) + kv('إلى', nice(R.p.to)) + kv('عدد الأيام', N(span(R.p))) + kv('تاريخ التقرير', dt(new Date().toISOString())) + '</div>' },
      { h: '<div class="zk">' + tile('صافي المبيعات شامل الضريبة', money(R.net), df == null ? '' : N((df >= 0 ? '+' : '') + df.toFixed(0) + '%') + ' عن الفترة اللي قبلها', 'a') + tile('عدد الفواتير', qtyf(R.inv), R.rets ? N(R.rets) + ' مرتجع' : '') + tile('متوسط الفاتورة', money(R.inv ? R.gross / R.inv : 0)) + tile('مجمل الربح', money(R.profit), R.base > 0 ? 'هامش ' + N((R.profit / R.base * 100).toFixed(0) + '%') : '') + '</div>' + (R.nocost > 0 ? '<div class="zn">' + costNote(R) + '</div>' : '') },
      { h: chart(R) },
      { h: '<div class="z2"><div class="zs"><h4>الخلاصة</h4><div class="zl">' + lines([['إجمالي المبيعات', R.gross], ['المرتجعات', -R.ret], ['ضريبة القيمة المضافة', -R.vat], ['تكلفة البضاعة', -R.cogs], ['المصروفات المسجلة', -R.expenses]], 'الباقي بعد المصروفات', r2(R.profit - R.expenses)) + '</div></div><div class="zs"><h4>طرق الدفع</h4><div class="zl">' + (R.ways.length ? lines(R.ways.map(w => [esc(w.name), w.net]), 'المجموع', add(R.ways, w => w.net)) : '<span class="m">ما فيه مبيعات</span><span></span>') + '</div></div></div>' }];
    if (R.branches.length > 1) O.push(tbl('الفروع', 'br', 'الفرع', R.branches)); if (R.team.length) O.push(tbl('مبيعات الموظفين', 'br', 'الموظف', R.team));
    const cut = (l, n) => detail || l.length <= n ? l : l.slice(0, n); const part = (l, n) => !detail && l.length > n ? ' (أعلى ' + N(n) + ' من ' + N(l.length) + ')' : '';
    if (R.cats.length) O.push({ t: 'الأقسام' + part(R.cats, 10), c: 'gd', head: ['القسم', 'النسبة', 'الصافي'], rows: cut(R.cats, 10).map(c => ['<b>' + esc(c[0]) + '</b>', N(pct(c[1], R.net).toFixed(0) + '%'), N(money(c[1]))]) });
    if (R.goods.length) O.push({ t: (detail ? 'كل الأصناف المباعة' : 'الأصناف الأكثر مبيعاً') + part(R.goods, 12), c: 'gd', head: ['الصنف', 'الكمية', 'الصافي'], rows: cut(R.goods, 12).map(g => [esc(g.name), N(qtyf(g.q)) + ' ' + esc(g.unit), N(money(g.v))]) });
    if (R.ec.length) O.push({ t: 'المصروفات (بدون الضريبة)', c: 'gd', head: ['البند', 'النسبة', 'المبلغ'], rows: R.ec.map(e => ['<b>' + esc(e[0]) + '</b>', N(pct(e[1], R.expenses).toFixed(0) + '%'), N(money(e[1]))]) });
    if (detail && R.days.size > 1) O.push({ t: 'المبيعات يوم بيوم', c: 'dy', head: ['اليوم', 'الفواتير', 'متوسط الفاتورة', 'الصافي'], rows: [...R.days.values()].sort((a, b) => a.d < b.d ? -1 : 1).map(d => [nice(d.d), N(d.n), N(money(d.n ? d.net / d.n : 0)), N(money(d.net))]) });
    return O;
  }
  async function salesReport(p, bid) {
    const pv = before(p); let B4 = null; if (API.ensure) try { await API.ensure(pv.from, () => K.toast('جاري تجهيز التقرير…')); } catch (e) { /* المقارنة اختيارية */ } B4 = reportData(pv, bid); const R = reportData(p, bid), where = bid ? branchName(bid) : K.isGlobal() ? 'كل الفروع' : branchName(K.me().branch_id), nm = K.periodName(p);
    const T = (a, v, s, c) => '<div class="zt ' + (c || '') + '"><span>' + a + '</span><b class="num">' + v + '</b>' + (s ? '<small>' + s + '</small>' : '') + '</div>';
    const text = ['تقرير المبيعات، ' + nm, where, 'من ' + nice(p.from) + ' إلى ' + nice(p.to), '', 'صافي المبيعات: ' + money(R.net), 'عدد الفواتير: ' + R.inv, 'مجمل الربح: ' + money(R.profit) + (R.nocost > 0 ? ' (فيه أصناف بدون رأس مال)' : '')].concat(R.branches.length > 1 ? ['', ...R.branches.map(b => b.name + ': ' + money(b.net))] : []).join('\n');
    K.paper({ title: 'تقرير المبيعات', sub: esc(nm) + '، ' + esc(where) + '، من ' + nice(p.from) + ' إلى ' + nice(p.to), kinds: ['مختصر', 'كامل بكل الأصناف'], html: k => K.layout(blocks(R, B4, k), ['تقرير المبيعات، ' + esc(nm), esc(where)]), name: 'تقرير المبيعات ' + (p.from === p.to ? p.from : p.from + ' إلى ' + p.to) + (bid ? ' ' + where : ''), note: text, wa: 'إرسال التقرير بالواتساب',
      side: '<div class="ztiles">' + T('صافي المبيعات', money(R.net), B4.net > 0 ? 'الفترة اللي قبلها <span class="num">' + money(B4.net) + '</span>' : '', 'hero') + T('الفواتير', R.inv) + T('مجمل الربح', money(R.profit)) + '</div>' + (R.nocost > 0 ? '<p class="small warn" style="margin:0">' + costNote(R) + '</p>' : '') });
  }
  Object.assign(K, { reportData, costNote, salesReport });
})();
