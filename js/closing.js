// إقفال الكاشير: ملخص اليوم، عدّ الدرج، وتقرير الإقفال (PDF وطباعة وواتساب)
(function () {
  'use strict';
  const { $, $$, esc, r2, money, sar, qtyf, dt, dshort, localDay, st, me, can, opt, App, branchName, staffName, prod, payName, payMethods, modal, toast, run, icon, render, table, tr, Views } = K;
  const ui = App.ui, DEN = [500, 200, 100, 50, 20, 10, 5, 2, 1, 0.5, 0.25];
  const num = v => { const x = +K.digits(v).replace(/,/g, '').replace(/[^\d.]/g, ''); return isFinite(x) ? r2(x) : 0; };
  const N = v => '<span class="n">' + v + '</span>';
  const time = iso => new Date(iso).toLocaleTimeString('ar-SA-u-nu-latn', { timeZone: 'Asia/Riyadh', hour: 'numeric', minute: '2-digit' });
  const add = (a, f) => r2(a.reduce((x, v) => x + (+f(v) || 0), 0));
  const inv = (n, w) => n === 1 ? 'فاتورة وحدة' : n === 2 ? 'فاتورتين' : w(n) + (n > 2 && n < 11 ? ' فواتير' : ' فاتورة'), W = n => '<span class="num">' + n + '</span>';
  const GROUP = { cash: 'نقداً', card: 'الشبكة', transfer: 'تحويل بنكي', wallet: 'المحافظ', installment: 'التقسيط', deposit: 'عربون ورصيد عملاء' };

  // ---------- كل أرقام الوردية ----------
  function dataOf(sh) {
    const S = st(), s = API.shiftSummary(S, sh), sales = S.sales.filter(x => x.shift_id === sh.id).sort((a, b) => a.at < b.at ? -1 : 1), ids = new Map(sales.map(x => [x.id, x]));
    const items = S.sale_items.filter(i => ids.has(i.sale_id)), pays = S.sale_payments.filter(p => ids.has(p.sale_id)); const sg = x => x.kind === 'invoice' ? 1 : -1;
    const kind = c => c === 'cash' ? 'cash' : c === 'deposit' || c === 'credit' ? 'deposit' : (payMethods(true).find(m => m.code === c) || {}).kind || 'card';
    const ways = {}; Object.entries(s.payments).forEach(([k, v]) => { const back = k.startsWith('refund_'), c = back ? k.slice(7) : k; const w = ways[c] = ways[c] || { c, name: payName(c), kind: kind(c), in: 0, out: 0 }; w[back ? 'out' : 'in'] += +v; });
    const way = Object.values(ways).map(w => Object.assign(w, { net: r2(w.in - w.out), n: new Set(pays.filter(p => p.method === w.c && ids.get(p.sale_id).kind === 'invoice').map(p => p.sale_id)).size })).sort((a, b) => b.net - a.net);
    const grp = k => add(way.filter(w => w.kind === k), w => w.net);
    const team = new Map(); sales.forEach(x => { const k = x.salesperson_id || '', t = team.get(k) || { id: k, name: k ? staffName(k) : 'بدون بائع', n: 0, net: 0 }; if (x.kind === 'invoice') t.n++; t.net = r2(t.net + sg(x) * x.total); team.set(k, t); });
    const goods = new Map(); items.forEach(i => { const x = ids.get(i.sale_id), k = i.product_id || i.name, g = goods.get(k) || { name: i.name, unit: (prod(i.product_id) || {}).unit || '', q: 0, v: 0 }; g.q = Math.round((g.q + sg(x) * i.qty) * 1000) / 1000; g.v = r2(g.v + sg(x) * i.line_total); goods.set(k, g); });
    // المبيعات حسب القسم: أطقم الصلاة والسجاد، والأقمشة، والباقي
    const cats = new Map(); items.forEach(i => { const x = ids.get(i.sale_id), p = prod(i.product_id) || {}, k = catOf(p), c = cats.get(k) || { k, v: 0, pc: 0, m: 0, inv: new Set() }; const q = sg(x) * i.qty; c.v = r2(c.v + sg(x) * i.line_total); if (p.unit === 'متر') c.m = Math.round((c.m + q) * 100) / 100; else c.pc = Math.round((c.pc + q) * 100) / 100; if (x.kind === 'invoice') c.inv.add(x.id); cats.set(k, c); });
    const L = K.drawerMoves(sh), mv = S.cash_moves.filter(m => m.shift_id === sh.id), out = k => add(mv.filter(m => m.move_type === 'withdrawal' && (m.kind || 'bank') === k), m => m.amount); const hand = out('handover'), bank = out('bank'), owner = out('owner'), rvOut = out('resv'), rvIn = add(mv.filter(m => m.move_type === 'deposit' && m.kind === 'resv'), m => m.amount);
    const net = r2(s.sales_total - s.returns_total), closed = sh.status === 'closed', exp = closed ? +sh.expected_cash : s.expected_cash;
    const who = [...new Set(mv.filter(m => m.move_type === 'withdrawal' && m.kind === 'handover' && m.receiver).map(m => m.receiver))].join('، ');
    const flow = [['بداية الدرج (الافتتاحية)', +sh.opening_cash, 1], ['مبيعات نقداً', s.cash_in], s.cash_refunds && ['مرتجعات نقداً', -s.cash_refunds], r2(s.deposits - rvIn) && ['إضافة نقد للدرج', r2(s.deposits - rvIn)], rvIn && ['عربون حجوزات نقداً', rvIn], rvOut && ['إرجاع عربون حجوزات', -rvOut], hand && ['استلمتها الإدارة' + (who ? ' (' + who + ')' : ''), -hand], bank && ['إيداع في البنك', -bank], owner && ['مسحوبات شخصية للمالك', -owner], r2(s.withdrawals - hand - bank - owner - rvOut) && ['سحوبات', -r2(s.withdrawals - hand - bank - owner - rvOut)], s.cash_expenses && ['مصروفات من الدرج', -s.cash_expenses]].filter(Boolean);
    return { sh, s, sales, closed, net, exp, way, flow, L, hand, cash: grp('cash'), card: grp('card'), other: ['transfer', 'wallet', 'installment', 'deposit'].map(k => [GROUP[k], grp(k)]).filter(x => x[1]), team: [...team.values()].sort((a, b) => b.net - a.net), cats: [...cats.values()].map(c => Object.assign(c, { n: c.inv.size })), goods: [...goods.values()].sort((a, b) => b.v - a.v), vat: add(sales, x => sg(x) * x.vat),
      disc: add(items.filter(i => ids.get(i.sale_id).kind === 'invoice'), i => Math.max(0, i.qty * i.unit_price - i.line_total)), full: sales.filter(x => x.kind === 'invoice').length === s.invoices, pays: id => pays.filter(p => p.sale_id === id).map(p => payName(p.method)).join(' + '), diff: closed ? +sh.cash_diff : null };
  }
  // وردية قديمة: فواتيرها تنسحب من القاعدة أول
  async function ready(sh) { if (API.ensure) try { await API.ensure(localDay(sh.opened_at)); } catch (e) { toast('ما قدرنا نجيب تفاصيل الفواتير، تأكد من الإنترنت', true); } return dataOf(sh); }
  const diffTxt = v => !v ? 'مطابق' : v < 0 ? 'ناقص' : 'زايد', diffCls = v => !v ? 'ok' : v < 0 ? 'bad' : 'warn';
  const shareOf = (v, all) => all > 0 ? Math.max(0, Math.min(100, v / all * 100)) : 0;

  // ---------- الملخص على الشاشة ----------
  const sellersOf = T => T.filter(t => t.id), topId = T => { const P = sellersOf(T); return P.length ? P.reduce((a, b) => b.net > a.net ? b : a).id : ''; }, lowId = T => { const P = sellersOf(T); if (P.length < 2) return ''; const l = P.reduce((a, b) => b.net < a.net ? b : a); return l.net === Math.max(...P.map(t => t.net)) ? '' : l.id; };
  function sumHtml(z) {
    const tile = (t, v, sub, cls) => '<div class="zt ' + (cls || '') + '"><span>' + t + '</span><b class="num">' + money(v) + '</b>' + (sub ? '<small>' + sub + '</small>' : '') + '</div>';
    const cards = z.way.filter(w => w.kind === 'card').map(w => esc(w.name) + ' <span class="num">' + money(w.net) + '</span>').join('، ');
    return '<div class="ztiles">' + tile('صافي المبيعات', z.net, inv(z.s.invoices, W) + (z.s.returns ? '، مرتجع <span class="num">' + money(z.s.returns_total) + '</span>' : ''), 'hero') + tile('الشبكة', z.card, cards) + tile('النقد', z.cash) + z.other.map(x => tile(x[0], x[1])).join('') + '</div>' +
      '<section><h3>حركة النقد في الدرج</h3><div class="zflow">' + z.flow.map(f => '<span>' + esc(f[0]) + '</span><b class="num' + (f[1] < 0 ? ' bad' : '') + '">' + money(f[1]) + '</b>').join('') + '<span class="t">' + (z.closed ? 'كان لازم يكون في الدرج' : 'لازم يكون في الدرج الحين') + '</span><b class="num t">' + money(z.exp) + '</b>' + (z.closed ? '<span>آخر اليوم في الدرج (المعدود)</span><b class="num">' + money(z.sh.counted_cash) + '</b><span>الفرق</span><b class="num ' + diffCls(z.diff) + '">' + diffTxt(z.diff) + (z.diff ? ' ' + money(Math.abs(z.diff)) : '') + '</b>' : '') + '</div></section>' +
      (z.team.length ? '<section><h3>مبيعات الموظفين</h3><div class="zteam">' + z.team.map(t => '<div' + (t.id && t.id === topId(z.team) ? ' class="tp"' : t.id && t.id === lowId(z.team) ? ' class="lw"' : '') + '><span>' + (t.id && t.id === topId(z.team) ? '🏆 ' : '') + esc(t.name) + ' <small class="mute">' + inv(t.n, W) + '</small>' + (t.id && t.id === topId(z.team) ? ' <em class="ztg">الأكثر مبيعًا</em>' : t.id && t.id === lowId(z.team) ? ' <em class="ztg">الأقل مبيعًا</em>' : '') + '</span><b class="num">' + money(t.net) + '</b><i><u style="width:' + shareOf(t.net, z.net).toFixed(1) + '%"></u></i></div>').join('') + '</div></section>' : '') +
      (z.L.length ? '<section><h3>المصروفات والسحوبات</h3><div class="zflow">' + z.L.map(x => '<span>' + esc(x.t) + '<small class="mute"> ' + time(x.at) + (x.s ? '، ' + esc(x.s) : '') + '</small></span><b class="num' + (x.a < 0 ? ' bad' : '') + '">' + money(x.a) + '</b>').join('') + '</div></section>' : '');
  }

  // ---------- نافذة الإقفال ----------
  function closeShiftDialog(sh, o = {}) {
    if (!sh || K.viewOnly('إقفال الكاشير')) return; const z = dataOf(sh), mine = !can('cashier') || sh.opened_by === me().id; let way = 'den', counted = 0, typed = false;
    const warn = [o.cart && 'فيه فاتورة مفتوحة ما اندفعت للحين', o.held && 'عندك ' + (o.held === 1 ? 'فاتورة معلقة' : o.held + ' فواتير معلقة')].filter(Boolean);
    const d = modal('<div class="row between zhd"><div><h2>إقفال الكاشير</h2><p class="mute small" style="margin:0">' + esc(branchName(sh.branch_id)) + '، ' + esc(sh.register_name) + '، فتحه ' + esc(staffName(sh.opened_by)) + ' ' + dt(sh.opened_at) + '</p></div><button class="btn sm ghost" data-close>رجوع للبيع</button></div>' + (warn.length ? '<div class="demo-bar" style="margin:0">' + warn.join('، و') + '.</div>' : '') +
      '<div class="zcols"><div class="zsum">' + sumHtml(z) + '</div><div class="zcount"><h3>كم المبلغ اللي في الدرج؟</h3><p class="small mute" style="margin:-6px 0 0">عدّ كل النقد اللي في الدرج واكتب المبلغ كامل.</p><label class="f zbig">المبلغ الموجود في الدرج (ر.س)<input id="zc" inputmode="decimal" dir="ltr" autocomplete="off" placeholder="0.00"></label>' +
      '<div class="zdif"><span>لازم يكون</span><b class="num">' + money(z.exp) + '</b><span>المعدود</span><b class="num" id="cnt">0.00</b><span>الفرق</span><b id="dif">—</b></div><label class="f" id="ntw">ملاحظة <span class="small mute" id="ntl">(اختياري)</span><textarea id="nt" maxlength="300" rows="2" placeholder="إذا فيه فرق: اكتب سببه، مثلاً باقي ما انرد أو مبلغ زايد من زبون"></textarea></label>' + (mine ? '<button class="btn pri" id="ok">' + icon('lock') + 'إقفال الكاشير</button>' : '<p class="small bad" style="margin:0">هذا الكاشير فتحه ' + esc(staffName(sh.opened_by)) + '، وهو أو مدير الفرع يقفله.</p>') +
      '<div class="row zmore"><button class="btn sm" data-q="x">عرض تقرير الوردية</button></div></div></div>', { noFocus: true, wide: true }); d.el.firstElementChild.classList.add('zdlg');
    const upd = () => {
      counted = num($('#zc', d.el).value); typed = !!$('#zc', d.el).value.trim();
      $('#cnt', d.el).textContent = money(counted); const e = $('#dif', d.el), df = r2(counted - z.exp); e.className = typed ? diffCls(df) : 'mute'; e.innerHTML = typed ? diffTxt(df) + (df ? ' <span class="num">' + money(Math.abs(df)) + '</span>' : '') : '—';
      const need = typed && !!df; $('#ntl', d.el).textContent = need ? '(اكتب سبب الفرق)' : '(اختياري)'; $('#ntl', d.el).className = 'small ' + (need ? 'bad' : 'mute');
    };
    $('#zc', d.el).oninput = upd; setTimeout(() => { try { $('#zc', d.el).focus(); } catch (e) { /* */ } }, 60);
    $$('[data-q]', d.el).forEach(b => b.onclick = () => zReport(sh));
    const go = async () => { try { const s = await run('close_shift', sh.id, counted, $('#nt', d.el).value.trim()); d.close(); render(); zReport(s, true); } catch (e) { /* الرسالة طلعت */ } };
    const ok = $('#ok', d.el); if (ok) ok.onclick = () => {
      if (!typed) return toast('اكتب المبلغ اللي في الدرج أول. إذا الدرج فاضي اكتب 0', true); const df = r2(counted - z.exp); if (!df) return go(); if ($('#nt', d.el).value.trim().length < 3) { toast('فيه فرق ' + money(Math.abs(df)) + ' ر.س. اكتب سببه في الملاحظة', true); $('#nt', d.el).focus(); return; }
      const w = modal('<h2>الدرج ' + diffTxt(df) + ' <span class="num">' + money(Math.abs(df)) + '</span> ر.س</h2><p class="mute" style="margin:0">لازم يكون <b class="num">' + money(z.exp) + '</b>، والمعدود <b class="num">' + money(counted) + '</b>. الفرق يتسجل على هذا الإقفال مع السبب اللي كتبته.</p><div class="row end"><button class="btn" data-close>أعدّ مرة ثانية</button><button class="btn pri" id="y">إقفال مع الفرق</button></div>', { noFocus: true }); $('#y', w.el).onclick = () => { w.close(); go(); };
    };
  }

  // ---------- ورقة التقرير A4 ----------
  const bandOf = z => '<div class="zb"><img src="img/logo-white.png" alt=""><div class="t"><b>' + (z.closed ? 'تقرير إقفال الكاشير' : 'تقرير الوردية (الكاشير مفتوح)') + '</b><span>' + esc(branchName(z.sh.branch_id)) + '، ' + esc(z.sh.register_name) + '</span></div></div><div class="zg"></div>';
  // مبيعات الموظفين: الأكثر مبيعًا والأقل مبيعًا ثم ترتيب الكل
  function teamHtml(team, net, when, scope) {
    scope = scope || 'الفرع';
    const P = team.filter(t => t.id), ini = n => esc((n || '؟').trim().charAt(0)), pct = v => N(shareOf(v, net).toFixed(0) + '%'), and = l => l.map(t => esc(t.name)).join(' و');
    const hi = P.length ? Math.max(...P.map(t => t.net)) : 0, lo = P.length ? Math.min(...P.map(t => t.net)) : 0, two = P.length > 1 && hi !== lo;
    const best = P.length ? P.filter(t => t.net === hi) : [], least = two ? P.filter(t => t.net === lo) : [], avg = P.length ? r2(add(P, t => t.net) / P.length) : 0, max = Math.max(1, ...team.map(t => t.net));
    const card = (cls, l, tag, nt) => '<div class="zcard ' + cls + '"><span class="zav">' + ini(l[0].name) + '</span><span class="zbg">' + tag + '</span><div class="znm">' + and(l) + ' <small>' + inv(l[0].n, N) + '</small></div><div class="zam"><b>' + N(money(l[0].net)) + '</b><small>ريال، ' + pct(l[0].net) + ' من مبيعات ' + scope + '</small></div><div class="znt">' + nt + '</div></div>';
    const cnt = n => N(n) + (n === 1 ? ' موظف اشتغل ' : n < 11 ? ' موظفين اشتغلوا ' : ' موظف اشتغلوا ');
    let i = 0;
    const rows = team.map(t => { const b = t.id && best.includes(t), w = t.id && least.includes(t); if (t.id) i++;
      return '<div class="zrw' + (b ? ' b1' : w ? ' lz' : '') + (t.id ? '' : ' nb') + '"><span class="zno">' + (t.id ? N(i) : '') + '</span><span class="zsa">' + (t.id ? ini(t.name) : '—') + '</span><span class="zwn"><b>' + esc(t.name) + '</b>' + (b ? '<span class="zbd">🏆 الأكثر مبيعًا</span>' : w ? '<span class="zbd">الأقل مبيعًا</span>' : '') + '</span><span class="zin">' + inv(t.n, N) + '</span><span class="zv2">' + N(money(t.net)) + '</span><span class="zpc"><span class="zbx"><i style="width:' + (Math.max(0, t.net) / max * 100).toFixed(1) + '%"></i></span>' + pct(t.net) + '</span></div>'; }).join('');
    return '<div class="zs zT"><div class="zTh"><h4>مبيعات الموظفين</h4>' + (P.length ? '<small>' + cnt(P.length) + when + '</small>' : '') + '</div>' +
      (best.length ? '<div class="zpod' + (least.length ? '' : ' one') + '">' + card('best', best, 'الأكثر مبيعًا ' + when, 'ما شاء الله، أعلى مبيعات في ' + scope + ' ' + when + '. شكرًا على المجهود 👏') + (least.length ? card('least', least, 'الأقل مبيعًا ' + when, 'أقل من متوسط الفريق بـ ' + N(money(r2(avg - lo))) + ' ريال، يحتاج متابعة ودعم.') : '') + '</div>' : '') +
      '<div class="zrk">' + rows + '</div>' + (P.length > 1 ? '<div class="zavg"><span>متوسط الموظف: <b>' + N(money(avg)) + '</b></span><span>الترتيب حسب صافي المبيعات بعد المرتجعات</span></div>' : '') + '</div>';
  }
  function blocks(z, detail) {
    const { sh, s } = z, sec = (t, h) => ({ h: '<div class="zs"><h4>' + t + '</h4>' + h + '</div>' }); const kv = (a, b) => '<div><span>' + a + '</span><b>' + b + '</b></div>';
    const tile = (t, v, sub, c) => '<div class="' + (c || '') + '"><span>' + t + '</span><b>' + N(money(v)) + '</b><small>' + (sub || '&nbsp;') + '</small></div>'; const max = Math.max(1, ...z.team.map(t => t.net));
    const B = [{ h: bandOf(z) + '<div class="zi">' + kv(z.closed ? 'رقم الإقفال' : 'رقم الوردية', N(esc(sh.no))) + kv('الفتح', dt(sh.opened_at)) + kv(z.closed ? 'الإقفال' : 'وقت التقرير', dt(z.closed ? sh.closed_at : new Date().toISOString())) + kv(z.closed ? 'أقفله' : 'فتحه', esc(staffName(z.closed ? sh.closed_by : sh.opened_by))) + '</div>' },
      { h: '<div class="zk">' + tile('صافي المبيعات', z.net, inv(s.invoices, N), 'a') + tile('مبيعات الشبكة', z.card, N(shareOf(z.card, z.net).toFixed(0) + '%') + ' من المبيعات') + tile('مبيعات النقد', z.cash, N(shareOf(z.cash, z.net).toFixed(0) + '%') + ' من المبيعات') + tile('متوسط الفاتورة', s.invoices ? s.sales_total / s.invoices : 0) + '</div>' },
      { h: '<div class="z2"><div class="zs"><h4>المبيعات</h4><div class="zl">' + [['إجمالي المبيعات', s.sales_total], ['المرتجعات' + (s.returns ? ' (' + N(s.returns) + ')' : ''), -s.returns_total], z.full && z.disc ? ['خصومات ضمن الفواتير', z.disc, 1] : 0, z.full ? ['ضريبة القيمة المضافة ضمنها', z.vat, 1] : 0].filter(Boolean).map(r => '<span' + (r[2] ? ' class="m"' : '') + '>' + r[0] + '</span>' + N(money(r[1]))).join('') + '<b>الصافي</b><b class="n">' + money(z.net) + '</b></div></div>' +
        '<div class="zs"><h4>طرق الدفع</h4><div class="zl">' + (z.way.length ? z.way.map(w => '<span>' + (K.payLogo ? K.payLogo(w.name, 'sm') : '') + esc(w.name) + (z.full && w.n ? ' <i>' + N(w.n) + '</i>' : '') + '</span>' + N(money(w.net))).join('') : '<span class="m">ما فيه مبيعات</span><span></span>') + '<b>المجموع</b><b class="n">' + money(add(z.way, w => w.net)) + '</b></div></div></div>' },
      { h: '<div class="zs"><h4>النقد في الدرج</h4><div class="zc"><div class="zl">' + z.flow.map(f => '<span>' + esc(f[0]) + '</span>' + N(money(f[1]))).join('') + '<b>لازم يكون في الدرج</b><b class="n">' + money(z.exp) + '</b></div><div class="zv"><span>بداية اليوم</span><b>' + N(money(sh.opening_cash)) + '</b><span>آخر اليوم (المعدود)</span><b>' + (z.closed ? N(money(sh.counted_cash)) : 'ما انعد للحين') + '</b>' + (z.closed ? '<span>الصافي نقدًا (بدون الافتتاحية)</span><b>' + N(money(r2(sh.counted_cash - sh.opening_cash))) + '</b>' : '') + '<div class="zx ' + (z.closed ? diffCls(z.diff) : '') + '"><span>الفرق</span><b>' + (z.closed ? diffTxt(z.diff) + (z.diff ? ' ' + N(money(Math.abs(z.diff))) : '') : '—') + '</b></div></div></div></div>' }];
    if (catsHtml(z.cats)) B.push({ h: catsHtml(z.cats) });
    if (z.team.length) B.push({ h: teamHtml(z.team, z.net, 'اليوم') });
    if (z.L.length) B.push({ t: 'المصروفات والسحوبات', c: 'mv', head: ['البيان', 'الوقت', 'المبلغ'], rows: z.L.map(x => ['<b>' + esc(x.t) + '</b>' + (x.s ? ' <span class="m">' + esc(x.s) + '</span>' : ''), time(x.at), N(money(x.a))]) });
    if (sh.note || z.diff) B.push(sec(z.diff ? 'سبب الفرق (' + diffTxt(z.diff) + ' ' + money(Math.abs(z.diff)) + ')' : 'ملاحظة', '<p>' + (sh.note ? esc(sh.note) : '<span class="m">ما انكتب سبب</span>') + '</p>'));
    if (detail && z.sales.length) B.push({ nl: 1, t: 'الفواتير (' + N(z.sales.length) + ')', c: 'inv', head: ['الفاتورة', 'الوقت', 'البائع', 'الدفع', 'المبلغ'], rows: z.sales.map(x => [N(esc(x.no)) + (x.kind === 'invoice' ? '' : ' <span class="m">مرتجع</span>'), time(x.at), esc(x.salesperson_id ? staffName(x.salesperson_id) : '—'), esc(z.pays(x.id) || '—'), N(money(x.kind === 'invoice' ? x.total : -x.total))]) });
    return B;
  }
  // يوزع المحتوى على صفحات A4 بقياسه الحقيقي، وعناوين الجداول تتكرر في كل صفحة
  async function layout(list, slim) {
    await Promise.all([400, 500, 600, 700].map(w => document.fonts.load(w + ' 14px Readex', 'تقرير 0123').catch(() => 0)));
    const host = document.createElement('div'); host.style.cssText = 'position:fixed;left:-12000px;top:0;width:820px'; host.setAttribute('aria-hidden', 'true'); document.body.appendChild(host);
    const pages = []; let body, page; const over = () => body.scrollHeight > body.clientHeight + 1;
    const fresh = first => { page = document.createElement('div'); page.className = 'zp'; page.innerHTML = '<div class="zm"></div><div class="zf"></div>'; host.appendChild(page); pages.push(page); body = page.firstChild; if (!first) body.insertAdjacentHTML('beforeend', '<div class="zh"><b>' + slim[0] + '</b><span>' + slim[1] + '</span></div>'); };
    const el = h => { const t = document.createElement('div'); t.innerHTML = h; const n = [...t.childNodes]; n.forEach(x => body.appendChild(x)); return n; };
    try {
      fresh(true);
      list.forEach(b => {
        if (b.nl) fresh(); if (b.h) { const n = el(b.h); if (over()) { n.forEach(x => x.remove()); fresh(); el(b.h); } return; }
        const start = cont => { const [s] = el('<div class="zs"><h4>' + b.t + (cont ? ' <small>تابع</small>' : '') + '</h4><table class="' + b.c + '"><thead><tr>' + b.head.map(h => '<th>' + h + '</th>').join('') + '</tr></thead><tbody></tbody></table></div>'); return s; };
        let s = start(), tb = $('tbody', s); b.rows.forEach((r, i) => { const put = () => { const x = document.createElement('tr'); x.innerHTML = r.map(c => '<td>' + c + '</td>').join(''); tb.appendChild(x); return x; }; const x = put(); if (!over()) return; x.remove(); const few = i > 0 && i < 3 && i < b.rows.length; if (i < 3) s.remove(); fresh(); s = start(i > 2); tb = $('tbody', s); if (few) b.rows.slice(0, i).forEach(q => { const y = document.createElement('tr'); y.innerHTML = q.map(c => '<td>' + c + '</td>').join(''); tb.appendChild(y); }); put(); });
      });
      pages.forEach((p, i) => { p.lastChild.innerHTML = '<span>' + esc(st().settings.company_name) + (API.live ? '' : '، نسخة تجريبية') + '</span><span>صفحة ' + N(i + 1) + ' من ' + N(pages.length) + '</span>'; });
      return host.innerHTML;
    } finally { host.remove(); }
  }
  const sheets = (z, detail) => layout(blocks(z, detail), [esc(branchName(z.sh.branch_id)) + '، ' + esc(z.sh.register_name), 'إقفال ' + N(esc(z.sh.no))]);
  const brClean = id => String(branchName(id) || '').replace(/[()]/g, ' ').replace(/\s+/g, ' ').trim();
  // «27 ديسمبر 2026»: الشهر بالاسم حتى ما ينقلب ترتيب التاريخ مع العربي
  const fileDay = d => new Date(d).toLocaleDateString('ar-SA-u-nu-latn-ca-gregory', { timeZone: 'Asia/Riyadh', day: 'numeric', month: 'long', year: 'numeric' }).replace(/[\u200e\u200f]/g, '').replace(/،/g, '').replace(/\s+/g, ' ').trim();
  const docName = z => ((z.closed ? 'إقفال ' : 'تقرير وردية ') + brClean(z.sh.branch_id) + ' - ' + fileDay(z.closed ? z.sh.closed_at : new Date())).normalize('NFC');
  const pdfOf = async (z, detail) => K.buildPDF(await K.snap(await sheets(z, detail), 2.5), docName(z));
  const note = z => [(z.closed ? 'إقفال الكاشير' : 'تقرير الوردية') + ' ' + z.sh.no, branchName(z.sh.branch_id) + '، ' + dt(z.closed ? z.sh.closed_at : new Date().toISOString()), '', 'صافي المبيعات: ' + money(z.net), 'الشبكة: ' + money(z.card), 'النقد: ' + money(z.cash)].concat(z.other.map(x => x[0] + ': ' + money(x[1])), z.s.cash_expenses ? ['المصروفات: ' + money(z.s.cash_expenses)] : [], z.hand ? ['استلمت الإدارة: ' + money(z.hand)] : [], z.closed ? ['في الدرج آخر اليوم: ' + money(z.sh.counted_cash), 'الفرق: ' + diffTxt(z.diff) + (z.diff ? ' ' + money(Math.abs(z.diff)) : '')] : [], z.sh.note ? [(z.diff ? 'سبب الفرق: ' : 'ملاحظة: ') + z.sh.note] : []).join('\n');
  function share(title, name, text, make) {
    let last = ''; try { last = localStorage.getItem('kiswa-zwa') || ''; } catch (e) { /* */ }
    K.shareDoc({ title, name, phone: last, anyone: true, pdfOnly: true, doc: 'التقرير', make, sent: v => { try { localStorage.setItem('kiswa-zwa', v); } catch (e) { /* */ } } });
  }
  // ---------- تقرير الإقفالات لفترة: صفحة ملخص ثم صفحة لكل فرع (بدون الأصناف) ----------
  const dayTxt = d => new Date(d + 'T12:00:00+03:00').toLocaleDateString('ar-SA-u-nu-latn-ca-gregory', { timeZone: 'Asia/Riyadh', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const perTxt = p => p.from === p.to ? dayTxt(p.from) : dayTxt(p.from) + ' إلى ' + dayTxt(p.to);
  const dif = v => '<span class="' + diffCls(v) + '">' + diffTxt(v) + (v ? ' ' + N(money(Math.abs(v))) : '') + '</span>';
  // يجمع إقفالات فرع واحد في رقم واحد
  function merge(Z) {
    const T = f => add(Z, f), way = new Map(), team = new Map();
    Z.forEach(z => { z.way.forEach(w => { const x = way.get(w.c) || { name: w.name, net: 0, n: 0 }; x.net = r2(x.net + w.net); x.n += w.n; way.set(w.c, x); }); z.team.forEach(t => { const x = team.get(t.id) || { id: t.id, name: t.name, net: 0, n: 0 }; x.net = r2(x.net + t.net); x.n += t.n; team.set(t.id, x); }); });
    return { Z, n: Z.length, net: T(z => z.net), card: T(z => z.card), cash: T(z => z.cash), sales: T(z => z.s.sales_total), ret: T(z => z.s.returns_total), inv: T(z => z.s.invoices), rets: T(z => z.s.returns), vat: T(z => z.vat), disc: T(z => z.disc), exps: T(z => z.s.cash_expenses), hand: T(z => z.hand), diff: T(z => z.diff), full: Z.every(z => z.full),
      way: [...way.values()].sort((a, b) => b.net - a.net), team: [...team.values()].sort((a, b) => b.net - a.net), cats: mergeCats(Z.map(z => z.cats || [])), open: +Z[0].sh.opening_cash, counted: +Z[Z.length - 1].sh.counted_cash, exp: T(z => z.exp) };
  }
  const kv = (a, b) => '<div><span>' + a + '</span><b>' + b + '</b></div>';
  const tile = (t, v, sub, c) => '<div class="' + (c || '') + '"><span>' + t + '</span><b>' + N(money(v)) + '</b><small>' + (sub || '&nbsp;') + '</small></div>';
  const band = (t, sub) => '<div class="zb"><img src="img/logo-white.png" alt=""><div class="t"><b>' + t + '</b><span>' + sub + '</span></div></div><div class="zg"></div>';
  const kpis = (m, first) => '<div class="zk">' + tile(first, m.net, inv(m.inv, N) + (m.rets ? '، ' + N(m.rets) + ' مرتجع' : ''), 'a') + tile('مبيعات الشبكة', m.card, N(shareOf(m.card, m.net).toFixed(0) + '%') + ' من المبيعات') + tile('مبيعات النقد', m.cash, N(shareOf(m.cash, m.net).toFixed(0) + '%') + ' من المبيعات') + tile('متوسط الفاتورة', m.inv ? m.sales / m.inv : 0) + '</div>';
  const CATS = [['prayer', 'أطقم الصلاة والسجاد', 'prayer'], ['fabric', 'الأقمشة', 'fabric'], ['other', 'إكسسوارات وهدايا', 'other']];
  function catOf(p) { const c = p.category || ''; if (/صلاة|سجاد/.test(c) || /سجاد|جلال|جلباب|شرشف|شراشف/.test(p.name || '') && !/قماش|أقمشة/.test(c)) return 'prayer'; if (c === 'إكسسوارات' || c === 'بوكسات هدايا') return 'other'; return 'fabric'; }
  function mergeCats(list) { const M = new Map(); list.forEach(cs => cs.forEach(c => { const x = M.get(c.k) || { k: c.k, v: 0, pc: 0, m: 0, n: 0 }; x.v = r2(x.v + c.v); x.pc = Math.round((x.pc + c.pc) * 100) / 100; x.m = Math.round((x.m + c.m) * 100) / 100; x.n += c.n; M.set(c.k, x); })); return [...M.values()]; }
  function catsHtml(cats, scope) {
    const tot = add(cats, c => c.v); if (!cats.length || !tot) return '';
    const qty = c => [c.pc ? N(String(+c.pc.toFixed(2))) + ' قطعة' : '', c.m ? N(String(+c.m.toFixed(2))) + ' متر' : ''].filter(Boolean).join(' و') || '—';
    return '<div class="zs zcats"><h4>المبيعات حسب القسم' + (scope ? ' <small>' + esc(scope) + '</small>' : '') + '</h4><div class="zcg">' + CATS.map(([k, t, c]) => { const x = cats.find(y => y.k === k); if (!x || (!x.v && k === 'other')) return ''; const pc = tot ? Math.max(0, x.v / tot * 100) : 0;
      return '<div class="zcat ' + c + '"><div class="zct"><b>' + t + '</b><em>' + N(pc.toFixed(0)) + '%</em></div><strong>' + N(money(x.v)) + ' <small>ر.س</small></strong><i class="zcb"><s style="width:' + pc.toFixed(1) + '%"></s></i><span>' + qty(x) + '، في ' + N(x.n) + ' فاتورة</span></div>'; }).join('') + '</div></div>';
  }
  const teamBlock = (team, net, when, scope) => ({ h: teamHtml(team, net, when || 'في الفترة', scope) });
  function branchBlocks(m, p) {
    const sh = m.Z[0].sh, L = [], one = m.n === 1;
    const B = [{ nl: 1, h: band('إقفال ' + esc(branchName(sh.branch_id)), esc(perTxt(p))) + '<div class="zi">' + kv('الفترة', esc(p.from === p.to ? dayTxt(p.from) : K.periodName(p) || 'فترة مخصصة')) + kv('عدد الإقفالات', N(m.n)) + kv('الفواتير (العملاء)', N(m.inv) + (m.rets ? ' <span class="m">و' + N(m.rets) + ' مرتجع</span>' : '')) + kv('مجموع الفروقات', dif(m.diff)) + '</div>' },
      { h: kpis(m, 'صافي المبيعات') }];
    if (catsHtml(m.cats)) B.push({ h: catsHtml(m.cats) });
    if (m.team.length) B.push(teamBlock(m.team, m.net, p.from === p.to ? 'اليوم' : 'في الفترة'));
    B.push({ h: '<div class="z2"><div class="zs"><h4>المبيعات</h4><div class="zl">' + [['إجمالي المبيعات', m.sales], ['المرتجعات' + (m.rets ? ' (' + N(m.rets) + ')' : ''), -m.ret], m.full && m.disc ? ['خصومات ضمن الفواتير', m.disc, 1] : 0, m.full ? ['ضريبة القيمة المضافة ضمنها', m.vat, 1] : 0].filter(Boolean).map(r => '<span' + (r[2] ? ' class="m"' : '') + '>' + r[0] + '</span>' + N(money(r[1]))).join('') + '<b>الصافي</b><b class="n">' + money(m.net) + '</b></div></div>' +
        '<div class="zs"><h4>طرق الدفع</h4><div class="zl">' + (m.way.length ? m.way.map(w => '<span>' + (K.payLogo ? K.payLogo(w.name, 'sm') : '') + esc(w.name) + (m.full && w.n ? ' <i>' + N(w.n) + '</i>' : '') + '</span>' + N(money(w.net))).join('') : '<span class="m">ما فيه مبيعات</span><span></span>') + '<b>المجموع</b><b class="n">' + money(add(m.way, w => w.net)) + '</b></div></div></div>' },
      { h: '<div class="zs"><h4>النقد في الدرج</h4><div class="zc"><div class="zl"><span>بداية ' + (one ? 'اليوم' : 'الفترة') + '</span>' + N(money(m.open)) + '<span>مبيعات نقداً (بعد المرتجعات)</span>' + N(money(m.cash)) + (m.exps ? '<span>مصروفات من الدرج</span>' + N(money(-m.exps)) : '') + (m.hand ? '<span>استلمتها الإدارة</span>' + N(money(-m.hand)) : '') + (one ? '<b>لازم يكون في الدرج</b><b class="n">' + money(m.exp) + '</b>' : '<b>مجموع الفروقات</b><b class="n">' + diffTxt(m.diff) + (m.diff ? ' ' + money(Math.abs(m.diff)) : '') + '</b>') + '</div><div class="zv"><span>النقد بداية ' + (one ? 'اليوم' : 'الفترة') + '</span><b>' + N(money(m.open)) + '</b><span>النقد آخر ' + (one ? 'اليوم' : 'الفترة') + ' (المعدود)</span><b>' + N(money(m.counted)) + '</b><div class="zx ' + diffCls(m.diff) + '"><span>الفرق</span><b>' + diffTxt(m.diff) + (m.diff ? ' ' + N(money(Math.abs(m.diff))) : '') + '</b></div></div></div></div>' });
    if (!one) B.push({ t: 'الدرج يوم بيوم', c: 'days', head: ['اليوم', 'النقد بداية اليوم', 'الصافي', 'الشبكة', 'النقد', 'النقد آخر اليوم', 'الفرق'], rows: m.Z.map(z => [esc(dshort(z.sh.closed_at)), N(money(z.sh.opening_cash)), N(money(z.net)), N(money(z.card)), N(money(z.cash)), N(money(z.sh.counted_cash)), dif(z.diff)]) });
    m.Z.forEach(z => z.L.forEach(x => L.push(x)));
    if (L.length) B.push({ t: 'المصروفات والسحوبات', c: 'mv', head: ['البيان', 'الوقت', 'المبلغ'], rows: L.map(x => ['<b>' + esc(x.t) + '</b>' + (x.s ? ' <span class="m">' + esc(x.s) + '</span>' : ''), (one ? '' : esc(dshort(x.at)) + ' ') + time(x.at), N(money(x.a))]) });
    const notes = m.Z.filter(z => z.sh.note); if (notes.length) B.push({ h: '<div class="zs"><h4>ملاحظات</h4>' + notes.map(z => '<p>' + (one ? '' : esc(dshort(z.sh.closed_at)) + ': ') + (z.diff ? '<b>' + diffTxt(z.diff) + ' ' + money(Math.abs(z.diff)) + '</b>، السبب: ' : '') + esc(z.sh.note) + '</p>').join('') + '</div>' });
    return B;
  }
  async function allReport(p, br) {
    if (API.ensure) try { await API.ensure(p.from); } catch (e) { toast('ما قدرنا نجيب تفاصيل الفواتير، تأكد من الإنترنت', true); }
    const shs = list().slice().sort((a, b) => a.closed_at < b.closed_at ? -1 : 1); if (!shs.length) return toast('ما فيه إقفالات في هذي الفترة', true);
    const Z = shs.map(dataOf), by = new Map(); Z.forEach(z => { const k = z.sh.branch_id; if (!by.has(k)) by.set(k, []); by.get(k).push(z); });
    const M = [...by.values()].map(merge).sort((a, b) => branchName(a.Z[0].sh.branch_id).localeCompare(branchName(b.Z[0].sh.branch_id), 'ar')), all = merge(Z);
    const one = p.from === p.to, title = br ? 'إقفال ' + branchName(br) : 'إقفالات كل الفروع';
    const miss = br ? [] : K.visibleBranches().filter(b => !by.has(b.id)).map(b => b.name);
    const cover = () => {
      const max = Math.max(1, ...M.map(m => m.net)), nm = m => esc(branchName(m.Z[0].sh.branch_id).replace(/^فرع /, ''));
      const B = [{ h: band('مجموع الفروع', esc(perTxt(p))) + '<div class="zi">' + kv(one ? 'اليوم' : 'الفترة', esc(one ? dayTxt(p.from) : K.periodName(p) || 'فترة مخصصة')) + kv('عدد الإقفالات', N(all.n)) + kv('الفواتير (العملاء)', N(all.inv)) + kv('مجموع الفروقات', dif(all.diff)) + '</div>' },
        { h: kpis(all, br ? 'صافي المبيعات' : 'صافي مبيعات الفروع') }];
      if (!br) B.push({ t: 'الفروع', c: 'brs', head: ['الفرع', 'الإقفالات', 'الفواتير', 'الصافي', 'الشبكة', 'النقد', 'الفرق', 'النسبة'], rows: M.map(m => ['<b>' + nm(m) + '</b>', N(m.n), N(m.inv), N(money(m.net)), N(money(m.card)), N(money(m.cash)), dif(m.diff), '<div class="zbar"><i style="width:' + (Math.max(0, m.net) / max * 100).toFixed(1) + '%"></i></div>' + N(shareOf(m.net, all.net).toFixed(0) + '%')]).concat([['<b>المجموع</b>', N(all.n), N(all.inv), '<b>' + N(money(all.net)) + '</b>', '<b>' + N(money(all.card)) + '</b>', '<b>' + N(money(all.cash)) + '</b>', '<b>' + dif(all.diff) + '</b>', '']]) });
      if (!one) { const D = new Map(); Z.forEach(z => { const d = localDay(z.sh.closed_at); if (!D.has(d)) D.set(d, []); D.get(d).push(z); }); B.push({ t: 'يوم بيوم', c: 'days', head: ['اليوم', 'الإقفالات', 'الفواتير', 'الصافي', 'الشبكة', 'النقد', 'الفرق'], rows: [...D].map(([d, l]) => { const m = merge(l); return [esc(dshort(d + 'T12:00:00')), N(m.n), N(m.inv), N(money(m.net)), N(money(m.card)), N(money(m.cash)), dif(m.diff)]; }) }); }
      if (catsHtml(all.cats)) B.push({ h: catsHtml(all.cats, br ? '' : 'كل الفروع') });
      if (all.team.length) B.push(teamBlock(all.team, all.net, p.from === p.to ? 'اليوم' : 'في الفترة', 'كل الفروع'));
      if (miss.length) B.push({ h: '<div class="zs"><h4>' + (one ? 'ما أقفلت في هذا اليوم' : 'ما لها إقفالات في هذي الفترة') + '</h4><p>' + miss.map(esc).join('، ') + '</p></div>' });
      return B;
    };
    const html = async () => {
      let L = []; M.forEach(m => { L = L.concat(branchBlocks(m, p)); });
      if (!br && M.length > 1) { const c = cover(); c[0] = Object.assign({}, c[0], { nl: 1 }); L = L.concat(c); }
      L[0] = Object.assign({}, L[0]); delete L[0].nl;
      return layout(L, [esc(title), esc(perTxt(p))]);
    };
    const at12 = d => fileDay(d + 'T12:00:00+03:00'), name = ((one ? 'إقفال ' : 'إقفالات ') + (br ? brClean(br) : 'كل الفروع') + ' - ' + (one ? at12(p.from) : at12(p.from) + ' إلى ' + at12(p.to))).normalize('NFC');
    const note = [title, perTxt(p), ''].concat(br ? [] : M.map(m => branchName(m.Z[0].sh.branch_id) + ': ' + money(m.net) + ' (شبكة ' + money(m.card) + '، نقد ' + money(m.cash) + (m.diff ? '، ' + diffTxt(m.diff) + ' ' + money(Math.abs(m.diff)) : '') + ')'), ['', 'صافي المبيعات: ' + money(all.net), 'الشبكة: ' + money(all.card), 'النقد: ' + money(all.cash), 'الفواتير: ' + all.inv], all.diff ? ['الفروقات: ' + diffTxt(all.diff) + ' ' + money(Math.abs(all.diff))] : [], miss.length ? ['', 'ما أقفل: ' + miss.join('، ')] : []).join('\n').replace(/\n\n\n/g, '\n\n');
    const side = '<div class="zl">' + (br ? '<span>الشبكة</span>' + N(money(all.card)) + '<span>النقد</span>' + N(money(all.cash)) : M.map(m => '<span>' + esc(branchName(m.Z[0].sh.branch_id)) + '</span>' + N(money(m.net))).join('')) + '<b>الصافي</b><b class="n">' + money(all.net) + '</b></div>';
    paper({ title: esc(title), sub: esc(perTxt(p)) + '، ' + all.n + ' إقفال، ' + (br ? 'بطاقة الفرع' : 'بطاقة لكل فرع وبعدها المجموع'), html, name, note, side, wa: 'إرسال ' + title });
  }
  const send = (z, detail) => share('إرسال الإقفال بالواتساب', docName(z), note(z), () => pdfOf(z, detail));
  // طابعة الكاشير: ورقة ٨٠ أو ٥٨ مم
  function printRoll(z) {
    const p = opt().paper === '58' ? '58' : '80', L = (a, b, strong) => '<span' + (strong ? ' style="font-weight:700"' : '') + '>' + a + '</span><span class="n"' + (strong ? ' style="font-weight:700"' : '') + '>' + b + '</span>', hr = '<span style="grid-column:1/-1;border-top:1px dotted #000"></span>', sh = z.sh;
    K.printHTML('<div class="rcp' + (p === '58' ? ' w58' : '') + '"><img class="logo" src="img/logo.png" alt=""><div class="ttl">' + (z.closed ? 'إقفال الكاشير' : 'تقرير الوردية الحالي') + '</div><div class="kv"><span>الرقم</span><b class="n">' + esc(sh.no) + '</b><span>الفرع</span><span>' + esc(branchName(sh.branch_id)) + '</span><span>الكاشير</span><span>' + esc(sh.register_name) + '</span><span>الفتح</span><span>' + dt(sh.opened_at) + '</span>' + (z.closed ? '<span>الإقفال</span><span>' + dt(sh.closed_at) + '</span><span>أقفله</span><span>' + esc(staffName(sh.closed_by)) + '</span>' : '') + '</div><div class="sum">' +
      L('الفواتير', z.s.invoices) + L('إجمالي المبيعات', money(z.s.sales_total)) + (z.s.returns ? L('المرتجعات', money(-z.s.returns_total)) : '') + L('الصافي', money(z.net), 1) + hr + z.way.map(w => L(esc(w.name), money(w.net))).join('') + hr + z.flow.map(f => L(esc(f[0]), money(f[1]))).join('') + L('لازم يكون في الدرج', money(z.exp), 1) + (z.closed ? L('المعدود', money(sh.counted_cash), 1) + L('الفرق (' + diffTxt(z.diff) + ')', money(z.diff), 1) : '') + (z.team.length ? hr + z.team.map(t => L(esc(t.name), money(t.net))).join('') : '') + '</div>' + (sh.note ? '<div class="note">ملاحظة: ' + esc(sh.note) + '</div>' : '') + '<div class="foot" style="margin-top:8mm">توقيع الكاشير ........................</div></div>', p);
  }

  // ---------- عرض التقرير: بعد الإقفال ومن صفحة التقارير ----------
  async function zReport(sh, done) {
    const z = await ready(sh);
    paper({ done, title: (done ? 'انقفل الكاشير' : z.closed ? 'تقرير الإقفال' : 'تقرير الوردية الحالي') + ' <span class="num">' + esc(sh.no) + '</span>', sub: esc(branchName(sh.branch_id)) + '، ' + esc(sh.register_name) + '، ' + (z.closed ? 'أقفله ' + esc(staffName(sh.closed_by)) + ' ' + dt(sh.closed_at) : 'فتحه ' + esc(staffName(sh.opened_by)) + ' ' + dt(sh.opened_at)),
      html: k => sheets(z, k), name: docName(z), note: note(z), side: sumHtml(z), roll: () => printRoll(z), wa: 'إرسال الإقفال بالواتساب' });
  }
  // مسح بالجوال: نفس صفحات التقرير تنتقل للجوال بباركود يشتغل لجوال واحد ولمدة 10 دقايق
  function toPhone(o, html) {
    if (!API.live) return toast('المسح بالجوال يشتغل في البرنامج الحقيقي', true); if ($('.cqf')) return;
    const w = document.createElement('div'); w.className = 'cqf zqf'; w.setAttribute('role', 'dialog'); w.setAttribute('aria-modal', 'true'); w.setAttribute('aria-label', 'باركود التقرير');
    w.innerHTML = '<div class="cqd"><span class="wordmark" role="img" aria-label="كسوة قماش"></span><h2>التقرير على جوالك</h2><p>افتح الكاميرا ووجّهها على الباركود</p><div class="cqw"><div class="cqp"><span class="zqw" role="status">جاري تجهيز التقرير…</span></div><div class="cqy">' + icon('check') + '<b>وصل التقرير لجوالك</b></div></div><div class="cqm"><span>' + esc(o.name) + '</span></div><p class="zqn">ينفتح لجوال واحد، ويشتغل 10 دقايق</p></div><button type="button" class="cqx">إغلاق</button>';
    document.body.appendChild(w); const was = document.activeElement, box = w.querySelector('.cqp'), x = w.querySelector('.cqx');
    const close = () => { w.classList.add('out'); document.removeEventListener('keydown', key, true); setTimeout(() => w.remove(), 220); if (was && was.isConnected) was.focus({ preventScroll: true }); }, key = e => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); } };
    document.addEventListener('keydown', key, true); x.onclick = close; x.focus({ preventScroll: true });
    const say = (t, again) => { box.innerHTML = '<span class="zqw" role="status">' + esc(t) + (again ? '<button type="button" class="btn pri">جرّب مرة ثانية</button>' : '') + '</span>'; if (again) box.querySelector('button').onclick = go; };
    async function go() {
      say('جاري تجهيز التقرير…');
      try {
        const pages = (await K.snap(await html(), 2.5)).map(p => ({ j: p.cv.toDataURL('image/jpeg', .88).split(',')[1], w: p.cv.width, h: p.cv.height, mm: p.mm }));
        const t = await API.ask('report_share_new', o.name, pages); if (!w.isConnected) return;
        box.innerHTML = ''; K.makeQR(box, document.baseURI.split(/[?#]/)[0].replace(/[^/]*$/, '') + 'r.html#' + t); const t0 = Date.now();
        (async function f() { if (!w.isConnected) return; if (Date.now() - t0 > 590e3) return say('انتهى وقت الباركود', true);
          let ok = false; if (!document.hidden) try { ok = await API.ask('report_share_seen', t); } catch (e) { /* نعيد المحاولة */ }
          if (ok && w.isConnected) { w.classList.add('ok'); if (K.beep) K.beep(true); return setTimeout(() => { if (w.isConnected) close(); }, 2600); } setTimeout(f, 2000); })();
      } catch (e) { console.error(e); if (w.isConnected) say((e && e.userMessage) || 'تعذر تجهيز الباركود، تأكد من الإنترنت', true); }
    }
    go();
  }
  // نافذة أي تقرير: معاينة الورقة، وإرسالها أو تنزيلها أو طباعتها
  function paper(o) {
    let detail = false, turn = 0;
    const d = modal('<div class="row between zhd"><div class="row" style="flex-wrap:nowrap">' + (o.done ? '<span class="tick">' + icon('check') + '</span>' : '') + '<div><h2>' + o.title + '</h2><p class="mute small" style="margin:0">' + o.sub + '</p></div></div><button class="btn sm ghost" data-close>إغلاق</button></div>' +
      '<div class="zcols rep"><div class="zside">' + (o.kinds && o.kinds.length > 1 ? '<div class="seg" id="zk"><button data-k="0" class="on">' + o.kinds[0] + '</button><button data-k="1">' + o.kinds[1] + '</button></div>' : '') + '<button class="btn pri" data-a="wa">' + icon('wa') + 'إرسال بالواتساب</button><button class="btn zqr" data-a="qr">' + icon('qr') + 'مسح بالجوال</button><div class="row zacts"><button class="btn" data-a="pdf">' + icon('down') + 'تنزيل PDF</button><button class="btn" data-a="a4">' + icon('print') + 'طباعة A4</button>' + (o.roll ? '<button class="btn" data-a="roll">' + icon('print') + 'طابعة الكاشير</button>' : '') + '</div><div class="zsum">' + o.side + '</div></div><div class="zprev" id="zv" aria-label="معاينة التقرير"><div class="empty">جاري تجهيز التقرير…</div></div></div>', { noFocus: true, wide: true }); d.el.firstElementChild.classList.add('zdlg');
    const V = $('#zv', d.el); const fit = () => { const w = V.clientWidth; if (w) V.style.setProperty('--k', Math.min(1, w / 794)); }; new ResizeObserver(fit).observe(V);
    const draw = async () => { const my = ++turn, h = await o.html(detail); if (my !== turn || !d.el.isConnected) return; V.innerHTML = h; $$('.zp', V).forEach(p => { const w = document.createElement('div'); w.className = 'zw'; p.replaceWith(w); w.appendChild(p); }); fit(); }; draw();
    $$('#zk button', d.el).forEach(b => b.onclick = () => { detail = b.dataset.k === '1'; $$('#zk button', d.el).forEach(x => x.classList.toggle('on', x === b)); draw(); });
    const pdf = async k => K.buildPDF(await K.snap(await o.html(k), 2.5), o.name);
    const A = { wa: () => { const k = detail; share(o.wa, o.name, o.note, () => pdf(k)); }, pdf: async () => { K.saveFile(await pdf(detail)); toast('نزل ملف التقرير'); }, a4: async () => K.printHTML(await o.html(detail), 'a4', null, o.name), roll: () => o.roll(), qr: () => { const k = detail; toPhone(o, () => o.html(k)); } };
    $$('[data-a]', d.el).forEach(b => b.onclick = async () => { b.disabled = true; try { await A[b.dataset.a](); } catch (e) { console.error(e); toast('تعذر تجهيز التقرير، جرّب مرة ثانية', true); } b.disabled = false; });
  }

  // ---------- قائمة الإقفالات داخل التقارير ----------
  const list = () => { const p = ui.zP || (ui.zP = K.periodOf('7d')), b = ui.zB || ''; return st().shifts.filter(s => K.seesBranch(s.branch_id) && (!b || s.branch_id === b) && s.status === 'closed' && K.inPeriod(s.closed_at, p)).sort((a, x) => x.closed_at < a.closed_at ? -1 : 1); };
  function closings() {
    const l = list(), p = ui.zP, b = ui.zB || '', open = st().shifts.filter(s => s.status === 'open' && K.seesBranch(s.branch_id) && (!b || s.branch_id === b)); const R = l.map(s => { const z = API.shiftSummary(st(), s), P = z.payments, kd = c => (payMethods(true).find(m => m.code === c) || {}).kind; return { s, net: r2(z.sales_total - z.returns_total), cash: r2((P.cash || 0) - (P.refund_cash || 0)), card: add(Object.entries(P), ([k, v]) => kd(k.replace('refund_', '')) === 'card' ? (k.startsWith('refund_') ? -v : v) : 0) }; });
    const H = ['الإقفال', 'الفرع', 'أقفله', 'صافي المبيعات', 'الشبكة', 'النقد', 'الفرق', '']; const n = v => '<span class="num">' + money(v) + '</span>'; const df = add(l, s => s.cash_diff);
    return K.periodChips(p, x => { ui.zP = x; render(); }, 1) + '<div class="row" style="margin:10px 0;gap:10px">' + (K.visibleBranches().length > 1 ? K.branchSelect('zB', b, true) : '') + '<label class="zday"><span>يوم محدد</span><input type="date" id="zDay" max="' + K.today() + '" value="' + (p.from === p.to ? p.from : '') + '"></label><span class="small mute">' + esc(perTxt(p)) + '</span></div>' +
      '<div class="grid g3" style="margin-top:12px"><div class="card kpi hero"><div class="l">صافي مبيعات الإقفالات</div><div class="v">' + sar(add(R, x => x.net)) + '</div></div><div class="card kpi"><div class="l">عدد الإقفالات</div><div class="v num">' + l.length + '</div></div><div class="card kpi"><div class="l">مجموع الفروقات</div><div class="v ' + (df < 0 ? 'bad' : '') + '">' + sar(df) + '</div></div></div>' +
      (open.length ? '<div class="card" style="margin-top:14px"><h2>مفتوح الحين</h2><div class="zopen">' + open.map(s => { const z = API.shiftSummary(st(), s); return '<div><span><b>' + esc(branchName(s.branch_id)) + '</b><span class="small mute">' + esc(s.register_name) + '، من ' + dt(s.opened_at) + '</span></span><b class="num">' + money(z.sales_total - z.returns_total) + '</b><button class="btn sm" data-zr="' + s.id + '">عرض</button>' + (can('accountant', 'admin') ? '' : '<button class="btn sm pri" data-zc="' + s.id + '">إقفال</button>') + '</div>'; }).join('') + '</div></div>' : '') +
      '<div class="card" style="margin-top:14px"><div class="row between" style="margin-bottom:8px"><h2 style="margin:0">الإقفالات السابقة</h2>' + (l.length ? '<button class="btn sm pri" id="zAll">' + icon('print') + (b ? 'تقرير الفرع للفترة' : 'تقرير كل الفروع') + '</button>' : '') + '</div>' + table(H, R.map(x => tr(['<b class="num">' + esc(x.s.no) + '</b><br><span class="small mute">' + dt(x.s.closed_at) + '</span>', esc(branchName(x.s.branch_id)), esc(K.shortName(staffName(x.s.closed_by))), '<b>' + n(x.net) + '</b>', n(x.card), n(x.cash), '<b class="' + diffCls(+x.s.cash_diff) + '">' + diffTxt(+x.s.cash_diff) + (+x.s.cash_diff ? ' ' + n(Math.abs(x.s.cash_diff)) : '') + '</b>', '<div class="row" style="flex-wrap:nowrap"><button class="btn sm" data-zr="' + x.s.id + '">عرض</button><button class="btn sm" data-zs="' + x.s.id + '">' + icon('wa') + 'إرسال</button></div>'], '', H)), { stack: true, empty: 'ما فيه إقفالات في هذي الفترة' }) + '</div>' + (can('admin', 'accountant', 'branch_manager') ? cashCard() : '');
  }
  // ---------- سجل استلام النقد من الدرج لكل الفروع ----------
  const cashOuts = () => { const p = ui.zP || (ui.zP = K.periodOf('7d')), b = ui.zB || '', SH = new Map(st().shifts.map(s => [s.id, s]));
    return st().cash_moves.filter(m => m.move_type === 'withdrawal' && K.inPeriod(m.at, p)).map(m => ({ m, sh: SH.get(m.shift_id) })).filter(x => x.sh && K.seesBranch(x.sh.branch_id) && (!b || x.sh.branch_id === b)).sort((a, x) => x.m.at < a.m.at ? -1 : 1); };
  const kindName = m => (K.MOVE_KIND || {})[m.kind || 'bank'] || 'سحب';
  function cashCard() {
    const L = cashOuts(); if (!L.length) return '<div class="card" style="margin-top:14px"><h2>' + icon('cash') + ' استلام النقد من الدرج</h2><p class="mute small">ما فيه استلام نقد في هالفترة.</p></div>';
    const tot = add(L, x => x.m.amount), by = new Map(); L.forEach(x => { const k = x.m.kind === 'bank' ? 'إيداع في البنك' : (x.m.receiver || kindName(x.m)); by.set(k, r2((by.get(k) || 0) + +x.m.amount)); });
    const H = ['الوقت', 'الفرع', 'النوع', 'المستلم', 'سجّله', 'المبلغ', ''];
    return '<div class="card zcash" style="margin-top:14px"><div class="row between" style="margin-bottom:8px"><h2 style="margin:0">' + icon('cash') + ' استلام النقد من الدرج</h2><button class="btn sm pri" id="zCashAll">' + icon('print') + 'كشف الاستلام</button></div>' +
      '<div class="zcsum"><div class="hero"><small>المجموع</small><b class="num">' + money(tot) + '</b><em>' + L.length + ' سند</em></div>' + [...by.entries()].sort((a, b) => b[1] - a[1]).map(([k, v]) => '<div><small>' + esc(k) + '</small><b class="num">' + money(v) + '</b></div>').join('') + '</div>' +
      table(H, L.map(x => tr([dt(x.m.at), esc(branchName(x.sh.branch_id)) + '<br><span class="small mute">' + esc(x.sh.register_name || '') + ' · وردية ' + esc(x.sh.no || '') + '</span>', esc(kindName(x.m)), esc(x.m.receiver || (x.m.kind === 'bank' ? 'البنك' : '—')), esc(staffName(x.m.created_by) || '—'), '<b class="num">' + money(x.m.amount) + '</b>' + (x.m.reason ? '<br><span class="small mute">' + esc(x.m.reason) + '</span>' : ''), '<button class="btn sm" data-zv="' + x.m.id + '">' + icon('print') + 'السند</button>']))) + '</div>';
  }
  async function cashReport() {
    const L = cashOuts(); if (!L.length) return toast('ما فيه استلام نقد في هالفترة', true); const p = ui.zP, b = ui.zB || '';
    const tot = add(L, x => x.m.amount), by = new Map(); L.forEach(x => { const k = x.m.kind === 'bank' ? 'إيداع في البنك' : (x.m.receiver || kindName(x.m)); by.set(k, r2((by.get(k) || 0) + +x.m.amount)); });
    const bb = new Map(); L.forEach(x => { const k = branchName(x.sh.branch_id); bb.set(k, r2((bb.get(k) || 0) + +x.m.amount)); });
    const title = 'كشف استلام النقد من الدرج', sub = (b ? branchName(b) : 'كل الفروع') + ' · ' + perTxt(p);
    const B = [{ h: band(title, esc(sub)) + '<div class="zi">' + kv('الفترة', esc(perTxt(p))) + kv('الفرع', esc(b ? branchName(b) : 'كل الفروع')) + kv('عدد السندات', N(L.length)) + kv('مجموع المستلم', N(money(tot))) + '</div>' },
      { t: 'حسب المستلم', c: 'mv', head: ['المستلم', 'المبلغ'], rows: [...by.entries()].map(([k, v]) => ['<b>' + esc(k) + '</b>', N(money(v))]) },
      { t: 'حسب الفرع', c: 'mv', head: ['الفرع', 'المبلغ'], rows: [...bb.entries()].map(([k, v]) => ['<b>' + esc(k) + '</b>', N(money(v))]) },
      { t: 'السندات', c: 'inv', head: ['الوقت', 'الفرع', 'النوع', 'المستلم', 'سجّله', 'المبلغ'], rows: L.slice().reverse().map(x => [N(dt(x.m.at)), esc(branchName(x.sh.branch_id)) + ' <small>' + esc(x.sh.register_name || '') + '</small>', esc(kindName(x.m)), '<b>' + esc(x.m.receiver || (x.m.kind === 'bank' ? 'البنك' : '—')) + '</b>', esc(staffName(x.m.created_by) || '—'), N(money(x.m.amount))]) }];
    const side = '<div class="zl">' + [...by.entries()].map(([k, v]) => '<span>' + esc(k) + '</span>' + N(money(v))).join('') + '<b>المجموع</b><b class="n">' + money(tot) + '</b></div>';
    paper({ title, sub: esc(sub), side, html: () => layout(B, [title, esc(sub)]), name: ('كشف استلام نقد الدرج - ' + (b ? branchName(b).replace(/[()\[\]]/g, ' ') : 'كل الفروع') + ' - ' + (p.from === p.to ? p.from : p.from + ' إلى ' + p.to)).replace(/[\/:*?"<>|]/g, ' ').replace(/\s+/g, ' ').trim(), wa: 'إرسال الكشف بالواتساب', note: title + '\n' + sub + '\nالمجموع: ' + money(tot) + ' ر.س · ' + L.length + ' سند' });
  }
  function closingsBind(m) {
    $$('[data-zv]', m).forEach(b => b.onclick = () => { const mv = st().cash_moves.find(x => x.id === b.dataset.zv), sh = mv && st().shifts.find(s => s.id === mv.shift_id); if (mv && sh && K.printVoucher) K.printVoucher(sh, mv); });
    const zc = $('#zCashAll', m); if (zc) zc.onclick = async () => { zc.disabled = true; try { await cashReport(); } catch (e) { console.error(e); toast('تعذر تجهيز الكشف', true); } zc.disabled = false; };
    const S = id => st().shifts.find(s => s.id === id), on = (a, f) => $$('[data-' + a + ']', m).forEach(b => b.onclick = () => f(S(b.dataset[a]))); on('zr', s => zReport(s)); on('zc', s => closeShiftDialog(s)); on('zs', async s => send(await ready(s), false)); const za = $('#zAll', m); if (za) za.onclick = async () => { za.disabled = true; try { await allReport(ui.zP, ui.zB || ''); } catch (e) { console.error(e); toast('تعذر تجهيز التقرير', true); } za.disabled = false; }; const zd = $('#zDay', m); if (zd) zd.onchange = () => { if (!zd.value) return; const v = zd.value; const go = async () => { if (API.ensure) try { await API.ensure(v); } catch (e) { /* */ } ui.zP = { key: 'custom', from: v, to: v }; render(); }; go(); }; const b = $('#zB', m); if (b) b.onchange = () => { ui.zB = b.value; render(); };
  }
  Object.assign(K, { paper, layout, closeShiftDialog, zReport, closings, closingsBind });
})();
