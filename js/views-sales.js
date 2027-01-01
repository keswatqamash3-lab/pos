// الشاشات: لوحة التحكم، نقطة البيع، الكاشيرات، الفواتير، المصروفات
(function () {
  'use strict';
  const { $, $$, esc, r2, money, sar, qtyf, dt, dshort, localDay, today, PAY, App, st, me, isGlobal, can, branchName, staffName, prod, visibleBranches, seesBranch, inPeriod, periodOf, periodChips, branchSelect, toast, modal, run, icon, payName, payMethods, opt, bars, table, tr, showReceipt, render, Views } = K;
  const ui = App.ui;
  const salesIn = (p, bid) => st().sales.filter(s => seesBranch(s.branch_id) && (!bid || s.branch_id === bid) && inPeriod(s.at, p));
  const netSales = list => r2(list.reduce((a, s) => a + (s.kind === 'invoice' ? +s.total : -s.total), 0));
  Object.assign(K, { salesIn, netSales });

  // ================= لوحة التحكم =================
  // يحتاج انتباهك: كل بند معه الصفحة اللي ينحل فيها. go: [الشاشة، مفاتيح الحالة]
  function attention() {
    const A = [], t = today(), adm = can('admin'), mgr = can('admin', 'branch_manager'), act = st().products.filter(p => p.active), add = (c, n, t1, sub, go, btn) => n && A.push({ c, n, t: t1, sub, go, btn });
    const rej = st().sales.filter(s => s.zatca_status === 'rejected' && seesBranch(s.branch_id)).length;
    add('bad', rej, rej === 1 ? 'فاتورة رفضتها هيئة الزكاة' : 'فواتير رفضتها هيئة الزكاة', 'لازم تتصحح وتنرسل من جديد', adm ? ['settings', { seTab: 'zatca' }] : ['invoices', {}], 'راجعها');
    const old = st().shifts.filter(s => s.status === 'open' && seesBranch(s.branch_id) && localDay(s.opened_at) < t);
    add('warn', old.length, old.length === 1 ? 'كاشير مفتوح من يوم سابق' : 'كاشيرات مفتوحة من أيام سابقة', old.map(s => esc(branchName(s.branch_id))).join('، ') + '. أقفلها عشان تنضبط أرقام كل يوم', ['shifts', {}], 'الكاشيرات');
    const wk = localDay(new Date(Date.now() - 6 * 864e5)), dif = st().shifts.filter(s => s.status === 'closed' && seesBranch(s.branch_id) && +s.cash_diff && localDay(s.closed_at) >= wk), short = r2(dif.filter(s => s.cash_diff < 0).reduce((a, s) => a + +s.cash_diff, 0));
    add(short ? 'bad' : 'warn', dif.length, dif.length === 1 ? 'إقفال فيه فرق في الدرج' : 'إقفالات فيها فرق في الدرج', 'آخر 7 أيام' + (short ? '، الناقص <span class="num">' + money(-short) + '</span> ر.س' : ''), ['reports', { rpT: 'z' }], 'الإقفالات');
    const ws = K.visibleWarehouses(), low = act.filter(p => ws.some(w => { const q = (st().stock[w.id] || {})[p.id] || 0; return p.min_qty != null ? q <= +p.min_qty : q > 0 && q <= (p.unit === 'متر' ? 10 : 3); })).length;
    add('warn', low, low === 1 ? 'صنف قرب يخلص' : 'أصناف قربت تخلص', 'حسب الحد الأدنى لكل صنف', ['stock', { stTab: 'items', stF: 'low' }], 'عرضها');
    if (adm) { const nc = act.filter(p => !(+p.cost > 0)).length; add('info', nc, 'صنف بدون تكلفة', 'بدونها يطلع الربح في التقارير أعلى من الحقيقي', ['stock', { stTab: 'items', stF: 'nocost' }], 'أكملها'); }
    if (adm) { const z = st().staff.filter(s => s.active && K.SELL.includes(s.role) && s.role !== 'branch_manager' && !(+s.commission_rate > 0)).length; add('info', z, z === 1 ? 'موظف بدون نسبة عمولة' : 'موظفين بدون نسبة عمولة', 'العمولات تطلع صفر لين تتحدد', ['staff', { sfTab: 'com', rates: 1 }], 'حددها'); }
    void mgr;
    ui._att = A.map(x => x.go);
    if (!A.length) return '<div class="attn ok"><span class="ai">' + icon('check') + '</span><b>كل شيء تمام</b><span class="mute small">ما فيه شيء يحتاج انتباهك الحين</span></div>';
    return '<div class="card attn"><h2>يحتاج انتباهك</h2><div class="al">' + A.map((x, i) => '<div class="ar ' + x.c + '"><b class="an num">' + x.n + '</b><span><b>' + x.t + '</b><small>' + x.sub + '</small></span><button class="btn sm" data-att="' + i + '">' + x.btn + '</button></div>').join('') + '</div></div>';
  }
  // ================= ملخص الصباح: أول فتحة باليوم للمالك ومدير الفرع =================
  function morning(force) {
    if (!can('admin', 'branch_manager') || (window.KISWA_NO_MORNING && !force)) return; const t = today(), key = 'kiswa-morning:' + me().id;
    if (!force) { try { if (localStorage.getItem(key) === t) return; } catch (e) { return; } if ($('.modal') || $('.ntc')) return; }
    try { localStorage.setItem(key, t); } catch (e) { /* */ }
    const dayOf = n => { const d = new Date(); d.setDate(d.getDate() - n); return localDay(d); }, y = dayOf(1), y2 = dayOf(2);
    const on = d => st().sales.filter(s => seesBranch(s.branch_id) && localDay(s.at) === d), L = on(y), net = netSales(L), prev = netSales(on(y2)), inv = L.filter(s => s.kind === 'invoice');
    const dl = prev ? Math.round((net - prev) / prev * 100) : null, hr = +new Date().toLocaleString('en-GB', { timeZone: 'Asia/Riyadh', hour: '2-digit', hour12: false });
    const greet = hr < 12 ? 'صباح الخير' : hr < 17 ? 'هلا والله' : 'مساء الخير', first = K.shortName ? K.shortName(me().full_name) : me().full_name;
    const byB = visibleBranches().map(b => [b, netSales(L.filter(s => s.branch_id === b.id))]).sort((a, b) => b[1] - a[1]), bmax = Math.max(1, ...byB.map(x => x[1]));
    const sp = new Map(); L.forEach(s => { if (s.salesperson_id) sp.set(s.salesperson_id, (sp.get(s.salesperson_id) || 0) + (s.kind === 'invoice' ? 1 : -1) * +s.total); });
    const top = [...sp].sort((a, b) => b[1] - a[1])[0], tw = top && st().staff.find(x => x.id === top[0]);
    const diffs = st().shifts.filter(s => s.status === 'closed' && seesBranch(s.branch_id) && localDay(s.closed_at) === y && Math.abs(+s.cash_diff || 0) >= 1), dsum = r2(diffs.reduce((a, s) => a + +s.cash_diff, 0));
    const stale = st().shifts.filter(s => s.status === 'open' && seesBranch(s.branch_id) && localDay(s.opened_at) < t);
    const low = st().products.filter(p => p.active && K.visibleWarehouses().some(w => { const q = (st().stock[w.id] || {})[p.id] || 0; return p.min_qty != null ? q <= +p.min_qty : q > 0 && q <= (p.unit === 'متر' ? 10 : 3); })).length;
    const wd = new Date(y + 'T12:00').toLocaleDateString('ar-SA-u-nu-latn-ca-gregory', { weekday: 'long', day: 'numeric', month: 'long' });
    const chip = (c, n, t1, go) => '<button class="mnc ' + c + '"' + (go ? ' data-mg="' + go + '"' : '') + '><b class="num">' + n + '</b><span>' + t1 + '</span></button>';
    const d = modal('<div class="morn"><header class="mrh"><span class="mrs" aria-hidden="true">' + icon('sun') + '</span><div><h2>' + greet + ' يا ' + esc(first) + '</h2><small>ملخص أمس، ' + esc(wd) + '</small></div><button class="mtx" data-close aria-label="إغلاق">×</button></header>' +
      '<section class="mrhero"><small>صافي مبيعات أمس' + (isGlobal() ? '' : ' في ' + esc(branchName(me().branch_id))) + '</small><div class="mrv"><b class="num">' + money(net) + '</b><span>ر.س</span>' + (dl == null ? '' : '<em class="' + (dl < 0 ? 'dn' : 'up') + '"><i class="num">' + (dl > 0 ? '+' : '') + dl + '%</i> عن اللي قبله</em>') + '</div>' +
      '<div class="mrm"><span><b class="num">' + inv.length + '</b> فاتورة</span><span>متوسط الفاتورة <b class="num">' + money(inv.length ? net / inv.length : 0) + '</b></span></div></section>' +
      (byB.length > 1 ? '<section class="mrb"><h3>الفروع</h3>' + byB.map(([b, v], i) => '<div class="mrr' + (i === 0 && v > 0 ? ' best' : '') + '"><span class="mrn">' + esc(b.name.replace(/^فرع\s*/, '')) + (i === 0 && v > 0 ? '<i>الأعلى</i>' : '') + '</span><span class="mrt"><i style="transform:scaleX(' + (v / bmax).toFixed(3) + ')"></i></span><b class="num">' + money(v) + '</b></div>').join('') + '</section>' : '') +
      (tw ? '<section class="mrtop">' + K.avatar(tw) + '<div><small>نجم أمس</small><b>' + esc(tw.full_name) + '</b></div><span class="num">' + money(top[1]) + '<small> ر.س</small></span></section>' : '') +
      '<section class="mncs">' + chip(dsum < 0 ? 'bad' : diffs.length ? 'warn' : 'ok', diffs.length ? money(Math.abs(dsum)) : '0', diffs.length ? (dsum < 0 ? 'ناقص في الدرج' : 'فرق في الدرج') : 'الأدراج مضبوطة', diffs.length ? 'z' : '') + chip(stale.length ? 'warn' : 'ok', stale.length, stale.length ? 'كاشير ما انقفل' : 'كل الكاشيرات مقفلة', stale.length ? 'sh' : '') + chip(low ? 'warn' : 'ok', low, 'أصناف قربت تخلص', low ? 'low' : '') + '</section>' +
      '<footer class="mrf"><button class="btn" data-mg="rep">التقرير الكامل</button><button class="btn pri" data-close>يلا نبدأ اليوم</button></footer></div>', { noFocus: true });
    d.el.classList.add('mornm');
    const G = { z: ['reports', { rpT: 'z' }], sh: ['shifts', {}], low: ['stock', { stTab: 'items', stF: 'low' }], rep: ['reports', {}] };
    $$('[data-mg]', d.el).forEach(b => b.onclick = () => { const [v, k] = G[b.dataset.mg]; d.close(); Object.assign(ui, k); if (location.hash.slice(1) === v) render(); else location.hash = v; });
  }
  K.morning = morning; K.attention = attention;

  // البطاقات الحيّة: كل بطاقة ترسم رقمها الحقيقي (الحركة في motion.js)
  function widgets(p, list, inv, net, vat, dl, span) {
    const M = window.KMotion, sg = s => s.kind === 'invoice' ? +s.total : -s.total, hOf = s => +new Date(s.at).toLocaleString('en-GB', { timeZone: 'Asia/Riyadh', hour: '2-digit', hour12: false }) % 24;
    // يوم واحد: بالساعة. فترة أطول: بالأيام (12 خانة بالكثير)
    let V = [], C = [];
    if (span <= 1) { const H = list.map(hOf), lo = Math.min(9, ...H), hi = Math.max(p.key === 'today' ? hOf({ at: Date.now() }) : 22, lo + 1, ...H); let sum = 0; V.push(0); for (let h = lo; h <= hi; h++) { const x = list.filter(s => hOf(s) === h); sum += x.reduce((a, s) => a + sg(s), 0); V.push(sum); C.push(x.filter(s => s.kind === 'invoice').length); } }
    else { const n = Math.min(12, span), t0 = Date.parse(p.from), sz = span / n; V = new Array(n).fill(0); C = new Array(n).fill(0); list.forEach(s => { const i = Math.max(0, Math.min(n - 1, Math.floor((Date.parse(localDay(s.at)) - t0) / 864e5 / sz))); V[i] += sg(s); if (s.kind === 'invoice') C[i]++; }); }
    const cm = Math.max(1, ...C), bs = visibleBranches().filter(b => b.active !== false), ym = today().slice(0, 7);
    const tg = bs.reduce((a, b) => a + (+b.monthly_target || 0), 0), mtd = tg ? netSales(st().sales.filter(s => seesBranch(s.branch_id) && localDay(s.at).slice(0, 7) === ym)) : 0;
    let card = 0, all = 0; const ids = new Set(inv.map(s => s.id)), chg = new Map(inv.map(s => [s.id, +s.change_due || 0])); st().sale_payments.forEach(x => { if (!ids.has(x.sale_id)) return; const a = +x.amount - (x.method === 'cash' ? chg.get(x.sale_id) : 0); all += a; if (x.method !== 'cash') card += a; });
    const rg = tg ? [mtd / tg * 100, 'هدف الشهر'] : [all > 0 ? card / all * 100 : 0, 'شبكة وغيرها'];
    const last = inv.reduce((a, s) => !a || s.at > a.at ? s : a, null), on = bs.filter(b => K.openShiftOf(b.id)).length, w = (k, v, c, h, x) => '<' + (x ? 'button type="button"' : 'div') + ' class="wg ' + c + '" data-mo="' + k + '" data-mv="' + esc(v) + '" ' + (x || '') + '>' + h + '</' + (x ? 'button' : 'div') + '>';
    return '<div class="wgs">' +
      w('net', p.from + p.to + net, 'dk w2', '<span class="wt">صافي المبيعات شامل الضريبة' + (dl == null ? '' : '<span class="dl ' + (dl < 0 ? 'dn' : 'up') + ' num" title="عن ' + (span === 1 ? 'اليوم السابق' : 'الأيام السابقة') + '">' + (dl > 0 ? '+' : '') + dl + '%</span>') + '</span><span class="wn">' + sar(net) + '</span>' + M.line(V)) +
      w('inv', p.from + p.to + inv.length, '', '<span class="wt">عدد الفواتير</span><span class="wn num">' + inv.length + '</span><small>متوسط الفاتورة ' + money(inv.length ? net / inv.length : 0) + '</small><span class="wb" aria-hidden="true">' + C.map((c, i) => '<i class="' + (c === cm ? 'mx' : c ? '' : 'z') + '" style="--n:' + i + ';height:' + (c / cm * 100).toFixed(0) + '%"></i>').join('') + '</span>') +
      w('ring', rg[1] + rg[0].toFixed(0), 'dk wrg', M.ring(rg[0], rg[0].toFixed(0) + '%', rg[1])) +
      w('locks', bs.map(b => b.id + !!K.openShiftOf(b.id)).join(), 'w2', '<span class="wt">الكاشيرات الحين<b class="num" title="المفتوح من كل الكاشيرات">' + on + '/' + bs.length + '</b></span><span class="wls">' + bs.map((b, i) => { const o = !!K.openShiftOf(b.id); return '<span class="wlb' + (o ? ' on' : '') + '" style="--n:' + i + '"><span class="wlo">' + M.LOCK + '</span><span><b>' + esc(b.name.replace(/^فرع\s*/, '').replace(/ - .*/, '')) + '</b><small>' + (o ? 'مفتوح' : 'مقفل') + '</small></span></span>'; }).join('') + '</span>', 'data-go="shifts" aria-label="الكاشيرات"') +
      w('vat', p.from + p.to + vat, '', '<span class="wt">ضريبة القيمة المضافة</span><span class="wn">' + sar(vat) + '</span><small style="margin-top:auto">من مبيعات الفترة المختارة</small>') +
      w('last', last ? last.id : '', '', '<span class="wt">آخر فاتورة' + (last ? '<span class="num">' + new Date(last.at).toLocaleTimeString('en-GB', { timeZone: 'Asia/Riyadh', hour: '2-digit', minute: '2-digit' }) + '</span>' : '') + '</span>' + (last ? '<b style="margin-top:6px">' + esc(branchName(last.branch_id)) + '</b><span class="wpay"><span><span class="num">' + money(last.total) + '</span> ر.س</span><i>' + M.CHECK + '</i></span>' : '<span class="mute" style="margin-top:8px">ما فيه فواتير للحين</span>'), last ? 'data-sale="' + last.id + '"' : '') + '</div>';
  }

  Views.dash = () => {
    const p = ui.dashP || (ui.dashP = periodOf('today'));
    const list = salesIn(p); const inv = list.filter(s => s.kind === 'invoice');
    const net = netSales(list); const vat = r2(list.reduce((a, s) => a + (s.kind === 'invoice' ? +s.vat : -s.vat), 0));
    const pays = {}; inv.forEach(s => st().sale_payments.filter(x => x.sale_id === s.id).forEach(x => { pays[x.method] = (pays[x.method] || 0) + +x.amount - (x.method === 'cash' ? +s.change_due : 0); }));
    const span = Math.round((Date.parse(p.to) - Date.parse(p.from)) / 864e5) + 1; const sh_ = d => { const x = new Date(d + 'T12:00'); x.setDate(x.getDate() - span); return localDay(x); };
    const prev = p.key === 'today' || p.key === 'yesterday' || p.key === '7d' ? netSales(salesIn({ from: sh_(p.from), to: sh_(p.to) })) : 0; const dl = prev ? Math.round((net - prev) / prev * 100) : null;
    const OL = isGlobal() && K.online ? K.online(p.from, p.to) : null;
    const byB = visibleBranches().map(b => [b.name, netSales(list.filter(s => s.branch_id === b.id))]).concat(OL ? [['أونلاين (واتساب)', r2(OL.total)]] : []).sort((a, b) => b[1] - a[1]);
    const days = []; for (let i = 6; i >= 0; i--) { const d = new Date(); d.setDate(d.getDate() - i); const k = localDay(d); days.push([k, netSales(st().sales.filter(s => seesBranch(s.branch_id) && localDay(s.at) === k))]); }
    const dmax = Math.max(1, ...days.map(d => d[1]));
    const recent = inv.slice().sort((a, b) => b.at < a.at ? -1 : 1).slice(0, 6);
    const att = attention();
    const hr = +new Date().toLocaleString('en-GB', { timeZone: 'Asia/Riyadh', hour: '2-digit', hour12: false }) % 24, greet = hr < 12 ? 'صباح الخير' : 'مساء الخير', fn = String(me().full_name || '').split(' ')[0];
    const QA = [['#pos', 'pos', can('admin') ? 'شاشة البيع' : 'الكاشير', 'pri']].concat(can('admin', 'branch_manager') ? [['morn', 'sun', 'ملخص الصباح']] : []).concat([['#invoices', 'invoices', 'الفواتير'], ['#reports', 'reports', 'التقارير']]).slice(0, 4);
    const dm = '<section class="dm"><div class="dmh"><button class="dmmenu" id="dmMenu" aria-label="القائمة">' + icon('menu') + '</button><div class="dmt"><small>' + greet + (fn ? '، ' + esc(fn) : '') + '</small><b>' + (isGlobal() ? 'نظرة عامة' : esc(branchName(me().branch_id))) + '</b></div><span class="dmlive"><i></i><span class="num" id="dmClk">' + new Date().toLocaleTimeString('en-GB', { timeZone: 'Asia/Riyadh', hour: '2-digit', minute: '2-digit' }) + '</span></span></div>' +
      '<div class="dmq">' + QA.map(([h, ic, l, c], i) => '<button class="dmqb ' + (c || '') + '" ' + (h[0] === '#' ? 'data-go="' + h.slice(1) + '"' : 'data-dm="' + h + '"') + ' style="--i:' + i + '"><span>' + icon(ic) + '</span><small>' + l + '</small></button>').join('') + '</div>' +
      '<div class="dmseg" role="tablist">' + [['today', 'اليوم'], ['yesterday', 'أمس'], ['7d', '7 أيام'], ['month', 'الشهر']].map(([k, l]) => '<button role="tab" data-dp="' + k + '" class="' + (p.key === k ? 'on' : '') + '">' + l + '</button>').join('') + '<button data-dp="more" class="' + (['today', 'yesterday', '7d', 'month'].includes(p.key) ? '' : 'on') + '" aria-label="فترة ثانية">' + icon('cal') + '</button></div></section>';
    return '<div class="dsh">' + dm + K.head(isGlobal() ? 'نظرة عامة' : branchName(me().branch_id), '', can('admin', 'branch_manager') ? '<button class="btn" id="mornB">' + icon('sun') + 'ملخص الصباح</button><a class="btn pri" href="#pos">' + icon('pos') + (can('admin') ? 'شاشة البيع' : 'فتح الكاشير') + '</a>' : '') + periodChips(p, np => { ui.dashP = np; render(); }) + att +
      widgets(p, list, inv, net, vat, dl, span) + (K.mistCard && can('admin', 'accountant', 'branch_manager') ? K.mistCard(K.mistCache(p.from, p.to, 'dash'), { when: K.periodName(p) || '' }) : '') +
      '<div class="grid g2" style="margin-top:14px"><div class="card"><h2>المبيعات حسب الفرع</h2><div style="margin-top:12px">' + bars(byB) + '</div></div>' +
      '<div class="card"><h2>آخر 7 أيام</h2><div class="cols">' + days.map(d => '<div class="' + (d[0] === today() ? 'today' : '') + '" title="' + money(d[1]) + '"><span class="cv">' + (d[1] >= 1000 ? (d[1] / 1000).toFixed(1) + ' ألف' : Math.round(d[1])) + '</span><i style="height:' + (d[1] / dmax * 100) + '%"></i><span>' + dshort(d[0] + 'T12:00') + '</span></div>').join('') + '</div></div>' +
      '<div class="card"><h2>طرق الدفع</h2><div style="margin-top:12px">' + bars(Object.entries(pays).map(([k, v]) => [payName(k), r2(v)]).sort((a, b) => b[1] - a[1]), 'g') + '</div></div>' +
      '<div class="card"><h2>آخر الفواتير</h2>' + table(['الفاتورة', 'الفرع', 'الوقت', 'الإجمالي'], recent.map(s => tr(['<b class="num">' + esc(s.no) + '</b>', esc(branchName(s.branch_id)), '<span class="num">' + new Date(s.at).toLocaleTimeString('en-GB', { timeZone: 'Asia/Riyadh', hour: '2-digit', minute: '2-digit' }) + '</span>', sar(s.total)], 'class="click" data-sale="' + s.id + '"'))) + '</div></div>' +
      '</div>';
  };
  Views.dash_bind = m => {
    const mb = $('#mornB', m); if (mb) mb.onclick = () => morning(true); setTimeout(() => morning(), 700);
    const dmM = $('#dmMenu', m); if (dmM) dmM.onclick = e => { e.stopPropagation(); const b = $('#menuBtn', m); if (b) b.click(); };
    $$('[data-dm="morn"]', m).forEach(b => b.onclick = () => morning(true));
    $$('[data-dp]', m).forEach(b => b.onclick = () => { const k = b.dataset.dp; if (k === 'more') { const s = $('.pk .psel', m); if (s) { s.focus(); if (s.showPicker) try { s.showPicker(); } catch (e) { s.click(); } else s.click(); } return; } ui.dashP = periodOf(k); render(); });
    clearInterval(ui.dmClk); ui.dmClk = setInterval(() => { const c = $('#dmClk'); if (!c) return clearInterval(ui.dmClk); c.textContent = new Date().toLocaleTimeString('en-GB', { timeZone: 'Asia/Riyadh', hour: '2-digit', minute: '2-digit' }); }, 15000);
    $$('[data-sale]', m).forEach(r => r.onclick = () => showReceipt(st().sales.find(s => s.id === r.dataset.sale)));
    $$('[data-go]', m).forEach(b => b.onclick = () => { location.hash = b.dataset.go; });
    const G = ui._att || [];
    $$('[data-att]', m).forEach(b => b.onclick = () => { const [v, k0] = G[+b.dataset.att], k = Object.assign({}, k0), r = k.rates; delete k.rates; Object.assign(ui, k); if (location.hash.slice(1) === v) render(); else location.hash = v; if (r) setTimeout(() => { const x = $('#rates'); if (x) x.click(); }, 300); });
  };

  // ================= الكاشيرات =================
  // ---------- حركة الدرج: استلام الإدارة، إيداع البنك، مسحوبات المالك ----------
  const KIND = { handover: 'تسليم للإدارة', bank: 'إيداع في البنك', owner: 'مسحوبات شخصية للمالك' };
  const n2 = v => { const x = +K.digits(v).replace(/,/g, '').replace(/[^\d.]/g, ''); return isFinite(x) ? r2(x) : 0; };
  function cashMoveDialog(sh, type) {
    if (K.viewOnly('حركة نقد الدرج')) return;
    const out = type === 'withdrawal', boss = can('admin', 'branch_manager'); const cash = API.shiftSummary(st(), sh).expected_cash; let kind = 'handover';
    const who = (Array.isArray(opt().receivers) && opt().receivers.length ? opt().receivers : ['ريان', 'سليمان']); let rcv = ''; const keep0 = r2(cash - +sh.opening_cash);
    const d = modal('<h2>' + (out ? 'استلام نقد من الدرج' : 'إضافة نقد للدرج') + '</h2><div class="chg"><span>الموجود في الدرج حسب النظام</span><span class="num">' + money(cash) + '</span></div>' + (boss ? '<div class="seg" id="kd">' + (out ? ['handover', 'bank', 'owner'] : ['handover', 'bank']).map(k => '<button data-k="' + k + '">' + (out ? KIND[k] : k === 'bank' ? 'من البنك' : 'من الإدارة') + '</button>').join('') + '</div>' : '') +
      '<label class="f">المبلغ (ر.س)<input id="am" inputmode="decimal" dir="ltr" autocomplete="off" style="font-size:24px;font-weight:600;min-height:56px"></label>' + (out ? '<div class="chips" style="flex-wrap:wrap">' + (keep0 > 0 ? '<button class="chip" data-a="' + keep0 + '">كل المبيعات النقدية <span class="num">' + money(keep0) + '</span></button>' : '') + [100, 500, 1000].filter(x => x < cash).map(x => '<button class="chip" data-a="' + x + '"><span class="num">' + x + '</span></button>').join('') + '</div><div id="wb"><span class="f" style="display:block">المستلم</span><div class="rcvg">' + who.map(w => '<button class="rcv" data-w="' + esc(w) + '">' + K.avatar({ full_name: w }) + '<b>' + esc(w) + '</b></button>').join('') + '</div></div>' : '') + '<label class="f">ملاحظة<input id="rs" placeholder="' + (out ? 'مثال: مبيعات اليوم' : 'مثال: فكة') + '"></label><div class="row end"><button class="btn" data-close>إلغاء</button><button class="btn pri" id="ok">' + (out ? 'تسجيل الاستلام' : 'تسجيل الإضافة') + '</button></div>');
    const set = k => { kind = k; $$('#kd button', d.el).forEach(b => b.classList.toggle('on', b.dataset.k === k)); const w = $('#wb', d.el); if (w) w.hidden = k === 'bank'; }; $$('#kd button', d.el).forEach(b => b.onclick = () => set(b.dataset.k)); set('handover');
    $$('[data-a]', d.el).forEach(b => b.onclick = () => { $('#am', d.el).value = b.dataset.a; }); $$('[data-w]', d.el).forEach(b => b.onclick = () => { rcv = b.dataset.w; $$('[data-w]', d.el).forEach(x => x.classList.toggle('on', x === b)); });
    $('#ok', d.el).onclick = async () => {
      const a = n2($('#am', d.el).value), w = out && kind !== 'bank' ? rcv : ''; if (!(a > 0)) return toast('اكتب المبلغ', true); if (out && a > cash) return toast('الموجود في الدرج ' + money(cash) + ' فقط', true); if (out && kind !== 'bank' && !w) return toast('اختر مين استلم المبلغ', true);
      try { const m = await run('add_cash_move', sh.id, type, a, $('#rs', d.el).value.trim(), kind, w); d.close(); render(); if (out) voucher(sh, m); else toast('انضاف المبلغ للدرج'); } catch (e) { }
    };
  }
  const moveTitle = m => m.kind === 'resv' ? (m.move_type === 'deposit' ? 'عربون حجز' : 'إرجاع عربون') + (m.reason ? '، ' + m.reason.replace(/^.*?(\S+-R\d+).*$/, '$1') : '') : m.move_type === 'deposit' ? 'إضافة نقد ' + (m.kind === 'handover' ? 'من الإدارة' : 'من البنك') : (KIND[m.kind] || KIND.bank) + (m.receiver ? '، استلمه ' + m.receiver : '');
  function printVoucher(sh, m) {
    const z = opt().paper === '58' ? '58' : '80', s = st().settings;
    K.printHTML('<div class="rcp' + (z === '58' ? ' w58' : '') + '">' + (API.live ? '' : '<div class="demo">نسخة تجريبية</div>') + '<img class="logo" src="img/logo.png" alt=""><div class="ttl">' + (m.move_type === 'deposit' ? 'سند إضافة نقد للدرج' : 'سند استلام نقد من الدرج') + '</div><div style="text-align:center;font-weight:700;margin:1mm 0 3mm;line-height:1.5">' + esc(branchName(sh.branch_id)) + ' · ' + (m.move_type === 'deposit' ? 'إضافة' : esc(KIND[m.kind] || KIND.bank)) + '</div><div class="kv"><span>المنشأة</span><span>' + esc(s.company_name) + '</span><span>الفرع</span><span>' + esc(branchName(sh.branch_id)) + '</span><span>الوردية</span><b class="n">' + esc(sh.no) + '</b><span>التاريخ</span><span>' + dt(m.at) + '</span><span>النوع</span><span>' + (m.move_type === 'deposit' ? 'إضافة' : KIND[m.kind] || KIND.bank) + '</span><span>سجله</span><span>' + esc(staffName(m.created_by)) + '</span>' + (m.receiver ? '<span>المستلم</span><b>' + esc(m.receiver) + '</b>' : '') + '</div><div class="gt"><span>المبلغ</span><span><b class="n">' + money(m.amount) + '</b> ر.س</span></div>' + (m.reason ? '<div>ملاحظة: ' + esc(m.reason) + '</div>' : '') + '<div class="foot" style="margin-top:9mm;text-align:start;line-height:3">توقيع المستلم ....................<br>توقيع الكاشير ....................</div></div>', z, null, ((m.move_type === 'deposit' ? 'إضافة نقد للدرج' : 'استلام نقد الدرج') + ' - ' + branchName(sh.branch_id).replace(/[()\[\]]/g, ' ') + ' - ' + K.localDay(m.at)).replace(/[\/:*?"<>|]/g, ' ').replace(/\s+/g, ' ').trim());
  }
  function voucher(sh, m) { const d = modal('<div class="row"><span class="tick">' + icon('check') + '</span><div><h2>تسجل استلام <span class="num">' + money(m.amount) + '</span> ر.س</h2><span class="mute">' + esc(moveTitle(m)) + '</span></div></div><div class="row end"><button class="btn" data-close>إغلاق</button><button class="btn pri" id="pv">' + icon('print') + 'طباعة سند الاستلام</button></div>', { noFocus: true }); $('#pv', d.el).onclick = () => printVoucher(sh, m); }
  // كل ما خرج من الدرج أو دخله في الوردية غير المبيعات
  function drawerMoves(sh) {
    const cat = id => (st().expense_categories.find(c => c.id === id) || {}).name || 'مصروف';
    return st().cash_moves.filter(m => m.shift_id === sh.id).map(m => ({ at: m.at, t: moveTitle(m), s: m.reason, a: m.move_type === 'deposit' ? +m.amount : -m.amount, m })).concat(st().expenses.filter(e => e.shift_id === sh.id).map(e => ({ at: e.at || e.created_at, t: 'مصروف ' + cat(e.category_id), s: e.note, a: -e.amount }))).sort((a, b) => b.at < a.at ? -1 : 1);
  }
  const nonCash = s => Object.entries(s.payments).filter(([k]) => k !== 'cash' && !k.startsWith('refund_')).reduce((a, [, v]) => a + v, 0);
  // نافذة الكاشير المفتوح: تُستخدم من شاشة الكاشير
  function shiftDialog(sh) {
    const s = API.shiftSummary(st(), sh); const mv = can('branch_manager'), own = can('admin'), L = drawerMoves(sh);
    const d = modal('<div class="row between"><h2>' + esc(sh.register_name) + '، ' + esc(branchName(sh.branch_id)) + '</h2><button class="btn sm ghost" data-close>إغلاق</button></div><p class="mute" style="margin:0"><span class="num">' + esc(sh.no) + '</span> فتحه ' + esc(staffName(sh.opened_by)) + ' ' + dt(sh.opened_at) + '</p>' + shiftTot(sh, s) + (L.length ? '<h3>حركة الدرج</h3><div class="mvl">' + L.map((x, i) => '<div><span><b>' + esc(x.t) + '</b><br><span class="small mute">' + dt(x.at) + (x.s ? '، ' + esc(x.s) : '') + '</span></span><b class="num ' + (x.a < 0 ? 'bad' : 'ok') + '">' + money(x.a) + '</b>' + (x.m ? '<button class="ib" data-pv="' + i + '" title="طباعة السند" aria-label="طباعة السند">' + icon('print') + '</button>' : '<span></span>') + '</div>').join('') + '</div>' : '') + '<div class="row">' + (!own && me().role !== 'accountant' ? '<button class="btn" data-q="w">استلام نقد</button>' : '') + (mv ? '<button class="btn" data-q="d">إضافة نقد</button>' : '') + (own ? '' : '<button class="btn" data-q="e">مصروف</button>') + '<button class="btn" data-q="x">تقرير الوردية</button>' + (!own && me().role !== 'accountant' ? '<button class="btn pri" data-q="c">إقفال الكاشير</button>' : '') + '</div>', { noFocus: true });
    const A = { w: () => cashMoveDialog(sh, 'withdrawal'), d: () => cashMoveDialog(sh, 'deposit'), e: () => expenseDialog(sh), x: () => K.zReport(sh), c: () => K.closeShiftDialog(sh) }; $$('[data-q]', d.el).forEach(b => b.onclick = () => { d.close(); A[b.dataset.q](); }); $$('[data-pv]', d.el).forEach(b => b.onclick = () => printVoucher(sh, L[b.dataset.pv].m));
  }
  const shiftTot = (sh, s) => '<div class="tot"><span class="mute">مبيعات (' + s.invoices + ' فاتورة)</span><span class="num">' + money(s.sales_total) + '</span>' + (s.returns ? '<span class="mute">مرتجعات</span><span class="num">' + money(s.returns_total) + '</span>' : '') + '<span class="mute">نقداً</span><span class="num">' + money(s.payments.cash || 0) + '</span><span class="mute">بطاقات وغيرها</span><span class="num">' + money(nonCash(s)) + '</span><span class="mute">الافتتاحي</span><span class="num">' + money(sh.opening_cash) + '</span>' + (s.withdrawals ? '<span class="mute">سحوبات</span><span class="num">' + money(s.withdrawals) + '</span>' : '') + (s.deposits ? '<span class="mute">إيداعات</span><span class="num">' + money(s.deposits) + '</span>' : '') + (s.cash_expenses ? '<span class="mute">مصروفات</span><span class="num">' + money(s.cash_expenses) + '</span>' : '') + '<b>النقد المتوقع في الدرج</b><b class="num">' + money(s.expected_cash) + '</b></div>';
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
      '<div class="card">' + table(H, list.slice(0, 300).map(s => tr(['<span class="ivn"><i class="ivi' + (s.kind === 'invoice' ? '' : ' cn') + '">' + icon(s.kind === 'invoice' ? 'invoices' : 'ret') + '</i><b class="num">' + esc(s.no) + '</b></span>', s.kind === 'invoice' ? 'فاتورة' : '<span class="bad">إشعار دائن</span>', esc(branchName(s.branch_id)), dt(s.at), esc(s.salesperson_id ? staffName(s.salesperson_id) : '—'), sar(s.kind === 'invoice' ? s.total : -s.total), s.kind === 'invoice' ? STAT[s.status] : ''], 'class="click ivr" tabindex="0" data-sale="' + s.id + '"', H)), { stack: true, empty: 'ما فيه فواتير في هذي الفترة' }) + (list.length > 300 ? '<p class="mute small">يعرض أول 300 فقط</p>' : '') + '</div>';
  };
  Views.invoices_bind = m => {
    const qi = $('#invQ', m); qi.oninput = () => { ui.invQ = qi.value; clearTimeout(ui.iT); ui.iT = setTimeout(() => { render(); const n = $('#invQ'); n.focus(); n.setSelectionRange(n.value.length, n.value.length); }, 300); };
    $('#invM', m).onchange = e => { ui.invM = e.target.value; render(); };
    qi.onkeydown = async e => { if (e.key === 'Enter' && /^[A-Za-z0-9]{2,6}-\d+$/.test(qi.value.trim())) { const f = await findSale(qi.value.trim().toUpperCase()); f ? openSale(f.id) : toast('ما لقينا فاتورة بهذا الرقم', true); } };
    $('#invX', m).onclick = () => { const l = invList(); K.csv('الفواتير', [['الرقم', 'النوع', 'الفرع', 'التاريخ', 'الكاشير', 'البائع', 'العميل', 'الجوال', 'طرق الدفع', 'قبل الضريبة', 'الضريبة', 'الإجمالي']].concat(l.map(s => { const g = s.kind === 'invoice' ? 1 : -1; return [s.no, g > 0 ? 'فاتورة' : 'إشعار دائن', branchName(s.branch_id), localDay(s.at), staffName(s.cashier_id), s.salesperson_id ? staffName(s.salesperson_id) : '', s.customer_name, s.customer_phone, st().sale_payments.filter(x => x.sale_id === s.id).map(x => payName(x.method) + ' ' + x.amount).join(' + '), g * s.subtotal, g * s.vat, g * s.total]; }))); };
    const bs = $('#invB', m); if (bs) bs.onchange = () => { ui.invB = bs.value; render(); };
    $$('[data-sale]', m).forEach(r => { r.onclick = () => openSale(r.dataset.sale); r.onkeydown = e => { if (e.key === 'Enter' && e.target === r) openSale(r.dataset.sale); }; });
  };
  async function findSale(no) { no = K.normNo(no); return st().sales.find(x => x.no === no) || (API.findSale ? await API.findSale(no) : null); }
  function openSale(id, ret) {
    const s = st().sales.find(x => x.id === id);
    const canRet = s.kind === 'invoice' && s.status !== 'returned' && can('branch_manager', 'cashier');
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
      '<label class="f">طريقة الاسترداد<select id="rm">' + payMethods().map(x => '<option value="' + x.code + '"' + (x.code === paidBy ? ' selected' : '') + '>' + esc(x.name) + (x.code === 'cash' ? ' من الدرج' : '') + '</option>').join('') + '<option value="credit"' + (paidBy === 'credit' ? ' selected' : '') + '>رصيد للعميل، يشتري به بعدين</option></select></label><div id="rcu" hidden></div><div class="chg"><span>المبلغ المسترد</span><span class="num" id="rt"></span></div><div class="row end"><button class="btn" data-close>إلغاء</button><button class="btn pri" id="ok">إصدار إشعار دائن</button></div>', { noFocus: true });
    const upd = () => { $('#rt', d.el).textContent = money($$('[data-ri]', d.el).reduce((a, x) => { const i = items.find(z => z.id === x.dataset.ri); return a + (+i.qty ? i.line_total * Math.min(+x.value || 0, +x.dataset.max) / i.qty : 0); }, 0)); };
    $$('[data-ri]', d.el).forEach(x => x.oninput = upd); upd();
    let RC = s.customer_id ? { id: s.customer_id, name: s.customer_name || s.customer_phone } : null; const rm = $('#rm', d.el), rcu = $('#rcu', d.el), drawC = () => { rcu.hidden = rm.value !== 'credit'; rcu.innerHTML = '<button type="button" class="btn" id="rcb"' + (s.customer_id ? ' disabled' : '') + '>' + icon('mine') + (RC ? 'الرصيد ينحفظ لـ ' + esc(RC.name) : 'اختر العميل اللي ينحفظ له الرصيد') + '</button>'; $('#rcb', d.el).onclick = () => K.customerPicker(null, x => { if (x) { RC = x; drawC(); } }); }; rm.onchange = drawC; drawC();
    $('#ok', d.el).onclick = async () => {
      const its = $$('[data-ri]', d.el).map(i => ({ sale_item_id: i.dataset.ri, qty: +i.value })).filter(x => x.qty > 0);
      if (!its.length) return toast('حدد كمية المرتجع', true); if ($$('[data-ri]', d.el).some(i => +i.value > +i.dataset.max)) return toast('كمية المرتجع أكبر من المتبقي', true);
      const sh = (K.openShiftOf(s.branch_id) || {}).id, cr = rm.value === 'credit'; if (cr && !RC) return toast('اختر العميل اللي ينحفظ له الرصيد', true);
      try { const cn = cr && !s.customer_id ? await run('return_to_credit', s.id, its, sh, RC.id) : await run('return_sale', s.id, its, rm.value, sh); if (cr && K.loadWallet) K.loadWallet(RC.id, true); d.close(); render(); showReceipt(cn); toast('صدر إشعار دائن ورجع المخزون'); } catch (e) { }
    };
  }

  // ================= المصروفات =================
  function expenseDialog(sh) {
    if (K.viewOnly('تسجيل المصروفات')) return;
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
  Object.assign(K, { expenseDialog, cashMoveDialog, shiftDialog, shiftTot, drawerMoves, openSale, findSale, printVoucher, moveTitle, MOVE_KIND: KIND });
  Views.expenses = () => {
    const p = ui.exP || (ui.exP = periodOf('month'));
    const list = st().expenses.filter(e => (e.branch_id ? seesBranch(e.branch_id) : isGlobal()) && e.date >= p.from && e.date <= p.to).sort((a, b) => b.date < a.date ? -1 : 1);
    const cat = id => (st().expense_categories.find(c => c.id === id) || {}).name;
    const byCat = {}; list.forEach(e => byCat[cat(e.category_id)] = r2((byCat[cat(e.category_id)] || 0) + +e.amount));
    const tot = r2(list.reduce((a, e) => a + +e.amount, 0));
    const H = ['الرقم', 'التاريخ', 'الفرع', 'البند', 'المبلغ', 'الضريبة', 'الدفع', 'ملاحظة'];
    const canAdd = can('accountant', 'branch_manager'), own = can('admin'), fx = K.fx, vat = r2(list.reduce((a, e) => a + +e.vat, 0));
    const src = e => e.shift_id ? 'drawer' : 'admin', f = ui.exF || 'all', cnt = { all: list.length, drawer: 0, admin: 0 }; list.forEach(e => cnt[src(e)]++);
    const fl = list.filter(e => f === 'all' || src(e) === f), N = ui.exN || 20, vis = fl.slice(0, N), mx = Math.max(1, ...list.map(e => +e.amount));
    const cats = Object.entries(byCat).sort((a, b) => b[1] - a[1]), CH = ['#4d7488', '#a07850', '#7a6896', '#5b8769', '#a65a5a', '#4f6d99', '#7d8750', '#5d8a8a'];
    const chue = n => CH[Math.max(0, st().expense_categories.findIndex(c => c.name === n)) % CH.length];
    const days = []; vis.forEach(e => { const g = days[days.length - 1]; if (g && g.d === e.date) g.l.push(e); else days.push({ d: e.date, l: [e] }); });
    let n = 0;
    const row = e => { const c = cat(e.category_id) || 'بدون بند', h = chue(c);
      return '<div class="shr fxr fxex" style="--h:' + h + ';--i:' + (n++) + '"><span class="shb"><span class="shbi">' + icon('expenses') + '</span><span class="shbt"><b>' + esc(c) + '</b><small><span class="num">' + esc(e.no) + '</span>' + (e.note ? '، ' + esc(e.note) : '') + '</small></span></span>' +
        '<span class="fxbr">' + icon(e.branch_id ? 'pos' : 'acc') + '<span>' + esc(e.branch_id ? branchName(e.branch_id) : 'الإدارة') + '</span></span>' +
        '<span class="fxpay ' + (e.shift_id ? 'dw' : '') + '">' + icon(e.shift_id ? 'cash' : e.pay_method === 'bank' ? 'bank' : e.pay_method === 'cash' ? 'cash' : 'card') + (e.shift_id ? 'من الدرج' : esc(payName(e.pay_method))) + '</span>' +
        '<span class="fxv"><b class="num">' + money(e.amount) + '</b><i class="shbar"><i style="--w:' + Math.max(3, e.amount / mx * 100).toFixed(1) + '%"></i></i>' + (+e.vat ? '<small>ضريبة <span class="num">' + money(e.vat) + '</span></small>' : '<small>بدون ضريبة</small>') + '</span></div>'; };
    return K.head('المصروفات', 'الإجمالي ' + money(tot) + ' ر.س', canAdd ? '<button class="btn pri" id="addEx">' + icon('plus') + 'مصروف جديد</button>' + K.exportBtn('المصروفات') : own ? K.exportBtn('المصروفات') : '<a class="btn pri" href="#pos">مصروف من الدرج</a>') + periodChips(p, np => { ui.exP = np; ui.exN = 0; render(); }) +
      '<section class="card shlog fxexp">' + fx.sec('expenses', 'المصروفات', 'كل مصروف انصرف في الفترة، من أدراج الكاشير أو من الإدارة.', '<span class="shlive"><i></i><span class="num">' + list.length + '</span> مصروف</span>') +
      '<div class="shstat">' + fx.ring(tot > 0 && cats.length ? cats[0][1] / tot * 100 : 0, cats.length ? esc(cats[0][0]) : 'لا شيء', 'ok') + fx.stat('expenses', 'إجمالي المصروفات', money(tot), 'ر.س', tot ? 'short' : '') + fx.stat('percent', 'ضريبة المدخلات', money(vat), 'ر.س') + fx.stat('cash', 'من أدراج الكاشير', money(r2(list.filter(e => e.shift_id).reduce((a, e) => a + +e.amount, 0))), 'ر.س') + '</div>' +
      (cats.length ? '<div class="fxcats">' + cats.map(([k, v], i) => '<div class="fxcat" style="--h:' + chue(k) + ';--i:' + i + ';--w:' + (v / cats[0][1] * 100).toFixed(1) + '%"><span class="shbi">' + icon('tag') + '</span><span class="fxcn"><b>' + esc(k) + '</b><i class="shbar"><i></i></i></span><span class="fxcv"><b class="num">' + money(v) + '</b><small><span class="num">' + (v / tot * 100).toFixed(0) + '%</span></small></span></div>').join('') + '</div>' : '') +
      fx.seg([['all', 'الكل', 'list', cnt.all], ['drawer', 'من الدرج', 'cash', cnt.drawer, 'over'], ['admin', 'من الإدارة', 'acc', cnt.admin, 'ok']], f, 'exf', 'مصدر المصروف') +
      (vis.length ? '<div class="shlist">' + days.map(g => fx.day('cal', esc(fx.dayLbl(g.d)), '<span class="num">' + g.l.length + '</span> مصروف، <b class="num">' + money(r2(g.l.reduce((a, e) => a + +e.amount, 0))) + '</b> ر.س', g.l.map(row).join(''))).join('') + '</div>' +
        (fl.length > N ? '<button class="shmore" id="exMore">' + '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>' + 'عرض أقدم <span class="num">(' + Math.min(20, fl.length - N) + ')</span></button>' : '') : '<div class="shempty">' + icon('expenses') + '<b>ما فيه مصروفات في هذي الفترة</b></div>') + '</section>' +
      '<div hidden>' + table(H, list.map(e => tr(['<b class="num">' + esc(e.no) + '</b>', esc(e.date), esc(e.branch_id ? branchName(e.branch_id) : 'الإدارة'), esc(cat(e.category_id)), money(e.amount), money(e.vat), (e.shift_id ? 'من الدرج' : payName(e.pay_method)), esc(e.note || '')], '', H))) + '</div>';
  };
  Views.expenses_bind = m => { const b = $('#addEx', m); if (b) b.onclick = () => expenseDialog(null);
    $$('[data-exf]', m).forEach(x => x.onclick = () => { if (ui.exF === x.dataset.exf) return; ui.exF = x.dataset.exf; ui.exN = 0; App.keepScroll = true; render(); });
    const mo = $('#exMore', m); if (mo) mo.onclick = () => { ui.exN = (ui.exN || 20) + 20; App.keepScroll = true; render(); };
    K.fx.glide($('.fxexp .shseg', m), 'ex'); K.fx.tilt(m); };
})();
