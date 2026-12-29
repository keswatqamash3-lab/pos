// مبيعات الواتساب: كل بائع يسجل طلباته (اللي ينباع على الواتساب ويندفع بالتحويل أو رابط الدفع)،
// وترتيب الفريق وعمولاته، واستيراد طلبات البرنامج القديم «تقارير مبيعات الواتساب»
(function () {
  'use strict';
  const { $, $$, esc, r2, money, digits, st, me, can, toast, modal, run, icon, App, Views } = K, ui = App.ui;
  const ask = (name, ...a) => API.live ? API.ask(name, ...a) : Promise.resolve().then(() => DemoEngine.call(name, ...a)).catch(e => { throw { userMessage: e.userMessage || e.message }; });
  const onWa = () => App.view === 'wa' || /^wa_/.test(App.view || '');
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
    if (onWa()) redraw();
  }

  // ---------- الصفحة ----------
  const TABS = () => [['orders', 'الطلبات', 'invoices'], ['today', 'متابعتي اليوم', 'bell'], ['cust', 'ملفات العملاء', 'customers'], ['com', boss() ? 'صرف العمولات' : 'عمولتي', 'percent'], ['rep', 'التقارير', 'reports'], ['follow', 'المتابعة', 'clip'], ['reply', 'الردود الجاهزة', 'quote'], ['goal', 'أهدافي', 'star'], ['calc', 'حاسبة الطلب', 'price']].concat(boss() ? [['store', 'المتجر الإلكتروني', 'globe']] : []);
  // شريط الأقسام: بطاقات مرتبة بمجموعات، كل بطاقة فيها رقم حي صغير
  function navTiles(t) {
    const L = M.list || [], ok = L.filter(o => !off(o)), td = ok.filter(o => o.day === K.today()), mo = ok.filter(o => o.day >= mStart()), sm = a => a.reduce((x, o) => x + +o.amount, 0), fl = L.filter(needs).length, g = boss() ? goalOf() : goalOf(me().id);
    const SUB = { orders: td.length + ' طلب اليوم', today: big(sm(td)) + ' ر.س اليوم', follow: fl ? fl + ' تحتاج متابعة' : 'كل شي تمام', cust: CU.list ? CU.list.length + ' عميل' : 'سجل العملاء', com: big(sm(mo) * rate() / 100) + ' ر.س هالشهر', rep: big(sm(mo)) + ' ر.س هالشهر', goal: g ? Math.min(100, Math.round(sm(mo) * 100 / g)) + '% من الهدف' : 'هدف الشهر', reply: 'رسائل جاهزة', calc: 'احسب وأرسل', store: 'إجمالي المتجر' };
    const G = [['المبيعات', ['orders', 'today', 'follow', 'cust']], ['الأداء', ['rep', 'goal', 'com', 'store']], ['أدوات البيع', ['reply', 'calc']]], T = TABS(), by = Object.fromEntries(T.map(x => [x[0], x]));
    return '<nav class="wxtl">' + G.map(([gl, ks]) => { const it = ks.filter(k => by[k]); return it.length ? '<div class="wxtg"><small>' + gl + '</small><div class="wxtr">' + it.map((k, i) => { const [, l, ic] = by[k]; return '<button class="wxt' + (t === k ? ' on' : '') + (k === 'follow' && fl ? ' hot' : '') + '" data-wtab="' + k + '" style="--i:' + i + '"><span class="wxti">' + icon(ic) + (k === 'follow' && fl ? '<em>' + fl + '</em>' : '') + '</span><span class="wxtt"><b>' + l + '</b><small class="num">' + SUB[k] + '</small></span></button>'; }).join('') + '</div></div>' : ''; }).join('') + '</nav>';
  }
  const tab = () => { const t = ui.waTab || 'orders'; return TABS().some(x => x[0] === t) ? t : 'orders'; };
  const SOLO = { wa_today: 'today', wa_cust: 'cust', wa_rep: 'rep', wa_com: 'com', wa_follow: 'follow', wa_reply: 'reply', wa_goal: 'goal', wa_calc: 'calc' };
  Object.keys(SOLO).forEach(k => { Views[k] = () => { ui.waTab = SOLO[k]; return Views.wa(); }; Views[k + '_bind'] = m => Views.wa_bind(m); });
  const solo = () => !!(me() || {}).wa_only;
  Views.wa = () => {
    if (solo() && App.view === 'wa') ui.waTab = 'orders';
    const t = tab(), nav = navTiles(t);
    const TT = { orders: ['طلباتي', 'كل طلبات الواتساب اللي سجلتها'], today: ['هلا ' + esc(String(me().full_name || '').split(' ')[0]) + ' 👋', 'يومك في مبيعات الواتساب'], cust: ['عملائي', 'كل عميل طلب منك، وكم طلب ومتى آخر مرة'], rep: ['تقاريري', 'مبيعاتك وعملاؤك ومنتجاتك في أي فترة'], com: ['عمولتي', 'كم لك، وكم انصرف، وكم باقي'], follow: ['المتابعة', 'الطلبات اللي تحتاج دفع أو إيصال أو تجهيز'], reply: ['الردود الجاهزة', 'رسائل جاهزة للعملاء، بضغطة تنسخها أو ترسلها واتساب'], goal: ['أهدافي', 'وين وصلت من هدف الشهر وكم باقي لك'], calc: ['حاسبة الطلب', 'احسب الطلب والخصم والشحن والتقسيط وأرسله للعميل'] }[t] || [];
    const head = K.head(solo() ? TT[0] : 'مبيعات الواتساب', solo() ? TT[1] : boss() ? 'طلبات فريق الواتساب وعمولاتهم' : 'طلباتك وترتيبك بين الفريق',
      (can('admin') ? '<button class="btn" id="waOld">' + icon('up') + 'البرنامج القديم</button>' : '') + (t === 'orders' ? '<button class="btn" id="waX">' + icon('down') + 'تصدير إكسل</button>' : '') + (can('admin') ? '<button class="btn" id="waCfg" title="النسبة والهدف">' + icon('settings') + 'النسبة والهدف</button>' : '') + (t === 'today' ? '<button class="wxhb" id="waBell" aria-label="الإشعارات">' + icon('bell') + ((M.list || []).filter(needs).length ? '<em>' + (M.list || []).filter(needs).length + '</em>' : '') + '</button><button class="wxhb wxme" id="waMe" aria-label="ملفي">' + K.avatar(me()) + '</button>' : '<button class="btn pri" id="waAdd">' + icon('plus') + 'طلب جديد</button>'));
    const ak = App.view + '|' + t, an = ak !== lastAK; lastAK = ak;
    return head + '<div class="wxth' + (an ? ' wdanim' : '') + '">' + (solo() ? '' : nav) + (t === 'today' ? todayV() : t === 'cust' ? custView() : t === 'com' ? comView() : t === 'store' ? storeView() : t === 'rep' ? repV() : t === 'follow' ? followV() : t === 'reply' ? replyV() : t === 'goal' ? goalV() : t === 'calc' ? calcV() : ordersV()) + '</div>';
  };
  function ordersView() {
    const p = per(), key = p.from + '|' + p.to + '|' + ((me() || {}).id || '');
    if (C.key !== key) { C.list = null; load(); }
    const head = '';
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
    const table = rows.length ? '<div class="tbl"><table class="wxtb wxot"><thead><tr><th>رقم الطلب</th><th>العميل</th><th>الجوال</th><th>المنتج</th><th>التاريخ</th><th>المبلغ</th><th>البائع</th><th>الحالة</th><th>الدفع</th></tr></thead><tbody>' + rows.map(row).join('') + '</tbody></table></div>'
      : '<div class="empty">' + (L.length ? 'ما فيه طلب يطابق البحث' : 'ما فيه طلبات في هالفترة') + '</div>';
    const pager = pages > 1 ? '<div class="row between wxpg"><span class="mute small">' + n(pg * PER + 1) + ' إلى ' + n(Math.min(F.length, pg * PER + PER)) + ' من ' + n(F.length) + '</span><span class="row"><button class="btn sm" data-wp="' + (pg - 1) + '"' + (pg ? '' : ' disabled') + '>السابق</button><span class="num">' + (pg + 1) + ' / ' + pages + '</span><button class="btn sm" data-wp="' + (pg + 1) + '"' + (pg < pages - 1 ? '' : ' disabled') + '>التالي</button></span></div>' : '';
    return head + pc + tiles + goalCard(L, p) + '<div class="wxg">' + team + '<section class="card wxo"><h3>' + icon('invoices') + 'الطلبات <small class="mute">' + n(F.length) + ' طلب · ' + n(big(F.filter(o => !off(o)).reduce((a, o) => a + +o.amount, 0))) + ' ر.س</small></h3>' + filters + table + pager + '</section></div>';
  };

  Views.wa_bind = m => {
    try { sideCard(); } catch (e) { /* */ }
    const a = $('#waAdd', m); if (a) a.onclick = () => edit(null);
    const bl = $('#waBell', m); if (bl) bl.onclick = bellSheet;
    const mm = $('#waMe', m); if (mm) mm.onclick = meSheet;
    $$('[data-wtab]', m).forEach(b => b.onclick = () => { ui.waTab = b.dataset.wtab; if (ui.waTab === 'today') M.key = ''; if (ui.waTab === 'cust') loadCU(true); if (ui.waTab === 'com') loadCO(true); K.render(); });
    ['#waCfg', '#waCfg2'].forEach(id => { const c = $(id, m); if (c) c.onclick = () => { if (!CO.data) loadCO(); cfgDialog(); }; });
    const cq = $('#waCQ', m); if (cq) cq.oninput = () => { ui.waCQ = cq.value; ui.waCN = 0; clearTimeout(cq._t); cq._t = setTimeout(() => { redraw(); const z = $('#waCQ'); if (z) { z.focus(); z.setSelectionRange(z.value.length, z.value.length); } }, 250); };
    const cs = $('#waCS', m); if (cs) cs.onchange = () => { ui.waCS = cs.value; redraw(); };
    $$('[data-wcf]', m).forEach(b => b.onclick = () => { ui.waCF = b.dataset.wcf; ui.waCN = 0; redraw(); });
    $$('[data-wcn]', m).forEach(b => b.onclick = () => { ui.waCN = +b.dataset.wcn; redraw(); });
    $$('[data-wc]', m).forEach(r => r.onclick = e => { if (e.target.closest('a')) return; custOpen(r.dataset.wc); });
    $$('[data-wcm]', m).forEach(b => b.onclick = () => { ui.waCO = ui.waCO === b.dataset.wcm ? '' : b.dataset.wcm; redraw(); });
    $$('[data-wpay]', m).forEach(b => b.onclick = () => payDialog(b.dataset.wpay));
    $$('[data-wpd]', m).forEach(b => b.onclick = async () => { if (!confirm('إلغاء هذا الصرف؟ المبلغ يرجع مستحق للبائع')) return; try { await run('wa_payout_del', b.dataset.wpd); toast('انلغى الصرف'); loadCO(true); } catch (e) { /* */ } });
    const im = $('#waImp', m); if (im) im.onclick = importDialog;
    const imr = $('#waImpR', m); if (imr) imr.onclick = receiptsDialog;
    const wo = $('#waOld', m); if (wo) wo.onclick = () => { const d = modal('<div class="wxsh"><header><b>' + icon('up') + 'البرنامج القديم</b><button class="wxrvb" data-close aria-label="إغلاق">' + icon('close') + '</button></header><nav class="wxmen"><button data-o="1">' + icon('invoices') + '<span>استيراد الطلبات من ملف الإكسل</span></button><button data-o="2">' + icon('camera') + '<span>استيراد الإيصالات من النسخة الشاملة</span></button></nav></div>', { noFocus: true }); d.el.classList.add('wxshm'); $$('[data-o]', d.el).forEach(b => b.onclick = () => { d.close(); (b.dataset.o === '1' ? importDialog : receiptsDialog)(); }); };
    const rx = $('#waRX', m); if (rx) rx.onclick = () => exportCsv(RP.cur, perR());
    const tb_ = tab();
    if (tb_ === 'rep') repB(m);
    if (tb_ === 'orders') { bindPeriod(m, 'o', np => { ui.waP = np; ui.waN = 0; redraw(); }); bindDash(m, 'o' + C.key); $$('[data-sl]', m).forEach(b => b.onclick = () => { if (!boss() || !b.dataset.sl) return; ui.waS = ui.waS === b.dataset.sl ? '' : b.dataset.sl; ui.waN = 0; redraw(); }); }
    if (tb_ === 'today') { bindDash(m, 't' + M.key); const a2 = $('#waAdd2', m); if (a2) a2.onclick = () => edit(null); }
    if (tb_ === 'follow' || tb_ === 'goal') bindDash(m, tb_ + M.key);
    if (tb_ === 'reply') replyB(m);
    if (tb_ === 'calc') calcB(m);
    if (tb_ === 'store') { bindPeriod(m, 's', np => { ui.waSP = np; redraw(); }); $$('[data-sf]', m).forEach(b => b.onclick = () => { ui.waSF = b.dataset.sf; redraw(); }); $$('[data-zcx]', m).forEach(b => b.onclick = async () => { const c = b.dataset.zcx; if (!confirm('تلغي طلب زد #' + c + '؟\nسوّه بس إذا الطلب ملغي في زد. ما ينحسب بعدها ويرجع المخزون اللي انخصم.')) return; try { await run('zid_cancel', c); toast('انلغى طلب #' + c + ' وما عاد ينحسب'); K.storeReload(); } catch (e) { toast(e.userMessage || e.message, 'bad'); } }); }
    const rp = $('#waRP', m); if (rp) rp.onclick = () => window.print();
    $$('[data-sdm]', m).forEach(b => b.onclick = () => storeDayDialog(b.dataset.sdm));
    const x = $('#waX', m); if (x) x.onclick = () => exportCsv();
    const q = $('#waQ', m); if (q) q.oninput = () => { ui.waQ = q.value; ui.waN = 0; clearTimeout(q._t); q._t = setTimeout(() => { redraw(); const z = $('#waQ'); if (z) { z.focus(); z.setSelectionRange(z.value.length, z.value.length); } }, 250); };
    const s = $('#waS', m); if (s) s.onchange = () => { ui.waS = s.value; ui.waN = 0; redraw(); };
    const pm = $('#waM', m); if (pm) pm.onchange = () => { ui.waM = pm.value; ui.waN = 0; redraw(); };
    $$('[data-wt]', m).forEach(b => b.onclick = () => { ui.waT = b.dataset.wt; ui.waN = 0; redraw(); });
    $$('[data-wp]', m).forEach(b => b.onclick = () => { ui.waN = +b.dataset.wp; redraw(); });
    { const orb = $('#waOR', m); if (orb) orb.onclick = async () => { orb.disabled = true; try { await ordersReport(per()); } catch (e) { console.error(e); toast(e.userMessage || 'تعذر تجهيز التقرير', true); } orb.disabled = false; }; }
    $$('[data-wo]', m).forEach(r => r.onclick = e => { if (e.target.closest('a')) return; edit((C.list || []).concat(M.list || []).find(o => o.id === r.dataset.wo)); });
  };

  // ---------- الهدف الشهري ----------
  const opt = () => ((st().settings || {}).options || {});
  const goalOf = id => { const o = opt(); if (!id) return +o.wa_target || 0; return +((o.wa_goals || {})[id]) || 0; };
  const mStart = () => K.today().slice(0, 8) + '01';
  const daysLeft = () => { const t = new Date(), e = new Date(t.getFullYear(), t.getMonth() + 1, 0); return e.getDate() - t.getDate() + 1; };
  function goalBar(done, goal, label) {
    const pc = goal ? Math.min(100, done * 100 / goal) : 0, left = Math.max(0, goal - done), dl = daysLeft();
    return '<div class="wxgo"><div class="wxgoh"><b>' + label + '</b><span class="num">' + big(done) + ' / ' + big(goal) + ' ر.س</span></div><div class="wxgob"><i style="width:' + pc + '%"></i></div>' +
      '<div class="wxgof"><span class="num">' + Math.floor(pc) + '%</span><span>' + (left ? 'باقي ' + n(big(left)) + ' ر.س · تحتاج ' + n(big(left / dl)) + ' ر.س يومياً لآخر الشهر' : 'تحقق الهدف 🎉') + '</span></div></div>';
  }
  function goalCard(L, p) {
    if (p.key !== 'month') return '';
    const ok = L.filter(o => !off(o)), sum = a => a.reduce((x, o) => x + +o.amount, 0);
    if (boss()) {
      const g = goalOf(); if (!g) return can('admin') ? '<button class="wxgo0" id="waCfg2">' + icon('star') + 'حدد هدف الشهر لفريق الواتساب عشان يطلع لك وين وصلتوا</button>' : '';
      return '<section class="card wxgc">' + goalBar(sum(ok), g, 'هدف الفريق هالشهر') + '</section>';
    }
    const g = goalOf(me().id) ; return g ? '<section class="card wxgc">' + goalBar(sum(ok), g, 'هدفك هالشهر') + '</section>' : '';
  }

  // ---------- متابعتي اليوم ----------
  let lastAK = '';
  const M = { key: '', list: null, err: '' };
  async function loadM() {
    const k = mStart() + '|' + K.today() + '|' + me().id; if (M.busy || M.key === k && M.list) return; M.busy = true;
    const from = new Date(); from.setDate(from.getDate() - 45); const f = K.localDay ? K.localDay(from) : from.toISOString().slice(0, 10);
    try { M.list = await ask('wa_list', f < mStart() ? f : mStart(), K.today()); M.key = k; M.err = ''; } catch (e) { M.err = e.userMessage || e.message; } finally { M.busy = false; }
    if (onWa()) redraw();
  }
  const needs = o => !off(o) && (['new', 'processing', 'unknown'].includes(o.status) || ['unpaid', 'partial'].includes(o.pay_status) || (o.pay_method === 'transfer' && !o.has_receipt));
  const why = o => [['new', 'processing'].includes(o.status) ? ST[o.status] : o.status === 'unknown' ? 'الحالة غير موضحة' : '', o.pay_status === 'unpaid' ? 'ما انْدفع' : o.pay_status === 'partial' ? 'دفع جزئي' : '', o.pay_method === 'transfer' && !o.has_receipt ? 'بدون إيصال' : ''].filter(Boolean);
  function todayView() {
    if (!M.list) { loadM(); return M.err ? '<div class="card bad">' + esc(M.err) + '</div>' : '<div class="card"><div class="empty">جاري التحميل…</div></div>'; }
    const d0 = K.today(), y = new Date(); y.setDate(y.getDate() - 1); const d1 = K.localDay ? K.localDay(y) : y.toISOString().slice(0, 10);
    const ok = M.list.filter(o => !off(o)), on = d => ok.filter(o => o.day === d), sum = a => a.reduce((x, o) => x + +o.amount, 0);
    const T = on(d0), Y = on(d1), mon = ok.filter(o => o.day >= mStart()), st0 = sum(T), sy = sum(Y), dlt = sy ? Math.round((st0 - sy) * 100 / sy) : null;
    const g = boss() ? goalOf() : goalOf(me().id);
    const hero = '<section class="wxtd"><div class="wxtdh"><small>' + (boss() ? 'مبيعات الفريق اليوم' : 'مبيعاتك اليوم') + '</small><b class="num">' + big(st0) + ' <i>ر.س</i></b>' +
      '<em>' + n(T.length) + ' طلب · عمولة ' + n(money(st0 * rate() / 100)) + ' ر.س' + (dlt != null ? ' · <span class="' + (dlt >= 0 ? 'up' : 'dn') + '">' + (dlt >= 0 ? '▲ ' : '▼ ') + n(Math.abs(dlt)) + '% عن أمس</span>' : '') + '</em></div>' +
      '<div class="wxtdm"><small>هالشهر</small><b class="num">' + big(sum(mon)) + ' <i>ر.س</i></b><em>' + n(mon.length) + ' طلب · عمولة ' + n(money(sum(mon) * rate() / 100)) + '</em></div>' +
      (g ? '<div class="wxtdg">' + goalBar(sum(mon), g, boss() ? 'هدف الفريق' : 'هدفك') + '</div>' : '') + '</section>';
    const F = M.list.filter(needs);
    const item = o => '<li data-wo="' + o.id + '"><span class="wxfn"><b>' + esc(o.customer_name || o.phone || o.no) + '</b><small class="num">' + esc(o.no) + ' · ' + esc(o.day) + (boss() ? ' · ' + esc(who(o)) : '') + '</small></span><span class="wxft">' + why(o).map(w => '<i>' + w + '</i>').join('') + '</span><b class="num">' + money(o.amount) + '</b>' + (waLink(o.phone) ? '<a class="wxwa" href="' + waLink(o.phone) + '" target="_blank" rel="noopener" title="واتساب">' + icon('wa') + '</a>' : '') + '</li>';
    const follow = '<section class="card wxfl"><h3>' + icon('bell') + 'يحتاج متابعة <small class="mute">' + n(F.length) + ' طلب من آخر 45 يوم</small></h3>' + (F.length ? '<ul>' + F.slice(0, 40).map(item).join('') + '</ul>' : '<div class="empty">كل الطلبات مكتملة ومدفوعة وفيها إيصال 👌</div>') + '</section>';
    const list = '<section class="card wxfl"><h3>' + icon('invoices') + 'طلبات اليوم <small class="mute">' + n(T.length) + '</small></h3>' + (T.length ? '<ul>' + T.map(o => item(o).replace('<span class="wxft">' + why(o).map(w => '<i>' + w + '</i>').join('') + '</span>', '<span class="wxft"><i class="g">' + (o.items ? esc(o.items).slice(0, 40) : PM[o.pay_method] || '') + '</i></span>')).join('') + '</ul>' : '<div class="empty">ما سجلت طلب اليوم للحين. اضغط «طلب جديد» أول ما يتأكد طلب</div>') + '</section>';
    return hero + '<div class="wxg2">' + follow + list + '</div>';
  }

  // ---------- ملفات العملاء ----------
  const CU = { list: null, err: '' };
  async function loadCU(force) { if (CU.busy || (CU.list && !force)) return; CU.busy = true; try { CU.list = await ask('wa_customers'); CU.err = ''; } catch (e) { CU.err = e.userMessage || e.message; } finally { CU.busy = false; } if (onWa()) redraw(); }
  function custView() {
    if (!CU.list) { loadCU(); return CU.err ? '<div class="card bad">' + esc(CU.err) + '</div>' : '<div class="card"><div class="empty">جاري التحميل…</div></div>'; }
    const q = (ui.waCQ || '').trim().toLowerCase(), so = ui.waCS || 'total', old = d => d && (Date.now() - new Date(d)) / 864e5 > 60;
    let L = CU.list.filter(c => !q || [c.name, c.phone].some(v => String(v || '').toLowerCase().includes(q)));
    const tf = ui.waCF || ''; if (tf === 'rep') L = L.filter(c => c.orders >= 2); else if (tf === 'gone') L = L.filter(c => c.orders >= 2 && old(c.last)); else if (tf === 'one') L = L.filter(c => c.orders === 1);
    L = L.slice().sort((a, b) => so === 'last' ? (b.last > a.last ? 1 : -1) : so === 'orders' ? b.orders - a.orders : b.total - a.total);
    const all = CU.list, rep = all.filter(c => c.orders >= 2).length, tot = all.reduce((a, c) => a + +c.total, 0);
    const PER = 30, pages = Math.max(1, Math.ceil(L.length / PER)), pg = Math.min(ui.waCN || 0, pages - 1), rows = L.slice(pg * PER, pg * PER + PER);
    const tiles = '<section class="wxs wxs3"><div class="wxk"><span class="wxki">' + icon('customers') + '</span><small>العملاء</small><b class="num">' + big(all.length) + '</b><em>من كل الطلبات المسجلة</em></div>' +
      '<div class="wxk"><span class="wxki">' + icon('star') + '</span><small>رجعوا وطلبوا مرة ثانية</small><b class="num">' + big(rep) + '</b><em>' + n(all.length ? Math.round(rep * 100 / all.length) : 0) + '% من العملاء</em></div>' +
      '<div class="wxk"><span class="wxki">' + icon('cash') + '</span><small>متوسط مشتريات العميل</small><b class="num">' + big(all.length ? tot / all.length : 0) + ' <i>ر.س</i></b><em>' + n(big(tot)) + ' ر.س الإجمالي</em></div></section>';
    const chips = [['', 'الكل'], ['rep', 'متكررين'], ['gone', 'متكررين وغابوا 60 يوم'], ['one', 'طلب واحد']];
    const bar = '<div class="wxf"><label class="wxq">' + icon('search') + '<input id="waCQ" placeholder="ابحث باسم العميل أو جواله" value="' + esc(ui.waCQ || '') + '" autocomplete="off"></label><select id="waCS">' + [['total', 'الأعلى شراء'], ['orders', 'الأكثر طلبات'], ['last', 'آخر طلب']].map(([k, l]) => '<option value="' + k + '"' + (so === k ? ' selected' : '') + '>' + l + '</option>').join('') + '</select></div>' +
      '<div class="chips wxtabs">' + chips.map(([k, l]) => '<button class="chip' + (tf === k ? ' on' : '') + '" data-wcf="' + k + '">' + l + '</button>').join('') + '</div>';
    const row = c => '<tr data-wc="' + esc(c.k) + '"><td><span class="wxcn">' + K.avatar({ full_name: c.name || '؟' }) + '<b>' + esc(c.name || 'بدون اسم') + '</b>' + (c.orders >= 3 ? '<i class="wxvip">مميز</i>' : '') + '</span></td><td class="num" dir="ltr">' + esc(c.phone || '') + (waLink(c.phone) ? ' <a class="wxwa" href="' + waLink(c.phone) + '" target="_blank" rel="noopener" title="واتساب">' + icon('wa') + '</a>' : '') + '</td><td class="num">' + c.orders + (c.off ? '<small class="mute"> +' + c.off + ' ملغي</small>' : '') + '</td><td class="num"><b>' + money(c.total) + '</b></td><td class="num' + (old(c.last) ? ' mute' : '') + '">' + esc(c.last || '') + '</td>' + (boss() ? '<td>' + esc((c.sellers || []).join('، ')) + '</td>' : '') + '</tr>';
    const table = rows.length ? '<div class="tbl"><table class="wxtb wxct"><thead><tr><th>العميل</th><th>الجوال</th><th>الطلبات</th><th>المجموع</th><th>آخر طلب</th>' + (boss() ? '<th>البائع</th>' : '') + '</tr></thead><tbody>' + rows.map(row).join('') + '</tbody></table></div>' : '<div class="empty">' + (all.length ? 'ما فيه عميل يطابق البحث' : 'لسا ما فيه عملاء. أول ما تسجل طلبات يطلعون هنا') + '</div>';
    const pager = pages > 1 ? '<div class="row between wxpg"><span class="mute small">' + n(L.length) + ' عميل</span><span class="row"><button class="btn sm" data-wcn="' + (pg - 1) + '"' + (pg ? '' : ' disabled') + '>السابق</button><span class="num">' + (pg + 1) + ' / ' + pages + '</span><button class="btn sm" data-wcn="' + (pg + 1) + '"' + (pg < pages - 1 ? '' : ' disabled') + '>التالي</button></span></div>' : '';
    return tiles + '<section class="card wxo">' + bar + table + pager + '</section>';
  }
  async function custOpen(k) {
    const c = (CU.list || []).find(x => x.k === k) || {}; const d = modal('<div class="row between"><h2>' + esc(c.name || 'العميل') + '</h2><button class="btn sm ghost" data-close>إغلاق</button></div><div id="wcb"><div class="empty">جاري التحميل…</div></div>', { wide: true });
    let L = []; try { L = await ask('wa_customer_orders', k); } catch (e) { $('#wcb', d.el).innerHTML = '<div class="bad">' + esc(e.userMessage || e.message) + '</div>'; return; }
    const ok = L.filter(o => !off(o)), tot = ok.reduce((a, o) => a + +o.amount, 0), w = waLink(c.phone), items = {}; ok.forEach(o => { const t = String(o.items || '').trim(); if (t) items[t] = (items[t] || 0) + 1; });
    const fav = Object.entries(items).sort((a, b) => b[1] - a[1]).slice(0, 4);
    $('#wcb', d.el).innerHTML = '<div class="wxcp"><div><small>الطلبات</small><b class="num">' + ok.length + '</b></div><div><small>المجموع</small><b class="num">' + money(tot) + '</b></div><div><small>متوسط الطلب</small><b class="num">' + money(ok.length ? tot / ok.length : 0) + '</b></div><div><small>أول طلب</small><b class="num">' + esc(c.first || '') + '</b></div></div>' +
      '<div class="row"><span class="num" dir="ltr">' + esc(c.phone || '') + '</span>' + (c.country && c.country !== 'السعودية' ? '<span class="chip">' + esc(c.country) + '</span>' : '') + (w ? '<a class="btn sm" href="' + w + '" target="_blank" rel="noopener">' + icon('wa') + 'كلّمه واتساب</a>' : '') + '<button class="btn sm pri" id="wcN">' + icon('plus') + 'طلب جديد له</button></div>' +
      (fav.length ? '<p class="small"><b>يطلب عادة:</b> ' + fav.map(([t, c2]) => esc(t) + (c2 > 1 ? ' <span class="mute num">×' + c2 + '</span>' : '')).join('، ') + '</p>' : '') +
      '<div class="tbl"><table class="wxtb"><thead><tr><th>رقم الطلب</th><th>التاريخ</th><th>المنتج</th><th>المبلغ</th><th>البائع</th><th>الحالة</th></tr></thead><tbody>' + L.map(o => '<tr class="' + (off(o) ? 'wxoff' : '') + '" data-wo2="' + o.id + '"><td class="num">' + esc(o.no) + '</td><td class="num">' + esc(o.day) + '</td><td>' + esc(o.items || '') + '</td><td class="num"><b>' + money(o.amount) + '</b></td><td>' + esc(who(o)) + '</td><td><span class="wxst s-' + o.status + '">' + ST[o.status] + '</span></td></tr>').join('') + '</tbody></table></div>';
    $('#wcN', d.el).onclick = () => { d.close(); edit(null, { customer_name: c.name, phone: c.phone, country: c.country }); };
    $$('[data-wo2]', d.el).forEach(r => r.onclick = () => { const o = L.find(x => x.id === r.dataset.wo2); d.close(); edit(o); });
  }

  // ---------- العمولات وصرفها ----------
  const CO = { data: null, err: '' };
  async function loadCO(force) { if (CO.busy || (CO.data && !force)) return; CO.busy = true; try { CO.data = await ask('wa_commissions'); CO.err = ''; } catch (e) { CO.err = e.userMessage || e.message; } finally { CO.busy = false; } if (onWa()) redraw(); }
  const MN = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'], mname = m => MN[+m.slice(5, 7) - 1] + ' ' + m.slice(0, 4);
  function comView() {
    if (!CO.data) { loadCO(); return CO.err ? '<div class="card bad">' + esc(CO.err) + '</div>' : '<div class="card"><div class="empty">جاري التحميل…</div></div>'; }
    const D = CO.data, R = rate(), S = (D.sellers || []).map(s => Object.assign({}, s, { earned: Math.round(s.sales * R) / 100 })).map(s => Object.assign(s, { due: Math.round((s.earned - s.paid) * 100) / 100 }));
    const due = S.reduce((a, s) => a + Math.max(0, s.due), 0), paid = S.reduce((a, s) => a + +s.paid, 0), earned = S.reduce((a, s) => a + s.earned, 0);
    const tiles = '<section class="wxs wxs3"><div class="wxk hero"><span class="wxki">' + icon('percent') + '</span><small>' + (boss() ? 'مستحق للفريق ولا انصرف' : 'عمولتك المستحقة') + '</small><b class="num">' + money(due) + ' <i>ر.س</i></b><em>النسبة ' + n(R) + '% من المبيعات بعد المرتجع</em></div>' +
      '<div class="wxk"><span class="wxki">' + icon('cash') + '</span><small>انصرف</small><b class="num">' + money(paid) + ' <i>ر.س</i></b><em>' + n((D.payouts || []).length) + ' صرفية</em></div>' +
      '<div class="wxk"><span class="wxki">' + icon('reports') + '</span><small>العمولة من البداية</small><b class="num">' + money(earned) + ' <i>ر.س</i></b><em>من ' + n(big(S.reduce((a, s) => a + +s.sales, 0))) + ' ر.س مبيعات</em></div></section>';
    const card = s => { const open = ui.waCO === s.seller_id, P = s.paid, months = (s.months || []); let left = P;
      const mrows = months.slice().reverse().map(m => { const c = Math.round(m.sales * R) / 100, p2 = Math.min(c, Math.max(0, left)); left -= p2; return { mon: m.mon, sales: m.sales, c, p: p2 }; }).reverse();
      return '<article class="wxcm' + (s.due > 0.009 ? ' due' : '') + '"><div class="wxcmh">' + K.avatar(st().staff.find(x => x.id === s.seller_id) || { full_name: s.seller }) + '<span><b>' + esc(s.seller) + '</b><small>' + n(s.orders) + ' طلب · ' + n(big(s.sales)) + ' ر.س' + (s.last_paid ? ' · آخر صرف ' + n(s.last_paid) : '') + '</small></span></div>' +
        '<div class="wxcmn"><div><small>العمولة</small><b class="num">' + money(s.earned) + '</b></div><div><small>انصرف</small><b class="num">' + money(s.paid) + '</b></div><div class="d"><small>' + (s.due < 0 ? 'مصروف زيادة' : 'باقي له') + '</small><b class="num">' + money(Math.abs(s.due)) + '</b></div></div>' +
        '<div class="row between"><button class="btn sm ghost" data-wcm="' + s.seller_id + '">' + (open ? 'إخفاء الأشهر' : 'تفاصيل كل شهر') + '</button>' + (boss() ? '<button class="btn sm pri" data-wpay="' + s.seller_id + '">' + icon('cash') + 'صرف' + '</button>' : '') + '</div>' +
        (open ? '<table class="wxmt"><thead><tr><th>الشهر</th><th>المبيعات</th><th>العمولة</th><th>الحالة</th></tr></thead><tbody>' + mrows.map(m => '<tr><td>' + mname(m.mon) + '</td><td class="num">' + big(m.sales) + '</td><td class="num">' + money(m.c) + '</td><td>' + (m.p >= m.c - 0.009 ? '<span class="wxst s-done">انصرفت</span>' : m.p > 0 ? '<span class="wxst s-processing">انصرف ' + money(m.p) + '</span>' : '<span class="wxst">ما انصرفت</span>') + '</td></tr>').join('') + '</tbody></table>' : '') + '</article>'; };
    const P = D.payouts || [], hist = '<section class="card wxo"><h3>' + icon('cash') + 'سجل الصرف <small class="mute">' + n(P.length) + '</small></h3>' + (P.length ? '<div class="tbl"><table class="wxtb"><thead><tr><th>التاريخ</th><th>البائع</th><th>المبلغ</th><th>عن فترة</th><th>الطريقة</th><th>ملاحظة</th><th>سجلها</th>' + (can('admin') ? '<th></th>' : '') + '</tr></thead><tbody>' + P.map(p => '<tr><td class="num">' + esc(p.day) + '</td><td>' + esc(p.seller) + '</td><td class="num"><b>' + money(p.amount) + '</b></td><td class="num small">' + (p.period_from ? esc(p.period_from) + ' ← ' + esc(p.period_to || '') : '—') + '</td><td>' + esc(p.method || '') + '</td><td>' + esc(p.note || '') + '</td><td class="small mute">' + esc(p.by || '') + '</td>' + (can('admin') ? '<td><button class="btn sm ghost danger" data-wpd="' + p.id + '">إلغاء</button></td>' : '') + '</tr>').join('') + '</tbody></table></div>' : '<div class="empty">ما فيه صرف مسجل للحين</div>') + '</section>';
    const un = D.unassigned && +D.unassigned.orders ? '<div class="card wxwarn">' + icon('bell') + '<span>فيه ' + n(D.unassigned.orders) + ' طلب (' + n(big(D.unassigned.sales)) + ' ر.س) ما لها بائع، فما تدخل في العمولات. افتح الطلب واختر البائع.</span></div>' : '';
    return tiles + un + (S.length ? '<div class="wxcms">' + S.map(card).join('') + '</div>' : '<div class="card"><div class="empty">ما فيه مبيعات واتساب مسجلة للحين</div></div>') + hist;
  }
  function payDialog(sid) {
    const s = (CO.data.sellers || []).find(x => x.seller_id === sid); if (!s) return; const due = Math.max(0, Math.round((s.sales * rate() / 100 - s.paid) * 100) / 100);
    const d = modal('<div class="row between"><h2>صرف عمولة ' + esc(s.seller) + '</h2><button class="btn sm ghost" data-close>إغلاق</button></div><p class="mute">الباقي له ' + n(money(due)) + ' ر.س. سجّل اللي صرفته فعلاً.</p>' +
      '<div class="grid g2"><label class="f">المبلغ (ر.س)<input id="pa" inputmode="decimal" dir="ltr" value="' + (due || '') + '"></label><label class="f">تاريخ الصرف<input id="pd" type="date" value="' + K.today() + '" max="' + K.today() + '"></label></div>' +
      '<div class="grid g2"><label class="f">عن فترة من<input id="pf" type="date"></label><label class="f">إلى<input id="pt" type="date"></label></div>' +
      '<div class="grid g2"><label class="f">الطريقة<select id="pm"><option>تحويل</option><option>نقد</option><option>مع الراتب</option></select></label><label class="f">ملاحظة<input id="pn"></label></div><div class="row end"><button class="btn pri" id="pok">' + icon('check') + 'تسجيل الصرف</button></div>');
    const v = id => $('#' + id, d.el).value;
    $('#pok', d.el).onclick = async () => { const a = num(v('pa')); if (!a) return toast('اكتب المبلغ', true); const b = $('#pok', d.el); b.disabled = true;
      try { await run('wa_payout', { seller_id: sid, amount: a, day: v('pd'), period_from: v('pf'), period_to: v('pt'), method: v('pm'), note: v('pn') }); d.close(); toast('انسجل صرف ' + money(a) + ' ر.س لـ' + s.seller); loadCO(true); } catch (e) { b.disabled = false; } };
  }

  // ---------- المتجر الإلكتروني يومياً ----------
  // ---------- المتجر الإلكتروني: طلبات زد مصنفة ----------
  // القاعدة: «رابط دفع» أو «تحويل بنكي» = موظف الواتساب سجّل الطلب في زد (مسجل في الواتساب أصلاً، ما ينحسب)
  // وتمارا، تابي، أبل باي، مدى، فيزا... = العميل طلب من المتجر بنفسه (مبيعات متجر إلكتروني)
  const SD = { key: '', list: null, err: '' };
  const perS = () => ui.waSP || (ui.waSP = K.periodOf('today'));
  async function loadSD(force) { const p = perS(), k = p.from + '|' + p.to; if (SD.busy || (!force && SD.key === k && SD.list)) return; SD.busy = true; try { SD.list = await ask('zid_split', p.from, p.to); SD.key = k; SD.err = ''; } catch (e) { SD.err = e.userMessage || e.message; } finally { SD.busy = false; } if (onWa()) redraw(); }
  document.addEventListener('kiswa:zid', () => K.storeReload());
  K.storeReload = () => { SD.key = ''; if (onWa() && tab() === 'store') loadSD(true); };
  function storeView() {
    const p = perS(), pc = '<div class="wdtop">' + periodBar('s', p) + '</div>';
    if (SD.key !== p.from + '|' + p.to) SD.list = null;
    if (!SD.list) { loadSD(); return pc + (SD.err ? '<div class="card bad">' + esc(SD.err) + '</div>' : '<div class="card"><div class="empty">جاري التحميل…</div></div>'); }
    const L = SD.list, act = L.filter(z => !z.cancelled), st = act.filter(z => z.channel === 'store'), wa = act.filter(z => z.channel === 'wa'), unk = act.filter(z => z.channel === 'unknown'), can = L.filter(z => z.cancelled);
    const sum = a => a.reduce((x, z) => x + (+z.total || 0), 0), stT = sum(st), waT = sum(wa);
    const by = {}; act.forEach(z => { const m = z.method || 'غير معروف', x = by[m] = by[m] || { m, ch: z.channel, n: 0, v: 0 }; x.n++; x.v += +z.total || 0; });
    const rows = Object.values(by).sort((a, b) => (a.ch === 'store' ? 0 : 1) - (b.ch === 'store' ? 0 : 1) || b.v - a.v);
    const tiles = '<section class="wxs"><div class="wxk hero"><span class="wxki">' + icon('globe') + '</span><small>مبيعات المتجر الإلكتروني</small><b class="num">' + big(stT) + ' <i>ر.س</i></b><em>' + n(st.length) + ' طلب طلبه العميل بنفسه</em></div>' +
      '<div class="wxk"><span class="wxki">' + icon('reports') + '</span><small>متوسط طلب المتجر</small><b class="num">' + big(st.length ? stT / st.length : 0) + ' <i>ر.س</i></b><em>' + n(st.filter(z => !z.paid).length) + ' غير مدفوع</em></div>' +
      '<div class="wxk"><span class="wxki">' + icon('wa') + '</span><small>طلبات زد من الواتساب</small><b class="num">' + big(waT) + ' <i>ر.س</i></b><em>' + n(wa.length) + ' طلب · رابط دفع وتحويل، ما تنحسب هنا</em></div>' +
      '<div class="wxk"><span class="wxki">' + icon('invoices') + '</span><small>كل طلبات زد</small><b class="num">' + n(L.length) + '</b><em>' + (can.length ? n(can.length) + ' ملغي · ' : '') + (L.filter(z => z.dup).length ? n(L.filter(z => z.dup).length / 2 | 0 || 1) + ' مكرر محتمل · ' : '') + (unk.length ? n(unk.length) + ' ما انقرى' : 'كلها مقروءة ✓') + '</em></div></section>';
    const methods = '<section class="card wxo"><h3 class="wxst">طرق الدفع</h3><div class="tbl"><table class="wxtb"><thead><tr><th>طريقة الدفع</th><th>التصنيف</th><th>الطلبات</th><th>المبلغ (ر.س)</th></tr></thead><tbody>' +
      (rows.length ? rows.map(r => '<tr><td><b>' + esc(r.m) + '</b></td><td>' + (r.ch === 'store' ? '<span class="wzc st">المتجر · ينحسب</span>' : r.ch === 'wa' ? '<span class="wzc wa">واتساب · ما ينحسب</span>' : '<span class="wzc uk">ما انقرى</span>') + '</td><td>' + n(r.n) + '</td><td><b>' + n(money(r.v)) + '</b></td></tr>').join('') : '<tr><td colspan="4" class="mute">ما فيه طلبات زد في هالفترة</td></tr>') + '</tbody></table></div></section>';
    const tm = t => new Date(t).toLocaleString('ar-SA-u-nu-latn-ca-gregory', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Riyadh' });
    const canCx = K.can('admin') || !!me().wa_only;
    const ord = z => '<article class="wzo ' + (z.cancelled ? 'cx' : z.channel) + '"><span class="wzi">' + (z.channel === 'store' ? 'زد' : z.channel === 'wa' ? icon('wa') : '؟') + '</span><div class="wzt"><b>' + esc(z.customer || 'بدون اسم') + ' <span class="num mute">#' + esc(z.code) + '</span></b><small>' + esc(String(z.items || '').replace(/[،\s]+$/, '').replace(/ (\d+)،\s*/g, ' ×$1، ').replace(/ (\d+)$/, ' ×$1')) + '</small><small class="mute">' + tm(z.at) + '</small></div>' +
      '<div class="wzr"><b class="num">' + (z.total != null ? money(z.total) : '—') + '</b><span class="wzm">' + esc(z.method || '') + (z.paid === false ? ' · غير مدفوع' : '') + '</span>' + (z.cancelled ? '<span class="wzc uk">ملغي · ما ينحسب</span>' : z.channel === 'store' ? '<span class="wzc st">المتجر · ينحسب</span>' : z.channel === 'wa' ? '<span class="wzc wa">واتساب · ما ينحسب</span>' : '<span class="wzc uk">ما انقرى</span>') + (z.status && !z.cancelled ? '<span class="wzs">' + esc(z.status) + '</span>' : '') + '</div>' + (z.dup ? '<div class="wzd">' + icon('bell') + '<span>مكرر محتمل: نفس العميل ونفس المبلغ في طلب #' + esc(z.dup) + '. إذا واحد منهم ملغي في زد ألغه هنا عشان ما ينحسب.</span>' + (canCx ? '<button type="button" class="btn sm" data-zcx="' + esc(z.code) + '">ألغِ #' + esc(z.code) + '</button>' : '') + '</div>' : '') + (canCx && !z.cancelled && !z.dup ? '<button type="button" class="wzx" data-zcx="' + esc(z.code) + '" title="الطلب ملغي في زد">' + icon('close') + '</button>' : '') + '</article>';
    const f = ui.waSF || 'all', FL = [['all', 'كل طلبات زد', L.length], ['store', 'المتجر · تنحسب', st.length], ['wa', 'الواتساب · ما تنحسب', wa.length]];
    const list = (f === 'store' ? st : f === 'wa' ? wa : L);
    const orders = '<section class="card wxo"><div class="wzf">' + FL.map(([k, l, c]) => '<button data-sf="' + k + '"' + (f === k ? ' class="on"' : '') + '>' + l + ' <span class="num">' + c + '</span></button>').join('') + '</div>' + (list.length ? list.map(ord).join('') : '<div class="empty">ما فيه طلبات</div>') + '</section>' +
      '<p class="small mute">القاعدة: «رابط دفع» و«تحويل بنكي» يعني موظف الواتساب سجّل الطلب في زد، وهو مسجل أصلاً في طلبات الواتساب فما ينحسب مرتين. تمارا، تابي، أبل باي، مدى، فيزا وغيرها يعني العميل طلب من المتجر بنفسه، وتنحسب مبيعات متجر إلكتروني. المبلغ هو «المجموع الكلي» شامل الضريبة من إيميل زد. الملغي ما ينحسب أبداً: إذا انلغى طلب في زد اضغط ✕ عليه هنا. والطلب اللي له نفس العميل ونفس المبلغ يطلع عليه «مكرر محتمل».</p>';
    return pc + tiles + methods + orders;
  }

  // ---------- التقارير ----------
  // ---------- التقارير: نطاق التقرير ثم النتائج (بنفس فكرة البرنامج القديم) ----------
  const RP = { key: '', cur: null, prev: null, team: null, sd: [], err: '' };
  const QN = ['الربع الأول · يناير – مارس', 'الربع الثاني · أبريل – يونيو', 'الربع الثالث · يوليو – سبتمبر', 'الربع الرابع · أكتوبر – ديسمبر'];
  const MNm = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
  const P2 = x => String(x).padStart(2, '0'), lastDay = (y, m) => new Date(y, m, 0).getDate();
  const rq = () => { if (!ui.waR) { const t = new Date(); ui.waR = { pk: 'month', type: 'month', y: t.getFullYear(), q: Math.floor(t.getMonth() / 3), m: t.getMonth(), from: '', to: '', scope: boss() ? 'all' : me().id, st: '' }; } return ui.waR; };
  function rangeOf(r) {
    if (r.pk) { const pp = r.pk === 'custom' ? { key: 'custom', from: r.from || K.today(), to: r.to || K.today() } : K.periodOf(r.pk), lb = (PRESET().find(x => x[0] === r.pk) || [])[1]; return Object.assign(pp, { label: lb || (pp.from === pp.to ? longDay(pp.from) : 'من ' + longDay(pp.from) + ' إلى ' + longDay(pp.to)) }); }
    const td = K.today(), y = +r.y;
    if (r.type === 'today') return { key: 'today', from: td, to: td, label: 'اليوم ' + DNm[new Date(td + 'T12:00').getDay()] };
    if (r.type === 'yesterday') { const p = K.periodOf('yesterday'); return Object.assign(p, { label: 'أمس ' + DNm[new Date(p.from + 'T12:00').getDay()] }); }
    if (r.type === '7d') return Object.assign(K.periodOf('7d'), { label: 'آخر 7 أيام' });
    if (r.type === '30d') return Object.assign(K.periodOf('30d'), { label: 'آخر 30 يوم' });
    if (r.type === 'quarter') { const a = r.q * 3 + 1; return { key: 'q', from: y + '-' + P2(a) + '-01', to: y + '-' + P2(a + 2) + '-' + lastDay(y, a + 2), label: QN[r.q].split(' · ')[0] + ' ' + y }; }
    if (r.type === 'month') return { key: 'm', from: y + '-' + P2(+r.m + 1) + '-01', to: y + '-' + P2(+r.m + 1) + '-' + lastDay(y, +r.m + 1), label: MNm[r.m] + ' ' + y };
    if (r.type === 'year') return { key: 'y', from: y + '-01-01', to: y + '-12-31', label: 'سنة ' + y };
    const f = r.from || td, t = r.to || td; return { key: 'c', from: f < t ? f : t, to: f < t ? t : f, label: 'فترة مخصصة' };
  }
  const perR = () => rangeOf(rq());
  const prevOf = p => { const f = new Date(p.from + 'T12:00'), t = new Date(p.to + 'T12:00'), d = Math.round((t - f) / 864e5) + 1, pt = new Date(f); pt.setDate(pt.getDate() - 1); const pf = new Date(pt); pf.setDate(pf.getDate() - d + 1); return { from: K.localDay(pf), to: K.localDay(pt), days: d }; };
  async function loadRP() {
    const p = perR(), k = p.from + '|' + p.to + '|' + me().id; if (RP.busy || RP.key === k && RP.cur) return; RP.busy = true; const q = prevOf(p);
    try { const [a, b, t, s] = await Promise.all([ask('wa_list', p.from, p.to), ask('wa_list', q.from, q.to), ask('wa_team', p.from, p.to), ask('wa_store_days_list', p.from, p.to).catch(() => [])]); RP.cur = a; RP.prev = b; RP.team = t; RP.sd = s; RP.key = k; RP.err = ''; if (!CU.list) loadCU(); if (boss() && !CO.data) loadCO(); }
    catch (e) { RP.err = e.userMessage || e.message; } finally { RP.busy = false; }
    if (onWa()) redraw();
  }
  const delta = (a, b) => { if (!b) return a ? '<span class="wxdl up">جديد</span>' : ''; const d = Math.round((a - b) * 100 / b); return '<span class="wxdl ' + (d >= 0 ? 'up' : 'dn') + '">' + (d >= 0 ? '▲ ' : '▼ ') + n(Math.abs(d)) + '%</span>'; };
  const normItem = t => String(t || '').replace(/[0-9٠-٩]+(\.[0-9]+)?\s*(متر|م|حبه|حبة|طقم|قطعة|قطعه|x|×)?/g, ' ').replace(/[-–،,+/()]/g, ' ').replace(/\s+/g, ' ').trim();
  const sel = (id, opts, cur, lab, dis) => '<label class="wbf"><span>' + lab + '</span><select id="' + id + '"' + (dis ? ' disabled' : '') + '>' + opts.map(([k, l]) => '<option value="' + k + '"' + (String(cur) === String(k) ? ' selected' : '') + '>' + esc(l) + '</option>').join('') + '</select></label>';
  const scopeName = s => s === 'all' ? 'إجمالي الموظفين والمتجر الإلكتروني' : s === 'store' ? 'المتجر الإلكتروني' : K.staffName(s) || 'الموظف';
  const cheer = (name, i, gap) => { const f = String(name || '').split(' ')[0];
    if (i === 0) return ['كفو يا ' + f + '! أنت متصدر المبيعات بهالفترة. شغل يبيّض الوجه، كمّل!', 'بيض الله وجهك يا ' + f + '، الصدارة لك. خلّ هالحماس معك.'][f.length % 2];
    const L = ['يا ' + f + '، الفرصة قدّامك، كمّل شغلك الحلو.', 'شد حيلك يا ' + f + '، كل طلب يقرّبك!', 'يا ' + f + '، خذها خطوة خطوة وبنفس هالهمة.'];
    return 'باقيلك ' + big(gap) + ' ر.س وتعادل اللي قبلك. ' + L[(i + f.length) % 3]; };
  function donut(parts) {
    const tot = parts.reduce((a, p) => a + p[1], 0) || 1, R = 46, C = 2 * Math.PI * R; let off = 0;
    return '<svg viewBox="0 0 120 120" class="wbdn"><circle cx="60" cy="60" r="' + R + '" fill="none" stroke="#efe3dd" stroke-width="16"/>' + parts.map(p => { const l = p[1] / tot * C, s = '<circle cx="60" cy="60" r="' + R + '" fill="none" stroke="' + p[2] + '" stroke-width="16" stroke-dasharray="' + l + ' ' + (C - l) + '" stroke-dashoffset="' + (-off) + '" transform="rotate(-90 60 60)"><title>' + esc(p[0]) + ': ' + p[1] + '</title></circle>'; off += l; return s; }).join('') + '</svg>';
  }
  const DC = ['#8c6d60', '#c9a596', '#5e463c', '#dcc4b8', '#a3877b', '#ead9d1'];
  function repView() {
    const r = rq(), p = perR(), y0 = new Date().getFullYear(), years = [y0 + 1, y0, y0 - 1, y0 - 2].map(v => [v, v]);
    const scopes = boss() ? [['all', 'إجمالي الموظفين والمتجر']].concat([...new Map(((CO.data || {}).sellers || []).map(s => [s.seller_id, s.seller]).concat((RP.team || []).filter(t => t.seller_id).map(t => [t.seller_id, t.seller])))]).concat([['store', 'المتجر الإلكتروني']]) : [[me().id, me().full_name]];
    const scope = boss() ? (scopes.some(s => s[0] === r.scope) ? r.scope : 'all') : me().id;
    const types = [['today', 'اليوم'], ['yesterday', 'أمس'], ['7d', 'آخر 7 أيام'], ['30d', 'آخر 30 يوم'], ['quarter', 'ربع سنوي · 3 أشهر'], ['month', 'شهر محدد'], ['year', 'سنة كاملة'], ['custom', 'فترة مخصصة']];
    const top = '<div class="wbh"><p>كل فترة لها حكاية، وأرقامك توضّحها.</p><div class="wba"><button class="btn" id="waRP">' + icon('print') + 'طباعة</button><button class="btn" id="waRX">' + icon('down') + 'تصدير إكسل</button><button class="btn wbp" id="waRF">' + icon('invoices') + 'تقرير PDF</button></div></div>';
    const form = '<section class="wbc wbform"><div class="wbct"><div><h2>اختَر نطاق التقرير</h2><p>حدّد الفترة' + (boss() ? ' والموظف' : '') + '، ثم اعرض النتائج أو صدّر تقريرك.</p></div><span class="wbtag">ر.س · الريال السعودي</span></div>' +
      '<div class="wbg3">' + sel('wrT', types, r.type, 'الفترة') + sel('wrY', years, r.y, 'السنة', !['quarter', 'month', 'year'].includes(r.type)) + (r.type === 'month' ? sel('wrM', MNm.map((x, i) => [i, x]), r.m, 'الشهر') : sel('wrQ', QN.map((x, i) => [i, x]), r.q, 'الربع', r.type !== 'quarter')) + '</div><hr>' +
      '<div class="wbg3"><label class="wbf"><span>من تاريخ</span><input type="date" id="wrF" value="' + p.from + '"' + (r.type === 'custom' ? '' : ' disabled') + '></label><label class="wbf"><span>إلى تاريخ</span><input type="date" id="wrTo" value="' + p.to + '"' + (r.type === 'custom' ? '' : ' disabled') + '></label>' +
      (boss() ? sel('wrS', scopes, scope, 'الموظف أو قناة المبيعات') : '<label class="wbf"><span>الموظف</span><input value="' + esc(me().full_name) + '" disabled></label>') + '</div>' +
      '<div class="wbg3">' + sel('wrSt', [['', 'كل الحالات']].concat(Object.entries(ST)), r.st, 'حالة الشحن') + '<span></span><button class="btn wbp wbgo" id="wrGo">' + icon('reports') + 'عرض التقرير</button></div></section>';
    if (RP.key !== p.from + '|' + p.to + '|' + me().id) RP.cur = null;
    if (!RP.cur) { loadRP(); return top + form + (RP.err ? '<div class="card bad">' + esc(RP.err) + '</div>' : '<div class="wbc"><div class="empty">جاري تجهيز التقرير…</div></div>'); }
    const store = scope === 'all' || scope === 'store', storeOnly = scope === 'store', SD = RP.sd || [], storeAmt = SD.reduce((a, d) => a + +d.amount, 0);
    const pick = L => L.filter(o => (scope === 'all' || o.seller_id === scope) && (!r.st || o.status === r.st));
    const O = storeOnly ? [] : pick(RP.cur), ok = O.filter(o => !off(o)), pv = storeOnly ? [] : pick(RP.prev).filter(o => !off(o)), sum = a => a.reduce((x, o) => x + +o.amount, 0);
    const waS = sum(ok), tot = waS + (store ? storeAmt : 0), q = prevOf(p);
    const custKey = o => { const d = digits(String(o.phone || '')).replace(/\D/g, '').slice(-9); return d || 'n:' + String(o.customer_name || '').trim().toLowerCase(); };
    const CM = new Map(); ok.forEach(o => { const k = custKey(o), c = CM.get(k) || { name: o.customer_name || o.phone || '—', phone: o.phone, n: 0, a: 0, who: who(o) }; c.n++; c.a += +o.amount; CM.set(k, c); });
    const range = '<span class="wbrng">' + icon('cal') + '<b>' + esc(p.label) + '</b> ' + (p.from === p.to ? longDay(p.from) : longDay(p.from) + ' إلى ' + longDay(p.to)) + '</span>';
    const res = '<section class="wbc wbres"><div><small>نتائج التقرير المعروضة</small><h2>' + (scope === 'all' ? 'إجمالي المبيعات · الموظفون والمتجر الإلكتروني' : esc(scopeName(scope))) + '</h2>' + range + '<div class="wbchips"><span>' + (r.st ? ST[r.st] : 'كل حالات الشحن') + '</span><span>' + (storeOnly ? 'إجماليات يومية دون تفاصيل العملاء' : n(CM.size) + ' عميل') + '</span></div></div><button class="btn" id="waRF2">' + icon('invoices') + 'تقرير PDF</button></section>';
    const stc = store ? '<section class="wbc wbstore"><div><small>' + (storeOnly ? 'إجمالي يومي مستقل' : 'ضمن إجمالي التقرير') + '</small><h2>مبيعات المتجر الإلكتروني</h2><p>قناة مستقلة عن الموظفين. ما تنحسب عليها نسبة أو عمولة لأي موظف.</p></div><div class="wbsv"><b class="num">' + money(storeAmt) + ' ر.س</b><small>' + n(SD.length) + ' يوم مسجل · دون تفاصيل الطلبات</small>' + (storeOnly ? '' : '<button class="btn sm" id="wrStore">عرض تقرير المتجر فقط</button>') + '</div></section>' : '';
    if (storeOnly) {
      const rows = SD.slice().sort((a, b) => a.day < b.day ? 1 : -1);
      return top + form + res + stc + '<section class="wbc"><div class="wbct"><h2>إجمالي مبيعات المتجر لكل يوم</h2>' + (can('admin', 'accountant', 'branch_manager') ? '<button class="btn sm" data-sdm="' + K.today() + '">' + icon('plus') + 'تسجيل مبيعات اليوم</button>' : '') + '</div>' + (rows.length ? '<div class="tbl"><table class="wxtb"><thead><tr><th>التاريخ</th><th>المبيعات (ر.س)</th><th>ملاحظة</th><th>سجّلها</th></tr></thead><tbody>' + rows.map(d => '<tr data-sdm="' + d.day + '"><td><b>' + DNm[new Date(d.day + 'T12:00').getDay()] + '</b> ' + longDay(d.day) + '</td><td class="num"><b>' + money(d.amount) + '</b></td><td>' + esc(d.note || '') + '</td><td class="small mute">' + esc(d.by || '') + '</td></tr>').join('') + '</tbody></table></div>' : '<div class="empty">ما انسجلت مبيعات للمتجر في هالفترة</div>') + '<p class="small mute">إجماليات بالمبلغ فقط، دون تفاصيل الطلبات أو العملاء، ولا تنحسب عليها عمولة موظف.</p></section>';
    }
    const cnt = s => O.filter(o => o.status === s).length;
    const kpi = (lab, ic, val, sub, hero) => '<div class="wbk' + (hero ? ' hero' : '') + '"><div class="wbkt"><span>' + lab + '</span><i>' + icon(ic) + '</i></div><b class="num">' + val + '</b><small>' + sub + '</small></div>';
    const kpis = '<section class="wbks">' + kpi('إجمالي المبيعات', 'cash', '<em>ر.س</em> ' + money(tot), delta(tot, sum(pv) + (store ? 0 : 0)) + ' خلال الفترة المحددة', 1) + kpi('إجمالي الطلبات', 'invoices', big(O.length), delta(ok.length, pv.length) + ' ' + n(O.length - ok.length) + ' ملغي أو مرتجع') + kpi('تم الشحن', 'check', big(cnt('shipped') + cnt('done')), 'منها ' + n(cnt('done')) + ' مكتمل') + kpi('جاري التنفيذ', 'hist', big(cnt('processing') + cnt('new')), n(cnt('unknown')) + ' غير موضح') + '</section>';
    const jump = '<nav class="wbjump">' + [['wbPay', 'طرق الدفع', 'cash'], ['wbTeam', 'أداء الفريق', 'leaders'], ['wbCust', 'العملاء', 'customers'], ['wbCom', 'العمولة', 'percent'], ['wbDay', 'التفصيل اليومي', 'cal']].map(([k, l, ic]) => '<button data-jmp="' + k + '">' + icon(ic) + l + '</button>').join('') + '</nav>';
    // حركة المبيعات
    const days = []; for (let d = new Date(p.from + 'T12:00'), e = new Date(p.to + 'T12:00'), i = 0; d <= e && i < 400; d.setDate(d.getDate() + 1), i++) days.push(K.localDay(d));
    const byDay = {}; ok.forEach(o => { const x = byDay[o.day] = byDay[o.day] || { s: 0, n: 0, paid: 0, ship: 0 }; x.s += +o.amount; x.n++; if (o.pay_status === 'paid') x.paid += +o.amount; if (o.status === 'shipped' || o.status === 'done') x.ship++; });
    const sdm = new Map(SD.map(d => [d.day, +d.amount])), mode = ui.waCM || 's', val = d => mode === 'n' ? ((byDay[d] || {}).n || 0) : ((byDay[d] || {}).s || 0) + (store ? sdm.get(d) || 0 : 0);
    const bucket = days.length > 62 ? 7 : 1, B = []; for (let i = 0; i < days.length; i += bucket) { const g = days.slice(i, i + bucket); B.push({ d: g[0], e: g[g.length - 1], v: g.reduce((a, d) => a + val(d), 0) }); }
    const mx = Math.max(1, ...B.map(b => b.v)), nice = (() => { const e = Math.pow(10, Math.floor(Math.log10(mx))), f = mx / e; return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * e; })(), W = 760, H = 200, bw = W / B.length, sh = v => v >= 1000 ? Math.round(v / 1000) + 'k' : Math.round(v);
    const pts = B.map((b, i) => [(i + .5) * bw, H - b.v / nice * H]), path = pts.map((q2, i) => (i ? 'L' : 'M') + q2[0].toFixed(1) + ' ' + q2[1].toFixed(1)).join(' ');
    const lbl = d => { const x = new Date(d + 'T12:00'); return x.getDate() + ' ' + MNm[x.getMonth()]; }, step = Math.max(1, Math.ceil(B.length / 7));
    const chart = '<section class="wbc wbchart"><div class="wbct"><div><h2>حركة المبيعات</h2><p>' + esc(p.label) + ' · ' + (mode === 'n' ? 'عدد الطلبات' : 'بالريال السعودي') + (bucket > 1 ? ' · كل أسبوع' : '') + '</p></div><div class="wbseg"><button data-cm="s"' + (mode === 's' ? ' class="on"' : '') + '>المبيعات</button><button data-cm="n"' + (mode === 'n' ? ' class="on"' : '') + '>الطلبات</button></div></div>' +
      '<div class="wbbig"><b class="num">' + (mode === 'n' ? big(O.length) : money(tot)) + '</b><span>' + (mode === 'n' ? 'طلب' : 'ر.س إجمالي المبيعات') + '</span></div>' +
      '<div class="wbplot"><div class="wbyax">' + [1, .75, .5, .25, 0].map(f => '<span>' + sh(nice * f) + '</span>').join('') + '</div><svg viewBox="0 0 ' + W + ' ' + (H + 6) + '" preserveAspectRatio="none"><defs><linearGradient id="wbgr" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#b08b7b" stop-opacity=".35"/><stop offset="1" stop-color="#b08b7b" stop-opacity="0"/></linearGradient></defs>' + [0, .25, .5, .75].map(f => '<line x1="0" x2="' + W + '" y1="' + (H * f) + '" y2="' + (H * f) + '" class="wbgl"/>').join('') +
      '<path d="' + path + ' L' + pts[pts.length - 1][0].toFixed(1) + ' ' + H + ' L' + pts[0][0].toFixed(1) + ' ' + H + ' Z" fill="url(#wbgr)"/><path d="' + path + '" class="wbln"/>' + pts.map((q2, i) => '<g class="wbpt"><rect x="' + (i * bw) + '" y="0" width="' + bw + '" height="' + H + '" fill="transparent"/><circle cx="' + q2[0] + '" cy="' + q2[1] + '" r="4"/><title>' + lbl(B[i].d) + (bucket > 1 ? ' – ' + lbl(B[i].e) : '') + ': ' + (mode === 'n' ? B[i].v + ' طلب' : money(B[i].v) + ' ر.س') + '</title></g>').join('') + '</svg></div>' +
      '<div class="wbxax">' + B.map((b, i) => '<span>' + (i % step === 0 ? lbl(b.d) : '') + '</span>').join('') + '</div></section>';
    // طرق الدفع
    const byPm = {}; ok.forEach(o => { const k = o.pay_method || 'none'; (byPm[k] = byPm[k] || [0, 0])[0] += +o.amount; byPm[k][1]++; });
    const pms = ['transfer', 'tamara', 'tabby', 'applepay', 'mada', 'visa', 'link', 'cash', 'none'].filter(k => byPm[k] || ['transfer', 'tamara', 'tabby', 'applepay', 'mada', 'visa'].includes(k));
    const pay = '<section class="wbc" id="wbPay"><div class="wbct"><div><h2>المبيعات حسب طريقة الدفع</h2><p>عدد الطلبات وإجمالي قيمتها · اضغط طريقة الدفع لعرض طلباتها.</p></div></div><div class="wbpm">' + pms.map(k => '<button data-pm="' + k + '"><strong>' + (PM[k] || 'غير محددة') + '</strong><span>' + n((byPm[k] || [0, 0])[1]) + ' طلب</span><b class="num">' + money((byPm[k] || [0])[0]) + ' ر.س</b></button>').join('') + (store ? '<button class="st" id="wrStore2"><strong>مبيعات المتجر اليومية</strong><span>إجمالي يومي دون توزيع طرق الدفع</span><b class="num">' + money(storeAmt) + ' ر.س</b></button>' : '') + '</div>' + (byPm.none ? '<p class="small mute">الطلبات القديمة اللي ما انسجلت لها طريقة دفع تطلع ضمن «غير محددة».</p>' : '') + '</section>';
    // الفريق
    const T = (RP.team || []).filter(t => !r.st || true), top1 = T[0];
    const honor = T.length ? '<section class="wbc wbhonor" id="wbTeam"><div class="wbct"><div><small>إنجازات تستحق التقدير</small><h2>كل طلب يقرّبك للصدارة</h2><p>الترتيب حسب مبيعات الواتساب المحتسبة في هالفترة.</p></div><span class="wbtag">' + icon('wa') + 'مبيعات الواتساب</span></div><div class="wbhg">' +
      '<div class="wbstar">' + icon('star') + '<small>نجم المبيعات</small>' + K.avatar(st().staff.find(x => x.id === top1.seller_id) || { full_name: top1.seller }) + '<h3>' + esc(top1.seller) + '</h3><b class="num">' + money(top1.sales) + ' ر.س</b><p>' + esc(cheer(top1.seller, 0)) + '</p><span>' + icon('leaders') + 'الأعلى مبيعاً في هالتقرير</span></div>' +
      '<ol class="wbrank">' + T.map((t, i) => '<li class="' + (t.seller_id === me().id ? 'me' : '') + '"><span class="wbrn">' + (i + 1) + '</span><div><strong>' + esc(t.seller) + '</strong><small>' + esc(cheer(t.seller, i, i ? T[i - 1].sales - t.sales : 0)) + '</small><i><u style="width:' + Math.max(2, t.sales * 100 / Math.max(1, top1.sales)) + '%"></u></i></div><b class="num">' + money(t.sales) + '<small> ر.س · ' + t.orders + ' طلب</small></b></li>').join('') + '</ol></div></section>' : '';
    const per = {}; ok.forEach(o => { const k = o.seller_id || o.seller_name || '—', x = per[k] = per[k] || { name: who(o), n: 0, s: 0, paid: 0, ship: 0 }; x.n++; x.s += +o.amount; if (o.pay_status === 'paid') x.paid += +o.amount; if (o.status === 'shipped' || o.status === 'done') x.ship++; });
    const PR = Object.values(per).sort((a, b) => b.s - a.s);
    const perf = PR.length ? '<section class="wbc"><div class="wbct"><div><h2>تفاصيل أداء ' + (boss() ? 'الموظفين' : 'مبيعاتك') + '</h2><p>من نفس نتائج التقرير.</p></div></div><div class="tbl"><table class="wxtb"><thead><tr><th>الموظف</th><th>الطلبات</th><th>المبيعات</th><th>مدفوع بالكامل</th><th>متوسط الطلب (ر.س)</th><th>نسبة الشحن والإكمال</th></tr></thead><tbody>' + PR.map(x => '<tr><td><b>' + esc(x.name) + '</b></td><td class="num">' + x.n + '</td><td class="num"><b>' + money(x.s) + ' ر.س</b></td><td class="num">' + money(x.paid) + ' ر.س</td><td class="num">' + money(x.s / x.n) + '</td><td class="num">' + Math.round(x.ship * 100 / x.n) + '%</td></tr>').join('') + '</tbody></table></div></section>' : '';
    // الدول والحالات
    const ct = {}; ok.forEach(o => { const k = o.country || 'غير محددة'; (ct[k] = ct[k] || [0, 0])[0] += +o.amount; ct[k][1]++; });
    const stc2 = {}; O.forEach(o => { stc2[o.status] = (stc2[o.status] || 0) + 1; }); const SP = Object.entries(stc2).sort((a, b) => b[1] - a[1]).map(([k, v], i) => [ST[k], v, DC[i % DC.length]]);
    const two = '<div class="wbg2"><section class="wbc"><div class="wbct"><div><h2>المبيعات حسب الدولة</h2><p>بعد استبعاد الملغاة والمرتجعة.</p></div></div><ul class="wbctry">' + Object.entries(ct).sort((a, b) => b[1][0] - a[1][0]).map(([k, v]) => '<li><span>' + (k === 'السعودية' ? '🇸🇦' : k === 'غير محددة' ? '🌐' : '🏳️') + '</span><div><b>' + esc(k) + '</b><small>' + v[1] + ' طلب</small></div><strong class="num">' + money(v[0]) + ' ر.س</strong></li>').join('') + '</ul></section>' +
      '<section class="wbc"><div class="wbct"><div><h2>حالات الشحن</h2><p>توزيع الطلبات ضمن نتائج التقرير.</p></div></div><div class="wbdw">' + donut(SP) + '<div class="wbdc"><b class="num">' + big(O.length) + '</b><small>إجمالي الطلبات</small></div><ul>' + SP.map(s => '<li><i style="background:' + s[2] + '"></i>' + s[0] + '<b class="num">' + s[1] + '</b></li>').join('') + '</ul></div></section></div>';
    // العملاء
    const CL = [...CM.values()].sort((a, b) => b.a - a.a);
    const cust = '<section class="wbc" id="wbCust"><details' + (ui.waCO2 ? ' open' : '') + ' id="wbCd"><summary><strong>عملاء الفترة</strong><span>' + n(CL.length) + ' عميل</span></summary><div class="tbl"><table class="wxtb"><thead><tr><th>العميل</th><th>الجوال</th>' + (boss() ? '<th>الموظف</th>' : '') + '<th>الطلبات</th><th>المبلغ (ر.س)</th></tr></thead><tbody>' + CL.slice(0, 300).map(c => '<tr><td><b>' + esc(c.name) + '</b></td><td class="num" dir="ltr">' + esc(c.phone || '') + '</td>' + (boss() ? '<td>' + esc(c.who) + '</td>' : '') + '<td class="num">' + c.n + '</td><td class="num"><b>' + money(c.a) + '</b></td></tr>').join('') + '</tbody></table></div>' + (CL.length > 300 ? '<p class="small mute">يظهر أعلى 300 عميل. الكل في ملف PDF مع التفاصيل.</p>' : '') + '</details></section>';
    // العمولة
    const comRows = PR.map(x => [x.name, x.n, x.s, Math.round(x.s * rate()) / 100]);
    const com = '<section class="wbc wbcom" id="wbCom"><div class="wbct"><div><small>حسبة الفترة المعروضة</small><h2>عمولة المبيعات</h2><p>' + n(rate()) + '% من مبيعات كل موظف، بعد استبعاد المتجر الإلكتروني والملغي والمرتجع.</p></div><span class="wbtag">' + n(rate()) + '% من المبيعات</span></div>' +
      '<div class="wbcm3"><div><small>طلبات داخلة في الحسبة</small><b class="num">' + big(ok.length) + '</b></div><div><small>إجمالي المبيعات</small><b class="num">' + money(waS) + ' ر.س</b></div><div><small>إجمالي العمولة · ' + n(rate()) + '%</small><b class="num">' + money(comRows.reduce((a, x) => a + x[3], 0)) + ' ر.س</b></div></div>' +
      '<div class="tbl"><table class="wxtb"><thead><tr><th>الموظف</th><th>الطلبات</th><th>المبيعات (ر.س)</th><th>النسبة</th><th>العمولة (ر.س)</th></tr></thead><tbody>' + comRows.map(x => '<tr><td><b>' + esc(x[0]) + '</b></td><td class="num">' + x[1] + '</td><td class="num">' + money(x[2]) + '</td><td class="num">' + n(rate()) + '%</td><td class="num"><b>' + money(x[3]) + '</b></td></tr>').join('') + '</tbody></table></div></section>';
    // التقرير اليومي
    const dd = days.filter(d => byDay[d] || (store && sdm.get(d))).reverse();
    const daily = '<section class="wbc" id="wbDay"><div class="wbct"><div><h2>التقرير اليومي</h2><p>تفاصيل كل يوم ضمن الفترة المعروضة.</p></div><span class="wbtag">' + n(dd.length) + ' يوم فيه طلبات</span></div><div class="tbl"><table class="wxtb"><thead><tr><th>اليوم والتاريخ</th><th>عدد الطلبات</th><th>المبيعات (ر.س)</th>' + (store ? '<th>منها المتجر</th>' : '') + '<th>مدفوع بالكامل</th><th>تم الشحن أو الإكمال</th></tr></thead><tbody>' + dd.map(d => { const x = byDay[d] || { s: 0, n: 0, paid: 0, ship: 0 }, s2 = store ? sdm.get(d) || 0 : 0; return '<tr><td><b>' + DNm[new Date(d + 'T12:00').getDay()] + '</b> <span class="mute">' + longDay(d) + '</span></td><td class="num">' + x.n + '</td><td class="num"><b>' + money(x.s + s2) + '</b></td>' + (store ? '<td class="num">' + (s2 ? money(s2) : '—') + '</td>' : '') + '<td class="num">' + money(x.paid) + '</td><td class="num">' + x.ship + '</td></tr>'; }).join('') + '</tbody></table></div></section>';
    return top + form + res + stc + kpis + jump + chart + pay + honor + perf + two + cust + com + daily + '<p class="wbnote">' + icon('check') + 'الإجمالي يستبعد الملغي والمرتجع. المقارنة ▲▼ مع الفترة اللي قبلها بنفس الطول (' + n(q.days) + ' يوم).</p>';
  }
  function repBind(m) {
    const r = rq(), up = (k, v, go) => { r[k] = v; if (go) { RP.key = ''; RP.cur = null; } redraw(); };
    const on = (id, f) => { const e = $('#' + id, m); if (e) e.onchange = () => f(e.value); };
    on('wrT', v => { r.type = v; if (v === 'custom' && !r.from) { const p = perR(); r.from = p.from; r.to = p.to; } RP.cur = null; RP.key = ''; redraw(); });
    on('wrY', v => up('y', +v, 1)); on('wrQ', v => up('q', +v, 1)); on('wrM', v => up('m', +v, 1));
    on('wrF', v => up('from', v)); on('wrTo', v => up('to', v)); on('wrS', v => up('scope', v)); on('wrSt', v => up('st', v));
    const go = $('#wrGo', m); if (go) go.onclick = () => { RP.key = ''; RP.cur = null; redraw(); };
    ['#wrStore', '#wrStore2'].forEach(id => { const b = $(id, m); if (b) b.onclick = () => { r.scope = 'store'; redraw(); }; });
    $$('[data-jmp]', m).forEach(b => b.onclick = () => { const t = $('#' + b.dataset.jmp, m); if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' }); });
    $$('[data-cm]', m).forEach(b => b.onclick = () => { ui.waCM = b.dataset.cm; redraw(); });
    $$('[data-pm]', m).forEach(b => b.onclick = () => { const p = perR(); ui.waP = { key: 'custom', from: p.from, to: p.to }; ui.waM = b.dataset.pm; ui.waN = 0; if (boss() && r.scope !== 'all' && r.scope !== 'store') ui.waS = r.scope; ui.waTab = 'orders'; if (solo()) location.hash = 'wa'; else K.render(); });
    const cd = $('#wbCd', m); if (cd) cd.ontoggle = () => { ui.waCO2 = cd.open; };
    ['#waRF', '#waRF2'].forEach(id => { const b = $(id, m); if (b) b.onclick = async () => { b.disabled = true; try { await openReport(perR(), boss() ? (rq().scope || 'all') : me().id, rq().st); } finally { b.disabled = false; } }; });
  }

  // ---------- تقرير الإدارة (PDF وواتساب) بنفس فكرة البرنامج القديم ----------
  const NN = v => '<span class="n">' + v + '</span>';
  const DNm = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
  const longDay = d => new Date(d + 'T12:00:00').toLocaleDateString('ar-SA-u-ca-gregory-nu-latn', { day: 'numeric', month: 'long', year: 'numeric' });
  const perTitle = p => p.label ? p.label : p.from === p.to ? 'يوم ' + DNm[new Date(p.from + 'T12:00').getDay()] : ({ month: 'هذا الشهر', last: 'الشهر الماضي', '7d': 'آخر 7 أيام', '30d': 'آخر 30 يوم', today: 'اليوم', yesterday: 'أمس' }[p.key] || 'من ' + longDay(p.from) + ' إلى ' + longDay(p.to));
  async function reportData(p, scope, stf) {
    const teamR = !boss() && (scope === 'all' || scope === 'store');
    const [L, SD] = await Promise.all([ask(teamR ? 'wa_team_list' : 'wa_list', p.from, p.to), ask('wa_store_days_list', p.from, p.to).catch(() => [])]);
    if (boss() && !CO.data) await loadCO();
    const so = scope === 'store', all = scope === 'all' || so, mine = !boss() && !all, sid = all ? null : mine ? me().id : scope;
    const O = so ? [] : L.filter(o => (all || o.seller_id === sid) && (!stf || o.status === stf)), ok = O.filter(o => !off(o)), store = all ? SD.reduce((a, d) => a + +d.amount, 0) : 0;
    const by = {}; ok.forEach(o => { const k = o.pay_method || 'none'; (by[k] = by[k] || [0, 0])[0] += +o.amount; by[k][1]++; });
    let people = []; if (all) { const ids = new Set(((CO.data || {}).sellers || []).map(s => s.seller_id)); st().staff.filter(s => s.active !== false && s.wa_only).forEach(s => ids.add(s.id)); ok.forEach(o => o.seller_id && ids.add(o.seller_id)); people = [...ids].map(id => { const m = ok.filter(o => o.seller_id === id); return { name: K.staffName(id) || (m[0] && m[0].seller_name) || '—', n: m.length, s: m.reduce((a, o) => a + +o.amount, 0) }; }).sort((a, b) => b.s - a.s); }
    const cust = new Map(); O.forEach(o => { const k = (digits(String(o.phone || '')).replace(/\D/g, '').slice(-9)) || 'n:' + (o.customer_name || ''); const x = cust.get(k) || { name: o.customer_name || o.phone || '—', who: who(o), pm: new Set(), n: 0, a: 0, st: new Set() }; x.n++; if (!off(o)) x.a += +o.amount; x.pm.add(PM[o.pay_method] || 'غير محددة'); if (off(o)) x.st.add(ST[o.status]); cust.set(k, x); });
    const days = {}; ok.forEach(o => { (days[o.day] = days[o.day] || [0, 0])[0] += +o.amount; days[o.day][1]++; }); SD.forEach(d => { (days[d.day] = days[d.day] || [0, 0]); days[d.day][2] = +d.amount; });
    return { p, all, so, name: so ? 'المتجر الإلكتروني' : all ? 'إجمالي الموظفين والمتجر الإلكتروني' : K.staffName(sid), O, ok, wa: ok.reduce((a, o) => a + +o.amount, 0), store, storeDays: SD.length, by, people, cust: [...cust.values()].sort((a, b) => a.name.localeCompare(b.name, 'ar')), days,
      offN: O.filter(o => o.status === 'cancelled').length, retN: O.filter(o => o.status === 'returned').length };
  }
  function reportBlocks(R) {
    const tot = R.wa + R.store, p = R.p;
    const pay = ['transfer', 'tamara', 'tabby', 'applepay', 'mada', 'visa', 'link', 'cash', 'none'].filter(k => R.by[k] || ['transfer', 'tamara', 'tabby'].includes(k));
    const one = p.from === p.to, yr = p.to.slice(0, 4), wd = d => { const n = DNm[new Date(d + 'T12:00').getDay()]; return /^(الأحد|الاثنين|الثلاثاء|الأربعاء|الخميس|الجمعة|السبت)/.test(longDay(d)) ? '' : n + ' '; }, dl = d => wd(d) + longDay(d).replace(' ' + yr, '');
    const when = one ? wd(p.from) + longDay(p.from) : 'من ' + dl(p.from) + ' إلى ' + wd(p.to) + longDay(p.to);
    const kc = (l, v, sub, cls) => '<div class="wrk ' + (cls || '') + '"><span>' + l + '</span><b>' + v + '<small>ر.س</small></b>' + (sub ? '<em>' + sub + '</em>' : '') + '</div>';
    const cover = '<div class="wrc2"><div class="wrh"><img src="img/logo-white.png" alt=""><div class="wrht"><span class="wrhk">' + esc(perTitle(p)) + '</span><h1>تقارير مبيعات الواتساب</h1><p>' + NN(when) + '</p></div></div>' +
      '<div class="wrsc"><span>نطاق التقرير</span><b>' + esc(R.name) + '</b></div>' +
      '<div class="wrks">' + (R.all
        ? kc('إجمالي المبيعات كامل', NN(big(tot)), 'الواتساب + المتجر الإلكتروني', 'hero') + kc('إجمالي مبيعات الواتساب', NN(big(R.wa)), NN(R.ok.length) + ' طلب') + kc('إجمالي مبيعات المتجر الإلكتروني', NN(big(R.store)), R.storeDays ? 'إجمالي يومي مسجل' : 'ما انسجلت')
        : kc('إجمالي المبيعات', NN(big(R.wa)), NN(R.ok.length) + ' طلب', 'hero') + kc('متوسط الطلب', NN(big(R.ok.length ? R.wa / R.ok.length : 0)), '') + kc('العمولة ' + rate() + '%', NN(money(R.wa * rate() / 100)), '')) + '</div>' +
      '<div class="wrmini"><span>عدد الطلبات <b>' + NN(R.ok.length) + '</b></span><span>عدد العملاء <b>' + NN(R.cust.length) + '</b></span><span>ملغاة <b>' + NN(R.offN) + '</b></span><span>مرتجعة <b>' + NN(R.retN) + '</b></span></div></div>';
    const B = [{ h: cover }];
    B.push({ h: '<div class="zs"><h4>المبيعات حسب طريقة الدفع</h4><div class="wrp">' + pay.map(k => '<div' + (k === 'tamara' || k === 'tabby' ? ' class="bn"' : '') + '><span>' + (PM[k] || 'غير محددة') + '</span><small>' + NN((R.by[k] || [0, 0])[1]) + ' طلب</small><b>' + NN(big((R.by[k] || [0])[0])) + ' ر.س</b></div>').join('') + (R.all ? '<div class="st"><span>المتجر اليومية</span><small>إجمالي يومي</small><b>' + NN(big(R.store)) + ' ر.س</b></div>' : '') + '</div></div>' });
    if (R.all && !R.so && R.people.length) B.push({ t: 'مبيعات الموظفين', c: 'wrt', head: ['الموظف', 'الطلبات', 'المبيعات (ر.س)', 'العمولة ' + rate() + '%'], rows: R.people.map(x => ['<b>' + esc(x.name) + '</b>', NN(x.n), NN(money(x.s)), NN(money(x.s * rate() / 100))]) });
    if (!R.all) B.push({ h: '<div class="zs"><h4>العمولة</h4><div class="zl"><span>مبيعات الفترة</span>' + NN(money(R.wa)) + '<span>نسبة العمولة</span>' + NN(rate() + '%') + '<b>العمولة</b>' + NN(money(R.wa * rate() / 100)) + '</div></div>' });
    const dk = Object.keys(R.days).sort(); if (dk.length > 1) B.push({ t: 'كل يوم', c: 'wrt', head: ['اليوم', 'الطلبات', 'الواتساب'].concat(R.all ? ['المتجر', 'المجموع'] : []), rows: dk.map(d => { const x = R.days[d]; return ['<b>' + DNm[new Date(d + 'T12:00').getDay()] + '</b> ' + NN(d), NN(x[1] || 0), NN(money(x[0] || 0))].concat(R.all ? [NN(money(x[2] || 0)), NN(money((x[0] || 0) + (x[2] || 0)))] : []); }) });
    return B;
  }
  const detailBlock = R => ({ nl: 1, t: 'تفاصيل العملاء والطلبات', c: 'wrt', head: ['العميل', 'الموظف', 'طريقة الدفع', 'الطلبات', 'المبلغ (ر.س)', 'الحالة'], rows: R.cust.map(c => ['<b>' + esc(c.name) + '</b>', esc(c.who), esc([...c.pm].join('، ')), NN(c.n), NN(money(c.a)), c.st.size ? esc([...c.st].join('، ')) : '—']) });
  async function openReport(p, scope, stf) {
    toast('جاري تجهيز التقرير…'); let R; try { R = await reportData(p, scope, stf); } catch (e) { return toast(e.userMessage || e.message, true); }
    if (!R.O.length && !R.store) return toast('ما فيه طلبات في هالفترة', true);
    let ML = K.mistFetch ? await K.mistFetch(p.from, p.to) : []; if (!R.all) ML = ML.filter(x => x.staff_id === (boss() ? scope : me().id) || x.seller_name === R.name);
    const foot = '<div class="zs wrn"><p>الإجمالي يستبعد الملغي والمرتجع.' + (R.all ? ' أعداد الطلبات والعملاء ما تشمل إجماليات المتجر اليومية.' : '') + ' أُعدّ ' + NN(new Date().toLocaleString('ar-SA-u-ca-gregory-nu-latn', { weekday: 'long', day: 'numeric', month: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' })) + ' بواسطة ' + esc(me().full_name) + '</p></div>';
    const title = 'تقرير مبيعات الواتساب · ' + perTitle(p) + (R.all ? '' : ' · ' + R.name);
    K.paper({ title: esc(title), sub: esc(R.name) + '، ' + R.ok.length + ' طلب', kinds: ['الملخص', 'مع تفاصيل العملاء'],
      html: detail => K.layout(reportBlocks(R).concat(K.mistBlocks ? K.mistBlocks(ML) : []).concat(detail ? [detailBlock(R)] : []).concat([{ h: foot }]), ['تقارير مبيعات الواتساب', esc(R.name)]),
      name: ('تقارير مبيعات الواتساب ' + perTitle(p) + ' ' + R.name + ' ' + p.to).replace(/[^\p{L}\p{N} _-]/gu, '').normalize('NFC'), wa: 'إرسال التقرير بالواتساب',
      note: 'تقرير مبيعات الواتساب · ' + perTitle(p) + '\n' + R.name + '\nإجمالي المبيعات: ' + money(R.wa + R.store) + ' ر.س' + (R.all ? '\nالواتساب: ' + money(R.wa) + ' · المتجر: ' + money(R.store) : '') + '\nالطلبات: ' + R.ok.length + Object.entries(R.by).filter(([k]) => k === 'tamara' || k === 'tabby').map(([k, v]) => '\n' + PM[k] + ': ' + money(v[0]) + ' ر.س').join('') + (K.mistText ? K.mistText(ML) : ''),
      side: '<div class="zl"><span>إجمالي المبيعات</span>' + NN(money(R.wa + R.store)) + '<span>الطلبات</span>' + NN(R.ok.length) + (R.all ? R.people.slice(0, 6).map(x => '<span>' + esc(x.name) + '</span>' + NN(money(x.s))).join('') : '') + '</div>' });
  }
  function reportCard() {
    const p = perR(), opts = boss() ? [['all', 'إجمالي الموظفين والمتجر الإلكتروني']].concat([...new Map(((CO.data || {}).sellers || []).map(s => [s.seller_id, s.seller]))]) : [];
    return '<section class="wxrc2"><div class="wxrc2t"><span class="wxrci">' + icon('print') + '</span><div><b>تقرير للإدارة</b><small>ملف PDF بتصميم كسوة قماش، ترسله بالواتساب أو تطبعه. فيه المبيعات وطرق الدفع' + (boss() ? ' ومبيعات كل موظف والمتجر' : ' وعمولتك') + ' وتفاصيل العملاء.</small></div></div>' +
      '<div class="wxrc2f">' + (opts.length ? '<select id="waRS">' + opts.map(([k, l]) => '<option value="' + k + '"' + ((ui.waRS || 'all') === k ? ' selected' : '') + '>' + esc(l) + '</option>').join('') + '</select>' : '') +
      '<button class="btn" data-rq="today">' + icon('sun') + 'تقرير اليوم</button><button class="btn" data-rq="yesterday">' + icon('moon') + 'تقرير أمس</button><button class="btn pri" data-rq="cur">' + icon('down') + 'تقرير ' + esc(perTitle(p)) + '</button></div></section>';
  }

  function storeDayDialog(day) {
    const x = SD.man && SD.man.get(day), z = (SD.list || []).find(r => r.day === day) || {};
    const d = modal('<div class="row between"><h2>مبيعات المتجر يوم ' + DNm[new Date(day + 'T12:00').getDay()] + ' <span class="num">' + day + '</span></h2><button class="btn sm ghost" data-close>إغلاق</button></div><p class="mute small">هذا الرقم يدخل في تقرير الإدارة كـ«مبيعات المتجر الإلكتروني». للمرجع: طلبات زد في هاليوم ' + n(z.store_orders || 0) + ' بمجموع ' + n(money(z.store_total || 0)) + ' ر.س.</p><div class="grid g2"><label class="f">المبلغ (ر.س)<input id="sma" inputmode="decimal" dir="ltr" value="' + (x ? x.amount : '') + '"></label><label class="f">ملاحظة<input id="smn" value="' + esc(x && x.note || '') + '"></label></div><div class="row between">' + (x ? '<button class="btn red" id="smd">حذف الرقم</button>' : '<span></span>') + '<button class="btn pri" id="smo">حفظ</button></div>');
    const save = async a => { try { await run('wa_store_set', day, a, $('#smn', d.el).value); d.close(); toast('انحفظ'); SD.key = ''; SD.list = null; redraw(); } catch (e) { /* */ } };
    $('#smo', d.el).onclick = () => { const v = $('#sma', d.el).value.trim(); if (!v) return toast('اكتب المبلغ', true); save(num(v)); };
    const del = $('#smd', d.el); if (del) del.onclick = () => save(null);
  }
  // =====================================================================
  //  واجهة مبيعات الواتساب (لوحة): لون واحد دافئ، بطاقات بخط بياني، رسوم تفاعلية
  // =====================================================================
  const WC = ['var(--brand)', 'color-mix(in srgb,var(--brand) 62%,var(--card))', 'color-mix(in srgb,var(--ink) 75%,var(--card))', 'color-mix(in srgb,var(--brand) 38%,var(--card))', 'color-mix(in srgb,var(--mute) 70%,var(--card))', 'color-mix(in srgb,var(--brand) 20%,var(--card))'];
  const yr0 = () => +K.today().slice(0, 4), qNow = () => Math.floor((+K.today().slice(5, 7) - 1) / 3) + 1;
  const PRESET = () => [['today', 'اليوم'], ['yesterday', 'أمس'], ['7d', '7 أيام'], ['30d', '30 يوم'], ['month', 'هذا الشهر'], ['last', 'الشهر الماضي'], ['q' + qNow() + '-' + yr0(), 'هذا الربع'], ['y-' + yr0(), 'هذي السنة']];
  // شريط الفترة: أزرار سريعة + فترة مخصصة في نفس السطر
  function periodBar(id, cur) {
    const L = PRESET(), on = L.some(x => x[0] === cur.key) ? cur.key : 'custom';
    return '<div class="wdp" data-pb="' + id + '"><select class="wdpsel" aria-label="الفترة">' + L.concat([['custom', 'فترة مخصصة']]).map(([k, l]) => '<option value="' + k + '"' + (on === k ? ' selected' : '') + '>' + l + '</option>').join('') + '</select><div class="wdseg">' + L.map(([k, l]) => '<button data-pk="' + k + '"' + (on === k ? ' class="on"' : '') + '>' + l + '</button>').join('') + '<button data-pk="custom"' + (on === 'custom' ? ' class="on"' : '') + '>' + icon('cal') + 'مخصص</button></div>' +
      (on === 'custom' ? '<div class="wdcus"><input type="date" data-pf value="' + cur.from + '" max="' + K.today() + '"><span>إلى</span><input type="date" data-pt value="' + cur.to + '" max="' + K.today() + '"></div>' : '<span class="wdrng">' + icon('cal') + (cur.from === cur.to ? longDay(cur.from) : longDay(cur.from) + ' – ' + longDay(cur.to)) + '</span>') + '</div>';
  }
  function bindPeriod(m, id, set) {
    const box = $('[data-pb="' + id + '"]', m); if (!box) return;
    const ps = $('.wdpsel', box); if (ps) ps.onchange = () => { const k = ps.value; if (k === 'custom') { const t = K.today(); set({ key: 'custom', from: t.slice(0, 8) + '01', to: t }); } else set(K.periodOf(k)); };
    $$('[data-pk]', box).forEach(b => b.onclick = () => { const k = b.dataset.pk; if (k === 'custom') { const t = K.today(); set({ key: 'custom', from: t.slice(0, 8) + '01', to: t }); } else set(K.periodOf(k)); });
    const f = $('[data-pf]', box), t = $('[data-pt]', box); if (f && t) [f, t].forEach(i => i.onchange = () => { if (f.value && t.value) set({ key: 'custom', from: f.value < t.value ? f.value : t.value, to: f.value < t.value ? t.value : f.value }); });
  }
  // خط بياني صغير
  function spark(vals, w, h) { w = w || 120; h = h || 36; if (!vals || vals.length < 2) return ''; const mx = Math.max(1, ...vals), st = w / (vals.length - 1), P = vals.map((v, i) => [i * st, h - 3 - v / mx * (h - 6)]); const d = P.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ');
    return '<svg class="wdsp" viewBox="0 0 ' + w + ' ' + h + '" preserveAspectRatio="none"><path d="' + d + ' L' + w + ' ' + h + ' L0 ' + h + ' Z" class="a"/><path d="' + d + '" class="l"/></svg>'; }
  const dlt = (a, b) => { if (!b) return a ? '<span class="wddl up">جديد</span>' : ''; const d = Math.round((a - b) * 100 / Math.abs(b)); return '<span class="wddl ' + (d >= 0 ? 'up' : 'dn') + '">' + (d >= 0 ? '↑ ' : '↓ ') + Math.abs(d) + '%</span>'; };
  const cu = (v, dec) => '<b class="num" data-cu="' + (+v || 0) + '"' + (dec ? ' data-dec="1"' : '') + '>' + (dec ? money(v) : big(v)) + '</b>';
  function kpi(o) { return '<div class="wdk' + (o.hero ? ' hero' : '') + (o.click ? ' clk' : '') + '"' + (o.click ? ' data-go="' + o.click + '"' : '') + (o.tip ? ' data-tip="' + esc(o.tip) + '"' : '') + '><div class="wdkh"><span>' + o.label + '</span><i>' + icon(o.icon) + '</i></div><div class="wdkv">' + cu(o.value, o.dec) + (o.unit ? '<em>' + o.unit + '</em>' : '') + '</div><div class="wdkf">' + (o.delta || '') + '<small>' + (o.sub || '') + '</small></div>' + (o.spark || '') + '</div>'; }
  const card = (t, ic, body, cls, extra) => '<section class="wdc ' + (cls || '') + '"' + (extra || '') + '><header><h3>' + icon(ic) + t + '</h3></header>' + body + '</section>';
  const cardH = (t, ic, right, body, cls, extra) => '<section class="wdc ' + (cls || '') + '"' + (extra || '') + '><header><h3>' + icon(ic) + t + '</h3><div class="wdhr">' + right + '</div></header>' + body + '</section>';
  // رسم مساحة تفاعلي: نقاط [{t: عنوان, v, v2?, x?}]
  function areaChart(pts, o) {
    o = o || {}; if (!pts.length) return '<div class="empty">ما فيه بيانات</div>'; const W = 800, H = 230, mx0 = Math.max(1, ...pts.map(p => Math.max(p.v, p.v2 || 0))), e = Math.pow(10, Math.floor(Math.log10(mx0))), mx = Math.ceil(mx0 / e * 2) / 2 * e;
    const X = i => pts.length === 1 ? W / 2 : 12 + i * (W - 24) / (pts.length - 1), Y = v => H - 8 - v / mx * (H - 24), line = k => pts.map((p, i) => (i ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(p[k] || 0).toFixed(1)).join(' ');
    const sh = v => v >= 1000 ? (v / 1000).toFixed(v % 1000 ? 1 : 0).replace('.0', '') + 'k' : Math.round(v), step = Math.max(1, Math.ceil(pts.length / 8));
    return '<div class="wdac" data-ac=\'' + JSON.stringify(pts.map((p, i) => ({ t: p.t, v: p.v, v2: p.v2, x: X(i) / W, y: Y(p.v) / H, y2: p.v2 != null ? Y(p.v2) / H : null, k: p.k }))).replace(/'/g, '&#39;') + '\' data-unit="' + (o.unit || '') + '"><div class="wdy">' + [1, .75, .5, .25, 0].map(f => '<span>' + sh(mx * f) + '</span>').join('') + '</div><div class="wdpl"><svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none"><defs><linearGradient id="wdg" x1="0" x2="0" y1="0" y2="1"><stop offset="0" style="stop-color:var(--brand);stop-opacity:.22"/><stop offset="1" style="stop-color:var(--brand);stop-opacity:0"/></linearGradient></defs>' +
      [0, .25, .5, .75].map(f => '<line x1="0" x2="' + W + '" y1="' + (8 + f * (H - 24)).toFixed(1) + '" y2="' + (8 + f * (H - 24)).toFixed(1) + '" class="g"/>').join('') +
      (pts.some(p => p.v2 != null) ? '<path d="' + line('v2') + '" class="cmp"/>' : '') + '<path d="' + line('v') + ' L' + X(pts.length - 1) + ' ' + H + ' L' + X(0) + ' ' + H + ' Z" fill="url(#wdg)"/><path d="' + line('v') + '" class="ln"/></svg><i class="wdx"></i><i class="wddot"></i><div class="wdtt"></div></div><div class="wdxl">' + pts.map((p, i) => { const on_ = i % step === 0 || i === pts.length - 1; return '<span class="' + (on_ && i !== pts.length - 1 && ((i / step) % 2 === 1 || pts.length - 1 - i < step * 1.5) ? 'o' : '') + '" style="left:' + (X(i) / W * 100) + '%">' + (on_ ? esc(p.s || p.t) : '') + '</span>'; }).join('') + '</div></div>';
  }
  function bindArea(m) {
    $$('.wdac', m).forEach(c => { const P = JSON.parse(c.dataset.ac), pl = $('.wdpl', c), x = $('.wdx', c), dot = $('.wddot', c), tt = $('.wdtt', c), u = c.dataset.unit;
      const show = i => { const p = P[i]; c.classList.add('hov'); x.style.left = dot.style.left = (p.x * 100) + '%'; dot.style.top = (p.y * 100) + '%'; tt.innerHTML = '<b>' + esc(p.t) + '</b><span>' + (u === 'n' ? p.v + ' طلب' : money(p.v) + ' ر.س') + '</span>' + (p.v2 != null ? '<small>الفترة اللي قبلها: ' + (u === 'n' ? p.v2 : money(p.v2)) + '</small>' : ''); tt.style.left = Math.min(82, Math.max(18, p.x * 100)) + '%'; c._i = i; };
      pl.onpointermove = e => { const r = pl.getBoundingClientRect(), fx = (e.clientX - r.left) / r.width; let b = 0, bd = 9; P.forEach((p, i) => { const d = Math.abs(p.x - fx); if (d < bd) { bd = d; b = i; } }); show(b); };
      pl.onpointerleave = () => c.classList.remove('hov');
      pl.onclick = () => { const p = P[c._i]; if (p && p.k && c.dataset.go !== 'no') openDay(p.k); };
    });
  }
  function openDay(k) { const [f, t] = k.split('|'); ui.waP = { key: 'custom', from: f, to: t || f }; ui.waT = ''; ui.waN = 0; ui.waTab = 'orders'; if (solo()) location.hash = 'wa'; else K.render(); }
  // دونات تفاعلي
  function donut2(parts, center, sub) {
    const tot = parts.reduce((a, p) => a + p.v, 0) || 1, R = 52, C = 2 * Math.PI * R; let off = 0;
    return '<div class="wddn"><svg viewBox="0 0 140 140"><circle cx="70" cy="70" r="' + R + '" class="bg"/>' + parts.map((p, i) => { const l = p.v / tot * C, s = '<circle cx="70" cy="70" r="' + R + '" class="sg" style="stroke:' + (p.c || WC[i % WC.length]) + '" stroke-dasharray="' + Math.max(0, l - 1.5) + ' ' + (C - l + 1.5) + '" stroke-dashoffset="' + (-off) + '" data-tip="' + esc(p.l + ': ' + (p.fmt || p.v) + ' · ' + Math.round(p.v * 100 / tot) + '%') + '"' + (p.go ? ' data-go="' + p.go + '"' : '') + '/>'; off += l; return s; }).join('') + '</svg><div class="wddc"><b class="num">' + center + '</b><small>' + sub + '</small></div></div>' +
      '<ul class="wdlg">' + parts.map((p, i) => '<li' + (p.go ? ' data-go="' + p.go + '" class="clk"' : '') + '><i style="background:' + (p.c || WC[i % WC.length]) + '"></i>' + (K.payLogo ? K.payLogo(p.k || p.l, 'sm') : '') + '<span>' + esc(p.l) + '</span><b class="num">' + (p.fmt || p.v) + '</b><small>' + Math.round(p.v * 100 / tot) + '%</small></li>').join('') + '</ul>';
  }
  const hbar = rows => { const mx = Math.max(1, ...rows.map(r => r.v)); return '<ul class="wdhb">' + rows.map((r, i) => '<li' + (r.go ? ' data-go="' + r.go + '" class="clk"' : '') + (r.tip ? ' data-tip="' + esc(r.tip) + '"' : '') + '><span class="r">' + (i + 1) + '</span><div><div class="t"><strong>' + esc(r.l) + '</strong><b class="num">' + (r.fmt || r.v) + '</b></div><i><u style="--w:' + Math.max(3, r.v * 100 / mx) + '%"></u></i>' + (r.sub ? '<small>' + r.sub + '</small>' : '') + '</div></li>').join('') + '</ul>'; };
  // خريطة حرارية: أيام الأسبوع × الأسابيع
  function heat(byDay, from, to) {
    const s = new Date(from + 'T12:00'), e = new Date(to + 'T12:00'); s.setDate(s.getDate() - s.getDay()); const cols = []; let mx = 1;
    for (let d = new Date(s), w = 0; d <= e && w < 60; w++) { const c = []; for (let k = 0; k < 7; k++) { const key = K.localDay(d), v = key < from || key > to ? null : (byDay[key] || 0); if (v) mx = Math.max(mx, v); c.push([key, v]); d.setDate(d.getDate() + 1); } cols.push(c); }
    const lv = v => v == null ? 'x' : !v ? 0 : Math.min(4, Math.ceil(v / mx * 4));
    return '<div class="wdhm"><div class="wdhd">' + DNm.map((d, i) => '<span>' + (i % 2 ? '' : d) + '</span>').join('') + '</div><div class="wdhg" style="grid-template-columns:repeat(' + cols.length + ',1fr)">' + cols.map(c => '<div>' + c.map(([k, v]) => '<i class="l' + lv(v) + '"' + (v != null ? ' data-tip="' + DNm[new Date(k + 'T12:00').getDay()] + ' ' + longDay(k) + ': ' + money(v) + ' ر.س" data-day="' + k + '"' : '') + '></i>').join('') + '</div>').join('') + '</div><div class="wdhk"><span>أقل</span>' + [0, 1, 2, 3, 4].map(l => '<i class="l' + l + '"></i>').join('') + '<span>أكثر</span></div></div>';
  }
  // التلميح والعدّاد: تركيب مرة وحدة
  (function () { if (window.__wdtip) return; window.__wdtip = 1; const t = document.createElement('div'); t.className = 'wdtip'; document.body.appendChild(t);
    document.addEventListener('pointerover', e => { const el = e.target.closest && e.target.closest('[data-tip]'); if (!el || !el.closest('.wxth')) { t.classList.remove('on'); return; } t.textContent = el.dataset.tip; t.classList.add('on'); });
    document.addEventListener('pointermove', e => { if (!t.classList.contains('on')) return; t.style.left = Math.min(innerWidth - t.offsetWidth - 8, Math.max(8, e.clientX - t.offsetWidth / 2)) + 'px'; t.style.top = (e.clientY - t.offsetHeight - 14) + 'px'; }); })();
  let animKey = '';
  function countUp(m, key) { if (animKey === key || matchMedia('(prefers-reduced-motion: reduce)').matches) return; animKey = key; $$('[data-cu]', m).forEach(b => { const to = +b.dataset.cu, dec = b.dataset.dec, t0 = performance.now(), D = 700; const f = now => { const k = Math.min(1, (now - t0) / D), v = to * (1 - Math.pow(1 - k, 3)); b.textContent = dec ? money(v) : big(v); if (k < 1) requestAnimationFrame(f); }; requestAnimationFrame(f); }); }
  function bindDash(m, key) {
    bindArea(m); countUp(m, key);
    $$('[data-go]', m).forEach(b => b.onclick = e => { e.stopPropagation(); const g = b.dataset.go.split(':'), p = g[1]; if (g[0] === 'fg') { ui.waFG = ui.waFG === p ? 'all' : p; return redraw(); } if (g[0] === 'pm') { ui.waM = p; ui.waN = 0; ui.waTab = 'orders'; if (g[2]) ui.waP = { key: 'custom', from: g[2], to: g[3] }; } else if (g[0] === 'st') { ui.waT = p; ui.waN = 0; ui.waTab = 'orders'; if (g[2]) ui.waP = { key: 'custom', from: g[2], to: g[3] }; } else if (g[0] === 'sel') { if (boss()) { rq().scope = p; RP.key = ''; } } else if (g[0] === 'tab') ui.waTab = p; if (solo() && ui.waTab === 'orders') location.hash = 'wa'; else if (solo() && g[0] === 'tab') location.hash = { today: 'wa_today', cust: 'wa_cust', rep: 'wa_rep', com: 'wa_com' }[p] || 'wa'; else K.render(); });
    $$('[data-day]', m).forEach(b => b.onclick = () => openDay(b.dataset.day));
  }
  const dayLbl = d => { const x = new Date(d + 'T12:00'); return x.getDate() + ' ' + MNm[x.getMonth()]; };
  const daysOf = (f, t) => { const a = []; for (let d = new Date(f + 'T12:00'), e = new Date(t + 'T12:00'), i = 0; d <= e && i < 400; d.setDate(d.getDate() + 1), i++) a.push(K.localDay(d)); return a; };
  function series(ok, f, t, store) { const D = daysOf(f, t), by = {}; ok.forEach(o => { by[o.day] = (by[o.day] || 0) + +o.amount; }); if (store) store.forEach(s => { by[s.day] = (by[s.day] || 0) + +s.amount; }); return { D, by, vals: D.map(d => by[d] || 0) }; }
  const hello = () => { const h = new Date().getHours(); return h < 12 ? 'صباح الخير' : 'مساء الخير'; };

  // ---------------- الطلبات ----------------
  function ordersV() {
    const p = per(), key = p.from + '|' + p.to + '|' + ((me() || {}).id || '');
    if (C.key !== key) { C.list = null; load(); }
    const bar = '<div class="wdtop">' + periodBar('o', p) + '</div>';
    if (!C.list) return bar + (C.err ? '<div class="wdc bad">' + esc(C.err) + '</div>' : skel());
    const L = C.list, ok = L.filter(o => !off(o)), tot = ok.reduce((a, o) => a + +o.amount, 0), cnt = ok.length, S = series(ok, p.from, p.to);
    const nC = new Set(ok.map(o => o.phone || o.customer_name)).size, byPm = {}; ok.forEach(o => { const k = o.pay_method || 'none'; (byPm[k] = byPm[k] || [0, 0])[0] += +o.amount; byPm[k][1]++; });
    const cn = S.D.map(d => ok.filter(o => o.day === d).length);
    const kp = '<div class="wdks">' + kpi({ hero: 1, label: boss() ? 'مبيعات الفريق' : 'مبيعاتك', icon: 'wa', value: tot, unit: 'ر.س', sub: 'بعد استبعاد الملغي والمرتجع', spark: spark(S.vals) }) + kpi({ label: 'الطلبات', icon: 'invoices', value: cnt, sub: L.length - cnt ? (L.length - cnt) + ' ملغي أو مرتجع' : 'كلها محتسبة', spark: spark(cn) }) +
      kpi({ label: 'متوسط الطلب', icon: 'reports', value: cnt ? tot / cnt : 0, unit: 'ر.س', sub: nC + ' عميل' }) + kpi({ label: (boss() ? 'عمولة الفريق ' : 'عمولتك ') + rate() + '%', icon: 'percent', value: tot * rate() / 100, dec: 1, unit: 'ر.س', sub: 'من هالفترة', click: 'tab:com' }) + '</div>';
    const ZA0 = ((K.zidList ? K.zidList(p.from, p.to) : null) || []).filter(z => z.channel === 'store' && !z.cancelled && z.total != null), zT0 = ZA0.reduce((a, z) => a + +z.total, 0);
    const pm = Object.keys(byPm).length || ZA0.length ? '<div class="wdpm">' + (ZA0.length ? '<button data-wt="store" class="wdpz' + (ui.waT === 'store' ? ' on' : '') + '" data-tip="طلبها العميل بنفسه من المتجر، بدون عمولة"><span class="wdzi">زد</span><span>المتجر الإلكتروني</span><b class="num">' + big(zT0) + '</b><small>' + ZA0.length + ' طلب</small></button>' : '') + Object.entries(byPm).sort((a, b) => b[1][0] - a[1][0]).map(([k, v]) => '<button data-go="pm:' + k + '" class="' + ((ui.waM || '') === k ? 'on' : '') + '">' + (K.payLogo ? K.payLogo(k, 'md') : '') + '<span>' + (PM[k] || 'غير محددة') + '</span><b class="num">' + big(v[0]) + '</b><small>' + v[1] + ' طلب</small></button>').join('') + (ui.waM ? '<button data-go="pm:" class="clr">' + icon('close') + 'كل طرق الدفع</button>' : '') + '</div>' : '';
    const T = C.team || [], mx = Math.max(1, ...T.map(t => +t.sales));
    const team = T.length > 1 || boss() ? card('ترتيب الفريق', 'leaders', '<div class="wdtt">' + T.map((t, i) => '<div class="' + (t.seller_id === me().id ? 'me' : '') + '"' + (boss() && t.seller_id ? ' data-tip="اضغط لعرض طلبات ' + esc(t.seller) + '"' : '') + ' data-sl="' + (t.seller_id || '') + '"><span class="r">' + (i + 1) + '</span>' + K.avatar(st().staff.find(x => x.id === t.seller_id) || { full_name: t.seller }) + '<div><strong>' + esc(t.seller) + '</strong><small>' + t.orders + ' طلب · عمولة ' + money(t.sales * rate() / 100) + '</small><i><u style="--w:' + Math.max(3, t.sales * 100 / mx) + '%"></u></i></div><b class="num">' + big(t.sales) + '</b></div>').join('') + '</div>', 'wdteam') : '';
    // الجدول
    const q = (ui.waQ || '').trim().toLowerCase(), sf = ui.waS || '', mf = ui.waM || '', tf = ui.waT || '';
    let F = L.filter(o => (!sf || o.seller_id === sf) && (!mf || (o.pay_method || 'none') === mf) && (!tf || (tf === 'off' ? off(o) : o.status === tf)) && (!q || [o.no, o.customer_name, o.phone, o.items, o.note].some(v => String(v || '').toLowerCase().includes(q))));
    const ZA = ((K.zidList ? K.zidList(p.from, p.to) : null) || []).filter(z => z.channel === 'store' && !z.cancelled && z.total != null);
    const ZF = sf || mf || (tf && tf !== 'store') ? [] : ZA.filter(z => !q || [z.code, z.customer, z.items, z.method].some(v => String(v || '').toLowerCase().includes(q)));
    const ALL = (tf === 'store' ? [] : F.map(o => ({ o, t: o.created_at || o.day + 'T12:00:00' }))).concat(ZF.map(z => ({ z, o: { day: z.day }, t: z.at || z.day + 'T12:00:00' }))).sort((a, b) => Date.parse(b.t) - Date.parse(a.t));
    const PER = 25, pages = Math.max(1, Math.ceil(ALL.length / PER)), pg = Math.min(ui.waN || 0, pages - 1), rowsA = ALL.slice(pg * PER, pg * PER + PER), rows = rowsA.filter(x => !x.z).map(x => x.o);
    const sellers = [...new Map(L.filter(o => o.seller_id).map(o => [o.seller_id, who(o)]))], cnts = {}; L.forEach(o => { cnts[o.status] = (cnts[o.status] || 0) + 1; });
    const tabs = [['', 'الكل', L.length + ZA.length]].concat(['shipped', 'done', 'processing', 'new', 'unknown'].filter(k => cnts[k]).map(k => [k, ST[k], cnts[k]])).concat(L.some(off) ? [['off', 'ملغي ومرتجع', L.filter(off).length]] : []).concat(ZA.length ? [['store', 'المتجر الإلكتروني', ZA.length]] : []);
    const filters = '<div class="wdf"><label class="wdq">' + icon('search') + '<input id="waQ" placeholder="ابحث برقم الطلب أو اسم العميل أو الجوال أو المنتج" value="' + esc(ui.waQ || '') + '" autocomplete="off"></label>' + (boss() && sellers.length > 1 ? '<select id="waS"><option value="">كل البائعين</option>' + sellers.map(([id, nm]) => '<option value="' + id + '"' + (sf === id ? ' selected' : '') + '>' + esc(nm) + '</option>').join('') + '</select>' : '') + '<select id="waM"><option value="">كل طرق الدفع</option>' + Object.entries(PM).concat([['none', 'غير محددة']]).map(([k, l]) => '<option value="' + k + '"' + (mf === k ? ' selected' : '') + '>' + l + '</option>').join('') + '</select></div><div class="wdtabs">' + tabs.map(([k, l, c]) => '<button data-wt="' + k + '"' + (tf === k ? ' class="on"' : '') + '>' + l + '<span>' + c + '</span></button>').join('') + '</div>';
    const row = o => { const w = waLink(o.phone); return '<tr class="' + (off(o) ? 'wxoff' : '') + '" data-wo="' + o.id + '"><td><b class="wdno">' + esc(o.no) + '</b><small>' + esc(o.day) + '</small>' + (o.created_at ? '<small class="wdtime">' + icon('hist') + 'سُجّل ' + hm(o.created_at) + '</small>' : '') + '</td><td><div class="wdcu">' + K.avatar({ full_name: o.customer_name || '؟' }) + '<div><b>' + esc(o.customer_name || '—') + '</b><small dir="ltr">' + esc(o.phone || '') + '</small></div>' + (w ? '<a class="wdwa" href="' + w + '" target="_blank" rel="noopener" data-tip="كلّمه واتساب">' + icon('wa') + '</a>' : '') + '</div></td><td class="wdit">' + esc(o.items || '—') + '</td><td><b class="num">' + money(o.amount) + '</b>' + (+o.returned_amount ? '<small class="wdpr" data-tip="' + esc(o.return_note || '') + '">مرتجع جزئي: ' + money(o.returned_amount) + '</small>' : '') + '</td>' + (boss() ? '<td>' + esc(who(o)) + '</td>' : '') + '<td><span class="wdst s-' + o.status + '">' + ST[o.status] + '</span></td><td>' + (o.pay_method ? PM[o.pay_method] : '<span class="mute">—</span>') + (o.has_receipt ? ' <i class="wdrc" data-tip="فيه إيصال">' + icon('check') + '</i>' : '') + '</td></tr>'; };
    const zItems = z => String(z.items || '').replace(/[،\s]+$/, '').replace(/ (\d+)،\s*/g, ' ×$1، ').replace(/ (\d+)$/, ' ×$1');
    const rowZ = z => '<tr class="wdzr"><td><b class="wdno">#' + esc(z.code) + '</b><small>' + esc(z.day) + '</small><small class="wdtime">' + icon('hist') + 'طُلب ' + hm(z.at) + '</small></td><td><div class="wdcu"><span class="wdzi">زد</span><div><b>' + esc(z.customer || 'عميل المتجر') + '</b><small>المتجر الإلكتروني</small></div></div></td><td class="wdit">' + esc(zItems(z) || '—') + '</td><td><b class="num">' + money(z.total) + '</b></td>' + (boss() ? '<td><span class="wdzb">المتجر</span></td>' : '') + '<td><span class="wdst s-shipped">' + esc(z.status || 'جديد') + '</span></td><td>' + esc(z.method || '') + '</td></tr>';
    const cardZ = (z, i) => '<article class="wdoc wdzc r-ok" style="--i:' + i + '"><div class="wdo1"><span class="wdoav"><span class="wdzi">زد</span></span><div class="wdon"><b>' + esc(z.customer || 'عميل المتجر') + '</b><span>المتجر الإلكتروني</span></div><div class="wdoam"><b class="num">' + money(z.total) + '</b><em>ر.س</em></div></div>' + (z.items ? '<p class="wdoit">' + esc(zItems(z)) + '</p>' : '') + '<div class="wdo2"><span class="wdst s-shipped">' + esc(z.status || 'جديد') + '</span><span class="wdochip">' + esc(z.method || '') + '</span><span class="wdochip">' + icon('hist') + hm(z.at) + '</span><span class="wdono num">#' + esc(z.code) + '</span></div></article>';
    const table = rowsA.length ? '<div class="tbl"><table class="wdtb"><thead><tr><th>الطلب</th><th>العميل</th><th>المنتج</th><th>المبلغ</th>' + (boss() ? '<th>البائع</th>' : '') + '<th>الحالة</th><th>الدفع</th></tr></thead><tbody>' + rowsA.map(x => x.z ? rowZ(x.z) : row(x.o)).join('') + '</tbody></table></div>' : '<div class="empty">' + (L.length || ZA.length ? 'ما فيه طلب يطابق البحث' : 'ما فيه طلبات في هالفترة') + '</div>';
    const OC = { shipped: 'ok', done: 'ok', new: 'go', processing: 'go', unknown: 'mu' };
    const card_ = (o, i) => { const w = waLink(o.phone), ph = fmtPh(o.phone), sn = String(o.no || '').split('-').pop();
      return '<article class="wdoc r-' + (off(o) ? 'off' : OC[o.status] || 'mu') + '" data-wo="' + o.id + '" style="--i:' + i + '"><div class="wdo1"><span class="wdoav">' + K.avatar({ full_name: o.customer_name || '؟' }) + '<i></i></span><div class="wdon"><b>' + esc(o.customer_name || 'بدون اسم') + '</b>' + (ph ? '<span dir="ltr">' + icon('wa') + esc(ph) + '</span>' : '<span class="mute">بدون جوال</span>') + '</div><div class="wdoam"><b class="num">' + money(o.amount) + '</b><em>ر.س</em>' + (+o.returned_amount ? '<small class="wdpr">مرتجع جزئي: ' + money(o.returned_amount) + '</small>' : '') + '</div></div>' +
        (o.items ? '<p class="wdoit">' + esc(o.items) + '</p>' : '') + '<div class="wdo2"><span class="wdst s-' + o.status + '">' + ST[o.status] + '</span><span class="wdochip">' + esc(o.pay_method ? PM[o.pay_method] : 'الدفع غير محدد') + (o.has_receipt ? icon('check') : '') + '</span>' + (o.created_at ? '<span class="wdochip">' + icon('hist') + hm(o.created_at) + '</span>' : '') + '<span class="wdono num">#' + esc(sn) + '</span>' + (boss() ? '<span class="wdochip">' + esc(first(who(o))) + '</span>' : '') + (w ? '<a class="wdowa" href="' + w + '" target="_blank" rel="noopener" aria-label="كلّمه واتساب">' + icon('wa') + '</a>' : '') + '</div></article>'; };
    let lastD = '', gi = 0; const DT = {}; rowsA.forEach(x => { const d = DT[x.o.day] || (DT[x.o.day] = [0, 0]); d[0]++; if (x.z) d[1] += +x.z.total; else if (!off(x.o)) d[1] += +x.o.amount; });
    const cards = rowsA.length ? '<div class="wdol">' + rowsA.map(x => { const o = x.o, h = o.day !== lastD ? '<h4 class="wdodh"><span>' + relDay(o.day) + '</span><small>' + DT[o.day][0] + ' طلب · ' + big(DT[o.day][1]) + ' ر.س</small></h4>' : ''; lastD = o.day; return h + (x.z ? cardZ(x.z, gi++) : card_(o, gi++)); }).join('') + '</div>' : '';
    const pager = pages > 1 ? '<div class="wdpg"><span>' + (pg * PER + 1) + ' إلى ' + Math.min(ALL.length, pg * PER + PER) + ' من ' + ALL.length + '</span><span><button class="btn sm" data-wp="' + (pg - 1) + '"' + (pg ? '' : ' disabled') + '>السابق</button><b class="num">' + (pg + 1) + ' / ' + pages + '</b><button class="btn sm" data-wp="' + (pg + 1) + '"' + (pg < pages - 1 ? '' : ' disabled') + '>التالي</button></span></div>' : '';
    return bar + kp + goalCard(L, p) + '<div class="wdg wdg-o"><div>' + pm + cardH('الطلبات', 'invoices', '<button class="btn sm wdrepb" id="waOR">' + icon('print') + 'تقرير الطلبات</button><span class="wdtag">' + ALL.length + ' طلب · ' + big((tf === 'store' ? 0 : F.filter(o => !off(o)).reduce((a, o) => a + +o.amount, 0)) + ZF.reduce((a, z) => a + +z.total, 0)) + ' ر.س</span>', filters + cards + table + pager, 'wdorders') + '</div>' + team + '</div>';
  }
  const hm = t => new Date(t).toLocaleTimeString('ar-SA-u-nu-latn', { hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Riyadh' });
  const fmtPh = p => { let d = digits(String(p || '')).replace(/\D/g, ''); if (!d) return ''; d = d.replace(/^00/, ''); if (/^9660?5\d{8}$/.test(d)) d = '0' + d.slice(-9); else if (/^5\d{8}$/.test(d)) d = '0' + d; return /^05\d{8}$/.test(d) ? d.slice(0, 3) + ' ' + d.slice(3, 6) + ' ' + d.slice(6) : '+' + d; };
  const relDay = d => { if (d === K.today()) return 'اليوم'; const y = new Date(); y.setDate(y.getDate() - 1); if (d === K.localDay(y)) return 'أمس'; const x = new Date(d + 'T12:00'); return DNm[x.getDay()] + ' ' + x.getDate() + ' ' + MNm[x.getMonth()]; };
  // بطاقة يومك في القائمة الجانبية لموظف الواتساب
  function sideCard() {
    const sd = $('#side'); if (!sd) return; $$('#nav a', sd).forEach((a, i) => a.style.setProperty('--n', i));
    if (!solo()) return; if (!M.list && !M.err) loadM();
    const ok = (M.list || []).filter(o => !off(o)), sum = a => a.reduce((x, o) => x + +o.amount, 0), td = ok.filter(o => o.day === K.today()), mon = ok.filter(o => o.day >= mStart()), g = goalOf(me().id), ms = sum(mon), pc = g ? Math.min(100, Math.round(ms * 100 / g)) : 0;
    let c = $('.wsc', sd); if (!c) { const who_ = $('.who', sd); if (!who_) return; who_.insertAdjacentHTML('beforebegin', '<section class="wsc"></section>'); c = $('.wsc', sd); }
    c.innerHTML = '<div class="wsch"><span>' + icon('spark') + 'يومك</span><small>' + new Date().toLocaleDateString('ar-SA-u-ca-gregory-nu-latn', { weekday: 'long', day: 'numeric', month: 'long' }) + '</small></div>' +
      '<div class="wscb"><div class="wscr" style="--p:' + (g ? pc : Math.min(100, td.length * 10)) + '"><svg viewBox="0 0 44 44"><circle cx="22" cy="22" r="18"/><circle cx="22" cy="22" r="18" pathLength="100"/></svg><b class="num">' + (g ? pc + '%' : td.length) + '</b></div><div><small>مبيعات اليوم</small><b class="num">' + big(sum(td)) + ' <em>ر.س</em></b><small>' + td.length + ' طلب · الشهر ' + big(ms) + (g ? ' من ' + big(g) : '') + '</small></div></div>' +
      '<button class="wscadd" id="wscAdd">' + icon('plus') + 'طلب جديد</button>';
    $('#wscAdd', c).onclick = () => { sd.classList.remove('open'); edit(null); };
  }
  const skel = () => '<div class="wdks">' + '<div class="wdk sk"></div>'.repeat(4) + '</div><div class="wdc sk" style="height:260px"></div>';

  // ---------------- متابعتي اليوم ----------------
  function todayV() {
    if (!M.list) { loadM(); return M.err ? '<div class="wdc bad">' + esc(M.err) + '</div>' : skel(); }
    const d0 = K.today(), y = new Date(); y.setDate(y.getDate() - 1); const d1 = K.localDay(y), w = new Date(); w.setDate(w.getDate() - 7); const d7 = K.localDay(w);
    const ok = M.list.filter(o => !off(o)), on = d => ok.filter(o => o.day === d), sum = a => a.reduce((x, o) => x + +o.amount, 0);
    const T = on(d0), Yd = on(d1), W7 = on(d7), mon = ok.filter(o => o.day >= mStart()), st0 = sum(T), g = boss() ? goalOf() : goalOf(me().id), mS = sum(mon), pc = g ? Math.min(100, Math.round(mS * 100 / g)) : 0;
    const fn = boss() ? '' : '، ' + esc(String(me().full_name || '').split(' ')[0]), dl = daysLeft(), need = g ? Math.max(0, g - mS) / dl : 0;
    const motiv = st0 ? (st0 >= sum(Yd) ? 'شغلك اليوم أحسن من أمس، كفو! كمّل بنفس الهمة.' : 'بداية حلوة، وباقي اليوم فيه فرص.') : 'أول طلب اليوم ينتظرك. الرد السريع يبيع.';
    const hero = '<section class="wdhero"><div class="wdhl"><small>' + new Date().toLocaleDateString('ar-SA-u-ca-gregory-nu-latn', { weekday: 'long', day: 'numeric', month: 'long' }) + '</small><h2>' + hello() + fn + ' 👋</h2><p>' + motiv + '</p><div class="wdha"><button class="btn wdpri" id="waAdd2">' + icon('plus') + 'طلب جديد</button><button class="btn" data-go="tab:rep">' + icon('reports') + 'تقاريري</button></div></div>' +
      '<div class="wdhv"><span>' + (boss() ? 'مبيعات الفريق اليوم' : 'مبيعاتك اليوم') + '</span><div class="wdkv">' + cu(st0) + '<em>ر.س</em></div><div class="wdkf">' + dlt(st0, sum(Yd)) + '<small>عن أمس · ' + T.length + ' طلب</small></div></div>' +
      (g ? '<div class="wdring" data-tip="' + big(mS) + ' من ' + big(g) + ' ر.س"><svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="50" class="bg"/><circle cx="60" cy="60" r="50" class="fg" style="--p:' + pc + '"/></svg><div><b class="num">' + pc + '%</b><small>هدف الشهر</small></div></div>' : '') + '</section>';
    const hrs = Array(24).fill(0); T.forEach(o => { const h = o.created_at ? new Date(o.created_at).getHours() : 12; hrs[h] += +o.amount; }); const hmx = Math.max(1, ...hrs);
    const hourly = cardH('طلبات اليوم بالساعة', 'hist', '<span class="wdtag">' + T.length + ' طلب</span>', '<div class="wdhr24">' + hrs.map((v, h) => '<div data-tip="الساعة ' + (h % 12 || 12) + (h < 12 ? ' ص' : ' م') + ': ' + money(v) + ' ر.س"><i style="--h:' + (v / hmx * 100) + '%"></i>' + (h % 3 === 0 ? '<span>' + (h % 12 || 12) + '</span>' : '<span></span>') + '</div>').join('') + '</div>');
    const k4 = '<div class="wdks">' + kpi({ label: 'طلبات اليوم', icon: 'invoices', value: T.length, delta: dlt(T.length, W7.length), sub: 'عن نفس اليوم الأسبوع الماضي' }) + kpi({ label: 'عمولة اليوم', icon: 'percent', value: st0 * rate() / 100, dec: 1, unit: 'ر.س', sub: rate() + '% من المبيعات' }) + kpi({ label: 'هالشهر', icon: 'cal', value: mS, unit: 'ر.س', sub: mon.length + ' طلب', spark: spark(daysOf(mStart(), d0).map(d => sum(on(d)))) }) + kpi({ label: g ? 'تحتاج يومياً للهدف' : 'عمولة الشهر', icon: 'star', value: g ? need : mS * rate() / 100, dec: !g, unit: 'ر.س', sub: g ? 'باقي ' + dl + ' يوم' : 'من مبيعات الشهر', click: g ? '' : 'tab:com' }) + '</div>';
    const F = M.list.filter(needs);
    const fcard = o => '<div class="wdfu" data-wo="' + o.id + '"><div class="wdfh">' + K.avatar({ full_name: o.customer_name || '؟' }) + '<div><b>' + esc(o.customer_name || o.phone || o.no) + '</b><small>' + esc(o.no) + ' · ' + dayLbl(o.day) + (boss() ? ' · ' + esc(who(o)) : '') + '</small></div><b class="num">' + money(o.amount) + '</b></div><div class="wdft">' + why(o).map(w => '<span>' + w + '</span>').join('') + '</div><div class="wdfa">' + (waLink(o.phone) ? '<a class="btn sm" href="' + waLink(o.phone) + '" target="_blank" rel="noopener">' + icon('wa') + 'واتساب</a>' : '') + '<button class="btn sm">' + icon('note') + 'فتح الطلب</button></div></div>';
    const follow = cardH('يحتاج متابعة', 'bell', '<span class="wdtag' + (F.length ? ' hot' : '') + '">' + F.length + ' طلب من آخر 45 يوم</span>', F.length ? '<div class="wdfus">' + F.slice(0, 24).map(fcard).join('') + '</div>' : '<div class="wdok">' + icon('check') + '<b>كل شي تمام</b><span>كل الطلبات مكتملة ومدفوعة وفيها إيصال 👌</span></div>', 'wdfollow');
    const ZL = K.zidList ? K.zidList(d0, d0) : null, ZS = (ZL || []).filter(z => z.channel === 'store' && !z.cancelled && z.total != null), zsT = ZS.reduce((a, z) => a + +z.total, 0);
    const wtm = t => { const x = new Date(t); return x.toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'Asia/Riyadh' }) + ' · ' + x.toLocaleTimeString('ar-SA-u-nu-latn', { hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Riyadh' }); };
    const TL = T.map(o => ({ k: 'w', t: o.created_at || o.day + 'T12:00:00', o })).concat(ZS.map(z => ({ k: 'z', t: z.at || z.day + 'T12:00:00', o: z }))).sort((a, b) => Date.parse(b.t) - Date.parse(a.t));
    const li = x => x.k === 'w' ? '<li data-wo="' + x.o.id + '"><i></i><div><b>' + esc(x.o.customer_name || x.o.phone || '—') + '</b><small>' + esc(x.o.items || PM[x.o.pay_method] || '') + '</small><small class="wdlt">' + icon('wa') + 'واتساب' + (boss() ? ' · ' + esc(who(x.o)) : '') + ' · ' + wtm(x.t) + '</small></div><b class="num">' + money(x.o.amount) + '</b></li>'
      : '<li class="wdzs"><i></i><div><b>' + esc(x.o.customer || 'عميل المتجر') + ' <span class="num mute">#' + esc(x.o.code) + '</span></b><small>' + esc(String(x.o.items || '').replace(/[،\s]+$/, '').replace(/ (\d+)،\s*/g, ' ×$1، ').replace(/ (\d+)$/, ' ×$1')) + '</small><small class="wdlt"><em>زد</em>المتجر الإلكتروني · ' + esc(x.o.method || '') + ' · ' + wtm(x.t) + '</small></div><b class="num">' + money(x.o.total) + '</b></li>';
    const list = cardH('طلبات اليوم', 'invoices', '<span class="wdtag">' + TL.length + ' طلب · ' + money(st0 + zsT) + ' ر.س</span>', TL.length ? '<ul class="wdtl">' + TL.map(li).join('') + '</ul>' + (ZS.length ? '<p class="wdnote">منها المتجر الإلكتروني ' + ZS.length + ' طلب بـ ' + money(zsT) + ' ر.س (طلبها العميل بنفسه، بدون عمولة). طلبات زد برابط الدفع والتحويل ما تتكرر هنا لأنها مسجلة يدوي.</p>' : '') : '<div class="wdok">' + icon('wa') + '<b>ما فيه طلبات للحين</b><span>اضغط «طلب جديد» أول ما يتأكد طلب</span></div>');
    const D7 = daysOf(d7, d0).slice(1), week = cardH('آخر 7 أيام', 'reports', '', areaChart(D7.map(d => ({ t: DNm[new Date(d + 'T12:00').getDay()] + ' ' + dayLbl(d), s: DNm[new Date(d + 'T12:00').getDay()], v: sum(on(d)), k: d }))));
    return hero + k4 + '<div class="wdg wdg-t"><div>' + follow + week + '</div><div>' + hourly + list + '</div></div>';
  }

  // ---------------- التقارير (لوحة) ----------------
  function repV() {
    const r = rq(), p = perR(), scopes = boss() ? [['all', 'الكل: الموظفون والمتجر']].concat([...new Map(((CO.data || {}).sellers || []).map(s => [s.seller_id, s.seller]).concat((RP.team || []).filter(t => t.seller_id).map(t => [t.seller_id, t.seller])))]).concat([['store', 'المتجر الإلكتروني']]) : [];
    const scope = boss() ? (scopes.some(s => s[0] === r.scope) ? r.scope : 'all') : me().id, pk = { key: r.pk || 'month', from: p.from, to: p.to };
    const bar = '<div class="wdtop">' + periodBar('r', pk) + '<div class="wdtr">' + (boss() ? '<select id="wrS" class="wdsel">' + scopes.map(([k, l]) => '<option value="' + k + '"' + (scope === k ? ' selected' : '') + '>' + esc(l) + '</option>').join('') + '</select>' : '') + '<select id="wrSt" class="wdsel"><option value="">كل الحالات</option>' + Object.entries(ST).map(([k, l]) => '<option value="' + k + '"' + (r.st === k ? ' selected' : '') + '>' + l + '</option>').join('') + '</select>' +
      (!boss() && me().wa_only ? '<button class="btn wdteam" id="waRT" data-tip="مبيعات الواتساب لكل الفريق + المتجر الإلكتروني المحتسب، للإرسال للإدارة">' + icon('send') + 'تقرير الإدارة</button>' : '') + '<button class="btn" id="waRX" data-tip="ملف إكسل بطلبات الفترة">' + icon('down') + '</button><button class="btn" id="waRP" data-tip="طباعة">' + icon('print') + '</button><button class="btn wdpri" id="waRF">' + icon('invoices') + 'تقرير PDF</button></div></div>';
    if (RP.key !== p.from + '|' + p.to + '|' + me().id) RP.cur = null;
    if (!RP.cur) { loadRP(); return bar + (RP.err ? '<div class="wdc bad">' + esc(RP.err) + '</div>' : skel()); }
    const store = scope === 'all' || scope === 'store', so = scope === 'store', SD = RP.sd || [], sAmt = SD.reduce((a, d) => a + +d.amount, 0);
    const pick = L => L.filter(o => (scope === 'all' || o.seller_id === scope) && (!r.st || o.status === r.st));
    const O = so ? [] : pick(RP.cur), ok = O.filter(o => !off(o)), pv = so ? [] : pick(RP.prev).filter(o => !off(o)), sum = a => a.reduce((x, o) => x + +o.amount, 0), q = prevOf(p);
    const wa = sum(ok), tot = wa + (store ? sAmt : 0), S = series(ok, p.from, p.to, store ? SD : null), Sp = series(pv, q.from, q.to);
    const ck = o => (digits(String(o.phone || '')).replace(/\D/g, '').slice(-9)) || 'n:' + String(o.customer_name || '').trim().toLowerCase(), first = new Map((CU.list || []).map(c => [c.k, c.first]));
    const CM = new Map(); ok.forEach(o => { const k = ck(o), c = CM.get(k) || { name: o.customer_name || o.phone || '—', phone: o.phone, n: 0, a: 0, k }; c.n++; c.a += +o.amount; CM.set(k, c); }); const neu = [...CM.keys()].filter(k => first.get(k) >= p.from).length;
    const ttl = so ? 'المتجر الإلكتروني' : scope === 'all' ? 'كل الفريق والمتجر' : scopeName(scope);
    const head = '<div class="wdrh"><div><small>تقرير ' + esc(p.label) + '</small><h2>' + esc(ttl) + '</h2></div><div class="wdins">' + insights(ok, pv, S, CM, neu, store ? sAmt : 0).map(t => '<span>' + t + '</span>').join('') + '</div></div>';
    const k1 = '<div class="wdks">' + kpi({ hero: 1, label: 'إجمالي المبيعات', icon: 'cash', value: tot, unit: 'ر.س', delta: dlt(tot, sum(pv)), sub: 'عن الفترة اللي قبلها', spark: spark(S.vals, 160, 40), tip: store && sAmt ? 'منها المتجر ' + money(sAmt) + ' ر.س' : '' }) +
      kpi({ label: 'الطلبات', icon: 'invoices', value: ok.length, delta: dlt(ok.length, pv.length), sub: (O.length - ok.length) + ' ملغي أو مرتجع', spark: spark(S.D.map(d => ok.filter(o => o.day === d).length)) }) +
      kpi({ label: 'متوسط الطلب', icon: 'reports', value: ok.length ? wa / ok.length : 0, unit: 'ر.س', delta: dlt(ok.length ? wa / ok.length : 0, pv.length ? sum(pv) / pv.length : 0), sub: 'للطلب الواحد' }) +
      kpi({ label: 'العملاء', icon: 'customers', value: CM.size, sub: neu + ' جديد · ' + (CM.size - neu) + ' رجعوا', click: 'tab:cust' }) + '</div>';
    if (so) return bar + head + k1 + cardH('مبيعات المتجر كل يوم', 'globe', '<span class="wdtag">' + SD.length + ' يوم مسجل</span>', areaChart(S.D.map(d => ({ t: DNm[new Date(d + 'T12:00').getDay()] + ' ' + dayLbl(d), s: dayLbl(d), v: S.by[d] || 0 }))) + '<p class="wdnote">إجماليات يومية بالمبلغ فقط، ما تنحسب عليها عمولة موظف.</p>');
    const cmp = ui.waCmp !== false, mode = ui.waCM || 's';
    const pts = S.D.map((d, i) => ({ t: DNm[new Date(d + 'T12:00').getDay()] + ' ' + dayLbl(d), s: dayLbl(d), v: mode === 'n' ? ok.filter(o => o.day === d).length : (S.by[d] || 0), v2: cmp ? (mode === 'n' ? pv.filter(o => o.day === Sp.D[i]).length : (Sp.by[Sp.D[i]] || 0)) : null, k: d }));
    const big1 = cardH('حركة المبيعات', 'reports', '<div class="wdseg sm"><button data-cm="s"' + (mode === 's' ? ' class="on"' : '') + '>المبيعات</button><button data-cm="n"' + (mode === 'n' ? ' class="on"' : '') + '>الطلبات</button></div><label class="wdchk"><input type="checkbox" id="wrCmp"' + (cmp ? ' checked' : '') + '>مقارنة بالفترة اللي قبلها</label>', areaChart(pts, { unit: mode }) + '<p class="wdnote">اضغط على أي يوم تفتح طلباته.</p>', 'wdmain');
    const byPm = {}; ok.forEach(o => { const k = o.pay_method || 'none'; (byPm[k] = byPm[k] || [0, 0])[0] += +o.amount; byPm[k][1]++; });
    const pmParts = Object.entries(byPm).sort((a, b) => b[1][0] - a[1][0]).map(([k, v]) => ({ l: PM[k] || 'غير محددة', k, v: v[0], fmt: big(v[0]), go: 'pm:' + k + ':' + p.from + ':' + p.to })).concat(store && sAmt ? [{ l: 'المتجر الإلكتروني', v: sAmt, fmt: big(sAmt), c: 'var(--ink)' }] : []);
    const payC = card('طرق الدفع', 'cash', donut2(pmParts, big(tot), 'ر.س'), 'wdpay');
    const T = (RP.team || []).filter(t => scope === 'all' || t.seller_id === scope || !boss()), t1 = T[0];
    const teamC = T.length ? cardH('أبطال الفترة', 'leaders', '<span class="wdtag">' + icon('star') + (t1 ? esc(t1.seller.split(' ')[0]) + ' نجم الفترة' : '') + '</span>', '<div class="wdlead">' + T.map((t, i) => '<div class="' + (t.seller_id === me().id ? 'me ' : '') + (i === 0 ? 'first' : '') + '"' + (boss() && t.seller_id ? ' data-go="sel:' + t.seller_id + '" data-tip="عرض تقرير ' + esc(t.seller) + ' لحاله"' : '') + '><span class="r">' + (i === 0 ? icon('star') : i + 1) + '</span>' + K.avatar(st().staff.find(x => x.id === t.seller_id) || { full_name: t.seller }) + '<div><strong>' + esc(t.seller) + '</strong><small>' + esc(cheer(t.seller, i, i ? T[i - 1].sales - t.sales : 0)) + '</small><i><u style="--w:' + Math.max(3, t.sales * 100 / Math.max(1, t1.sales)) + '%"></u></i></div><b class="num">' + big(t.sales) + '<small>' + t.orders + ' طلب</small></b></div>').join('') + '</div>', 'wdteamc') : '';
    const byD = {}; ok.forEach(o => { byD[o.day] = (byD[o.day] || 0) + +o.amount; });
    const heatC = cardH('أيام البيع', 'cal', '<span class="wdtag">' + bestDow(ok) + '</span>', heat(byD, p.from, p.to));
    const it = {}; ok.forEach(o => { const t = normItem(o.items); if (!t) return; (it[t] = it[t] || [0, 0])[0] += +o.amount; it[t][1]++; });
    const prodC = card('أكثر المنتجات طلباً', 'tag', Object.keys(it).length ? hbar(Object.entries(it).sort((a, b) => b[1][0] - a[1][0]).slice(0, 7).map(([k, v]) => ({ l: k, v: v[0], fmt: big(v[0]), sub: v[1] + ' طلب' }))) : '<div class="empty">ما فيه منتجات مكتوبة</div>');
    const topC = card('أفضل العملاء', 'customers', '<ul class="wdtc">' + [...CM.values()].sort((a, b) => b.a - a.a).slice(0, 6).map(c => '<li>' + K.avatar({ full_name: c.name }) + '<div><b>' + esc(c.name) + '</b><small>' + c.n + ' طلب' + (first.get(c.k) >= p.from ? ' · <em>عميل جديد</em>' : '') + '</small></div><b class="num">' + big(c.a) + '</b>' + (waLink(c.phone) ? '<a class="wdwa" href="' + waLink(c.phone) + '" target="_blank" rel="noopener" data-tip="واتساب">' + icon('wa') + '</a>' : '') + '</li>').join('') + '</ul>');
    const stc = {}; O.forEach(o => { stc[o.status] = (stc[o.status] || 0) + 1; });
    const statC = card('حالات الشحن', 'check', donut2(Object.entries(stc).sort((a, b) => b[1] - a[1]).map(([k, v]) => ({ l: ST[k], v, go: 'st:' + k + ':' + p.from + ':' + p.to })), O.length, 'طلب'));
    const ct = {}; ok.forEach(o => { const k = o.country || 'غير محددة'; (ct[k] = ct[k] || [0, 0])[0] += +o.amount; ct[k][1]++; });
    const ctryC = card('الدول', 'globe', hbar(Object.entries(ct).sort((a, b) => b[1][0] - a[1][0]).slice(0, 6).map(([k, v]) => ({ l: (k === 'السعودية' ? '🇸🇦 ' : k === 'غير محددة' ? '🌐 ' : '') + k, v: v[0], fmt: big(v[0]), sub: v[1] + ' طلب' }))));
    const per2 = {}; ok.forEach(o => { const k = o.seller_id || o.seller_name || '—', x = per2[k] = per2[k] || { name: who(o), n: 0, s: 0, paid: 0, ship: 0 }; x.n++; x.s += +o.amount; if (o.pay_status === 'paid') x.paid += +o.amount; if (o.status === 'shipped' || o.status === 'done') x.ship++; });
    const PR = Object.values(per2).sort((a, b) => b.s - a.s);
    const comC = cardH('العمولة', 'percent', '<span class="wdtag">' + rate() + '% من المبيعات</span>', '<div class="wdcomt"><div><small>المبيعات المحتسبة</small><b class="num">' + money(wa) + '</b></div><div><small>العمولة</small><b class="num">' + money(wa * rate() / 100) + '</b></div></div><div class="tbl"><table class="wdtb sm"><thead><tr><th>الموظف</th><th>الطلبات</th><th>المبيعات</th><th>مدفوع بالكامل</th><th>متوسط الطلب</th><th>الشحن</th><th>العمولة</th></tr></thead><tbody>' + PR.map(x => '<tr><td><b>' + esc(x.name) + '</b></td><td class="num">' + x.n + '</td><td class="num"><b>' + money(x.s) + '</b></td><td class="num">' + money(x.paid) + '</td><td class="num">' + money(x.s / x.n) + '</td><td><span class="wdpc" style="--p:' + Math.round(x.ship * 100 / x.n) + '">' + Math.round(x.ship * 100 / x.n) + '%</span></td><td class="num"><b>' + money(x.s * rate() / 100) + '</b></td></tr>').join('') + '</tbody></table></div>');
    const dd = S.D.filter(d => S.by[d]).reverse(), dayC = '<section class="wdc"><details' + (ui.waDD ? ' open' : '') + ' id="wdDD"><summary><h3>' + icon('cal') + 'التفصيل اليومي</h3><span class="wdtag">' + dd.length + ' يوم فيه مبيعات</span></summary><div class="tbl"><table class="wdtb sm"><thead><tr><th>اليوم</th><th>الطلبات</th><th>الواتساب</th>' + (store ? '<th>المتجر</th>' : '') + '<th>المجموع</th><th>مدفوع بالكامل</th></tr></thead><tbody>' + dd.map(d => { const L = ok.filter(o => o.day === d), s2 = store ? (SD.find(x => x.day === d) || {}).amount || 0 : 0; return '<tr data-day="' + d + '"><td><b>' + DNm[new Date(d + 'T12:00').getDay()] + '</b> <small class="mute">' + longDay(d) + '</small></td><td class="num">' + L.length + '</td><td class="num">' + money(sum(L)) + '</td>' + (store ? '<td class="num">' + (s2 ? money(s2) : '—') + '</td>' : '') + '<td class="num"><b>' + money(sum(L) + +s2) + '</b></td><td class="num">' + money(sum(L.filter(o => o.pay_status === 'paid'))) + '</td></tr>'; }).join('') + '</tbody></table></div></details></section>';
    const storeC = store && scope === 'all' ? '<section class="wdc wdstore" data-go="sel:store" data-tip="عرض تقرير المتجر لحاله"><div><small>ضمن الإجمالي</small><b>مبيعات المتجر الإلكتروني</b><span>قناة مستقلة، ما عليها عمولة</span></div><div><b class="num">' + money(sAmt) + '</b><small>ر.س · ' + SD.length + ' يوم</small></div></section>' : '';
    return bar + head + k1 + '<div class="wdg wdg-a">' + big1 + '<div>' + payC + storeC + '</div></div><div class="wdg wdg-b">' + teamC + heatC + '</div><div class="wdg wdg-c">' + prodC + topC + '</div><div class="wdg wdg-d">' + statC + ctryC + '</div>' + comC + dayC;
  }
  function bestDow(ok) { const a = Array(7).fill(0); ok.forEach(o => { a[new Date(o.day + 'T12:00').getDay()] += +o.amount; }); const i = a.indexOf(Math.max(...a)); return Math.max(...a) ? 'أقوى يوم: ' + DNm[i] : ''; }
  function insights(ok, pv, S, CM, neu, sAmt) {
    const sum = a => a.reduce((x, o) => x + +o.amount, 0), out = [], best = S.D.slice().sort((a, b) => (S.by[b] || 0) - (S.by[a] || 0))[0];
    if (pv.length) { const d = Math.round((sum(ok) - sum(pv)) * 100 / Math.max(1, sum(pv))); out.push((d >= 0 ? '↑ ' : '↓ ') + Math.abs(d) + '% عن الفترة اللي قبلها'); }
    if (best && S.by[best]) out.push('أفضل يوم ' + dayLbl(best) + ' بـ ' + big(S.by[best]) + ' ر.س');
    if (CM.size) out.push(Math.round((CM.size - neu) * 100 / CM.size) + '% من العملاء رجعوا يطلبون');
    const tb = ok.filter(o => o.pay_method === 'tamara' || o.pay_method === 'tabby'); if (tb.length) out.push('تمارا وتابي ' + big(sum(tb)) + ' ر.س');
    return out.slice(0, 4);
  }
  function repB(m) {
    const r = rq();
    bindPeriod(m, 'r', np => { r.pk = np.key; r.from = np.from; r.to = np.to; RP.key = ''; RP.cur = null; redraw(); });
    const s = $('#wrS', m); if (s) s.onchange = () => { r.scope = s.value; redraw(); };
    const t = $('#wrSt', m); if (t) t.onchange = () => { r.st = t.value; redraw(); };
    const c = $('#wrCmp', m); if (c) c.onchange = () => { ui.waCmp = c.checked; redraw(); };
    $$('[data-cm]', m).forEach(b => b.onclick = () => { ui.waCM = b.dataset.cm; redraw(); });
    const dd = $('#wdDD', m); if (dd) dd.ontoggle = () => { ui.waDD = dd.open; };
    const rt = $('#waRT', m); if (rt) rt.onclick = async () => { rt.disabled = true; try { await openReport(perR(), 'all', ''); } finally { rt.disabled = false; } };
    const rf = $('#waRF', m); if (rf) rf.onclick = async () => { rf.disabled = true; try { await openReport(perR(), boss() ? (rq().scope || 'all') : me().id, rq().st); } finally { rf.disabled = false; } };
    const rx = $('#waRX', m); if (rx) rx.onclick = () => exportCsv(RP.cur, perR());
    const rp = $('#waRP', m); if (rp) rp.onclick = () => window.print();
    bindDash(m, 'r' + RP.key + (rq().scope || '') + (rq().st || ''));
  }

  // ---------- النسبة والهدف ----------
  function cfgDialog() {
    const o = opt(), sp = [...new Map(((CO.data || {}).sellers || []).map(s => [s.seller_id, s.seller]).concat((C.team || []).filter(t => t.seller_id).map(t => [t.seller_id, t.seller])))], G = o.wa_goals || {};
    const d = modal('<div class="row between"><h2>نسبة العمولة والهدف الشهري</h2><button class="btn sm ghost" data-close>إغلاق</button></div>' +
      '<div class="grid g2"><label class="f">نسبة العمولة من المبيعات %<input id="cr" inputmode="decimal" dir="ltr" value="' + rate() + '"></label><label class="f">هدف الفريق كل شهر (ر.س)<input id="ct" inputmode="decimal" dir="ltr" value="' + (+o.wa_target || '') + '" placeholder="مثلاً 150000"></label></div>' +
      (sp.length ? '<h3 class="small">هدف كل بائع (اختياري، يشوفه في متابعتي اليوم)</h3><div class="grid g2">' + sp.map(([id, nm]) => '<label class="f">' + esc(nm) + '<input data-cg="' + id + '" inputmode="decimal" dir="ltr" value="' + (+G[id] || '') + '"></label>').join('') + '</div>' : '') +
      '<p class="small mute">تغيير النسبة يغيّر حساب العمولة للكل من البداية. اللي انصرف يظل مثل ما هو.</p><div class="row end"><button class="btn pri" id="cok">حفظ</button></div>');
    $('#cok', d.el).onclick = async () => { const r = num($('#cr', d.el).value); if (!(r >= 0 && r <= 50)) return toast('النسبة لازم بين 0 و 50', true); const g = {}; $$('[data-cg]', d.el).forEach(i => { const v = num(i.value); if (v) g[i.dataset.cg] = v; });
      try { await run('save_settings', { options: Object.assign({}, opt(), { wa_rate: r, wa_target: num($('#ct', d.el).value) || null, wa_goals: g }) }); d.close(); toast('انحفظت النسبة والهدف'); redraw(); } catch (e) { /* */ } };
  }


  // ---------- القائمة الجانبية لموظف الواتساب: تعريف، بطاقته، زر طلب سريع، أرقام على الصفحات، وبطاقة تحفيز ----------
  function sideDecor() {
    const sd = $('#side'); if (!sd || !solo()) return; const m = me(), fn = String(m.full_name || '').split(' ')[0];
    if (!$('.wsb', sd)) {
      const logo = sd.querySelector(':scope > a'); if (logo) logo.insertAdjacentHTML('afterend', '<div class="wsb"><b>تقارير مبيعات الواتساب</b><span>مبيعات واضحة، وإنجاز يستحق التقدير</span></div>' +
        '<div class="wsbme">' + K.avatar(m) + '<div><strong>' + esc(m.full_name) + '</strong><small>مبيعات الواتساب · ' + esc(K.branchName(m.branch_id) || 'كسوة قماش') + '</small></div></div><button class="wsbadd" id="wsbAdd">' + icon('plus') + 'إضافة طلب جديد</button><span class="wsbgt">مساحة العمل</span>');
      const who_ = $('.who', sd); if (who_) who_.insertAdjacentHTML('beforebegin', '<div class="wsbq" id="wsbQ"></div>');
      const b = $('#wsbAdd', sd); if (b) b.onclick = () => { sd.classList.remove('open'); edit(null); };
    }
    // الأرقام على الصفحات
    const ok = (M.list || []).filter(o => !off(o)), mon = ok.filter(o => o.day >= mStart()), tdy = ok.filter(o => o.day === K.today()), fl = (M.list || []).filter(needs).length;
    const badge = (v, x, cls) => { const a = $('#nav a[data-v="' + v + '"]', sd); if (!a) return; let i = $('.wsbn', a); if (!x) { if (i) i.remove(); return; } if (!i) { i = document.createElement('em'); a.appendChild(i); } i.className = 'wsbn ' + (cls || ''); i.textContent = x; };
    badge('wa_follow', fl ? String(fl) : '', 'hot'); badge('wa', mon.length ? String(mon.length) : ''); badge('wa_cust', CU.list ? String(CU.list.length) : '');
    const sum = a => a.reduce((x, o) => x + +o.amount, 0), g = goalOf(m.id), pc = g ? Math.min(100, Math.round(sum(mon) * 100 / g)) : 0;
    const msgs = ['كل طلب، فرصة جديدة.', 'خلّك قريب من عملائك، الرد السريع يبيع.', 'اليوم يومك يا ' + fn + '، بالتوفيق.', 'العميل الراضي يرجع ومعه غيره.'];
    const q = $('#wsbQ', sd); if (q) q.innerHTML = '<p>' + esc(msgs[new Date().getDate() % msgs.length]) + '</p><span>خلّ التفاصيل علينا، وركّز على النمو.</span>' +
      '<div class="wsbqs"><div><small>اليوم</small><b class="num">' + big(sum(tdy)) + '</b></div><div><small>هالشهر</small><b class="num">' + big(sum(mon)) + '</b></div><div><small>عمولتك</small><b class="num">' + money(sum(mon) * rate() / 100) + '</b></div></div>' +
      (g ? '<div class="wsbg"><span>الهدف الشهري</span><b class="num">' + pc + '%</b><i><u style="width:' + pc + '%"></u></i></div>' : '');
    if (!M.list && !M.err) loadM(); if (!CU.list && !CU.err) loadCU();
  }

  // ---------------- أدوات البائع: المتابعة، الردود الجاهزة، أهدافي، حاسبة الطلب ----------------
  const first = v => String(v || '').trim().split(/\s+/)[0] || '';
  const fillT = (t, o) => String(t || '').replace(/\{الاسم\}/g, first(o && o.customer_name)).replace(/\{المبلغ\}/g, o ? (+o.amount ? money(o.amount) : '') : '{المبلغ}').replace(/\{رقم الطلب\}/g, o ? o.no || '' : '{رقم الطلب}').replace(/\{الموظف\}/g, first(me().full_name)).replace(/[ \t]{2,}/g, ' ').replace(/ ([،.!؟])/g, '$1').trim();
  const waTo = (phone, text) => { const l = waLink(phone); return (l || 'https://wa.me/') + '?text=' + encodeURIComponent(text || ''); };
  const copyT = async t => { try { await navigator.clipboard.writeText(t); toast('انْسخ النص'); } catch (e) { const a = document.createElement('textarea'); a.value = t; document.body.appendChild(a); a.select(); try { document.execCommand('copy'); toast('انْسخ النص'); } catch (x) { toast('ما قدرت أنسخ', true); } a.remove(); } };
  const DEF_R = [
    ['ترحيب', 'هلا والله {الاسم} 🌷 حياك الله في كسوة قماش، معك {الموظف}. كيف أقدر أخدمك؟'],
    ['تأكيد الطلب', 'تم تأكيد طلبك رقم {رقم الطلب} بمبلغ {المبلغ} ر.س ✅ شكراً لثقتك في كسوة قماش.'],
    ['رابط الدفع', 'هلا {الاسم}، هذا رابط الدفع لطلبك بمبلغ {المبلغ} ر.س، وتقدر تقسّطه على 4 دفعات مع تمارا أو تابي:'],
    ['تذكير بالدفع', 'هلا {الاسم} 🌷 نذكرك بطلبك رقم {رقم الطلب} بمبلغ {المبلغ} ر.س، أول ما يكتمل الدفع نجهزه لك على طول.'],
    ['طلب الإيصال', 'هلا {الاسم}، إذا حوّلت فضلاً أرسل لنا صورة إيصال التحويل عشان نعتمد طلبك ونبدأ التجهيز.'],
    ['تم الشحن', 'أبشرك {الاسم}، تم شحن طلبك رقم {رقم الطلب} 🚚 ورقم التتبع يوصلك قريب.'],
    ['بعد الاستلام', 'إن شاء الله وصلك طلبك وعجبك يا {الاسم} 🌷 رأيك يهمنا، ونتشرف فيك مرة ثانية.']
  ];
  const rKey = () => 'kiswa-wa-replies-' + me().id;
  const replies = () => { try { const v = JSON.parse(localStorage.getItem(rKey()) || 'null'); if (Array.isArray(v)) return v; } catch (e) { /* */ } return DEF_R.map(([t, b]) => ({ t, b })); };
  const saveR = a => { try { localStorage.setItem(rKey(), JSON.stringify(a)); } catch (e) { toast('ما قدرت أحفظ على هذا الجهاز', true); } };
  const recent = () => (M.list || []).slice().sort((a, b) => String(b.day + (b.created_at || '')).localeCompare(a.day + (a.created_at || ''))).slice(0, 60);

  // المتابعة
  const REM = o => o.pay_status === 'unpaid' || o.pay_status === 'partial' ? 'تذكير بالدفع' : o.pay_method === 'transfer' && !o.has_receipt ? 'طلب الإيصال' : 'تأكيد الطلب';
  function followV() {
    if (!M.list) { loadM(); return M.err ? '<div class="wdc bad">' + esc(M.err) + '</div>' : skel(); }
    const F = M.list.filter(needs), R = replies(), tpl = name => (R.find(r => r.t === name) || {}).b || (DEF_R.find(r => r[0] === name) || [])[1] || '';
    const G = [['pay', 'ما انْدفع', o => ['unpaid', 'partial'].includes(o.pay_status)], ['rc', 'بدون إيصال تحويل', o => !['unpaid', 'partial'].includes(o.pay_status) && o.pay_method === 'transfer' && !o.has_receipt], ['st', 'يحتاج تجهيز أو تحديث حالة', o => !['unpaid', 'partial'].includes(o.pay_status) && !(o.pay_method === 'transfer' && !o.has_receipt)]];
    const sum = a => a.reduce((x, o) => x + +o.amount, 0), f = ui.waFG || 'all';
    const k4 = '<div class="wdks">' + kpi({ label: 'تحتاج متابعة', icon: 'clip', value: F.length, sub: 'من آخر 45 يوم', hero: 1 }) + G.map(([k, l, fn]) => { const a = F.filter(fn); return kpi({ label: l, icon: k === 'pay' ? 'cash' : k === 'rc' ? 'note' : 'stock', value: sum(a), unit: 'ر.س', sub: a.length + ' طلب', click: 'fg:' + k }); }).join('') + '</div>';
    const chips = '<div class="wdtabs">' + [['all', 'الكل', F.length]].concat(G.map(([k, l, fn]) => [k, l, F.filter(fn).length])).map(([k, l, c]) => '<button class="' + (f === k ? 'on' : '') + '" data-go="fg:' + k + '">' + l + ' <small class="num">' + c + '</small></button>').join('') + '</div>';
    const row = o => { const msg = fillT(tpl(REM(o)), o); return '<div class="wdfu" data-wo="' + o.id + '"><div class="wdfh">' + K.avatar({ full_name: o.customer_name || '؟' }) + '<div><b>' + esc(o.customer_name || o.phone || o.no) + '</b><small>' + esc(o.no) + ' · ' + dayLbl(o.day) + ' · ' + esc(PM[o.pay_method] || '') + (boss() ? ' · ' + esc(who(o)) : '') + '</small></div><b class="num">' + money(o.amount) + '</b></div><div class="wdft">' + why(o).map(w => '<span>' + w + '</span>').join('') + '</div><div class="wdfa"><a class="btn sm wdpri" href="' + esc(waTo(o.phone, msg)) + '" target="_blank" rel="noopener" title="' + esc(msg) + '">' + icon('wa') + esc(REM(o)) + '</a><button class="btn sm">' + icon('note') + 'فتح الطلب</button></div></div>'; };
    const body = G.filter(([k]) => f === 'all' || f === k).map(([k, l, fn]) => { const a = F.filter(fn); return a.length ? cardH(l, k === 'pay' ? 'cash' : k === 'rc' ? 'note' : 'stock', '<span class="wdtag">' + a.length + ' طلب · ' + money(sum(a)) + ' ر.س</span>', '<div class="wdfus">' + a.map(row).join('') + '</div>') : ''; }).join('');
    return k4 + chips + (body || '<section class="wdc"><div class="wdok">' + icon('check') + '<b>كل شي تمام</b><span>كل الطلبات مدفوعة وفيها إيصال وحالتها محدثة 👌</span></div></section>') + '<p class="small mute">زر الواتساب يفتح محادثة العميل والرسالة جاهزة من «الردود الجاهزة»، وتقدر تعدّل نصها من هناك.</p>';
  }

  // الردود الجاهزة
  function replyV() {
    if (!M.list && !M.err) loadM();
    const R = replies(), o = (M.list || []).find(x => x.id === ui.waRO), q = String(ui.waRQ || '').trim();
    const pick = '<section class="wdc wdrp"><label class="f">عبّي الرسائل ببيانات طلب<select id="waRO"><option value="">بدون طلب (رسالة عامة)</option>' + recent().map(x => '<option value="' + x.id + '"' + (o && o.id === x.id ? ' selected' : '') + '>' + esc((x.customer_name || x.phone || '—') + ' · ' + x.no + ' · ' + money(x.amount) + ' ر.س') + '</option>').join('') + '</select></label>' +
      '<label class="f">ابحث<input id="waRQ" value="' + esc(q) + '" placeholder="اسم الرد أو كلمة فيه"></label><div class="row"><button class="btn" id="waRN">' + icon('plus') + 'رد جديد</button><button class="btn" id="waRD" title="يرجّع الردود الأصلية">' + icon('sync') + 'الردود الأصلية</button></div>' +
      '<p class="small mute">تقدر تكتب في الرد: {الاسم} {المبلغ} {رقم الطلب} {الموظف}، وتتعبّى لحالها من الطلب اللي تختاره.</p></section>';
    const L = R.map((r, i) => [r, i]).filter(([r]) => !q || (r.t + ' ' + r.b).includes(q));
    const cards = L.length ? '<div class="wdrl">' + L.map(([r, i]) => { const t = fillT(r.b, o); return '<article class="wdc wdr"><header><h3>' + icon('quote') + esc(r.t) + '</h3></header><p>' + esc(t).replace(/\n/g, '<br>') + '</p><div class="wdfa"><button class="btn sm" data-rc="' + i + '">' + icon('clip') + 'نسخ</button><a class="btn sm wdpri" href="' + esc(waTo(o && o.phone, t)) + '" target="_blank" rel="noopener">' + icon('wa') + (o && waLink(o.phone) ? 'إرسال للعميل' : 'إرسال واتساب') + '</a><button class="btn sm" data-re="' + i + '">' + icon('pen') + 'تعديل</button></div></article>'; }).join('') + '</div>' : '<section class="wdc"><div class="wdok">' + icon('search') + '<b>ما لقيت رد بهالكلمة</b></div></section>';
    return pick + cards;
  }
  function replyDlg(i) {
    const R = replies(), r = i == null ? { t: '', b: '' } : R[i];
    const d = modal(i == null ? 'رد جديد' : 'تعديل الرد', '<label class="f">اسم الرد<input id="rt" value="' + esc(r.t) + '" placeholder="مثلاً: طرق الدفع"></label><label class="f">نص الرسالة<textarea id="rb" rows="6">' + esc(r.b) + '</textarea></label><p class="small mute">{الاسم} {المبلغ} {رقم الطلب} {الموظف}</p><div class="row end">' + (i == null ? '' : '<button class="btn" id="rdel">' + icon('trash') + 'حذف</button>') + '<button class="btn pri" id="rsv">' + icon('check') + 'حفظ</button></div>');
    $('#rsv', d.el).onclick = () => { const t = $('#rt', d.el).value.trim(), b = $('#rb', d.el).value.trim(); if (!t || !b) return toast('اكتب اسم الرد ونصه', true); if (i == null) R.push({ t, b }); else R[i] = { t, b }; saveR(R); d.close(); toast('انحفظ الرد'); redraw(); };
    const dl = $('#rdel', d.el); if (dl) dl.onclick = () => { if (!confirm('حذف هذا الرد؟')) return; R.splice(i, 1); saveR(R); d.close(); redraw(); };
  }
  function replyB(m) {
    const so = $('#waRO', m); if (so) so.onchange = () => { ui.waRO = so.value; redraw(); };
    const rq_ = $('#waRQ', m); if (rq_) rq_.oninput = () => { ui.waRQ = rq_.value; clearTimeout(rq_._t); rq_._t = setTimeout(() => { redraw(); const z = $('#waRQ'); if (z) { z.focus(); z.setSelectionRange(z.value.length, z.value.length); } }, 250); };
    const rn = $('#waRN', m); if (rn) rn.onclick = () => replyDlg(null);
    const rd = $('#waRD', m); if (rd) rd.onclick = () => { if (!confirm('ترجع الردود الأصلية؟ تعديلاتك على الردود تنحذف')) return; try { localStorage.removeItem(rKey()); } catch (e) { /* */ } redraw(); };
    const o = (M.list || []).find(x => x.id === ui.waRO), R = replies();
    $$('[data-rc]', m).forEach(b => b.onclick = () => copyT(fillT(R[+b.dataset.rc].b, o)));
    $$('[data-re]', m).forEach(b => b.onclick = () => replyDlg(+b.dataset.re));
  }

  // أهدافي
  function goalV() {
    if (!M.list) { loadM(); return M.err ? '<div class="wdc bad">' + esc(M.err) + '</div>' : skel(); }
    const d0 = K.today(), ok = M.list.filter(o => !off(o) && o.day >= mStart()), sum = a => a.reduce((x, o) => x + +o.amount, 0), g = boss() ? goalOf() : goalOf(me().id);
    const days = daysOf(mStart(), d0), t = new Date(), dim = new Date(t.getFullYear(), t.getMonth() + 1, 0).getDate(), by = {}; ok.forEach(o => { by[o.day] = (by[o.day] || 0) + +o.amount; });
    const done = sum(ok), avg = done / days.length, proj = avg * dim, left = daysLeft(), need = g ? Math.max(0, g - done) / left : 0, pc = g ? Math.min(100, Math.round(done * 100 / g)) : 0, active = days.filter(d => by[d]).length;
    const best = days.reduce((b, d) => (by[d] || 0) > (by[b] || 0) ? d : b, days[0]);
    let cum = 0; const pts = days.map((d, i) => { cum += by[d] || 0; return { t: dayLbl(d), s: String(new Date(d + 'T12:00').getDate()), v: cum, v2: g ? g * (i + 1) / dim : null, k: d }; });
    const say = !g ? 'المالك ما حدد لك هدف هالشهر، بس هذي مسيرتك.' : done >= g ? 'وصلت الهدف! كفو، كل اللي بعده زيادة لك 🎉' : proj >= g ? 'ماشي صح، على هالسرعة توصل الهدف قبل آخر الشهر 💪' : 'تحتاج تشد شوي: ' + money(need) + ' ر.س باليوم توصلك.';
    const hero = '<section class="wdhero"><div class="wdhl"><small>' + MNm[t.getMonth()] + ' ' + t.getFullYear() + ' · باقي ' + left + ' يوم</small><h2>' + (g ? 'هدفك ' + big(g) + ' ر.س' : 'مبيعاتك هالشهر') + '</h2><p>' + say + '</p></div><div class="wdhv"><span>اللي حققته</span><div class="wdkv">' + cu(done) + '<em>ر.س</em></div><div class="wdkf"><small>' + ok.length + ' طلب · عمولتك ' + money(done * rate() / 100) + ' ر.س</small></div></div>' +
      (g ? '<div class="wdring" data-tip="' + big(done) + ' من ' + big(g) + ' ر.س"><svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="50" class="bg"/><circle cx="60" cy="60" r="50" class="fg" style="--p:' + pc + '"/></svg><div><b class="num">' + pc + '%</b><small>من الهدف</small></div></div>' : '') + '</section>';
    const k4 = '<div class="wdks">' + kpi({ label: g ? 'باقي على الهدف' : 'متوسط اليوم', icon: 'star', value: g ? Math.max(0, g - done) : avg, unit: 'ر.س', sub: g ? (done >= g ? 'وصلت 🎉' : 'تحتاج ' + money(need) + ' باليوم') : 'من أول الشهر' }) + kpi({ label: 'التوقع لآخر الشهر', icon: 'spark', value: proj, unit: 'ر.س', sub: 'على متوسط ' + money(avg) + ' باليوم' }) + kpi({ label: 'أفضل يوم', icon: 'cal', value: by[best] || 0, unit: 'ر.س', sub: by[best] ? dayLbl(best) : 'للحين ما فيه' }) + kpi({ label: 'أيام فيها بيع', icon: 'check', value: active, sub: 'من ' + days.length + ' يوم مرّت' }) + '</div>';
    const chart = cardH('مسيرتك نحو الهدف', 'reports', g ? '<span class="wdtag">الخط المتقطع = المفروض توصله</span>' : '', areaChart(pts, { unit: 'ر.س' }));
    return hero + k4 + chart;
  }

  // حاسبة الطلب
  const cq = () => ui.waCalc || (ui.waCalc = { rows: [{ n: '', p: '', q: 1 }], d: '', dt: '%', s: '' });
  const calcTot = () => { const c = cq(), sub = c.rows.reduce((a, r) => a + num(r.p) * (num(r.q) || 0), 0), dis = Math.min(sub, c.dt === '%' ? sub * num(c.d) / 100 : num(c.d)), tot = Math.max(0, sub - dis + num(c.s)); return { sub: r2(sub), dis: r2(dis), ship: r2(num(c.s)), tot: r2(tot), inst: r2(tot / 4) }; };
  const calcText = () => { const c = cq(), T = calcTot(), L = c.rows.filter(r => num(r.p)).map(r => '• ' + (r.n || 'صنف') + (num(r.q) > 1 ? ' × ' + num(r.q) : '') + ': ' + money(num(r.p) * num(r.q)) + ' ر.س');
    return ['ملخص طلبك من كسوة قماش 🌷'].concat(L, T.dis ? ['الخصم: ' + money(T.dis) + '- ر.س'] : [], T.ship ? ['الشحن: ' + money(T.ship) + ' ر.س'] : [], ['الإجمالي: ' + money(T.tot) + ' ر.س (شامل الضريبة)', 'أو قسّطها على 4 دفعات مع تمارا أو تابي: ' + money(T.inst) + ' ر.س للدفعة']).join('\n'); };
  function calcV() {
    const c = cq(), T = calcTot();
    const rows = c.rows.map((r, i) => '<div class="wdcr"><input data-cr="' + i + '" data-k="n" value="' + esc(r.n) + '" placeholder="الصنف (اختياري)"><input data-cr="' + i + '" data-k="p" value="' + esc(r.p) + '" inputmode="decimal" placeholder="السعر"><input data-cr="' + i + '" data-k="q" value="' + esc(r.q) + '" inputmode="numeric" placeholder="الكمية"><button class="btn sm" data-cx="' + i + '" title="حذف السطر" aria-label="حذف السطر"' + (c.rows.length < 2 ? ' disabled' : '') + '>' + icon('trash') + '</button></div>').join('');
    const left = cardH('الأصناف', 'price', '<button class="btn sm" id="waCA">' + icon('plus') + 'سطر</button>', '<div class="wdch"><span>الصنف</span><span>السعر</span><span>الكمية</span><span></span></div>' + rows +
      '<div class="grid g2"><label class="f">الخصم<span class="row"><input id="waCD" value="' + esc(c.d) + '" inputmode="decimal" placeholder="0"><span class="vseg"><button class="' + (c.dt === '%' ? 'on' : '') + '" data-dt="%">٪</button><button class="' + (c.dt === 'r' ? 'on' : '') + '" data-dt="r">ر.س</button></span></span></label><label class="f">الشحن<input id="waCS2" value="' + esc(c.s) + '" inputmode="decimal" placeholder="0"></label></div><p class="small mute">الأسعار شاملة الضريبة.</p>');
    const right = cardH('الإجمالي', 'cash', '', '<dl class="wdcs"><dt>المجموع</dt><dd id="cS" class="num">' + money(T.sub) + '</dd><dt>الخصم</dt><dd id="cD" class="num">' + money(T.dis) + '</dd><dt>الشحن</dt><dd id="cH" class="num">' + money(T.ship) + '</dd></dl><div class="wdct"><span>الإجمالي</span><b id="cT" class="num">' + money(T.tot) + '</b><em>ر.س</em></div><div class="wdci">' + icon('split') + '<span>تمارا أو تابي على 4 دفعات</span><b id="cI" class="num">' + money(T.inst) + '</b></div>' +
      '<div class="wdfa"><button class="btn" id="waCC">' + icon('clip') + 'نسخ الملخص</button><a class="btn wdpri" id="waCW" href="' + esc(waTo('', calcText())) + '" target="_blank" rel="noopener">' + icon('wa') + 'إرسال للعميل</a><button class="btn pri" id="waCO">' + icon('plus') + 'سجّله طلب</button><button class="btn" id="waCR">' + icon('sync') + 'من جديد</button></div>');
    return '<div class="wdg wdg-c"><div>' + left + '</div><div>' + right + '</div></div>';
  }
  function calcB(m) {
    const c = cq(), upd = () => { const T = calcTot(); [['#cS', T.sub], ['#cD', T.dis], ['#cH', T.ship], ['#cT', T.tot], ['#cI', T.inst]].forEach(([id, v]) => { const e = $(id, m); if (e) e.textContent = money(v); }); const w = $('#waCW', m); if (w) w.href = waTo('', calcText()); };
    $$('[data-cr]', m).forEach(i => i.oninput = () => { c.rows[+i.dataset.cr][i.dataset.k] = i.value; upd(); });
    const dd = $('#waCD', m); if (dd) dd.oninput = () => { c.d = dd.value; upd(); };
    const ss = $('#waCS2', m); if (ss) ss.oninput = () => { c.s = ss.value; upd(); };
    $$('[data-dt]', m).forEach(b => b.onclick = () => { c.dt = b.dataset.dt; redraw(); });
    $$('[data-cx]', m).forEach(b => b.onclick = () => { c.rows.splice(+b.dataset.cx, 1); redraw(); });
    const ca = $('#waCA', m); if (ca) ca.onclick = () => { c.rows.push({ n: '', p: '', q: 1 }); redraw(); const z = $$('[data-k="n"]'); if (z.length) z[z.length - 1].focus(); };
    const cc = $('#waCC', m); if (cc) cc.onclick = () => copyT(calcText());
    const cr = $('#waCR', m); if (cr) cr.onclick = () => { ui.waCalc = null; redraw(); };
    const co = $('#waCO', m); if (co) co.onclick = () => { const T = calcTot(); if (!T.tot) return toast('اكتب سعر صنف أول', true); edit(null, { amount: T.tot, items: c.rows.filter(r => num(r.p)).map(r => (r.n || 'صنف') + (num(r.q) > 1 ? ' × ' + num(r.q) : '')).join('، ') }); };
  }
  // ملخص الأونلاين (الواتساب) لأي فترة: تستخدمه اللوحة المباشرة ونظرة عامة
  const OLC = {};
  const olSum = L => { const ok = L.filter(o => !off(o)), by = new Map(); ok.forEach(o => { const id = o.seller_id || 'n:' + (o.seller_name || ''), x = by.get(id) || { id: o.seller_id, name: who(o), total: 0, n: 0 }; x.total += +o.amount; x.n++; by.set(id, x); }); return { total: ok.reduce((a, o) => a + +o.amount, 0), n: ok.length, sellers: [...by.values()].sort((a, b) => b.total - a.total) }; };
  K.onlineFetch = (from, to) => can('admin', 'accountant') ? ask('wa_list', from, to).then(olSum).catch(() => null) : Promise.resolve(null);
  K.online = (from, to) => {
    if (!can('admin', 'accountant', 'branch_manager')) return null;
    const k = from + '|' + to, c = OLC[k]; if (c && c.at > Date.now() - 60000) return c.v;
    if (!c || !c.busy) { OLC[k] = Object.assign(c || {}, { busy: true }); ask('wa_list', from, to).then(L => { const ok = L.filter(o => !off(o)), by = new Map(); ok.forEach(o => { const id = o.seller_id || 'n:' + (o.seller_name || ''), x = by.get(id) || { id: o.seller_id, name: who(o), total: 0, n: 0, last: null }; x.total += +o.amount; x.n++; if (!x.last || (o.created_at || o.day) > x.last) x.last = o.created_at || o.day; by.set(id, x); });
      OLC[k] = { at: Date.now(), v: { total: ok.reduce((a, o) => a + +o.amount, 0), n: ok.length, last: ok.reduce((a, o) => !a || (o.created_at || '') > a ? o.created_at : a, null), sellers: [...by.values()].sort((a, b) => b.total - a.total), list: ok } }; if (['live', 'dash', 'reports', 'boss'].includes(App.view) && !$('.modal')) { App.keepScroll = true; K.render(); } }).catch(() => { OLC[k] = { at: Date.now(), v: null }; }); }
    return c ? c.v : null;
  };
  // ---------- إضافة وتعديل ----------
  const shrink = (file, max, q) => new Promise((ok, no) => { const i = new Image(), u = URL.createObjectURL(file); i.onload = () => { const k = Math.min(1, max / Math.max(i.width, i.height)), c = document.createElement('canvas'); c.width = Math.round(i.width * k); c.height = Math.round(i.height * k); c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); URL.revokeObjectURL(u); c.toBlob(b => b ? ok(b) : no(new Error('img')), 'image/jpeg', q); }; i.onerror = () => { URL.revokeObjectURL(u); no(new Error('img')); }; i.src = u; });
  async function upReceipt(f) { const pdf = f.type === 'application/pdf'; if (pdf && f.size > 8e6) throw { userMessage: 'الملف أكبر من 8 ميجا' }; const b = pdf ? f : await shrink(f, 1800, 0.85).catch(() => { throw { userMessage: 'تعذر فتح الصورة. جرّب صورة JPG' }; }); return API.uploadWa(b, pdf ? 'application/pdf' : 'image/jpeg'); }
  // الإشعارات: الطلبات اللي تحتاج متابعة
  function bellSheet() {
    const F = (M.list || []).filter(needs).slice(0, 12);
    const d = modal('<div class="wxsh"><header><b>' + icon('bell') + 'الإشعارات</b><button class="wxrvb" data-close aria-label="إغلاق">' + icon('close') + '</button></header>' + (F.length ? '<p class="mute small">طلبات تحتاج منك متابعة</p><ul class="wxnl">' + F.map((o, i) => '<li data-o="' + o.id + '" style="--i:' + i + '">' + K.avatar({ full_name: o.customer_name || '؟' }) + '<div><b>' + esc(o.customer_name || o.phone || o.no) + '</b><small>' + why(o).join(' · ') + ' · ' + relDay(o.day) + '</small></div><span class="num">' + money(o.amount) + '</span></li>').join('') + '</ul><button class="btn wdpri wxshb" id="nAll">' + icon('clip') + 'كل الطلبات اللي تحتاج متابعة</button>' : '<div class="wdok">' + icon('check') + '<b>ما فيه إشعارات</b><span>كل طلباتك مكتملة ومدفوعة 👌</span></div>') + '</div>', { noFocus: true });
    d.el.classList.add('wxshm');
    $$('[data-o]', d.el).forEach(li => li.onclick = () => { d.close(); edit((M.list || []).find(o => o.id === li.dataset.o)); });
    const al = $('#nAll', d.el); if (al) al.onclick = () => { d.close(); location.hash = solo() ? 'wa_follow' : 'wa'; if (!solo()) { ui.waTab = 'follow'; K.render(); } };
  }
  // ملفي
  function meSheet() {
    const m_ = me(), ok = (M.list || []).filter(o => !off(o) && o.day >= mStart()), ms = ok.reduce((a, o) => a + +o.amount, 0), g = goalOf(m_.id), pc = g ? Math.min(100, Math.round(ms * 100 / g)) : 0;
    const go = (h, ic, l) => '<button data-h="' + h + '">' + icon(ic) + '<span>' + l + '</span><svg class="wxddc" viewBox="0 0 24 24"><path d="m15 6-6 6 6 6"/></svg></button>';
    const d = modal('<div class="wxsh"><header><b>' + icon('mine') + 'ملفي</b><button class="wxrvb" data-close aria-label="إغلاق">' + icon('close') + '</button></header><div class="wxmeh">' + K.avatar(m_) + '<div><b>' + esc(m_.full_name) + '</b><small>' + (m_.wa_only ? 'مبيعات الواتساب' : esc(K.ROLE ? K.ROLE[m_.role] || '' : '')) + ' · ' + esc(K.branchName(m_.branch_id) || 'كسوة قماش') + '</small></div></div>' +
      '<div class="wxmes"><div><small>مبيعات الشهر</small><b class="num">' + big(ms) + '</b></div><div><small>عمولتك</small><b class="num">' + money(ms * rate() / 100) + '</b></div><div><small>' + (g ? 'من الهدف' : 'طلبات الشهر') + '</small><b class="num">' + (g ? pc + '%' : ok.length) + '</b></div></div>' +
      '<nav class="wxmen">' + go('wa_rep', 'reports', 'تقاريري') + go('wa_goal', 'star', 'أهدافي') + go('wa_com', 'percent', 'عمولتي') + (API.live ? '<button data-x="chp">' + icon('key') + '<span>تغيير كلمة المرور</span></button>' : '') + '<button data-x="out" class="bad">' + icon('out') + '<span>' + (API.live ? 'تسجيل الخروج' : 'تبديل المستخدم') + '</span></button></nav></div>', { noFocus: true });
    d.el.classList.add('wxshm');
    $$('[data-h]', d.el).forEach(b => b.onclick = () => { d.close(); const h = b.dataset.h; if (solo()) location.hash = h; else { ui.waTab = { wa_rep: 'rep', wa_goal: 'goal', wa_com: 'com' }[h]; K.render(); } });
    $$('[data-x]', d.el).forEach(b => b.onclick = () => { d.close(); const t = document.getElementById(b.dataset.x); if (t) t.click(); });
  }
  // عرض الإيصال داخل البرنامج: صورة تتكبر باللمس أو ملف PDF، مع مشاركة وتنزيل
  async function openReceipt(path) {
    const pdf = /\.pdf$/i.test(path || ''), d = modal('<div class="wxrv"><header><b>' + icon('invoices') + 'إيصال الدفع</b><span><a class="wxrvb" id="rvS" hidden aria-label="مشاركة">' + icon('up') + '</a><a class="wxrvb" id="rvD" download aria-label="تنزيل">' + icon('down') + '</a><button class="wxrvb" data-close aria-label="إغلاق">' + icon('close') + '</button></span></header><div class="wxrvc" id="rvC"><div class="wxrvl"><i></i><span>جاري فتح الإيصال…</span></div></div><small class="wxrvh">' + (pdf ? '' : 'كبّر الصورة بإصبعين أو اضغط عليها مرتين') + '</small></div>', { noFocus: true });
    d.el.classList.add('wxrvm');
    try {
      const u = await API.waUrl(path), c = $('#rvC', d.el), dl = $('#rvD', d.el); dl.href = u;
      if (pdf) c.innerHTML = '<iframe src="' + esc(u) + '" title="الإيصال"></iframe>';
      else { c.innerHTML = '<img src="' + esc(u) + '" alt="صورة الإيصال">'; const im = $('img', c); let z = false; im.ondblclick = () => { z = !z; im.classList.toggle('z', z); }; im.onload = () => c.classList.add('ok'); }
      if (navigator.share && navigator.canShare) { const sh = $('#rvS', d.el); sh.hidden = false; sh.onclick = async e => { e.preventDefault(); try { const bl = await (await fetch(u)).blob(), f = new File([bl], 'إيصال' + (pdf ? '.pdf' : '.jpg'), { type: bl.type }); if (navigator.canShare({ files: [f] })) await navigator.share({ files: [f] }); else await navigator.share({ url: u }); } catch (x) { /* */ } }; }
    } catch (e) { d.close(); toast(e.userMessage || 'تعذر فتح الإيصال', true); }
  }
  function edit(o, pre) {
    pre = pre || {};
    const mine = !o || o.seller_id === me().id || boss();
    const sel = (id, map, cur, none) => '<select id="' + id + '"' + (mine ? '' : ' disabled') + '>' + (none ? '<option value="">' + none + '</option>' : '') + Object.entries(map).map(([k, l]) => '<option value="' + k + '"' + (cur === k ? ' selected' : '') + '>' + l + '</option>').join('') + '</select>';
    const staff = st().staff.filter(s => s.active !== false && ['salesperson', 'branch_manager', 'cashier'].includes(s.role));
    const bs = st().branches.filter(b => b.active !== false), legacyB = o && o.legacy && o.legacy.branch;
    const dis = mine ? '' : ' disabled';
    const chips = (id, list, cur, cls) => '<input type="hidden" id="' + id + '" value="' + esc(cur || '') + '"><div class="wxch ' + (cls || '') + '" data-for="' + id + '" role="radiogroup">' + list.map(([k, l, ic, lg]) => '<button type="button" role="radio" data-v="' + k + '" aria-label="' + esc(l) + '" title="' + esc(l) + '" class="c-' + (k || 'none') + (lg ? ' lg' : '') + (k === (cur || '') ? ' on' : '') + '" aria-checked="' + (k === (cur || '')) + '"' + dis + '>' + (lg ? '<b class="wxlg"><img src="' + esc(lg) + '" alt="' + esc(l) + '" decoding="async"></b>' : k === 'applepay' ? '<b class="wxap">' + icon('card') + 'Apple Pay</b>' : ic ? icon(ic) : '<i></i>') + (lg || k === 'applepay' ? '' : '<span>' + l + '</span>') + '</button>').join('') + '</div>';
    const PMI = { transfer: 'bank', tamara: 'split', tabby: 'split', applepay: 'card', mada: 'card', visa: 'card', link: 'globe', cash: 'cash', cod: 'cash' }, PMN = { applepay: /apple|أبل|ابل/i, stc: /stc/i }, PML = k => ((st().payment_methods || []).find(m => m.logo_url && (m.code === (k === 'stc' ? 'stcpay' : k) || (PMN[k] && PMN[k].test(m.code + ' ' + m.name)))) || {}).logo_url || '';
    const stNow = o ? o.status : 'shipped', stL = Object.entries(ST).filter(([k]) => !['returned', 'cancelled'].includes(k) || k === stNow);
    const dd = (id, lab, ic, list, cur, av) => { const c = list.find(x => x[0] === (cur || '')) || list[0];
      return '<div class="wxdd" data-dd="' + id + '"><span class="wxddl">' + lab + '</span><input type="hidden" id="' + id + '" value="' + esc(c[0]) + '"><button type="button" class="wxddb" aria-haspopup="listbox" aria-expanded="false"' + dis + '>' + (av ? K.avatar({ full_name: c[1] }) : icon(ic)) + '<span><b>' + esc(c[1]) + '</b>' + (c[2] ? '<small>' + esc(c[2]) + '</small>' : '') + '</span><svg class="wxddc" viewBox="0 0 24 24"><path d="m6 9 6 6 6-6"/></svg></button>' +
        '<div class="wxddp" role="listbox" hidden>' + list.map(([k, l, sub], i) => '<button type="button" role="option" data-k="' + esc(k) + '" style="--i:' + i + '" class="' + (k === c[0] ? 'on' : '') + '">' + (av ? K.avatar({ full_name: l }) : icon(k ? ic : 'minus')) + '<span><b>' + esc(l) + '</b>' + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</span><svg class="wxddt" viewBox="0 0 24 24"><path d="M20 6 9 17l-5-5"/></svg></button>').join('') + '</div></div>'; };
    const sec = (t, ic, body, cls) => { const lk = o && mine && /lockable/.test(cls || ''); return '<section class="wxes ' + (cls || '') + (lk ? ' lock' : '') + '"><h3>' + icon(ic) + t + (lk ? '<button type="button" class="wxunl">' + icon('pen') + 'تعديل</button>' : '') + '</h3>' + body + '</section>'; };
    const nm0 = o ? o.customer_name || '' : pre.customer_name || '', am0 = o ? o.amount : pre.amount || '';
    const d = modal('<header class="wxeh"><div class="wxeht"><span>' + (o ? 'تعديل طلب' : 'طلب واتساب جديد') + '</span><small>' + (o ? esc(o.no) + ' · ' + esc(who(o)) : 'سجّل الطلب أول ما يتأكد') + '</small></div><button type="button" class="wxex" data-close aria-label="إغلاق">' + icon('close') + '</button>' +
      '<div class="wxepv"><span class="wxeav" id="wxAv">' + esc((nm0.trim()[0] || '؟')) + '</span><div><b id="wxNm">' + esc(nm0 || 'عميل جديد') + '</b><small id="wxPh" dir="ltr">' + esc(fmtPh(o ? o.phone : pre.phone) || 'بدون جوال') + '</small></div><div class="wxeam"><b class="num" id="wxAm">' + (am0 ? money(am0) : '0.00') + '</b><em>ر.س</em></div></div></header>' +
      '<div class="wxeb">' +
      sec('العميل', 'customers', '<div class="grid g2"><label class="f wxi">' + icon('customers') + '<input id="wc" list="wxCL" value="' + esc(nm0) + '" placeholder="اسم العميل" autocomplete="off"' + dis + '></label><label class="f wxi">' + icon('wa') + '<input id="wph" dir="ltr" inputmode="tel" value="' + esc(o ? o.phone || '' : pre.phone || '') + '" placeholder="05x xxx xxxx"' + dis + '><a class="wxwa" id="wxWa" target="_blank" rel="noopener" hidden aria-label="فتح محادثة واتساب">' + icon('wa') + '</a></label></div><datalist id="wxCL">' + (CU.list || []).slice(0, 400).map(c => '<option value="' + esc(c.name || '') + '">' + esc(fmtPh(c.phone) || '') + '</option>').join('') + '</datalist><div class="wxsug" id="wxSug"></div>') +
      sec('الطلب', 'tag', '<label class="f wxi">' + icon('note') + '<input id="wi" value="' + esc(o ? o.items || '' : pre.items || '') + '" placeholder="المنتج، مثلاً: مخمل استرتش 3 متر"' + dis + '></label><div class="wxamt"><label class="f">المبلغ (ر.س)<span class="wxam"><input id="wa" inputmode="decimal" dir="ltr" value="' + am0 + '" placeholder="0"' + dis + '></span></label><label class="f">التاريخ<input id="wd" type="date" value="' + (o ? o.day : K.today()) + '" max="' + K.today() + '"' + dis + '></label></div>') +
      sec('الدفع', 'card', '<small class="wxl">طريقة الدفع</small>' + chips('wm', Object.entries(PM).map(([k, l]) => [k, l, PMI[k] || 'wallet', PML(k)]).concat([['', 'غير محددة', 'odd']]), o ? o.pay_method || '' : 'transfer', 'k-pm') + '<small class="wxl">حالة الدفع</small>' + chips('wps', Object.entries(PS).map(([k, l]) => [k, l]), o ? o.pay_status : 'paid', 'k-ps') +
        '<div class="wxrz' + (o && o.has_receipt ? ' has' : '') + '" id="wxRz"><label class="wxdrop">' + icon('camera') + '<span><b id="wxRt">' + (o && o.receipt ? 'الإيصال مرفوع' : 'صورة إيصال التحويل') + '</b><small id="wxRs">' + (mine ? 'اضغط وارفع صورة أو PDF' : '') + '</small></span>' + (mine ? '<input type="file" id="wrf" accept="image/*,application/pdf" hidden>' : '') + '<img id="wxRi" alt="" hidden></label><div class="wxrc"><label class="sw"><input type="checkbox" id="wr"' + (o && o.has_receipt ? ' checked' : '') + dis + '><span></span>استلمت الإيصال</label><span class="row" id="wrb">' + (o && o.receipt ? '<button type="button" class="btn sm" id="wrv">' + icon('eye') + 'عرض</button>' : '') + '</span></div></div>', 'lockable') +
      sec('حالة الطلب', 'transfers', chips('ws', stL.map(([k, l]) => [k, l]), stNow, 'k-st') +
        '<div class="grid g2">' + dd('wb', 'فرع التجهيز', 'home', [['', legacyB ? legacyB : 'بدون فرع', 'من المستودع أو غير محدد']].concat(bs.map(b => [b.id, b.name, b.city || ''])), o ? o.branch_id || '' : '') +
        (boss() ? dd('wsl', 'البائع', 'staff', [['', o && !o.seller_id ? who(o) : 'اختر البائع', '']].concat(staff.map(s => [s.id, s.full_name, K.branchName(s.branch_id) || ''])), o ? o.seller_id || '' : '', 1) : '') + '</div>' +
        '<label class="f wxi">' + icon('pen') + '<input id="wnt" value="' + esc(o ? o.note || '' : '') + '" placeholder="ملاحظة (اختياري)"' + dis + '></label>', 'lockable') +
      (o && mine ? '<div class="wxeo">' + (off(o) ? '<button type="button" class="btn" data-st="shipped">' + icon('goback') + 'إرجاعه طلب عادي</button>' : '<button type="button" class="btn" id="wxPart">' + icon('ret') + (+o.returned_amount ? 'تعديل المرتجع الجزئي' : 'مرتجع جزئي') + '</button><button type="button" class="btn" data-st="returned">' + icon('ret') + 'مرتجع كامل</button><button type="button" class="btn" data-st="cancelled">' + icon('close') + 'إلغاء الطلب</button>') + (can('admin') ? '<button type="button" class="btn red" data-st="deleted">' + icon('trash') + 'حذف</button>' : '') + '</div>' : '') +
      '</div>' + (mine ? '<footer class="wxef"><button type="button" class="wxsave" id="wok"><span>' + icon('check') + (o ? 'حفظ التعديل' : 'إضافة الطلب') + '</span><b class="num" id="wxSv">' + (am0 ? money(am0) + ' ر.س' : '') + '</b></button></footer>' : ''), { wide: true, noFocus: !!o });
    d.el.classList.add('wxem');
    // تفاعل حي
    const $d = id => $('#' + id, d.el), live = () => { const nm = $d('wc').value.trim(), ph = $d('wph').value, am = num($d('wa').value), w = waLink(ph);
      $d('wxAv').textContent = nm[0] || '؟'; $d('wxNm').textContent = nm || 'عميل جديد'; $d('wxPh').textContent = fmtPh(ph) || 'بدون جوال'; const A = $d('wxAm'); if (A.textContent !== money(am)) { A.textContent = money(am); A.classList.remove('pop'); void A.offsetWidth; A.classList.add('pop'); }
      const sv = $d('wxSv'); if (sv) sv.textContent = am ? money(am) + ' ر.س' : ''; const wa_ = $d('wxWa'); if (wa_) { wa_.hidden = !w; if (w) wa_.href = w; }
      const q = nm.length >= 2 ? nm : digits(ph).replace(/\D/g, '').length >= 4 ? digits(ph).replace(/\D/g, '') : ''; const sg = $d('wxSug');
      const L = !o && q ? (CU.list || []).filter(c => (String(c.name || '').includes(q) || String(c.phone || '').includes(q)) && !(c.name === nm && c.phone === ph)).slice(0, 3) : [];
      sg.innerHTML = L.map((c, i) => '<button type="button" data-sg="' + i + '" style="--i:' + i + '">' + K.avatar({ full_name: c.name || '؟' }) + '<span><b>' + esc(c.name || 'بدون اسم') + '</b><small dir="ltr">' + esc(fmtPh(c.phone)) + '</small></span><em>' + c.orders + ' طلب</em></button>').join('');
      $$('[data-sg]', sg).forEach(b => b.onclick = () => { const c = L[+b.dataset.sg]; $d('wc').value = c.name || ''; $d('wph').value = c.phone || ''; live(); toast('عميل سابق: ' + (c.name || '')); }); };
    ['wc', 'wph', 'wa'].forEach(id => { const e = $d(id); if (e) e.addEventListener('input', live); }); live();
    if (!CU.list && !CU.err) loadCU();
    $$('.wxunl', d.el).forEach(b => b.onclick = () => { const sc = b.closest('.wxes'); sc.classList.remove('lock'); sc.classList.add('unl'); b.remove(); });
    $$('[data-dd]', d.el).forEach(w => { const b = $('.wxddb', w), pnl = $('.wxddp', w), tg = on => { pnl.hidden = !on; w.classList.toggle('open', on); b.setAttribute('aria-expanded', on); if (on) setTimeout(() => { const r = pnl.getBoundingClientRect(); if (r.bottom > innerHeight - 90) pnl.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }, 30); };
      b.onclick = () => { $$('[data-dd].open', d.el).forEach(x => { if (x !== w) { $('.wxddp', x).hidden = true; x.classList.remove('open'); } }); tg(pnl.hidden); };
      $$('[data-k]', pnl).forEach(it => it.onclick = () => { $('#' + w.dataset.dd, d.el).value = it.dataset.k; $$('[data-k]', pnl).forEach(x => x.classList.toggle('on', x === it)); const sp = $('span', b); sp.innerHTML = $('span', it).innerHTML; const ic_ = b.firstElementChild; if (ic_ && ic_.tagName !== 'SPAN') ic_.replaceWith(it.firstElementChild.cloneNode(true)); b.classList.remove('pk'); void b.offsetWidth; b.classList.add('pk'); try { navigator.vibrate && navigator.vibrate(8); } catch (e) { /* */ } tg(false); }); });
    $$('.wxch', d.el).forEach(g => $$('button', g).forEach(bt => bt.onclick = () => { $$('button', g).forEach(x => { x.classList.remove('on'); x.setAttribute('aria-checked', 'false'); }); bt.classList.add('on'); bt.setAttribute('aria-checked', 'true'); $('#' + g.dataset.for, d.el).value = bt.dataset.v; try { navigator.vibrate && navigator.vibrate(8); } catch (e) { /* */ }
      if (g.dataset.for === 'wm' && bt.dataset.v !== 'transfer' && !$d('wr').checked) $d('wxRz').classList.add('dim'); else if (g.dataset.for === 'wm') $d('wxRz').classList.remove('dim'); }));
    if ((o ? o.pay_method : 'transfer') !== 'transfer' && !(o && o.has_receipt)) $d('wxRz').classList.add('dim');
    if (!o) setTimeout(() => { const f = $d('wc'); if (f && matchMedia('(hover:hover)').matches) f.focus(); }, 380);
    const v = id => ($('#' + id, d.el) || {}).value || '';
    let pend = null; const rv = () => { const b = $('#wrv', d.el); if (b) b.onclick = () => openReceipt(o.receipt); }; rv();
    const rf = $('#wrf', d.el), rz = $d('wxRz'), shot = f => { const im = $d('wxRi'); if (/^image\//.test(f.type)) { im.src = URL.createObjectURL(f); im.hidden = false; } $d('wxRt').textContent = f.type === 'application/pdf' ? 'ملف PDF جاهز' : 'الإيصال جاهز'; $d('wxRs').textContent = f.name.slice(0, 28); rz.classList.add('has'); rz.classList.remove('dim'); };
    if (rf) rf.onchange = async () => { const f = rf.files[0]; if (!f) return; $('#wr', d.el).checked = true; shot(f);
      if (!o) { pend = f; return; }
      rz.classList.add('busy'); try { const path = await upReceipt(f); await run('wa_receipt', o.id, path); o.receipt = path; o.has_receipt = true; toast('انحفظ الإيصال'); $d('wxRt').textContent = 'الإيصال مرفوع'; if (!$('#wrv', d.el)) $('#wrb', d.el).insertAdjacentHTML('afterbegin', '<button type="button" class="btn sm" id="wrv">' + icon('eye') + 'عرض</button>'); rv(); load(true); } catch (e) { toast(e.userMessage || e.message || 'تعذر رفع الإيصال', true); } finally { rz.classList.remove('busy'); rf.value = ''; } };
    const ok = $('#wok', d.el); if (ok) ok.onclick = async () => {
      const p = { id: o ? o.id : '', customer_name: v('wc'), phone: digits(v('wph')).replace(/\s/g, ''), items: v('wi'), amount: num(v('wa')), day: v('wd'), pay_method: v('wm'), status: v('ws'), pay_status: v('wps'), branch_id: v('wb'), note: v('wnt'), has_receipt: $('#wr', d.el).checked, seller_id: boss() ? v('wsl') || (o ? o.seller_id || '' : '') : '' };
      if (!p.amount) return toast('اكتب مبلغ الطلب', true); if (boss() && !p.seller_id && !(o && o.seller_name)) return toast('اختر البائع', true);
      if (!p.customer_name && !p.phone) return toast('اكتب اسم العميل أو جواله', true);
      ok.disabled = true; ok.classList.add('busy'); try { const id = await run('wa_save', p); if (pend && id) { try { await run('wa_receipt', id, await upReceipt(pend)); } catch (e) { toast('انضاف الطلب، بس الإيصال ما انرفع: ' + (e.userMessage || e.message || ''), true); } } ok.classList.remove('busy'); ok.classList.add('done'); await new Promise(r => setTimeout(r, 450)); d.close(); toast(o ? 'انحفظ التعديل' : 'انضاف الطلب'); load(true); M.key = ''; CU.list = null; CO.data = null; if (onWa()) redraw(); } catch (e) { ok.disabled = false; ok.classList.remove('busy'); }
    };
    const pb = $('#wxPart', d.el); if (pb) pb.onclick = () => partReturn(o, () => { d.close(); load(true); });
    $$('[data-st]', d.el).forEach(b => b.onclick = async () => {
      const s = b.dataset.st; if (s === 'deleted' && !confirm('حذف الطلب ' + o.no + ' نهائياً من القائمة؟')) return;
      try { await run('wa_set', o.id, s); d.close(); toast(s === 'deleted' ? 'انحذف الطلب' : s === 'returned' ? 'تسجل مرتجع' : s === 'cancelled' ? 'انلغى الطلب' : 'رجع طلب عادي'); load(true); } catch (e) { /* */ }
    });
  }

  // ---------- تقرير الطلبات اليومي: الواتساب والمتجر الإلكتروني طلب طلب ----------
  async function ordersReport(p) {
    toast('جاري تجهيز تقرير الطلبات…');
    const team = boss() || !!me().wa_only;
    const [L0, Z0, ML] = await Promise.all([ask(team ? 'wa_team_list' : 'wa_list', p.from, p.to).catch(() => ask('wa_list', p.from, p.to)), ask('zid_split', p.from, p.to).catch(() => []), K.mistFetch ? K.mistFetch(p.from, p.to) : Promise.resolve([])]);
    const W = (L0 || []).filter(o => !off(o)), Wx = (L0 || []).filter(off), Z = (Z0 || []).filter(z => z.channel === 'store' && !z.cancelled && z.total != null);
    if (!W.length && !Z.length) return toast('ما فيه طلبات في هالفترة', true);
    const wT = W.reduce((a, o) => a + +o.amount, 0), zT = Z.reduce((a, z) => a + +z.total, 0), tot = wT + zT, sn = o => K.staffName(o.seller_id) || o.seller_name || 'بدون بائع';
    const tmx = t => t ? new Date(t).toLocaleTimeString('en-GB', { timeZone: 'Asia/Riyadh', hour: '2-digit', minute: '2-digit' }) : '';
    const one = p.from === p.to, when = one ? longDay(p.from) : 'من ' + longDay(p.from) + ' إلى ' + longDay(p.to), title = 'تقرير الطلبات · ' + perTitle(p);
    const byS = new Map(); W.forEach(o => { const k = sn(o), g = byS.get(k) || [0, 0]; g[0]++; g[1] += +o.amount; byS.set(k, g); });
    const byM = new Map(); W.forEach(o => { const k = PM[o.pay_method] || 'غير محددة', g = byM.get(k) || [0, 0]; g[0]++; g[1] += +o.amount; byM.set(k, g); }); Z.forEach(z => { const k = (z.method || 'المتجر') + ' (متجر)', g = byM.get(k) || [0, 0]; g[0]++; g[1] += +z.total; byM.set(k, g); });
    const zi = z => String(z.items || '').replace(/[،\s]+$/, '').replace(/ (\d+)،\s*/g, ' ×$1، ').replace(/ (\d+)$/, ' ×$1');
    const rows = W.map(o => ({ t: o.created_at || o.day + 'T12:00:00', r: [NN(esc(String(o.day).slice(5))) + ' ' + NN(tmx(o.created_at)), '<b>' + esc(o.no || '') + '</b>', esc(o.customer_name || o.phone || '—'), esc(o.items || '—'), 'واتساب · ' + esc(sn(o)), esc(PM[o.pay_method] || '—'), NN(money(o.amount)) + (+o.returned_amount ? '<br><small>مرتجع ' + money(o.returned_amount) + '</small>' : '')] }))
      .concat(Z.map(z => ({ t: z.at || z.day + 'T12:00:00', r: [NN(esc(String(z.day).slice(5))) + ' ' + NN(tmx(z.at)), '<b>#' + esc(z.code) + '</b>', esc(z.customer || '—'), esc(zi(z) || '—'), '<b>المتجر الإلكتروني</b>', esc(z.method || '—'), NN(money(z.total))] }))).sort((a, b) => Date.parse(a.t) - Date.parse(b.t)).map(x => x.r);
    const kc = (l, v, sub, cls) => '<div class="wrk ' + (cls || '') + '"><span>' + l + '</span><b>' + v + '<small>ر.س</small></b>' + (sub ? '<em>' + sub + '</em>' : '') + '</div>';
    const B = [{ h: '<div class="wrc2"><div class="wrh"><img src="img/logo-white.png" alt=""><div class="wrht"><span class="wrhk">' + esc(perTitle(p)) + '</span><h1>تقرير الطلبات</h1><p>' + NN(when) + '</p></div></div>' +
        '<div class="wrks">' + kc('إجمالي الطلبات', NN(big(tot)), NN(W.length + Z.length) + ' طلب', 'hero') + kc('الواتساب', NN(big(wT)), NN(W.length) + ' طلب') + kc('المتجر الإلكتروني', NN(big(zT)), NN(Z.length) + ' طلب') + '</div>' +
        '<div class="wrmini"><span>ملغاة ومرتجعة <b>' + NN(Wx.length) + '</b></span><span>متوسط الطلب <b>' + NN(big(tot / Math.max(1, W.length + Z.length))) + '</b></span>' + (ML.length ? '<span>أخطاء التجهيز <b>' + NN(ML.length) + '</b></span>' : '') + '</div></div>' },
      { t: 'حسب البائع', c: 'wrt', head: ['البائع', 'الطلبات', 'المبيعات (ر.س)'], rows: [...byS.entries()].sort((a, b) => b[1][1] - a[1][1]).map(([k, g]) => ['<b>' + esc(k) + '</b>', NN(g[0]), NN(money(g[1]))]).concat(Z.length ? [['<b>المتجر الإلكتروني</b>', NN(Z.length), NN(money(zT))]] : []) },
      { t: 'حسب طريقة الدفع', c: 'wrt', head: ['الطريقة', 'الطلبات', 'المبلغ (ر.س)'], rows: [...byM.entries()].sort((a, b) => b[1][1] - a[1][1]).map(([k, g]) => [esc(k), NN(g[0]), NN(money(g[1]))]) },
      { nl: 1, t: 'الطلبات طلب طلب', c: 'wrt', head: ['الوقت', 'الطلب', 'العميل', 'المنتجات', 'المصدر', 'الدفع', 'المبلغ'], rows }]
      .concat(Wx.length ? [{ t: 'ملغاة ومرتجعة (ما تنحسب)', c: 'wrt', head: ['الطلب', 'العميل', 'البائع', 'الحالة', 'المبلغ'], rows: Wx.map(o => ['<b>' + esc(o.no || '') + '</b>', esc(o.customer_name || '—'), esc(sn(o)), esc(ST[o.status] || o.status), NN(money(o.amount))]) }] : [])
      .concat(K.mistBlocks ? K.mistBlocks(ML) : []);
    const nm = ('تقرير الطلبات - ' + (one ? p.from : p.from + ' إلى ' + p.to)).replace(/[\/:*?"<>|]/g, ' ');
    K.paper({ title: esc(title), sub: NN(W.length + Z.length) + ' طلب · ' + money(tot) + ' ر.س', html: () => K.layout(B, ['تقرير الطلبات', esc(perTitle(p))]), name: nm, wa: 'إرسال التقرير بالواتساب',
      note: title + '\n' + when + '\n\nإجمالي الطلبات: ' + money(tot) + ' ر.س (' + (W.length + Z.length) + ' طلب)\nالواتساب: ' + money(wT) + ' (' + W.length + ' طلب)\nالمتجر الإلكتروني: ' + money(zT) + ' (' + Z.length + ' طلب)\n' + [...byS.entries()].map(([k, g]) => '• ' + k + ': ' + money(g[1]) + ' (' + g[0] + ')').join('\n') + (K.mistText ? K.mistText(ML) : ''),
      side: '<div class="zl"><span>الواتساب</span>' + NN(money(wT)) + '<span>المتجر الإلكتروني</span>' + NN(money(zT)) + [...byS.entries()].slice(0, 5).map(([k, g]) => '<span>' + esc(k) + '</span>' + NN(money(g[1]))).join('') + '<b>الإجمالي</b><b class="n">' + money(tot) + '</b></div>' });
  }

  // ---------- مرتجع جزئي ----------
  function partReturn(o, done) {
    const full = +o.amount + (+o.returned_amount || 0), parts = String(o.items || '').split(/\s*[،,+\n]\s*|\s+و\s+/).map(x => x.trim()).filter(Boolean);
    const d = modal('<h2>مرتجع جزئي · ' + esc(o.no) + '</h2><p class="mute small">العميل رجّع جزء من الطلب. حدد اللي رجع واكتب مبلغه، وينقص من الطلب ومن المبيعات والعمولة. باقي الطلب يبقى محسوب.</p>' +
      '<div class="wxpr-sum"><div><small>مبلغ الطلب</small><b class="num">' + money(full) + '</b></div><div class="r"><small>المرتجع</small><b class="num" id="prR">' + money(+o.returned_amount || 0) + '</b></div><div class="n"><small>الصافي المحسوب</small><b class="num" id="prN">' + money(o.amount) + '</b></div></div>' +
      (parts.length > 1 ? '<small class="wxl">وش رجع من الطلب؟</small><div class="wxpr-it">' + parts.map((x, i) => '<label><input type="checkbox" data-pi="' + i + '"' + (String(o.return_note || '').includes(x) ? ' checked' : '') + '><span>' + esc(x) + '</span></label>').join('') + '</div>' : '') +
      '<label class="f"><span>مبلغ المرتجع (ر.س)</span><input id="prA" inputmode="decimal" class="num" value="' + (+o.returned_amount || '') + '" placeholder="مثلاً 150"></label>' +
      '<label class="f"><span>ملاحظة</span><input id="prT" value="' + esc(o.return_note || '') + '" placeholder="وش رجع وليش، مثلاً: رجّع الشيفون لأن اللون مختلف"></label>' +
      '<div class="row" style="justify-content:space-between;margin-top:14px">' + (+o.returned_amount ? '<button class="btn" id="prX">' + icon('goback') + 'إلغاء المرتجع الجزئي</button>' : '<span></span>') + '<span class="row"><button class="btn" id="prC">رجوع</button><button class="btn primary" id="prOk">' + icon('check') + 'حفظ المرتجع</button></span></div>');
    const A = $('#prA', d.el), T = $('#prT', d.el), upd = () => { const a = num(A.value); $('#prR', d.el).textContent = money(a); $('#prN', d.el).textContent = money(Math.max(0, full - a)); A.classList.toggle('bad', a >= full); };
    A.addEventListener('input', upd); upd();
    $$('[data-pi]', d.el).forEach(c => c.onchange = () => { const sel = $$('[data-pi]', d.el).filter(x => x.checked).map(x => parts[+x.dataset.pi]); T.value = sel.length ? 'رجّع: ' + sel.join('، ') : ''; });
    $('#prC', d.el).onclick = () => d.close();
    const save = async a => { try { await run('wa_return_part', o.id, a, T.value.trim()); d.close(); toast(a ? 'تسجل مرتجع جزئي ' + money(a) + ' ر.س' : 'انلغى المرتجع الجزئي'); done && done(); } catch (e) { toast(e.userMessage || e.message, true); } };
    const x = $('#prX', d.el); if (x) x.onclick = () => save(0);
    $('#prOk', d.el).onclick = () => { const a = num(A.value); if (!a) return toast('اكتب مبلغ المرتجع', true); if (a >= full) return toast('المبلغ لازم يكون أقل من ' + money(full) + '، وللمرتجع الكامل استخدم «مرتجع كامل»', true); save(a); };
    setTimeout(() => A.focus(), 300);
  }

  // ---------- تصدير ----------
  function exportCsv(list, pp) {
    const L = list || C.list || []; pp = pp || per(); if (!L.length) return toast('ما فيه طلبات للتصدير', true);
    const H = ['رقم الطلب', 'التاريخ', 'العميل', 'الجوال', 'المنتج', 'المبلغ', 'البائع', 'حالة الطلب', 'حالة الدفع', 'طريقة الدفع', 'ملاحظة'];
    const q = v => '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"';
    const t = '\ufeff' + [H].concat(L.map(o => [o.no, o.day, o.customer_name, o.phone, o.items, o.amount, who(o), ST[o.status], PS[o.pay_status], PM[o.pay_method] || '', o.note])).map(r => r.map(q).join(',')).join('\n');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([t], { type: 'text/csv;charset=utf-8' })); a.download = 'مبيعات الواتساب ' + pp.from + ' إلى ' + pp.to + '.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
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
    if (nz(name) === 'عمر') return S.find(s => s.full_name.trim() === 'عمرو') || null; // عمر في البرنامج القديم هو عمرو مدير فرع القصيم
    if (/^keswat/i.test(name)) return null; // حساب المتجر في البرنامج القديم، مو موظف
    return S.find(s => nz(s.full_name) === k) || S.find(s => String(s.full_name).trim().startsWith(String(name).trim() + ' ')) || null;
  }
  function branchOf(name) {
    const B = st().branches.filter(b => b.active !== false), k = nz(name).replace(/^فرع/, '');
    if (!k) return null; const hits = B.filter(b => nz(b.name).includes(k)); return hits.length === 1 ? hits[0] : null;
  }
  // إيصالات البرنامج القديم: من ملف «النسخة الشاملة» (ZIP) فيه data.json ومجلد receipts
  const loadZip = () => window.JSZip ? Promise.resolve(window.JSZip) : new Promise((ok, no) => { const sc = document.createElement('script'); sc.src = 'https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js'; sc.onload = () => ok(window.JSZip); sc.onerror = () => no(new Error('تعذر تحميل أداة فك الملف')); document.head.appendChild(sc); });
  function receiptsDialog() {
    const d = modal('<div class="row between"><h2>إيصالات البرنامج القديم</h2><button class="btn sm ghost" data-close>إغلاق</button></div><p class="mute">اختر ملف «النسخة الشاملة» اللي نزّلته من إعدادات البرنامج القديم (wasl-backup….zip). كل إيصال ينربط بطلبه برقم الطلب.</p><label class="btn pri" style="align-self:flex-start">' + icon('up') + 'اختيار ملف النسخة<input type="file" id="rzf" accept=".zip,application/zip,image/*" multiple hidden></label><div id="rzi" class="small"></div><div id="rzp"></div>', { sticky: true });
    let LST = null, ok_ = 0, sk = 0, bd = [];
    $('#rzf', d.el).onchange = async e => {
      const fs = [...e.target.files]; e.target.value = ''; if (!fs.length) return;
      if (!/zip/i.test(fs[0].type + fs[0].name)) { // صور مسماة برقم الطلب
        const info = $('#rzi', d.el); if (!LST) LST = new Map((await ask('wa_list', '2000-01-01', K.today())).map(o => [o.no, o]));
        for (const im of fs) { const o = LST.get(im.name.replace(/\.[a-z]+$/i, '')); if (!o) { bd.push(im.name); continue; } if (o.receipt) { sk++; continue; } try { const path = await upReceipt(im); await ask('wa_receipt', o.id, path); o.receipt = path; ok_++; } catch (er) { bd.push(o.no); } info.textContent = 'انرفع ' + ok_ + ' · مرفوع من قبل ' + sk + (bd.length ? ' · تعذر ' + bd.length + ': ' + bd.slice(-5).join('، ') : ''); }
        load(true); M.key = ''; return;
      }
      const f = fs[0]; const out = $('#rzp', d.el); out.innerHTML = '<p>جاري فتح الملف…</p>';
      try {
        const JZ = await loadZip(), z = await JZ.loadAsync(f), dj = z.file('data.json'); if (!dj) throw new Error('هذا مو ملف النسخة الشاملة');
        const data = JSON.parse(await dj.async('string')), src = (data.orders || []).filter(x => x.backup_receipt_path && z.file(x.backup_receipt_path));
        const mine = await ask('wa_list', '2000-01-01', K.today()), byNo = new Map(mine.map(o => [o.no, o]));
        const todo = [], miss = []; let had = 0; src.forEach(x => { const o = byNo.get(x.number); if (!o) miss.push(x.number); else if (o.receipt) had++; else todo.push([o, x]); });
        out.innerHTML = '<div class="wxim"><div><b class="num">' + src.length + '</b><small>إيصال في الملف</small></div><div><b class="num">' + todo.length + '</b><small>جاهز للرفع</small></div><div><b class="num">' + had + '</b><small>مرفوع من قبل</small></div><div><b class="num">' + miss.length + '</b><small>ما لقيت طلبه</small></div></div>' + (miss.length ? '<p class="small mute">طلبات ما لقيتها: ' + miss.slice(0, 20).map(esc).join('، ') + '</p>' : '') + (todo.length ? '<button class="btn pri" id="rzgo">' + icon('up') + 'رفع ' + todo.length + ' إيصال</button>' : '<p>كل الإيصالات مرفوعة ✓</p>') + '<p id="rzs" class="small"></p>';
        const go = $('#rzgo', d.el); if (!go) return;
        go.onclick = async () => {
          go.disabled = true; let done = 0, bad = []; const q = todo.slice(), rs = $('#rzs', d.el);
          const one = async () => { while (q.length) { const [o, x] = q.shift(); try { const blob = await z.file(x.backup_receipt_path).async('blob'), file = new File([blob], x.receipt_name || x.backup_receipt_path.split('/').pop(), { type: x.receipt_type || 'image/jpeg' }); const path = await upReceipt(file); await ask('wa_receipt', o.id, path); } catch (er) { bad.push(o.no); } done++; go.innerHTML = 'جاري الرفع ' + done + ' / ' + todo.length; } };
          await Promise.all([one(), one(), one()]);
          rs.textContent = 'خلص: انرفع ' + (todo.length - bad.length) + ' إيصال' + (bad.length ? '، وتعذر ' + bad.length + ': ' + bad.slice(0, 15).join('، ') : '') + '.'; go.textContent = 'تم'; toast('انرفعت الإيصالات'); load(true); M.key = '';
        };
      } catch (er) { out.innerHTML = '<p class="bad">' + esc(er.message || 'تعذر قراءة الملف') + '</p>'; }
    };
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

  // ---------- التحديث الفوري ----------
  // أي طلب واتساب ينضاف أو يتعدل في أي جهاز: القاعدة ترسل إشارة، وكل الأجهزة تسحب الجديد خلال أقل من ثانية
  let waT = null, waWait = null;
  const quiet = () => { const a = document.activeElement; return !$('.modal') && !(a && /^(INPUT|SELECT|TEXTAREA)$/.test(a.tagName) && a.value); };
  function waRemote() {
    clearTimeout(waT); C.key = ''; M.key = ''; SD.key = ''; RP.key = ''; Object.keys(OLC).forEach(k => { if (OLC[k]) OLC[k].at = 0; });
    const go = () => { clearTimeout(waWait); if (!quiet()) { waWait = setTimeout(go, 800); return; }
      if (onWa()) { const t = ui.waTab; load(true); if (M.list) loadM(); if (t === 'cust' && CU.list) loadCU(true); if (t === 'com' && CO.data) loadCO(true); if (SD.list) loadSD(); if (RP.cur) loadRP(); }
      else if (['live', 'dash', 'reports', 'boss'].includes(App.view)) { App.keepScroll = true; K.render(); } };
    waT = setTimeout(go, 120);
  }
  if (window.API) API.onWa = waRemote;
})();
