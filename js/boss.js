// لوحة الشركاء: حساب للشركاء يشوف كل شي مباشرة (الفروع، الموظفين، الأصناف، طلبات الواتساب، آخر الحركات) بدون ما يقدر يعدل شي
(function () {
  'use strict';
  const { $, $$, esc, r2, st, me, branchName, staffName, icon, localDay, App, Views } = K;
  const ui = App.ui;
  const sg = s => s.kind === 'invoice' ? 1 : -1;
  const big = n => Math.round(n || 0).toLocaleString('en-US');
  const tm = t => new Date(t).toLocaleTimeString('ar-SA-u-nu-latn', { hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Riyadh' });
  const ago = t => { const m = Math.round((Date.now() - Date.parse(t)) / 60000); return m < 1 ? 'الحين' : m < 60 ? 'قبل ' + m + ' د' : m < 1440 ? 'قبل ' + Math.floor(m / 60) + ' س' : tm(t); };
  const PM = { transfer: 'تحويل', tamara: 'تمارا', tabby: 'تابي', applepay: 'أبل باي', mada: 'مدى', visa: 'فيزا', link: 'رابط دفع', cash: 'نقد', mastercard: 'ماستركارد', bank: 'بنك', credit: 'آجل', card: 'شبكة' };
  const PER = [['today', 'اليوم'], ['yday', 'أمس'], ['week', 'آخر 7 أيام'], ['month', 'هذا الشهر']];
  const add = (d, n) => { const x = new Date(d + 'T12:00'); x.setDate(x.getDate() + n); return localDay(x); };
  const range = k => { const T = K.today(); return k === 'yday' ? [add(T, -1), add(T, -1)] : k === 'week' ? [add(T, -6), T] : k === 'month' ? [T.slice(0, 8) + '01', T] : [T, T]; };
  const seen = new Set(); let first = true;

  function data() {
    const k = ui.bsP || 'today', [f, t] = range(k);
    const S = st().sales.filter(s => s.status !== 'void' && localDay(s.at) >= f && localDay(s.at) <= t), ids = new Set(S.map(s => s.id));
    const sum = l => r2(l.reduce((a, s) => a + sg(s) * +s.total, 0)), inv = S.filter(s => s.kind === 'invoice');
    const shops = sum(S);
    const brs = st().branches.filter(b => b.active !== false).map(b => { const l = S.filter(s => s.branch_id === b.id); return { b, v: sum(l), n: l.filter(s => s.kind === 'invoice').length, open: !!(K.openShiftOf && K.openShiftOf(b.id)) }; }).sort((a, b) => b.v - a.v);
    const team = new Map(); S.forEach(s => { const id = s.salesperson_id; if (!id) return; const x = team.get(id) || { id, v: 0, n: 0, br: s.branch_id }; x.v = r2(x.v + sg(s) * +s.total); if (s.kind === 'invoice') x.n++; team.set(id, x); });
    st().staff.filter(s => s.active && s.role === 'salesperson' && !s.wa_only && !team.has(s.id)).forEach(s => team.set(s.id, { id: s.id, v: 0, n: 0, br: s.branch_id }));
    const T = [...team.values()].sort((a, b) => b.v - a.v);
    const prod = new Map(); (st().sale_items || []).forEach(i => { if (!ids.has(i.sale_id)) return; const s = S.find(x => x.id === i.sale_id), key = i.product_id || i.name, x = prod.get(key) || { name: i.name || (K.prodName ? K.prodName(i.product_id) : ''), q: 0, v: 0 }; x.q += sg(s) * +i.qty; x.v = r2(x.v + sg(s) * +(i.line_total || 0)); prod.set(key, x); });
    const pay = {}; (st().sale_payments || []).forEach(p => { if (!ids.has(p.sale_id) || p.method === 'deposit') return; const s = S.find(x => x.id === p.sale_id); pay[p.method] = r2((pay[p.method] || 0) + sg(s) * +p.amount); });
    inv.forEach(s => { if (+s.change_due) pay.cash = r2((pay.cash || 0) - +s.change_due); });
    const O = K.online ? K.online(f, t) : null, ol = O ? O.list || [] : [];
    const opay = {}; ol.forEach(o => { const m = o.pay_method || 'other'; opay[m] = opay[m] || { v: 0, n: 0 }; opay[m].v += +o.amount; opay[m].n++; });
    const feed = inv.map(s => ({ id: 's' + s.id, at: s.at, kind: 'shop', title: branchName(s.branch_id), who: s.salesperson_id ? K.shortName(staffName(s.salesperson_id)) : '', v: +s.total, pm: (st().sale_payments || []).filter(p => p.sale_id === s.id && p.method !== 'deposit').map(p => p.method) }))
      .concat(ol.map(o => ({ id: 'w' + o.id, at: o.created_at || o.day + 'T12:00:00', kind: 'wa', title: 'واتساب · ' + (o.customer_name || 'طلب #' + o.no), who: (o.seller_name || '') + (o.items ? ' · ' + String(o.items).slice(0, 40) : ''), v: +o.amount, pm: o.pay_method ? [o.pay_method] : [], items: o.items })))
      .sort((a, b) => Date.parse(b.at) - Date.parse(a.at)).slice(0, 14);
    return { k, f, t, shops, inv: inv.length, avg: inv.length ? shops / inv.length : 0, online: O ? O.total : 0, onN: O ? O.n : 0, onSellers: O ? O.sellers : [], opay, brs, top: T.slice(0, 5), low: T.length > 5 ? T.slice(-3).reverse() : [], prod: [...prod.values()].filter(x => x.q > 0).sort((a, b) => b.q - a.q).slice(0, 6), pay, feed, loading: K.online && !O };
  }

  const bar = (v, mx) => '<i class="bsbar"><b style="width:' + (mx > 0 ? Math.max(2, Math.min(100, v / mx * 100)) : 0).toFixed(1) + '%"></b></i>';
  const pl = k => (K.payLogo ? K.payLogo(k, 'sm') : '');

  Views.boss = () => {
    const D = data(), tot = D.shops + D.online, mxB = Math.max(1, ...D.brs.map(x => x.v)), mxT = Math.max(1, ...D.top.map(x => x.v)), mxP = Math.max(1, ...D.prod.map(x => x.q));
    const fresh = D.feed.filter(x => !seen.has(x.id)).map(x => x.id); D.feed.forEach(x => seen.add(x.id)); const isNew = id => !first && fresh.includes(id); first = false;
    const person = (x, i, low) => { const s = st().staff.find(z => z.id === x.id) || { full_name: staffName(x.id) }; return '<div class="bsp' + (low ? ' low' : '') + '"><span class="bsr num">' + (low ? '' : i + 1) + '</span>' + K.avatar(s) + '<span class="bspn"><b>' + esc(K.shortName(s.full_name || '')) + '</b><small>' + esc(branchName(x.br) || '') + ' · <span class="num">' + x.n + '</span> فاتورة</small>' + (low ? '' : bar(x.v, mxT)) + '</span><b class="num">' + big(x.v) + '</b></div>'; };
    const payRows = Object.entries(D.pay).filter(([, v]) => Math.abs(v) >= 1).sort((a, b) => b[1] - a[1]);
    const opRows = Object.entries(D.opay).sort((a, b) => b[1].v - a[1].v);
    return '<div class="bs">' +
      '<header class="bsh"><div><span class="bslive"><i></i>مباشر</span><h1>لوحة الشركاء</h1><p>' + esc(new Date().toLocaleDateString('ar-SA-u-ca-gregory-nu-latn', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })) + '</p></div>' +
      '<div class="bsper" role="tablist">' + PER.map(([k, l]) => '<button role="tab" data-bp="' + k + '" class="' + (D.k === k ? 'on' : '') + '">' + l + '</button>').join('') + '</div></header>' +
      '<section class="bshero"><div class="bsk main"><span>إجمالي المبيعات</span><b class="num">' + big(tot) + '<small>ر.س</small></b><em>المحلات + طلبات الواتساب</em></div>' +
      '<div class="bsk"><span>' + icon('pos') + 'المحلات</span><b class="num">' + big(D.shops) + '</b><em><span class="num">' + D.inv + '</span> فاتورة · متوسط <span class="num">' + big(D.avg) + '</span></em></div>' +
      '<div class="bsk"><span>' + icon('wa') + 'طلبات الواتساب</span><b class="num">' + (D.loading ? '…' : big(D.online)) + '</b><em><span class="num">' + D.onN + '</span> طلب</em></div></section>' +
      '<div class="bsgrid">' +
      '<section class="bsc"><h3>' + icon('pos') + 'المبيعات حسب الفرع</h3>' + D.brs.map(x => '<div class="bsbr"><div class="bsbrt"><b>' + esc(x.b.name) + '</b><span class="bsst ' + (x.open ? 'on' : '') + '">' + (x.open ? 'مفتوح' : 'مقفل') + '</span><span class="sp"></span><b class="num">' + big(x.v) + '</b></div>' + bar(x.v, mxB) + '<small><span class="num">' + x.n + '</span> فاتورة' + (tot > 0 ? ' · <span class="num">' + Math.round(x.v / tot * 100) + '%</span> من الإجمالي' : '') + '</small></div>').join('') + '</section>' +
      '<section class="bsc bsfeed"><h3>' + icon('invoices') + 'آخر الحركات <span class="bslive sm"><i></i>تتحدث لحالها</span></h3>' + (D.feed.length ? D.feed.map(x => '<div class="bsf ' + x.kind + (isNew(x.id) ? ' new' : '') + '"><span class="bsfi">' + (x.kind === 'wa' ? icon('wa') : icon('pos')) + '</span><span class="bsft"><b>' + esc(x.title) + '</b><small>' + esc(x.who) + (x.who ? ' · ' : '') + ago(x.at) + '</small></span><span class="bsfp">' + x.pm.slice(0, 2).map(pl).join('') + '</span><b class="num">' + big(x.v) + '</b></div>').join('') : '<p class="mute">ما فيه حركات في هالفترة</p>') + '</section>' +
      '<section class="bsc"><h3>' + icon('leaders') + 'الأعلى مبيعاً</h3>' + (D.top.length ? D.top.map((x, i) => person(x, i)).join('') : '<p class="mute">ما فيه مبيعات باسم بائع</p>') + (D.low.length ? '<h4 class="bslh">الأقل مبيعاً</h4>' + D.low.map(x => person(x, 0, 1)).join('') : '') + '</section>' +
      '<section class="bsc"><h3>' + icon('stock') + 'الأكثر مبيعاً من الأصناف</h3>' + (D.prod.length ? D.prod.map((x, i) => '<div class="bspr"><span class="bsr num">' + (i + 1) + '</span><span class="bspn"><b>' + esc(x.name) + '</b>' + bar(x.q, mxP) + '</span><span class="bsq"><b class="num">' + big(x.q) + '</b><small>قطعة</small></span></div>').join('') : '<p class="mute">ما فيه أصناف مباعة في هالفترة</p>') + '</section>' +
      '<section class="bsc"><h3>' + icon('wa') + 'طلبات الواتساب</h3><div class="bsmini"><span>الطلبات <b class="num">' + D.onN + '</b></span><span>المبيعات <b class="num">' + big(D.online) + '</b></span><span>المتوسط <b class="num">' + big(D.onN ? D.online / D.onN : 0) + '</b></span></div>' +
        (D.onSellers.length ? '<h4 class="bslh">مين باع</h4>' + D.onSellers.map(x => '<div class="bsrow"><b>' + esc(x.name || '') + '</b><span><span class="num">' + x.n + '</span> طلب</span><b class="num">' + big(x.total) + '</b></div>').join('') : '') +
        (opRows.length ? '<h4 class="bslh">طريقة الدفع</h4>' + opRows.map(([m, x]) => '<div class="bsrow">' + pl(m) + '<b>' + esc(PM[m] || 'غير محددة') + '</b><span><span class="num">' + x.n + '</span> طلب</span><b class="num">' + big(x.v) + '</b></div>').join('') : '') + '</section>' +
      '<section class="bsc"><h3>' + icon('cash') + 'دفع المحلات</h3>' + (payRows.length ? payRows.map(([m, v]) => '<div class="bsrow">' + pl(m) + '<b>' + esc(PM[m] || K.PAY && K.PAY[m] || m) + '</b><span></span><b class="num">' + big(v) + '</b></div>').join('') : '<p class="mute">ما فيه مدفوعات في هالفترة</p>') + '</section>' +
      '</div></div>';
  };
  Views.boss_bind = m => {
    $$('[data-bp]', m).forEach(b => b.onclick = () => { ui.bsP = b.dataset.bp; App.keepScroll = true; K.render(); });
    clearInterval(ui.bsTick); ui.bsTick = setInterval(() => { if (App.view !== 'boss') return clearInterval(ui.bsTick); if (!$('.modal') && !document.hidden) { App.keepScroll = true; K.render(); } }, 60000);
  };
})();
