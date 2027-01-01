// لوحة الشركاء: كل شي مباشر في صفحة وحدة (المبيعات، الفروع، الموظفين، الأصناف، طلبات الواتساب، آخر الحركات)
// نظام تصميم خاص فيها (bx-*): سطوح هادية، أرقام كبيرة، حلقات للفروع، وحركات ناعمة بنابض
(function () {
  'use strict';
  const { $, $$, esc, r2, st, branchName, staffName, icon, localDay, App, Views, modal } = K;
  const ui = App.ui;
  const sg = s => s.kind === 'invoice' ? 1 : -1;
  const big = n => Math.round(n || 0).toLocaleString('en-US');
  const TZ = { timeZone: 'Asia/Riyadh' };
  const tm = t => new Date(t).toLocaleTimeString('ar-SA-u-nu-latn', Object.assign({ hour: 'numeric', minute: '2-digit' }, TZ));
  const ago = t => { const m = Math.round((Date.now() - Date.parse(t)) / 60000); return m < 1 ? 'الحين' : m < 60 ? 'قبل ' + m + ' د' : m < 1440 ? 'قبل ' + Math.floor(m / 60) + ' س' : tm(t); };
  const hourOf = t => +new Intl.DateTimeFormat('en-US', Object.assign({ hour: 'numeric', hourCycle: 'h23' }, TZ)).format(new Date(t));
  const PM = { transfer: 'تحويل', tamara: 'تمارا', tabby: 'تابي', applepay: 'أبل باي', mada: 'مدى', visa: 'فيزا', link: 'رابط دفع', cash: 'نقد', mastercard: 'ماستركارد', bank: 'بنك', credit: 'آجل', card: 'شبكة', other: 'غير محددة' };
  const PMC = { transfer: '#3f5f86', tamara: '#e0679f', tabby: '#3bb7a0', applepay: '#1c1c1e', mada: '#1faa59', visa: '#2a4bb7', link: '#c8962c', cash: '#8a7a5c', other: '#aab3c0' };
  const PER = [['today', 'اليوم'], ['yday', 'أمس'], ['week', '7 أيام'], ['month', 'الشهر']];
  const PL = { today: 'اليوم', yday: 'أمس', week: 'آخر 7 أيام', month: 'هذا الشهر' };
  const add = (d, n) => { const x = new Date(d + 'T12:00'); x.setDate(x.getDate() + n); return localDay(x); };
  const days = (f, t) => Math.round((Date.parse(t + 'T12:00') - Date.parse(f + 'T12:00')) / 864e5) + 1;
  const range = k => { const T = K.today(); return k === 'yday' ? [add(T, -1), add(T, -1)] : k === 'week' ? [add(T, -6), T] : k === 'month' ? [T.slice(0, 8) + '01', T] : [T, T]; };
  // الفترة اللي قبلها: اليوم وأمس يقارنون بنفس اليوم الأسبوع الماضي، والباقي بالفترة اللي قبلها بنفس الطول
  const prevRange = k => { const [f, t] = range(k); if (k === 'today' || k === 'yday') return [add(f, -7), add(t, -7)]; if (k === 'month') { const d = new Date(f + 'T12:00'); d.setMonth(d.getMonth() - 1); const pf = localDay(d); return [pf, add(pf, days(f, t) - 1)]; } const n = days(f, t); return [add(f, -n), add(t, -n)]; };
  const TONE = [[/عناب|ماروني|خمري/, '#b7656f,#7d2e3a'], [/زيت|اخضر|أخضر/, '#a9b07b,#6f7745'], [/بيج|كريم/, '#d9c2a3,#a8845b'], [/كحل|نيل/, '#6f7f99,#3d4a63'], [/رمادي|رصاص/, '#b3b9c4,#7b8494'], [/اسود|أسود/, '#555,#1c1c1e'], [/بني|قهوة/, '#a8846a,#6a4a36'], [/وردي|زهري/, '#f0bcc8,#c77a8c'], [/ابيض|أبيض/, '#fbfaf7,#ddd6ca']];
  const tone = n => (TONE.find(([r]) => r.test(n || '')) || [0, '#e8dccb,#c9b394'])[1];
  const minOf = t => { const d = new Date(t); return hourOf(d) * 60 + +new Intl.DateTimeFormat('en-US', Object.assign({ minute: 'numeric' }, TZ)).format(d); };

  // طلبات المتجر الإلكتروني من زد (رابط الدفع والتحويل = واتساب، الباقي = متجر)
  const ZC = {}, zid = (f, t) => { const k = f + '|' + t, c = ZC[k]; if (c && c.at > Date.now() - 60000) return c.v; if (!c || !c.busy) { ZC[k] = Object.assign(c || {}, { busy: true }); const q = API.live ? API.ask('zid_split', f, t) : Promise.resolve(DemoEngine.call('zid_split', f, t)); Promise.resolve(q).then(L => { ZC[k] = { at: Date.now(), v: Array.isArray(L) ? L : [] }; if (['boss', 'live', 'wa'].includes(App.view) && !$('.modal')) { App.keepScroll = true; K.render(); } }).catch(() => { ZC[k] = { at: Date.now(), v: [] }; }); } return c ? c.v : null; };
  document.addEventListener('kiswa:zid', () => { Object.keys(ZC).forEach(k => { ZC[k].at = 0; }); if (['boss', 'live', 'wa'].includes(App.view) && !$('.modal')) { App.keepScroll = true; K.render(); } });
  const zAt = z => z.at || z.day + 'T12:00:00';
  K.zidList = (f, t) => zid(f, t);
  K.zidStore = (f, t) => { const L = zid(f, t); if (!L) return null; const s = L.filter(z => z.channel === 'store' && !z.cancelled && z.total != null); return { total: s.reduce((a, z) => a + +z.total, 0), n: s.length }; };
  const D_ZP = (pf, pt, live, nowMin) => { const L = zid(pf, pt); return (L || []).filter(z => z.channel === 'store' && !z.cancelled && z.total != null && (!live || minOf(zAt(z)) <= nowMin)).reduce((a, z) => a + +z.total, 0); };
  function data() {
    const k = ui.bsP || 'today', [f, t] = range(k), [pf, pt] = prevRange(k), live = k === 'today', nowMin = minOf(Date.now());
    const GL = K.isGlobal(), all = st().sales.filter(s => s.status !== 'void' && K.seesBranch(s.branch_id));
    const inR = (s, a, b) => { const d = localDay(s.at); return d >= a && d <= b; };
    const S = all.filter(s => inR(s, f, t)), ids = new Set(S.map(s => s.id)), Pall = all.filter(s => inR(s, pf, pt));
    const P = live ? Pall.filter(s => minOf(s.at) <= nowMin) : Pall;
    const sum = l => r2(l.reduce((a, s) => a + sg(s) * +s.total, 0)), inv = S.filter(s => s.kind === 'invoice');
    const shops = sum(S), shopsP = sum(P);
    const O = GL && K.online ? K.online(f, t) : null, OP = GL && K.online ? K.online(pf, pt) : null, ol = O ? O.list || [] : [], oAt = o => o.created_at || o.day + 'T12:00:00';
    const olP = OP ? (live ? (OP.list || []).filter(o => minOf(oAt(o)) <= nowMin) : OP.list || []) : null;
    const online = O ? O.total : 0, onlineP = olP ? olP.reduce((a, o) => a + +o.amount, 0) : null;
    const ZL = GL ? zid(f, t) : [], zs = (ZL || []).filter(z => z.channel === 'store' && !z.cancelled && z.total != null), store = zs.reduce((a, z) => a + +z.total, 0), zUnk = (ZL || []).filter(z => z.channel === 'unknown' && !z.cancelled).length;
    // الرسم: تراكمي بالساعة لليوم وأمس، وباليوم للفترات الأطول
    const byHour = live || k === 'yday', slots = byHour ? 24 : days(f, t), slotOf = (at, base) => byHour ? hourOf(at) : days(base, localDay(at)) - 1;
    const curve = (shopL, olL, base) => { const a = Array(slots).fill(0); shopL.forEach(s => { const i = slotOf(s.at, base); if (i >= 0 && i < slots) a[i] += sg(s) * +s.total; }); (olL || []).forEach(o => { const i = slotOf(oAt(o), base); if (i >= 0 && i < slots) a[i] += +o.amount; }); let c = 0; return a.map(v => (c += v)); };
    const cur = curve(S, ol.concat(zs.map(z => ({ created_at: zAt(z), amount: z.total }))), f), prev = curve(Pall, OP ? OP.list : [], pf);
    const lastSlot = byHour ? (live ? hourOf(Date.now()) : 23) : slots - 1;
    const hrs = (list, at, val) => { const a = Array(9).fill(0), h = live ? hourOf(Date.now()) : 23; list.forEach(x => { const d = h - hourOf(at(x)); if (d >= 0 && d < 9) a[8 - d] += val(x); }); return a; };
    const dim = new Date(+f.slice(0, 4), +f.slice(5, 7), 0).getDate(), n = days(f, t);
    const brs = K.visibleBranches().filter(b => b.active !== false).map(b => { const l = S.filter(s => s.branch_id === b.id), li = l.filter(s => s.kind === 'invoice'), tg = (+b.monthly_target || 0) / dim * n;
      return { b, v: sum(l), n: li.length, last: li.reduce((a, s) => !a || s.at > a ? s.at : a, null), tg, open: !!(K.openShiftOf && K.openShiftOf(b.id)) }; }).sort((a, b) => b.v - a.v);
    const T0 = K.today(), ym = T0.slice(0, 7), dimM = new Date(+ym.slice(0, 4), +ym.slice(5, 7), 0).getDate(), dleft = dimM - +T0.slice(8, 10) + 1, monS = all.filter(s => localDay(s.at).slice(0, 7) === ym);
    brs.forEach(x => { x.mtd = sum(monS.filter(s => s.branch_id === x.b.id)); x.mtg = +x.b.monthly_target || 0; x.mpct = x.mtg ? x.mtd / x.mtg * 100 : 0; x.need = x.mtg ? Math.max(0, (x.mtg - x.mtd) / dleft) : 0; });
    const mtg = brs.reduce((a, x) => a + x.mtg, 0), mtd = brs.reduce((a, x) => a + x.mtd, 0);
    // طرق الدفع في المحلات للفترة، والضريبة، وآخر فاتورة
    const spay = {}; let cashV = 0, cardV = 0; const chg = new Map(inv.map(s => [s.id, +s.change_due || 0]));
    (st().sale_payments || []).forEach(p => { if (!ids.has(p.sale_id) || p.method === 'deposit') return; const s = S.find(x => x.id === p.sale_id), v = sg(s) * (+p.amount - (p.method === 'cash' && s.kind === 'invoice' ? chg.get(s.id) || 0 : 0)); spay[p.method] = (spay[p.method] || 0) + v; if (p.method === 'cash') cashV += v; else cardV += v; });
    const vat = r2(S.reduce((a, s) => a + sg(s) * (+s.vat || 0), 0)), lastInv = inv.reduce((a, s) => !a || s.at > a.at ? s : a, null);
    const tot0 = brs.reduce((a, x) => a + Math.max(0, x.v), 0) || 1; brs.forEach(x => { x.byTarget = x.tg > 0; x.pct = x.byTarget ? x.v / x.tg * 100 : Math.max(0, x.v) / tot0 * 100; });
    const team = new Map(); S.forEach(s => { const id = s.salesperson_id; if (!id) return; const x = team.get(id) || { id, v: 0, n: 0, br: s.branch_id, wa: false }; x.v = r2(x.v + sg(s) * +s.total); if (s.kind === 'invoice') x.n++; team.set(id, x); });
    (O ? O.sellers : []).forEach(w => { const id = w.id || 'n:' + w.name, x = team.get(id) || { id, name: w.name, v: 0, n: 0, br: null, wa: true }; x.v = r2(x.v + w.total); x.n += w.n; x.wa = true; team.set(id, x); });
    st().staff.filter(s => s.active && s.role === 'salesperson' && !s.wa_only && K.seesBranch(s.branch_id) && !team.has(s.id)).forEach(s => team.set(s.id, { id: s.id, v: 0, n: 0, br: s.branch_id }));
    const T = [...team.values()].sort((a, b) => b.v - a.v);
    const prod = new Map(); (st().sale_items || []).forEach(i => { if (!ids.has(i.sale_id)) return; const s = S.find(x => x.id === i.sale_id), key = i.product_id || i.name, p = i.product_id && K.prod ? K.prod(i.product_id) : null, x = prod.get(key) || { name: i.name || (p && p.name) || '', img: p && p.image_url, q: 0 }; x.q += sg(s) * +i.qty; prod.set(key, x); });
    const opay = {}; ol.forEach(o => { const m = o.pay_method || 'other'; opay[m] = opay[m] || { v: 0, n: 0 }; opay[m].v += +o.amount; opay[m].n++; });
    const pays = id => (st().sale_payments || []).filter(p => p.sale_id === id && p.method !== 'deposit').map(p => p.method);
    const items = id => (st().sale_items || []).filter(i => i.sale_id === id).map(i => i.name).filter(Boolean);
    const feed = inv.map(s => ({ id: 's' + s.id, at: s.at, kind: 'shop', title: branchName(s.branch_id), sub: [s.salesperson_id ? K.shortName(staffName(s.salesperson_id)) : '', items(s.id).slice(0, 2).join('، ')].filter(Boolean).join(' · '), v: +s.total, pm: pays(s.id) }))
      .concat(ol.map(o => ({ id: 'w' + o.id, at: oAt(o), kind: 'wa', title: 'واتساب · ' + (o.customer_name || 'طلب #' + o.no), sub: [o.seller_name || '', String(o.items || '').slice(0, 40)].filter(Boolean).join(' · '), v: +o.amount, pm: o.pay_method ? [o.pay_method] : [] })))
      .concat(zs.map(z => ({ id: 'z' + z.code, at: zAt(z), kind: 'zid', title: 'المتجر · ' + (z.customer || 'طلب #' + z.code), sub: ['#' + z.code, String(z.items || '').replace(/[،\s]+$/, '').replace(/ (\d+)،\s*/g, ' ×$1، ').replace(/ (\d+)$/, ' ×$1').slice(0, 40)].filter(Boolean).join(' · '), v: +z.total, pmt: z.method || '' })))
      .sort((a, b) => Date.parse(b.at) - Date.parse(a.at)).slice(0, 12);
    // الشهر اللي قبل ما يكون محمّل كامل، فالمقارنة تطلع لليوم وأمس و7 أيام بس
    const cmp = k !== 'month', pct = (a, b) => { if (!cmp || !b) return null; const d = (a - b) / Math.abs(b) * 100; return Math.abs(d) > 999 ? null : d; };
    return { GL, mtg, mtd, mpct: mtg ? mtd / mtg * 100 : 0, mneed: mtg ? Math.max(0, (mtg - mtd) / dleft) : 0, dleft, spay, cashV, cardV, vat, lastInv, k, live, byHour, slots, lastSlot, cur, prev, store, storeN: zs.length, zUnk, zLoading: GL && ZL == null, tot: shops + online + store, totP: !cmp || onlineP == null ? null : shopsP + onlineP + (GL ? D_ZP(pf, pt, live, nowMin) : 0), shops, inv: inv.length, avg: inv.length ? shops / inv.length : 0,
      online, onN: O ? O.n : 0, onLoading: !!K.online && !O, onSellers: O ? O.sellers : [], opay, ol, dShops: pct(shops, shopsP), dOn: onlineP == null ? null : pct(online, onlineP),
      shopBars: hrs(S, s => s.at, s => sg(s) * +s.total), waBars: hrs(ol, oAt, o => +o.amount), brs, openN: brs.filter(x => x.open).length,
      top: T.slice(0, 5), low: T.length > 6 ? T.slice(-2).reverse() : [], prod: [...prod.values()].filter(x => x.q > 0).sort((a, b) => b.q - a.q).slice(0, 5), feed };
  }

  // ---------- مكونات ----------
  const N = (key, v) => '<span class="num bx-n" data-n="' + key + '" data-v="' + (+v || 0) + '">' + big(v) + '</span>';
  const delta = (d, cls) => d == null || !isFinite(d) ? '' : '<span class="bx-delta ' + (d >= 0 ? 'up' : 'dn') + (cls ? ' ' + cls : '') + '"><i>' + (d >= 0 ? '▲' : '▼') + '</i><span class="num">' + Math.abs(d).toFixed(0) + '%</span></span>';
  const bars = (a, wa) => { const mx = Math.max(1, ...a); return '<span class="bx-bars' + (wa ? ' wa' : '') + '" aria-hidden="true">' + a.map((v, i) => '<i style="--h:' + Math.max(6, Math.max(0, v) / mx * 100).toFixed(0) + '%;--i:' + i + '"></i>').join('') + '</span>'; };
  const ring = (key, pct, size) => { const r = (size - 12) / 2, c = 2 * Math.PI * r, p = Math.max(0, Math.min(100, pct)); return '<svg class="bx-ring" width="' + size + '" height="' + size + '" viewBox="0 0 ' + size + ' ' + size + '" aria-hidden="true"><circle cx="' + size / 2 + '" cy="' + size / 2 + '" r="' + r + '" class="tr"/><defs><linearGradient id="bxg' + key + '" x1="0" y1="0" x2="1" y2="1"><stop offset="0" class="g0"/><stop offset="1" class="g1"/></linearGradient></defs><circle cx="' + size / 2 + '" cy="' + size / 2 + '" r="' + r + '" class="fg" style="stroke:url(#bxg' + key + ')" data-ring="' + key + '" data-c="' + c.toFixed(1) + '" data-p="' + p.toFixed(1) + '" stroke-dasharray="' + c.toFixed(1) + '" stroke-dashoffset="' + (c * (1 - p / 100)).toFixed(1) + '"/></svg>'; };
  function spark(D) {
    const W = 600, H = 130, n = D.slots, from = D.byHour ? 8 : 0, span = D.byHour ? 15 : Math.max(1, n - 1);
    const mx = Math.max(1, ...D.cur, ...D.prev), x = i => W - (i - from) / span * W, y = v => H - 8 - Math.max(0, v) / mx * (H - 26);
    const path = (a, end) => { let d = ''; for (let i = from; i <= end; i++) { const px = Math.max(0, Math.min(W, x(i))); d += (d ? ' L' : 'M') + px.toFixed(1) + ',' + y(a[i]).toFixed(1); } return d; };
    const to = Math.max(from, D.lastSlot), cur = path(D.cur, to), prev = path(D.prev, D.byHour ? 23 : n - 1), ex = Math.max(0, Math.min(W, x(to))), ey = y(D.cur[to] || 0);
    return '<svg class="bx-spark" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="bxg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".32"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>' +
      (prev ? '<path d="' + prev + '" class="pv"/>' : '') + '<path d="' + cur + ' L' + ex.toFixed(1) + ',' + H + ' L' + W + ',' + H + 'Z" fill="url(#bxg)" class="ar"/><path d="' + cur + '" class="cu" pathLength="1"/>' +
      '<circle cx="' + ex.toFixed(1) + '" cy="' + ey.toFixed(1) + '" r="11" class="halo"/><circle cx="' + ex.toFixed(1) + '" cy="' + ey.toFixed(1) + '" r="4.5" class="dot"/></svg>';
  }
  const SHOP = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9l1.5-5h15L21 9"/><path d="M3 9a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0"/><path d="M5 11v9h14v-9"/><path d="M10 20v-5h4v5"/></svg>';
  const payTag = m => (K.payLogo && K.payLogo(m, 'sm')) || '<span class="bx-pay">' + esc(PM[m] || m) + '</span>';
  const staffOf = x => st().staff.find(z => z.id === x.id);
  const nameOf = x => { const s = staffOf(x); return K.shortName((s && s.full_name) || x.name || staffName(x.id) || ''); };
  const av = (x, i) => { const s = staffOf(x), nm = (s && s.full_name) || x.name || staffName(x.id) || '؟'; return s && s.photo_url ? '<span class="bx-av ph g' + (i + 1) + '"><img src="' + esc(s.photo_url) + '" alt=""></span>' : '<span class="bx-av g' + (i + 1) + '">' + esc(nm.trim().charAt(0)) + '</span>'; };
  const person = (x, i, mx, low) => '<div class="bx-p' + (low ? ' low' : '') + '" style="--i:' + i + '">' + av(x, low ? 9 : i) + '<span class="bx-pt"><b>' + esc(nameOf(x)) + '</b><small>' + (x.wa && !x.br ? 'واتساب' : esc(branchName(x.br) || '')) + ' · <span class="num">' + x.n + '</span> ' + (x.wa && !x.br ? 'طلب' : 'فاتورة') + '</small>' + (low ? '' : '<span class="bx-track"><i style="--w:' + (Math.max(0, x.v) / mx * 100).toFixed(1) + '%"></i></span>') + '</span><b class="bx-pv num">' + big(x.v) + '</b></div>';


  // ---------- الإقفال: كاشيرات كل الفروع + الواتساب لكل يوم ----------
  function closingsCard(k) {
    const GL = K.isGlobal(), [f, t] = range(k), sh = (st().shifts || []).filter(x => K.seesBranch(x.branch_id)).filter(x => { const d = localDay(x.status === 'closed' && x.closed_at ? x.closed_at : x.opened_at); return d >= f && d <= t || (x.status === 'open' && k === 'today'); });
    const sumOf = x => { if (x.status === 'closed' && x.totals) { const T = x.totals, bm = T.by_method || {}; return { sales: +T.sales_total - +(T.returns_total || 0), n: +T.invoices_count || 0, pay: Object.fromEntries(Object.entries(bm).map(([m, v]) => [m, +v.net])), exp: +x.expected_cash, cnt: +x.counted_cash, diff: +x.cash_diff }; }
      const S = API.shiftSummary ? API.shiftSummary(st(), x) : null; if (!S) return { sales: 0, n: 0, pay: {}, exp: 0, cnt: null, diff: null }; const pay = {}; Object.entries(S.payments || {}).forEach(([m, v]) => { if (!/^refund_/.test(m)) pay[m] = +v; }); return { sales: +S.sales_total - +(S.returns_total || 0), n: +S.invoices || 0, pay, exp: +S.expected_cash, cnt: null, diff: null }; };
    const byDay = {}; sh.forEach(x => { const d = x.status === 'open' ? K.today() : localDay(x.closed_at || x.opened_at); (byDay[d] = byDay[d] || []).push(x); });
    const ZL = GL ? zid(f, t) || [] : [], stDay = {}; ZL.filter(z => z.channel === 'store' && !z.cancelled && z.total != null).forEach(z => { const s = stDay[z.day] = stDay[z.day] || { v: 0, n: 0, pay: {} }; s.v += +z.total; s.n++; const m = z.method || 'المتجر'; s.pay[m] = (s.pay[m] || 0) + +z.total; });
    const O = GL && K.online ? K.online(f, t) : null, waDay = {}; (O ? O.list || [] : []).forEach(o => { const d = o.day || localDay(o.created_at); const w = waDay[d] = waDay[d] || { v: 0, n: 0, pay: {} }; w.v += +o.amount; w.n++; const m = o.pay_method || 'other'; w.pay[m] = (w.pay[m] || 0) + +o.amount; });
    const dayList = [...new Set(Object.keys(byDay).concat(Object.keys(waDay), Object.keys(stDay)))].sort().reverse().slice(0, 10);
    if (!dayList.length) return '<div class="bx-card bx-cl" id="bxCl"><h3>الإقفال<span class="bx-h3s">' + PL[k] + '</span></h3><p class="bx-empty">ما فيه إقفال في هالفترة</p></div>';
    const DN = d => new Date(d + 'T12:00').toLocaleDateString('ar-SA-u-ca-gregory-nu-latn', { weekday: 'long', day: 'numeric', month: 'long' });
    const chips = pay => Object.entries(pay).filter(([, v]) => Math.abs(v) >= 1).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([m, v]) => '<span class="bx-cc"><i style="background:' + (PMC[m] || PMC.other) + '"></i>' + esc(PM[m] || m) + ' <b class="num">' + big(v) + '</b></span>').join('');
    const diffTag = s => s.diff == null ? '<span class="bx-cd open">مفتوح</span>' : Math.abs(s.diff) < 0.5 ? '<span class="bx-cd ok">✓ مطابق</span>' : '<span class="bx-cd ' + (s.diff < 0 ? 'dn' : 'up') + '">' + (s.diff < 0 ? 'عجز ' : 'زيادة ') + '<b class="num">' + big(Math.abs(s.diff)) + '</b></span>';
    let gSales = 0, gWa = 0, gDiff = 0, gN = 0;
    const blocks = dayList.map((d, di) => { const L = (byDay[d] || []).map(x => ({ x, s: sumOf(x) })).sort((a, b) => String(branchName(a.x.branch_id)).localeCompare(String(branchName(b.x.branch_id)), 'ar')), w = waDay[d], z = stDay[d], dS = L.reduce((a, r) => a + r.s.sales, 0), dTot = dS + (w ? w.v : 0) + (z ? z.v : 0);
      gSales += dS; gWa += (w ? w.v : 0) + (z ? z.v : 0); gN += L.length; L.forEach(r => { if (r.s.diff) gDiff += r.s.diff; });
      return '<details class="bx-cday"' + (di === 0 || (ui.bxOpen || {})[d] ? ' open' : '') + ' data-day="' + d + '"><summary class="bx-cdh"><b>' + esc(DN(d)) + '</b><span class="bx-cdn"><span class="num">' + L.length + '</span> إقفال' + (w ? ' + واتساب' : '') + (z ? ' + المتجر' : '') + '</span><span class="sp"></span><span>المجموع <b class="num">' + big(dTot) + '</b></span><i class="bx-chev"></i></summary><div class="bx-cdb">' +
        L.map(r => '<button class="bx-cr" data-sh="' + r.x.id + '"><span class="bx-ci">' + SHOP + '</span><span class="bx-ct"><b>' + esc(branchName(r.x.branch_id)) + '</b><small>' + esc(r.x.register_name || '') + ' · ' + (r.x.status === 'open' ? 'فتح ' + tm(r.x.opened_at) : 'قفل ' + tm(r.x.closed_at)) + ' · <span class="num">' + r.s.n + '</span> فاتورة</small><span class="bx-ccs">' + chips(r.s.pay) + '</span></span><span class="bx-cv"><b class="num">' + big(r.s.sales) + '</b>' + diffTag(r.s) + '</span></button>').join('') +
        (w ? '<div class="bx-cr wa"><span class="bx-ci wa">' + icon('wa') + '</span><span class="bx-ct"><b>مبيعات الواتساب</b><small><span class="num">' + w.n + '</span> طلب</small><span class="bx-ccs">' + chips(w.pay) + '</span></span><span class="bx-cv"><b class="num">' + big(w.v) + '</b></span></div>' : '') + (z ? '<div class="bx-cr wa st"><span class="bx-ci zid zfill">' + '<img class="zidimg" src="img/zid-mark.png" alt="زد" draggable="false">' + '</span><span class="bx-ct"><b>المتجر الإلكتروني</b><small><span class="num">' + z.n + '</span> طلب</small><span class="bx-ccs">' + chips(z.pay) + '</span></span><span class="bx-cv"><b class="num">' + big(z.v) + '</b></span></div>' : '') + '</div></details>'; }).join('');
    return '<div class="bx-card bx-cl" id="bxCl"><h3>الإقفال<span class="bx-h3s">' + PL[k] + '</span></h3><div class="bx-clx"><div class="bx-clt"><small>مجموع الإقفالات</small><b>' + N('ct', gSales + gWa) + '<em>ر.س</em></b><span><span class="num">' + gN + '</span> إقفال كاشير · <span class="num">' + dayList.length + '</span> يوم</span></div>' +
      '<div class="bx-clm"><div><i class="c1">' + SHOP + '</i><span><small>الكاشيرات</small><b>' + N('cs', gSales) + '</b></span><em style="--w:' + Math.round(gSales / Math.max(1, gSales + gWa) * 100) + '%"></em></div>' +
      (GL ? '<div><i class="c2">' + icon('wa') + '</i><span><small>الواتساب والمتجر</small><b>' + N('cw', gWa) + '</b></span><em style="--w:' + Math.round(gWa / Math.max(1, gSales + gWa) * 100) + '%"></em></div>' : '') +
      '<div class="' + (Math.abs(gDiff) < 0.5 ? 'ok' : gDiff < 0 ? 'neg' : 'pos') + '"><i class="c3">' + (Math.abs(gDiff) < 0.5 ? '✓' : gDiff < 0 ? '−' : '+') + '</i><span><small>فروقات النقد</small><b class="num">' + (Math.abs(gDiff) < 0.5 ? 'مطابق' : (gDiff < 0 ? 'عجز ' : 'زيادة ') + big(Math.abs(gDiff))) + '</b></span></div></div></div>' + blocks + '</div>';
  }
  const storeBox = D => '<div class="bx-store"><span class="bx-fi zid zfill">' + '<img class="zidimg" src="img/zid-mark.png" alt="زد" draggable="false">' + '</span><span class="bx-ft"><b>المتجر الإلكتروني</b><small>طلبات العملاء من المتجر (تمارا، تابي، أبل باي، مدى...) · <span class="num">' + D.storeN + '</span> طلب' + (D.zUnk ? ' · <span class="num">' + D.zUnk + '</span> طلب زد ما انقرت بياناته' : '') + '</small></span><b class="num">' + (D.zLoading ? '…' : big(D.store)) + '</b></div>';

  // ---------- هدف الشهر، الكاشيرات الحين، طرق الدفع (من النظرة العامة واللوحة المباشرة) ----------
  const MON = () => new Date(K.today() + 'T12:00').toLocaleDateString('ar-SA-u-ca-gregory-nu-latn', { month: 'long' });
  function opsRow(D) {
    const adm = K.can('admin'), p = Math.min(100, D.mpct);
    const goal = '<div class="bx-card bx-goal"><h3>هدف الشهر<span class="bx-h3s">' + esc(MON()) + '</span></h3>' + (D.mtg ? '<div class="bx-gw"><span class="bx-rw lg">' + ring('mt', p, 128) + '<span class="bx-rc"><b class="num">' + Math.round(D.mpct) + '%</b><small>من الهدف</small></span></span><div class="bx-gm"><div><small>المحقق</small><b>' + N('gm', D.mtd) + '</b></div><div><small>الهدف</small><b class="num">' + big(D.mtg) + '</b></div><div><small>باقي</small><b><span class="num">' + D.dleft + '</span> يوم</b></div><div><small>' + (D.mtd >= D.mtg ? 'تحقق الهدف' : 'المطلوب يومياً') + '</small><b class="num">' + (D.mtd >= D.mtg ? '✓' : big(D.mneed)) + '</b></div></div></div>' : '<p class="bx-empty">ما تحدد هدف لهالشهر.' + (adm ? '' : ' يحدده المالك.') + '</p>') + (adm ? '<button class="bx-btn" id="bxTg">' + icon('spark') + (D.mtg ? 'تعديل الأهداف' : 'حدد هدف الشهر') + '</button>' : '') + '</div>';
    const on = D.brs.filter(x => x.open).length;
    const regs = '<div class="bx-card bx-regs"><h3>الكاشيرات الحين<span class="bx-h3s"><b class="num">' + on + '</b> من <b class="num">' + D.brs.length + '</b> مفتوح</span></h3><div class="bx-rgl">' + D.brs.map((x, i) => { const sh = K.openShiftOf && K.openShiftOf(x.b.id); return '<button class="bx-rg' + (sh ? ' on' : '') + '" data-goto="shifts" style="--i:' + i + '"><span class="bx-rgi">' + icon('lock') + '</span><span class="bx-rgt"><b>' + esc(x.b.name.replace(/^فرع\s*/, '').replace(/ - .*/, '')) + '</b><small>' + (sh ? 'مفتوح من ' + tm(sh.opened_at) : 'مقفل') + '</small></span></button>'; }).join('') + '</div></div>';
    const PR = Object.entries(D.spay).filter(([, v]) => Math.abs(v) >= 0.5).sort((a, b) => b[1] - a[1]), pT = PR.reduce((a, [, v]) => a + Math.max(0, v), 0) || 1, cP = D.cashV > 0 ? D.cashV / Math.max(1, D.cashV + Math.max(0, D.cardV)) * 100 : 0, L = D.lastInv;
    const pays = '<div class="bx-card bx-pays"><h3>الدفع في المحلات<span class="bx-h3s">' + PL[D.k] + '</span></h3>' + (PR.length ? '<div class="bx-cs"><i style="--w:' + cP.toFixed(1) + '%"></i></div><div class="bx-csl"><span><i class="c"></i>نقد <b class="num">' + big(D.cashV) + '</b></span><span><i class="k"></i>شبكة وغيرها <b class="num">' + big(D.cardV) + '</b></span></div><div class="bx-pl">' + PR.slice(0, 5).map(([m, v]) => '<div class="bx-lg">' + ((K.payLogo && K.payLogo(m, 'sm')) || '<i style="background:' + (PMC[m] || PMC.other) + '"></i>') + '<span>' + esc(K.payName ? K.payName(m) : PM[m] || m) + ' <small class="num">' + Math.round(Math.max(0, v) / pT * 100) + '%</small></span><b class="num">' + big(v) + '</b></div>').join('') + '</div>' : '<p class="bx-empty">ما فيه مبيعات في المحلات في هالفترة</p>') +
      '<div class="bx-chips c2"><div><small>ضريبة القيمة المضافة</small><b class="num">' + big(D.vat) + '</b></div>' + (L ? '<button data-sale="' + L.id + '"><small>آخر فاتورة · ' + tm(L.at) + '</small><b><span class="num">' + big(L.total) + '</span> <em>' + esc(branchName(L.branch_id).replace(/^فرع\s*/, '').replace(/ - .*/, '')) + '</em></b></button>' : '<div><small>آخر فاتورة</small><b>—</b></div>') + '</div></div>';
    return '<section class="bx-ops">' + goal + regs + pays + '</section>';
  }
  // ساعات الذروة (من اللوحة المباشرة)
  const peakBox = () => K.peakGrid ? '<div class="bx-card bx-pk"><div class="bx-pkh"><h3>ساعات الذروة<span class="bx-h3s">متوسط آخر 4 أسابيع</span></h3><div class="bx-pkc">' + (K.visibleBranches().length > 1 ? '<select id="pkB"><option value="">كل الفروع</option>' + K.visibleBranches().filter(b => b.active !== false).map(b => '<option value="' + b.id + '"' + (ui.pkB === b.id ? ' selected' : '') + '>' + esc(b.name) + '</option>').join('') + '</select>' : '') + '<div class="bx-seg sm" id="pkM"><button data-v="n" class="' + (ui.pkM === 'v' ? '' : 'on') + '">الفواتير</button><button data-v="v" class="' + (ui.pkM === 'v' ? 'on' : '') + '">المبيعات</button></div></div></div>' + K.peakGrid() + '</div>' : '';
  const seen = new Set(); let first = true;
  Views.boss = () => {
    const D = data(), mxT = Math.max(1, ...D.top.map(x => x.v)), mxP = Math.max(1, ...D.prod.map(x => x.q)), pl = PL[D.k];
    const fresh = new Set(D.feed.filter(x => !seen.has(x.id)).map(x => x.id)); D.feed.forEach(x => seen.add(x.id)); const isNew = id => !first && fresh.has(id); first = false;
    const opRows = Object.entries(D.opay).sort((a, b) => b[1].v - a[1].v), opT = opRows.reduce((a, [, x]) => a + x.v, 0) || 1, C = 2 * Math.PI * 48;
    let off = 0; const donut = '<svg class="bx-donut" viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="48" class="tr"/>' + opRows.map(([m, x]) => { const l = x.v / opT * C, el = '<circle cx="60" cy="60" r="48" style="stroke:' + (PMC[m] || PMC.other) + '" stroke-dasharray="' + Math.max(0.1, l - (opRows.length > 1 ? 2 : 0)).toFixed(1) + ' ' + C.toFixed(1) + '" stroke-dashoffset="' + (-off).toFixed(1) + '"/>'; off += l; return el; }).join('') + '</svg>';
    const cust = new Set(D.ol.map(o => o.phone || o.customer_name).filter(Boolean)).size, maxO = D.ol.reduce((a, o) => Math.max(a, +o.amount), 0), proc = D.ol.filter(o => o.status === 'processing').length;
    const vsTxt = D.k === 'today' ? 'عن نفس الوقت الأسبوع الماضي' : D.k === 'yday' ? 'عن نفس اليوم الأسبوع الماضي' : 'عن الفترة اللي قبلها';
    return '<div class="bx' + (ui.bxIn ? '' : ' bx-in') + '" id="bx">' +
      '<header class="bx-top"><div class="bx-brand bx-hd"><div class="bx-hrow"><h1><span class="bx-ttl">حركة المبيعات</span></h1><span class="bx-onair" aria-label="مباشر"><span class="bx-pulse"><i></i></span><span class="bx-ol">مباشر</span><span class="bx-eq" aria-hidden="true"><i></i><i></i><i></i><i></i></span><span class="bx-clk num" id="bxClk">' + new Date().toLocaleTimeString('en-GB', Object.assign({ hour: '2-digit', minute: '2-digit', second: '2-digit' }, TZ)) + '</span></span></div><p><b class="bx-scope">' + (D.GL ? 'كل الفروع · الواتساب · المتجر الإلكتروني' : esc(K.visibleBranches().map(b => b.name).join('، '))) + '</b><span class="bx-pdot"></span>' + esc(new Date().toLocaleDateString('ar-SA-u-ca-gregory-nu-latn', Object.assign({ weekday: 'long', day: 'numeric', month: 'long' }, TZ))) + '<span class="bx-pdot"></span><span id="bxAgo">محدثة الحين</span></p></div>' +
      '<div class="bx-act">' + (K.morning && K.can('admin', 'branch_manager') && !K.me().partner ? '<button class="bx-btn" id="bxMorn">' + icon('sun') + 'ملخص الصباح</button>' : '') + '<div class="bx-seg" role="tablist" aria-label="الفترة"><span class="bx-thumb" aria-hidden="true"' + (ui.bxTC ? ' style="transform:translateX(' + ui.bxTC.x + 'px);width:' + ui.bxTC.w + 'px;opacity:1"' : '') + '></span>' + PER.map(([k, l]) => '<button role="tab" aria-selected="' + (D.k === k) + '" data-bp="' + k + '"' + (D.k === k ? ' class="on"' : '') + '>' + l + '</button>').join('') + '</div></div></header>' + (K.attention && !K.me().partner ? '<div class="bx-att">' + K.attention() + '</div>' : '') +

      '<section class="bx-hero"><div class="bx-card bx-total"><i class="bx-sheen"></i><div class="bx-k">إجمالي المبيعات ' + pl + (D.GL ? ' · المحلات والواتساب والمتجر' : '') + '</div>' +
      '<div class="bx-big">' + N('tot', D.tot) + '<small>ر.س</small></div>' + (D.totP ? '<span class="bx-vs">' + delta((D.tot - D.totP) / Math.abs(D.totP) * 100, 'lt') + ' ' + vsTxt + '</span>' : '') +
      '<div class="bx-split"><div>المحلات<b>' + N('s1', D.shops) + '</b></div>' + (D.GL ? '<div>الواتساب<b>' + (D.onLoading ? '…' : N('s2', D.online)) + '</b></div><div>المتجر<b>' + (D.zLoading ? '…' : N('s5', D.store)) + '</b></div>' : '') + '<div>الفواتير<b>' + N('s3', D.inv) + '</b></div><div>متوسط الفاتورة<b>' + N('s4', D.avg) + '</b></div></div>' + spark(D) + '</div>' +
      '<div class="bx-side"><button class="bx-card bx-mini" data-go="br"><span class="bx-row"><span class="bx-k"><span class="bx-ic">' + SHOP + '</span>المحلات</span>' + delta(D.dShops) + '</span><span class="bx-row"><span><span class="bx-v">' + N('m1', D.shops) + '</span><span class="bx-s"><span class="num">' + D.inv + '</span> فاتورة · <span class="num">' + D.openN + '</span> كاشير مفتوح</span></span>' + bars(D.shopBars) + '</span></button>' +
      (D.GL ? '<button class="bx-card bx-mini" data-go="wa"><span class="bx-row"><span class="bx-k"><span class="bx-ic wa">' + icon('wa') + '</span>طلبات الواتساب</span>' + delta(D.dOn) + '</span><span class="bx-row"><span><span class="bx-v">' + (D.onLoading ? '…' : N('m2', D.online)) + '</span><span class="bx-s"><span class="num">' + D.onN + '</span> طلب' + (D.onSellers.length ? ' · ' + esc(D.onSellers.slice(0, 2).map(x => K.shortName(x.name || '')).join(' و')) : '') + '</span></span>' + bars(D.waBars, 1) + '</span></button>' : '') + '</div></section>' + opsRow(D) +

      (D.GL ? '<section class="bx-wasec">' + '<div class="bx-card bx-wa" id="bxWa"><h3>طلبات الواتساب<span class="bx-h3s">' + pl + '</span></h3>' + (D.onLoading ? '<p class="bx-empty">جاري التحميل…</p>' : D.onN ? '<div class="bx-watop"><span class="bx-dw">' + donut + '<span class="bx-dc"><b class="num">' + D.onN + '</b><small>طلب</small></span></span><div class="bx-legend">' + opRows.map(([m, x]) => '<div class="bx-lg"><i style="background:' + (PMC[m] || PMC.other) + '"></i><span>' + esc(PM[m] || m) + ' <small class="num">' + x.n + '</small></span><b class="num">' + big(x.v) + '</b></div>').join('') + '</div><div class="bx-legend bx-sl">' + D.onSellers.map(x => '<div class="bx-p">' + av(x, 9) + '<span class="bx-pt"><b>' + esc(K.shortName(x.name || '')) + '</b><small><span class="num">' + x.n + '</span> طلب</small></span><b class="bx-pv num">' + big(x.total) + '</b></div>').join('') + '</div></div>' +
        '<div class="bx-chips"><div><small>متوسط الطلب</small><b>' + N('wavg', D.online / D.onN) + '</b></div><div><small>العملاء</small><b>' + N('wcu', cust) + '</b></div><div><small>أكبر طلب</small><b>' + N('wmx', maxO) + '</b></div><div><small>قيد التجهيز</small><b class="num">' + proc + '</b></div></div>' + storeBox(D) : '<p class="bx-empty">ما فيه طلبات واتساب في هالفترة</p>' + storeBox(D)) + '</div>' + '</section>' : '') +

      '<section class="bx-branches" id="bxBr">' + D.brs.map((x, i) => { const L1 = i === 0 && x.v > 0, nx = D.brs[1], gap = L1 && nx ? x.v - nx.v : 0; return '<button class="bx-card bx-br' + (L1 ? ' lead' : '') + '" data-br="' + x.b.id + '" style="--i:' + i + '">' + (L1 ? '<span class="bx-crown"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 18h18l-1.6-9.5-4.9 3.9L12 5.5 9.5 12.4 4.6 8.5z" fill="currentColor"/></svg>الصدارة · الأكثر مبيعاً ' + esc(PL[D.k] || 'اليوم') + '</span>' : x.v > 0 ? '<span class="bx-rank num">#' + (i + 1) + '</span>' : '') + '<span class="bx-rw">' + ring('b' + x.b.id, x.pct, 96) + '<span class="bx-rc"><b>' + N('b' + x.b.id, x.v) + '</b><small class="bx-rp"><b class="num">' + Math.round(x.pct) + '%</b>' + (x.byTarget ? '<i>من الهدف</i>' : '<i>من المبيعات</i>') + '</small></span></span><span class="bx-bn">' + esc(x.b.name) + '</span><span class="bx-bm"><i class="bx-dot' + (x.open ? '' : ' off') + '"></i><span class="num">' + x.n + '</span> فاتورة · ' + (x.open ? (x.last ? 'آخر بيع ' + ago(x.last) : 'مفتوح') : 'مقفل') + '</span>' + (x.mtg ? '<span class="bx-bt"><span class="bx-track"><i style="--w:' + Math.min(100, x.mpct).toFixed(1) + '%"></i></span><small>الشهر <b class="num">' + big(x.mtd) + '</b> من <b class="num">' + big(x.mtg) + '</b></small><small>' + (x.mtd >= x.mtg ? 'تحقق هدف الشهر' : 'يحتاج <b class="num">' + big(x.need) + '</b> يومياً') + '</small></span>' : '') + (L1 && nx && gap > 0 ? '<span class="bx-lead-gap">متقدم بـ <b class="num">' + Math.round(gap).toLocaleString('en') + '</b> ر.س على ' + esc(nx.b.name) + '</span>' : '') + '</button>'; }).join('') + '</section>' + closingsCard(D.k) + (K.mistCard ? (() => { const [mf, mt] = range(D.k); return K.mistCard(K.mistCache(mf, mt, 'boss'), { cls: 'bx-card bx-mis', when: PL[D.k] }); })() : '') +

      '<section class="bx-grid">' +
      '<div class="bx-card bx-feed"><h3>آخر الحركات<span class="bx-live sm"><i></i>تتحدث لحالها</span></h3>' + (D.feed.length ? D.feed.map(x => '<div class="bx-f' + (isNew(x.id) ? ' new' : '') + '"><span class="bx-fi ' + x.kind + (x.kind === 'zid' ? ' zfill' : '') + '">' + (x.kind === 'wa' ? icon('wa') : x.kind === 'zid' ? '<img class="zidimg" src="img/zid-mark.png" alt="زد" draggable="false">' : SHOP) + '</span><span class="bx-ft"><b>' + esc(x.title) + '</b><small>' + esc(x.sub) + (x.sub ? ' · ' : '') + ago(x.at) + '</small></span><span class="bx-fp">' + (x.pmt ? '<span class="bx-pay">' + esc(x.pmt) + '</span>' : (x.pm || []).slice(0, 2).map(payTag).join('')) + '</span><b class="bx-fv num">' + big(x.v) + '</b></div>').join('') : '<p class="bx-empty">ما فيه حركات في هالفترة</p>') + '</div>' +
      '<div class="bx-card"><h3>الموظفين<span class="bx-h3s">' + pl + '</span></h3>' + (D.top.length ? D.top.map((x, i) => person(x, i, mxT)).join('') : '<p class="bx-empty">ما فيه مبيعات باسم بائع</p>') +
        (D.low.length ? '<div class="bx-sep">الأقل مبيعاً</div>' + D.low.map((x, i) => person(x, i, mxT, 1)).join('') : '') + '</div>' +
      '<div class="bx-card"><h3>الأكثر مبيعاً<span class="bx-h3s">بالقطعة</span></h3>' + (D.prod.length ? D.prod.map((x, i) => '<div class="bx-pr" style="--i:' + i + '"><span class="bx-th" style="--g:linear-gradient(145deg,' + tone(x.name) + ')">' + (x.img ? '<img src="' + esc(x.img) + '" alt="" loading="lazy">' : '') + '</span><span class="bx-pt"><b>' + esc(x.name) + '</b><span class="bx-track"><i style="--w:' + (x.q / mxP * 100).toFixed(1) + '%"></i></span></span><span class="bx-prq"><b class="num">' + big(x.q) + '</b><small>قطعة</small></span></div>').join('') : '<p class="bx-empty">ما فيه أصناف مباعة في هالفترة</p>') + '</div>' +
      '</section>' + peakBox() + '</div>' + dock();
  };
  // شريط تنقل عائم للجوال: رجوع، الرئيسية، القائمة
  const dock = () => { const home = K.navBtns && K.navBtns(false) !== '';
    return '<nav class="bx-dock" id="bxDock" aria-label="التنقل">' + (home ? '<button class="bx-db" data-nav="back" aria-label="رجوع"><span>' + icon('goback') + '</span><small>رجوع</small></button><button class="bx-db" data-nav="home" aria-label="الرئيسية"><span>' + icon('home') + '</span><small>الرئيسية</small></button>' : '') + '<button class="bx-db pri" id="menuBtn" aria-label="القائمة"><span>' + icon('menu') + '</span><small>القائمة</small></button></nav>'; };

  // ---------- الحركة: عدّ الأرقام، الحلقات، مؤشر الفترة ----------
  const last = ui.bxLast || (ui.bxLast = {}), ease = t => 1 - Math.pow(1 - t, 4), RM = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  // عدّاد دوّار (مثل عداد السيارة): كل خانة عمود أرقام يلف لين يوقف على الرقم الجديد، الخانات تتبع بعض بفرق بسيط
  function odo(el, from, to, dur, delay, t0) {
    const el0 = t0 ? (performance.now() - t0) / 1000 : 0;
    el.setAttribute('aria-label', to); const F = String(from), T = String(to), pad = Math.max(0, T.length - F.length), FP = ' '.repeat(pad) + F.slice(Math.max(0, F.length - T.length));
    const cols = []; let html = '';
    for (let i = 0; i < T.length; i++) {
      const c = T[i];
      if (!/\d/.test(c)) { html += '<span class="ods' + (FP[i] === ' ' && el0 < delay + 0.3 ? ' od odn' : '') + '" aria-hidden="true">' + esc(c) + '</span>'; continue; }
      const f = /\d/.test(FP[i]) ? +FP[i] : -1, fromRight = T.length - 1 - i;
      const dl0 = delay + fromRight * 0.045, run = Math.max(0, el0 - dl0), pr = Math.min(1, run / dur), cur = f + (+c - f) * (1 - Math.pow(1 - pr, 4));
      cols.push({ i, to: +c, f, dl: Math.max(0, dl0 - el0), d: Math.max(0.05, dur - run) });
      html += '<span class="od" aria-hidden="true"><span class="odr" style="transform:translateY(' + (-(cur + 1) * 100 / 11).toFixed(3) + '%)"><i></i>' + '0123456789'.split('').map(d => '<i>' + d + '</i>').join('') + '</span></span>';
    }
    el.classList.add('odo'); el.innerHTML = html;
    const R = el.querySelectorAll('.odr'); el.getBoundingClientRect();
    const endMs = Math.max(0, ...cols.map(c => (c.dl + c.d) * 1000)) + 120;
    clearTimeout(el._odoT); el._odoT = setTimeout(() => { if (el.isConnected && el.classList.contains('odo')) { el.classList.remove('odo'); el.textContent = to; } }, endMs); // بعد ما يوقف يرجع نص عادي بنفس المسافات
    requestAnimationFrame(() => { el.querySelectorAll('.odn').forEach(x => x.classList.add('in')); }); requestAnimationFrame(() => cols.forEach((c, j) => { const r = R[j]; if (!r) return; r.style.transition = 'transform ' + c.d.toFixed(3) + 's cubic-bezier(' + (el0 > 0 ? '.25,.8,.35,1' : '.16,1,.3,1') + ') ' + c.dl.toFixed(3) + 's'; r.style.transform = 'translateY(' + (-(c.to + 1) * 100 / 11).toFixed(3) + '%)'; }));
  }
  // لما يزيد الرقم وهي مفتوحة (بيع جديد): «+المبلغ» يطلع ويختفي، والبطاقة تنبض بلون أخضر خفيف
  function plus(el, d) {
    const b = document.createElement('span'); b.className = 'bx-plus'; b.setAttribute('aria-hidden', 'true'); b.textContent = '+' + big(d); (el.parentElement || el).style.position = 'relative'; (el.parentElement || el).appendChild(b); setTimeout(() => b.remove(), 2200);
    const card = el.closest('.bx-card,.bx-br,.bx-mini,.bx-cl,.bx-wasec'); if (card) { card.classList.remove('bx-ping'); void card.offsetWidth; card.classList.add('bx-ping'); }
  }
  function countUp(m) {
    const reduce = RM();
    let order = 0; const per = ui.bsP || 'today', same = ui.bxPerSeen === per; ui.bxPerSeen = per;
    $$('[data-n]', m).forEach(el => { const k = el.dataset.n, to = +el.dataset.v, had = last[k] != null, fr = had ? last[k] : 0; last[k] = to;
      const A = (ui.bxOdo = ui.bxOdo || {})[k];
      if (!reduce && fr === to && A && A.T === big(to) && performance.now() < A.t0 + (A.dur + A.delay + 0.5) * 1000) { odo(el, A.F, A.T, A.dur, A.delay, A.t0); return; } // انرسمت الصفحة أثناء الدوران: نكمل من نفس النقطة
      if (reduce || fr === to) { el.textContent = big(to); return; }
      const dur = /^b/.test(k) ? 1.9 : 1.35, dl = had ? 0 : Math.min(order++, 10) * 0.07;
      ui.bxOdo[k] = { F: big(fr), T: big(to), dur, delay: dl, t0: performance.now() };
      odo(el, big(fr), big(to), dur, dl);
      if (had && same && to > fr) plus(el, to - fr); });
    $$('[data-ring]', m).forEach(el => { const k = 'r' + el.dataset.ring, c = +el.dataset.c, p = +el.dataset.p, fr = last[k] == null ? 0 : last[k]; last[k] = p; if (reduce || fr === p) return; el.style.transition = 'none'; el.style.strokeDashoffset = (c * (1 - fr / 100)).toFixed(1); el.getBoundingClientRect(); requestAnimationFrame(() => { el.style.transition = ''; el.style.strokeDashoffset = (c * (1 - p / 100)).toFixed(1); }); });
  }
  // مؤشر الفترة: حركة واحدة بـ JS تكمل حتى لو انرسمت الصفحة من جديد أثناءها، فما فيه قفز ولا اهتزاز
  let thRun = null;
  const thSet = (el, v) => { if (!el) return; el.style.transition = 'none'; el.style.transform = 'translateX(' + v.x + 'px)'; el.style.width = v.w + 'px'; el.style.opacity = 1; };
  function thumb(m, animate) {
    const seg = $('.bx-seg', m), on = seg && $('button.on', seg), th = seg && $('.bx-thumb', seg); if (!on || !th) return;
    const r = on.getBoundingClientRect(), sr = seg.getBoundingClientRect(), to = { x: Math.round((r.left - sr.left) * 10) / 10, w: Math.round(r.width * 10) / 10 };
    ui.bxThumb = to;
    if (thRun) { thRun.to = to; return; }
    const fr = ui.bxTC;
    if (!animate || !fr || RM() || (Math.abs(fr.x - to.x) < 0.5 && Math.abs(fr.w - to.w) < 0.5)) { ui.bxTC = to; thSet(th, to); return; }
    thRun = { fr, to, t0: performance.now(), dur: 520 };
    const step = now => { const R = thRun; if (!R) return; const p = Math.min(1, (now - R.t0) / R.dur), e = 1 - Math.pow(1 - p, 3), v = { x: R.fr.x + (R.to.x - R.fr.x) * e, w: R.fr.w + (R.to.w - R.fr.w) * e };
      ui.bxTC = v; thSet(document.querySelector('.bx-seg .bx-thumb'), v); if (p < 1) requestAnimationFrame(step); else { thRun = null; ui.bxTC = R.to; } };
    requestAnimationFrame(step);
  }
  function branchSheet(id) {
    const k = ui.bsP || 'today', [f, t] = range(k), b = st().branches.find(x => x.id === id); if (!b) return;
    const S = st().sales.filter(s => s.status !== 'void' && s.branch_id === id && localDay(s.at) >= f && localDay(s.at) <= t), ids = new Set(S.map(s => s.id));
    const team = new Map(); S.forEach(s => { if (!s.salesperson_id) return; const x = team.get(s.salesperson_id) || { id: s.salesperson_id, v: 0, n: 0, br: id }; x.v += sg(s) * +s.total; if (s.kind === 'invoice') x.n++; team.set(x.id, x); });
    const pay = {}; (st().sale_payments || []).forEach(p => { if (ids.has(p.sale_id) && p.method !== 'deposit') pay[p.method] = (pay[p.method] || 0) + +p.amount; });
    const tot = S.reduce((a, s) => a + sg(s) * +s.total, 0), inv = S.filter(s => s.kind === 'invoice').sort((a, b) => Date.parse(b.at) - Date.parse(a.at)), T = [...team.values()].sort((a, b) => b.v - a.v), mx = Math.max(1, ...T.map(x => x.v));
    const d = modal('<div class="bx-sheet"><header><span class="bx-ic">' + SHOP + '</span><div><h2>' + esc(b.name) + '</h2><p>' + esc(PL[k]) + '</p></div><button class="bx-x" data-close aria-label="إغلاق">' + icon('close') + '</button></header>' +
      '<div class="bx-chips"><div><small>المبيعات</small><b class="num">' + big(tot) + '</b></div><div><small>الفواتير</small><b class="num">' + inv.length + '</b></div><div><small>متوسط الفاتورة</small><b class="num">' + big(inv.length ? tot / inv.length : 0) + '</b></div></div>' +
      '<h4>البائعين</h4>' + (T.map((x, i) => person(x, i, mx)).join('') || '<p class="bx-empty">ما فيه</p>') +
      '<h4>طرق الدفع</h4>' + (Object.entries(pay).sort((a, b) => b[1] - a[1]).map(([m, v]) => '<div class="bx-lg"><i style="background:' + (PMC[m] || PMC.other) + '"></i><span>' + esc(PM[m] || m) + '</span><b class="num">' + big(v) + '</b></div>').join('') || '<p class="bx-empty">ما فيه</p>') +
      '<h4>آخر الفواتير</h4>' + (inv.slice(0, 8).map(s => '<div class="bx-lg"><span class="num bx-tm">' + tm(s.at) + '</span><span>' + esc(s.salesperson_id ? K.shortName(staffName(s.salesperson_id)) : '') + '</span><b class="num">' + big(s.total) + '</b></div>').join('') || '<p class="bx-empty">ما فيه</p>') + '</div>', { noFocus: true });
    d.el.classList.add('bx-mod');
  }
  Views.boss_bind = m => {
    const animate = !!ui.bxSegMove; ui.bxSegMove = false;
    { const dk = $('#bxDock', m); if (dk) { let y0 = 0, hid = false; const sc = () => { const y = Math.max(window.scrollY || 0, ($('#main') || {}).scrollTop || 0); if (Math.abs(y - y0) < 8) return; const h = y > y0 && y > 120; if (h !== hid) { hid = h; dk.classList.toggle('away', h); } y0 = y; };
      if (ui.bxDockSc) { removeEventListener('scroll', ui.bxDockSc, true); } ui.bxDockSc = sc; addEventListener('scroll', sc, { capture: true, passive: true }); $$('.bx-db', dk).forEach(b => b.addEventListener('pointerdown', () => { b.classList.remove('tap'); void b.offsetWidth; b.classList.add('tap'); })); } }
    requestAnimationFrame(() => { thumb(m, animate); countUp(m); });
    if (!ui.bxIn) setTimeout(() => { ui.bxIn = true; const r = $('#bx'); if (r) r.classList.remove('bx-in'); }, 1100);
    const mb = $('#bxMorn', m); if (mb) mb.onclick = () => K.morning(true); if (K.morning && !K.me().partner) setTimeout(() => K.morning(), 700);
    const tg = $('#bxTg', m); if (tg && K.targets) tg.onclick = K.targets;
    $$('[data-goto]', m).forEach(b => b.onclick = () => { location.hash = b.dataset.goto; });
    $$('[data-sale]', m).forEach(b => b.onclick = () => { const s = st().sales.find(x => x.id === b.dataset.sale); if (s && K.showReceipt) K.showReceipt(s); });
    const G = ui._att || []; $$('[data-att]', m).forEach(b => b.onclick = () => { const [v, k0] = G[+b.dataset.att], k = Object.assign({}, k0), r = k.rates; delete k.rates; Object.assign(ui, k); if (location.hash.slice(1) === v) K.render(); else location.hash = v; if (r) setTimeout(() => { const x = $('#rates'); if (x) x.click(); }, 300); });
    const pb = $('#pkB', m); if (pb) pb.onchange = () => { ui.pkB = pb.value; App.keepScroll = true; K.render(); };
    $$('#pkM button', m).forEach(b => b.onclick = () => { ui.pkM = b.dataset.v; App.keepScroll = true; K.render(); });
    $$('[data-bp]', m).forEach(b => b.onclick = () => { if ((ui.bsP || 'today') === b.dataset.bp) return; ui.bsP = b.dataset.bp; ui.bxSegMove = true; App.keepScroll = true; K.render(); });
    $$('[data-br]', m).forEach(b => b.onclick = () => branchSheet(b.dataset.br));
    $$('details[data-day]', m).forEach(x => x.ontoggle = () => { (ui.bxOpen = ui.bxOpen || {})[x.dataset.day] = x.open; });
    $$('[data-sh]', m).forEach(b => b.onclick = () => { const x = (st().shifts || []).find(z => z.id === b.dataset.sh); if (x && K.zReport) K.zReport(x); });
    $$('[data-go]', m).forEach(b => b.onclick = () => { const t = $(b.dataset.go === 'wa' ? '#bxWa' : '#bxBr', m); if (t) t.scrollIntoView({ behavior: RM() ? 'auto' : 'smooth', block: 'center' }); });
    // لمسة فيزيائية: البطاقة تميل شوي مع مؤشر الماوس
    $$('.bx-br,.bx-mini', m).forEach(c => { c.onpointermove = e => { if (e.pointerType !== 'mouse' || RM()) return; const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5; c.style.setProperty('--rx', (-y * 5).toFixed(2) + 'deg'); c.style.setProperty('--ry', (x * 6).toFixed(2) + 'deg'); }; c.onpointerleave = () => { c.style.setProperty('--rx', '0deg'); c.style.setProperty('--ry', '0deg'); }; });
    const t0 = Date.now(); clearInterval(ui.bsTick); ui.bsTick = setInterval(() => { if (App.view !== 'boss') return clearInterval(ui.bsTick); const ck = $('#bxClk'); if (ck) ck.textContent = new Date().toLocaleTimeString('en-GB', Object.assign({ hour: '2-digit', minute: '2-digit', second: '2-digit' }, TZ)); const a = $('#bxAgo'); if (a) { const s = Math.round((Date.now() - t0) / 1000); a.textContent = s < 5 ? 'محدثة الحين' : s < 60 ? 'آخر تحديث قبل ' + s + ' ث' : 'آخر تحديث قبل ' + Math.floor(s / 60) + ' د'; } if (Date.now() - t0 > 60000 && !$('.modal') && !document.hidden) { App.keepScroll = true; K.render(); } }, 1000);
    if (!ui.bxRs) { ui.bxRs = 1; addEventListener('resize', () => { if (App.view === 'boss') thumb(document); }); }
  };
})();
