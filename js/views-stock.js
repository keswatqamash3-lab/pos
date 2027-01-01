// المخزون المتكامل (الأصناف، الصور، الباركود، الكميات، الجرد) وفواتير المشتريات (قراءة بالذكاء الاصطناعي + إدخال يدوي)
(function () {
  'use strict';
  const { $, $$, esc, r2, money, sar, qtyf, dt, digits, App, st, me, isGlobal, can, whName, staffName, prod, visibleWarehouses, toast, modal, run, icon, payName, swatch, exportBtn, table, tr, render, Views } = K;
  const ui = App.ui;
  const r3 = n => Math.round((+n + Number.EPSILON) * 1000) / 1000;
  const num = v => { const n = +digits(v).replace(/,/g, '').replace(/[^\d.]/g, ''); return isFinite(n) ? n : 0; };
  const norm = s => digits(String(s || '')).toLowerCase().replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/[ًٌٍَُِّْـ]/g, '').replace(/\s+/g, ' ').trim();
  const hit = (p, q) => { const t = norm(p.name + ' ' + p.sku + ' ' + (p.barcode || '') + ' ' + (p.alt_barcodes || []).join(' ') + ' ' + p.category); return norm(q).split(' ').filter(Boolean).every(w => t.includes(w)); };
  const UNITS = ['متر', 'قطعة', 'طقم', 'كرتون', 'حبة', 'لفة', 'درزن'];
  // أقسام المحل نفسها، الأكثر أصنافاً أولاً، وإذا كانت قليلة تنضاف الأقسام المقترحة
  const cats = () => { const m = {}; st().products.forEach(p => m[p.category] = (m[p.category] || 0) + 1); const l = Object.keys(m).sort((a, b) => K.catRank(a) - K.catRank(b) || m[b] - m[a]), set = (K.opt().cats || []).filter(Boolean); return set.length ? [...new Set(set.concat(l))] : l.length > 8 ? l : [...new Set(['أقمشة', 'أطقم صلاة', 'شراشف صلاة', 'سجاد', 'بوكسات هدايا', 'إكسسوارات'].concat(l))]; };
  const opts = (l, cur) => l.map(x => '<option' + (x === cur ? ' selected' : '') + '>' + esc(x) + '</option>').join('');
  const whOpts = (l, cur) => l.map(w => '<option value="' + w.id + '"' + (w.id === cur ? ' selected' : '') + '>' + esc(w.name) + '</option>').join('');
  const writable = () => { const r = me().role, a = st().warehouses.filter(w => w.active !== false); return r === 'admin' ? a : r === 'warehouse' ? a.filter(w => !w.branch_id || w.branch_id === me().branch_id) : r === 'branch_manager' ? a.filter(w => w.branch_id === me().branch_id) : []; };
  // خانة «مخزون منتجات الصلاة»: وصول سريع للسجاد والأطقم والشراشف داخل نفس المخزون
  const PRAYER = new Set(['أطقم الصلاة والسجاد', 'منتجات الصلاة', 'سجاد', 'أطقم صلاة', 'شراشف صلاة']);
  // مدير الفرع ما يعدّل أطقم الصلاة والسجاد (والقاعدة تمنعه بعد)
  const lockedP = p => me().role === 'branch_manager' && p && PRAYER.has(p.category); K.prayerLocked = lockedP;
  K.inGroup = p => !ui.stG || (p && p.active && PRAYER.has(p.category));
  try { if (ui.stG == null) ui.stG = localStorage.getItem('kiswa-pos-stG') || ''; if (API.live && ui.stG === 'prayer') ui.stG = ''; } catch (e) { ui.stG = ''; }
  const grpBar = () => { if (me().role === 'branch_manager') return ''; const n = st().products.filter(p => p.active && PRAYER.has(p.category)).length; return '<div class="grpbar" role="group" aria-label="المجموعة"><button data-g="" class="' + (ui.stG ? '' : 'on') + '">كل المخزون</button><button data-g="prayer" class="' + (ui.stG ? 'on' : '') + '">' + icon('rug') + 'مخزون منتجات الصلاة <span class="num">' + n + '</span></button></div>'; };
  const buyWh = () => me().role === 'accountant' ? st().warehouses.filter(w => w.active !== false) : writable();
  const qAt = (w, p) => +(st().stock[w] || {})[p] || 0;
  const isKit = p => !!(p && Array.isArray(p.kit) && p.kit.length);
  const kitQ = (w, p) => Math.max(0, Math.min(...p.kit.map(c => Math.floor(qAt(w, c.product_id) / (+c.qty || 1)))));
  const qOf = (p, wid) => isKit(p) ? (wid === 'all' ? visibleWarehouses().reduce((a, w) => a + kitQ(w.id, p), 0) : kitQ(wid, p)) : wid === 'all' ? r3(visibleWarehouses().reduce((a, w) => a + qAt(w.id, p.id), 0)) : qAt(wid, p.id);
  const minOf = p => p.min_qty != null ? +p.min_qty : p.unit === 'متر' ? 10 : 3;
  const state = (p, q) => q <= 0 ? ['نفد', 'bad'] : q <= minOf(p) ? ['قارب ينفد', 'warn'] : ['متوفر', 'ok'];
  const profit = (price, cost) => { const net = r2(price * 100 / (100 + +st().settings.vat_rate)); return { amt: r2(net - cost), pct: net > 0 ? Math.round((net - cost) / net * 100) : 0 }; };
  const thumb = (p, n) => swatch(p, '', 'width:' + n + 'px;height:' + n + 'px;border-radius:8px;flex:none');
  const MOVE = { opening: 'رصيد افتتاحي', purchase: 'مشتريات', sale: 'بيع', sale_return: 'مرتجع بيع', transfer_out: 'تحويل صادر', transfer_in: 'تحويل وارد', adjust: 'تعديل أو جرد' };

  // صورة مصغّرة قبل الرفع
  const shrink = (file, max, q) => new Promise((ok, no) => { const i = new Image(); i.onload = () => { const k = Math.min(1, max / Math.max(i.width, i.height)); const c = document.createElement('canvas'); c.width = Math.round(i.width * k); c.height = Math.round(i.height * k); const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(i, 0, 0, c.width, c.height); URL.revokeObjectURL(i.src); c.toBlob(b => b ? ok(b) : no(new Error('x')), 'image/jpeg', q); }; i.onerror = () => no(new Error('x')); i.src = URL.createObjectURL(file); });
  // قراءة الباركود بكاميرا الجوال (للمتصفحات اللي تدعمها)
  const camOK = !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
  // قارئ الباركود: اللي في المتصفح إذا موجود، وإلا مكتبة خفيفة تتحمل أول مرة بس (للآيفون وغيره)
  const FMT = ['ean_13', 'ean_8', 'code_128', 'code_39', 'code_93', 'upc_a', 'upc_e', 'itf', 'codabar', 'qr_code'];
  let detP = null;
  const detector = () => detP || (detP = (async () => {
    // قارئ المتصفح أحيانًا يكون موجود بس ما يشتغل (مثل كروم على الماك)، فنجربه قبل
    try { if ('BarcodeDetector' in window) { const f = await window.BarcodeDetector.getSupportedFormats(); if (f && f.length) { const d = new window.BarcodeDetector({ formats: FMT.filter(x => f.includes(x)) }), c = document.createElement('canvas'); c.width = c.height = 8; await d.detect(c); return d; } } } catch (e) { /* نستخدم المكتبة */ }
    const base = document.baseURI, m = await import(new URL('vendor/barcode.mjs', base).href);
    m.setZXingModuleOverrides({ locateFile: (f, pre) => f.endsWith('.wasm') ? new URL('vendor/zxing_reader.wasm', base).href : pre + f });
    const d = new m.BarcodeDetector({ formats: FMT }); const c = document.createElement('canvas'); c.width = c.height = 8; await d.detect(c); return d;
  })().catch(e => { detP = null; throw e; }));
  K.detector = detector;
  async function camScan(cb) {
    const d = modal('<div class="row between"><h2>وجّه الكاميرا على الباركود</h2><button class="btn sm ghost" data-close>إغلاق</button></div><video id="vd" playsinline muted style="width:100%;border-radius:10px;background:#000;aspect-ratio:4/3;object-fit:cover"></video>', { noFocus: true }); let s;
    try { s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } }); } catch (e) { d.close(); return toast('ما انفتحت الكاميرا. اسمح للمتصفح باستخدامها', true); }
    const v = $('#vd', d.el); v.srcObject = s; await v.play().catch(() => { }); let det; try { det = await detector(); } catch (e) { s.getTracks().forEach(t => t.stop()); d.close(); return toast('قارئ الباركود ما اشتغل. تأكد من الإنترنت وجرب مرة ثانية', true); }
    const loop = async () => { if (!d.el.isConnected) return s.getTracks().forEach(t => t.stop()); let r = []; try { r = await det.detect(v); } catch (e) { /* الإطار مو جاهز */ } if (r[0]) { s.getTracks().forEach(t => t.stop()); d.close(); K.beep(true); return cb(r[0].rawValue); } setTimeout(loop, 160); }; loop();
  }

  // ================= المخزون =================
  // شريط الفروع: تشوف مخزون أي فرع بضغطة
  const short = n => String(n || '').replace(/^مستودع\s+/, '').replace(/^فرع\s+/, 'فرع ');
  // أرقام كبيرة مختصرة: 569 ألف، 2.06 م
  const kfmt = n => { const a = Math.abs(n); return a >= 1e6 ? (+(n / 1e6).toFixed(a >= 1e8 ? 0 : a >= 1e7 ? 1 : 2)).toLocaleString('en') + ' م' : a >= 1e4 ? Math.round(n / 1e3).toLocaleString('en') + ' ألف' : K.qtyf(Math.round(n)); };
  K.kfmt = kfmt;
  const INVLOGO = '<svg viewBox="0 0 48 48" aria-hidden="true"><g fill="currentColor"><path fill-rule="evenodd" d="M10.5 41V22.2C10.5 13.4 16.4 7.4 24 4.2c7.6 3.2 13.5 9.2 13.5 18V41ZM15 41V23.4c0-5.9 3.5-10.4 9-13.3 5.5 2.9 9 7.4 9 13.3V41Z"/><path d="M24 14.6l1.9 2.6-1.9 2.6-1.9-2.6z"/><rect x="18.6" y="26.5" width="1.5" height="12" rx=".35"/><rect x="21.0" y="26.5" width="0.7" height="12" rx=".35"/><rect x="22.6" y="26.5" width="1.2" height="12" rx=".35"/><rect x="24.6" y="26.5" width="0.7" height="12" rx=".35"/><rect x="26.0" y="26.5" width="1.9" height="12" rx=".35"/><rect x="28.7" y="26.5" width="0.7" height="12" rx=".35"/><rect x="7" y="41" width="34" height="2.6" rx="1.3"/></g></svg>';
  const prayBtn = () => '<button class="praybtn' + (ui.stG ? ' on' : '') + '" data-g="' + (ui.stG ? '' : 'prayer') + '"><span class="pl">' + INVLOGO + '</span><span class="pt"><b>' + (ui.stG ? 'كل المخزون' : 'مخزون منتجات الصلاة') + '</b><small>' + (ui.stG ? 'الرجوع لكل الأصناف' : 'سجاد · جلابيب · جلالات') + '</small></span><svg class="pg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg></button>';
  // اختيار المستودع: قائمة منسدلة أنيقة، أسماء فقط
  const CHEV = '<svg class="chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';
  function whSel(whs, tab) {
    let l, cur;
    if (tab === 'count') { l = writable().map(w => [w.id, short(w.name), w.branch_id ? 'pos' : 'stock']); cur = countWh(); }
    else { if (whs.length < 2 || tab === 'all') return ''; l = (tab === 'items' ? [['all', 'كل الفروع', 'all']] : []).concat(whs.map(w => [w.id, short(w.name), w.branch_id ? 'pos' : 'stock'])); cur = tab === 'mv' && ui.stW === 'all' ? whs[0].id : ui.stW; }
    if (!l.length) return ''; const c = l.find(x => x[0] === cur) || l[0];
    return '<div class="whdd"><button type="button" class="whsel" id="whBtn" aria-haspopup="listbox" aria-expanded="false">' + icon(c[2]) + '<span>' + esc(c[1]) + '</span>' + CHEV + '</button>' +
      '<div class="whpop" role="listbox" aria-label="المستودع" hidden>' + l.map(([id, n, ic], k) => (k === 1 && l[0][0] === 'all' ? '<hr>' : '') + '<button type="button" role="option" class="whopt' + (id === c[0] ? ' on' : '') + '" aria-selected="' + (id === c[0]) + '" data-whv="' + id + '"><span class="wi">' + icon(ic) + '</span><span class="wn">' + esc(n) + '</span>' + (id === c[0] ? icon('check') : '') + '</button>').join('') + '</div></div>';
  }

  // ---------- توزيع الفروع: بحث وفلترة وجدول مرتب ----------
  function distBody(whs) {
    const q = norm(ui.dsQ || ''), f = ui.dsF || '', srt = ui.dsS || 'name', lim = ui.dsN || 120;
    const lowOf = p => +p.min_qty > 0 ? +p.min_qty : 20, nm = w => w.name.replace(/^(ال)?مستودع /, '').replace(/^فرع /, '');
    let L = st().products.filter(p => p.active && K.inGroup(p)).map(p => { const qs = whs.map(w => qAt(w.id, p.id)); return { p, qs, t: r3(qs.reduce((a, x) => a + x, 0)) }; });
    const all = L.length;
    if (q) L = L.filter(x => norm(x.p.name + ' ' + (x.p.sku || '') + ' ' + (x.p.category || '')).includes(q));
    if (f === 'out') L = L.filter(x => x.qs.some((v, i) => whs[i].branch_id && v <= 0 && (!x.p.only_branch || x.p.only_branch === whs[i].branch_id)));
    if (f === 'low') L = L.filter(x => x.qs.some((v, i) => v > 0 && v <= lowOf(x.p)));
    if (f === 'neg') L = L.filter(x => x.qs.some(v => v < 0));
    L.sort(srt === 'tot' ? (a, b) => b.t - a.t : srt === 'low' ? (a, b) => a.t - b.t : (a, b) => a.p.name.localeCompare(b.p.name, 'ar'));
    const tots = whs.map((w, i) => r3(L.reduce((a, x) => a + Math.max(0, x.qs[i]), 0))), outs = whs.map((w, i) => L.filter(x => x.qs[i] <= 0).length);
    const F = [['', 'كل الأصناف'], ['out', 'نافد في فرع'], ['low', 'كميته قليلة'], ['neg', 'بالسالب']];
    const cell = (v, p) => '<td class="dsv ' + (v < 0 ? 'neg' : v <= 0 ? 'out' : v <= lowOf(p) ? 'low' : '') + '"><span class="num">' + qtyf(v) + '</span></td>';
    return '<div class="ds"><div class="dsbar filters"><div class="find dsq">' + icon('scan') + '<input id="dsQ" placeholder="ابحث باسم الصنف أو الكود أو الفئة" autocomplete="off" value="' + esc(ui.dsQ || '') + '">' + (ui.dsQ ? '<button class="dsx" id="dsX" aria-label="مسح البحث">' + icon('x') + '</button>' : '') + '</div>' +
      '<div class="seg" id="dsF">' + F.map(([k, t]) => '<button data-v="' + k + '" class="' + (f === k ? 'on' : '') + '">' + t + '</button>').join('') + '</div>' +
      '<select id="dsS" aria-label="الترتيب"><option value="name"' + (srt === 'name' ? ' selected' : '') + '>ترتيب بالاسم</option><option value="tot"' + (srt === 'tot' ? ' selected' : '') + '>الأكثر كمية</option><option value="low"' + (srt === 'low' ? ' selected' : '') + '>الأقل كمية</option></select></div>' +
      '<div class="dssum">' + whs.map((w, i) => '<div class="' + (w.branch_id ? '' : 'main') + '"><span>' + icon(w.branch_id ? 'pos' : 'stock') + esc(nm(w)) + '</span><b class="num">' + qtyf(tots[i]) + '</b><small>' + (outs[i] ? '<i class="num">' + outs[i] + '</i> نافد' : 'كل الأصناف متوفرة') + '</small></div>').join('') + '</div>' +
      '<div class="card dscard"><div class="dshd"><b><span class="num">' + L.length + '</span> ' + (L.length === all ? 'صنف' : 'من <span class="num">' + all + '</span> صنف') + '</b><span class="dsleg"><i class="out"></i>نافد<i class="low"></i>قليل<i class="neg"></i>بالسالب</span></div>' +
      (L.length ? '<div class="dswrap"><table class="dst"><thead><tr><th>الصنف</th>' + whs.map(w => '<th class="' + (w.branch_id ? '' : 'main') + '">' + esc(nm(w)) + '</th>').join('') + '<th class="tot">الإجمالي</th></tr></thead><tbody>' +
        L.slice(0, lim).map(x => '<tr class="click" data-pr="' + x.p.id + '"><th scope="row"><span class="dsp">' + swatch(x.p) + '<span><b>' + esc(x.p.name) + '</b><small>' + esc([x.p.category, x.p.sku].filter(Boolean).join(' · ')) + '</small></span></span></th>' + x.qs.map(v => cell(v, x.p)).join('') + '<td class="tot"><b class="num">' + qtyf(x.t) + '</b></td></tr>').join('') +
        '</tbody></table></div>' + (L.length > lim ? '<button class="btn dsmore" id="dsMore">عرض <span class="num">' + Math.min(120, L.length - lim) + '</span> صنف زيادة · باقي <span class="num">' + (L.length - lim) + '</span></button>' : '') :
        '<div class="empty">ما فيه صنف يطابق' + (q ? ' «' + esc(ui.dsQ) + '»' : ' هذا الفلتر') + '</div>') + '</div></div>';
  }
  function distBind(m) {
    const Q = $('#dsQ', m); if (!Q) return;
    Q.oninput = () => { ui.dsQ = Q.value; ui.dsN = 120; clearTimeout(ui.dsT); ui.dsT = setTimeout(() => { App.keepScroll = true; render(); const x = $('#dsQ'); if (x) { x.focus(); x.setSelectionRange(x.value.length, x.value.length); } }, 200); };
    const X = $('#dsX', m); if (X) X.onclick = () => { ui.dsQ = ''; render(); const x = $('#dsQ'); if (x) x.focus(); };
    $$('#dsF [data-v]', m).forEach(b => b.onclick = () => { ui.dsF = b.dataset.v; ui.dsN = 120; App.keepScroll = true; render(); });
    const S = $('#dsS', m); if (S) S.onchange = () => { ui.dsS = S.value; App.keepScroll = true; render(); };
    const M = $('#dsMore', m); if (M) M.onclick = () => { ui.dsN = (ui.dsN || 120) + 120; App.keepScroll = true; render(); };
  }
  function stView() { const whs = visibleWarehouses(); if (!ui.stW || (ui.stW !== 'all' && !whs.some(w => w.id === ui.stW))) ui.stW = whs.length > 1 ? 'all' : whs[0].id; return whs; }
  Views.stock = () => {
    const whs = stView(); if (ui.ed) return K.stock.editor(); if (ui.it) { const h = K.stock.page(); if (h) return h; } const pg = App.view, adm = can('admin'); let tab = pg === 'count' ? 'count' : pg === 'moves' ? 'mv' : (ui.stTab === 'all' ? 'all' : 'items'); ui.stTab = tab; let body = '';
    if (tab === 'items') {
      body = K.stock.list();
    } else if (tab === 'all') {
      body = distBody(whs);
    } else if (tab === 'count') body = countBody();
    else {
      const wid = ui.stW === 'all' ? whs[0].id : ui.stW; const lz = API.live ? API.lazy('moves', [wid], render) : null; const mv = (lz ? lz.data || [] : st().stock_moves.filter(m => m.warehouse_id === wid).slice(-200).reverse()).filter(m => K.inGroup(prod(m.product_id))); const H = ['الوقت', 'الصنف', 'الحركة', 'الكمية', 'ملاحظة', 'بواسطة'];
      K.movesNow = { mv, wid }; body = ui.stLg === 'z' ? zidBody() : ui.stLg ? legacyBody(wid) : pg === 'moves' ? ledger(mv, wid, lz) : '<div class="card"><p class="mute small" style="margin-top:0">آخر الحركات في ' + esc(whName(wid)) + '</p>' + table(H, mv.map(m => moveRow(m, H, true)), { stack: true, empty: lz && lz.loading ? 'جاري التحميل…' : lz && lz.error ? esc(lz.error) : 'ما فيه حركة' }) + '</div>';
      const SRC = [['', icon('moves'), 'حركة المخزون', 'بيع وشراء وتحويل وجرد'], ['z', ZB, 'طلبات زد', 'تنخصم تلقائياً من الرئيسي'], ['1', icon('clip'), 'السجل القديم', 'من برنامج المخزون، للاطلاع']];
      body = '<div class="mvsw" role="tablist" aria-label="مصدر الحركة">' + SRC.map(([k, ic, t, d]) => '<button role="tab" data-lg="' + k + '" class="' + ((ui.stLg || '') === k ? 'on' : '') + (k === 'z' ? ' z' : '') + '" aria-selected="' + ((ui.stLg || '') === k) + '"><span class="mvsi">' + ic + '</span><span class="mvst"><b>' + t + '</b><small>' + d + '</small></span></button>').join('') + '</div>' + body;
    }
    const TB = [['items', 'الأصناف']].concat(whs.length > 1 ? [['all', 'توزيع الفروع']] : []);
    if (pg !== 'stock') return K.head(pg === 'count' ? 'جرد مخزون' : 'السندات المخزنية', '', pg === 'moves' ? exportBtn('السندات المخزنية') : '') + '<div class="stnav">' + (pg === 'count' ? prayBtn() : '') + '<span class="sp"></span>' + whSel(whs, tab) + '</div>' + body;
    return K.head('المنتجات', '', (adm ? '<button class="btn pri" id="newPr">' + icon('plus') + 'صنف جديد</button><button class="btn" id="stIm">استيراد من إكسل</button><button class="btn" id="stBp">' + icon('percent') + 'تعديل الأسعار</button>' : '') + exportBtn('المخزون') + '<button class="btn" id="stLb">' + icon('scan') + 'طباعة باركود</button>' + (API.live && can('admin', 'accountant', 'branch_manager') ? '<button class="btn" id="stPl">' + icon('percent') + 'سجل الأسعار</button>' : '') + (buyWh().length ? '<button class="btn" id="stBuy">' + icon('purchases') + 'فاتورة شراء</button>' : '')) +
      '<div class="stnav">' + (TB.length > 1 ? '<div class="tabs">' + TB.map(([k, l]) => '<button data-t="' + k + '" class="' + (tab === k ? 'on' : '') + '">' + l + '</button>').join('') + '</div>' : '') + '<span class="sp"></span>' + whSel(whs, tab) + '</div>' + body;
  };

  // ===== السندات المخزنية: سجل فاخر مجمّع باليوم، بفلترة نوع الحركة وبحث =====
  const MVK = { sale: ['بيع', 'mk-sale', 'cart'], sale_return: ['مرتجع بيع', 'mk-ret', 'ret'], purchase: ['مشتريات', 'mk-buy', 'purchases'], transfer_in: ['تحويل وارد', 'mk-tin', 'transfers'], transfer_out: ['تحويل صادر', 'mk-tout', 'transfers'], adjust: ['تعديل أو جرد', 'mk-adj', 'count'], opening: ['رصيد افتتاحي', 'mk-open', 'stock'] };
  const ZB = '<span class="zidb zfill" aria-label="زد">' + '<img class="zidimg" src="img/zid-mark.png" alt="زد" draggable="false">' + '</span>', isZid = m => m.ref_table === 'zid_orders' || /^طلب زد/.test(m.note || '');
  const MVF = [['', 'الكل'], ['zid', 'طلبات زد'], ['sale', 'بيع'], ['sale_return', 'مرتجع'], ['purchase', 'مشتريات'], ['tr', 'تحويل'], ['adjust', 'جرد وتعديل'], ['opening', 'افتتاحي']];
  const mvIn = (m, f) => !f || (f === 'zid' ? isZid(m) : f === 'sale' ? m.move_type === 'sale' && !isZid(m) : f === 'tr' ? /^transfer/.test(m.move_type) : m.move_type === f);
  const DAYN = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'], MONN = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
  const dayName = d => { const t = K.today(), y = new Date(Date.parse(t) - 864e5).toISOString().slice(0, 10), x = new Date(d + 'T12:00:00Z'); return (d === t ? 'اليوم' : d === y ? 'أمس' : DAYN[x.getUTCDay()]) + '، ' + x.getUTCDate() + ' ' + MONN[x.getUTCMonth()]; };
  const hm = t => new Date(t).toLocaleTimeString('ar-SA-u-nu-latn', { hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Riyadh' });
  // تفاصيل طلب زد داخل السند: العميل والمبلغ والدفع والمصدر والأصناف بأسعارها، ورقم الطلب يفتح الطلب في زد
  const ZURL = c => 'https://dashboard.zid.sa/ar-sa/stores/3296935/orders/' + encodeURIComponent(c);
  const ZI = {}; let ziBusy = false;
  const ziOk = () => API.live && (can('admin', 'accountant', 'branch_manager', 'warehouse') || !!(me() || {}).wa_only);
  function ziLoad(codes) {
    if (!ziOk() || ziBusy) return; const miss = [...new Set(codes)].filter(c => c && !(c in ZI)); if (!miss.length) return;
    ziBusy = true; miss.forEach(c => { ZI[c] = null; });
    API.ask('zid_brief', miss).then(r => { Object.assign(ZI, r || {}); }).catch(() => { miss.forEach(c => { delete ZI[c]; }); })
      .finally(() => { ziBusy = false; if (App.view === 'moves') { App.keepScroll = true; render(); } });
  }
  const zDate = t => { const d = new Date(t); return d.toLocaleDateString('ar-SA-u-nu-latn-ca-gregory', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Riyadh' }) + ' · ' + d.toLocaleTimeString('ar-SA-u-nu-latn', { hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Riyadh' }); };
  const zShip = s => { const t = String(s || '').split(',').map(x => x.trim()).filter(Boolean); if (!t.length) return ''; const last = t[t.length - 1], m = last.match(/^السعودية\s+(.+)$/), carrier = m ? m[1] : '', city = m ? t[t.length - 2] : ''; return [city, carrier].filter(Boolean).join(' · '); };
  function zOrder(o) {
    if (!o) return '';
    const items = o.items || [], sum = items.reduce((a, x) => a + (+x.price || 0) * (+x.qty || 1), 0), tot = +o.total || 0, gap = Math.round((sum - tot) * 100) / 100;
    const ch = o.channel === 'store' ? ['متجر إلكتروني', 'zc-st'] : o.channel === 'wa' ? ['واتساب (لوحة التحكم)', 'zc-wa'] : ['المصدر غير معروف', 'zc-un'], ship = zShip(o.ship);
    return '<div class="zord">' +
      '<div class="zmeta"><span>' + icon('cal') + '<b class="num">' + esc(zDate(o.at)) + '</b></span>' + (o.customer ? '<span>' + icon('customers') + esc(o.customer) + '</span>' : '') +
        '<span class="zochan ' + ch[1] + '">' + ch[0] + '</span>' + (o.method ? '<span>' + icon('card') + esc(o.method) + '</span>' : '') + (ship ? '<span>' + icon('truck') + esc(ship) + '</span>' : '') +
        (o.cancelled ? '<span class="zst zst-can">ملغي</span>' : o.status ? '<span class="zst">' + esc(o.status) + '</span>' : '') + '</div>' +
      (items.length ? '<ul class="zitems">' + items.map(x => '<li><span>' + esc(x.name) + (+x.qty > 1 ? ' <small class="num">×' + qtyf(x.qty) + '</small>' : '') + '</span><b>' + (x.price != null ? sar((+x.price || 0) * (+x.qty || 1)) : '') + '</b></li>').join('') + '</ul>' : '') +
      '<div class="ztot">' + (gap > 0.009 ? '<span>خصم <b class="num">−' + money(gap) + '</b></span>' : gap < -0.009 ? '<span>شحن وإضافات <b class="num">+' + money(-gap) + '</b></span>' : '') + '<span class="zgt">إجمالي الطلب ' + sar(tot) + '</span></div></div>';
  }
  function ledger(mv, wid, lz) {
    const q = (ui.mvQ || '').trim().toLowerCase(), f = ui.mvT || '';
    const cnt = k => mv.filter(m => mvIn(m, k)).length;
    const L = mv.filter(m => mvIn(m, f) && (!q || (prod(m.product_id).name || '').toLowerCase().includes(q) || (m.note || '').toLowerCase().includes(q)));
    const G = new Map(); L.forEach(m => { const d = K.localDay(m.at); if (!G.has(d)) G.set(d, []); G.get(d).push(m); });
    const unit = p => p.unit || 'قطعة';
    const row = m => { const p = prod(m.product_id), z = isZid(m), k = z ? ['طلب زد', 'mk-zid', ''] : MVK[m.move_type] || [m.move_type, 'mk-adj', 'stock'], u = m.created_by && st().staff.find(x => x.id === m.created_by);
      const nt = String(m.note || ''), zc = z && (nt.match(/#(\d+)/) || [])[1], ref = zc ? '#' + zc : (nt.match(/\b[A-Z]{2,4}-\d{3,}\b/) || [])[0], rest = nt.replace(/^طلب زد #\d+\s*/, '').replace(ref || '§', '').replace(/^[\s(]+|[\s)]+$/g, '');
      return '<li class="mvr ' + k[1] + '"><span class="mvi">' + (z ? ZB : icon(k[2])) + '</span><span class="mvb"><b>' + esc(p.name || 'صنف محذوف') + '</b><small><em class="mvt">' + k[0] + '</em>' + (ref ? '<span class="mvref num">' + esc(ref) + '</span>' : '') + (rest ? '<span class="mvn">' + esc(rest) + '</span>' : '') + '</small></span><span class="mvw"><span class="mvtm num">' + hm(m.at) + '</span>' + (u ? '<span class="mvu" title="' + esc(u.full_name) + '">' + K.avatar(u) + '<span>' + esc(K.shortName(u.full_name)) + '</span></span>' : z ? '<span class="mvu auto">' + icon('sync') + '<span>تلقائي</span></span>' : '') + '</span><span class="mvq ' + (m.qty < 0 ? 'out' : 'in') + '"><b class="num">' + (m.qty > 0 ? '+' : '−') + qtyf(Math.abs(m.qty)) + '</b><small>' + unit(p) + '</small></span></li>'; };
    // الطلب الواحد (طلب زد أو فاتورة أو فاتورة شراء) يطلع سند واحد، وتحته أصنافه كل واحد بخصمه
    const keyOf = m => { if (isZid(m)) { const c = (String(m.note || '').match(/#(\d+)/) || [])[1]; return c ? 'z' + c : ''; } return m.ref_table && m.ref_id ? m.ref_table + m.ref_id : ''; };
    const bundle = l => { const out = [], at = new Map(); l.forEach(m => { const k = keyOf(m); if (k && at.has(k)) at.get(k).push(m); else { const g = [m]; out.push(g); if (k) at.set(k, g); } }); return out; };
    // طلب زد انبدل فيه صنف: سطر واضح من إيش إلى إيش، كم، مين، ومتى
    const swapNote = g => g.filter(x => x.qty > 0 && /\(استبدال من .+ إلى .+\)$/.test(String(x.note || ''))).map(x => { const mm = String(x.note).match(/\(استبدال من (.+) إلى (.+)\)$/), u = x.created_by && st().staff.find(y => y.id === x.created_by);
      return '<div class="mvsw">' + icon('sync') + '<span><b>استبدال</b> من <s>' + esc(mm[1]) + '</s> إلى <b>' + esc(mm[2]) + '</b> · <span class="num">' + qtyf(x.qty) + '</span> قطعة' + (u ? ' · ' + esc(K.shortName(u.full_name)) : '') + ' · <span class="num">' + esc(K.localDay(x.at)) + ' ' + hm(x.at) + '</span></span></div>'; }).join('');
    const group = g => { const m = g[0], z = isZid(m), k = z ? ['طلب زد', 'mk-zid', ''] : MVK[m.move_type] || [m.move_type, 'mk-adj', 'stock'], nt = String(m.note || ''), code = z ? (nt.match(/#(\d+)/) || [])[1] : '', ref = code ? '#' + code : (nt.match(/\b[A-Z]{2,4}-\d{3,}\b/) || [])[0] || nt, tot = g.reduce((a, x) => a + +x.qty, 0), u = m.created_by && st().staff.find(x => x.id === m.created_by);
      const title = z ? 'طلب زد ' + (code ? '#' + code : '') : (k[0] + (ref ? ' ' + ref : '')), zo = z && code ? ZI[code] : null;
      const tl = z && code ? '<a class="zlink" href="' + ZURL(code) + '" target="_blank" rel="noopener" title="افتح الطلب في زد">طلب زد <span class="num">#' + esc(code) + '</span>' + icon('zid') + '</a>' : esc(title);
      return '<li class="mvr mvg ' + k[1] + (z ? ' zmv' : '') + '"><span class="mvi">' + (z ? ZB : icon(k[2])) + '</span><span class="mvb"><b>' + tl + '</b><small><em class="mvt">' + k[0] + '</em><span class="mvn">' + (z ? 'انخصم ' + g.length + (g.length > 1 ? ' أصناف' : ' صنف') : g.length + ' أصناف') + '</span>' + (zo && zo.total != null ? '<span class="mvn zamt">' + sar(zo.total) + '</span>' : '') + '</small></span><span class="mvw"><span class="mvtm num">' + hm(m.at) + '</span>' + (u ? '<span class="mvu" title="' + esc(u.full_name) + '">' + K.avatar(u) + '<span>' + esc(K.shortName(u.full_name)) + '</span></span>' : z ? '<span class="mvu auto">' + icon('sync') + '<span>تلقائي</span></span>' : '') + '</span><span class="mvq ' + (tot < 0 ? 'out' : 'in') + '"><b class="num">' + (tot > 0 ? '+' : '−') + qtyf(Math.abs(tot)) + '</b><small>المجموع</small></span>' +
        (z ? swapNote(g) + zOrder(zo) : '') + '<ul class="mvgi">' + (z ? '<li class="mvgh">انخصم من المخزون</li>' : '') + g.map(x => { const p = prod(x.product_id), extra = String(x.note || '').replace(/^طلب زد #\d+\s*/, '').replace(/^[\s(]+|[\s)]+$/g, ''); return '<li><span class="mvgn">' + esc(p.name || 'صنف محذوف') + (z && extra ? '<em>' + esc(/^استبدال من /.test(extra) ? (x.qty > 0 ? 'رجع للمخزون، استبدال' : 'بداله، استبدال') : extra) + '</em>' : '') + '</span><b class="num ' + (x.qty < 0 ? 'out' : 'in') + '">' + (x.qty > 0 ? '+' : '−') + qtyf(Math.abs(x.qty)) + ' <small>' + unit(p) + '</small></b></li>'; }).join('') + '</ul></li>'; };
    const sumIn = l => l.filter(m => m.qty > 0).reduce((a, m) => a + +m.qty, 0), sumOut = l => l.filter(m => m.qty < 0).reduce((a, m) => a - m.qty, 0);
    const bar = '<div class="mvbar"><label class="mvs">' + icon('search') + '<input id="mvQ" placeholder="ابحث باسم الصنف أو الملاحظة" value="' + esc(ui.mvQ || '') + '" autocomplete="off"></label><div class="mvf" role="group" aria-label="نوع الحركة">' + MVF.map(([k, l]) => { const c = cnt(k); return c || !k ? '<button data-mvt="' + k + '" class="' + (f === k ? 'on' : '') + '">' + (k === 'zid' ? icon('zid') : '') + l + '<span class="num">' + c + '</span></button>' : ''; }).join('') + '</div></div>';
    const empty = lz && lz.loading ? 'جاري تحميل السندات…' : lz && lz.error ? esc(lz.error) : q || f ? 'ما فيه سندات بهالبحث' : 'ما فيه حركة في ' + esc(whName(wid));
    ziLoad(L.filter(isZid).map(m => (String(m.note || '').match(/#(\d+)/) || [])[1]));
    const days = [...G].map(([d, l]) => '<section class="mvd"><header><h3>' + dayName(d) + '</h3><span class="mvds"><span class="in">وارد <b class="num">' + qtyf(sumIn(l)) + '</b></span><span class="out">صادر <b class="num">' + qtyf(sumOut(l)) + '</b></span><span class="mute"><b class="num">' + l.length + '</b> سند</span></span></header><ol class="mvlg">' + bundle(l).map(g => g.length > 1 || isZid(g[0]) ? group(g) : row(g[0])).join('') + '</ol></section>').join('');
    return bar + (days ? '<div class="mvday">' + days + '</div>' : '<div class="card mvempty">' + icon('moves') + '<p>' + empty + '</p></div>');
  }
  // صفحات المخزون المنفصلة (مثل رواء): الجرد والسندات المخزنية لها صفحتها، وتستخدم نفس الأدوات
  Views.count = () => Views.stock(); Views.count_bind = m => Views.stock_bind(m);
  Views.moves = () => Views.stock(); Views.moves_bind = m => Views.stock_bind(m);
  // طلبات زد: تنخصم تلقائياً من المستودع الرئيسي؛ اللي ما تطابق (أقمشة أو صنف جديد) تظهر هنا للمتابعة
  function zidBody() {
    const lz = API.live ? API.lazy('zid', [], render) : null, all = lz && lz.data || [], skuName = k => (st().products.find(p => p.sku === k) || {}).name || k;
    if (!all.length) return '<div class="card mvempty">' + ZB + '<p>' + (!API.live ? 'طلبات زد تظهر في النسخة الحقيقية فقط' : lz && lz.loading ? 'جاري تحميل طلبات زد…' : lz && lz.error ? esc(lz.error) : 'ما وصل طلب بعد') + '</p></div>';
    const q = (ui.zQ || '').trim(), L = all.filter(o => !q || String(o.code).includes(q) || JSON.stringify(o.lines || '').includes(q));
    const ok = L.filter(o => !o.cancelled && !(o.unmatched || []).length).length, part = L.filter(o => !o.cancelled && (o.unmatched || []).length).length, can = L.filter(o => o.cancelled).length;
    const card = o => { const parts = (o.lines || []).flatMap(l => l.parts || []), un = o.unmatched || [], st_ = o.cancelled ? ['zd-can', 'ملغي، رجعت الكمية'] : un.length ? ['zd-part', parts.length ? 'انخصم جزء' : 'ما انخصم'] : ['zd-ok', 'انخصم كامل'];
      return '<article class="zdc ' + st_[0] + '"><header>' + ZB + '<span class="zdh"><b class="num">#' + esc(o.code) + '</b><small>' + esc(dt(o.at)) + (o.status ? ' · ' + esc(o.status) : '') + '</small></span><em class="zds">' + st_[1] + '</em></header>' +
        (parts.length ? '<ul class="zdl">' + parts.map(x => '<li><span>' + esc(skuName(x.sku)) + '</span><b class="num">−' + qtyf(x.q) + '</b></li>').join('') + '</ul>' : '') +
        (un.length ? '<div class="zdu"><span>ما انخصم (أقمشة أو صنف ما تعرّفنا عليه)</span>' + un.map(u => '<i>' + esc(u.name) + ' <b class="num">×' + u.qty + '</b></i>').join('') + '</div>' : '') + '</article>'; };
    return '<div class="mvbar"><label class="mvs">' + icon('search') + '<input id="zQ" placeholder="رقم الطلب أو اسم الصنف" value="' + esc(ui.zQ || '') + '" autocomplete="off"></label><div class="zdsum"><span class="zd1"><b class="num">' + ok + '</b> انخصم كامل</span><span class="zd2"><b class="num">' + part + '</b> يحتاج متابعة</span><span class="zd3"><b class="num">' + can + '</b> ملغي</span></div></div>' +
      '<p class="mvhint">كل طلب جديد في زد ينخصم تلقائياً من المستودع الرئيسي خلال دقيقة، والملغي ترجع كميته.</p><div class="zdg">' + L.map(card).join('') + '</div>';
  }

  // سجل برنامج المخزون القديم: للاطلاع فقط، منقول كما هو ولا يغير الكميات
  function legacyBody(wid) {
    const lz = API.live ? API.lazy('legacy', [], render) : null, all = lz && lz.data || [], w = st().warehouses.find(x => x.id === wid) || {}, br = w.branch_id && st().branches.find(b => b.id === w.branch_id), code = br && br.code;
    const q = (ui.lgQ || '').trim(), rows = all.filter(r => (ui.lgAll || (code ? r.branch_code === code : ['in', 'out', 'ret'].includes(r.kind))) && (!q || (r.product_name + ' ' + (r.voucher || '') + ' ' + (r.sku || '')).includes(q)));
    const sign = r => code && !ui.lgAll ? (r.kind === 'ret' || r.kind === 'sale' ? -1 : 1) : (r.kind === 'out' ? -1 : r.kind === 'ret' || r.kind === 'in' ? 1 : 0);
    const KC = { in: 'mk-buy', out: 'mk-tout', ret: 'mk-ret', sale: 'mk-sale' };
    const row = r => { const sg = sign(r), path = [r.from_wh, r.to_wh].filter(Boolean).join(' ← ');
      return '<li class="mvr ' + (KC[r.kind] || 'mk-open') + '"><span class="mvi">' + icon('clip') + '</span><span class="mvb"><b>' + esc(r.product_name) + '</b><small><em class="mvt">' + esc(r.kind_ar || '') + '</em>' + (r.voucher ? '<span class="mvref num">' + esc(r.voucher) + '</span>' : '') + (path || r.note ? '<span class="mvn">' + esc([path, r.note].filter(Boolean).join(' · ')) + '</span>' : '') + '</small></span><span class="mvw"><span class="mvtm num">' + esc(dt(r.at)) + '</span>' + (r.by_name ? '<span class="mvu"><span>' + esc(r.by_name) + '</span></span>' : '') + '</span><span class="mvq ' + (sg < 0 ? 'out' : sg > 0 ? 'in' : '') + '"><b class="num">' + (sg < 0 ? '−' : sg > 0 ? '+' : '') + qtyf(r.qty) + '</b></span></li>'; };
    const bar = '<div class="mvbar"><label class="mvs">' + icon('search') + '<input id="lgQ" placeholder="بحث بالصنف أو رقم السند" value="' + esc(ui.lgQ || '') + '" autocomplete="off"></label><div class="mvf"><button id="lgAllB" class="' + (ui.lgAll ? 'on' : '') + '">كل المستودعات</button></div></div><p class="mvhint">منقول من برنامج المخزون القديم كما هو، للاطلاع فقط ولا يغيّر الكميات. ' + (ui.lgAll ? 'كل المستودعات' : esc(whName(wid))) + ': <b class="num">' + rows.length + '</b> حركة من <span class="num">' + all.length + '</span></p>';
    if (!rows.length) return bar + '<div class="card mvempty">' + icon('clip') + '<p>' + (!API.live ? 'السجل القديم يظهر في النسخة الحقيقية فقط' : lz && lz.loading ? 'جاري التحميل…' : lz && lz.error ? esc(lz.error) : 'ما فيه حركة لهذا المستودع') + '</p></div>';
    return bar + '<ol class="mvlg mvold">' + rows.slice(0, 300).map(row).join('') + '</ol>';
  }

  const moveRow = (m, H, withName) => tr([dt(m.at)].concat(withName ? ['<b>' + esc(prod(m.product_id).name) + '</b>'] : [esc(whName(m.warehouse_id))], [MOVE[m.move_type] || m.move_type, '<b class="num ' + (m.qty < 0 ? 'bad' : 'ok') + '">' + (m.qty > 0 ? '+' : '') + qtyf(m.qty) + '</b>', esc(m.note || ''), m.created_by ? esc(staffName(m.created_by)) : '']), '', H);
  // برنامج المخزون يفتح فوق الكاشير ويبقى محمّل: الدخول والرجوع فوري بدون تحميل
  let invV = Date.now();
  function invFrame() {
    let f = document.getElementById('invFrame');
    if (!f) { f = document.createElement('iframe'); f.id = 'invFrame'; f.title = 'مخزون منتجات الصلاة'; f.src = 'inv/?v=' + invV; document.body.appendChild(f); }
    return f;
  }
  // لو نزل تحديث للبرنامج والمخزون كان مفتوح من قبل: يتحمل من جديد عشان يطلع التصميم الجديد
  let invVer = null; const invCheck = () => fetch('version.json?t=' + Date.now(), { cache: 'no-store' }).then(r => r.json()).then(j => { const f = document.getElementById('invFrame'); if (!j || !j.v) return; if (invVer && invVer !== j.v && f && !f.classList.contains('on')) { invV = Date.now(); f.src = 'inv/?v=' + invV; } invVer = j.v; }).catch(() => { });
  invCheck(); setInterval(invCheck, 30000);
  function invOpen() { invCheck(); const f = invFrame(); f.classList.add('on'); document.documentElement.classList.add('invon'); try { f.focus(); } catch (e) { /* */ } }
  function invClose() { const f = document.getElementById('invFrame'); if (f) f.classList.remove('on'); document.documentElement.classList.remove('invon'); }
  window.addEventListener('message', e => { if (e.origin === location.origin && e.data && e.data.kiswa === 'inv-close') { const f = document.getElementById('invFrame'); if (f && f.classList.contains('emb')) location.hash = '#stock'; else invClose(); } });
  // «منتجات الصلاة» تبويب داخل المخزون: نفس برنامج المخزون (محمّل من قبل)، يطلع في مكانه تحت التبويبات
  function invEmbed(on) {
    const f = document.getElementById('invFrame'), slot = document.getElementById('invSlot');
    if (on && slot && API.live) { const fr = invFrame(), r = slot.getBoundingClientRect(); fr.style.top = r.top + 'px'; fr.style.left = r.left + 'px'; fr.style.width = r.width + 'px'; fr.style.height = Math.max(320, innerHeight - r.top - 14) + 'px'; fr.classList.add('emb'); document.documentElement.classList.add('invemb'); return; }
    if (f && f.classList.contains('emb')) { f.classList.remove('emb'); f.removeAttribute('style'); } document.documentElement.classList.remove('invemb');
  }
  K.invEmbed = invEmbed; addEventListener('resize', () => { if (App.view === 'prayer') requestAnimationFrame(() => invEmbed(true)); });
  Views.prayer = () => '<div class="invslot" id="invSlot"><div class="invload"><span class="invsp" aria-hidden="true"></span><b>مخزون منتجات الصلاة</b><small>' + (API.live ? 'جاري الفتح…' : 'يشتغل في النظام الحقيقي بس') + '</small></div></div>';
  K.invClose = invClose;
  Views.stock_bind = m => {
    if (API.live && !document.getElementById('invFrame')) setTimeout(() => { if (API.live) invFrame(); }, 600);
    if (ui.ed) return K.stock.editorBind(m); if (ui.it) return K.stock.pageBind(m);
    distBind(m);
    { const ha = $('.hact', m), hm = $('#hMore', m); if (ha && hm) { ha.classList.add('fold'); hm.hidden = false; } }
    $$('[data-t]', m).forEach(b => b.onclick = () => { ui.stTab = b.dataset.t; render(); });
    $$('[data-lg]', m).forEach(b => b.onclick = () => { ui.stLg = b.dataset.lg; App.keepScroll = true; render(); });
    $$('[data-mvt]', m).forEach(b => b.onclick = () => { ui.mvT = b.dataset.mvt; App.keepScroll = true; render(); });
    { const q = $('#mvQ', m); if (q) q.oninput = () => { ui.mvQ = q.value; App.keepScroll = true; render(); setTimeout(() => { const e = $('#mvQ'); if (e) { e.focus(); e.setSelectionRange(e.value.length, e.value.length); } }); }; }
    const LA = $('#lgAll', m); if (LA) LA.onchange = () => { ui.lgAll = LA.checked; App.keepScroll = true; render(); };
    const LB = $('#lgAllB', m); if (LB) LB.onclick = () => { ui.lgAll = !ui.lgAll; App.keepScroll = true; render(); };
    const ZQ = $('#zQ', m); if (ZQ) ZQ.oninput = () => { ui.zQ = ZQ.value; clearTimeout(ui.zT); ui.zT = setTimeout(() => { App.keepScroll = true; render(); const n = $('#zQ'); if (n) { n.focus(); n.setSelectionRange(n.value.length, n.value.length); } }, 250); };
    const LQ = $('#lgQ', m); if (LQ) LQ.oninput = () => { ui.lgQ = LQ.value; clearTimeout(ui.lgT); ui.lgT = setTimeout(() => { App.keepScroll = true; render(); const n = $('#lgQ'); if (n) { n.focus(); n.setSelectionRange(n.value.length, n.value.length); } }, 250); };
    $$('[data-g]', m).forEach(b => b.onclick = () => { if (b.dataset.g === 'prayer' && API.live) { location.hash = '#prayer'; return; } ui.stG = b.dataset.g; ui.stC = ''; try { localStorage.setItem('kiswa-pos-stG', ui.stG); } catch (e) { /* مساحة */ } render(); });
    $$('[data-wh]', m).forEach(b => b.onclick = () => { ui.stW = b.dataset.wh; ui.stN = 0; App.keepScroll = true; render(); });
    { const wb = $('#whBtn', m), wp = $('.whpop', m); if (wb && wp) {
      const close = () => { wp.hidden = true; wb.setAttribute('aria-expanded', 'false'); document.removeEventListener('pointerdown', out, true); document.removeEventListener('keydown', key, true); };
      const out = e => { if (!e.target.closest('.whdd')) close(); }, key = e => { if (e.key === 'Escape') { close(); wb.focus(); } };
      wb.onclick = () => { if (!wp.hidden) return close(); wp.hidden = false; wb.setAttribute('aria-expanded', 'true'); document.addEventListener('pointerdown', out, true); document.addEventListener('keydown', key, true); const o = $('.whopt.on', wp); if (o) o.focus(); };
      $$('[data-whv]', wp).forEach(b => b.onclick = () => { close(); const v = b.dataset.whv; if (ui.stTab === 'count') ui.cnt = { w: v, q: {} }; else ui.stW = v; ui.stN = 0; App.keepScroll = true; render(); });
    } }
    const W = $('#stW', m); if (W) W.onchange = () => { if (ui.stTab === 'count') { ui.cnt = { w: W.value, q: {} }; } else ui.stW = W.value; render(); };
    if ((ui.stTab || 'items') === 'items') K.stock.listBind(m);
    $$('[data-pr]', m).forEach(r => r.onclick = () => K.productSheet(prod(r.dataset.pr)));
    const on = (id, f) => { const b = $(id, m); if (b) b.onclick = f; }; on('#newPr', () => K.stock.edit()); on('#stIm', () => K.stock.importDialog()); on('#stBp', () => K.stock.bulkPrice()); on('#stBuy', () => newPurchase()); on('#stPl', () => K.priceLog()); on('#stLb', () => labelsDialog(st().products.filter(p => p.active && p.barcode && K.inGroup(p) && (!ui.stC || p.category === ui.stC) && (!ui.stQ || hit(p, ui.stQ))).map(p => ({ p, n: 1 }))));
    if (ui.stTab === 'count') bindCount(m);
  };
  const byCode = v => { const h = K.codeHit(digits(v).trim()); return h ? h.p : null; };

  function qtyDialog(p, wid, done) {
    if (lockedP(p)) return toast('أطقم الصلاة والسجاد ما تتعدّل كمياتها من حساب مدير الفرع', true);
    const cur = qAt(wid, p.id); let mode = 'add';
    const R = { add: ['كمية إضافية', 'تصحيح كمية'], out: ['تالف', 'عينة', 'استخدام داخلي', 'تصحيح كمية'], set: ['جرد'] };
    const d = modal('<h2>تعديل كمية ' + esc(p.name) + '</h2><p class="mute" style="margin:0">' + esc(whName(wid)) + '، الموجود الآن <b class="num">' + qtyf(cur) + '</b> ' + esc(p.unit) + '</p><div class="seg" id="sg"><button data-m="add">إضافة</button><button data-m="out">خصم</button><button data-m="set">تحديد الكمية الفعلية</button></div><label class="f"><span id="ql"></span><input id="qv" inputmode="decimal" dir="ltr"></label><label class="f">السبب<input id="qn" list="qr"><datalist id="qr"></datalist></label><div class="chg"><span>الكمية بعد التعديل</span><span class="num" id="qa"></span></div><p class="small mute" style="margin:0">البضاعة المشتراة تدخل من فاتورة شراء عشان ينحسب رأس المال والمورد.</p><div class="row end"><button class="btn" data-close>إلغاء</button><button class="btn pri" id="ok">حفظ</button></div>');
    const V = $('#qv', d.el); const after = () => r3(mode === 'add' ? cur + num(V.value) : mode === 'out' ? cur - num(V.value) : num(V.value)); const upd = () => { const a = after(); $('#qa', d.el).textContent = qtyf(a); $('#qa', d.el).className = 'num ' + (a < 0 ? 'bad' : ''); };
    const set = x => { mode = x; $$('#sg button', d.el).forEach(b => b.classList.toggle('on', b.dataset.m === x)); $('#ql', d.el).textContent = x === 'set' ? 'الكمية الفعلية بعد العد' : 'الكمية (' + p.unit + ')'; $('#qn', d.el).value = R[x][0]; $('#qr', d.el).innerHTML = R[x].map(t => '<option value="' + t + '">').join(''); upd(); };
    $$('#sg button', d.el).forEach(b => b.onclick = () => { set(b.dataset.m); V.focus(); }); V.oninput = upd; set('add');
    $('#ok', d.el).onclick = async () => { const v = num(V.value); if (mode !== 'set' && !(v > 0) || !V.value.trim()) return toast('اكتب الكمية', true); if (after() < 0) return toast('الموجود ' + qtyf(cur) + ' فقط', true); try { const n = $('#qn', d.el).value.trim(); if (mode === 'set') await run('adjust_stock', wid, p.id, v, n); else await run('change_stock', wid, p.id, mode === 'add' ? v : -v, n); d.close(); toast('تعدلت الكمية'); done(); } catch (e) { } };
  }

  // ---------- ملصقات الباركود ----------
  const LB = { '50x25': [50, 25], '40x30': [40, 30], '58x30': [58, 30], a4: null };
  const chunk = (a, n) => { const o = []; for (let i = 0; i < a.length; i += n) o.push(a.slice(i, i + n)); return o; };
  function labelsDialog(rows) {
    if (!rows.length) return toast('ما فيه أصناف لها باركود هنا', true); let size = '50x25'; try { size = localStorage.getItem('kiswa-label') || size; } catch (e) { /* */ } if (!(size in LB)) size = '50x25';
    const d = modal('<div class="row between"><h2>طباعة ملصقات الباركود</h2><button class="btn sm ghost" data-close>إغلاق</button></div><div class="grid g2"><label class="f">مقاس الملصق<select id="ls"><option value="50x25">50 × 25 مم</option><option value="40x30">40 × 30 مم</option><option value="58x30">58 × 30 مم</option><option value="a4">ورقة A4 (24 ملصق)</option></select><small class="mute">لازم يطابق مقاس رول الملصقات، ونفس المقاس في إعدادات الطابعة (حجم الورق). لو اختلفوا ينقص الملصق من جنب</small></label><div class="f"><span>السعر على الملصق</span><div class="seg lpseg" id="lpS"><button type="button" data-lp="1">مع السعر</button><button type="button" data-lp="0">بدون سعر</button></div></div></div><div class="lprev" id="lv"></div><div class="scroll" style="max-height:38vh">' + table(['الصنف', 'عدد الملصقات'], rows.map((r, i) => tr(['<b>' + esc(r.p.name) + '</b><br><span class="num small mute">' + esc(r.p.barcode) + '</span>', '<input data-n="' + i + '" inputmode="numeric" dir="ltr" value="' + r.n + '" style="width:90px">']))) + '</div><div class="row between"><button class="btn sm ghost" id="lz">تصفير الكل</button><div class="row"><span class="mute small" id="lc"></span><button class="btn sm ghost" id="ok" title="يفتح الملصقات كملف PDF في تبويب جديد، لو نافذة الطباعة علقت">ملف PDF</button><button class="btn pri" id="lpd">' + icon('print') + 'طباعة</button></div></div>', { wide: true, noFocus: true });
    const S = $('#ls', d.el); S.value = size; let withP = true; try { withP = localStorage.getItem('kiswa-label-price') !== '0'; } catch (e) { /* */ } const segP = () => $$('[data-lp]', d.el).forEach(b => { const on = (b.dataset.lp === '1') === withP; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }); const one = (p, sz) => '<div class="lab l' + sz + '"><b>' + esc(p.name) + '</b><div class="bc">' + K.barcode(p.barcode) + '</div><span class="n">' + esc(p.barcode) + '</span>' + (withP && +p.price ? '<strong><span class="n">' + money(p.price) + '</span> ر.س</strong>' : '') + '</div>';
    const N = () => $$('[data-n]', d.el).map(i => Math.min(500, Math.round(num(i.value)))); const upd = () => { const n = N(), k = n.findIndex(x => x > 0); $('#lc', d.el).textContent = n.reduce((a, x) => a + x, 0) + ' ملصق'; $('#lv', d.el).innerHTML = one(rows[k < 0 ? 0 : k].p, S.value === 'a4' ? 'a4' : S.value); }; d.el.addEventListener('input', upd); upd();
    segP(); $$('[data-lp]', d.el).forEach(b => b.onclick = () => { withP = b.dataset.lp === '1'; try { localStorage.setItem('kiswa-label-price', withP ? '1' : '0'); } catch (e) { /* */ } segP(); upd(); });
    $('#lz', d.el).onclick = () => { $$('[data-n]', d.el).forEach(i => i.value = 0); upd(); };
    $('#ok', d.el).onclick = async () => { const n = N(); const l = rows.flatMap((r, i) => Array(n[i]).fill(r.p)); if (!l.length) return toast('حدد عدد الملصقات', true); if (l.length > 1500) return toast('اطبع 1500 ملصق كحد أقصى في المرة', true); try { localStorage.setItem('kiswa-label', S.value); } catch (e) { /* */ } const a4 = S.value === 'a4', html = a4 ? ['<div class="labs sheet">' + l.map(p => one(p, 'a4')).join('') + '</div>'] : l.map(p => one(p, S.value));
      // ملف PDF بمقاس الملصق ينفتح في تبويب جديد ويطبع من هناك (أضمن من الطباعة من داخل الصفحة مع طابعات الملصقات)
      const w = window.open('', '_blank'); if (w) w.document.write('<p dir="rtl" style="font:16px sans-serif;padding:24px">جاري تجهيز الملصقات…</p>');
      const b = $('#ok', d.el); b.disabled = true;
      try { const f = await K.labelsPDF(a4 ? [] .concat(chunk(l, 24).map(g => '<div class="labs sheet">' + g.map(p => one(p, 'a4')).join('') + '</div>')) : html, a4 ? [210, 297] : LB[S.value], 'ملصقات باركود ' + l.length); const u = URL.createObjectURL(f); if (w && !w.closed) { w.location.href = u; if (window.KFx) KFx.dlDone(); } else K.saveFile(f); toast('انفتح ملف الملصقات'); }
      catch (e) { if (window.KFx) KFx.dlCancel(); if (w) w.close(); toast('تعذر تجهيز الملصقات، جرّب مرة ثانية', true); } finally { b.disabled = false; } };
    $('#lpd', d.el).onclick = () => { const n = N(); const l = rows.flatMap((r, i) => Array(n[i]).fill(r.p)); if (!l.length) return toast('حدد عدد الملصقات', true); K.printHTML('<div class="labs ' + (S.value === 'a4' ? 'sheet' : '') + '">' + l.map(p => one(p, S.value)).join('') + '</div>', S.value === 'a4' ? 'a4' : LB[S.value]); };
  }

  // ---------- الجرد ----------
  const countWh = () => { const w = writable(); if (!ui.cnt || !w.some(x => x.id === ui.cnt.w)) ui.cnt = { w: (w.find(x => x.id === ui.stW) || w[0]).id, q: {} }; return ui.cnt.w; };
  function countBody() {
    const w = countWh(), c = ui.cnt; const list = st().products.filter(p => (p.active || qAt(w, p.id)) && K.inGroup(p) && !lockedP(p)); const H = ['الصنف', 'في النظام', 'العدد الفعلي', 'الفرق'];
    return '<div class="card"><div class="row between"><div class="filters" style="flex:1"><div class="find">' + icon('scan') + '<input id="cq" placeholder="امسح الباركود: كل مسحة تزيد العدد واحد" autocomplete="off"></div></div><span id="cs" class="mute"></span><button class="btn pri" id="cok">حفظ الجرد</button></div><p class="small mute">اكتب العدد الفعلي للأصناف اللي عدّيتها فقط. الفارغ ما يتغير.</p>' + table(H, list.map(p => tr(['<span class="row" style="flex-wrap:nowrap">' + thumb(p, 36) + '<b>' + esc(p.name) + '</b></span>', '<span class="num">' + qtyf(qAt(w, p.id)) + '</span> ' + esc(p.unit), '<input data-c="' + p.id + '" inputmode="decimal" dir="ltr" style="width:110px" value="' + (c.q[p.id] == null ? '' : c.q[p.id]) + '">', '<b class="num" data-d="' + p.id + '"></b>'], 'data-row="' + p.id + '"', H)), { stack: true }) + '</div>';
  }
  function bindCount(m) {
    const c = ui.cnt, w = c.w; const upd = () => { let n = 0, v = 0; $$('[data-d]', m).forEach(e => { const id = e.dataset.d; if (c.q[id] == null) { e.textContent = ''; return; } const x = r3(c.q[id] - qAt(w, id)); if (x) n++; v += x * prod(id).cost; e.textContent = (x > 0 ? '+' : '') + qtyf(x); e.className = 'num ' + (x < 0 ? 'bad' : 'ok'); }); $('#cs', m).textContent = Object.keys(c.q).length + ' معدود، ' + n + ' فيها فرق' + (n ? ' بقيمة ' + money(v) : ''); }; upd();
    $$('[data-c]', m).forEach(i => i.oninput = () => { if (i.value.trim() === '') delete c.q[i.dataset.c]; else c.q[i.dataset.c] = num(i.value); upd(); });
    const q = $('#cq', m); q.focus(); q.onkeydown = e => { if (e.key !== 'Enter' || !q.value.trim()) return; const p = byCode(q.value); q.value = ''; if (!p) { K.beep(false); return toast('ما فيه صنف بهذا الباركود', true); } K.beep(true); const i = $('[data-c="' + p.id + '"]', m); if (p.unit === 'متر') { i.focus(); i.select(); } else { c.q[p.id] = (c.q[p.id] || 0) + 1; i.value = c.q[p.id]; upd(); } i.closest('tr').scrollIntoView({ block: 'center' }); };
    $('#cok', m).onclick = async () => {
      const l = Object.keys(c.q).filter(id => r3(c.q[id] - qAt(w, id))); if (!Object.keys(c.q).length) return toast('اكتب عدد صنف واحد على الأقل', true); const bad = l.find(id => prod(id).unit !== 'متر' && c.q[id] % 1); if (bad) return toast('العدد لازم صحيح: ' + prod(bad).name, true);
      let k = 0; for (const id of l) { try { await run('adjust_stock', w, id, c.q[id], 'جرد'); delete c.q[id]; k++; } catch (e) { render(); return; } } ui.cnt = { w, q: {} }; toast(k ? 'انحفظ الجرد: ' + k + ' صنف تعدل' : 'الجرد مطابق، ما فيه فروقات'); render();
    };
  }
  Object.assign(K, { camScan, camOK });
  K.stock = { r3, num, norm, UNITS, cats, opts, whOpts, writable, buyWh, qAt, qOf, minOf, state, profit, moveRow, shrink, camScan, camOK, byCode, labelsDialog, qtyDialog, newPurchase: () => newPurchase() };

  // ================= المشتريات =================
  const sup = id => st().suppliers.find(s => s.id === id) || {};
  const PAYM = { credit: 'آجل على حساب المورد', bank: 'تحويل بنكي', cash: 'نقداً من الإدارة' };
  Views.purchases = () => {
    if (ui.po) return editor(); const tab = ui.puTab || 'po', mine = visibleWarehouses().map(w => w.id), q = ui.puQ || ''; let body;
    if (tab === 'po') {
      const list = st().purchases.filter(p => (isGlobal() || mine.includes(p.warehouse_id)) && (!q || norm(p.no + ' ' + (p.supplier_invoice_no || '') + ' ' + sup(p.supplier_id).name).includes(norm(q)))).slice().reverse(); const H = ['الرقم', 'المورد', 'رقم فاتورته', 'التاريخ', 'دخلت في', 'الدفع', 'الإجمالي'];
      body = '<div class="filters" style="margin-bottom:12px"><div class="find">' + icon('scan') + '<input id="puQ" placeholder="اسم المورد أو رقم الفاتورة" value="' + esc(q) + '"></div></div>' + table(H, list.slice(0, 400).map(p => tr(['<b class="num">' + esc(p.no) + '</b>' + (p.status === 'void' ? ' <span class="tag bad">ملغاة</span>' : '') + ((p.attachments || []).length ? ' <span class="clip" title="فيها صورة الفاتورة">' + icon('note') + '</span>' : ''), esc(sup(p.supplier_id).name || ''), '<span class="num">' + esc(p.supplier_invoice_no || '—') + '</span>', '<span class="num">' + esc(p.date) + '</span>', esc(whName(p.warehouse_id)), p.pay_method === 'credit' ? '<span class="tag warn">آجل</span>' : esc(payName(p.pay_method)), sar(p.total)], 'class="click" data-po="' + p.id + '"', H)), { stack: true, empty: q ? 'ما لقينا فاتورة بهذا البحث' : 'ما فيه فواتير شراء. صوّر أول فاتورة أو أدخلها يدوياً.' });
    } else {
      const H = ['المورد', 'الرقم الضريبي', 'الجوال', 'المدينة', 'المستحق له', ''];
      body = table(H, st().suppliers.map(s => tr(['<b>' + esc(s.name) + '</b>', '<span class="num">' + esc(s.vat_number || '') + '</span>', '<span class="num">' + esc(s.phone || '') + '</span>', esc(s.city || ''), sar(s.balance || 0), isGlobal() ? '<span class="row"><button class="btn sm" data-stm="' + s.id + '">كشف حساب</button>' + (+s.balance > 0 ? '<button class="btn sm pri" data-pays="' + s.id + '">سداد</button>' : '') + '</span>' : ''], can('admin') ? 'class="click" data-sup="' + s.id + '"' : '', H)), { stack: true, empty: 'الموردون ينضافون تلقائياً مع أول فاتورة لهم' });
    }
    const dr = draft(); return K.head('المشتريات والموردون', '', (buyWh().length ? '<button class="btn pri" id="newAi">' + icon('camera') + 'تصوير فاتورة</button><button class="btn" id="newPo">إدخال يدوي</button>' : '') + (can('admin') ? '<button class="btn" id="newSup">مورد جديد</button>' : '') + exportBtn('المشتريات')) + (dr ? '<div class="note-bar"><span>عندك فاتورة ما اكتملت' + (dr.supplier ? ' من ' + esc(dr.supplier) : '') + ' (' + dr.lines.length + ' صنف).</span><button class="btn sm pri" id="drG">استكمال</button><button class="btn sm ghost" id="drX">حذفها</button></div>' : '') +
      '<div class="tabs"><button data-t="po" class="' + (tab === 'po' ? 'on' : '') + '">فواتير الشراء</button><button data-t="sup" class="' + (tab === 'sup' ? 'on' : '') + '">الموردون</button></div><div class="card">' + body + '</div>';
  };
  Views.purchases_bind = m => {
    if (ui.po) return bindEditor(m); const on = (id, f) => { const b = $(id, m); if (b) b.onclick = f; };
    $$('[data-t]', m).forEach(b => b.onclick = () => { ui.puTab = b.dataset.t; render(); }); const q = $('#puQ', m); if (q) q.oninput = () => { ui.puQ = q.value; clearTimeout(ui.sT); ui.sT = setTimeout(() => { if (App.view !== 'purchases') return; render(); const n = $('#puQ'); if (n) { n.focus(); n.setSelectionRange(n.value.length, n.value.length); } }, 250); };
    $$('[data-stm]', m).forEach(b => b.onclick = e => { e.stopPropagation(); K.statement(sup(b.dataset.stm)); }); $$('[data-pays]', m).forEach(b => b.onclick = e => { e.stopPropagation(); K.paySupplier(sup(b.dataset.pays)); }); $$('[data-sup]', m).forEach(r => r.onclick = () => K.supplierDialog(sup(r.dataset.sup)));
    $$('[data-po]', m).forEach(r => r.onclick = () => purchaseSheet(st().purchases.find(x => x.id === r.dataset.po)));
    on('#newSup', () => K.supplierDialog()); on('#newPo', () => newPurchase()); on('#newAi', () => newPurchase(true)); on('#drG', () => { ui.po = draft(); render(); }); on('#drX', () => { dropDraft(); render(); });
  };
  function purchaseSheet(p) {
    const its = st().purchase_items.filter(i => i.purchase_id === p.id), v = p.status === 'void';
    const d = modal('<div class="row between"><h2>فاتورة شراء <span class="num">' + esc(p.no) + '</span>' + (v ? ' <span class="tag bad">ملغاة</span>' : '') + '</h2><button class="btn sm ghost" data-close>إغلاق</button></div><div class="facts"><div><span>المورد</span><b>' + esc(sup(p.supplier_id).name || '') + '</b></div><div><span>رقم فاتورته</span><b class="num">' + esc(p.supplier_invoice_no || '—') + '</b></div><div><span>التاريخ</span><b class="num">' + esc(p.date) + '</b></div><div><span>الدفع</span><b>' + PAYM[p.pay_method] + '</b></div></div>' + (v ? '<p class="bad" style="margin:0">سبب الإلغاء: ' + esc(p.void_reason || '') + '</p>' : '') + table(['الصنف', 'الكمية', 'رأس المال للوحدة', 'الإجمالي'], its.map(i => tr(['<b>' + esc(prod(i.product_id).name) + '</b>', '<span class="num">' + qtyf(i.qty) + '</span> ' + esc(prod(i.product_id).unit || ''), '<span class="num">' + money(i.unit_cost) + '</span>', '<span class="num">' + money(i.line_total) + '</span>']))) + '<div class="tot"><span>قبل الضريبة</span><b class="num">' + money(p.subtotal) + '</b><span>الضريبة</span><b class="num">' + money(p.vat) + '</b><span>الإجمالي</span><b class="num">' + money(p.total) + '</b><span>المدفوع</span><b class="num">' + money(p.paid) + '</b></div><p class="small mute" style="margin:0">دخلت في ' + esc(whName(p.warehouse_id)) + (p.created_by ? '، سجلها ' + esc(staffName(p.created_by)) : '') + (p.note ? '<br>' + esc(p.note) : '') + '</p><div class="row">' + (v ? '' : '<button class="btn" id="lb">' + icon('print') + 'ملصقات الأصناف</button>') + (p.attachments || []).map((a, i) => '<button class="btn" data-at="' + i + '">صورة الفاتورة' + (p.attachments.length > 1 ? ' ' + (i + 1) : '') + '</button>').join('') + (!v && can('admin', 'accountant') ? '<button class="btn ghost danger" id="vd">إلغاء الفاتورة</button>' : '') + '</div>', { wide: true, noFocus: true });
    $$('[data-at]', d.el).forEach(b => b.onclick = async () => { const w = window.open('', '_blank'); try { const u = await API.fileUrl(p.attachments[b.dataset.at]); if (w) w.location = u; else location.href = u; } catch (e) { if (w) w.close(); toast(e.userMessage || 'تعذر فتح الصورة', true); } });
    const lb = $('#lb', d.el); if (lb) lb.onclick = () => labelsDialog(its.map(i => ({ p: prod(i.product_id), n: prod(i.product_id).unit === 'متر' ? 1 : Math.min(500, Math.round(i.qty)) })).filter(x => x.p.barcode));
    const vd = $('#vd', d.el); if (vd) vd.onclick = () => { const c = modal('<h2>إلغاء ' + esc(p.no) + '؟</h2><p class="mute" style="margin:0">تطلع كمياتها من المخزون، ويرجع رأس المال وحساب المورد كما كان. تبقى الفاتورة محفوظة كملغاة.</p><label class="f">السبب<input id="vr"></label><div class="row end"><button class="btn" data-close>رجوع</button><button class="btn danger" id="ok">إلغاء الفاتورة</button></div>'); $('#ok', c.el).onclick = async () => { if (!$('#vr', c.el).value.trim()) return toast('اكتب السبب', true); try { await run('void_purchase', p.id, $('#vr', c.el).value); c.close(); d.close(); toast('انلغت الفاتورة ورجع المخزون'); render(); } catch (e) { } }; };
  }

  // ---------- محرر فاتورة الشراء ----------
  const DK = () => 'kiswa-po-' + (API.live ? 'live' : 'demo') + '-' + me().id;
  const draft = () => { try { const d = JSON.parse(localStorage.getItem(DK())); return d && d.lines && (d.lines.some(l => l.name || l.product_id) || d.files.length) ? d : null; } catch (e) { return null; } };
  const dropDraft = () => { try { localStorage.removeItem(DK()); } catch (e) { /* */ } };
  const keep = () => { try { localStorage.setItem(DK(), JSON.stringify(ui.po)); } catch (e) { /* مساحة */ } };
  const uuid = () => '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, x => (+x ^ crypto.getRandomValues(new Uint8Array(1))[0] & 15 >> +x / 4).toString(16));
  const blankLine = () => ({ name: '', product_id: null, isNew: false, category: 'أقمشة', unit: 'قطعة', qty: '', price: '', total: '', sell: '' });
  function newPurchase(ai) {
    const w = buyWh(); ui.po = { ref: uuid(), supplier: '', supplier_id: null, vat_number: '', phone: '', city: '', inv: '', date: K.today(), wh: (w.find(x => !x.branch_id) || w[0]).id, pay: 'credit', mode: 'ex', disc: '', vat: null, note: '', lines: [blankLine()], files: [], paper: null, warn: [], source: 'manual' };
    if (App.view !== 'purchases') location.hash = 'purchases'; else render(); if (ai) setTimeout(() => { const f = $('#up'); if (f) f.click(); }, 60);
  }
  // كل الحساب هنا: إجمالي السطر هو المرجع، ثم خصم الفاتورة، ثم الضريبة حسب نوع الأسعار
  function calc(o) {
    const rate = +st().settings.vat_rate, L = o.lines.map(l => r2(num(l.total))), gross = r2(L.reduce((a, x) => a + x, 0)), disc = Math.min(gross, r2(num(o.disc))), due = r2(gross - disc);
    const sub = o.mode === 'in' ? r2(due * 100 / (100 + rate)) : due; const auto = o.mode === 'no' ? 0 : o.mode === 'in' ? r2(due - sub) : r2(sub * rate / 100 + 1e-9); const vat = o.vat == null || o.mode !== 'ex' ? auto : r2(num(o.vat));
    const nets = L.map(x => gross ? r2(x * sub / gross) : 0); const left = r2(sub - nets.reduce((a, x) => a + x, 0)); if (left) { const k = nets.indexOf(Math.max(...nets)); nets[k] = r2(nets[k] + left); }
    return { gross, disc, sub, vat, total: r2(sub + vat), nets };
  }
  const supMatch = o => { const n = norm(o.supplier); return (o.vat_number && st().suppliers.find(s => s.vat_number === o.vat_number)) || (n && st().suppliers.find(s => norm(s.name) === n)) || null; };
  function matchProduct(i) {
    const n = norm(i.name), a = (st().product_aliases || []).find(x => norm(x.name) === n); if (a && prod(a.product_id).name) return prod(a.product_id);
    return (i.code && byCode(i.code)) || st().products.find(p => norm(p.name) === n) || (i.match && st().products.find(p => p.sku === i.match)) || null;
  }
  function applyScan(o, r) {
    const s = r.supplier || {}; o.source = 'ai'; o.supplier = s.name || o.supplier; o.vat_number = s.vat_number || ''; o.phone = s.phone || ''; o.city = s.city || ''; const m = supMatch(o); if (m) { o.supplier_id = m.id; o.supplier = m.name; } else o.supplier_id = null;
    o.inv = r.invoice_no || o.inv; if (r.date && r.date <= K.today()) o.date = r.date; o.warn = (r.warnings || []).slice(); if (r.date && r.date > K.today()) o.warn.push('تاريخ الفاتورة المقروء في المستقبل (' + r.date + ')، راجع التاريخ');
    o.mode = r.prices_include_vat === true ? 'in' : r.vat === 0 || (r.vat == null && r.total != null && r.subtotal != null && r.total === r.subtotal) ? 'no' : 'ex'; o.disc = r.discount ? String(r.discount) : ''; o.vat = null; o.paper = { subtotal: r.subtotal, vat: r.vat, total: r.total };
    o.lines = r.items.map(i => {
      const p = matchProduct(i), q = i.qty, t = i.line_total != null ? i.line_total : q && i.unit_price != null ? r2(q * i.unit_price - (i.discount || 0)) : null; const u = p ? p.unit : i.unit || 'قطعة';
      const off = q && i.unit_price != null && i.line_total != null && Math.abs(q * i.unit_price - (i.discount || 0) - i.line_total) > Math.max(0.05, i.line_total * 0.005);
      return { name: p ? p.name : i.name, alias: i.name, product_id: p ? p.id : null, isNew: !p, guess: !!p && norm(p.name) !== norm(i.name), category: guessCat(i.name), unit: u, code: i.code && /^\d{8,14}$/.test(i.code) ? i.code : '', qty: q == null ? '' : String(q), price: i.unit_price != null ? String(i.unit_price) : q && t != null ? String(r2(t / q)) : '', total: t == null ? '' : String(t), sell: p && +p.price ? String(+p.price) : '', check: i.unclear ? 'الخط غير واضح، راجع السطر' : off ? 'الكمية × السعر ما تطابق الإجمالي' : '' };
    }); if (!o.lines.length) o.lines = [blankLine()];
    if (o.mode === 'ex' && r.vat != null && Math.abs(calc(o).vat - r.vat) <= 1) o.vat = String(r.vat);
  }
  const guessCat = n => /سجاد/.test(n) ? 'سجاد' : /جلال|طقم|شرشف/.test(n) ? 'أطقم صلاة' : /بوكس|هدي/.test(n) ? 'بوكسات هدايا' : /سبح|كيس|شريط|خيط|علب|مشبك|حقيب/.test(n) ? 'إكسسوارات' : 'أقمشة';

  function editor() {
    const o = ui.po, w = buyWh(), ready = !API.live || st().settings.ai_ready;
    return K.head('فاتورة شراء', '', '<button class="btn" id="pc">رجوع للقائمة</button><button class="btn pri" id="ps">' + icon('check') + 'حفظ وإدخال المخزون</button>') +
      '<div class="poed"><div class="stack"><div class="card scanbox" id="sb"><input type="file" id="up" accept="image/*,application/pdf" multiple hidden>' + (o.files.length ? '<div class="row between"><b>' + (o.files.length > 1 ? o.files.length + ' صفحات' : 'الفاتورة المرفقة') + '</b><div class="row"><button class="btn sm" id="upb">إضافة صفحة</button>' + (ready ? '<button class="btn sm pri" id="rd">' + icon('spark') + (o.source === 'ai' ? 'إعادة القراءة' : 'قراءة الفاتورة') + '</button>' : '') + '</div></div><div class="pages" id="pgs"></div>' : '<button class="drop" id="upb">' + icon('camera') + '<b>صوّر الفاتورة أو ارفعها</b><span>' + (ready ? 'ينقرأ المورد ورقم الفاتورة والأصناف والكميات والأسعار تلقائياً، وتراجعها قبل الحفظ.' : 'تنحفظ الصورة مع الفاتورة.') + '<br>صورة أو PDF، حتى 8 صفحات.</span></button>') + (ready ? '' : '<p class="small warn" style="margin:0">القراءة التلقائية غير مفعّلة. ' + (can('admin') ? '<button class="lnk" id="goai">تفعيلها من الإعدادات</button>' : 'المالك يفعّلها من الإعدادات.') + '</p>') + '</div>' +
      '<div class="card stack"><h2>بيانات الفاتورة</h2><label class="f">المورد<input id="fs" list="sl" autocomplete="off" value="' + esc(o.supplier) + '" placeholder="اختر أو اكتب مورد جديد"><datalist id="sl">' + st().suppliers.map(s => '<option value="' + esc(s.name) + '">').join('') + '</datalist></label><div id="nsup"></div><div class="grid g2"><label class="f">رقم فاتورة المورد<input id="fi" dir="ltr" value="' + esc(o.inv) + '"></label><label class="f">التاريخ<input id="fd" type="date" max="' + K.today() + '" value="' + esc(o.date) + '"></label><label class="f">تدخل في مستودع<select id="fw">' + whOpts(w, o.wh) + '</select></label><label class="f">الدفع<select id="fp">' + Object.entries(PAYM).map(([k, l]) => '<option value="' + k + '"' + (k === o.pay ? ' selected' : '') + '>' + l + '</option>').join('') + '</select></label></div><label class="f">ملاحظة<input id="fn" value="' + esc(o.note) + '"></label></div></div>' +
      '<div class="stack"><div id="wn"></div><div class="card stack"><div class="row between"><h2>الأصناف</h2><div class="seg" id="vm"><button data-v="ex">الأسعار قبل الضريبة</button><button data-v="in">شاملة الضريبة</button><button data-v="no">بدون ضريبة</button></div></div><div id="ln"></div><button class="btn" id="al">' + icon('plus') + 'إضافة سطر</button></div><div class="card"><div class="tot" id="tt"></div><div id="ck"></div></div></div></div>';
  }
  function bindEditor(m) {
    const o = ui.po, on = (id, f) => { const b = $(id, m); if (b) b.onclick = f; }; const F = (id, k, ev) => { const e = $(id, m); e[ev || 'oninput'] = () => { o[k] = e.value; keep(); }; };
    F('#fi', 'inv'); F('#fd', 'date', 'onchange'); F('#fw', 'wh', 'onchange'); F('#fp', 'pay', 'onchange'); F('#fn', 'note');
    const ns = () => { const s = supMatch(o); o.supplier_id = s ? s.id : null; $('#nsup', m).innerHTML = !o.supplier.trim() ? '' : s ? '<span class="small mute">المستحق له الآن <b class="num">' + money(s.balance) + '</b> ر.س</span>' : '<div class="grid g2"><label class="f">الرقم الضريبي<input id="sv" inputmode="numeric" dir="ltr" value="' + esc(o.vat_number) + '"></label><label class="f">الجوال<input id="sp" inputmode="tel" dir="ltr" value="' + esc(o.phone) + '"></label></div><span class="small ok">مورد جديد، ينضاف مع حفظ الفاتورة.</span>'; const v = $('#sv', m), p = $('#sp', m); if (v) { v.oninput = () => { o.vat_number = digits(v.value).trim(); keep(); }; p.oninput = () => { o.phone = digits(p.value).trim(); keep(); }; } };
    $('#fs', m).oninput = e => { o.supplier = e.target.value; if (supMatch({ supplier: o.supplier })) o.vat_number = ''; ns(); keep(); }; ns();
    on('#pc', () => { ui.po = null; render(); }); on('#al', () => { o.lines.push(blankLine()); drawLines(); const x = $$('#ln .li-n', m).pop(); if (x) x.focus(); }); on('#goai', () => { ui.seTab = 'ai'; location.hash = 'settings'; });
    $$('#vm button', m).forEach(b => b.onclick = () => { o.mode = b.dataset.v; o.vat = null; totals(); keep(); });
    // ---------- الملفات والقراءة ----------
    const up = $('#up', m); on('#upb', () => up.click()); const box = $('#sb', m); ['dragover', 'dragleave', 'drop'].forEach(ev => box.addEventListener(ev, e => { e.preventDefault(); box.classList.toggle('over', ev === 'dragover'); if (ev === 'drop') take(e.dataTransfer.files); })); up.onchange = () => take(up.files);
    async function take(list) {
      const fs = [...list].slice(0, 8 - o.files.length); if (!fs.length) return; busyBox('جاري رفع الفاتورة…');
      try { for (const f of fs) { const pdf = f.type === 'application/pdf'; if (pdf && f.size > 8e6) throw { userMessage: 'ملف PDF أكبر من 8 ميجا. صوّر الفاتورة بدله' }; let b = f; if (!pdf) b = await shrink(f, 2200, 0.86).catch(() => { throw { userMessage: 'تعذر فتح الصورة «' + f.name + '». جرّب صورة JPG' }; }); o.files.push(await API.uploadInvoice(b, pdf ? 'application/pdf' : 'image/jpeg')); } keep(); } catch (e) { toast(e.userMessage || e.message || 'تعذر رفع الملف', true); return render(); }
      if ((!API.live || st().settings.ai_ready) && o.source === 'manual' && !o.lines.some(l => l.name)) return read(); render();
    }
    function busyBox(t) { box.innerHTML = '<div class="reading"><span class="spin"></span><b>' + t + '</b></div>'; }
    async function read() {
      if (o.source === 'ai' || o.lines.some(l => l.name)) { const c = modal('<h2>إعادة القراءة؟</h2><p class="mute" style="margin:0">الأصناف المكتوبة الآن تنستبدل بنتيجة القراءة.</p><div class="row end"><button class="btn" data-close>رجوع</button><button class="btn pri" id="ok">إعادة القراءة</button></div>'); return $('#ok', c.el).onclick = () => { c.close(); go(); }; } go();
      async function go() { busyBox('جاري قراءة الفاتورة، تأخذ عادة أقل من دقيقة…'); try { const r = await run('scan_invoice', o.files.slice()); if (ui.po !== o) return; if (!r.is_invoice) { toast('الملف ما يبدو فاتورة. راجع الصورة أو أدخلها يدوياً', true); return render(); } applyScan(o, r); keep(); toast('انقرأت الفاتورة، راجعها قبل الحفظ'); } catch (e) { /* ظهرت الرسالة */ } if (ui.po === o && App.view === 'purchases') render(); }
    }
    on('#rd', read); const pg = $('#pgs', m); if (pg) o.files.forEach(async (f, i) => { const e = document.createElement('div'); e.className = 'page'; pg.appendChild(e); let u = null; try { u = await API.fileUrl(f); } catch (x) { /* */ } e.innerHTML = (u ? /\.pdf($|\?)/.test(f) ? '<iframe src="' + esc(u) + '" title="صفحة الفاتورة"></iframe>' : '<a href="' + esc(u) + '" target="_blank" rel="noopener"><img src="' + esc(u) + '" alt="صفحة ' + (i + 1) + '"></a>' : '<div class="empty">تعذر عرض الملف</div>') + '<button class="btn sm ghost danger">إزالة</button>'; $('button', e).onclick = () => { o.files.splice(i, 1); keep(); render(); }; });
    // ---------- السطور ----------
    const adm = can('admin');
    function drawLines() {
      const C = cats(); $('#ln', m).innerHTML = '<div class="lihead"><span>الصنف</span><span>الكمية</span><span>سعر الوحدة</span><span>الإجمالي</span><span>سعر البيع</span><span></span></div>' + o.lines.map((l, i) => { const p = l.product_id && prod(l.product_id); return '<div class="li' + (l.check ? ' chk' : '') + '" data-i="' + i + '"><div class="cell nmc"><input class="li-n" placeholder="اكتب اسم الصنف أو امسح الباركود" autocomplete="off" value="' + esc(l.name) + '" aria-label="الصنف"><div class="sug" hidden></div></div><label class="cell" data-h="الكمية"><input class="li-q" inputmode="decimal" dir="ltr" value="' + esc(l.qty) + '" aria-label="الكمية"></label><label class="cell" data-h="سعر الوحدة"><input class="li-p" inputmode="decimal" dir="ltr" value="' + esc(l.price) + '" aria-label="سعر الوحدة"></label><label class="cell" data-h="الإجمالي"><input class="li-t" inputmode="decimal" dir="ltr" value="' + esc(l.total) + '" aria-label="الإجمالي"></label><label class="cell" data-h="سعر البيع"><input class="li-s" inputmode="decimal" dir="ltr" placeholder="' + (l.isNew ? 'حدده' : '') + '" value="' + esc(l.sell) + '"' + (p && !adm ? ' disabled' : '') + ' aria-label="سعر البيع"></label><button class="ib del" aria-label="حذف السطر">' + icon('trash') + '</button><div class="sub">' +
        (p ? thumb(p, 26) + '<span class="small mute">صنف موجود، بوحدة ' + esc(p.unit) + '. رأس ماله الحالي <span class="num">' + money(p.cost) + '</span></span>' + (l.guess ? '<span class="tag warn">في الفاتورة: ' + esc(l.alias) + '</span><button class="btn sm ghost" data-asnew>مو نفسه، أضفه جديد</button>' : '') : l.isNew || l.name ? '<span class="tag ok">صنف جديد</span><select class="li-c" aria-label="الفئة">' + opts(C, l.category) + '</select><select class="li-u" aria-label="الوحدة">' + opts(UNITS, l.unit) + '</select><input class="li-b" dir="ltr" placeholder="باركود (تلقائي)" value="' + esc(l.code || '') + '" aria-label="الباركود">' : '') + '<span class="small pf num"></span>' + (l.check ? '<span class="small warn">' + esc(l.check) + '</span>' : '') + '</div></div>'; }).join('');
      $$('.li', $('#ln', m)).forEach(row => bindLine(row, o.lines[row.dataset.i])); totals();
    }
    function bindLine(row, l) {
      const q = $('.li-q', row), p = $('.li-p', row), t = $('.li-t', row), n = $('.li-n', row), sg = $('.sug', row); const upd = () => { totals(); keep(); };
      q.oninput = () => { l.qty = q.value; if (num(l.price)) { l.total = String(r2(num(q.value) * num(l.price))); t.value = l.total; } upd(); }; p.oninput = () => { l.price = p.value; l.total = num(l.qty) ? String(r2(num(l.qty) * num(p.value))) : ''; t.value = l.total; upd(); }; t.oninput = () => { l.total = t.value; if (num(l.qty)) { l.price = String(Math.round(num(t.value) / num(l.qty) * 1e4) / 1e4); p.value = l.price; } upd(); }; $('.li-s', row).oninput = e => { l.sell = e.target.value; upd(); };
      $('.del', row).onclick = () => { o.lines.splice(o.lines.indexOf(l), 1); if (!o.lines.length) o.lines.push(blankLine()); drawLines(); keep(); }; const an = $('[data-asnew]', row); if (an) an.onclick = () => { l.product_id = null; l.isNew = true; l.guess = false; l.name = l.alias; l.sell = ''; drawLines(); keep(); };
      const b = (c, k) => { const e = $(c, row); if (e) e.onchange = () => { l[k] = e.value.trim(); keep(); }; }; b('.li-c', 'category'); b('.li-u', 'unit'); b('.li-b', 'code');
      const pickP = x => { Object.assign(l, { product_id: x.id, name: x.name, isNew: false, guess: false, unit: x.unit, sell: +x.price ? String(+x.price) : '' }); if (!l.price && +(x.last_cost || x.cost) && o.mode !== 'in') { l.price = String(+(x.last_cost || x.cost)); if (num(l.qty)) l.total = String(r2(num(l.qty) * num(l.price))); } drawLines(); keep(); const r = $('.li[data-i="' + o.lines.indexOf(l) + '"] .li-q', m); if (r) { r.focus(); r.select(); } };
      const asNew = () => { l.product_id = null; l.isNew = true; l.name = n.value.trim(); l.guess = false; l.category = guessCat(l.name); drawLines(); keep(); const r = $('.li[data-i="' + o.lines.indexOf(l) + '"] .li-q', m); if (r) r.focus(); };
      const look = () => { const v = n.value.trim(); const x = v ? st().products.filter(z => hit(z, v)).slice(0, 7) : st().products.slice(0, 0); sg.hidden = !v; sg.innerHTML = x.map(z => '<button type="button" data-id="' + z.id + '">' + thumb(z, 30) + '<span><b>' + esc(z.name) + '</b><br><span class="small mute">' + esc(z.unit) + '، رأس المال <span class="num">' + money(z.cost) + '</span></span></span></button>').join('') + '<button type="button" data-new>' + icon('plus') + '<span>إضافة «' + esc(v) + '» كصنف جديد</span></button>'; $$('[data-id]', sg).forEach(z => z.onmousedown = e => { e.preventDefault(); pickP(prod(z.dataset.id)); }); $('[data-new]', sg).onmousedown = e => { e.preventDefault(); asNew(); }; };
      n.oninput = () => { l.name = n.value; l.product_id = null; l.isNew = false; look(); keep(); }; n.onfocus = () => { if (!l.product_id && n.value.trim()) look(); }; n.onblur = () => { sg.hidden = true; if (n.value.trim() && !l.product_id && !l.isNew) { const x = matchProduct({ name: n.value }); setTimeout(() => { if (!row.isConnected || l.product_id || l.isNew) return; l.isNew = !x; if (x) { l.product_id = x.id; l.name = x.name; l.unit = x.unit; l.sell = +x.price ? String(+x.price) : ''; } else { l.name = n.value.trim(); l.category = guessCat(l.name); } const f = document.activeElement, cls = f && row.contains(f) && f.classList[0]; drawLines(); const r = cls && $('.li[data-i="' + o.lines.indexOf(l) + '"] .' + cls, m); if (r) r.focus(); }, 0); } };
      n.onkeydown = e => { if (e.key !== 'Enter') return; e.preventDefault(); const x = byCode(n.value); if (x) return pickP(x); const f = $$('[data-id]', sg); if (f.length === 1 || (f.length && norm(prod(f[0].dataset.id).name) === norm(n.value))) pickP(prod(f[0].dataset.id)); else if (n.value.trim()) asNew(); };
    }
    function totals() {
      const c = calc(o); $$('#vm button', m).forEach(b => b.classList.toggle('on', b.dataset.v === o.mode));
      const act = document.activeElement && document.activeElement.id; $('#tt', m).innerHTML = '<span>مجموع الأصناف</span><span class="num">' + money(c.gross) + '</span><label for="dsc">خصم على الفاتورة</label><input id="dsc" inputmode="decimal" dir="ltr" placeholder="0.00" value="' + esc(o.disc) + '"><span>قبل الضريبة</span><span class="num">' + money(c.sub) + '</span>' + (o.mode === 'ex' ? '<label for="vti">الضريبة</label><input id="vti" inputmode="decimal" dir="ltr" value="' + esc(o.vat == null ? c.vat.toFixed(2) : o.vat) + '">' : '<span>الضريبة</span><span class="num">' + money(c.vat) + '</span>') + '<b>إجمالي الفاتورة</b><b class="num g">' + money(c.total) + '</b>';
      const D = $('#dsc', m), V = $('#vti', m); D.onchange = () => { o.disc = D.value; o.vat = null; totals(); keep(); }; if (V) V.onchange = () => { o.vat = V.value.trim() === '' ? null : V.value; totals(); keep(); }; if (act === 'dsc' || act === 'vti') { const e = $('#' + act, m); if (e) e.focus(); }
      const pt = o.paper && o.paper.total; const df = pt != null ? r2(c.total - pt) : 0; $('#ck', m).innerHTML = pt == null ? '' : '<div class="chg ' + (Math.abs(df) <= 0.05 ? 'ok' : 'bad') + '" style="margin-top:12px"><span>' + (Math.abs(df) <= 0.05 ? 'مطابق لإجمالي الورقة' : 'إجمالي الورقة ' + money(pt) + '، الفرق') + '</span><span class="num">' + money(Math.abs(df) <= 0.05 ? pt : df) + '</span></div>';
      $$('.li', m).forEach(row => { const l = o.lines[row.dataset.i], q = num(l.qty), s = num(l.sell), e = $('.pf', row); if (!e || !q || !s || !num(l.total)) { if (e) e.textContent = ''; return; } const cost = r2(c.nets[row.dataset.i] / q), g = profit(s, cost); e.innerHTML = 'رأس المال ' + money(cost) + '، الربح <span class="' + (g.amt < 0 ? 'bad' : 'ok') + '">' + money(g.amt) + '</span>'; });
      $('#wn', m).innerHTML = o.source === 'ai' ? '<div class="note-bar"><span>' + icon('spark') + '</span><span>راجع المقروء مع صورة الفاتورة قبل الحفظ.' + o.warn.map(w => '<br>' + esc(w)).join('') + '</span></div>' : '';
    }
    drawLines();
    on('#ps', async () => {
      const L = o.lines.map((l, i) => ({ l, i })).filter(x => x.l.name.trim() || num(x.l.qty) || num(x.l.total)); const c = calc(o); const bad = (i, msg, cls) => { toast(msg, true); const e = $('.li[data-i="' + i + '"] .' + cls, m); if (e) { e.focus(); e.scrollIntoView({ block: 'center' }); } };
      if (!o.supplier.trim()) { toast('اكتب اسم المورد', true); return $('#fs', m).focus(); } if (o.vat_number && !supMatch(o) && !/^3\d{13}3$/.test(o.vat_number)) return toast('الرقم الضريبي للمورد 15 رقم ويبدأ وينتهي بـ 3', true); if (!L.length) return toast('أضف صنفاً واحداً على الأقل', true);
      for (const { l, i } of L) { if (!l.name.trim()) return bad(i, 'اكتب اسم الصنف', 'li-n'); const q = num(l.qty), u = l.product_id ? prod(l.product_id).unit : l.unit; if (!(q > 0)) return bad(i, 'اكتب كمية ' + l.name, 'li-q'); if (u !== 'متر' && q % 1) return bad(i, 'كمية ' + l.name + ' لازم عدد صحيح (الوحدة ' + u + ')', 'li-q'); if (!(num(l.total) > 0)) return bad(i, 'اكتب سعر ' + l.name, 'li-p'); }
      const pt = o.paper && o.paper.total, off = pt != null && Math.abs(c.total - pt) > 0.05, np = L.filter(x => !x.l.product_id && !num(x.l.sell));
      const send = async dup => {
        const items = L.map(({ l, i }) => { const p = l.product_id && prod(l.product_id), s = num(l.sell); const x = { qty: num(l.qty), line_total: c.nets[i], alias: l.alias || '' }; if (p) { x.product_id = p.id; if (adm && s > 0 && s !== +p.price) x.price = s; } else { x.new = { name: l.name.trim(), category: l.category, unit: l.unit, barcode: digits(l.code || '').trim() }; if (s > 0) x.price = s; } return x; });
        const s = supMatch(o); try { const r = await run('receive_purchase', { client_ref: o.ref, supplier_id: s ? s.id : null, supplier: s ? null : { name: o.supplier.trim(), vat_number: o.vat_number, phone: o.phone, city: o.city }, warehouse_id: o.wh, supplier_invoice_no: o.inv.trim(), date: o.date, pay_method: o.pay, vat: c.vat, note: o.note, attachments: o.files, source: o.source, allow_duplicate: !!dup, items }); ui.po = null; dropDraft(); toast('انحفظت ' + r.no + ' ودخلت الكميات المخزون'); render(); purchaseSheet(st().purchases.find(x => x.id === r.id) || r); } catch (e) { }
      };
      if (!off && !np.length) return send(); const w = modal('<h2>تأكيد قبل الحفظ</h2>' + (off ? '<p style="margin:0">الإجمالي المحسوب <b class="num">' + money(c.total) + '</b> وإجمالي الورقة <b class="num">' + money(pt) + '</b>. الفرق <b class="num bad">' + money(r2(c.total - pt)) + '</b>.</p>' : '') + (np.length ? '<p style="margin:0">' + (np.length === 1 ? '«' + esc(np[0].l.name) + '» بدون سعر بيع' : np.length + ' أصناف جديدة بدون سعر بيع') + '. تدخل المخزون وتبقى مخفية من الكاشير لين تحدد سعرها.</p>' : '') + '<div class="row end"><button class="btn" data-close>رجوع للمراجعة</button><button class="btn pri" id="ok">حفظ كذا</button></div>', { noFocus: true }); $('#ok', w.el).onclick = () => { w.close(); send(); };
    });
  }
  Object.assign(K, { newPurchase });
})();
