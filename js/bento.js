// شبكة البطاقات (Bento Grid) لكل الشاشات: نفس الشكل والحركة، والأرقام من بيانات الشاشة نفسها
(function () {
  'use strict';
  const { $, $$, esc, r2, money, sar, st, me, can, icon, localDay, today, App, seesBranch, branchName, isGlobal } = K, M = window.KMotion, ui = App.ui, DAY = 864e5;
  const sg = s => s.kind === 'invoice' ? +s.total : -s.total, sum = (l, f) => l.reduce((a, x) => a + (+f(x) || 0), 0), n = v => '<span class="num">' + v + '</span>', pc = (a, b) => b > 0 ? Math.max(0, a / b * 100) : 0;
  const big = v => Math.round(v).toLocaleString('en-US');
  const T = (k, v, c, h) => '<div class="wg ' + (c || '') + '" data-mo="' + k + '" data-mv="' + esc(String(v)) + '">' + h + '</div>';
  const top = (l, ic) => '<span class="wt">' + l + (ic ? '<span class="wic">' + icon(ic) + '</span>' : '') + '</span>';
  const hero = (k, l, v, sub, vals) => T(k, v + sub, 'dk w2', top(l) + '<span class="wn">' + v + '</span>' + (sub ? '<small>' + sub + '</small>' : '') + (vals ? M.line(vals) : ''));
  const bar = (k, l, v, sub, C) => { const m = Math.max(1, ...C); return T(k, v + sub, '', top(l) + '<span class="wn">' + v + '</span>' + (sub ? '<small>' + sub + '</small>' : '') + '<span class="wb" aria-hidden="true">' + C.map((c, i) => '<i class="' + (c === m ? 'mx' : c > 0 ? '' : 'z') + '" style="--n:' + i + ';height:' + (Math.max(0, c) / m * 100).toFixed(0) + '%"></i>').join('') + '</span>'); };
  const ring = (k, p, l, dk) => T(k, l + Math.round(p), 'wrg' + (dk ? ' dk' : ''), M.ring(p, Math.round(p) + '%', l));
  const stat = (k, l, v, sub, ic, c) => T(k, v + sub, c || '', top(l, ic) + '<span class="wn">' + v + '</span><small class="wbt">' + (sub || '') + '</small>');
  const who = (k, l, x, v, sub) => T(k, (x.full_name || '') + v, 'wwh', top(l, 'leaders') + '<span class="wwp">' + K.avatar(x) + '<b>' + esc(x.full_name || '') + '</b></span><small class="wbt">' + v + (sub ? ' · ' + sub : '') + '</small>');
  const RS = ' <small>ر.س</small>';
  const wrap = h => '<div class="wgs wgx">' + h + '</div>';
  // توزيع قيم على خانات الفترة (أيام أو ساعات)، أو على آخر أسابيع
  const hOf = t => +new Date(t).toLocaleString('en-GB', { timeZone: 'Asia/Riyadh', hour: '2-digit', hour12: false }) % 24;
  function split(l, p, at, f) {
    if (p.from === p.to) { const H = l.map(x => hOf(at(x))), lo = Math.min(9, ...H), hi = Math.max(p.from === today() ? hOf(Date.now()) : 22, lo + 1, ...H), a = new Array(hi - lo + 1).fill(0); l.forEach((x, i) => { a[H[i] - lo] += f(x); }); return a; }
    const t0 = Date.parse(p.from), d = Math.round((Date.parse(p.to) - t0) / DAY) + 1, c = Math.min(12, d), a = new Array(c).fill(0); l.forEach(x => { const i = Math.floor((Date.parse(localDay(at(x))) - t0) / DAY / (d / c)); if (i >= 0 && i < c) a[i] += f(x); }); return a;
  }
  const weeks = (l, at, f, c) => { c = c || 8; const a = new Array(c).fill(0), now = Date.now(); l.forEach(x => { const i = c - 1 - Math.floor((now - Date.parse(at(x))) / (7 * DAY)); if (i >= 0 && i < c) a[i] += f(x); }); return a; };
  const cum = a => { let s = 0; return [0].concat(a.map(v => s += v)); };
  const line = (p, a) => p.from === p.to ? cum(a) : a;

  // بطاقات كل شاشة. ترجع [المكان، المحتوى]
  const V = {
    invoices(m) {
      const p = ui.invP; if (!p) return; let l = K.salesIn(p, ui.invB || ''); if (me().role === 'salesperson') l = l.filter(s => s.salesperson_id === me().id);
      const inv = l.filter(s => s.kind === 'invoice'), back = l.filter(s => s.kind !== 'invoice'), net = sum(l, sg), ids = new Map(inv.map(s => [s.id, +s.change_due || 0])); let all = 0, card = 0; st().sale_payments.forEach(x => { if (!ids.has(x.sale_id)) return; const a = +x.amount - (x.method === 'cash' ? ids.get(x.sale_id) : 0); all += a; if (x.method !== 'cash') card += a; });
      return [m.querySelector(':scope>.card'), hero('i1', 'صافي المبيعات', sar(net), back.length ? 'بعد مرتجعات ' + n(money(sum(back, s => s.total))) : '', line(p, split(l, p, s => s.at, sg))) + bar('i2', 'عدد الفواتير', n(inv.length), 'متوسط الفاتورة ' + n(money(inv.length ? sum(inv, s => s.total) / inv.length : 0)), split(inv, p, s => s.at, () => 1)) + ring('i3', pc(card, all), 'شبكة وغيرها', 1)];
    },
    leaders(m) {
      const L = K.ldData && K.ldData(); if (!L || !L.rows.length) return; const box = $('.ld', m), tot = sum(L.rows, x => x.net), inv = sum(L.rows, x => x.invoices), d = new Date().getDate();
      return [box && box.firstElementChild, hero('l1', 'مجموع مبيعات المنافسة', n(big(tot)) + RS, n(L.rows.length) + ' بائع', L.rows.slice(0, 12).map(x => x.net).reverse()) + bar('l2', 'فواتير الشهر', n(big(inv)), 'متوسط الفاتورة ' + n(big(inv ? tot / inv : 0)), L.rows.slice(0, 10).map(x => x.invoices)) + ring('l3', L.cur ? d / L.last * 100 : 100, 'من الشهر', 1)];
    },
    customers(m) {
      if (ui.cuId) return; const A = K.custAll(), S = K.custStats(), comp = A.filter(x => x.kind === 'company').length, buy = S ? A.filter(x => S[x.id] && S[x.id].invoices) : [], rep = S ? buy.filter(x => S[x.id].invoices > 1).length : 0, t = S && buy.slice().sort((a, b) => S[b.id].total - S[a.id].total)[0];
      return [m.querySelector(':scope>.card'), hero('c1', 'كل العملاء', n(big(A.length)), n(comp) + ' منشأة', cum(weeks(A.filter(x => x.created_at), x => x.created_at, () => 1))) + ring('c2', pc(rep, buy.length), 'رجعوا يشترون') + (t ? who('c3', 'أكثر عميل شراء', { full_name: t.name }, n(big(S[t.id].total)) + ' ر.س', n(S[t.id].invoices) + ' فاتورة') : stat('c3', 'أكثر عميل شراء', '—', 'يطلع مع أول فاتورة باسم عميل', 'leaders'))];
    },
    moves(m) {
      const X = K.movesNow; if (!X || ui.stLg) return; const t = today(), D = X.mv.filter(x => localDay(x.at) === t), inn = sum(D.filter(x => x.qty > 0), x => x.qty), out = sum(D.filter(x => x.qty < 0), x => -x.qty), adj = D.filter(x => x.move_type === 'adjust').length;
      const H = new Array(12).fill(0), h1 = hOf(Date.now()); D.forEach(x => { const i = 11 - (h1 - hOf(x.at)); if (i >= 0) H[i]++; });
      const W = new Array(7).fill(0); X.mv.forEach(x => { const i = 6 - Math.round((Date.parse(t) - Date.parse(localDay(x.at))) / DAY); if (i >= 0 && i < 7) W[i]++; });
      return [m.querySelector('.mvbar'), hero('m1', 'سندات اليوم', n(D.length), 'في ' + esc(K.whName(X.wid)), cum(H)) + bar('m2', 'آخر 7 أيام', n(sum(W, v => v)), 'سند حركة', W) + T('m3', inn + '/' + out, 'wio', top('وارد وصادر اليوم', 'transfers') + '<span class="wio2"><span class="in"><b class="num">' + big(inn) + '</b><small>وارد</small></span><span class="out"><b class="num">' + big(out) + '</b><small>صادر</small></span></span><small class="wbt">' + (adj ? n(adj) + ' تعديل وجرد' : 'بالقطعة والمتر') + '</small>')];
    },
    transfers(m) {
      const ws = K.visibleWarehouses().map(w => w.id), L = st().transfers.filter(t => ws.includes(t.from_warehouse_id) || ws.includes(t.to_warehouse_id)), ids = new Map(L.map(t => [t.id, t])), way = L.filter(t => t.status === 'sent').length, got = L.filter(t => t.status !== 'sent').length, I = st().transfer_items.filter(i => ids.has(i.transfer_id)).map(i => ({ at: ids.get(i.transfer_id).sent_at, q: +i.qty })), rq = (st().transfer_requests || []).filter(r => r.status === 'open' && ws.includes(r.from_warehouse_id)).length;
      return [m.querySelector(':scope>.card'), hero('t1', 'اللي انتقل بين المستودعات', n(big(sum(I, i => i.q))), 'قطعة ومتر في ' + n(L.length) + ' تحويل', weeks(I.filter(i => i.at), i => i.at, i => i.q)) + stat('t2', 'في الطريق', n(way), way ? 'تنتظر الاستلام' : rq ? n(rq) + ' طلب ينتظر ردك' : 'ما فيه شيء معلّق', 'transfers', way || rq ? 'gd' : '') + ring('t3', pc(got, L.length), 'مستلمة', 1)];
    },
    purchases(m) {
      if (ui.po) return; const ws = K.visibleWarehouses().map(w => w.id), L = st().purchases.filter(p => p.status !== 'void' && (isGlobal() || ws.includes(p.warehouse_id))), due = sum(st().suppliers, s => Math.max(0, +s.balance || 0)), by = new Map(); L.forEach(p => by.set(p.supplier_id, (by.get(p.supplier_id) || 0) + +p.total)); const t = [...by].sort((a, b) => b[1] - a[1])[0], s = t && st().suppliers.find(x => x.id === t[0]);
      return [m.querySelector(':scope>.tabs'), hero('p1', 'إجمالي المشتريات', n(big(sum(L, p => p.total))) + RS, n(L.length) + ' فاتورة شراء', weeks(L, p => p.date + 'T12:00', p => +p.total)) + stat('p2', 'المستحق للموردين', n(big(due)), due ? 'ر.س، آجل ما انسدد' : 'كل شيء مسدد', 'wallet', due ? 'gd' : '') + (s ? who('p3', 'أكثر مورد', { full_name: s.name }, n(big(t[1])) + ' ر.س') : stat('p3', 'الموردون', n(st().suppliers.length), '', 'purchases'))];
    },
    expenses(m) {
      const p = ui.exP; if (!p) return; const L = st().expenses.filter(e => (e.branch_id ? seesBranch(e.branch_id) : isGlobal()) && e.date >= p.from && e.date <= p.to), tot = sum(L, e => e.amount), by = new Map(); L.forEach(e => by.set(e.category_id, (by.get(e.category_id) || 0) + +e.amount)); const t = [...by].sort((a, b) => b[1] - a[1])[0], c = t && st().expense_categories.find(x => x.id === t[0]), dr = L.filter(e => e.shift_id);
      const g = $('.grid.g2', m), k = g && $('.kpi', g); if (k) k.remove(); if (g) g.classList.remove('g2');
      return [g, hero('e1', 'إجمالي المصروفات', sar(tot), 'منها ضريبة مدخلات ' + n(money(sum(L, e => e.vat))), p.from === p.to ? null : split(L, p, e => e.date + 'T12:00', e => +e.amount)) + stat('e2', 'من درج الكاشير', n(money(sum(dr, e => e.amount))), n(dr.length) + ' من ' + n(L.length) + ' حركة', 'expenses') + ring('e3', c ? pc(t[1], tot) : 0, c ? esc(c.name) : 'ما فيه مصروفات', 1)];
    },
    accounting(m) {
      const p = ui.acP; if (!p) return; let ls; if (API.live) { const z = API.lazy('accounting', [p.from, p.to], K.render); if (!z.data) return; ls = z.data.balances; } else { const ids = new Set(st().journal_entries.filter(e => e.date >= p.from && e.date <= p.to).map(e => e.id)); ls = st().journal_lines.filter(l => ids.has(l.entry_id)); }
      const bal = c => r2(sum(ls.filter(l => l.account_code === c), l => l.credit - l.debit)), sales = r2(bal('4100') + bal('4200')), gross = r2(sales + bal('5100')), op = -sum(st().accounts.filter(a => a.parent_code === '5300'), a => bal(a.code)) - bal('5400'), net = r2(gross - op), vat = r2(bal('2200') + bal('1300'));
      return [m.querySelector(':scope>.tabs') || m.querySelector('.tabs'), T('a1', net, 'dk w2', top('صافي الربح') + '<span class="wn">' + sar(net) + '</span><span class="wst">' + [['صافي المبيعات', sales, 'a'], ['تكلفة البضاعة', -bal('5100'), 'b'], ['المصروفات', op, 'c']].map(([l, v, c]) => '<span><i class="' + c + '" style="width:' + Math.min(100, pc(v, Math.max(sales, 1))).toFixed(1) + '%"></i><small>' + l + '</small><b class="num">' + big(v) + '</b></span>').join('') + '</span>') + ring('a2', pc(net, sales), 'هامش الربح') + stat('a3', vat >= 0 ? 'الضريبة المستحقة' : 'ضريبة مستردة', n(big(Math.abs(vat))), 'ر.س للفترة المختارة', 'bank')];
    },
    tasks(m) {
      const L = K.tasksAll && K.tasksAll(); if (!L || !L.length) return; const O = L.filter(t => !t.done_at), late = O.filter(t => t.due && String(t.due).slice(0, 10) < today()).length, by = new Map(); O.forEach(t => by.set(t.branch_id, (by.get(t.branch_id) || 0) + 1));
      return [m.querySelector('.top').nextElementSibling, T('k1', O.length, 'dk w2', top('مهام مفتوحة') + '<span class="wn num">' + O.length + '</span><span class="wls">' + [...by].slice(0, 4).map(([b, c]) => '<span class="wtg">' + esc(branchName(b).replace(/^فرع\s*/, '')) + ' <b class="num">' + c + '</b></span>').join('') + '</span>') + stat('k2', 'متأخرة', n(late), late ? 'فات موعدها' : 'ما فيه تأخير', 'bell', late ? 'gd' : '') + ring('k3', pc(L.length - O.length, L.length), 'خالصة')];
    },
  };
  // رسوم تنضاف للبطاقات الجاهزة أصلاً في الشاشة: [رقم البطاقة الكبيرة، {بطاقة: رسم}]
  const X = {
    shifts() { if (ui.rg) return; const p = { from: today(), to: today() }, l = K.salesIn(p, ''), R = st().registers.filter(r => r.active && seesBranch(r.branch_id)), o = R.filter(r => st().shifts.some(s => s.register_id === r.id && s.status === 'open')).length; return [1, { 0: '<span class="wdt">' + R.map((r, i) => '<i class="' + (i < o ? 'on' : '') + '" style="--n:' + i + '"></i>').join('') + '</span>', 1: M.line(cum(split(l, p, s => s.at, sg))) }]; },
    quotes() { const b = isGlobal() ? ui.qtB || '' : me().branch_id, Q = (st().quotes || []).filter(q => !b || q.branch_id === b); return [1, { 1: M.line(weeks(Q, q => q.at, q => +q.total)) }]; },
    mine() { const p = ui.mineP; if (!p) return; const l = K.salesIn(p, '').filter(s => s.salesperson_id === me().id); return [0, { 0: M.line(line(p, split(l, p, s => s.at, sg))) }]; },
    reports() { if (can('cashier') || ui.rpT === 'z') { const p = ui.zP, L = p && st().shifts.filter(s => s.status === 'closed' && s.closed_at && seesBranch(s.branch_id) && (!ui.zB || s.branch_id === ui.zB) && localDay(s.closed_at) >= p.from && localDay(s.closed_at) <= p.to); return L ? [0, { 0: p.from === p.to ? '' : M.line(split(L, p, s => s.closed_at, s => +(s.totals || {}).sales_total || 0)) }] : null; } return [0, {}]; },
  };

  // تحويل أي مجموعة أرقام جاهزة لبطاقات بنفس الشكل
  function upgrade(m, view) {
    const G = [...m.querySelectorAll('.kstrip,.grid')].filter(g => g.children.length > 1 && (g.matches('.kstrip') || [...g.children].every(c => c.matches('.kpi')))), x = X[view] && X[view]();
    G.forEach((g, gi) => {
      const C = [...g.children], h = !gi && x ? x[0] : Math.max(0, C.findIndex(c => c.matches('.hero')));
      g.classList.remove('kstrip', 'grid', 'g2', 'g3', 'g4'); g.classList.add('wgs', 'wgk', 'c' + (C.length + 1));
      C.forEach((c, i) => { c.classList.remove('card'); c.classList.add('wg'); if (i === h) c.classList.add('dk', 'w2'); c.dataset.mo = 'g' + gi + '_' + i; c.dataset.mv = c.textContent; if (!gi && x && x[1][i]) c.insertAdjacentHTML('beforeend', x[1][i]); });
      if (h > 0) g.prepend(C[h]);
    });
    // التقارير والعمولات: شريط الإجمالي يصير بطاقات منفصلة
    [['.rphero', '.rph1', '.rph2'], ['.cmhero', '.cmh1', '.cmh2']].forEach(([a, b, c]) => { const e = $(a, m); if (!e) return; const w = document.createElement('div'); w.className = 'wgs wgh'; const one = $(b, e), rest = [...$(c, e).children]; one.classList.add('wg', 'dk', 'w2'); w.append(one, ...rest); rest.forEach(r => r.classList.add('wg')); [one, ...rest].forEach((t, i) => { t.dataset.mo = 'h' + i; t.dataset.mv = t.textContent; }); e.replaceWith(w); });
    const k = $('.rpk', m); if (k) { k.className = 'wgs wgk c5 rpw'; [...k.children].forEach((c, i) => { c.classList.add('wg'); if (!i) c.classList.add('w2'); c.dataset.mo = 'r' + i; c.dataset.mv = c.textContent; }); }
  }
  K.bento = (m, view) => {
    if (view === 'pos' || view === 'dash') return;
    try { upgrade(m, view); } catch (e) { console.error(e); }
    try { const r = V[view] && V[view](m); if (r && r[0]) r[0].insertAdjacentHTML('beforebegin', wrap(r[1])); } catch (e) { console.error(e); }
  };

  // ---------- شريط الكاشير ----------
  let was = {};
  K.dockTiles = () => {
    if (App.view !== 'pos' || !$('.tray')) return; const bid = K.posBranch(), sh = K.openShiftOf(bid), t = today(), D = st().sales.filter(s => s.branch_id === bid && s.kind === 'invoice' && s.status !== 'void' && localDay(s.at) === t);
    const put = (id, h) => { const b = $('#' + id); if (!b) return; let x = $('.kx', b); if (!x) { x = document.createElement('em'); x.className = 'kx'; b.append(x); } if (x._h === h) return; const o = was[id]; x._h = h; x.innerHTML = h; const v = $('.kv', x); if (v) { if (o !== undefined && o !== v.textContent) M.roll(v, o, 500); was[id] = v.textContent; } };
    const C = new Array(8).fill(0), h1 = hOf(Date.now()); D.forEach(s => { const i = 7 - (h1 - hOf(s.at)); if (i >= 0) C[i]++; }); const m = Math.max(1, ...C);
    put('lastB', '<b class="kv num">' + D.length + '</b><i class="kb" aria-hidden="true">' + C.map(c => '<u style="height:' + Math.max(14, c / m * 100).toFixed(0) + '%"' + (c ? '' : ' class="z"') + '></u>').join('') + '</i>');
    const T1 = new Map(); D.forEach(s => { if (s.salesperson_id) T1.set(s.salesperson_id, (T1.get(s.salesperson_id) || 0) + +s.total); }); const w = [...T1].sort((a, b) => b[1] - a[1])[0], p = w && st().staff.find(x => x.id === w[0]);
    put('ldK', p ? '<span class="kw">' + K.avatar(p) + '<span><b>الترتيب</b><small>الأول ' + esc(K.shortName(p.full_name)) + '</small></span></span>' : '');
put('posZ', sh ? '<span class="kw"><span><b>الإقفال</b><small>مفتوح من ' + new Date(sh.opened_at).toLocaleTimeString('ar-SA-u-nu-latn', { hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Riyadh' }) + '</small></span></span>' : '');
  };
  // القائمة: كل مجموعة صفين، والزايد ياخذ عرض السطر
  K.navTiles = n => {
    let g = []; const end = () => { if (g.length % 2) g.slice().sort((a, b) => b.textContent.length - a.textContent.length)[0].classList.add('w'); g = []; };
    [...n.children].forEach(c => { if (c.matches('.gt')) end(); else if (c.matches('a')) { if (c.matches('.sell')) c.classList.add('w'); else g.push(c); } }); end(); n.classList.add('nvt');
    // الأيقونة داخل شارة، والكلام في سطر مرتب، وترتيب لحركة الدخول
    let i = 0; [...n.querySelectorAll('a')].forEach(a => { const v = a.querySelector(':scope>svg'); if (v) { const w = document.createElement('span'); w.className = 'nic'; v.replaceWith(w); w.append(v); } const t = a.querySelector(':scope>span:not(.nic)'); if (t) t.classList.add('nlb'); a.style.setProperty('--n', i++); });
    n.classList.add('intro'); setTimeout(() => n.classList.remove('intro'), 1400);
  };
})();
