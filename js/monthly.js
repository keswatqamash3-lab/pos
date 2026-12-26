// التقرير الشهري الفاخر: ملف بتصميم مجلة لكل شهر، أداء الفروع والأصناف والبائعين والأرباح
(function () {
  'use strict';
  const { $, $$, esc, r2, money, st, can, toast, modal, icon, localDay, App } = K;
  const N = v => '<span class="n">' + v + '</span>';
  const big = n => Math.round(n).toLocaleString('en-US');
  const monthName = ym => new Date(ym + '-15T12:00:00Z').toLocaleDateString('ar-SA-u-ca-gregory-nu-latn', { month: 'long', year: 'numeric' });
  const prevYM = () => { const d = new Date(); const x = new Date(d.getFullYear(), d.getMonth() - 1, 15); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0'); };
  const months = () => { const out = [], d = new Date(); for (let i = 0; i < 12; i++) { const x = new Date(d.getFullYear(), d.getMonth() - i, 15); out.push(x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0')); } return out; };
  const chg = (a, b) => b ? (a - b) / Math.abs(b) * 100 : null;
  const pill = (v, lbl) => v == null ? '<span class="mrp mute">' + lbl + ': لا يوجد</span>' : '<span class="mrp ' + (v >= 0 ? 'up' : 'dn') + '">' + (v >= 0 ? '▲ ' : '▼ ') + Math.abs(v).toFixed(0) + '% ' + lbl + '</span>';
  const pct = (a, b) => b > 0 ? a / b * 100 : 0;
  const H = h => '<span class="m">' + h + '</span>';

  // نسخة التجربة: الأرقام من فواتيرها
  function local(ym) {
    const S = st().sales, inM = (s, m) => localDay(s.at).slice(0, 7) === m, [y, mo] = ym.split('-').map(Number), pd = new Date(y, mo - 2, 15), pym = pd.getFullYear() + '-' + String(pd.getMonth() + 1).padStart(2, '0');
    const sg = s => s.kind === 'invoice' ? 1 : -1, tot = m => { const L = S.filter(s => inM(s, m)); return { net: r2(L.reduce((a, s) => a + sg(s) * s.total, 0)), net_ex: r2(L.reduce((a, s) => a + sg(s) * s.subtotal, 0)), vat: r2(L.reduce((a, s) => a + sg(s) * s.vat, 0)), invoices: L.filter(s => s.kind === 'invoice').length, returns: r2(L.filter(s => s.kind !== 'invoice').reduce((a, s) => a + +s.total, 0)), discount: r2(L.filter(s => s.kind === 'invoice').reduce((a, s) => a + +s.discount, 0)) }; };
    const cur = S.filter(s => inM(s, ym)), ids = new Map(cur.map(s => [s.id, s])), items = (st().sale_items || []).filter(i => ids.has(i.sale_id));
    const P = new Map(); items.forEach(i => { const s = ids.get(i.sale_id), p = K.prod(i.product_id) || {}, k = p.name || i.name, x = P.get(k) || { name: k, category: p.category, unit: p.unit, qty: 0, value: 0 }; x.qty += sg(s) * i.qty; x.value += sg(s) * i.line_total; P.set(k, x); });
    const C = new Map(); [...P.values()].forEach(x => C.set(x.category || 'أخرى', (C.get(x.category || 'أخرى') || 0) + x.value));
    const B = st().branches.map(b => { const L = cur.filter(s => s.branch_id === b.id), Lp = S.filter(s => inM(s, pym) && s.branch_id === b.id); return { id: b.id, name: b.name, target: b.monthly_target, net: r2(L.reduce((a, s) => a + sg(s) * s.total, 0)), invoices: L.filter(s => s.kind === 'invoice').length, returns: 0, prev: r2(Lp.reduce((a, s) => a + sg(s) * s.total, 0)) }; }).filter(b => b.net || b.prev).sort((a, b) => b.net - a.net);
    const D = new Map(); cur.forEach(s => { const d = localDay(s.at); D.set(d, r2((D.get(d) || 0) + sg(s) * s.total)); });
    const PM = new Map(); (st().sale_payments || []).forEach(p => { const s = ids.get(p.sale_id); if (!s) return; const n = K.payName(p.method); PM.set(n, r2((PM.get(n) || 0) + sg(s) * p.amount)); });
    const SL = new Map(); cur.forEach(s => { if (!s.salesperson_id) return; const x = SL.get(s.salesperson_id) || { id: s.salesperson_id, name: K.staffName(s.salesperson_id), branch_id: s.branch_id, net: 0, invoices: 0 }; x.net = r2(x.net + sg(s) * s.total); if (s.kind === 'invoice') x.invoices++; SL.set(s.salesperson_id, x); });
    const c = tot(ym), cogs = r2(items.reduce((a, i) => a + sg(ids.get(i.sale_id)) * i.qty * (+i.unit_cost || 0), 0));
    const hrs = new Map(); cur.filter(s => s.kind === 'invoice').forEach(s => { const h = +new Date(s.at).toLocaleString('en-US', { hour: 'numeric', hourCycle: 'h23', timeZone: 'Asia/Riyadh' }); hrs.set(h, (hrs.get(h) || 0) + 1); });
    return { month: ym + '-01', cur: c, prev: tot(pym), last_year: null, pl: { revenue: c.net_ex, cogs, commissions: 0, expenses: r2((st().expenses || []).filter(e => String(e.date).slice(0, 7) === ym).reduce((a, e) => a + +e.amount, 0)), cash_diff: 0, no_cost: 0 },
      branches: B, days: [...D.entries()].sort().map(([d, net]) => ({ d, net })), products: [...P.values()].sort((a, b) => b.value - a.value).slice(0, 12), categories: [...C.entries()].map(([category, value]) => ({ category, value })).sort((a, b) => b.value - a.value),
      payments: [...PM.entries()].map(([name, amount]) => ({ name, amount })).sort((a, b) => b.amount - a.amount), expenses: [], sellers: [...SL.values()].sort((a, b) => b.net - a.net).slice(0, 5), customers: { new: 0, buyers: new Set(cur.filter(s => s.customer_id).map(s => s.customer_id)).size }, hours: [...hrs.entries()].map(([h, n]) => ({ h, n })) };
  }

  function blocks(R, ym) {
    const c = R.cur, p = R.prev || {}, ly = R.last_year, pl = R.pl || {}, gp = r2((pl.revenue || 0) - (pl.cogs || 0)), op = r2(gp - (pl.commissions || 0) - (pl.expenses || 0) - (pl.cash_diff || 0));
    const avg = c.invoices ? c.net / c.invoices : 0, top = R.branches[0], seller = R.sellers[0], prod = R.products[0];
    const peak = (R.hours || []).slice().sort((a, b) => b.n - a.n)[0], hr = h => { const x = h % 24; return x === 0 ? '12 ص' : x < 12 ? x + ' ص' : x === 12 ? '12 م' : (x - 12) + ' م'; };
    const bestDay = (R.days || []).slice().sort((a, b) => b.net - a.net)[0];
    const insights = [
      top && 'الأعلى مبيعاً ' + esc(top.name) + ' بـ ' + N(big(top.net)) + ' ر.س، يعني ' + N(pct(top.net, c.net).toFixed(0) + '%') + ' من مبيعات الشهر.',
      seller && 'بائع الشهر ' + esc(seller.name) + ' بـ ' + N(big(seller.net)) + ' ر.س من ' + N(seller.invoices) + ' فاتورة.',
      prod && 'أكثر صنف دخّل فلوس: ' + esc(prod.name) + ' (' + N(big(prod.value)) + ' ر.س).',
      bestDay && 'أقوى يوم: ' + esc(new Date(bestDay.d + 'T12:00:00Z').toLocaleDateString('ar-SA-u-ca-gregory-nu-latn', { weekday: 'long', day: 'numeric', month: 'long' })) + ' بـ ' + N(big(bestDay.net)) + ' ر.س.',
      peak && 'أزحم ساعة في الشهر: ' + hr(peak.h) + '، فيها ' + N(peak.n) + ' فاتورة.',
      chg(c.net, p.net) != null && (c.net >= p.net ? 'المبيعات زادت ' : 'المبيعات نقصت ') + N(Math.abs(chg(c.net, p.net)).toFixed(0) + '%') + ' عن الشهر اللي قبله.',
    ].filter(Boolean);
    const cover = '<div class="mrc"><div class="mrcb"><img src="img/logo-white.png" alt=""><div><span>التقرير الشهري</span><b>' + esc(monthName(ym)) + '</b></div></div><div class="mrg"></div>' +
      '<div class="mrh"><span>صافي المبيعات (شامل الضريبة)</span><b>' + N(big(c.net)) + '<small>ر.س</small></b><div>' + pill(chg(c.net, p.net), 'عن الشهر اللي قبله') + (ly ? pill(chg(c.net, ly.net), 'عن نفس الشهر السنة الماضية') : '') + '</div></div>' +
      '<div class="zk mrk"><div class="a"><span>الفواتير</span><b>' + N(big(c.invoices)) + '</b><small>متوسط الفاتورة ' + N(big(avg)) + '</small></div><div><span>المبيعات قبل الضريبة</span><b>' + N(big(c.net_ex)) + '</b><small>الضريبة ' + N(big(c.vat)) + '</small></div><div><span>مجمل الربح</span><b>' + N(big(gp)) + '</b><small>هامش ' + N(pct(gp, pl.revenue).toFixed(0) + '%') + '</small></div><div><span>المرتجعات</span><b>' + N(big(c.returns)) + '</b><small>الخصومات ' + N(big(c.discount)) + '</small></div></div>' +
      '<div class="zs mri"><h4>خلاصة الشهر</h4><ul>' + insights.map(x => '<li>' + x + '</li>').join('') + '</ul></div></div>';
    const B = [{ h: cover }];
    // المبيعات يوم بيوم
    if (R.days.length) { const mx = Math.max(1, ...R.days.map(d => d.net)); B.push({ h: '<div class="zs"><h4>المبيعات يوم بيوم</h4><div class="mrd">' + R.days.map(d => '<div><i style="height:' + Math.max(2, d.net / mx * 100).toFixed(1) + '%"></i><span>' + N(+d.d.slice(8)) + '</span></div>').join('') + '</div></div>' }); }
    if (R.branches.length) { const mx = Math.max(1, ...R.branches.map(b => b.net)); B.push({ t: 'أداء الفروع', c: 'mrb', head: ['الفرع', 'صافي المبيعات', 'الحصة', 'عن الشهر اللي قبله', 'الفواتير', 'الهدف'], rows: R.branches.map(b => ['<b>' + esc(b.name) + '</b><div class="zbar"><i style="width:' + (Math.max(0, b.net) / mx * 100).toFixed(1) + '%"></i></div>', N(money(b.net)), N(pct(b.net, c.net).toFixed(0) + '%'), b.prev ? '<span class="' + (b.net >= b.prev ? 'up' : 'dn') + '">' + N((b.net >= b.prev ? '▲ ' : '▼ ') + Math.abs(chg(b.net, b.prev)).toFixed(0) + '%') + '</span>' : H('جديد'), N(b.invoices), b.target ? N(pct(b.net, b.target).toFixed(0) + '%') : H('—')]) }); }
    if (R.sellers.length) B.push({ t: 'أفضل البائعين', c: 'mrs', head: ['#', 'البائع', 'الفرع', 'الفواتير', 'صافي المبيعات'], rows: R.sellers.map((x, i) => [N(i + 1), '<b>' + esc(x.name) + '</b>', esc(K.branchName(x.branch_id)), N(x.invoices), N(money(x.net))]) });
    if (R.products.length) B.push({ t: 'أكثر الأصناف مبيعاً', c: 'mrpd', head: ['الصنف', 'القسم', 'الكمية', 'القيمة'], rows: R.products.map(x => ['<b>' + esc(x.name) + '</b>', esc(x.category || ''), N(String(+(+x.qty).toFixed(2)) + ' ' + esc(x.unit || '')), N(money(x.value))]) });
    const two = [];
    if (R.categories.length) { const mx = Math.max(1, ...R.categories.map(x => x.value)); two.push('<div class="zs"><h4>المبيعات حسب القسم</h4><div class="mrl">' + R.categories.slice(0, 8).map(x => '<div><span>' + esc(x.category) + '</span><i><u style="width:' + (Math.max(0, x.value) / mx * 100).toFixed(1) + '%"></u></i>' + N(big(x.value)) + '</div>').join('') + '</div></div>'); }
    if (R.payments.length) { const t = R.payments.reduce((a, x) => a + Math.max(0, x.amount), 0); two.push('<div class="zs"><h4>طرق الدفع</h4><div class="mrl">' + R.payments.map(x => '<div><span>' + esc(x.name) + '</span><i><u style="width:' + pct(Math.max(0, x.amount), t).toFixed(1) + '%"></u></i>' + N(pct(x.amount, t).toFixed(0) + '%') + '</div>').join('') + '</div></div>'); }
    if (two.length) B.push({ h: '<div class="z2">' + two.join('') + '</div>' });
    B.push({ h: '<div class="z2"><div class="zs"><h4>الأرباح التقديرية</h4><div class="zl"><span>المبيعات قبل الضريبة</span>' + N(money(pl.revenue)) + '<span>تكلفة البضاعة المباعة</span>' + N(money(-pl.cogs)) + '<b>مجمل الربح</b>' + N(money(gp)) + '<span>عمولات البائعين</span>' + N(money(-(pl.commissions || 0))) + '<span>المصروفات التشغيلية</span>' + N(money(-(pl.expenses || 0))) + (pl.cash_diff ? '<span>فروقات الصندوق</span>' + N(money(-pl.cash_diff)) : '') + '<b>صافي الربح التشغيلي</b>' + N(money(op)) + '</div>' + (pl.no_cost ? '<div class="zn">' + N(pl.no_cost) + ' صنف انباع بدون تكلفة مسجلة، فالربح الحقيقي أقل من المعروض. أكمل التكاليف من صفحة المخزون.</div>' : '') + '</div>' +
      '<div class="zs"><h4>العملاء والمصروفات</h4><div class="zl"><span>عملاء جدد سجلوا</span>' + N(R.customers.new) + '<span>عملاء مسجلين اشتروا</span>' + N(R.customers.buyers) + (R.expenses || []).slice(0, 6).map(e => '<span>' + esc(e.name) + '</span>' + N(money(e.amount))).join('') + '</div></div></div>' });
    return B;
  }

  K.monthlyReport = async ym => {
    ym = ym || prevYM(); toast('جاري تجهيز التقرير…');
    let R; try { R = API.live ? await API.ask('monthly_report', ym + '-01') : local(ym); } catch (e) { return toast(e.userMessage || e.message, true); }
    if (!R.cur.invoices) return toast('ما فيه مبيعات في ' + monthName(ym), true);
    const c = R.cur, p = R.prev || {}, ch = chg(c.net, p.net);
    K.paper({ title: 'التقرير الشهري · ' + esc(monthName(ym)), sub: 'كل الفروع · بتصميم جاهز للطباعة والمشاركة', html: () => K.layout(blocks(R, ym), ['التقرير الشهري', esc(monthName(ym))]),
      name: ('التقرير الشهري ' + monthName(ym)).normalize('NFC'), wa: 'إرسال التقرير بالواتساب',
      note: 'التقرير الشهري لكسوة قماش · ' + monthName(ym) + '\nصافي المبيعات: ' + money(c.net) + ' ر.س' + (ch != null ? ' (' + (ch >= 0 ? '+' : '') + ch.toFixed(0) + '% عن الشهر اللي قبله)' : '') + '\nالفواتير: ' + c.invoices,
      side: '<div class="zl"><span>صافي المبيعات</span>' + N(money(c.net)) + '<span>الفواتير</span>' + N(c.invoices) + R.branches.slice(0, 6).map(b => '<span>' + esc(b.name) + '</span>' + N(money(b.net))).join('') + '</div>' });
  };
  // اختيار الشهر
  K.monthlyPick = () => {
    const d = modal('<h2>التقرير الشهري</h2><label class="f">الشهر<select id="mm">' + months().map(m => '<option value="' + m + '"' + (m === prevYM() ? ' selected' : '') + '>' + monthName(m) + (m === months()[0] ? ' (لين اليوم)' : '') + '</option>').join('') + '</select></label><div class="row end"><button class="btn" data-close>إلغاء</button><button class="btn pri" id="ok">' + icon('reports') + 'عرض التقرير</button></div>');
    $('#ok', d.el).onclick = () => { const v = $('#mm', d.el).value; d.close(); K.monthlyReport(v); };
  };
})();
