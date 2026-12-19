// الشاشات: لوحة التحكم، نقطة البيع، الصناديق، الفواتير، المصروفات
(function () {
  'use strict';
  const { $, $$, esc, r2, money, sar, qtyf, dt, dshort, localDay, today, PAY, App, st, me, isGlobal, can, branchName, staffName, prod, visibleBranches, seesBranch, inPeriod, periodOf, periodChips, branchSelect, toast, modal, run, head, bars, table, tr, showReceipt, render, Views } = K;
  const ui = App.ui;
  const salesIn = (p, bid) => st().sales.filter(s => seesBranch(s.branch_id) && (!bid || s.branch_id === bid) && inPeriod(s.at, p));
  const netSales = list => r2(list.reduce((a, s) => a + (s.kind === 'invoice' ? +s.total : -s.total), 0));
  const openShiftOf = bid => st().shifts.find(s => s.branch_id === bid && s.status === 'open');
  Object.assign(K, { salesIn, netSales, openShiftOf });

  // ================= لوحة التحكم =================
  Views.dash = () => {
    const p = ui.dashP || (ui.dashP = periodOf('today'));
    const list = salesIn(p); const inv = list.filter(s => s.kind === 'invoice');
    const net = netSales(list); const vat = r2(list.reduce((a, s) => a + (s.kind === 'invoice' ? +s.vat : -s.vat), 0));
    const pays = {}; inv.forEach(s => st().sale_payments.filter(x => x.sale_id === s.id).forEach(x => { pays[x.method] = (pays[x.method] || 0) + +x.amount - (x.method === 'cash' ? +s.change_due : 0); }));
    const byB = visibleBranches().map(b => [b.name, netSales(list.filter(s => s.branch_id === b.id))]).sort((a, b) => b[1] - a[1]);
    const open = st().shifts.filter(s => s.status === 'open' && seesBranch(s.branch_id));
    const days = []; for (let i = 6; i >= 0; i--) { const d = new Date(); d.setDate(d.getDate() - i); const k = localDay(d); days.push([k, netSales(st().sales.filter(s => seesBranch(s.branch_id) && localDay(s.at) === k))]); }
    const dmax = Math.max(1, ...days.map(d => d[1]));
    const low = [];
    K.visibleWarehouses().forEach(w => st().products.forEach(pr => { const q = (st().stock[w.id] || {})[pr.id] || 0; if (q <= (pr.unit === 'متر' ? 10 : 3)) low.push([w, pr, q]); }));
    const recent = inv.slice().sort((a, b) => b.at < a.at ? -1 : 1).slice(0, 6);
    return K.head(isGlobal() ? 'لوحة التحكم' : 'لوحة ' + branchName(me().branch_id), 'ملخص المبيعات والصناديق') + periodChips(p, np => { ui.dashP = np; render(); }) +
      '<div class="grid g4" style="margin-top:12px"><div class="card kpi hero"><div class="l">صافي المبيعات شامل الضريبة</div><div class="v">' + sar(net) + '</div></div>' +
      '<div class="card kpi"><div class="l">عدد الفواتير</div><div class="v num">' + inv.length + '</div><div class="small mute">متوسط الفاتورة ' + money(inv.length ? net / inv.length : 0) + '</div></div>' +
      '<div class="card kpi"><div class="l">ضريبة القيمة المضافة</div><div class="v">' + sar(vat) + '</div></div>' +
      '<div class="card kpi"><div class="l">صناديق مفتوحة الآن</div><div class="v num">' + open.length + '</div><div class="small mute">' + open.map(s => esc(branchName(s.branch_id))).join('، ') + '</div></div></div>' +
      '<div class="grid g2" style="margin-top:14px"><div class="card"><h2>المبيعات حسب الفرع</h2><div style="margin-top:12px">' + bars(byB) + '</div></div>' +
      '<div class="card"><h2>آخر ٧ أيام</h2><div class="cols">' + days.map(d => '<div class="' + (d[0] === today() ? 'today' : '') + '" title="' + money(d[1]) + '"><span class="num">' + (d[1] >= 1000 ? (d[1] / 1000).toFixed(1) + 'k' : Math.round(d[1])) + '</span><i style="height:' + (d[1] / dmax * 100) + '%"></i><span>' + dshort(d[0] + 'T12:00') + '</span></div>').join('') + '</div></div>' +
      '<div class="card"><h2>طرق الدفع</h2><div style="margin-top:12px">' + bars(Object.entries(pays).map(([k, v]) => [PAY[k] || k, r2(v)]).sort((a, b) => b[1] - a[1]), 'g') + '</div></div>' +
      '<div class="card"><h2>آخر الفواتير</h2>' + table(['الفاتورة', 'الفرع', 'الوقت', 'الإجمالي'], recent.map(s => tr(['<b class="num">' + esc(s.no) + '</b>', esc(branchName(s.branch_id)), dt(s.at), sar(s.total)], 'class="click" data-sale="' + s.id + '"'))) + '</div></div>' +
      (low.length ? '<div class="card" style="margin-top:14px"><h2>أصناف قربت تخلص (' + low.length + ')</h2>' + table(['الصنف', 'المستودع', 'الرصيد'], low.slice(0, 12).map(([w, pr, q]) => tr([esc(pr.name), esc(w.name), '<b class="num ' + (q <= 0 ? 'bad' : 'warn') + '">' + qtyf(q) + '</b> ' + esc(pr.unit)]))) + '</div>' : '');
  };
  Views.dash_bind = m => $$('[data-sale]', m).forEach(r => r.onclick = () => showReceipt(st().sales.find(s => s.id === r.dataset.sale)));

  // ================= نقطة البيع =================
  const cart = () => ui.cart || (ui.cart = { items: [], salesperson_id: '', customer_name: '', customer_phone: '' });
  const posBranch = () => { if (!isGlobal()) return me().branch_id; return ui.posBranch || (ui.posBranch = st().branches[0].id); };
  const whOf = bid => st().warehouses.find(w => w.branch_id === bid);
  function cartTotals() {
    const c = cart(); let total = 0, vat = 0, disc = 0;
    c.items.forEach(i => { const p = prod(i.product_id); const line = r2(i.qty * p.price - (i.discount || 0)); total += line; vat += r2(line * 15 / 115); disc += +i.discount || 0; });
    return { total: r2(total), vat: r2(vat), net: r2(total - vat), disc: r2(disc), count: c.items.length };
  }
  Views.pos = () => {
    const bid = posBranch(); const sh = openShiftOf(bid); const wh = whOf(bid);
    const q = (ui.posQ || '').trim(); const cat = ui.posCat || '';
    const cats = [...new Set(st().products.map(p => p.category))];
    const list = st().products.filter(p => p.active && (!cat || p.category === cat) && (!q || p.name.includes(q) || p.sku.toLowerCase().includes(q.toLowerCase()) || (p.barcode || '').includes(q)));
    const c = cart(); const t = cartTotals();
    const sps = st().staff.filter(s => s.active && s.branch_id === bid && ['salesperson', 'branch_manager', 'cashier'].includes(s.role));
    const shiftBox = sh ? '<span class="tag ok">الصندوق مفتوح · ' + esc(sh.no) + '</span>' : '<span class="tag bad">الصندوق مقفل</span> <button class="btn sm gold" id="openSh">فتح الصندوق</button>';
    return K.head('نقطة البيع', esc(branchName(bid)) + ' · ' + esc(K.whName(wh && wh.id)), (isGlobal() ? branchSelect('posB', bid) : '') + shiftBox) +
      '<div class="pos"><div class="stack"><div class="row"><input id="posQ" placeholder="ابحث بالاسم أو امسح الباركود ثم Enter" value="' + esc(q) + '" autocomplete="off" style="flex:1"></div>' +
      '<div class="chips"><button class="chip' + (!cat ? ' on' : '') + '" data-cat="">الكل</button>' + cats.map(x => '<button class="chip' + (cat === x ? ' on' : '') + '" data-cat="' + esc(x) + '">' + esc(x) + '</button>').join('') + '</div>' +
      '<div class="pgrid">' + (list.length ? list.map(p => { const s = (st().stock[wh.id] || {})[p.id] || 0; return '<button class="prod' + (s <= 0 ? ' out' : '') + '" data-p="' + p.id + '"><span class="sw"></span><b>' + esc(p.name) + '</b><span class="p">' + money(p.price) + ' <span class="small mute">/ ' + esc(p.unit) + '</span></span><span class="small mute">المتوفر <span class="num">' + qtyf(s) + '</span></span></button>'; }).join('') : '<div class="empty">ما لقيت صنف بهذا الاسم</div>') + '</div></div>' +
      '<aside class="card cart" id="cart"><div class="row between"><h2>الفاتورة</h2><button class="btn sm" id="clr"' + (c.items.length ? '' : ' disabled') + '>تفريغ</button></div><div class="lines">' +
      (c.items.length ? c.items.map((i, k) => { const p = prod(i.product_id); const line = r2(i.qty * p.price - (i.discount || 0)); return '<div class="line"><div><b>' + esc(p.name) + '</b><div class="small mute">' + money(p.price) + ' / ' + esc(p.unit) + (i.discount ? ' · خصم ' + money(i.discount) : '') + '</div></div><b class="num">' + money(line) + '</b><div class="qty"><button class="btn" data-dec="' + k + '" aria-label="إنقاص">−</button><input inputmode="decimal" data-q="' + k + '" value="' + qtyf(i.qty) + '" aria-label="الكمية"><button class="btn" data-inc="' + k + '" aria-label="زيادة">+</button></div><div class="row end"><button class="btn sm" data-disc="' + k + '">خصم</button><button class="btn sm danger" data-del="' + k + '" aria-label="حذف">حذف</button></div></div>'; }).join('') : '<div class="empty">اختر الأصناف من القائمة</div>') +
      '</div><label class="f">البائع (للعمولة)<select id="sp"><option value="">بدون</option>' + sps.map(s => '<option value="' + s.id + '"' + (c.salesperson_id === s.id ? ' selected' : '') + '>' + esc(s.full_name) + '</option>').join('') + '</select></label>' +
      '<div class="row"><input id="cn" placeholder="اسم العميل (اختياري)" value="' + esc(c.customer_name) + '" style="flex:1"><input id="cp" placeholder="الجوال" inputmode="tel" value="' + esc(c.customer_phone) + '" style="flex:1"></div>' +
      '<div class="tot"><span class="mute">قبل الضريبة</span><span class="num">' + money(t.net) + '</span><span class="mute">الضريبة 15٪</span><span class="num">' + money(t.vat) + '</span>' + (t.disc ? '<span class="mute">الخصم</span><span class="num">' + money(t.disc) + '</span>' : '') + '<b>الإجمالي</b><span class="g num">' + money(t.total) + '</span></div>' +
      '<button class="btn pri" id="pay" style="min-height:54px;font-size:18px"' + (c.items.length && sh ? '' : ' disabled') + '>الدفع ' + (t.total ? money(t.total) : '') + '</button>' + (!sh ? '<div class="small bad">افتح الصندوق أولاً عشان تقدر تبيع</div>' : '') + '<button class="btn no-print" id="hideCart" style="display:none">رجوع للأصناف</button></aside></div>' +
      '<div class="cart-bar"><button class="btn pri" id="showCart">الفاتورة · ' + t.count + ' صنف · ' + money(t.total) + ' ر.س</button></div>';
  };
  function addToCart(pid, qty) {
    const c = cart(); const p = prod(pid); qty = qty || 1;
    const ex = c.items.find(i => i.product_id === pid); if (ex) ex.qty = r2(+ex.qty + qty); else c.items.push({ product_id: pid, qty, discount: 0 });
    App.keepScroll = true; render(); if (window.innerWidth > 860) { const qi = $('#posQ'); if (qi) qi.focus(); }
    toast('أُضيف: ' + p.name);
  }
  Views.pos_bind = m => {
    const c = cart(); const bid = posBranch();
    const pb = $('#posB', m); if (pb) pb.onchange = () => { ui.posBranch = pb.value; ui.cart = null; render(); };
    const qi = $('#posQ', m);
    qi.oninput = () => { ui.posQ = qi.value; clearTimeout(ui.qT); ui.qT = setTimeout(() => { render(); const n = $('#posQ'); n.focus(); n.setSelectionRange(n.value.length, n.value.length); }, 250); };
    qi.onkeydown = e => { if (e.key === 'Enter') { const v = qi.value.trim(); const p = st().products.find(x => x.barcode === v || x.sku.toLowerCase() === v.toLowerCase()) || st().products.find(x => x.active && x.name.includes(v)); if (p) { ui.posQ = ''; addToCart(p.id, p.unit === 'متر' ? 1 : 1); } } };
    $$('[data-cat]', m).forEach(b => b.onclick = () => { ui.posCat = b.dataset.cat; render(); });
    $$('[data-p]', m).forEach(b => b.onclick = () => {
      const p = prod(b.dataset.p);
      if (p.unit === 'متر') { const d = modal('<h2>' + esc(p.name) + '</h2><p class="mute">السعر ' + money(p.price) + ' ر.س للمتر</p><div class="chips">' + [1, 1.5, 2, 2.5, 3, 4, 5].map(x => '<button class="chip" data-m="' + x + '">' + x + ' م</button>').join('') + '</div><label class="f">عدد الأمتار<input id="mq" inputmode="decimal" value="1"></label><div class="row end"><button class="btn" data-close>إلغاء</button><button class="btn pri" id="mok">إضافة</button></div>');
        $$('[data-m]', d.el).forEach(x => x.onclick = () => { d.close(); addToCart(p.id, +x.dataset.m); });
        $('#mok', d.el).onclick = () => { const v = +String($('#mq', d.el).value).replace(',', '.'); if (!(v > 0)) return toast('اكتب عدد صحيح', true); d.close(); addToCart(p.id, v); };
        $('#mq', d.el).onkeydown = e => { if (e.key === 'Enter') $('#mok', d.el).click(); };
      } else addToCart(p.id, 1);
    });
    $$('[data-inc]', m).forEach(b => b.onclick = () => { const i = c.items[b.dataset.inc]; i.qty = r2(+i.qty + 1); App.keepScroll = true; render(); });
    $$('[data-dec]', m).forEach(b => b.onclick = () => { const i = c.items[b.dataset.dec]; i.qty = r2(+i.qty - 1); if (i.qty <= 0) c.items.splice(b.dataset.dec, 1); App.keepScroll = true; render(); });
    $$('[data-q]', m).forEach(inp => inp.onchange = () => { const v = +String(inp.value).replace(',', '.'); const i = c.items[inp.dataset.q]; if (v > 0) i.qty = v; else c.items.splice(inp.dataset.q, 1); App.keepScroll = true; render(); });
    $$('[data-del]', m).forEach(b => b.onclick = () => { c.items.splice(b.dataset.del, 1); App.keepScroll = true; render(); });
    $$('[data-disc]', m).forEach(b => b.onclick = () => {
      const i = c.items[b.dataset.disc]; const p = prod(i.product_id); const full = r2(i.qty * p.price);
      const lim = me().role === 'cashier' ? (st().settings.cashier_max_discount_pct || 10) : 100;
      const d = modal('<h2>خصم على ' + esc(p.name) + '</h2><p class="mute">قيمة السطر ' + money(full) + ' ر.س' + (lim < 100 ? ' · حد خصم الكاشير ' + lim + '٪' : '') + '</p><div class="chips">' + [5, 10, 15, 20].filter(x => x <= lim).map(x => '<button class="chip" data-pc="' + x + '">' + x + '٪</button>').join('') + '</div><label class="f">مبلغ الخصم (ر.س)<input id="dv" inputmode="decimal" value="' + (i.discount || '') + '"></label><div class="row end"><button class="btn" data-close>إلغاء</button><button class="btn pri" id="dok">حفظ</button></div>');
      $$('[data-pc]', d.el).forEach(x => x.onclick = () => { $('#dv', d.el).value = r2(full * x.dataset.pc / 100); });
      $('#dok', d.el).onclick = () => { const v = +$('#dv', d.el).value || 0; if (v < 0 || v > full) return toast('الخصم غير صحيح', true); if (v > r2(full * lim / 100) + 0.001) return toast('الخصم يتجاوز الحد المسموح', true); i.discount = r2(v); d.close(); App.keepScroll = true; render(); };
    });
    $('#sp', m).onchange = e => c.salesperson_id = e.target.value;
    $('#cn', m).oninput = e => c.customer_name = e.target.value;
    $('#cp', m).oninput = e => c.customer_phone = e.target.value;
    $('#clr', m).onclick = () => { ui.cart = null; render(); };
    const os = $('#openSh', m); if (os) os.onclick = () => openShiftDialog(bid);
    const sc = $('#showCart', m), cartEl = $('#cart', m), hc = $('#hideCart', m);
    sc.onclick = () => { cartEl.classList.add('open'); hc.style.display = ''; };
    hc.onclick = () => { cartEl.classList.remove('open'); hc.style.display = 'none'; };
    $('#pay', m).onclick = () => payDialog(bid);
  };
  function payDialog(bid) {
    const t = cartTotals(); const c = cart();
    const ref = '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, c => (+c ^ crypto.getRandomValues(new Uint8Array(1))[0] & 15 >> +c / 4).toString(16)); // يمنع تكرار الفاتورة لو انقطع النت وانعادت المحاولة
    const state = { cash: '', mada: '', visa: '', mastercard: '', transfer: '' };
    const methods = ['cash', 'mada', 'visa', 'mastercard', 'transfer'];
    const d = modal('<div class="row between"><h2>الدفع</h2><b class="num" style="font-size:26px">' + money(t.total) + '</b></div>' +
      '<div class="chips"><button class="chip" data-all="cash">كله نقداً</button><button class="chip" data-all="mada">كله مدى</button><button class="chip" data-all="visa">كله فيزا</button>' + [50, 100, 200, 500].filter(x => x >= t.total).slice(0, 3).map(x => '<button class="chip" data-cash="' + x + '">نقداً ' + x + '</button>').join('') + '</div>' +
      '<div class="grid g2">' + methods.map(k => '<label class="f">' + PAY[k] + '<input inputmode="decimal" data-m="' + k + '" placeholder="0.00"></label>').join('') + '</div>' +
      '<div class="tot" id="pst"></div><div class="row end"><button class="btn" data-close>رجوع</button><button class="btn pri" id="pok" disabled>تأكيد وإصدار الفاتورة</button></div>');
    const upd = () => {
      const paid = r2(methods.reduce((a, k) => a + (+state[k] || 0), 0)); const nonCash = r2(paid - (+state.cash || 0));
      const rem = r2(t.total - paid); const ok = paid >= t.total && nonCash <= t.total;
      $('#pst', d.el).innerHTML = '<span>المدفوع</span><b class="num">' + money(paid) + '</b>' + (rem > 0 ? '<span class="bad">المتبقي</span><b class="num bad">' + money(rem) + '</b>' : '<span>الباقي للعميل</span><b class="num ok g">' + money(-rem) + '</b>') + (nonCash > t.total ? '<span class="bad" style="grid-column:1/-1">مبلغ الشبكة أكبر من الإجمالي</span>' : '');
      $('#pok', d.el).disabled = !ok;
    };
    $$('[data-m]', d.el).forEach(i => i.oninput = () => { state[i.dataset.m] = i.value.replace(',', '.'); upd(); });
    const setAll = (k, v) => { methods.forEach(x => { state[x] = ''; $('[data-m=' + x + ']', d.el).value = ''; }); state[k] = String(v); $('[data-m=' + k + ']', d.el).value = v; upd(); };
    $$('[data-all]', d.el).forEach(b => b.onclick = () => setAll(b.dataset.all, t.total));
    $$('[data-cash]', d.el).forEach(b => b.onclick = () => setAll('cash', b.dataset.cash));
    upd();
    $('#pok', d.el).onclick = async () => {
      $('#pok', d.el).disabled = true;
      const sh = openShiftOf(bid);
      try {
        const sale = await run('post_sale', { client_ref: ref, branch_id: bid, shift_id: sh && sh.id, salesperson_id: c.salesperson_id || null, customer_name: c.customer_name || null, customer_phone: c.customer_phone || null, items: c.items.map(i => ({ product_id: i.product_id, qty: i.qty, discount: i.discount || 0 })), payments: methods.filter(k => +state[k] > 0).map(k => ({ method: k, amount: +state[k] })) });
        d.close(); ui.cart = null; render(); showReceipt(sale);
      } catch (e) { $('#pok', d.el).disabled = false; }
    };
  }

  // ================= الصناديق =================
  function openShiftDialog(bid) {
    const d = modal('<h2>فتح الصندوق</h2><p class="mute">' + esc(branchName(bid)) + '</p><label class="f">الكاشير<input id="reg" value="الكاشير 1"></label><label class="f">النقد الافتتاحي في الدرج (ر.س)<input id="oc" inputmode="decimal" value="500"></label><div class="row end"><button class="btn" data-close>إلغاء</button><button class="btn pri" id="ok">فتح</button></div>');
    $('#ok', d.el).onclick = async () => { try { await run('open_shift', bid, $('#reg', d.el).value.trim(), +$('#oc', d.el).value || 0); d.close(); toast('انفتح الصندوق'); render(); } catch (e) { } };
  }
  const DEN = [500, 200, 100, 50, 20, 10, 5, 1, 0.5, 0.25];
  function closeShiftDialog(sh) {
    const sum = API.shiftSummary(st(), sh);
    const d = modal('<h2>إقفال الصندوق ' + esc(sh.no) + '</h2><p class="mute">عدّ النقد في الدرج حسب الفئات، والنظام يحسب الفرق.</p><div class="denoms">' + DEN.map(v => '<label><span style="width:56px" class="num">' + v + '</span>×<input inputmode="numeric" data-d="' + v + '" placeholder="0"></label>').join('') + '</div>' +
      '<div class="tot"><span>النقد المتوقع</span><b class="num">' + money(sum.expected_cash) + '</b><span>النقد المعدود</span><b class="num" id="cnt">0.00</b><span>الفرق</span><b class="num" id="dif"></b></div><label class="f">ملاحظة<input id="nt"></label><div class="row end"><button class="btn" data-close>إلغاء</button><button class="btn pri" id="ok">إقفال الصندوق</button></div>', { noFocus: true });
    let counted = 0;
    const upd = () => { counted = r2($$('[data-d]', d.el).reduce((a, i) => a + (+i.value || 0) * +i.dataset.d, 0)); $('#cnt', d.el).textContent = money(counted); const df = r2(counted - sum.expected_cash); const e = $('#dif', d.el); e.textContent = (df > 0 ? '+' : '') + money(df); e.className = 'num ' + (df < 0 ? 'bad' : df > 0 ? 'warn' : 'ok'); };
    $$('[data-d]', d.el).forEach(i => i.oninput = upd); upd();
    $('#ok', d.el).onclick = async () => { try { const s = await run('close_shift', sh.id, counted, $('#nt', d.el).value); d.close(); render(); zReport(s); } catch (e) { } };
  }
  function cashMoveDialog(sh, type) {
    const d = modal('<h2>' + (type === 'withdrawal' ? 'سحب مبلغ من الصندوق' : 'إيداع مبلغ في الصندوق') + '</h2><label class="f">المبلغ (ر.س)<input id="am" inputmode="decimal"></label><label class="f">السبب<input id="rs" value="' + (type === 'withdrawal' ? 'إيداع في البنك' : 'فكة') + '"></label><div class="row end"><button class="btn" data-close>إلغاء</button><button class="btn pri" id="ok">حفظ</button></div>');
    $('#ok', d.el).onclick = async () => { try { await run('add_cash_move', sh.id, type, +$('#am', d.el).value, $('#rs', d.el).value); d.close(); toast('تم'); render(); } catch (e) { } };
  }
  function zReport(sh) {
    const s = sh.status === 'closed' && sh.totals ? Object.assign(API.shiftSummary(st(), sh), { expected_cash: sh.expected_cash }) : API.shiftSummary(st(), sh);
    const rows = [['عدد الفواتير', s.invoices], ['إجمالي المبيعات', money(s.sales_total)], ['المرتجعات (' + s.returns + ')', money(s.returns_total)]]
      .concat(Object.entries(s.payments).map(([k, v]) => [k.startsWith('refund_') ? 'مسترد ' + PAY[k.slice(7)] : PAY[k] || k, money(v)]))
      .concat([['النقد الافتتاحي', money(sh.opening_cash)], ['إيداعات', money(s.deposits)], ['سحوبات', money(s.withdrawals)], ['مصروفات من الصندوق', money(s.cash_expenses)], ['النقد المتوقع', money(s.expected_cash)]])
      .concat(sh.status === 'closed' ? [['النقد المعدود', money(sh.counted_cash)], ['الفرق', '<b class="' + (sh.cash_diff < 0 ? 'bad' : sh.cash_diff > 0 ? 'warn' : 'ok') + '">' + money(sh.cash_diff) + '</b>']] : []);
    modal('<div class="row between"><h2>' + (sh.status === 'closed' ? 'تقرير الإقفال (Z)' : 'تقرير الوردية (X)') + '</h2><button class="btn sm" data-close>إغلاق</button></div><p class="mute">' + esc(sh.no) + ' · ' + esc(branchName(sh.branch_id)) + ' · ' + esc(sh.register_name) + '<br>فتح: ' + dt(sh.opened_at) + ' (' + esc(staffName(sh.opened_by)) + ')' + (sh.closed_at ? '<br>إقفال: ' + dt(sh.closed_at) + ' (' + esc(staffName(sh.closed_by)) + ')' : '') + '</p>' + table(['البند', 'المبلغ'], rows.map(r => tr([esc(r[0]), '<span class="num">' + r[1] + '</span>'])), {}), { noFocus: true });
  }
  Views.shifts = () => {
    const bs = visibleBranches();
    const open = st().shifts.filter(s => s.status === 'open' && seesBranch(s.branch_id));
    const closed = st().shifts.filter(s => s.status === 'closed' && seesBranch(s.branch_id)).sort((a, b) => b.closed_at < a.closed_at ? -1 : 1).slice(0, 40);
    const noShift = bs.filter(b => !open.some(s => s.branch_id === b.id));
    const canMove = can('admin', 'branch_manager');
    return K.head('الصناديق', 'فتح وإقفال الصناديق، السحب والإيداع') +
      '<div class="grid g3">' + open.map(sh => { const s = API.shiftSummary(st(), sh); return '<div class="card stack"><div class="row between"><h2>' + esc(branchName(sh.branch_id)) + '</h2><span class="tag ok">مفتوح</span></div><div class="small mute">' + esc(sh.no) + ' · ' + esc(sh.register_name) + ' · فتحه ' + esc(staffName(sh.opened_by)) + '<br>' + dt(sh.opened_at) + '</div>' +
        '<div class="tot"><span class="mute">الافتتاحي</span><span class="num">' + money(sh.opening_cash) + '</span><span class="mute">مبيعات (' + s.invoices + ')</span><span class="num">' + money(s.sales_total) + '</span><span class="mute">نقداً</span><span class="num">' + money(s.payments.cash || 0) + '</span><span class="mute">شبكة</span><span class="num">' + money((s.payments.mada || 0) + (s.payments.visa || 0) + (s.payments.mastercard || 0)) + '</span><span class="mute">سحوبات</span><span class="num">' + money(s.withdrawals) + '</span><span class="mute">مصروفات</span><span class="num">' + money(s.cash_expenses) + '</span><b>النقد المتوقع</b><b class="num">' + money(s.expected_cash) + '</b></div>' +
        '<div class="row">' + (canMove ? '<button class="btn sm" data-w="' + sh.id + '">سحب</button><button class="btn sm" data-dp="' + sh.id + '">إيداع</button>' : '') + '<button class="btn sm" data-ex="' + sh.id + '">مصروف</button><button class="btn sm" data-x="' + sh.id + '">تقرير X</button>' + (me().role !== 'accountant' ? '<button class="btn sm pri" data-close-sh="' + sh.id + '">إقفال</button>' : '') + '</div></div>'; }).join('') +
      (me().role !== 'accountant' ? noShift.map(b => '<div class="card stack"><div class="row between"><h2>' + esc(b.name) + '</h2><span class="tag bad">مقفل</span></div><p class="mute small" style="margin:0">ما فيه صندوق مفتوح.</p><button class="btn gold" data-open="' + b.id + '">فتح الصندوق</button></div>').join('') : '') + '</div>' +
      '<div class="card" style="margin-top:14px"><h2>الصناديق المقفلة</h2>' + table(['الوردية', 'الفرع', 'الإقفال', 'المبيعات', 'المتوقع', 'المعدود', 'الفرق'], closed.map(sh => tr(['<b class="num">' + esc(sh.no) + '</b>', esc(branchName(sh.branch_id)), dt(sh.closed_at), '<span class="num">' + money((sh.totals || {}).sales_total) + '</span>', '<span class="num">' + money(sh.expected_cash) + '</span>', '<span class="num">' + money(sh.counted_cash) + '</span>', '<b class="num ' + (sh.cash_diff < 0 ? 'bad' : sh.cash_diff > 0 ? 'warn' : 'ok') + '">' + money(sh.cash_diff) + '</b>'], 'class="click" data-z="' + sh.id + '"', ['الوردية', 'الفرع', 'الإقفال', 'المبيعات', 'المتوقع', 'المعدود', 'الفرق'])), { stack: true }) + '</div>';
  };
  Views.shifts_bind = m => {
    const S = id => st().shifts.find(s => s.id === id);
    $$('[data-open]', m).forEach(b => b.onclick = () => openShiftDialog(b.dataset.open));
    $$('[data-close-sh]', m).forEach(b => b.onclick = () => closeShiftDialog(S(b.dataset.closeSh)));
    $$('[data-w]', m).forEach(b => b.onclick = () => cashMoveDialog(S(b.dataset.w), 'withdrawal'));
    $$('[data-dp]', m).forEach(b => b.onclick = () => cashMoveDialog(S(b.dataset.dp), 'deposit'));
    $$('[data-ex]', m).forEach(b => b.onclick = () => expenseDialog(S(b.dataset.ex)));
    $$('[data-x]', m).forEach(b => b.onclick = () => zReport(S(b.dataset.x)));
    $$('[data-z]', m).forEach(b => b.onclick = () => zReport(S(b.dataset.z)));
  };

  // ================= الفواتير =================
  Views.invoices = () => {
    const p = ui.invP || (ui.invP = periodOf('7d')); const q = (ui.invQ || '').trim(); const bf = ui.invB || '';
    let list = salesIn(p, bf);
    if (me().role === 'salesperson') list = list.filter(s => s.salesperson_id === me().id);
    if (q) list = list.filter(s => s.no.includes(q.toUpperCase()) || (s.customer_name || '').includes(q) || (s.customer_phone || '').includes(q));
    list = list.slice().sort((a, b) => b.at < a.at ? -1 : 1);
    const H = ['الرقم', 'النوع', 'الفرع', 'الوقت', 'البائع', 'الإجمالي', 'الحالة'];
    const STAT = { posted: '<span class="tag ok">مدفوعة</span>', returned: '<span class="tag bad">مرتجعة</span>', partially_returned: '<span class="tag warn">مرتجع جزئي</span>' };
    return K.head('الفواتير', list.length + ' فاتورة · الصافي ' + money(netSales(list)) + ' ر.س') + periodChips(p, np => { ui.invP = np; render(); }) +
      '<div class="row" style="margin:10px 0">' + (visibleBranches().length > 1 ? branchSelect('invB', bf, true) : '') + '<input id="invQ" placeholder="ابحث برقم الفاتورة أو العميل" value="' + esc(q) + '" style="flex:1"></div>' +
      '<div class="card">' + table(H, list.slice(0, 300).map(s => tr(['<b class="num">' + esc(s.no) + '</b>', s.kind === 'invoice' ? 'فاتورة' : '<span class="bad">إشعار دائن</span>', esc(branchName(s.branch_id)), dt(s.at), esc(s.salesperson_id ? staffName(s.salesperson_id) : '—'), sar(s.kind === 'invoice' ? s.total : -s.total), s.kind === 'invoice' ? STAT[s.status] : ''], 'class="click" data-sale="' + s.id + '"', H)), { stack: true, empty: 'ما فيه فواتير في هذي الفترة' }) + (list.length > 300 ? '<p class="mute small">يعرض أول ٣٠٠ فقط</p>' : '') + '</div>';
  };
  Views.invoices_bind = m => {
    const qi = $('#invQ', m); qi.oninput = () => { ui.invQ = qi.value; clearTimeout(ui.iT); ui.iT = setTimeout(() => { render(); const n = $('#invQ'); n.focus(); n.setSelectionRange(n.value.length, n.value.length); }, 300); };
    const bs = $('#invB', m); if (bs) bs.onchange = () => { ui.invB = bs.value; render(); };
    $$('[data-sale]', m).forEach(r => r.onclick = () => openSale(r.dataset.sale));
  };
  function openSale(id) {
    const s = st().sales.find(x => x.id === id);
    const canRet = s.kind === 'invoice' && s.status !== 'returned' && can('admin', 'branch_manager', 'cashier');
    const d = showReceipt(s, canRet ? '<button class="btn danger" id="ret">مرتجع</button>' : '');
    if (canRet) $('#ret', d.el).onclick = () => { d.close(); returnDialog(s); };
  }
  function returnDialog(s) {
    const items = st().sale_items.filter(i => i.sale_id === s.id);
    const done = id => r2(st().sale_items.filter(i => i.return_of_item_id === id).reduce((a, i) => a + +i.qty, 0));
    const d = modal('<h2>مرتجع من ' + esc(s.no) + '</h2><p class="mute small">اكتب الكمية المرتجعة لكل صنف. يصدر إشعار دائن مرتبط بالفاتورة ويرجع المخزون.</p>' +
      table(['الصنف', 'المباع', 'المتبقي', 'المرتجع'], items.map(i => { const left = r2(i.qty - done(i.id)); return tr([esc(i.name), qtyf(i.qty), qtyf(left), '<input inputmode="decimal" data-ri="' + i.id + '" data-max="' + left + '" value="' + (left > 0 ? qtyf(left) : 0) + '" style="width:90px"' + (left > 0 ? '' : ' disabled') + '>']); })) +
      '<label class="f">طريقة الاسترداد<select id="rm"><option value="cash">نقداً من الصندوق</option><option value="mada">على بطاقة مدى</option><option value="visa">على فيزا</option><option value="transfer">تحويل بنكي</option></select></label><div class="row end"><button class="btn" data-close>إلغاء</button><button class="btn pri" id="ok">إصدار إشعار دائن</button></div>', { noFocus: true });
    $('#ok', d.el).onclick = async () => {
      const its = $$('[data-ri]', d.el).map(i => ({ sale_item_id: i.dataset.ri, qty: +i.value })).filter(x => x.qty > 0);
      if (!its.length) return toast('حدد كمية المرتجع', true);
      try { const cn = await run('return_sale', s.id, its, $('#rm', d.el).value); d.close(); render(); showReceipt(cn); } catch (e) { }
    };
  }

  // ================= المصروفات =================
  function expenseDialog(sh) {
    const cats = st().expense_categories; const bs = visibleBranches();
    const fromDrawer = !!sh;
    const d = modal('<h2>تسجيل مصروف' + (sh ? ' من صندوق ' + esc(branchName(sh.branch_id)) : '') + '</h2>' + (sh ? '' : '<label class="f">الفرع<select id="eb">' + (isGlobal() ? '<option value="">الإدارة العامة</option>' : '') + bs.map(b => '<option value="' + b.id + '">' + esc(b.name) + '</option>').join('') + '</select></label>') +
      '<label class="f">البند<select id="ec">' + cats.map(c => '<option value="' + c.id + '">' + esc(c.name) + '</option>').join('') + '</select></label><div class="grid g2"><label class="f">المبلغ شامل الضريبة<input id="ea" inputmode="decimal"></label><label class="f">منها ضريبة (إن وُجدت فاتورة ضريبية)<input id="ev" inputmode="decimal" value="0"></label></div>' +
      (fromDrawer ? '' : '<label class="f">طريقة الدفع<select id="em"><option value="bank">تحويل من البنك</option><option value="mada">بطاقة</option><option value="cash">نقداً من الإدارة</option></select></label>') + '<label class="f">ملاحظة<input id="en"></label><div class="row end"><button class="btn" data-close>إلغاء</button><button class="btn pri" id="ok">حفظ</button></div>');
    const a = $('#ea', d.el), v = $('#ev', d.el);
    a.oninput = () => { if (+v.dataset.auto !== 0) v.value = r2((+a.value || 0) * 15 / 115); };
    v.dataset.auto = 0; v.oninput = () => v.dataset.auto = 0;
    $('#ok', d.el).onclick = async () => {
      try { await run('add_expense', { shift_id: sh ? sh.id : null, branch_id: sh ? sh.branch_id : ($('#eb', d.el).value || null), category_id: $('#ec', d.el).value, amount: +a.value, vat: +v.value || 0, pay_method: sh ? 'cash' : $('#em', d.el).value, note: $('#en', d.el).value }); d.close(); toast('انحفظ المصروف'); render(); } catch (e) { }
    };
  }
  K.expenseDialog = expenseDialog;
  Views.expenses = () => {
    const p = ui.exP || (ui.exP = periodOf('month'));
    const list = st().expenses.filter(e => (e.branch_id ? seesBranch(e.branch_id) : isGlobal()) && e.date >= p.from && e.date <= p.to).sort((a, b) => b.date < a.date ? -1 : 1);
    const cat = id => (st().expense_categories.find(c => c.id === id) || {}).name;
    const byCat = {}; list.forEach(e => byCat[cat(e.category_id)] = r2((byCat[cat(e.category_id)] || 0) + +e.amount));
    const tot = r2(list.reduce((a, e) => a + +e.amount, 0));
    const H = ['الرقم', 'التاريخ', 'الفرع', 'البند', 'المبلغ', 'الضريبة', 'الدفع', 'ملاحظة'];
    const canAdd = can('admin', 'accountant', 'branch_manager');
    return K.head('المصروفات', 'الإجمالي ' + money(tot) + ' ر.س', canAdd ? '<button class="btn pri" id="addEx">مصروف جديد</button>' : '<span class="small mute">الكاشير يسجل المصروف من شاشة الصناديق</span>') + periodChips(p, np => { ui.exP = np; render(); }) +
      '<div class="grid g2" style="margin-top:12px"><div class="card"><h2>حسب البند</h2><div style="margin-top:10px">' + bars(Object.entries(byCat).sort((a, b) => b[1] - a[1]), 'g') + '</div></div><div class="card kpi"><div class="l">إجمالي المصروفات</div><div class="v">' + sar(tot) + '</div><div class="small mute">منها ضريبة مدخلات ' + money(list.reduce((a, e) => a + +e.vat, 0)) + ' ر.س</div></div></div>' +
      '<div class="card" style="margin-top:14px">' + table(H, list.map(e => tr(['<b class="num">' + esc(e.no) + '</b>', esc(e.date), esc(e.branch_id ? branchName(e.branch_id) : 'الإدارة'), esc(cat(e.category_id)), sar(e.amount), '<span class="num">' + money(e.vat) + '</span>', (e.shift_id ? 'من الصندوق' : PAY[e.pay_method]), esc(e.note || '')], '', H)), { stack: true, empty: 'ما فيه مصروفات في هذي الفترة' }) + '</div>';
  };
  Views.expenses_bind = m => { const b = $('#addEx', m); if (b) b.onclick = () => expenseDialog(null); };
})();
