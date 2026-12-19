// الشاشات: المخزون، التحويلات، المشتريات، الموظفون والعمولات، التقارير، المحاسبة، الإعدادات
(function () {
  'use strict';
  const { $, $$, esc, r2, money, sar, qtyf, dt, localDay, PAY, ROLE, App, st, me, isGlobal, can, branchName, whName, staffName, prod, visibleBranches, seesBranch, visibleWarehouses, inPeriod, periodOf, periodChips, branchSelect, toast, modal, run, icon, opt, payName, payMethods, swatch, exportBtn, bars, table, tr, render, Views } = K;
  const ui = App.ui;
  const stockQ = (w, p) => (st().stock[w] || {})[p] || 0;
  const whOptions = (list, cur) => list.map(w => '<option value="' + w.id + '"' + (w.id === cur ? ' selected' : '') + '>' + esc(w.name) + '</option>').join('');
  const prodOptions = () => st().products.filter(p => p.active).map(p => '<option value="' + p.id + '">' + esc(p.name) + ' (' + esc(p.unit) + ')</option>').join('');
  const writableWh = () => { const r = me().role; if (r === 'admin') return st().warehouses; if (r === 'warehouse') return st().warehouses.filter(w => !w.branch_id || w.branch_id === me().branch_id); if (r === 'branch_manager') return st().warehouses.filter(w => w.branch_id === me().branch_id); return []; };

  // أداة سطور الأصناف (للتحويل والمشتريات)
  function itemRows(el, withCost) {
    const box = $('.items', el);
    const add = () => { const d = document.createElement('div'); d.className = 'row'; d.innerHTML = '<select class="ip" style="flex:2">' + prodOptions() + '</select><input class="iq" inputmode="decimal" placeholder="الكمية" style="flex:1">' + (withCost ? '<input class="ic" inputmode="decimal" placeholder="التكلفة للوحدة قبل الضريبة" style="flex:1">' : '') + '<button class="btn sm danger" type="button" aria-label="حذف">×</button>'; box.appendChild(d); $('button', d).onclick = () => d.remove(); if (withCost) { const s = $('.ip', d), c = $('.ic', d); const f = () => c.value = prod(s.value).cost; s.onchange = f; f(); } };
    $('.addi', el).onclick = add; add();
    return () => $$('.row', box).map(r => ({ product_id: $('.ip', r).value, qty: +String($('.iq', r).value).replace(',', '.'), unit_cost: withCost ? +$('.ic', r).value : undefined })).filter(i => i.qty > 0);
  }

  // ================= المخزون =================
  Views.stock = () => {
    const whs = visibleWarehouses(); const wid = ui.stW && whs.some(w => w.id === ui.stW) ? ui.stW : (whs.find(w => w.branch_id === me().branch_id) || whs[0]).id; ui.stW = wid;
    const tab = ui.stTab || 'bal'; const q = (ui.stQ || '').trim();
    let body = '';
    if (tab === 'bal') {
      const list = st().products.filter(p => !q || p.name.includes(q) || p.sku.includes(q) || (p.barcode || '').includes(q));
      const H = ['الصنف', 'الرمز', 'الفئة', 'الرصيد', 'التكلفة', 'القيمة', ''];
      const val = r2(list.reduce((a, p) => a + stockQ(wid, p.id) * p.cost, 0));
      body = '<div class="row between" style="margin-bottom:10px"><input id="stQ" placeholder="بحث" value="' + esc(q) + '" style="max-width:320px"><b>قيمة المخزون بالتكلفة: ' + sar(val) + '</b></div>' +
        table(H, list.map(p => { const s = stockQ(wid, p.id); return tr(['<span class="row" style="flex-wrap:nowrap">' + swatch(p, '', 'width:30px;height:30px;border-radius:6px;flex:none') + '<span>' + esc(p.name) + '</span></span>', '<span class="num small">' + esc(p.sku) + '</span>', esc(p.category), '<b class="num ' + (s <= 0 ? 'bad' : s <= (p.unit === 'متر' ? 10 : 3) ? 'warn' : '') + '">' + qtyf(s) + '</b> ' + esc(p.unit), '<span class="num">' + money(p.cost) + '</span>', '<span class="num">' + money(s * p.cost) + '</span>', writableWh().some(w => w.id === wid) ? '<button class="btn sm" data-adj="' + p.id + '">جرد</button>' : ''], '', H); }), { stack: true });
    } else if (tab === 'all') {
      const H = ['الصنف'].concat(whs.map(w => w.name.replace('مستودع ', ''))).concat(['الإجمالي']);
      body = table(H, st().products.map(p => tr([esc(p.name)].concat(whs.map(w => '<span class="num">' + qtyf(stockQ(w.id, p.id)) + '</span>')).concat(['<b class="num">' + qtyf(whs.reduce((a, w) => a + stockQ(w.id, p.id), 0)) + '</b>']))));
    } else {
      const T = { opening: 'رصيد افتتاحي', purchase: 'مشتريات', sale: 'بيع', sale_return: 'مرتجع بيع', transfer_out: 'تحويل صادر', transfer_in: 'تحويل وارد', adjust: 'جرد' };
      const lz = API.live ? API.lazy('moves', [wid], render) : null;
      const mv = lz ? lz.data || [] : st().stock_moves.filter(m => m.warehouse_id === wid).slice(-200).reverse();
      const H = ['الوقت', 'الصنف', 'الحركة', 'الكمية'];
      body = table(H, mv.map(m => tr([dt(m.at), esc(prod(m.product_id).name), T[m.move_type] || m.move_type, '<b class="num ' + (m.qty < 0 ? 'bad' : 'ok') + '">' + (m.qty > 0 ? '+' : '') + qtyf(m.qty) + '</b>'], '', H)), { stack: true, empty: lz && lz.loading ? 'جاري التحميل…' : lz && lz.error ? esc(lz.error) : '' });
    }
    return K.head('المخزون', '', exportBtn('المخزون')) + '<div class="row" style="margin-bottom:10px"><select id="stW" style="max-width:340px">' + whOptions(whs, wid) + '</select></div>' +
      '<div class="tabs"><button data-t="bal" class="' + (tab === 'bal' ? 'on' : '') + '">الأرصدة</button>' + (whs.length > 1 ? '<button data-t="all" class="' + (tab === 'all' ? 'on' : '') + '">كل المستودعات</button>' : '') + '<button data-t="mv" class="' + (tab === 'mv' ? 'on' : '') + '">حركة المخزون</button></div><div class="card">' + body + '</div>';
  };
  Views.stock_bind = m => {
    $('#stW', m).onchange = e => { ui.stW = e.target.value; render(); };
    $$('[data-t]', m).forEach(b => b.onclick = () => { ui.stTab = b.dataset.t; render(); });
    const q = $('#stQ', m); if (q) q.oninput = () => { ui.stQ = q.value; clearTimeout(ui.sT); ui.sT = setTimeout(() => { render(); const n = $('#stQ'); n.focus(); n.setSelectionRange(n.value.length, n.value.length); }, 300); };
    $$('[data-adj]', m).forEach(b => b.onclick = () => {
      const p = prod(b.dataset.adj); const cur = stockQ(ui.stW, p.id);
      const d = modal('<h2>جرد: ' + esc(p.name) + '</h2><p class="mute">' + esc(whName(ui.stW)) + ' · الرصيد في النظام ' + qtyf(cur) + ' ' + esc(p.unit) + '</p><label class="f">الكمية الفعلية بعد العد<input id="cq" inputmode="decimal" value="' + qtyf(cur) + '"></label><label class="f">ملاحظة<input id="cn" value="جرد دوري"></label><div class="row end"><button class="btn" data-close>إلغاء</button><button class="btn pri" id="ok">حفظ الجرد</button></div>');
      $('#ok', d.el).onclick = async () => { try { await run('adjust_stock', ui.stW, p.id, +$('#cq', d.el).value, $('#cn', d.el).value); d.close(); toast('انحفظ الجرد وانعمل قيد التسوية'); App.keepScroll = true; render(); } catch (e) { } };
    });
  };

  // ================= التحويلات =================
  Views.transfers = () => {
    const mine = visibleWarehouses().map(w => w.id);
    const list = st().transfers.filter(t => mine.includes(t.from_warehouse_id) || mine.includes(t.to_warehouse_id)).slice().reverse();
    const H = ['الرقم', 'من', 'إلى', 'الأصناف', 'الإرسال', 'الحالة', ''];
    return K.head('التحويلات بين المستودعات', 'يخرج المخزون عند الإرسال ويدخل عند الاستلام', writableWh().length ? '<button class="btn pri" id="newTr">تحويل جديد</button>' : '') +
      '<div class="card">' + table(H, list.map(t => { const its = st().transfer_items.filter(i => i.transfer_id === t.id); const canRecv = t.status === 'sent' && writableWh().some(w => w.id === t.to_warehouse_id); return tr(['<b class="num">' + esc(t.no) + '</b>', esc(whName(t.from_warehouse_id)), esc(whName(t.to_warehouse_id)), its.map(i => esc(prod(i.product_id).name) + ' × ' + qtyf(i.qty)).join('<br>'), dt(t.sent_at), t.status === 'sent' ? '<span class="tag warn">بالطريق</span>' : '<span class="tag ok">مستلم</span>', canRecv ? '<button class="btn sm pri" data-rcv="' + t.id + '">استلام</button>' : ''], '', H); }), { stack: true, empty: 'ما فيه تحويلات' }) + '</div>';
  };
  Views.transfers_bind = m => {
    $$('[data-rcv]', m).forEach(b => b.onclick = async () => { try { await run('receive_transfer', b.dataset.rcv); toast('تم الاستلام ودخل المخزون'); render(); } catch (e) { } });
    const n = $('#newTr', m); if (!n) return;
    n.onclick = () => {
      const from = writableWh(); const all = st().warehouses;
      const d = modal('<h2>تحويل جديد</h2><div class="grid g2"><label class="f">من<select id="tf">' + whOptions(from, (from.find(w => !w.branch_id) || from[0]).id) + '</select></label><label class="f">إلى<select id="tt">' + whOptions(all, (all.find(w => w.branch_id) || all[0]).id) + '</select></label></div><div class="items stack"></div><button class="btn sm addi" type="button">+ صنف</button><label class="f">ملاحظة<input id="tn"></label><div class="row end"><button class="btn" data-close>إلغاء</button><button class="btn pri" id="ok">إرسال التحويل</button></div>', { wide: true });
      const items = itemRows(d.el, false);
      $('#ok', d.el).onclick = async () => { try { await run('send_transfer', { from_warehouse_id: $('#tf', d.el).value, to_warehouse_id: $('#tt', d.el).value, items: items(), note: $('#tn', d.el).value }); d.close(); toast('انرسل التحويل'); render(); } catch (e) { } };
    };
  };

  // ================= المشتريات والموردون =================
  Views.purchases = () => {
    const tab = ui.puTab || 'po'; const mine = visibleWarehouses().map(w => w.id);
    const sup = id => (st().suppliers.find(s => s.id === id) || {}).name;
    let body;
    if (tab === 'po') {
      const list = st().purchases.filter(p => isGlobal() || mine.includes(p.warehouse_id)).slice().reverse();
      const H = ['الرقم', 'المورد', 'فاتورة المورد', 'المستودع', 'التاريخ', 'قبل الضريبة', 'الضريبة', 'الإجمالي', 'الدفع'];
      body = table(H, list.map(p => tr(['<b class="num">' + esc(p.no) + '</b>', esc(sup(p.supplier_id)), '<span class="num">' + esc(p.supplier_invoice_no || '') + '</span>', esc(whName(p.warehouse_id)), esc(p.date), '<span class="num">' + money(p.subtotal) + '</span>', '<span class="num">' + money(p.vat) + '</span>', sar(p.total), payName(p.pay_method)], 'class="click" data-po="' + p.id + '"', H)), { stack: true, empty: 'ما فيه فواتير مشتريات' });
    } else {
      const H = ['المورد', 'الرقم الضريبي', 'الجوال', 'المدينة', 'المستحق له', ''];
      body = table(H, st().suppliers.map(s => tr([esc(s.name), '<span class="num">' + esc(s.vat_number || '') + '</span>', '<span class="num">' + esc(s.phone || '') + '</span>', esc(s.city || ''), sar(s.balance || 0), isGlobal() ? '<span class="row"><button class="btn sm" data-stm="' + s.id + '">كشف حساب</button>' + (+s.balance > 0 ? '<button class="btn sm pri" data-pays="' + s.id + '">سداد</button>' : '') + '</span>' : ''], can('admin') ? 'class="click" data-sup="' + s.id + '"' : '', H)), { stack: true, empty: 'أضف أول مورد لتسجيل المشتريات' });
    }
    const canAdd = can('admin', 'accountant', 'warehouse', 'branch_manager');
    return K.head('المشتريات والموردون', 'استلام فواتير الموردين في المستودع', (canAdd ? '<button class="btn pri" id="newPo">فاتورة مشتريات</button>' : '') + (can('admin') ? '<button class="btn" id="newSup">مورد جديد</button>' : '')) +
      '<div class="tabs"><button data-t="po" class="' + (tab === 'po' ? 'on' : '') + '">فواتير المشتريات</button><button data-t="sup" class="' + (tab === 'sup' ? 'on' : '') + '">الموردون</button></div><div class="card">' + body + '</div>';
  };
  function supplierDialog(s) {
    s = s || {};
    const d = modal('<h2>' + (s.id ? 'تعديل مورد' : 'مورد جديد') + '</h2><label class="f">الاسم<input id="sn" value="' + esc(s.name || '') + '"></label><div class="grid g2"><label class="f">الرقم الضريبي<input id="sv" inputmode="numeric" value="' + esc(s.vat_number || '') + '"></label><label class="f">الجوال<input id="sp" inputmode="tel" value="' + esc(s.phone || '') + '"></label></div><label class="f">المدينة<input id="sc" value="' + esc(s.city || '') + '"></label><div class="row end"><button class="btn" data-close>إلغاء</button><button class="btn pri" id="ok">حفظ</button></div>');
    $('#ok', d.el).onclick = async () => { if (!$('#sn', d.el).value.trim()) return toast('اكتب اسم المورد', true); try { await run('save_row', 'suppliers', { id: s.id, name: $('#sn', d.el).value.trim(), vat_number: $('#sv', d.el).value.trim(), phone: $('#sp', d.el).value.trim(), city: $('#sc', d.el).value.trim() }); d.close(); render(); } catch (e) { } };
  }
  function paySupplier(s) {
    const d = modal('<h2>سداد ' + esc(s.name) + '</h2><div class="chg"><span>المستحق له</span><span class="num">' + money(s.balance) + '</span></div><div class="grid g2"><label class="f">المبلغ (ر.س)<input id="am" inputmode="decimal" dir="ltr" value="' + s.balance + '"></label><label class="f">الدفع من<select id="pm"><option value="bank">البنك</option><option value="cash">نقد الإدارة</option></select></label><label class="f">التاريخ<input id="pd" type="date" value="' + K.today() + '" max="' + K.today() + '"></label><label class="f">رقم التحويل أو الشيك<input id="rf"></label></div><label class="f">ملاحظة<input id="nt"></label><div class="row end"><button class="btn" data-close>إلغاء</button><button class="btn pri" id="ok">تسجيل السداد</button></div>');
    $('#ok', d.el).onclick = async () => { try { const p = await run('pay_supplier', { supplier_id: s.id, amount: +K.digits($('#am', d.el).value) || 0, pay_method: $('#pm', d.el).value, date: $('#pd', d.el).value, reference: $('#rf', d.el).value, note: $('#nt', d.el).value }); d.close(); toast('تسجل السداد ' + p.no); render(); } catch (e) { } };
  }
  function statement(s) {
    const L = st().purchases.filter(p => p.supplier_id === s.id).map(p => [p.date, 'مشتريات ' + p.no + (p.supplier_invoice_no ? ' (' + p.supplier_invoice_no + ')' : ''), +p.total - +p.paid, 0, +p.total]).concat((st().supplier_payments || []).filter(p => p.supplier_id === s.id).map(p => [p.date, 'سداد ' + p.no + (p.reference ? ' (' + p.reference + ')' : ''), 0, +p.amount])).sort((a, b) => a[0] < b[0] ? -1 : 1);
    let bal = r2(+s.balance - L.reduce((a, x) => a + x[2] - x[3], 0)); const open0 = bal;
    const rows = (Math.abs(open0) > 0.004 ? [tr(['', 'رصيد سابق', '', '', '<b class="num">' + money(open0) + '</b>'])] : []).concat(L.map(x => { bal = r2(bal + x[2] - x[3]); return tr(['<span class="num">' + x[0] + '</span>', esc(x[1]) + (x[4] && !x[2] ? ' <span class="tag">مدفوعة نقداً أو بنك</span>' : ''), x[2] ? '<span class="num">' + money(x[2]) + '</span>' : '', x[3] ? '<span class="num">' + money(x[3]) + '</span>' : '', '<b class="num">' + money(bal) + '</b>']); }));
    const d = modal('<div class="row between"><h2>كشف حساب ' + esc(s.name) + '</h2><button class="btn sm ghost" data-close>إغلاق</button></div>' + table(['التاريخ', 'البيان', 'له', 'عليه', 'الرصيد'], rows, { empty: 'ما فيه حركة على هذا المورد' }) + '<div class="row"><button class="btn sm" id="sx">' + icon('down') + 'تصدير إكسل</button></div>', { wide: true, noFocus: true });
    $('#sx', d.el).onclick = () => { let b = open0; K.csv('كشف حساب ' + s.name, [['التاريخ', 'البيان', 'له', 'عليه', 'الرصيد']].concat(L.map(x => [x[0], x[1], x[2], x[3], b = r2(b + x[2] - x[3])]))); };
  }
  Views.purchases_bind = m => {
    $$('[data-t]', m).forEach(b => b.onclick = () => { ui.puTab = b.dataset.t; render(); });
    $$('[data-stm]', m).forEach(b => b.onclick = e => { e.stopPropagation(); statement(st().suppliers.find(s => s.id === b.dataset.stm)); });
    $$('[data-pays]', m).forEach(b => b.onclick = e => { e.stopPropagation(); paySupplier(st().suppliers.find(s => s.id === b.dataset.pays)); });
    $$('[data-sup]', m).forEach(r => r.onclick = () => supplierDialog(st().suppliers.find(s => s.id === r.dataset.sup)));
    $$('[data-po]', m).forEach(r => r.onclick = () => { const p = st().purchases.find(x => x.id === r.dataset.po); const its = st().purchase_items.filter(i => i.purchase_id === p.id); modal('<div class="row between"><h2>' + esc(p.no) + '</h2><button class="btn sm" data-close>إغلاق</button></div>' + table(['الصنف', 'الكمية', 'التكلفة', 'الإجمالي'], its.map(i => tr([esc(prod(i.product_id).name), qtyf(i.qty), money(i.unit_cost), money(i.line_total)]))) + '<div class="tot"><span>قبل الضريبة</span><b class="num">' + money(p.subtotal) + '</b><span>الضريبة</span><b class="num">' + money(p.vat) + '</b><span>الإجمالي</span><b class="num">' + money(p.total) + '</b><span>المدفوع</span><b class="num">' + money(p.paid) + '</b></div>', { noFocus: true }); });
    const ns = $('#newSup', m); if (ns) ns.onclick = () => supplierDialog();
    const np = $('#newPo', m); if (!np) return;
    np.onclick = () => {
      const whs = me().role === 'accountant' ? st().warehouses : writableWh();
      const d = modal('<h2>فاتورة مشتريات</h2><div class="grid g2"><label class="f">المورد<select id="ps">' + st().suppliers.map(s => '<option value="' + s.id + '">' + esc(s.name) + '</option>').join('') + '</select></label><label class="f">يدخل في<select id="pw">' + whOptions(whs, (whs.find(w => !w.branch_id) || whs[0]).id) + '</select></label><label class="f">رقم فاتورة المورد<input id="pn"></label><label class="f">الدفع<select id="pm"><option value="credit">آجل (على حساب المورد)</option><option value="bank">تحويل بنكي</option><option value="cash">نقداً</option></select></label></div><div class="items stack"></div><button class="btn sm addi" type="button">+ صنف</button><div class="tot" id="pt"></div><div class="row end"><button class="btn" data-close>إلغاء</button><button class="btn pri" id="ok">استلام وحفظ</button></div>', { wide: true });
      const items = itemRows(d.el, true);
      const upd = () => { const s = r2(items().reduce((a, i) => a + i.qty * i.unit_cost, 0)); $('#pt', d.el).innerHTML = '<span>قبل الضريبة</span><b class="num">' + money(s) + '</b><span>الضريبة 15٪</span><b class="num">' + money(s * 0.15) + '</b><span>الإجمالي</span><b class="num">' + money(s * 1.15) + '</b>'; };
      d.el.addEventListener('input', upd); d.el.addEventListener('click', () => setTimeout(upd)); upd();
      $('#ok', d.el).onclick = async () => { try { await run('receive_purchase', { supplier_id: $('#ps', d.el).value, warehouse_id: $('#pw', d.el).value, supplier_invoice_no: $('#pn', d.el).value, pay_method: $('#pm', d.el).value, items: items() }); d.close(); toast('انحفظت الفاتورة ودخل المخزون'); render(); } catch (e) { } };
    };
  };

  // ================= الموظفون والعمولات =================
  function commissions(p, bid) {
    const sales = K.salesIn(p, bid);
    return st().staff.filter(s => s.active && (!bid || s.branch_id === bid) && seesBranch(s.branch_id) && (+s.commission_rate > 0 || sales.some(x => x.salesperson_id === s.id))).map(s => {
      const mine = sales.filter(x => x.salesperson_id === s.id);
      const net = r2(mine.reduce((a, x) => a + (x.kind === 'invoice' ? +x.subtotal : -x.subtotal), 0));
      return { s, count: mine.filter(x => x.kind === 'invoice').length, net, gross: K.netSales(mine), com: r2(net * (+s.commission_rate || 0) / 100) };
    }).sort((a, b) => b.net - a.net);
  }
  Views.staff = () => {
    const p = ui.comP || (ui.comP = periodOf('month')); const tab = ui.sfTab || 'com';
    let body;
    if (tab === 'com') {
      const rows = commissions(p); const H = ['الموظف', 'الفرع', 'الفواتير', 'صافي المبيعات قبل الضريبة', 'النسبة', 'العمولة'];
      body = periodChips(p, np => { ui.comP = np; render(); }) + '<p class="mute small">العمولة = صافي مبيعات البائع قبل الضريبة (بعد خصم المرتجعات) × نسبته.</p>' +
        table(H, rows.map(r => tr([esc(r.s.full_name), esc(branchName(r.s.branch_id)), '<span class="num">' + r.count + '</span>', sar(r.net), '<span class="num">' + r.s.commission_rate + '٪</span>', '<b>' + sar(r.com) + '</b>'], '', H)), { stack: true, foot: '<tfoot><tr><td colspan="5">إجمالي العمولات</td><td>' + sar(rows.reduce((a, r) => a + r.com, 0)) + '</td></tr></tfoot>' });
    } else {
      const list = st().staff.filter(s => isGlobal() || s.branch_id === me().branch_id);
      const H = ['الاسم', 'الصلاحية', 'الفرع', 'الجوال', 'العمولة', 'الحالة'];
      body = table(H, list.map(s => tr([esc(s.full_name), ROLE[s.role], esc(s.branch_id ? branchName(s.branch_id) : 'كل الفروع'), '<span class="num">' + esc(s.phone || '') + '</span>', '<span class="num">' + s.commission_rate + '٪</span>', s.active ? '<span class="tag ok">نشط</span>' : '<span class="tag bad">موقوف</span>'], can('admin') ? 'class="click" data-st="' + s.id + '"' : '', H)), { stack: true });
    }
    return K.head('الموظفون والعمولات', st().staff.filter(s => s.active).length + ' موظف نشط', exportBtn('الموظفون والعمولات') + (can('admin') ? '<button class="btn pri" id="newSt">موظف جديد</button>' : '')) +
      '<div class="tabs"><button data-t="com" class="' + (tab === 'com' ? 'on' : '') + '">العمولات</button><button data-t="list" class="' + (tab === 'list' ? 'on' : '') + '">الموظفون والصلاحيات</button></div><div class="card">' + body + '</div>';
  };
  function staffDialog(s) {
    s = s || { role: 'salesperson', commission_rate: 2, active: true };
    const d = modal('<h2>' + (s.id ? 'تعديل موظف' : 'موظف جديد') + '</h2><label class="f">الاسم<input id="fn" value="' + esc(s.full_name || '') + '"></label><div class="grid g2"><label class="f">الصلاحية<select id="fr">' + Object.entries(ROLE).map(([k, v]) => '<option value="' + k + '"' + (s.role === k ? ' selected' : '') + '>' + v + '</option>').join('') + '</select></label><label class="f">الفرع<select id="fb"><option value="">كل الفروع / الرئيسي</option>' + st().branches.map(b => '<option value="' + b.id + '"' + (s.branch_id === b.id ? ' selected' : '') + '>' + esc(b.name) + '</option>').join('') + '</select></label><label class="f">الجوال<input id="fp" inputmode="tel" value="' + esc(s.phone || '') + '"></label><label class="f">نسبة العمولة ٪<input id="fc" inputmode="decimal" value="' + (s.commission_rate || 0) + '"></label></div><label class="row"><input type="checkbox" id="fa"' + (s.active ? ' checked' : '') + '> نشط</label>' + (API.live && !s.id ? '<div class="grid g2"><label class="f">إيميل الدخول<input id="fe" type="email" autocomplete="off"></label><label class="f">كلمة مرور مؤقتة (٨ خانات أو أكثر)<input id="fw" type="password" autocomplete="new-password"></label></div><p class="small mute">أعط الموظف إيميله وكلمة المرور، ويغيرها بنفسه من زر «كلمة المرور» بعد الدخول.</p>' : '') + (API.live && s.id ? '<p class="small mute">إيميل الدخول: <span dir="ltr">' + esc(s.email || '—') + '</span></p>' : '') + '<div class="row end">' + (API.live && s.id && s.id !== me().id ? '<button class="btn" id="rp">كلمة مرور جديدة</button>' : '') + '<button class="btn" data-close>إلغاء</button><button class="btn pri" id="ok">حفظ</button></div>');
    $('#ok', d.el).onclick = async () => { if (!$('#fn', d.el).value.trim()) return toast('اكتب الاسم', true);
      const v = { full_name: $('#fn', d.el).value.trim(), role: $('#fr', d.el).value, branch_id: $('#fb', d.el).value || null, phone: $('#fp', d.el).value.trim(), commission_rate: +$('#fc', d.el).value || 0, active: $('#fa', d.el).checked };
      if (['branch_manager', 'cashier', 'salesperson'].includes(v.role) && !v.branch_id) return toast('اختر فرع الموظف', true);
      try { if (API.live && !s.id) await run('create_staff', Object.assign(v, { email: $('#fe', d.el).value.trim(), password: $('#fw', d.el).value })); else await run('save_row', 'staff', Object.assign({ id: s.id }, v)); d.close(); toast('انحفظ'); render(); } catch (e) { } };
    const rp = $('#rp', d.el); if (rp) rp.onclick = () => {
      const w = modal('<h2>كلمة مرور جديدة</h2><p class="mute">' + esc(s.full_name) + '</p><label class="f">كلمة المرور (٨ خانات أو أكثر)<input id="nw" type="password" autocomplete="new-password"></label><div class="row end"><button class="btn" data-close>إلغاء</button><button class="btn pri" id="ok">حفظ</button></div>');
      $('#ok', w.el).onclick = async () => { try { await run('set_password', { staff_id: s.id, password: $('#nw', w.el).value }); w.close(); toast('تغيرت كلمة المرور'); } catch (e) { } };
    };
  }
  Views.staff_bind = m => { $$('[data-t]', m).forEach(b => b.onclick = () => { ui.sfTab = b.dataset.t; render(); }); $$('[data-st]', m).forEach(r => r.onclick = () => staffDialog(st().staff.find(s => s.id === r.dataset.st))); const n = $('#newSt', m); if (n) n.onclick = () => staffDialog(); };
  Views.mine = () => {
    const p = ui.mineP || (ui.mineP = periodOf('month'));
    const r = commissions(p, me().branch_id).find(x => x.s.id === me().id) || { count: 0, net: 0, com: 0 };
    const list = K.salesIn(p).filter(s => s.salesperson_id === me().id).sort((a, b) => b.at < a.at ? -1 : 1).slice(0, 50);
    return K.head('مبيعاتي وعمولتي', esc(branchName(me().branch_id))) + periodChips(p, np => { ui.mineP = np; render(); }) +
      '<div class="grid g3" style="margin-top:12px"><div class="card kpi hero"><div class="l">عمولتي (' + me().commission_rate + '٪)</div><div class="v">' + sar(r.com) + '</div></div><div class="card kpi"><div class="l">مبيعاتي قبل الضريبة</div><div class="v">' + sar(r.net) + '</div></div><div class="card kpi"><div class="l">عدد الفواتير</div><div class="v num">' + r.count + '</div></div></div>' +
      '<div class="card" style="margin-top:14px"><h2>آخر فواتيري</h2>' + table(['الرقم', 'الوقت', 'الإجمالي'], list.map(s => tr(['<b class="num">' + esc(s.no) + '</b>', dt(s.at), sar(s.kind === 'invoice' ? s.total : -s.total)]))) + '</div>';
  };

  // ================= التقارير =================
  Views.reports = () => {
    const p = ui.rpP || (ui.rpP = periodOf('7d')); const bid = ui.rpB || '';
    const list = K.salesIn(p, bid); const inv = list.filter(s => s.kind === 'invoice');
    const ids = new Set(list.map(s => s.id)); const items = st().sale_items.filter(i => ids.has(i.sale_id));
    const sign = i => (st().sales.find(s => s.id === i.sale_id) || {}).kind === 'credit_note' ? -1 : 1;
    const byP = {}; items.forEach(i => { const k = i.name; byP[k] = byP[k] || { q: 0, v: 0, c: 0 }; byP[k].q += sign(i) * i.qty; byP[k].v += sign(i) * i.line_total; byP[k].c += sign(i) * i.qty * i.unit_cost; });
    const byCat = {}; items.forEach(i => { const c = prod(i.product_id).category || 'أخرى'; byCat[c] = r2((byCat[c] || 0) + sign(i) * i.line_total); });
    const byDay = {}; list.forEach(s => { const k = localDay(s.at); byDay[k] = r2((byDay[k] || 0) + (s.kind === 'invoice' ? +s.total : -s.total)); });
    const hours = {}; inv.forEach(s => { const h = new Date(s.at).getHours(); hours[h] = (hours[h] || 0) + 1; });
    const net = r2(list.reduce((a, s) => a + (s.kind === 'invoice' ? +s.subtotal : -s.subtotal), 0));
    const cogs = r2(items.reduce((a, i) => a + sign(i) * i.qty * i.unit_cost, 0));
    const pRows = Object.entries(byP).sort((a, b) => b[1].v - a[1].v);
    return K.head('التقارير', '', exportBtn('التقارير')) + periodChips(p, np => { ui.rpP = np; render(); }) + '<div class="row" style="margin:10px 0">' + (visibleBranches().length > 1 ? branchSelect('rpB', bid, true) : '') + '</div>' +
      '<div class="grid g4"><div class="card kpi hero"><div class="l">صافي المبيعات قبل الضريبة</div><div class="v">' + sar(net) + '</div></div><div class="card kpi"><div class="l">تكلفة البضاعة</div><div class="v">' + sar(cogs) + '</div></div><div class="card kpi"><div class="l">مجمل الربح</div><div class="v">' + sar(net - cogs) + '</div><div class="small mute">هامش ' + (net ? ((net - cogs) / net * 100).toFixed(1) : 0) + '٪</div></div><div class="card kpi"><div class="l">المرتجعات</div><div class="v">' + sar(list.filter(s => s.kind !== 'invoice').reduce((a, s) => a + +s.total, 0)) + '</div></div></div>' +
      '<div class="grid g2" style="margin-top:14px"><div class="card"><h2>حسب اليوم</h2><div style="margin-top:10px">' + bars(Object.entries(byDay).sort().map(([k, v]) => [K.dshort(k + 'T12:00'), v])) + '</div></div>' +
      '<div class="card"><h2>حسب الفئة</h2><div style="margin-top:10px">' + bars(Object.entries(byCat).sort((a, b) => b[1] - a[1]), 'g') + '</div></div>' +
      '<div class="card"><h2>حسب الفرع</h2><div style="margin-top:10px">' + bars(visibleBranches().filter(b => !bid || b.id === bid).map(b => [b.name, K.netSales(list.filter(s => s.branch_id === b.id))]).sort((a, b) => b[1] - a[1])) + '</div></div>' +
      '<div class="card"><h2>أوقات الذروة (عدد الفواتير)</h2><div style="margin-top:10px">' + bars(Object.entries(hours).sort((a, b) => a[0] - b[0]).map(([h, c]) => [h + ':00', c, c]), 'g') + '</div></div></div>' +
      '<div class="card" style="margin-top:14px"><h2>الأصناف</h2>' + table(['الصنف', 'الكمية', 'المبيعات', 'التكلفة', 'الربح'], pRows.map(([k, v]) => tr([esc(k), '<span class="num">' + qtyf(v.q) + '</span>', '<span class="num">' + money(v.v) + '</span>', '<span class="num">' + money(v.c) + '</span>', '<span class="num">' + money(v.v / 1.15 - v.c) + '</span>'], '', ['الصنف', 'الكمية', 'المبيعات', 'التكلفة', 'الربح'])), { stack: true }) + '</div>';
  };
  Views.reports_bind = m => { const b = $('#rpB', m); if (b) b.onchange = () => { ui.rpB = b.value; render(); }; };

  // ================= المحاسبة =================
  Views.accounting = () => {
    const p = ui.acP || (ui.acP = periodOf('month')); const tab = ui.acTab || 'tb';
    let ents, lines, allLines, linesOf, note = '';
    if (API.live) {
      // الأرصدة محسوبة في قاعدة البيانات من كل القيود
      const z = API.lazy('accounting', [p.from, p.to], render); const bal = z.data ? z.data.balances : [];
      note = z.loading ? '<div class="empty">جاري التحميل…</div>' : z.error ? '<div class="empty bad">' + esc(z.error) + '</div>' : '';
      ents = z.data ? z.data.entries.slice().reverse() : [];
      lines = bal.map(b => ({ account_code: b.account_code, debit: b.debit, credit: b.credit }));
      allLines = bal.map(b => ({ account_code: b.account_code, debit: b.cum_debit, credit: b.cum_credit }));
      linesOf = e => e.journal_lines;
    } else {
      ents = st().journal_entries.filter(e => e.date >= p.from && e.date <= p.to);
      const eids = new Set(ents.map(e => e.id)); const upto = new Set(st().journal_entries.filter(e => e.date <= p.to).map(e => e.id));
      lines = st().journal_lines.filter(l => eids.has(l.entry_id));
      allLines = st().journal_lines.filter(l => upto.has(l.entry_id));
      linesOf = e => st().journal_lines.filter(l => l.entry_id === e.id);
    }
    const acc = code => st().accounts.find(a => a.code === code) || { name: code };
    const sum = (ls, code) => { let d = 0, c = 0; ls.forEach(l => { if (l.account_code === code) { d += +l.debit; c += +l.credit; } }); return [r2(d), r2(c)]; };
    let body = '';
    if (tab === 'tb') {
      const rows = st().accounts.filter(a => a.parent_code).map(a => { const [d, c] = sum(allLines, a.code); return [a, d, c]; }).filter(r => r[1] || r[2]);
      const td = r2(rows.reduce((x, r) => x + r[1], 0)), tc = r2(rows.reduce((x, r) => x + r[2], 0));
      body = '<p class="mute small">الأرصدة التراكمية حتى ' + esc(p.to) + '</p>' + table(['الحساب', 'مدين', 'دائن', 'الرصيد'], rows.map(([a, d, c]) => tr(['<span class="num small mute">' + a.code + '</span> ' + esc(a.name), '<span class="num">' + money(d) + '</span>', '<span class="num">' + money(c) + '</span>', '<b class="num">' + money(Math.abs(d - c)) + '</b> <span class="small mute">' + (d >= c ? 'مدين' : 'دائن') + '</span>'])), { foot: '<tfoot><tr><td>الإجمالي ' + (Math.abs(td - tc) < 0.01 ? '<span class="tag ok">متوازن</span>' : '<span class="tag bad">غير متوازن</span>') + '</td><td class="num">' + money(td) + '</td><td class="num">' + money(tc) + '</td><td></td></tr></tfoot>' });
    } else if (tab === 'pl') {
      const bal = code => { const [d, c] = sum(lines, code); return r2(c - d); };
      const rev = bal('4100'), ret = -bal('4200'), cogs = -bal('5100'); const exps = st().accounts.filter(a => a.parent_code === '5300').map(a => [a.name, -bal(a.code)]).filter(x => x[1]); const diff = -bal('5400');
      const gross = r2(rev - ret - cogs); const opex = r2(exps.reduce((a, x) => a + x[1], 0) + diff);
      const R = (l, v, b) => tr([b ? '<b>' + l + '</b>' : l, (b ? '<b>' : '') + '<span class="num">' + money(v) + '</span>' + (b ? '</b>' : '')]);
      body = table(['البند', 'المبلغ'], [R('المبيعات', rev), R('مردودات المبيعات', -ret), R('صافي المبيعات', rev - ret, 1), R('تكلفة البضاعة المباعة', -cogs), R('مجمل الربح', gross, 1)].concat(exps.map(x => R(x[0], -x[1]))).concat([R('فروقات الصناديق', -diff), R('صافي الربح', gross - opex, 1)]));
    } else if (tab === 'vat') {
      const [od, oc] = sum(lines, '2200'), [id, ic] = sum(lines, '1300'); const out = r2(oc - od), inp = r2(id - ic);
      body = '<div class="grid g3"><div class="card kpi"><div class="l">ضريبة المخرجات (المبيعات)</div><div class="v">' + sar(out) + '</div></div><div class="card kpi"><div class="l">ضريبة المدخلات (المشتريات والمصروفات)</div><div class="v">' + sar(inp) + '</div></div><div class="card kpi hero"><div class="l">' + (out >= inp ? 'المستحق للهيئة' : 'رصيد مسترد') + '</div><div class="v">' + sar(Math.abs(out - inp)) + '</div></div></div><p class="mute small">للفترة من ' + esc(p.from) + ' إلى ' + esc(p.to) + '. هذا ملخص مساعد، والإقرار نفسه يرفعه المحاسب في بوابة الهيئة.</p>';
    } else if (tab === 'je') {
      const list = ents.slice().reverse().slice(0, 150);
      body = list.map(e => { const ls = linesOf(e); return '<details class="card" style="margin-bottom:8px;padding:10px 14px"><summary class="row between" style="cursor:pointer"><span><b class="num">' + esc(e.no) + '</b> · ' + esc(e.memo || '') + '</span><span class="small mute">' + esc(e.date) + ' · ' + esc(e.branch_id ? branchName(e.branch_id) : 'الإدارة') + '</span></summary>' + table(['الحساب', 'مدين', 'دائن'], ls.map(l => tr([esc(l.account_code + ' ' + acc(l.account_code).name), l.debit ? '<span class="num">' + money(l.debit) + '</span>' : '', l.credit ? '<span class="num">' + money(l.credit) + '</span>' : '']))) + '</details>'; }).join('') || '<div class="empty">ما فيه قيود</div>';
    } else {
      const T = { asset: 'أصول', liability: 'التزامات', equity: 'حقوق ملكية', revenue: 'إيرادات', expense: 'مصروفات' };
      body = table(['الرمز', 'الحساب', 'النوع'], st().accounts.map(a => tr(['<span class="num">' + a.code + '</span>', (a.parent_code ? '' : '<b>') + esc(a.name) + (a.parent_code ? '' : '</b>'), T[a.type]])));
    }
    if (note && tab !== 'coa') body = note;
    const TABS = [['tb', 'ميزان المراجعة'], ['pl', 'قائمة الدخل'], ['vat', 'ملخص الضريبة'], ['je', 'القيود اليومية'], ['coa', 'دليل الحسابات']];
    return K.head('المحاسبة', '', exportBtn('المحاسبة')) + periodChips(p, np => { ui.acP = np; render(); }) + '<div class="tabs" style="margin-top:10px">' + TABS.map(([k, l]) => '<button data-t="' + k + '" class="' + (tab === k ? 'on' : '') + '">' + l + '</button>').join('') + '</div><div class="card">' + body + '</div>';
  };
  Views.accounting_bind = m => $$('[data-t]', m).forEach(b => b.onclick = () => { ui.acTab = b.dataset.t; render(); });

  // ================= الإعدادات =================
  Views.settings = () => {
    const s = st().settings; const tab = ui.seTab || 'co';
    let body;
    if (tab === 'co') {
      const F = [['company_name', 'اسم المنشأة'], ['company_name_en', 'الاسم بالإنجليزي'], ['vat_number', 'الرقم الضريبي (15 رقم)'], ['cr_number', 'السجل التجاري'], ['address', 'العنوان'], ['phone', 'الجوال'], ['street', 'الشارع (العنوان الوطني)'], ['building_no', 'رقم المبنى (٤ أرقام)'], ['district', 'الحي'], ['city', 'المدينة'], ['postal_code', 'الرمز البريدي (٥ أرقام)'], ['cashier_max_discount_pct', 'أقصى خصم للكاشير ٪']];
      body = '<form id="sf" class="grid g2">' + F.map(([k, l]) => '<label class="f">' + l + '<input name="' + k + '" value="' + esc(s[k]) + '"></label>').join('') + '<label class="row"><input type="checkbox" name="allow_negative_stock"' + (s.allow_negative_stock ? ' checked' : '') + '> السماح بالبيع بالسالب</label><div class="row end" style="grid-column:1/-1"><button class="btn pri">حفظ</button></div></form><p class="small warn">الرقم الضريبي والسجل الحاليين أرقام عينة، تتغير ببياناتك قبل التشغيل.</p>';
    } else if (tab === 'br') {
      body = table(['الرمز', 'الفرع', 'المدينة', 'العنوان', 'المستودع'], st().branches.map(b => tr(['<span class="num">' + esc(b.code) + '</span>', esc(b.name), esc(b.city), esc(b.address || ''), esc((st().warehouses.find(w => w.branch_id === b.id) || {}).name || '')], 'class="click" data-br="' + b.id + '"'))) + '<div class="row" style="margin-top:10px"><button class="btn" id="newBr">فرع جديد</button></div><p class="small mute">كل فرع له مستودع خاص يتسوى معه، وفيه مستودع رئيسي للكل.</p>';
    } else if (tab === 'pr') {
      body = '<div class="row between" style="margin-bottom:8px"><input id="prQ" placeholder="ابحث في الأصناف" style="max-width:320px"><button class="btn pri" id="newPr">صنف جديد</button></div>' + table(['الرمز', 'الباركود', 'الصنف', 'الفئة', 'الوحدة', 'التكلفة', 'سعر البيع'], st().products.map(p => tr(['<span class="num small">' + esc(p.sku) + '</span>', '<span class="num small">' + esc(p.barcode || '') + '</span>', '<span class="row" style="flex-wrap:nowrap">' + swatch(p, '', 'width:30px;height:30px;border-radius:6px;flex:none') + '<span>' + esc(p.name) + (p.active ? '' : ' <span class="tag">مخفي</span>') + '</span></span>', esc(p.category), esc(p.unit), '<span class="num">' + money(p.cost) + '</span>', '<b class="num">' + money(p.price) + '</b>'], 'class="click" data-pr="' + p.id + '"')));
    } else if (tab === 'pay') {
      body = payBody();
    } else if (tab === 'inv') {
      body = receiptBody();
    } else if (API.live) {
      body = zatcaBody();
    } else {
      const n = st().sales.length;
      body = '<div class="stack"><div class="row"><span class="tag warn">غير مربوط</span><b>الربط مع منصة فاتورة (المرحلة الثانية)</b></div><p>النظام جاهز من الآن بالحقول اللي تحتاجها الهيئة: معرّف UUID لكل فاتورة، عدّاد الفواتير ICV لكل فرع، تسلسل الـ Hash بين الفواتير، ورمز QR للمرحلة الأولى. عدد المستندات المحفوظة: <b class="num">' + n + '</b>.</p>' +
        '<ol><li>تسجيل كل كاشير كجهاز في بوابة فاتورة وأخذ رمز التفعيل (OTP) — خطوة منك من بوابة الهيئة.</li><li>إصدار شهادة الامتثال (CSID) والتشفير لكل جهاز.</li><li>تحويل الفاتورة لصيغة XML (UBL 2.1) وتوقيعها رقمياً.</li><li>رفع الفواتير المبسطة للهيئة خلال ٢٤ ساعة، والضريبية فورياً.</li></ol><p class="mute small">إلى أن يتم الربط، استمر على رواء للفواتير الرسمية.</p></div>';
    }
    const TABS = [['co', 'المنشأة'], ['br', 'الفروع'], ['pr', 'الأصناف والأسعار'], ['pay', 'طرق الدفع'], ['inv', 'الفاتورة والكاشير'], ['zatca', 'هيئة الزكاة']];
    return K.head('الإعدادات') + '<div class="tabs">' + TABS.map(([k, l]) => '<button data-t="' + k + '" class="' + (tab === k ? 'on' : '') + '">' + l + '</button>').join('') + '</div><div class="card">' + body + '</div>';
  };
  // ---------- الربط مع هيئة الزكاة ----------
  const ENV = { sandbox: 'بيئة المطورين', simulation: 'بيئة المحاكاة', production: 'الفعلية' };
  const ZST = { signed: '<span class="tag warn">بانتظار الإرسال</span>', reported: '<span class="tag ok">وصلت للهيئة</span>', warning: '<span class="tag warn">وصلت مع تنبيه</span>', rejected: '<span class="tag bad">مرفوضة</span>' };
  function zatcaBody() {
    const dev = id => st().zatca_devices.find(d => d.branch_id === id && d.status === 'active');
    const z = API.lazy('zatca', [], render); const d = z.data;
    const H = ['الفرع', 'البيئة', 'الشهادة تنتهي', ''];
    return '<div class="stack"><p class="mute" style="margin:0">كل فرع يتسجل كجهاز برمز OTP من بوابة فاتورة، وبعدها تتوقع كل فاتورة وترسل تلقائياً. بيئات التجربة ما تغير الفاتورة المطبوعة ولا تغني عن رواء.</p>' +
      table(H, st().branches.map(b => { const v = dev(b.id); return tr([esc(b.name), v ? '<span class="tag ' + (v.env === 'production' ? 'ok' : 'warn') + '">' + ENV[v.env] + '</span>' : '<span class="tag bad">غير مربوط</span>', v && v.cert_expires_at ? dt(v.cert_expires_at) : '—', '<button class="btn sm" data-onb="' + b.id + '">' + (v ? 'تجديد أو تغيير' : 'ربط الفرع') + '</button>'], '', H); }), { stack: true }) +
      '<div class="row between"><h2>الفواتير المرسلة</h2><button class="btn sm" id="zfl">إرسال المتأخر الآن</button></div>' +
      (z.loading ? '<div class="empty">جاري التحميل…</div>' : z.error ? '<div class="empty bad">' + esc(z.error) + '</div>' : '<div>الموقّعة <b class="num">' + d.total + '</b> · بانتظار الإرسال <b class="num">' + d.waiting + '</b> · مرفوضة <b class="num ' + (d.rejected ? 'bad' : '') + '">' + d.rejected + '</b></div>' +
        table(['الفاتورة', 'الفرع', 'البيئة', 'الحالة', 'ملاحظة الهيئة'], d.docs.map(x => tr(['<b class="num">' + esc((x.sales || {}).no) + '</b>', esc(branchName(x.zatca_devices.branch_id)), ENV[x.zatca_devices.env], ZST[x.status], '<span class="small" dir="auto">' + esc(x.last_error || '') + '</span>'], '', ['الفاتورة', 'الفرع', 'البيئة', 'الحالة', 'ملاحظة الهيئة'])), { stack: true, empty: 'ما فيه فواتير مرسلة' })) + '</div>';
  }
  function onboardDialog(bid) {
    const d = modal('<h2>ربط ' + esc(branchName(bid)) + ' مع هيئة الزكاة</h2><label class="f">البيئة<select id="ze"><option value="simulation">بيئة المحاكاة (OTP من بوابة المحاكاة)</option><option value="production">الفعلية (OTP من بوابة فاتورة)</option></select></label><label class="f">رمز OTP (٦ أرقام، صالح ساعة)<input id="zo" inputmode="numeric" maxlength="6" autocomplete="off"></label><div id="zw"></div><div class="row end"><button class="btn" data-close>إلغاء</button><button class="btn pri" id="ok">ربط</button></div>');
    const w = () => { $('#zw', d.el).innerHTML = $('#ze', d.el).value === 'production' ? '<p class="small bad">بعد الربط الفعلي كل فاتورة من هذا الفرع توصل للهيئة رسمياً، وما ترجع لبيئة التجربة. لا تصدر نفس البيع من رواء.</p><label class="row"><input type="checkbox" id="zc"> بيانات المنشأة صحيحة، والبيانات التجريبية انمسحت</label>' : ''; };
    $('#ze', d.el).onchange = w; w();
    $('#ok', d.el).onclick = async () => {
      const env = $('#ze', d.el).value; if (env === 'production' && !$('#zc', d.el).checked) return toast('أكّد صحة البيانات أولاً', true);
      toast('جاري التسجيل واختبارات المطابقة…');
      try { await run('zatca_onboard', { branch_id: bid, env, otp: $('#zo', d.el).value.trim() }); d.close(); toast('تم ربط الفرع'); render(); } catch (e) { }
    };
  }
  function payBody() {
    const K_ = { cash: 'نقد', card: 'بطاقة على جهاز الشبكة', wallet: 'محفظة إلكترونية', transfer: 'تحويل', installment: 'تقسيط' };
    return '<p class="mute" style="margin-top:0">الطرق المفعّلة تظهر للكاشير بهذا الترتيب. النظام يسجل الطريقة والمبلغ، والخصم نفسه يتم من جهاز الشبكة أو تطبيق المزود.</p>' + payMethods(true).map(x => '<label class="sw-row"><span class="row">' + icon({ cash: 'cash', card: 'card', wallet: 'wallet', transfer: 'bank', installment: 'split' }[x.kind]) + '<span><b>' + esc(x.name) + '</b><br><span class="small mute">' + K_[x.kind] + '، يتقيد في حساب ' + esc((st().accounts.find(a => a.code === x.account_code) || {}).name || x.account_code) + '</span></span></span><input type="checkbox" role="switch" data-pm="' + x.code + '"' + (x.active ? ' checked' : '') + (x.code === 'cash' ? ' disabled' : '') + '></label>').join('');
  }
  function bindPay(m) { $$('[data-pm]', m).forEach(c => c.onchange = async () => { try { await run('save_method', c.dataset.pm, { active: c.checked }); toast(payName(c.dataset.pm) + (c.checked ? ' ظهرت للكاشير' : ' انخفت من الكاشير')); } catch (e) { c.checked = !c.checked; } }); }
  const OPTS = [['logo', 'الشعار أعلى الفاتورة'], ['showSales', 'اسم البائع'], ['barcode', 'باركود رقم الفاتورة للمرتجع'], ['autoprint', 'طباعة تلقائية بعد كل بيع'], ['requireSales', 'البائع إلزامي قبل الدفع'], ['requireRef', 'رقم العملية إلزامي للبطاقات والتحويل'], ['sound', 'صوت عند إضافة صنف']];
  const sampleSale = () => { const l = st().sales.filter(x => x.kind === 'invoice'); if (l.length) return l[l.length - 1]; const P = st().products.filter(p => p.active).slice(0, 2); const its = P.map((p, i) => { const q = p.unit === 'متر' ? 2.5 : 1, t = r2(q * p.price), v = r2(t * 15 / 115); return { product_id: p.id, name: p.name, qty: q, unit_price: p.price, line_total: t, vat: v, net: r2(t - v), discount: 0 }; }); const T = r2(its.reduce((a, i) => a + i.line_total, 0)), V = r2(its.reduce((a, i) => a + i.vat, 0)); return { id: 'x', no: st().branches[0].code + '-000001', kind: 'invoice', at: new Date().toISOString(), branch_id: st().branches[0].id, cashier_id: me().id, salesperson_id: me().id, total: T, vat: V, subtotal: r2(T - V), change_due: 0, qr: 'AQ==', _items: its, _pays: [{ method: 'mada', amount: T }] }; };
  function receiptBody() {
    const o = opt(), s = st().settings;
    return '<div class="grid g2" style="align-items:start"><form id="of" class="stack"><label class="f">مقاس الطباعة<select name="paper"><option value="80"' + (o.paper === '80' ? ' selected' : '') + '>حراري 80 مم</option><option value="58"' + (o.paper === '58' ? ' selected' : '') + '>حراري 58 مم</option><option value="a4"' + (o.paper === 'a4' ? ' selected' : '') + '>ورق A4</option></select></label><div>' + OPTS.map(([k, l]) => '<label class="sw-row"><span>' + l + '</span><input type="checkbox" role="switch" name="' + k + '"' + (o[k] ? ' checked' : '') + '></label>').join('') + '</div><label class="f">نص أسفل الفاتورة (سياسة الاستبدال والشكر)<textarea name="footer" rows="3">' + esc(s.invoice_footer || '') + '</textarea></label><div class="row"><button class="btn pri">حفظ</button><button class="btn" type="button" id="tp">طباعة تجربة</button></div></form><div style="background:var(--sand);border-radius:12px;padding:18px;overflow-x:auto" id="pv"></div></div>';
  }
  function bindReceipt(m) {
    const f = $('#of', m), ex = sampleSale(); const read = () => { const v = { paper: f.paper.value }; OPTS.forEach(([k]) => v[k] = f[k].checked); return v; };
    const draw = () => { const s = st().settings, a = s.options, b = s.invoice_footer; s.options = read(); s.invoice_footer = f.footer.value; const sz = s.options.paper; $('#pv', m).innerHTML = K.receiptHTML(ex, sz); if (sz === 'a4') $('#pv .rcp', m).style.zoom = 0.5; K.paint($('#pv', m), ex); s.options = a; s.invoice_footer = b; };
    f.oninput = draw; draw(); $('#tp', m).onclick = () => K.printReceipt(ex, f.paper.value);
    f.onsubmit = async e => { e.preventDefault(); try { await run('save_settings', { options: read(), invoice_footer: f.footer.value.trim() }); toast('انحفظت إعدادات الفاتورة'); } catch (x) { } };
  }
  // تصغير الصورة قبل الرفع: ٤٨٠ بكسل تكفي للكاشير
  const shrink = file => new Promise((ok, no) => { const i = new Image(); i.onload = () => { const k = Math.min(1, 480 / Math.max(i.width, i.height)); const c = document.createElement('canvas'); c.width = Math.round(i.width * k); c.height = Math.round(i.height * k); const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(i, 0, 0, c.width, c.height); URL.revokeObjectURL(i.src); c.toBlob(b => b ? ok(b) : no(new Error('x')), 'image/jpeg', 0.82); }; i.onerror = () => no(new Error('x')); i.src = URL.createObjectURL(file); });
  function productDialog(p) {
    p = p || { unit: 'قطعة', category: 'أطقم صلاة', active: true };
    const cats = ['أقمشة', 'أطقم صلاة', 'سجاد', 'بوكسات هدايا', 'إكسسوارات'];
    const d = modal('<h2>' + (p.id ? 'تعديل صنف' : 'صنف جديد') + '</h2><label class="f">الاسم<input id="pn" value="' + esc(p.name || '') + '"></label><div class="grid g2"><label class="f">الرمز (SKU)<input id="ps" value="' + esc(p.sku || '') + '"></label><label class="f">الباركود<input id="pb" inputmode="numeric" value="' + esc(p.barcode || '') + '"></label><label class="f">الفئة<select id="pc">' + cats.map(c => '<option' + (c === p.category ? ' selected' : '') + '>' + esc(c) + '</option>').join('') + '</select></label><label class="f">الوحدة<select id="pu">' + ['متر', 'قطعة', 'طقم', 'كرتون'].map(u => '<option' + (u === p.unit ? ' selected' : '') + '>' + u + '</option>').join('') + '</select></label><label class="f">التكلفة قبل الضريبة<input id="pt" inputmode="decimal" value="' + (p.cost || '') + '"></label><label class="f">سعر البيع شامل الضريبة<input id="pp" inputmode="decimal" value="' + (p.price || '') + '"></label></div><div class="row"><span id="pi">' + swatch(p, '', 'width:84px;height:64px;border-radius:10px') + '</span><label class="btn sm" style="position:relative">اختيار صورة<input type="file" id="pf" accept="image/*" style="position:absolute;inset:0;opacity:0;cursor:pointer;min-height:0"></label><button class="btn sm ghost danger" type="button" id="px">إزالة الصورة</button></div><label class="row"><input type="checkbox" id="pa"' + (p.active ? ' checked' : '') + '> يظهر في نقطة البيع</label><div class="row end"><button class="btn" data-close>إلغاء</button><button class="btn pri" id="ok">حفظ</button></div>');
    let img = p.image_url || null; const show = () => { $('#pi', d.el).innerHTML = swatch(Object.assign({}, p, { image_url: img }), '', 'width:84px;height:64px;border-radius:10px'); };
    $('#px', d.el).onclick = () => { img = null; show(); };
    $('#pf', d.el).onchange = async e => { const f = e.target.files[0]; if (!f) return; try { toast('جاري رفع الصورة…'); img = await API.uploadImage(await shrink(f)); show(); toast('ارتفعت الصورة، اضغط حفظ'); } catch (x) { toast(x.userMessage || 'تعذر رفع الصورة', true); } };
    $('#ok', d.el).onclick = async () => { if (!$('#pn', d.el).value.trim() || !(+$('#pp', d.el).value > 0)) return toast('اكتب الاسم والسعر', true); try { await run('save_row', 'products', { id: p.id, name: $('#pn', d.el).value.trim(), sku: $('#ps', d.el).value.trim() || ('SKU-' + Date.now().toString().slice(-6)), barcode: $('#pb', d.el).value.trim() || null, category: $('#pc', d.el).value, unit: $('#pu', d.el).value, cost: +$('#pt', d.el).value || 0, price: +$('#pp', d.el).value, image_url: img, active: $('#pa', d.el).checked }); d.close(); render(); } catch (e) { } };
  }
  function branchDialog(b) {
    b = b || {};
    const d = modal('<h2>' + (b.id ? 'تعديل فرع' : 'فرع جديد') + '</h2><div class="grid g2"><label class="f">الرمز (إنجليزي، يظهر في رقم الفاتورة)<input id="bc" value="' + esc(b.code || '') + '"></label><label class="f">الاسم<input id="bn" value="' + esc(b.name || '') + '"></label><label class="f">المدينة<input id="bt" value="' + esc(b.city || 'الرياض') + '"></label><label class="f">العنوان<input id="ba" value="' + esc(b.address || '') + '"></label></div><div class="row end"><button class="btn" data-close>إلغاء</button><button class="btn pri" id="ok">حفظ</button></div>');
    $('#ok', d.el).onclick = async () => { const code = $('#bc', d.el).value.trim().toUpperCase(); if (!/^[A-Z0-9]{2,6}$/.test(code) || !$('#bn', d.el).value.trim()) return toast('الرمز من ٢ إلى ٦ حروف إنجليزية أو أرقام، والاسم مطلوب', true); try { const nb = await run('save_row', 'branches', { id: b.id, code, name: $('#bn', d.el).value.trim(), city: $('#bt', d.el).value.trim(), address: $('#ba', d.el).value.trim() }); if (!b.id) await run('save_row', 'warehouses', { code: 'WH-' + code, name: 'مستودع ' + nb.name, branch_id: nb.id }); d.close(); render(); } catch (e) { } };
  }
  Views.settings_bind = m => {
    $$('[data-t]', m).forEach(b => b.onclick = () => { ui.seTab = b.dataset.t; render(); });
    const f = $('#sf', m); if (f) f.onsubmit = async e => { e.preventDefault(); const v = {}; new FormData(f).forEach((x, k) => v[k] = x); v.allow_negative_stock = !!f.allow_negative_stock.checked; v.cashier_max_discount_pct = +v.cashier_max_discount_pct || 0; try { await run('save_settings', v); toast('انحفظت الإعدادات'); } catch (x) { } };
    $$('[data-pr]', m).forEach(r => r.onclick = () => productDialog(prod(r.dataset.pr)));
    $$('[data-br]', m).forEach(r => r.onclick = () => branchDialog(st().branches.find(b => b.id === r.dataset.br)));
    $$('[data-onb]', m).forEach(b => b.onclick = () => onboardDialog(b.dataset.onb));
    const zf = $('#zfl', m); if (zf) zf.onclick = async () => { try { const r = await run('zatca_flush'); toast('انرسل ' + r.reported + (r.failed ? ' · تعذر ' + r.failed : '')); render(); } catch (e) { } };
    const np = $('#newPr', m); if (np) np.onclick = () => productDialog();
    const nb = $('#newBr', m); if (nb) nb.onclick = () => branchDialog();
    if (ui.seTab === 'inv') bindReceipt(m); if (ui.seTab === 'pay') bindPay(m);
    const pq = $('#prQ', m); if (pq) pq.oninput = () => { const q = pq.value.trim(); $$('[data-pr]', m).forEach(x => x.hidden = q && !x.textContent.includes(q)); };
  };
})();
