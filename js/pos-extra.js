// إضافات الكاشير: وين يتوفر الصنف وطلب التحويل، الحجز بالعربون، ملف العميل، وتنبيه طلبات التحويل
(function () {
  'use strict';
  const { $, $$, esc, r2, money, qtyf, dt, digits, st, me, can, branchName, staffName, prod, toast, modal, run, icon, swatch, payMethods, payName, opt } = K;
  const num = v => { const n = +digits(String(v == null ? '' : v)).replace(',', '.').replace(/[^\d.]/g, ''); return isFinite(n) ? n : 0; };
  const live = () => !!(window.API && API.live);
  const whOf = bid => st().warehouses.find(w => w.branch_id === bid && w.active !== false);
  const whLabel = w => w ? (w.branch_id ? branchName(w.branch_id) : w.name) : '';
  const whById = id => st().warehouses.find(w => w.id === id);
  const ago = t => { const m = Math.round((Date.now() - Date.parse(t)) / 60000); return m < 1 ? 'الحين' : m < 60 ? 'قبل ' + m + ' د' : m < 1440 ? 'قبل ' + Math.round(m / 60) + ' س' : 'قبل ' + Math.round(m / 1440) + ' يوم'; };
  const RS = () => st().reservations || [], TQ = () => st().transfer_requests || [];

  // ---------- المحجوز: يُخصم من المتاح للبيع في الكاشير ----------
  // خيار الطقم ممكن يكون نفسه مجموعة (مثل «سجاد الثريا ملون» = بيج + زيتي + عنابي)، فيتوزع على قطعه
  function optParts(oid, chq) {
    const o = prod(oid), k = o && Array.isArray(o.kit) && o.kit.length ? o.kit : null; if (!k) return [[oid, chq]];
    const tot = k.reduce((a, c) => a + (+c.qty || 1), 0) || 1, f = chq / tot; return k.map(c => [c.product_id, (+c.qty || 1) * f]);
  }
  K.optParts = optParts;
  // كل قطع البوكس حسب الاختيار. التشكيل اليدوي يتخزن «سجاد,سجاد,سجاد|شرشف,شرشف,شرشف»، والشراشف بعد الخط بس إذا تغيرت ألوانها
  K.choiceParts = (p, choice) => {
    const [rg, rb] = String(choice || '').split('|'), l = rg ? rg.split(',') : [], n = +((p.kit_choice || {}).qty) || 1, m = new Map(), put = (id, q) => m.set(id, (m.get(id) || 0) + q);
    if (rb) rb.split(',').forEach(id => put(id, 1)); else (p.kit || []).forEach(c => put(c.product_id, +c.qty || 1));
    if (l.length > 1) l.forEach(id => put(id, 1)); else if (l.length) optParts(l[0], n).forEach(([id, q]) => put(id, q));
    return [...m];
  };
  K.optStock = (s, oid, chq) => Math.max(0, Math.min(...optParts(oid, chq).map(([id, q]) => Math.floor((+s[id] || 0) / (q || 1)))));
  let rmKey = '', rmVal = {};
  function reservedMap(wid) {
    const l = RS(), k = wid + ':' + l.length + ':' + l.reduce((a, x) => x.updated_at > a ? x.updated_at : a, '');
    if (k === rmKey) return rmVal; const r = {};
    l.forEach(x => {
      if (x.status !== 'open' || x.warehouse_id !== wid) return;
      (x.items || []).forEach(i => {
        const p = prod(i.product_id) || {}, kit = Array.isArray(p.kit) && p.kit.length ? p.kit : null;
        const parts = kit || (p.kit_choice && i.choice_id) ? K.choiceParts(p, p.kit_choice ? i.choice_id : '').map(([id, q]) => [id, i.qty * q]) : [[i.product_id, +i.qty]];
        parts.forEach(([id, q]) => { r[id] = r2((r[id] || 0) + q); });
      });
    });
    rmKey = k; rmVal = r; return r;
  }
  K.reservedMap = reservedMap;
  K.avail = wid => { const base = st().stock[wid] || {}, r = reservedMap(wid); return new Proxy(base, { get: (t, k) => typeof k === 'string' ? (+t[k] || 0) - (r[k] || 0) : undefined }); };

  // ---------- وين يتوفر الصنف؟ ----------
  K.whereDialog = async (p, bid, need) => {
    const mine = whOf(bid);
    const d = modal('<div class="row between"><div class="row" style="gap:12px">' + swatch(p, '', 'width:48px;height:48px;border-radius:10px') + '<div><h2>وين متوفر؟</h2><span class="mute small">' + esc(p.name) + '</span></div></div><button class="btn sm ghost" data-close>إغلاق</button></div><div id="wl" class="whl"><p class="mute">جاري التحميل…</p></div><div id="wr"></div>', { noFocus: true });
    if (!live()) { $('#wl', d.el).innerHTML = '<p class="mute">تظهر كميات الفروع في النسخة الحقيقية فقط.</p>'; return; }
    let rows = [];
    try { rows = await API.ask('stock_where', p.id); } catch (e) { $('#wl', d.el).innerHTML = '<p class="bad">' + esc(e.userMessage || e.message) + '</p>'; return; }
    const draw = () => {
      const L = rows.map(w => Object.assign({}, w, { av: r2(+w.qty - +w.reserved) })).sort((a, b) => (b.warehouse_id === (mine || {}).id) - (a.warehouse_id === (mine || {}).id) || b.av - a.av);
      const nm = w => w.branch_id ? branchName(w.branch_id) : w.name;
      $('#wl', d.el).innerHTML = L.map(w => {
        const me1 = mine && w.warehouse_id === mine.id;
        return '<div class="whr' + (me1 ? ' me' : '') + (w.av > 0 ? '' : ' none') + '"><span class="whn"><b>' + esc(nm(w)) + (me1 ? ' <small class="tag">فرعك</small>' : '') + '</b>' + (+w.reserved ? '<small class="mute">محجوز منه ' + qtyf(w.reserved) + '</small>' : '') + '</span><b class="num whq">' + qtyf(Math.max(0, w.av)) + ' <small>' + esc(p.unit || '') + '</small></b>' +
          (!me1 && mine && w.av > 0 ? '<button class="btn sm pri" data-rq="' + w.warehouse_id + '">اطلب تحويل</button>' : '<span></span>') + '</div>';
      }).join('') || '<p class="mute">ما فيه كمية في أي فرع.</p>';
      const mineReq = TQ().filter(r => mine && r.to_warehouse_id === mine.id && r.product_id === p.id).slice(-3).reverse();
      $('#wr', d.el).innerHTML = mineReq.length ? '<h3 class="whh">طلباتك لهذا الصنف</h3>' + mineReq.map(r => '<div class="rqs"><span>' + esc(whLabel(whById(r.from_warehouse_id))) + ' · <span class="num">' + qtyf(r.qty) + '</span></span>' + reqState(r) + '</div>').join('') : '';
      $$('[data-rq]', d.el).forEach(b => b.onclick = () => askQty(L.find(w => w.warehouse_id === b.dataset.rq)));
    };
    const askQty = w => {
      const q = modal('<h2>طلب تحويل من ' + esc(w.branch_id ? branchName(w.branch_id) : w.name) + '</h2><p class="mute" style="margin:0">' + esc(p.name) + '، المتوفر عندهم <b class="num">' + qtyf(w.av) + '</b></p><div class="grid g2"><label class="f">الكمية (' + esc(p.unit || 'قطعة') + ')<input id="tq" inputmode="decimal" dir="ltr" value="' + (need > 0 ? Math.min(need, w.av) : 1) + '"></label><label class="f">ملاحظة (اختياري)<input id="tn" placeholder="مثلاً: عميل ينتظر"></label></div><div class="row end"><button class="btn" data-close>إلغاء</button><button class="btn pri" id="ok">إرسال الطلب</button></div>');
      $('#ok', q.el).onclick = async () => {
        const n = num($('#tq', q.el).value); if (!(n > 0)) return toast('اكتب الكمية', true); if (n > w.av) return toast('الكمية أكبر من المتوفر عندهم', true);
        try { await run('request_transfer', { from_warehouse_id: w.warehouse_id, to_warehouse_id: mine.id, product_id: p.id, qty: n, note: $('#tn', q.el).value }); q.close(); d.close(); toast('انرسل الطلب لـ ' + (w.branch_id ? branchName(w.branch_id) : w.name) + '، ويوصلك تنبيه أول ما يردون'); } catch (e) { /* الرسالة طلعت */ }
      };
    };
    draw();
  };
  const reqState = r => r.status === 'sent' ? '<span class="tag ok">انرسل</span>' : r.status === 'rejected' ? '<span class="tag bad">اعتذروا' + (r.reply ? ': ' + esc(r.reply) : '') + '</span>' : r.status === 'cancelled' ? '<span class="tag">ملغي</span>' : '<span class="tag warn">ينتظر الرد</span>';
  K.reqState = reqState;

  // ---------- الحجز بالعربون ----------
  const PM = () => payMethods().filter(m => m.active);
  const plusDays = n => { const d = new Date(Date.now() + n * 864e5); return d.toLocaleDateString('en-CA', { timeZone: 'Asia/Riyadh' }); };
  // o: { items: [{product_id, qty, unit_price, discount, choice_id}], total, customer_id, customer_name, customer_phone, salesperson_id, shift, pickCustomer }
  K.resvCreate = (o, done) => {
    if (K.viewOnly('الحجز والعربون')) return;
    if (!live()) return toast('الحجز بالعربون يشتغل في النسخة الحقيقية', true);
    if (!o.shift) return toast('افتح الكاشير أول عشان تستلم العربون', true);
    let method = 'cash', cust = { id: o.customer_id || '', name: o.customer_name || '', phone: o.customer_phone || '' };
    const d = modal('<div class="row between"><div><h2>حجز بعربون</h2><span class="mute small">الأصناف تنحجز للعميل وتنقص من المتاح للبيع لين يستلم</span></div><button class="btn sm ghost" data-close>إلغاء</button></div>' +
      '<div class="rvt"><span>قيمة الحجز</span><b class="num">' + money(o.total) + '</b><small>ر.س · ' + (o.items.length === 1 ? 'صنف واحد' : o.items.length + ' أصناف') + '</small></div>' +
      '<div class="grid g2"><label class="f">اسم العميل<input id="cn" value="' + esc(cust.name) + '"></label><label class="f">الجوال<input id="cp" inputmode="tel" dir="ltr" value="' + esc(cust.phone) + '"></label></div>' +
      '<label class="f">العربون (ر.س)<input id="dp" inputmode="decimal" dir="ltr" class="rvdp" value="' + r2(o.total / 2) + '"></label><div class="chips">' + [25, 50, 75].map(x => '<button class="chip" data-pc="' + x + '">' + x + '%</button>').join('') + '<button class="chip" data-pc="100">كامل المبلغ</button></div>' +
      '<div class="f"><span>طريقة دفع العربون</span><div class="rvm">' + PM().map(m => '<button data-m="' + m.code + '" class="' + (m.code === method ? 'on' : '') + '">' + esc(m.name) + '</button>').join('') + '</div></div>' +
      '<div class="grid g2"><label class="f">موعد الاستلام<input id="du" type="date" value="' + plusDays(7) + '" min="' + plusDays(0) + '"></label><label class="f">ملاحظة (مقاسات، تفصيل…)<input id="nt" maxlength="300"></label></div>' +
      '<div class="chg ok" id="rm"></div><div class="row end"><button class="btn" data-close>إلغاء</button><button class="btn pri" id="ok">' + icon('check') + 'تأكيد الحجز واستلام العربون</button></div>', { noFocus: true });
    const D = $('#dp', d.el), upd = () => { const v = num(D.value), r = r2(o.total - v); $('#rm', d.el).className = 'chg ' + (v > 0 && r >= 0 ? 'ok' : 'bad'); $('#rm', d.el).innerHTML = v > o.total ? '<span>العربون أكبر من قيمة الحجز</span><span></span>' : '<span>الباقي وقت الاستلام</span><span class="num">' + money(Math.max(0, r)) + '</span>'; };
    D.oninput = upd; $$('[data-pc]', d.el).forEach(b => b.onclick = () => { D.value = r2(o.total * +b.dataset.pc / 100); upd(); });
    $$('[data-m]', d.el).forEach(b => b.onclick = () => { method = b.dataset.m; $$('[data-m]', d.el).forEach(x => x.classList.toggle('on', x === b)); });
    upd();
    $('#ok', d.el).onclick = async () => {
      const name = $('#cn', d.el).value.trim(), phone = $('#cp', d.el).value.trim(), dep = r2(num(D.value));
      if (!name && !phone) { toast('اكتب اسم العميل أو جواله', true); return $('#cn', d.el).focus(); }
      if (!(dep > 0)) { toast('اكتب مبلغ العربون', true); return D.focus(); } if (dep > o.total) return toast('العربون أكبر من قيمة الحجز', true);
      const b = $('#ok', d.el); b.disabled = true;
      try {
        const r = await run('save_reservation', { shift_id: o.shift.id, customer_id: cust.id && name === cust.name ? cust.id : null, customer_name: name, customer_phone: phone, salesperson_id: o.salesperson_id || null, deposit: dep, deposit_method: method, due_date: $('#du', d.el).value, note: $('#nt', d.el).value, items: o.items });
        d.close(); if (done) done(r); resvDone(r);
      } catch (e) { b.disabled = false; }
    };
  };
  function resvDone(r) {
    const m = modal('<div class="done"><div class="stack"><div class="row"><span class="tick">' + icon('check') + '</span><div><h2>انحجز <span class="num">' + esc(r.no) + '</span></h2><span class="mute">استلمت عربون <b class="num">' + money(r.deposit) + '</b> ر.س ' + esc(payName(r.deposit_method)) + '، والباقي <b class="num">' + money(r.total - r.deposit) + '</b> وقت الاستلام</span></div></div>' +
      '<div class="row dact"><button class="btn" data-close>تم</button><button class="btn" id="wa">' + icon('wa') + 'تأكيد للعميل بالواتساب</button><button class="btn pri" id="pr">' + icon('print') + 'طباعة إيصال العربون</button></div></div></div>');
    $('#pr', m.el).onclick = () => { printResv(r); }; $('#wa', m.el).onclick = () => K.waMsg('resv', r);
  }
  function printResv(r) {
    const p = opt().paper === '58' ? '58' : '80', L = (a, b, s) => '<span' + (s ? ' style="font-weight:700"' : '') + '>' + a + '</span><span class="n"' + (s ? ' style="font-weight:700"' : '') + '>' + b + '</span>', hr = '<span style="grid-column:1/-1;border-top:1px dotted #000"></span>';
    K.printHTML('<div class="rcp' + (p === '58' ? ' w58' : '') + '"><img class="logo" src="img/logo.png" alt=""><div class="ttl">إيصال عربون حجز</div><div class="kv"><span>رقم الحجز</span><b class="n">' + esc(r.no) + '</b><span>الفرع</span><span>' + esc(branchName(r.branch_id)) + '</span><span>التاريخ</span><span>' + dt(r.at) + '</span><span>العميل</span><span>' + esc(r.customer_name || '') + '</span>' + (r.customer_phone ? '<span>الجوال</span><span class="n">' + esc(r.customer_phone) + '</span>' : '') + (r.due_date ? '<span>موعد الاستلام</span><span class="n">' + esc(r.due_date) + '</span>' : '') + '</div><div class="sum">' +
      (r.items || []).map(i => L(esc(i.name) + ' × ' + qtyf(i.qty), money(i.line_total))).join('') + hr + L('قيمة الحجز', money(r.total), 1) + L('العربون المدفوع (' + esc(payName(r.deposit_method)) + ')', money(r.deposit), 1) + L('الباقي عند الاستلام', money(r.total - r.deposit), 1) + '</div>' + (r.note ? '<div class="note">ملاحظة: ' + esc(r.note) + '</div>' : '') +
      '<div class="note">هذا إيصال عربون وليس فاتورة ضريبية. تصدر الفاتورة الضريبية كاملة عند الاستلام.</div></div>', p);
  }
  const rvState = r => r.status === 'done' ? ['ok', 'استلم'] : r.status === 'cancelled' ? ['bad', 'ملغي'] : r.due_date && r.due_date < plusDays(0) ? ['warn', 'تأخر الاستلام'] : ['', 'محجوز'];
  // قائمة الحجوزات: الاستلام يحوّل الحجز للفاتورة، والإلغاء يرجع العربون
  K.resvList = (bid, onPickup, only) => {
    let f = 'open', q = '';
    const d = modal('<div class="row between"><h2>الحجوزات والعربون</h2><button class="btn sm ghost" data-close>إغلاق</button></div><div class="filters"><div class="find">' + icon('scan') + '<input id="rq" placeholder="رقم الحجز أو اسم العميل أو الجوال" autocomplete="off"></div><div class="seg" id="rf"><button data-v="open">المحجوزة</button><button data-v="all">الكل</button></div></div><div id="rl" class="rvl"></div>', { wide: true, noFocus: true });
    const draw = () => {
      $$('#rf button', d.el).forEach(b => b.classList.toggle('on', b.dataset.v === f));
      const n = q.trim(), L = RS().filter(r => r.branch_id === bid && (f === 'all' || r.status === 'open') && (!only || r.customer_id === only || (only.phone && r.customer_phone === only.phone)) && (!n || (r.no + ' ' + (r.customer_name || '') + ' ' + (r.customer_phone || '')).includes(n))).slice().reverse();
      $('#rl', d.el).innerHTML = L.map(r => {
        const [c, t] = rvState(r), rest = r2(r.total - r.deposit);
        return '<div class="rvc"><div class="rvh"><span><b class="num">' + esc(r.no) + '</b> <span class="tag ' + c + '">' + t + '</span></span><span class="mute small">' + dt(r.at) + '</span></div>' +
          '<div class="rvb"><span><b>' + esc(r.customer_name || 'عميل') + '</b>' + (r.customer_phone ? ' <span class="num mute">' + esc(r.customer_phone) + '</span>' : '') + '<br><span class="small mute">' + (r.items || []).map(i => esc(i.name) + ' × ' + qtyf(i.qty)).join('، ') + '</span>' + (r.note ? '<br><span class="small">' + esc(r.note) + '</span>' : '') + '</span>' +
          '<span class="rvn"><span>القيمة <b class="num">' + money(r.total) + '</b></span><span>العربون <b class="num ok">' + money(r.deposit) + '</b></span><span>الباقي <b class="num">' + money(rest) + '</b></span>' + (r.due_date && r.status === 'open' ? '<span class="small mute">الاستلام <span class="num">' + esc(r.due_date) + '</span></span>' : '') + '</span></div>' +
          '<div class="row end rva"><button class="btn sm ghost" data-pr="' + r.id + '">' + icon('print') + 'الإيصال</button>' + (r.status === 'open' ? '<button class="btn sm ghost" data-wa="' + r.id + '">' + icon('wa') + 'تذكير بالواتساب</button>' : '') + (r.status === 'open' && !K.can('admin') ? '<button class="btn sm ghost danger" data-cx="' + r.id + '">إلغاء وإرجاع العربون</button>' + (onPickup ? '<button class="btn sm pri" data-pk="' + r.id + '">' + icon('cart') + 'استلام وإكمال الدفع</button>' : '') : '') + '</div></div>';
      }).join('') || '<div class="empty">' + (f === 'open' ? 'ما فيه حجوزات مفتوحة في هذا الفرع' : 'ما فيه حجوزات') + '</div>';
      const by = (a, fn) => $$('[data-' + a + ']', d.el).forEach(b => b.onclick = () => fn(RS().find(r => r.id === b.dataset[a])));
      by('pr', printResv); by('wa', r => K.waMsg('remind', r)); by('pk', r => { d.close(); onPickup(r); }); by('cx', r => cancel(r, draw));
    };
    $('#rq', d.el).oninput = e => { q = e.target.value; draw(); }; $$('#rf button', d.el).forEach(b => b.onclick = () => { f = b.dataset.v; draw(); }); draw();
  };
  function cancel(r, after) {
    if (K.viewOnly('إلغاء الحجز وإرجاع العربون')) return;
    const sh = K.openShiftOf(r.branch_id); if (!sh) return toast('افتح الكاشير أول عشان ترجع العربون للعميل', true);
    let m = PM().some(x => x.code === r.deposit_method) ? r.deposit_method : 'cash';
    const d = modal('<h2>إلغاء الحجز <span class="num">' + esc(r.no) + '</span></h2><p class="mute" style="margin:0">يرجع للعميل العربون <b class="num">' + money(r.deposit) + '</b> ر.س، والأصناف ترجع متاحة للبيع.</p><div class="f"><span>طريقة إرجاع العربون</span><div class="rvm">' + PM().map(x => '<button data-m="' + x.code + '" class="' + (x.code === m ? 'on' : '') + '">' + esc(x.name) + '</button>').join('') + '</div></div><label class="f">السبب (اختياري)<input id="rs"></label><div class="row end"><button class="btn" data-close>رجوع</button><button class="btn pri danger" id="ok">إلغاء الحجز وإرجاع العربون</button></div>');
    $$('[data-m]', d.el).forEach(b => b.onclick = () => { m = b.dataset.m; $$('[data-m]', d.el).forEach(x => x.classList.toggle('on', x === b)); });
    $('#ok', d.el).onclick = async () => { try { await run('cancel_reservation', r.id, sh.id, m, $('#rs', d.el).value); d.close(); toast('انلغى الحجز ' + r.no + '، رجّع ' + money(r.deposit) + ' ر.س للعميل'); after && after(); } catch (e) { /* */ } };
  }

  // ---------- ملف العميل ----------
  const prof = {}; // ذاكرة مؤقتة لكل عميل
  K.custProfileData = id => prof[id];
  K.loadProfile = async (id, force) => { if (!live() || !id) return null; if (prof[id] && !force && Date.now() - prof[id].t < 120000) return prof[id].d; if (prof[id] && prof[id].busy) return prof[id].busy; const busy = API.ask('customer_profile', id).then(dd => { prof[id] = { t: Date.now(), d: dd }; return dd; }, () => { prof[id] = { t: Date.now(), d: null }; return null; }); prof[id] = Object.assign(prof[id] || { t: 0, d: undefined }, { busy }); return busy; };
  K.custStrip = c => {
    if (!c.customer_id) return '';
    const cu = (st().customers || []).find(x => x.id === c.customer_id) || {}, p = prof[c.customer_id] ? prof[c.customer_id].d : undefined, open = RS().filter(r => r.status === 'open' && r.customer_id === c.customer_id).length;
    const bits = [p === null ? '<span>' + esc(cu.phone || '') + '</span>' : p ? (p.visits ? '<span><b class="num">' + p.visits + '</b> ' + (p.visits === 1 ? 'زيارة' : 'زيارات') + '</span><span>آخرها ' + ago(p.last_at) + '</span>' : '<span>أول زيارة</span>') : '<span class="mute">جاري تحميل ملفه…</span>', open ? '<span class="tag gold">' + open + ' حجز</span>' : '']; const w = K.wallet && K.wallet(c.customer_id); if (w && w.credit) bits.push('<span class="tag ok">رصيد ' + money(w.credit) + '</span>'); if (w && w.cfg.on && w.points) bits.push('<span class="tag">' + Math.round(w.points).toLocaleString('en-US') + ' نقطة</span>');
    return '<button class="cstrip" id="cpS" title="ملف العميل">' + icon('mine') + '<span class="csx">' + bits.join('') + (cu.note ? '<span class="csn">' + esc(cu.note) + '</span>' : '') + '</span><span class="csg">الملف ‹</span></button>';
  };
  K.custProfile = async (id, bid, onPickup) => {
    const cu = (st().customers || []).find(x => x.id === id); if (!cu) return;
    const d = modal('<div class="row between"><div class="row" style="gap:12px"><span class="cav">' + esc((cu.name || '؟').trim().charAt(0)) + '</span><div><h2>' + esc(cu.name) + '</h2><span class="mute small num">' + esc(cu.phone || '') + (cu.code ? ' · رقم العميل ' + cu.code : '') + '</span></div></div><button class="btn sm ghost" data-close>إغلاق</button></div><div id="wlb"></div><div id="pf" class="cpf"><p class="mute">جاري التحميل…</p></div>', { wide: true, noFocus: true });
    const wd = w => { const b = $('#wlb', d.el); if (b && K.walletCard) { b.innerHTML = K.walletCard(w); K.bindWallet(b, id, wd); } }; if (K.loadWallet) K.loadWallet(id, true).then(wd);
    const p = await K.loadProfile(id, true); if (!d.el.isConnected) return;
    const open = RS().filter(r => r.status === 'open' && r.customer_id === id);
    $('#pf', d.el).innerHTML = (p ? '<div class="cpk"><div><span>الزيارات</span><b class="num">' + p.visits + '</b></div><div><span>مجموع مشترياته</span><b class="num">' + money(p.spent) + '</b></div><div><span>متوسط الفاتورة</span><b class="num">' + money(p.visits ? p.spent / p.visits : 0) + '</b></div><div><span>آخر زيارة</span><b>' + (p.last_at ? ago(p.last_at) : '—') + '</b></div></div>' : '') +
      '<label class="f">المقاسات والتفضيلات<textarea id="cnote" maxlength="500" rows="3" placeholder="مثلاً: مقاس الجلال L، يحب الألوان الهادئة، يفضّل سجاد المحراب">' + esc(cu.note || '') + '</textarea></label><div class="row end"><button class="btn sm" id="nsv" disabled>حفظ الملاحظة</button></div>' +
      (open.length ? '<h3>حجوزات مفتوحة</h3>' + open.map(r => '<div class="rqs"><span><b class="num">' + esc(r.no) + '</b> · ' + (r.items || []).map(i => esc(i.name) + ' × ' + qtyf(i.qty)).join('، ') + '</span><span><span class="tag ok">عربون ' + money(r.deposit) + '</span>' + (onPickup ? ' <button class="btn sm pri" data-pk="' + r.id + '">استلام</button>' : '') + '</span></div>').join('') : '') +
      (p && p.top.length ? '<h3>أكثر شي يشتريه</h3><div class="chips">' + p.top.map(t => '<span class="chip">' + esc(t.name) + ' <b class="num">×' + qtyf(t.qty) + '</b></span>').join('') + '</div>' : '') +
      (p && p.recent.length ? '<h3>آخر المشتريات</h3><div class="cpr">' + p.recent.map(s => '<div><div class="row between"><b class="num">' + esc(s.no) + '</b><span class="small mute">' + dt(s.at) + ' · ' + esc(s.branch) + '</span><b class="num">' + money(s.total) + '</b></div><span class="small mute">' + (s.items || []).map(i => esc(i.name) + ' × ' + qtyf(i.qty)).join('، ') + '</span></div>').join('') + '</div>' : '<p class="mute">ما اشترى قبل كذا بهذا الرقم.</p>');
    const N = $('#cnote', d.el), sv = $('#nsv', d.el); N.oninput = () => { sv.disabled = N.value.trim() === (cu.note || ''); };
    sv.onclick = async () => { sv.disabled = true; try { await run('set_customer_note', id, N.value); toast('انحفظت الملاحظة'); } catch (e) { sv.disabled = false; } };
    $$('[data-pk]', d.el).forEach(b => b.onclick = () => { d.close(); onPickup(RS().find(r => r.id === b.dataset.pk)); });
  };



  // ---------- رابط الفاتورة الأنيق ----------
  const invLink = s => s && s.share_token ? new URL('i.html?t=' + s.share_token, location.href.split(/[?#]/)[0]).href : '';
  K.invLink = invLink;
  // ---------- باركود الفاتورة للزبون: يمسحه بكاميرا جواله وتنفتح فاتورته ----------
  const qrOK = s => !!invLink(s) && s.kind !== 'credit_note' && !((K.zatcaState(s) || {}).hold);
  K.custQRCard = s => qrOK(s) ? '<button type="button" class="cqr" data-cqr title="تكبير للزبون"><span class="cqb"><span class="cqp"></span><i class="cqk">' + icon('check') + '</i></span><span class="cqt"><b>الفاتورة على جوال الزبون</b><small>خلّه يمسح الباركود بالكاميرا. اضغط هنا وتكبر الشاشة له</small><em class="cqs">' + icon('qr') + 'تكبير للزبون</em></span></button>' : '';
  K.bindCustQR = (root, s) => { const c = root.querySelector('[data-cqr]'); if (!c) return; K.makeQR(c.querySelector('.cqp'), invLink(s)); c.onclick = () => K.custQR(s); watch(s, root, () => { c.classList.add('ok'); const b = c.querySelector('.cqt b'); if (b) b.textContent = 'انفتحت عند الزبون'; }); };
  // يسأل القاعدة كل 3 ثواني (3 دقايق كحد أقصى) هل الزبون فتحها
  const opened = new Map();
  function watch(s, el, ok) {
    if (!API.live || !s.id) return; const t0 = Date.now(); let base = opened.get(s.id);
    (async function f() { if (!el.isConnected || Date.now() - t0 > 180e3) return; if (!document.hidden) try { const v = await API.ask('invoice_opened', s.id); if (base === undefined) opened.set(s.id, base = v && Date.now() - Date.parse(v) > 6e4 ? v : null); if (v && v !== base && el.isConnected) { opened.set(s.id, v); return ok(); } } catch (e) { return; } setTimeout(f, 3000); })();
  }
  // «على جواله»: ترتبط الفاتورة بورقة الكاشير، والزبون يمسحها وتنفتح
  K.signBtn = s => qrOK(s) ? '<button type="button" class="sgb" data-sgb><i class="sgw" aria-hidden="true"></i>' + '<span class="sgi">' + icon('qr') + '</span><span class="sgx"><b>على جواله</b><small>يمسح ورقة الباركود</small></span></button>' : '';
  K.bindSign = (root, s) => { const b = root.querySelector('[data-sgb]'); if (!b) return; const say = (c, t, x, ic) => { b.className = 'sgb ' + c; b.querySelector('b').textContent = t; b.querySelector('small').textContent = x; b.querySelector('.sgi').innerHTML = icon(ic); };
    b.onclick = async () => { if (b.classList.contains('go')) return; b.disabled = true; try { await K.signSend(s, b, () => say('ok', 'وصلت للزبون', 'اضغط لو يبيها مرة ثانية', 'check'), () => say('', 'على جواله', 'انتهى الوقت، اضغط مرة ثانية', 'qr')); say('go', 'خلّه يمسح الورقة', 'الفاتورة تنتظره، 5 دقايق', 'qr'); } catch (e) { /* الرسالة طلعت */ } b.disabled = false; }; };
  K.signSend = async (s, el, ok, end) => { const r = K.regOf(s.branch_id), base = await K.run('sign_send', s.id, r && r.id); opened.set(s.id, base || null); const t0 = Date.now(), my = el._sg = {}; (async function f() { if (!el.isConnected || el._sg !== my) return; if (Date.now() - t0 > 300e3) return end && end(); try { const v = await API.ask('invoice_opened', s.id); if (v && v !== base) { opened.set(s.id, v); if (K.beep) K.beep(true); return ok && ok(); } } catch (e) { /* نحاول بعد شوي */ } setTimeout(f, 2000); })(); };
  K.custQR = s => {
    if (!qrOK(s)) return toast(invLink(s) ? 'انتظر اعتماد الهيئة للفاتورة أول' : 'الباركود يطلع مع الفواتير الحقيقية', true); if ($('.cqf')) return;
    const w = document.createElement('div'); w.className = 'cqf'; w.setAttribute('role', 'dialog'); w.setAttribute('aria-modal', 'true'); w.setAttribute('aria-label', 'باركود الفاتورة للزبون');
    w.innerHTML = '<div class="cqd"><span class="wordmark" role="img" aria-label="كسوة قماش"></span><h2>فاتورتك على جوالك</h2><p>افتح الكاميرا ووجّهها على الباركود</p><p class="cqe" lang="en" dir="ltr" translate="no">Scan with your camera to get your invoice</p><div class="cqw"><div class="cqp"></div><div class="cqy">' + icon('check') + '<b>وصلت فاتورتك</b></div></div><div class="cqm"><span>الفاتورة <b class="num">' + esc(s.no) + '</b></span><span><b class="num">' + money(s.total) + '</b> ر.س</span></div></div><button type="button" class="cqx" aria-label="إغلاق">' + 'إغلاق</button>';
    document.body.appendChild(w); K.makeQR(w.querySelector('.cqp'), invLink(s)); const was = document.activeElement, close = () => { w.classList.add('out'); document.removeEventListener('keydown', key, true); setTimeout(() => w.remove(), 220); if (was && was.isConnected) was.focus({ preventScroll: true }); }, key = e => { if (e.key === 'Escape' || e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); close(); } };
    document.addEventListener('keydown', key, true); const x = w.querySelector('.cqx'); x.onclick = close; w.onclick = e => { if (e.target === w) close(); }; x.focus({ preventScroll: true });
    watch(s, w, () => { w.classList.add('ok'); if (K.beep) K.beep(true); setTimeout(() => { if (w.isConnected) close(); }, 2600); });
  };

  // ---------- كرت الإهداء وفاتورة الهدية بدون أسعار ----------
  const WISH = ['تقبّل الله منا ومنكم', 'رمضان كريم، وكل عام وأنت بخير', 'عيدكم مبارك', 'هدية من القلب لأغلى الناس', 'جعلها الله في ميزان حسناتك'];
  K.giftDialog = (cur, done) => {
    const g = Object.assign({ to: '', from: '', msg: '' }, cur || {});
    const d = modal('<div class="row between"><div><h2>🎁 هدية</h2><span class="mute small">ينطبع كرت إهداء أنيق وفاتورة هدية بدون أسعار</span></div><button class="btn sm ghost" data-close>إغلاق</button></div>' +
      '<div class="grid g2"><label class="f">إلى<input id="gt" maxlength="60" value="' + esc(g.to) + '" placeholder="مثلاً: الوالدة الغالية"></label><label class="f">من<input id="gf" maxlength="60" value="' + esc(g.from) + '" placeholder="اسم المُهدي"></label></div>' +
      '<label class="f">عبارة الإهداء<textarea id="gm" maxlength="300" rows="3" placeholder="اكتب عبارة أو اختر من تحت">' + esc(g.msg) + '</textarea></label><div class="chips">' + WISH.map(w => '<button class="chip" data-w="' + esc(w) + '">' + esc(w) + '</button>').join('') + '</div>' +
      '<div class="row end">' + (cur ? '<button class="btn ghost danger" id="gx">إلغاء الهدية</button>' : '') + '<button class="btn" data-close>رجوع</button><button class="btn pri" id="ok">' + icon('check') + 'حفظ</button></div>');
    $$('[data-w]', d.el).forEach(b => b.onclick = () => { $('#gm', d.el).value = b.dataset.w; });
    const x = $('#gx', d.el); if (x) x.onclick = () => { d.close(); done(null); };
    $('#ok', d.el).onclick = () => { const v = { to: $('#gt', d.el).value.trim(), from: $('#gf', d.el).value.trim(), msg: $('#gm', d.el).value.trim() }; if (!v.to && !v.from && !v.msg) return toast('اكتب لمين الهدية أو العبارة', true); d.close(); done(v); };
  };
  function printGift(s, withCard) {
    const p = opt().paper === '58' ? '58' : '80', g = s.gift || {}, items = (st().sale_items || []).filter(i => i.sale_id === s.id);
    const card = withCard && (g.to || g.msg || g.from) ? '<div class="gcard"><img class="logo" src="img/logo.png" alt=""><div class="gorn">✦ ✦ ✦</div><div class="gtt">إهداء</div>' + (g.to ? '<div class="gto">إلى ' + esc(g.to) + '</div>' : '') + (g.msg ? '<div class="gmsg">' + esc(g.msg) + '</div>' : '') + (g.from ? '<div class="gfr">مع خالص المحبة<br><b>' + esc(g.from) + '</b></div>' : '') + '<div class="gorn">✦</div></div><div class="gcut">✂ - - - - - - - - - - - - - - - -</div>' : '';
    const rec = '<div class="grec"><img class="logo" src="img/logo.png" alt=""><div class="ttl">فاتورة هدية</div><div class="kv"><span>رقم الفاتورة</span><b class="n">' + esc(s.no) + '</b><span>التاريخ</span><span>' + dt(s.at) + '</span><span>الفرع</span><span>' + esc(branchName(s.branch_id)) + '</span></div><div class="sum">' +
      (items.length ? items.map(i => '<span>' + esc(i.name) + '</span><span class="n">× ' + qtyf(i.qty) + '</span>').join('') : '<span>الأصناف حسب الفاتورة</span><span></span>') + '</div><div class="note">هذه فاتورة هدية بدون أسعار. للاستبدال احتفظ بها وأحضرها للفرع.</div></div>';
    K.printHTML('<div class="rcp gift' + (p === '58' ? ' w58' : '') + '">' + card + rec + '</div>', p);
  }
  K.printGift = printGift;
  // أزرار إضافية في نافذة الفاتورة: الرابط، والهدية
  K.saleExtras = (root, sale) => {
    if (!sale || sale.kind === 'credit_note' || root.querySelector('[data-x=lnk]')) return; const host = (root.querySelector('[data-a=a4]') || {}).parentElement; if (!host) return;
    const mk = (k, ic, t) => { const b = document.createElement('button'); b.className = 'btn'; b.dataset.x = k; b.innerHTML = icon(ic) + t; host.appendChild(b); return b; };
    if (qrOK(sale) && !root.querySelector('[data-cqr]')) { if (!root.querySelector('[data-sgb]')) { const b = mk('sg', 'qr', 'على جواله'); b.onclick = async () => { b.disabled = true; try { await K.signSend(sale, b, () => { b.innerHTML = icon('check') + 'وصلت للزبون'; }); b.innerHTML = icon('qr') + 'خلّه يمسح الورقة'; } catch (e) { /* */ } b.disabled = false; }; } mk('cq', 'eye', 'باركود على الشاشة').onclick = () => K.custQR(sale); }
    if (invLink(sale)) mk('lnk', 'invoices', 'رابط الفاتورة').onclick = () => K.waMsg('link', sale);
    mk('gift', 'gift', sale.gift ? 'كرت الإهداء' : 'فاتورة هدية').onclick = () => printGift(sale, !!sale.gift);
  };

  // ---------- رسائل واتساب للعميل بضغطة ----------
  // تنفتح الرسالة جاهزة في واتساب الموظف. أول رابط فيها يطلع له بطاقة معاينة (موقع الفرع أو صفحة التقييم)
  const waNum = v => { let d = digits(String(v || '')).replace(/\D/g, ''); if (/^05\d{8}$/.test(d)) d = '966' + d.slice(1); else if (/^5\d{8}$/.test(d)) d = '966' + d; else if (/^00/.test(d)) d = d.slice(2); return /^\d{10,15}$/.test(d) ? d : ''; };
  const first = n => { const w = String(n || '').trim().split(/\s+/)[0] || ''; return /^\d|^\+/.test(w) ? '' : w; };
  const sar2 = n => money(n).replace(/\.00$/, '');
  const company = () => st().settings.company_name ? 'كسوة قماش' : 'كسوة قماش';
  const brOf = id => st().branches.find(b => b.id === id) || {};
  const shortBr = id => (brOf(id).name || '').replace(/[()]/g, ' ').replace(/\s+/g, ' ').trim();
  const itemsTxt = l => (l || []).slice(0, 6).map(i => '▫️ ' + i.name + ' × ' + qtyf(i.qty)).join('\n') + ((l || []).length > 6 ? '\n▫️ و' + ((l.length - 6) === 1 ? 'صنف ثاني' : (l.length - 6) + ' أصناف ثانية') : '');
  const MSG = {
    thanks: s => { const b = brOf(s.branch_id), nm = first(s.customer_name); return [
      'أهلاً' + (nm ? ' ' + nm : '') + ' 🤍',
      'شكراً لزيارتك ' + company() + ' – ' + shortBr(s.branch_id) + '، سعدنا بخدمتك.',
      '',
      '🧾 فاتورتك: ' + s.no,
      '💳 المبلغ: ' + sar2(s.total) + ' ر.س',
      b.review_url ? '\nرأيك يهمنا ويساعد غيرك يختار صح، يسعدنا تقييمك بنجوم قوقل ⭐\n' + b.review_url : '',
      b.maps_url ? '\n📍 موقع الفرع:\n' + b.maps_url : '',
      invLink(s) ? '\n🧾 فاتورتك الإلكترونية:\n' + invLink(s) : '',
      '',
      'نتشرف بزيارتك دايماً 🌿'].join('\n').replace(/\n{3,}/g, '\n\n'); },
    resv: r => { const b = brOf(r.branch_id), nm = first(r.customer_name); return [
      'أهلاً' + (nm ? ' ' + nm : '') + ' 🤍',
      'تم تأكيد حجزك في ' + company() + ' – ' + shortBr(r.branch_id) + ' ✅',
      '',
      '🔖 رقم الحجز: ' + r.no,
      itemsTxt(r.items),
      '',
      '💰 العربون المدفوع: ' + sar2(r.deposit) + ' ر.س',
      '🧾 الباقي عند الاستلام: ' + sar2(r.total - r.deposit) + ' ر.س',
      r.due_date ? '📅 موعد الاستلام: ' + r.due_date : '',
      b.maps_url ? '\n📍 موقع الفرع:\n' + b.maps_url : '',
      '',
      'ننتظرك 🌿'].filter(x => x !== null).join('\n').replace(/\n{3,}/g, '\n\n'); },
    remind: r => { const b = brOf(r.branch_id), nm = first(r.customer_name); return [
      'أهلاً' + (nm ? ' ' + nm : '') + ' 🤍',
      'نذكّرك إن حجزك رقم ' + r.no + ' في ' + company() + ' – ' + shortBr(r.branch_id) + ' جاهز للاستلام' + (r.due_date ? ' (موعدك ' + r.due_date + ')' : '') + ' ✨',
      '',
      itemsTxt(r.items),
      '',
      '🧾 الباقي عند الاستلام: ' + sar2(r.total - r.deposit) + ' ر.س',
      b.maps_url ? '\n📍 موقع الفرع:\n' + b.maps_url : '',
      '',
      'نتشرف بزيارتك 🌿'].join('\n').replace(/\n{3,}/g, '\n\n'); },
  };
  MSG.link = s => { const nm = first(s.customer_name); return ['أهلاً' + (nm ? ' ' + nm : '') + ' 🤍', 'فاتورتك من ' + company() + ' – ' + shortBr(s.branch_id) + ' جاهزة:', '', '🧾 ' + invLink(s), '', 'رقم الفاتورة ' + s.no + ' · ' + sar2(s.total) + ' ر.س', 'شكراً لثقتك فينا 🌿'].join('\n'); };
  const TITLE = { thanks: 'رسالة شكر للعميل', resv: 'تأكيد الحجز للعميل', remind: 'تذكير بموعد الاستلام', link: 'رابط الفاتورة للعميل' };
  K.waMsg = (kind, o) => {
    const ph = o.customer_phone || '', txt = MSG[kind](o), b = brOf(o.branch_id), miss = kind === 'link' ? false : kind === 'thanks' ? !b.review_url : !b.maps_url;
    const d = modal('<div class="row between"><div><h2>' + TITLE[kind] + '</h2><span class="mute small">تنفتح في واتساب جاهزة، وتضغط إرسال</span></div><button class="btn sm ghost" data-close>إغلاق</button></div>' +
      '<label class="f">جوال العميل<input id="wp" inputmode="tel" dir="ltr" value="' + esc(ph) + '" placeholder="05xxxxxxxx"></label>' +
      '<div class="wab"><div class="wabb" id="wt"></div></div>' +
      (miss ? '<p class="small warn" style="margin:0">' + (can('admin') ? 'أضف رابط ' + (kind === 'thanks' ? 'التقييم' : 'موقع الفرع') + ' في قوقل من الإعدادات ← الفروع، عشان يطلع في الرسالة.' : 'رابط ' + (kind === 'thanks' ? 'التقييم' : 'الموقع') + ' للفرع ما انضاف للحين، اطلبه من المالك.') + '</p>' : '') +
      '<div class="row end"><button class="btn" id="cp">نسخ الرسالة</button><button class="btn pri wa-go" id="go">' + icon('wa') + 'فتح واتساب</button></div>', { noFocus: !!ph });
    $('#wt', d.el).innerHTML = esc(txt).replace(/(https:\/\/\S+)/g, '<u>$1</u>').replace(/\n/g, '<br>');
    $('#cp', d.el).onclick = async () => { try { await navigator.clipboard.writeText(txt); toast('انتسخت الرسالة'); } catch (e) { /* */ } };
    $('#go', d.el).onclick = () => { const n = waNum($('#wp', d.el).value); if (!n) { toast('اكتب رقم جوال العميل صحيح', true); return $('#wp', d.el).focus(); } window.open('https://wa.me/' + n + '?text=' + encodeURIComponent(txt), '_blank'); d.close(); };
  };

  // ---------- سجل تعديلات الأسعار ----------
  K.priceLog = async pid => {
    const d = modal('<div class="row between"><div><h2>سجل تعديلات الأسعار</h2><span class="mute small">كل تغيير في سعر البيع: مين غيّره ومتى</span></div><button class="btn sm ghost" data-close>إغلاق</button></div><div class="filters"><div class="find">' + icon('scan') + '<input id="pq" placeholder="اسم الصنف أو الموظف" autocomplete="off"></div></div><div id="pl" class="pll"><p class="mute">جاري التحميل…</p></div>', { wide: true, noFocus: true });
    let L = []; try { L = await API.priceLog(); } catch (e) { $('#pl', d.el).innerHTML = '<p class="bad">' + esc(e.userMessage || e.message) + '</p>'; return; }
    const draw = () => {
      const q = $('#pq', d.el).value.trim(), R = L.filter(r => (!pid || r.product_id === pid) && (!q || ((prod(r.product_id) || {}).name + ' ' + staffName(r.changed_by)).includes(q)));
      $('#pl', d.el).innerHTML = R.length ? '<div class="tbl"><table><thead><tr><th>الوقت</th><th>الصنف</th><th>السعر قبل</th><th>السعر بعد</th><th>التغيير</th><th>التكلفة</th><th>بواسطة</th></tr></thead><tbody>' + R.map(r => { const p = prod(r.product_id) || {}, df = r2(+r.new_price - +r.old_price), pc = +r.old_price ? df / +r.old_price * 100 : 0;
        return '<tr><td class="num small">' + dt(r.at) + '</td><td><b>' + esc(p.name || 'صنف محذوف') + '</b></td><td class="num">' + money(r.old_price) + '</td><td class="num"><b>' + money(r.new_price) + '</b></td><td class="num ' + (df > 0 ? 'ok' : 'bad') + '">' + (df > 0 ? '▲ ' : '▼ ') + money(Math.abs(df)) + ' <small>(' + Math.abs(pc).toFixed(0) + '%)</small></td><td class="num small mute">' + (r.new_cost != null ? money(r.new_cost) : '') + '</td><td>' + esc(r.changed_by ? staffName(r.changed_by) : 'النظام') + '</td></tr>'; }).join('') + '</tbody></table></div>' : '<div class="empty">ما فيه تعديلات أسعار مسجلة' + (L.length ? ' بهذا البحث' : ' من بعد تشغيل السجل') + '</div>';
    };
    $('#pq', d.el).oninput = draw; draw();
  };

  // ---------- تنبيه طلبات التحويل ----------
  const SEEN = 'kiswa-treq-seen';
  const seen = () => { try { return JSON.parse(localStorage.getItem(SEEN) || '{}'); } catch (e) { return {}; } };
  const mark = o => { try { localStorage.setItem(SEEN, JSON.stringify(o)); } catch (e) { /* */ } };
  const myWh = () => { const m = me(); if (!m) return []; if (m.role === 'admin') return st().warehouses.map(w => w.id); if (m.role === 'warehouse') return st().warehouses.filter(w => !w.branch_id).map(w => w.id); return st().warehouses.filter(w => w.branch_id && w.branch_id === m.branch_id).map(w => w.id); };
  const canSend = () => { const m = me(); return m && ['admin', 'branch_manager', 'warehouse'].includes(m.role); };
  let boxQ = [];
  function tone() {
    try { const A = window.AudioContext || window.webkitAudioContext; if (!A) return; const c = new A(); [[660, 0], [880, .16], [660, .5], [880, .66]].forEach(([f, t]) => { const o = c.createOscillator(), g = c.createGain(); o.type = 'triangle'; o.frequency.value = f; o.connect(g); g.connect(c.destination); g.gain.setValueAtTime(0, c.currentTime + t); g.gain.linearRampToValueAtTime(.3, c.currentTime + t + .02); g.gain.exponentialRampToValueAtTime(.001, c.currentTime + t + .28); o.start(c.currentTime + t); o.stop(c.currentTime + t + .3); }); setTimeout(() => c.close(), 1500); } catch (e) { /* */ }
  }
  function scan() {
    if (!live() || !me() || !st()) return; const W = myWh(), sn = seen(), uid = me().id, s0 = sn[uid] || (sn[uid] = { in: [], out: {} }); let fresh = false, dirty = false;
    if (!s0.init) { TQ().forEach(r => { s0.in.push(r.id); s0.out[r.id] = r.status; }); s0.init = 1; mark(sn); return; }
    if (canSend()) TQ().filter(r => r.status === 'open' && W.includes(r.from_warehouse_id) && !s0.in.includes(r.id)).forEach(r => { s0.in.push(r.id); dirty = true; if (!boxQ.includes(r.id)) { boxQ.push(r.id); fresh = true; } });
    TQ().filter(r => W.includes(r.to_warehouse_id) && r.requested_by === uid).forEach(r => { const was = s0.out[r.id]; if (was === r.status) return; s0.out[r.id] = r.status; dirty = true; if (was === 'open' && (r.status === 'sent' || r.status === 'rejected')) { const p = prod(r.product_id) || {}; tone(); toast(r.status === 'sent' ? whLabel(whById(r.from_warehouse_id)) + ' أرسل ' + qtyf(r.qty) + ' × ' + (p.name || '') + '، يوصلكم كتحويل' : whLabel(whById(r.from_warehouse_id)) + ' اعتذر عن ' + (p.name || '') + (r.reply ? ': ' + r.reply : ''), r.status !== 'sent'); } });
    if (s0.in.length > 400) s0.in = s0.in.slice(-300); if (dirty) mark(sn);
    boxQ = boxQ.filter(id => (TQ().find(r => r.id === id) || {}).status === 'open');
    if (fresh) tone(); paintBox();
  }
  function paintBox() {
    let b = $('#treqA'); if (!boxQ.length) { if (b) b.remove(); return; }
    if (!b) { b = document.createElement('div'); b.id = 'treqA'; b.className = 'tqa'; b.setAttribute('role', 'alertdialog'); document.body.appendChild(b); }
    const L = boxQ.map(id => TQ().find(r => r.id === id)).filter(Boolean);
    b.innerHTML = '<div class="tqh">' + icon('transfers') + '<b>' + (L.length === 1 ? 'طلب تحويل جديد' : L.length + ' طلبات تحويل') + '</b><button class="btn sm ghost" id="tqX" aria-label="لاحقاً">لاحقاً</button></div>' + L.map(r => {
      const p = prod(r.product_id) || {}, have = (st().stock[r.from_warehouse_id] || {})[r.product_id] || 0;
      return '<div class="tqr"><div class="row" style="gap:10px">' + swatch(p, '', 'width:42px;height:42px;border-radius:9px') + '<span><b>' + esc(whLabel(whById(r.to_warehouse_id))) + '</b> يطلب <b class="num">' + qtyf(r.qty) + '</b> × ' + esc(p.name || '') + '<small class="mute">' + esc(staffName(r.requested_by) || '') + ' · ' + ago(r.at) + ' · عندك <span class="num">' + qtyf(have) + '</span>' + (r.note ? ' · ' + esc(r.note) : '') + '</small></span></div><div class="row" style="gap:6px"><input data-q="' + r.id + '" inputmode="decimal" dir="ltr" value="' + Math.min(+r.qty, Math.max(0, have)) + '" aria-label="الكمية"><button class="btn sm pri" data-snd="' + r.id + '">إرسال</button><button class="btn sm ghost" data-rej="' + r.id + '">اعتذار</button></div></div>';
    }).join('');
    $('#tqX', b).onclick = () => { boxQ = []; paintBox(); };
    $$('[data-snd]', b).forEach(x => x.onclick = () => answer(x.dataset.snd, 'send', num($('[data-q="' + x.dataset.snd + '"]', b).value)));
    $$('[data-rej]', b).forEach(x => x.onclick = () => { const d = modal('<h2>اعتذار عن الطلب</h2><label class="f">السبب (يوصل للفرع)<input id="rr" placeholder="مثلاً: الكمية محجوزة لعميل"></label><div class="row end"><button class="btn" data-close>رجوع</button><button class="btn pri" id="ok">إرسال الاعتذار</button></div>'); $('#ok', d.el).onclick = () => { d.close(); answer(x.dataset.rej, 'reject', null, $('#rr', d.el).value); }; });
  }
  async function answer(id, a, q, reply) {
    if (a === 'send' && !(q > 0)) return toast('اكتب الكمية', true);
    try { await run('answer_transfer_request', id, a, a === 'send' ? q : null, reply); boxQ = boxQ.filter(x => x !== id); paintBox(); toast(a === 'send' ? 'انرسل التحويل، ويستلمه الفرع من صفحة التحويلات' : 'انرسل الاعتذار'); if (K.App.view === 'transfers') K.render(); } catch (e) { /* */ }
  }
  K.answerTreq = answer;
  setInterval(scan, 2500);
})();

// موجة خفيفة عند الضغط على بطاقات أدوات الكاشير
document.addEventListener('pointerdown', e => {
  const k = e.target.closest && e.target.closest('.phead .tray .key'); if (!k || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const r = k.getBoundingClientRect(), d = document.createElement('i'); d.className = 'krp'; d.setAttribute('aria-hidden', 'true');
  d.style.left = (e.clientX - r.left) + 'px'; d.style.top = (e.clientY - r.top) + 'px'; k.appendChild(d); setTimeout(() => d.remove(), 600);
}, { passive: true });
