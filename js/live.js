// لوحة المالك المباشرة: مبيعات كل الفروع اليوم لحظة بلحظة، أعلى البائعين، وكم باقي على هدف الشهر
(function () {
  'use strict';
  const { $, $$, esc, r2, money, st, me, can, branchName, staffName, toast, modal, run, icon, localDay, App, Views } = K;
  const ui = App.ui;
  const day = d => localDay(d);
  const sg = s => s.kind === 'invoice' ? 1 : -1;
  const ago = t => { const m = Math.round((Date.now() - Date.parse(t)) / 60000); return m < 1 ? 'الحين' : m < 60 ? 'قبل ' + m + ' د' : m < 1440 ? 'قبل ' + Math.floor(m / 60) + ' س' : 'قبل ' + Math.floor(m / 1440) + ' يوم'; };
  const tm = t => new Date(t).toLocaleTimeString('ar-SA-u-nu-latn', { hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Riyadh' });
  const big = n => Math.round(n).toLocaleString('en-US');

  function data() {
    const now = new Date(), today = day(now), ym = today.slice(0, 7), wk = new Date(now.getTime() - 7 * 864e5), wkDay = day(wk), wkCut = wk.getTime();
    const S = st().sales.filter(s => s.status !== 'void');
    const tdy = S.filter(s => day(s.at) === today), mon = S.filter(s => day(s.at).slice(0, 7) === ym);
    const lastWk = S.filter(s => day(s.at) === wkDay && Date.parse(s.at) <= wkCut);
    const sum = l => r2(l.reduce((a, s) => a + sg(s) * +s.total, 0));
    const ids = new Set(tdy.map(s => s.id)), pay = { cash: 0, card: 0 };
    (st().sale_payments || []).forEach(p => { if (!ids.has(p.sale_id) || p.method === 'deposit') return; const s = tdy.find(x => x.id === p.sale_id); const v = sg(s) * +p.amount; if (p.method === 'cash') pay.cash += v; else pay.card += v; });
    tdy.filter(s => s.kind === 'invoice').forEach(s => { pay.cash -= +s.change_due || 0; });
    const [y, m] = ym.split('-').map(Number), dim = new Date(y, m, 0).getDate(), dleft = dim - now.getDate() + 1;
    const brs = st().branches.filter(b => b.active !== false).map(b => {
      const t = tdy.filter(s => s.branch_id === b.id), mo = mon.filter(s => s.branch_id === b.id), inv = t.filter(s => s.kind === 'invoice');
      const target = +b.monthly_target || 0, mtd = sum(mo), need = target ? Math.max(0, r2((target - mtd) / dleft)) : 0;
      return { b, today: sum(t), inv: inv.length, last: inv.reduce((a, s) => !a || s.at > a ? s.at : a, null), mtd, target, need, pct: target ? Math.min(100, mtd / target * 100) : 0, open: !!K.openShiftOf(b.id), wk: sum(lastWk.filter(s => s.branch_id === b.id)) };
    }).sort((a, b) => b.today - a.today);
    const team = new Map(); tdy.forEach(s => { const k = s.salesperson_id; if (!k) return; const x = team.get(k) || { id: k, net: 0, n: 0, br: s.branch_id }; x.net = r2(x.net + sg(s) * +s.total); if (s.kind === 'invoice') x.n++; team.set(k, x); });
    const tot = sum(tdy), inv = tdy.filter(s => s.kind === 'invoice').length, wkT = sum(lastWk), target = brs.reduce((a, x) => a + x.target, 0), mtd = sum(mon);
    return { tot, inv, avg: inv ? tot / inv : 0, wkT, delta: wkT ? (tot - wkT) / wkT * 100 : null, pay, brs, team: [...team.values()].sort((a, b) => b.net - a.net).slice(0, 6), feed: tdy.filter(s => s.kind === 'invoice').sort((a, b) => Date.parse(b.at) - Date.parse(a.at)).slice(0, 9), target, mtd, mpct: target ? Math.min(100, mtd / target * 100) : 0, dleft, dim, openN: brs.filter(x => x.open).length };
  }


  // ساعات الذروة: متوسط آخر 4 أسابيع لكل يوم وساعة (بتوقيت الرياض)
  const DAYS = ['السبت', 'الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة'], WD = { Sat: 0, Sun: 1, Mon: 2, Tue: 3, Wed: 4, Thu: 5, Fri: 6 };
  const fH = new Intl.DateTimeFormat('en-US', { hour: 'numeric', hourCycle: 'h23', weekday: 'short', timeZone: 'Asia/Riyadh' });
  const hr = h => { const x = h % 24; return x === 0 ? '12ص' : x < 12 ? x + 'ص' : x === 12 ? '12م' : (x - 12) + 'م'; };
  function peak() {
    const from = Date.now() - 28 * 864e5, bf = ui.pkB || '', byV = ui.pkM === 'v', G = DAYS.map(() => new Array(24).fill(0));
    st().sales.forEach(s => { if (s.kind !== 'invoice' || (bf && s.branch_id !== bf)) return; const t = Date.parse(s.at); if (t < from) return; const parts = fH.formatToParts(new Date(t)); const w = WD[parts.find(x => x.type === 'weekday').value], h = +parts.find(x => x.type === 'hour').value; G[w][h] += byV ? +s.total : 1; });
    const cols = []; for (let h = 0; h < 24; h++) if (G.some(r => r[h])) cols.push(h);
    if (!cols.length) return '<p class="mute">ما فيه مبيعات كافية في آخر 4 أسابيع</p>';
    const lo = Math.min(...cols), hi = Math.max(...cols), H = []; for (let h = lo; h <= hi; h++) H.push(h);
    const mx = Math.max(...G.flat()), top = [];
    G.forEach((r, w) => H.forEach(h => { if (r[h]) top.push([r[h], w, h]); })); top.sort((a, b) => b[0] - a[0]);
    const avg = v => v / 4, fmt = v => byV ? big(avg(v)) + ' ر.س' : (avg(v) < 10 ? avg(v).toFixed(1) : Math.round(avg(v))) + ' فاتورة';
    return '<div class="pkt"><div class="pkg" style="grid-template-columns:64px repeat(' + H.length + ',minmax(26px,1fr))"><span></span>' + H.map(h => '<span class="pkh">' + hr(h) + '</span>').join('') +
      G.map((r, w) => '<span class="pkd">' + DAYS[w] + '</span>' + H.map(h => { const v = r[h], k = mx ? v / mx : 0; return '<i title="' + DAYS[w] + ' ' + hr(h) + ': ' + (v ? fmt(v) + ' بالمتوسط' : 'ما فيه') + '" style="--k:' + k.toFixed(3) + '"' + (k > .55 ? ' class="hot"' : '') + '></i>'; }).join('')).join('') + '</div></div>' +
      '<div class="pks"><span class="mute">أزحم الأوقات:</span>' + top.slice(0, 3).map((x, i) => '<span class="tag' + (i ? '' : ' warn') + '">' + DAYS[x[1]] + ' ' + hr(x[2]) + '–' + hr(x[2] + 1) + ' · ' + fmt(x[0]) + '</span>').join('') + '</div>';
  }
  // مسار مبيعات اليوم ساعة بساعة (تراكمي) مقابل نفس اليوم الأسبوع الماضي
  function trend() {
    const now = new Date(), today = day(now), wkDay = day(new Date(now.getTime() - 7 * 864e5)), T = new Array(24).fill(0), W = new Array(24).fill(0);
    const hOf = t => +fH.formatToParts(new Date(t)).find(x => x.type === 'hour').value;
    st().sales.forEach(s => { if (s.status === 'void') return; const d = day(s.at); if (d !== today && d !== wkDay) return; (d === today ? T : W)[hOf(s.at)] += sg(s) * +s.total; });
    const nowH = hOf(now), used = []; for (let h = 0; h < 24; h++) if (T[h] || W[h]) used.push(h);
    const h0 = Math.min(used.length ? used[0] : 9, 9), h1 = Math.max(used.length ? used[used.length - 1] : 22, nowH, 21);
    const cum = (A, end) => { let a = 0; const r = []; for (let h = h0; h <= h1; h++) { a += A[h]; r.push(h <= end ? a : null); } return r; };
    return { h0, h1, nowH, t: cum(T, nowH), w: cum(W, 23) };
  }
  const trendCard = () => {
    const R = trend(), n = R.h1 - R.h0 + 1, Wd = 640, Hd = 210, pl = 8, pr = 8, pt = 14, pb = 26, mx = Math.max(1, ...R.t.filter(v => v != null), ...R.w) * 1.08;
    const X = i => pl + i * (Wd - pl - pr) / Math.max(1, n - 1), Y = v => pt + (Hd - pt - pb) * (1 - v / mx);
    const line = A => A.map((v, i) => v == null ? '' : (i && A[i - 1] != null ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(v).toFixed(1)).join('');
    const last = R.t.reduce((a, v, i) => v == null ? a : i, 0), area = line(R.t) + 'L' + X(last).toFixed(1) + ' ' + (Hd - pb) + 'L' + X(0) + ' ' + (Hd - pb) + 'Z';
    const grid = [0.25, 0.5, 0.75, 1].map(f => '<line x1="' + pl + '" x2="' + (Wd - pr) + '" y1="' + Y(mx / 1.08 * f).toFixed(1) + '" y2="' + Y(mx / 1.08 * f).toFixed(1) + '" class="g"/>').join('');
    const ticks = []; for (let i = 0; i < n; i += Math.ceil(n / 8)) ticks.push('<text x="' + X(i).toFixed(1) + '" y="' + (Hd - 6) + '">' + hr(R.h0 + i) + '</text>');
    const tv = R.t[last] || 0, wv = R.w[last] || 0, dlt = wv ? (tv - wv) / wv * 100 : null;
    return '<section class="lvp lvtr" data-h0="' + R.h0 + '" data-t="' + esc(JSON.stringify(R.t)) + '" data-w="' + esc(JSON.stringify(R.w)) + '"><div class="lvch"><h3><span class="lvhi">' + icon('live') + '</span>مسار مبيعات اليوم</h3><div class="lvlg"><span class="a"><i></i>اليوم</span><span class="b"><i></i>نفس اليوم الأسبوع الماضي</span>' + (dlt == null ? '' : '<b class="lvdl ' + (dlt >= 0 ? 'up' : 'dn') + '">' + (dlt >= 0 ? '▲ ' : '▼ ') + Math.abs(dlt).toFixed(0) + '%</b>') + '</div></div>' +
      '<div class="lvcw"><svg viewBox="0 0 ' + Wd + ' ' + Hd + '" class="lvsvg" aria-label="مسار مبيعات اليوم"><defs><linearGradient id="lvga" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--brand)" stop-opacity=".34"/><stop offset="1" stop-color="var(--brand)" stop-opacity="0"/></linearGradient></defs>' + grid +
      '<path d="' + line(R.w) + '" class="w"/><path d="' + area + '" class="ar"/><path d="' + line(R.t) + '" class="t" pathLength="1"/><circle cx="' + X(last).toFixed(1) + '" cy="' + Y(tv).toFixed(1) + '" r="5" class="now"/><g class="tk">' + ticks.join('') + '</g><line class="cx" y1="' + pt + '" y2="' + (Hd - pb) + '" x1="-9" x2="-9"/><circle class="da" r="5" cx="-9" cy="-9"/><circle class="db" r="4" cx="-9" cy="-9"/></svg><div class="lvtip" hidden></div></div></section>';
  };
  // حصة كل فرع من مبيعات اليوم
  const DC = ['#4a6b87', '#7e9bb5', '#b8862b', '#2f4a62', '#a9bed0', '#d6b06a', '#5f7f9b'];
  const donutCard = D => {
    const L = D.brs.filter(x => x.today > 0), T = L.reduce((a, x) => a + x.today, 0) || 1, r = 70, c = 2 * Math.PI * r; let off = 0;
    const segs = L.map((x, i) => { const len = x.today / T * c, g = '<circle r="' + r + '" cx="90" cy="90" class="sg" data-i="' + i + '" stroke="' + DC[i % DC.length] + '" stroke-dasharray="' + Math.max(0, len - 2).toFixed(2) + ' ' + c.toFixed(2) + '" stroke-dashoffset="' + (-off).toFixed(2) + '" transform="rotate(-90 90 90)"/>'; off += len; return g; }).join('');
    return '<section class="lvp lvdn"><h3><span class="lvhi">' + icon('reports') + '</span>حصة الفروع اليوم</h3>' + (L.length ? '<div class="lvdw"><div class="lvdc"><svg viewBox="0 0 180 180" class="lvdsvg"><circle r="' + r + '" cx="90" cy="90" class="bg"/>' + segs + '</svg><div class="lvdt"><b class="num" data-d="' + big(D.tot) + '">' + big(D.tot) + '</b><small data-d="كل الفروع">كل الفروع</small></div></div>' +
      '<ul class="lvdl2">' + L.map((x, i) => '<li data-i="' + i + '" data-v="' + big(x.today) + '" data-n="' + esc(x.b.name.split(' - ')[0]) + '"><i style="background:' + DC[i % DC.length] + '"></i><span>' + esc(x.b.name.split(' - ')[0]) + '</span><b class="num">' + Math.round(x.today / T * 100) + '%</b></li>').join('') + '</ul></div>' : '<p class="mute">ما فيه مبيعات اليوم للحين</p>') + '</section>';
  };
  const peakCard = () => '<section class="lvp lvpk"><div class="row between wrap" style="gap:10px;margin-bottom:10px"><h3 style="margin:0"><span class="lvhi">' + icon('wait') + '</span>ساعات الذروة <small class="mute">متوسط آخر 4 أسابيع</small></h3><div class="row" style="gap:8px"><select id="pkB" style="max-width:200px"><option value="">كل الفروع</option>' + st().branches.filter(b => b.active !== false).map(b => '<option value="' + b.id + '"' + (ui.pkB === b.id ? ' selected' : '') + '>' + esc(b.name) + '</option>').join('') + '</select><div class="seg" id="pkM"><button data-v="n" class="' + (ui.pkM !== 'v' ? 'on' : '') + '">الفواتير</button><button data-v="v" class="' + (ui.pkM === 'v' ? 'on' : '') + '">المبيعات</button></div></div></div>' + peak() + '</section>';

  const ring = (pct, size, stroke) => { const r = (size - stroke) / 2, c = 2 * Math.PI * r; return '<svg class="lvr" viewBox="0 0 ' + size + ' ' + size + '" width="' + size + '" height="' + size + '" aria-hidden="true"><circle cx="' + size / 2 + '" cy="' + size / 2 + '" r="' + r + '" stroke-width="' + stroke + '" class="t"/><circle cx="' + size / 2 + '" cy="' + size / 2 + '" r="' + r + '" stroke-width="' + stroke + '" class="v" stroke-dasharray="' + c + '" stroke-dashoffset="' + (c * (1 - pct / 100)) + '" transform="rotate(-90 ' + size / 2 + ' ' + size / 2 + ')"/></svg>'; };

  // طلبات أونلاين (الواتساب): اليوم والشهر، ولكل موظف رقمه
  function onlineCard() {
    const t = day(new Date()), m0 = t.slice(0, 8) + '01', T = K.online ? K.online(t, t) : null, M = K.online ? K.online(m0, t) : null;
    if (!T || !M) return K.online ? '<section class="lvon lvp"><h3><span class="lvhi">' + icon('wa') + '</span>طلبات أونلاين</h3><p class="mute">جاري التحميل…</p></section>' : '';
    const ids = new Map(); M.sellers.forEach(x => ids.set(x.id || x.name, { name: x.name, id: x.id, mon: x.total, mn: x.n, td: 0, tn: 0 })); T.sellers.forEach(x => { const r = ids.get(x.id || x.name) || { name: x.name, id: x.id, mon: 0, mn: 0 }; r.td = x.total; r.tn = x.n; ids.set(x.id || x.name, r); });
    const rows = [...ids.values()].sort((a, b) => b.td - a.td || b.mon - a.mon), mx = Math.max(1, ...rows.map(r => r.mon));
    return '<section class="lvon lvp"><header><h3><span class="lvhi">' + icon('wa') + '</span>طلبات أونلاين <small>(الواتساب والمتجر)</small></h3><a class="btn sm" href="#wa">' + icon('reports') + 'التفاصيل</a></header>' +
      '<div class="lvonk"><div><span>اليوم</span><b class="num">' + big(T.total) + '<small>ر.س</small></b><em>' + T.n + ' طلب' + (T.last ? ' · آخر طلب ' + ago(T.last) : '') + '</em></div><div><span>هالشهر</span><b class="num">' + big(M.total) + '<small>ر.س</small></b><em>' + M.n + ' طلب</em></div>' + (() => { const Z = K.zidStore ? K.zidStore(t, t) : null, ZM = K.zidStore ? K.zidStore(m0, t) : null; return Z && ZM ? '<div class="lvst"><span>المتجر الإلكتروني اليوم</span><b class="num">' + big(Z.total) + '<small>ر.س</small></b><em>' + Z.n + ' طلب · الشهر ' + big(ZM.total) + '</em></div>' : ''; })() + '</div>' +
      '<div class="lvonl">' + rows.map(r => { const s = st().staff.find(x => x.id === r.id) || { full_name: r.name }; return '<div class="lvonr">' + K.avatar(s) + '<div class="lvonn"><b>' + esc(K.shortName ? K.shortName(s.full_name || r.name) : r.name) + '</b><i><u style="width:' + (r.mon / mx * 100).toFixed(1) + '%"></u></i><small>الشهر <b class="num">' + big(r.mon) + '</b> · ' + r.mn + ' طلب</small></div><div class="lvont"><b class="num">' + big(r.td) + '</b><small>اليوم · ' + r.tn + '</small></div></div>'; }).join('') + '</div></section>';
  }
  Views.live = () => {
    const D = data(), tv = !!ui.lvTv, mx = Math.max(1, ...D.brs.map(x => x.today));
    const dl = D.delta == null ? '' : '<span class="lvd ' + (D.delta >= 0 ? 'up' : 'dn') + '">' + (D.delta >= 0 ? '▲ ' : '▼ ') + Math.abs(D.delta).toFixed(0) + '% <small>عن نفس الوقت الأسبوع الماضي</small></span>';
    const payT = D.pay.cash + D.pay.card, cashP = payT > 0 ? D.pay.cash / payT * 100 : 0;
    const head = K.head('اللوحة المباشرة', 'كل الفروع لحظة بلحظة · ' + new Date().toLocaleDateString('ar-SA-u-ca-gregory-nu-latn', { weekday: 'long', day: 'numeric', month: 'long' }), (can('admin') ? '<button class="btn" id="lvT">' + icon('spark') + 'أهداف الشهر</button>' : '') + '<button class="btn" id="lvF">' + icon('dash') + (tv ? 'خروج من وضع الشاشة' : 'وضع الشاشة') + '</button>');
    return (tv ? '' : head) + '<div class="lv lvx' + (ui.lvIn ? '' : ' lvin') + (tv ? ' tv' : '') + '" id="lv"><i class="lvbg" aria-hidden="true"></i>' + (tv ? '<div class="lvtvh"><span class="wordmark" role="img" aria-label="كسوة قماش"></span><span>' + new Date().toLocaleTimeString('ar-SA-u-nu-latn', { hour: 'numeric', minute: '2-digit' }) + '</span><button class="btn sm ghost" id="lvF">خروج</button></div>' : '') +
      '<section class="lvh"><div class="lvh1"><span class="lvl"><i class="lvdot"></i>مبيعات اليوم، كل الفروع</span><b class="lvbig num">' + big(D.tot) + '<small>ر.س</small></b>' + dl +
      (() => { const t = day(new Date()), O = K.online && K.online(t, t); return O ? '<div class="lvonh">' + icon('wa') + 'والأونلاين <b class="num">' + big(O.total) + '</b> ر.س · المجموع <b class="num">' + big(D.tot + O.total) + '</b></div>' : ''; })() + '<div class="lvs"><span><b class="num">' + D.inv + '</b> فاتورة</span><span>متوسط <b class="num">' + big(D.avg) + '</b></span><span><b class="num">' + D.openN + '</b> من <b class="num">' + D.brs.length + '</b> كاشير مفتوح</span></div>' +
      '<div class="lvsp"><div class="lvsb"><i style="width:' + cashP.toFixed(1) + '%"></i></div><span>نقد <b class="num">' + big(D.pay.cash) + '</b></span><span>شبكة وغيرها <b class="num">' + big(D.pay.card) + '</b></span></div></div>' +
      '<div class="lvh2">' + ring(D.mpct, 168, 14) + '<div class="lvrc"><b class="num">' + (D.target ? D.mpct.toFixed(0) + '%' : '—') + '</b><span>هدف الشهر</span></div><div class="lvrm"><span>المحقق <b class="num">' + big(D.mtd) + '</b></span><span>' + (D.target ? 'الهدف <b class="num">' + big(D.target) + '</b>' : can('admin') ? '<button class="lnk" id="lvT2">حدد هدف الشهر</button>' : 'ما تحدد هدف') + '</span><span class="mute">باقي <b class="num">' + D.dleft + '</b> يوم</span></div></div></section>' +
      '<section class="lvg">' + D.brs.map(x => '<article class="lvb' + (x.open ? '' : ' off') + '" tabindex="0"><header><span class="lvhi">' + icon('pos') + '</span><b>' + esc(x.b.name) + '</b><span class="lvst">' + (x.open ? '<i></i>مفتوح' : 'مقفل') + '</span></header><div class="lvbn num">' + big(x.today) + '<small>ر.س</small></div><div class="lvbb"><i style="width:' + (Math.max(0, x.today) / mx * 100).toFixed(1) + '%"></i></div>' +
        '<div class="lvbm"><span><b class="num">' + x.inv + '</b> فاتورة</span><span>' + (x.last ? 'آخر بيع ' + ago(x.last) : 'ما فيه بيع اليوم') + '</span></div>' +
        '<div class="lvbt"><div class="row between"><span>الشهر <b class="num">' + big(x.mtd) + '</b>' + (x.target ? ' من <b class="num">' + big(x.target) + '</b>' : '') + '</span><b class="num">' + (x.target ? x.pct.toFixed(0) + '%' : '') + '</b></div><div class="lvtb"><i style="width:' + x.pct.toFixed(1) + '%"></i></div>' + (x.target ? '<small>' + (x.mtd >= x.target ? 'تحقق الهدف' : 'يحتاج <b class="num">' + big(x.need) + '</b> يومياً') + '</small>' : '<small class="mute">ما تحدد هدف</small>') + '</div></article>').join('') + '</section>' +
      onlineCard() +
      trendCard() + donutCard(D) + '<section class="lvc"><div class="lvp"><h3><span class="lvhi">' + icon('leaders') + '</span>أعلى البائعين اليوم</h3>' + (D.team.length ? D.team.map((t, i) => { const s = st().staff.find(x => x.id === t.id) || { full_name: staffName(t.id) }; return '<div class="lvt' + (i === 0 ? ' first' : '') + '"><span class="lvn num">' + (i + 1) + '</span>' + K.avatar(s) + '<span class="lvtn"><b>' + esc(K.shortName(s.full_name || '')) + '</b><small>' + esc(branchName(t.br)) + ' · ' + t.n + ' فاتورة</small></span><b class="num">' + big(t.net) + '</b></div>'; }).join('') : '<p class="mute">ما فيه مبيعات باسم بائع اليوم</p>') + '</div>' +
      '<div class="lvp"><h3><span class="lvhi">' + icon('invoices') + '</span>آخر الفواتير</h3>' + (D.feed.length ? D.feed.map(s => '<div class="lvf"><span class="num mute">' + tm(s.at) + '</span><span><b>' + esc(branchName(s.branch_id)) + '</b><small>' + esc(s.salesperson_id ? K.shortName(staffName(s.salesperson_id)) : '') + '</small></span><b class="num">' + money(s.total) + '</b></div>').join('') : '<p class="mute">ما فيه فواتير اليوم للحين</p>') + '</div></section>' + (tv ? '' : peakCard()) + '</div>';
  };
  Views.live_bind = m => {
    // صوت نقرة خفيف عند الضغط على أي زر أو بطاقة في اللوحة
    const tick = () => { try { const ac = tick.ac || (tick.ac = new (window.AudioContext || window.webkitAudioContext)()), t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain(), f = ac.createBiquadFilter(); o.type = 'triangle'; o.frequency.setValueAtTime(1900, t); o.frequency.exponentialRampToValueAtTime(900, t + .03); f.type = 'highpass'; f.frequency.value = 600; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.05, t + .004); g.gain.exponentialRampToValueAtTime(.0001, t + .05); o.connect(f).connect(g).connect(ac.destination); o.start(t); o.stop(t + .06); } catch (e) { /* */ } };
    setTimeout(() => { ui.lvIn = 1; }, 1200);
    // توهج يتبع الماوس على البطاقات
    const lv = $('#lv', m);
    if (lv) lv.onpointermove = e => { const c = e.target.closest('.lvb,.lvp,.lvh'); if (!c) return; const r = c.getBoundingClientRect(); c.style.setProperty('--mx', (e.clientX - r.left) + 'px'); c.style.setProperty('--my', (e.clientY - r.top) + 'px'); };
    // مسار اليوم: خط يتبع الماوس ويطلع القيمة
    const tr = $('.lvtr', m);
    if (tr) { const svg = $('.lvsvg', tr), tip = $('.lvtip', tr), T = JSON.parse(tr.dataset.t), Wk = JSON.parse(tr.dataset.w), h0 = +tr.dataset.h0, n = T.length, cx = $('.cx', svg), da = $('.da', svg), db = $('.db', svg);
      const mxv = Math.max(1, ...T.filter(v => v != null), ...Wk) * 1.08, X = i => 8 + i * (624 / Math.max(1, n - 1)), Y = v => 14 + 170 * (1 - v / mxv);
      const hide = () => { tip.hidden = true; cx.setAttribute('x1', -9); cx.setAttribute('x2', -9); da.setAttribute('cx', -9); db.setAttribute('cx', -9); };
      svg.onpointermove = e => { const r = svg.getBoundingClientRect(); let i = Math.round((((e.clientX - r.left) / r.width) * 640 - 8) / (624 / Math.max(1, n - 1))); i = Math.max(0, Math.min(n - 1, i)); const x = X(i);
        cx.setAttribute('x1', x); cx.setAttribute('x2', x); if (T[i] != null) { da.setAttribute('cx', x); da.setAttribute('cy', Y(T[i])); } else da.setAttribute('cx', -9); db.setAttribute('cx', x); db.setAttribute('cy', Y(Wk[i] || 0));
        tip.hidden = false; tip.innerHTML = '<b>' + hr(h0 + i) + '</b><span class="a">اليوم <b class="num">' + (T[i] == null ? '—' : big(T[i])) + '</b></span><span class="b">الأسبوع الماضي <b class="num">' + big(Wk[i] || 0) + '</b></span>'; const px = x / 640 * r.width; tip.style.left = Math.min(r.width - 160, Math.max(0, px - 80)) + 'px'; tip.style.right = 'auto'; };
      svg.onpointerleave = hide; }
    // الدائرة: مرر على فرع يكبر ويطلع رقمه
    const dn = $('.lvdn', m);
    if (dn) { const tb = $('.lvdt b', dn), ts = $('.lvdt small', dn), set = i => { $$('.sg', dn).forEach(x => x.classList.toggle('on', x.dataset.i === i)); $$('.lvdl2 li', dn).forEach(x => x.classList.toggle('on', x.dataset.i === i)); dn.classList.toggle('hv', i != null); const li = i != null && $('.lvdl2 li[data-i="' + i + '"]', dn); tb.textContent = li ? li.dataset.v : tb.dataset.d; ts.textContent = li ? li.dataset.n : ts.dataset.d; };
      $$('.sg,.lvdl2 li', dn).forEach(x => { x.onpointerenter = () => set(x.dataset.i); x.onpointerleave = () => set(null); }); }
    if (!m.lvTick) { m.lvTick = 1; m.addEventListener('pointerdown', e => { if (App.view === 'live' && e.target.closest('button,select,.lvb,.lvt,.lvf')) tick(); }); }
    $$('#lvF').forEach(b => b.onclick = async () => { ui.lvTv = !ui.lvTv; document.body.classList.toggle('lvtv', ui.lvTv); try { if (ui.lvTv && document.documentElement.requestFullscreen) await document.documentElement.requestFullscreen(); else if (!ui.lvTv && document.fullscreenElement) await document.exitFullscreen(); } catch (e) { /* */ } K.render(); });
    [$('#lvT', m), $('#lvT2', m)].forEach(b => { if (b) b.onclick = targets; });
    const pb = $('#pkB', m); if (pb) pb.onchange = () => { ui.pkB = pb.value; App.keepScroll = true; K.render(); };
    $$('#pkM button', m).forEach(b => b.onclick = () => { ui.pkM = b.dataset.v; App.keepScroll = true; K.render(); });
  };
  document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && ui.lvTv) { ui.lvTv = false; document.body.classList.remove('lvtv'); if (App.view === 'live') K.render(); } });
  function targets() {
    const L = st().branches.filter(b => b.active !== false);
    const d = modal('<h2>أهداف الشهر لكل فرع</h2><p class="mute" style="margin:0">المبيعات شاملة الضريبة. اترك الخانة فاضية إذا ما تبي هدف للفرع.</p><div class="stack">' + L.map(b => '<label class="f row between" style="flex-direction:row;align-items:center;gap:12px"><span>' + esc(b.name) + '</span><input data-b="' + b.id + '" inputmode="numeric" dir="ltr" style="max-width:180px" value="' + (b.monthly_target ? Math.round(b.monthly_target) : '') + '" placeholder="مثلاً 150000"></label>').join('') + '</div><div class="row end"><button class="btn" data-close>إلغاء</button><button class="btn pri" id="ok">حفظ</button></div>');
    $('#ok', d.el).onclick = async () => {
      const b = $('#ok', d.el); b.disabled = true;
      try { for (const i of $$('[data-b]', d.el)) { const v = String(i.value).replace(/[^\d.]/g, ''), br = L.find(x => x.id === i.dataset.b), nv = v ? +v : null; if ((+br.monthly_target || null) !== nv) await run('save_row', 'branches', { id: br.id, monthly_target: nv }); } d.close(); toast('انحفظت الأهداف'); K.render(); } catch (e) { b.disabled = false; }
    };
  }
  K.targets = targets; K.peakGrid = peak; // تستخدمها اللوحة الرئيسية
  window.addEventListener('hashchange', () => { if (location.hash !== '#live' && ui.lvTv) { ui.lvTv = false; document.body.classList.remove('lvtv'); if (document.fullscreenElement) document.exitFullscreen().catch(() => { }); } });
  // تحديث كل نص دقيقة عشان «آخر بيع قبل…» والساعة
  setInterval(() => { if (App.view === 'live' && !$('.modal')) { App.keepScroll = true; K.render(); } }, 30000);
})();
