// الشاشات: المخزون، التحويلات، المشتريات، الموظفون والعمولات، التقارير، المحاسبة، الإعدادات
(function () {
  'use strict';
  const { $, $$, esc, r2, money, sar, qtyf, dt, localDay, PAY, ROLE, App, st, me, isGlobal, can, branchName, whName, staffName, prod, visibleBranches, seesBranch, visibleWarehouses, inPeriod, periodOf, periodChips, branchSelect, toast, modal, run, icon, opt, payName, payMethods, swatch, exportBtn, bars, table, tr, render, Views } = K;
  const ui = App.ui;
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

  // ================= التحويلات =================
  Views.transfers = () => {
    const mine = visibleWarehouses().map(w => w.id);
    const list = st().transfers.filter(t => mine.includes(t.from_warehouse_id) || mine.includes(t.to_warehouse_id)).slice().reverse();
    const H = ['الرقم', 'من', 'إلى', 'الأصناف', 'الإرسال', 'الحالة', ''];
    return K.head('تحويل مخزون', 'يخرج المخزون عند الإرسال ويدخل عند الاستلام', writableWh().length ? '<button class="btn pri" id="newTr">تحويل جديد</button>' : '') +
      reqCard(mine) + '<div class="card">' + table(H, list.map(t => { const its = st().transfer_items.filter(i => i.transfer_id === t.id); const canRecv = t.status === 'sent' && writableWh().some(w => w.id === t.to_warehouse_id); return tr(['<b class="num">' + esc(t.no) + '</b>', esc(whName(t.from_warehouse_id)), esc(whName(t.to_warehouse_id)), (its.length ? '<details class="tri"><summary><b>' + (its.length === 1 ? 'صنف واحد' : its.length === 2 ? 'صنفين' : '<span class="num">' + its.length + '</span> ' + (its.length < 11 ? 'أصناف' : 'صنف')) + '</b><span class="mute small">، <span class="num">' + qtyf(its.reduce((a, i) => a + +i.qty, 0)) + '</span> قطعة ومتر</span></summary>' + its.map(i => '<div><span>' + esc(prod(i.product_id).name) + '</span><span class="num">' + qtyf(i.qty) + '</span></div>').join('') + '</details>' : '—'), dt(t.sent_at), t.status === 'sent' ? '<span class="tag warn">بالطريق</span>' : '<span class="tag ok">مستلم</span>', canRecv ? '<button class="btn sm pri" data-rcv="' + t.id + '">استلام</button>' : ''], '', H); }), { stack: true, empty: 'ما فيه تحويلات' }) + '</div>';
  };
  // طلبات التحويل: الوارد لمستودعاتي (أرسل أو اعتذر) وطلباتي للفروع الثانية
  function reqCard(mine) {
    const L = (st().transfer_requests || []).filter(r => mine.includes(r.from_warehouse_id) || mine.includes(r.to_warehouse_id)).slice().reverse();
    if (!L.length) return '';
    const inc = L.filter(r => r.status === 'open' && mine.includes(r.from_warehouse_id)), rest = L.filter(r => !inc.includes(r)).slice(0, 12), sendable = writableWh().map(w => w.id);
    const row = (r, act) => { const p = prod(r.product_id) || {}; return '<div class="tqr"><div class="row" style="gap:10px">' + K.swatch(p, '', 'width:40px;height:40px;border-radius:9px') + '<span><b>' + esc(whName(r.to_warehouse_id)) + '</b> يطلب من <b>' + esc(whName(r.from_warehouse_id)) + '</b> <b class="num">' + K.qtyf(r.qty) + '</b> × ' + esc(p.name || '') + '<small class="mute">' + esc(staffName(r.requested_by) || '') + ' · ' + K.dt(r.at) + (r.note ? ' · ' + esc(r.note) : '') + '</small></span></div>' + (act && sendable.includes(r.from_warehouse_id) ? '<div class="row" style="gap:6px"><input data-q="' + r.id + '" inputmode="decimal" dir="ltr" value="' + K.qtyf(r.qty) + '" aria-label="الكمية"><button class="btn sm pri" data-snd="' + r.id + '">إرسال</button><button class="btn sm ghost" data-rej="' + r.id + '">اعتذار</button></div>' : K.reqState ? K.reqState(r) : '') + '</div>'; };
    return '<div class="card tqc"><h3 style="margin-top:0">طلبات التحويل' + (inc.length ? ' <span class="tag warn">' + inc.length + ' تنتظر ردك</span>' : '') + '</h3>' + inc.map(r => row(r, true)).join('') + (rest.length ? '<details' + (inc.length ? '' : ' open') + '><summary class="mute small">آخر الطلبات</summary>' + rest.map(r => row(r, false)).join('') + '</details>' : '') + '</div>';
  }
  Views.transfers_bind = m => {
    $$('[data-snd]', m).forEach(b => b.onclick = () => K.answerTreq(b.dataset.snd, 'send', +String($('[data-q="' + b.dataset.snd + '"]', m).value).replace(',', '.')));
    $$('[data-rej]', m).forEach(b => b.onclick = () => { const d = modal('<h2>اعتذار عن الطلب</h2><label class="f">السبب (يوصل للفرع)<input id="rr"></label><div class="row end"><button class="btn" data-close>رجوع</button><button class="btn pri" id="ok">إرسال الاعتذار</button></div>'); $('#ok', d.el).onclick = () => { d.close(); K.answerTreq(b.dataset.rej, 'reject', null, $('#rr', d.el).value); }; });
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
    const L = st().purchases.filter(p => p.supplier_id === s.id && p.status !== 'void').map(p => [p.date, 'مشتريات ' + p.no + (p.supplier_invoice_no ? ' (' + p.supplier_invoice_no + ')' : ''), +p.total - +p.paid, 0, +p.total]).concat((st().supplier_payments || []).filter(p => p.supplier_id === s.id).map(p => [p.date, 'سداد ' + p.no + (p.reference ? ' (' + p.reference + ')' : ''), 0, +p.amount])).sort((a, b) => a[0] < b[0] ? -1 : 1);
    let bal = r2(+s.balance - L.reduce((a, x) => a + x[2] - x[3], 0)); const open0 = bal;
    const rows = (Math.abs(open0) > 0.004 ? [tr(['', 'رصيد سابق', '', '', '<b class="num">' + money(open0) + '</b>'])] : []).concat(L.map(x => { bal = r2(bal + x[2] - x[3]); return tr(['<span class="num">' + x[0] + '</span>', esc(x[1]) + (x[4] && !x[2] ? ' <span class="tag">مدفوعة نقداً أو بنك</span>' : ''), x[2] ? '<span class="num">' + money(x[2]) + '</span>' : '', x[3] ? '<span class="num">' + money(x[3]) + '</span>' : '', '<b class="num">' + money(bal) + '</b>']); }));
    const d = modal('<div class="row between"><h2>كشف حساب ' + esc(s.name) + '</h2><button class="btn sm ghost" data-close>إغلاق</button></div>' + table(['التاريخ', 'البيان', 'له', 'عليه', 'الرصيد'], rows, { empty: 'ما فيه حركة على هذا المورد' }) + '<div class="row"><button class="btn sm" id="sx">' + icon('down') + 'تصدير إكسل</button></div>', { wide: true, noFocus: true });
    $('#sx', d.el).onclick = () => { let b = open0; K.csv('كشف حساب ' + s.name, [['التاريخ', 'البيان', 'له', 'عليه', 'الرصيد']].concat(L.map(x => [x[0], x[1], x[2], x[3], b = r2(b + x[2] - x[3])]))); };
  }
  Object.assign(K, { supplierDialog, paySupplier, statement });

  // ================= الموظفون والعمولات =================
  // البائع على مبيعاته هو، ومدير الفرع على مبيعات الفرع كلها (ومنها مبيعاته، محسوبة مرة وحدة)
  // العمولات تنصرف كل 3 شهور: الفترة الافتراضية هي الربع الحالي
  function qNowP() {
    const t = K.today(), p = periodOf('q' + (Math.floor((+t.slice(5, 7) - 1) / 3) + 1) + '-' + t.slice(0, 4));
    if (API.ensure) API.ensure(p.from).then(x => { if (x) render(); }).catch(() => {});
    return p;
  }
  const qEnd = p => { const m = /^q([1-4])-(\d{4})$/.exec(p.key); if (!m) return null; const y = +m[2], e = new Date(y, +m[1] * 3, 0); return localDay(e); };
  const netOf = l => r2(l.reduce((a, x) => a + (x.kind === 'invoice' ? +x.subtotal : -x.subtotal), 0));
  function commissions(p, bid) {
    const sales = K.salesIn(p, bid);
    return st().staff.filter(s => s.role !== 'warehouse' && (K.SELL.includes(s.role) || +s.commission_rate > 0 || sales.some(x => x.salesperson_id === s.id))).filter(s => { const l = K.branchesOf(s); return sales.some(x => x.salesperson_id === s.id) || (s.active && (!l.length || l.some(b => seesBranch(b) && (!bid || b === bid)))); }).map(s => {
      const mine = sales.filter(x => x.salesperson_id === s.id), boss = s.role === 'branch_manager', net = netOf(mine), base = boss ? netOf(sales.filter(x => x.branch_id === s.branch_id)) : net;
      return { s, boss, count: mine.filter(x => x.kind === 'invoice').length, net, base, com: r2(base * (+s.commission_rate || 0) / 100) };
    }).sort((a, b) => b.boss - a.boss || b.net - a.net || a.s.full_name.localeCompare(b.s.full_name, 'ar'));
  }
  const branchesTxt = s => s.role === 'warehouse' ? (s.branch_id ? 'مستودع ' + branchName(s.branch_id) : 'المستودع الرئيسي') : K.branchesOf(s).map(branchName).join('، ') || 'كل الفروع';
  // كلمة مرور سهلة القراءة: كلمة وأربعة أرقام. تتولد في متصفح المالك ولا تنحفظ في أي مكان
  const WORDS = ['ward', 'noor', 'nakhla', 'qamar', 'sama', 'bahar', 'shams', 'rimal', 'ghaim', 'zahra', 'najma', 'jabal', 'waha', 'rabee', 'fajr', 'oud'];
  function easyPass() { const r = crypto.getRandomValues(new Uint32Array(2)); const w = WORDS[r[0] % WORDS.length]; return w + String(r[1] % 10 ** (8 - Math.min(4, w.length))).padStart(8 - Math.min(4, w.length), '0'); }
  const weakPass = p => /^(.)\1+$/.test(p) || '01234567890123456789'.includes(p) || '98765432109876543210'.includes(p);
  // فتح حسابات الدخول لأكثر من موظف مرة وحدة، وكلمات المرور ظاهرة للمالك
  const PWS = {}; // المقترحة تبقى نفسها لين تتحدث الصفحة
  const nAcc = n => n === 1 ? 'حساب واحد' : n === 2 ? 'حسابين' : n + (n > 10 ? ' حساب' : ' حسابات');
  function loginsDialog() {
    const l = st().staff.filter(s => s.active && !s.email && ['branch_manager', 'cashier', 'salesperson'].includes(s.role)).sort((a, b) => !!b.contact_email - !!a.contact_email || a.full_name.localeCompare(b.full_name, 'ar')); if (!l.length) return toast('كل الموظفين عندهم حسابات');
    const d = modal('<div class="row between"><h2>حسابات الدخول</h2><button class="btn sm ghost" data-close>إغلاق</button></div><p class="mute small" style="margin:0" id="lgT"><b>الإيميل وكلمة المرور ما يشتغلون إلا بعد ما تضغط زر «فتح» تحت.</b> كلمات المرور مقترحة، وتقدر تغيّرها (8 خانات أو أكثر). انسخها قبل ما تقفل.</p><div class="stack" style="max-height:58vh;overflow-y:auto">' + l.map(s => '<div class="lgr" data-l="' + s.id + '"><div class="row" style="gap:10px;flex-wrap:nowrap"><input type="checkbox" aria-label="إنشاء حساب ' + esc(s.full_name) + '"' + (s.contact_email ? ' checked' : '') + '>' + K.avatar(s) + '<span><b>' + esc(s.full_name) + '</b><br><span class="small mute">' + ROLE[s.role] + '، ' + esc(branchName(s.branch_id)) + '</span></span><span class="tag warn" style="margin-inline-start:auto">ما انفتح للحين</span></div><div class="grid g2"><label class="f">الإيميل<input data-e type="email" dir="ltr" autocomplete="off" value="' + esc(s.contact_email || '') + '"></label><label class="f">كلمة المرور<span class="pwin"><input data-p dir="ltr" autocomplete="off" spellcheck="false" placeholder="اكتب كلمة المرور" value="' + esc(PWS[s.id] || '') + '"><button type="button" class="btn sm ghost" data-gen title="اقتراح كلمة مرور">اقتراح</button></span></label></div><div class="small bad" data-x></div></div>').join('') + '</div><div class="row end"><button class="btn" id="cpA" hidden>نسخ الحسابات</button><button class="btn pri" id="ok"></button></div>', { wide: true, noFocus: true, sticky: true });
    const R = $$('[data-l]', d.el), done = []; const left = () => R.filter(r => !r.dataset.ok && $('input[type=checkbox]', r).checked), lab = () => { const n = left().length, b = $('#ok', d.el); b.textContent = n ? 'فتح ' + nAcc(n) : 'فتح الحسابات'; }; R.forEach(r => { const cb = $('input[type=checkbox]', r); $('[data-e]', r).oninput = e => { cb.checked = !!e.target.value.trim(); lab(); }; $('[data-p]', r).oninput = e => { PWS[r.dataset.l] = e.target.value; }; const g = $('[data-gen]', r); if (g) g.onclick = () => { const i = $('[data-p]', r); i.value = PWS[r.dataset.l] = easyPass(); i.focus(); }; cb.onchange = lab; }); lab();
    $('[data-close]', d.el).onclick = () => {
      const n = left().length; if (!n) return d.close();
      const w = modal('<h2>' + (n === 1 ? 'باقي حساب واحد ما انفتح' : 'باقي ' + nAcc(n) + ' ما انفتحت') + '</h2><p class="mute" style="margin:0">إذا قفلت الحين، ما يقدر أصحابها يدخلون البرنامج.</p><div class="row end"><button class="btn" id="lv">إغلاق بدون فتح</button><button class="btn pri" id="bk">رجوع</button></div>', { noFocus: true }); $('#lv', w.el).onclick = () => { w.close(); d.close(); }; $('#bk', w.el).onclick = w.close;
    };
    $('#cpA', d.el).onclick = async () => { const t = done.map(x => x.n + '\nالإيميل: ' + x.e + '\nكلمة المرور: ' + x.p).join('\n\n') + '\n\nرابط البرنامج: ' + location.origin + location.pathname; try { await navigator.clipboard.writeText(t); toast('انتسخت الحسابات'); } catch (e) { toast('ما قدر المتصفح ينسخ، انقلها يدوياً', true); } };
    $('#ok', d.el).onclick = async e => {
      const pick = R.filter(r => !r.dataset.ok && $('input[type=checkbox]', r).checked); if (!pick.length) return toast('اختر موظف واكتب إيميله', true); let bad = false;
      pick.forEach(r => { const em = $('[data-e]', r).value.trim(), p = $('[data-p]', r).value; const m = !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em) ? 'الإيميل غير صحيح' : p.length < 8 ? 'كلمة المرور 8 خانات أو أكثر' : weakPass(p) ? 'هذي أول كلمة يجربها أي أحد، غيّر فيها شي' : ''; $('[data-x]', r).textContent = m; if (m) bad = true; }); if (bad) return;
      const b = e.currentTarget; b.disabled = true; b.textContent = 'جاري الفتح…';
      for (const r of pick) { const s = l.find(x => x.id === r.dataset.l), em = $('[data-e]', r).value.trim().toLowerCase(), p = $('[data-p]', r).value; try { await run('create_login', { staff_id: s.id, email: em, password: p }); r.dataset.ok = 1; done.push({ n: s.full_name, e: em, p }); const tg = $('.tag', r); tg.className = 'tag ok'; tg.textContent = 'انفتح الحساب'; $$('input', r).forEach(i => { if (i.type === 'checkbox') i.disabled = true; else i.readOnly = true; }); } catch (x) { $('[data-x]', r).textContent = x.userMessage || x.message || 'ما انفتح الحساب، حاول مرة ثانية'; } }
      b.disabled = false; lab(); b.hidden = R.every(r => r.dataset.ok); $('#cpA', d.el).hidden = !done.length; if (done.length) toast('انفتح ' + nAcc(done.length)); render();
    };
  }
  // كل النسب في شاشة وحدة
  function ratesDialog() {
    const l = st().staff.filter(s => s.active && K.SELL.includes(s.role)), bs = st().branches.filter(b => l.some(s => s.branch_id === b.id));
    const d = modal('<div><h2>نسب العمولة</h2><p class="mute small" style="margin:4px 0 0">مدير الفرع نسبته على مبيعات الفرع كلها، والبائع على مبيعاته هو. الحساب قبل الضريبة وبعد المرتجعات.</p></div><div class="stack" style="max-height:58vh;overflow-y:auto">' + bs.map(b => '<div><h3 style="margin:0 0 4px">' + esc(b.name) + '</h3>' + l.filter(s => s.branch_id === b.id).sort((x, y) => (y.role === 'branch_manager') - (x.role === 'branch_manager') || x.full_name.localeCompare(y.full_name, 'ar')).map(s => '<label class="asrow rate">' + K.avatar(s) + '<span><b>' + esc(s.full_name) + '</b><span class="small mute">' + ROLE[s.role] + (K.branchesOf(s).length > 1 ? '، ' + esc(branchesTxt(s)) : '') + '</span></span><span class="rt"><input data-r="' + s.id + '" inputmode="decimal" dir="ltr" aria-label="نسبة ' + esc(s.full_name) + '" value="' + (+s.commission_rate || 0) + '">%</span></label>').join('') + '</div>').join('') + '</div><div class="row end"><button class="btn" data-close>إلغاء</button><button class="btn pri" id="ok">حفظ النسب</button></div>', { noFocus: true });
    $$('[data-r]', d.el).forEach(i => i.onfocus = () => i.select());
    $('#ok', d.el).onclick = async () => {
      const ch = $$('[data-r]', d.el).map(i => [st().staff.find(s => s.id === i.dataset.r), +K.digits(i.value.trim() || '0')]); if (ch.some(([, v]) => !(v >= 0 && v <= 100))) return toast('النسبة رقم من 0 إلى 100', true);
      const up = ch.filter(([s, v]) => +s.commission_rate !== v); try { for (const [s, v] of up) await run('save_row', 'staff', { id: s.id, commission_rate: v }); d.close(); toast(up.length ? 'انحفظت النسب' : 'ما تغير شيء'); render(); } catch (e) { }
    };
  }

  // ---------- شكل صفحة العمولات ----------
  const pct = v => '<span class="num" dir="ltr">' + (+v || 0) + '%</span>';
  const moneyB = v => '<b class="num">' + K.money(v) + '</b><i>ر.س</i>';
  function qNote(p) {
    const e = qEnd(p); if (!e) return '<span class="cmq">العمولات تنصرف كل 3 شهور، اختر الربع من الأرباع تحت</span>';
    const d = Math.round((new Date(e + 'T12:00') - new Date(K.today() + 'T12:00')) / 864e5);
    return '<span class="cmq">' + icon('cal') + (d > 0 ? 'الربع يقفل بعد <b class="num">' + d + '</b> يوم، يوم ' + esc(K.dshort ? K.dshort(e) : e) + '، والصرف بعده' : 'الربع مقفول، العمولة جاهزة للصرف') + '</span>';
  }
  function commView(rows, p, zr) {
    const all = netOf(K.salesIn(p)), tot = r2(rows.reduce((a, r) => a + r.com, 0)), cnt = K.salesIn(p).filter(x => x.kind === 'invoice').length;
    const boss = rows.filter(r => r.boss), sell = rows.filter(r => !r.boss), top = sell.slice().sort((a, b) => b.net - a.net)[0], mx = Math.max(1, ...sell.map(r => r.net));
    const earn = rows.filter(r => r.com > 0).length, pn = p.key === 'custom' ? p.from + ' إلى ' + p.to : K.periodName(p), adm = can('admin');
    const who = (r, sub) => '<span class="cmw">' + K.avatar(r.s) + '<span><b>' + esc(r.s.full_name) + '</b><small>' + sub + '</small></span></span>';
    const hero = '<section class="cmhero"><div class="cmh1"><span class="cml">إجمالي العمولات، ' + esc(pn) + '</span><div class="cmbig">' + moneyB(tot) + '</div><span class="cms">من مبيعات <b class="num">' + K.money(all) + '</b> ر.س في <b class="num">' + cnt + '</b> فاتورة، قبل الضريبة وبعد المرتجعات</span>' + qNote(p) + '</div>' +
      '<div class="cmh2"><div><span class="cml">يستحقون عمولة</span><div class="cmv"><b class="num">' + earn + '</b><i>من ' + rows.length + ' موظف</i></div></div>' +
      '<div><span class="cml">أعلى بائع</span>' + (top && top.net > 0 ? '<div class="cmv"><b>' + esc(K.shortName(top.s.full_name)) + '</b><i><span class="num">' + K.money(top.net) + '</span> ر.س</i></div>' : '<div class="cmv"><i>ما فيه مبيعات</i></div>') + '</div>' +
      '<div><span class="cml">عمولات المدراء</span><div class="cmv"><b class="num">' + K.money(r2(boss.reduce((a, r) => a + r.com, 0))) + '</b><i>ر.س</i></div></div></div></section>';
    const mgr = boss.length ? '<section class="cmsec"><header><h2>مدراء الفروع</h2><p>نسبة المدير من مبيعات فرعه كلها، ومنها مبيعاته هو.</p></header><div class="cmgrid">' + boss.map(r => {
      const sh = r.base > 0 ? Math.round(r.net / r.base * 100) : 0;
      return '<article class="cmgr' + (adm ? ' click' : '') + '"' + (adm ? ' data-st="' + r.s.id + '"' : '') + '>' + who(r, esc(branchesTxt(r.s))) +
        '<div class="cmgb"><span class="cml">مبيعات الفرع</span><div class="cmbv">' + moneyB(r.base) + '</div></div>' +
        '<div class="cmme"><span>مبيعاته هو <b class="num">' + K.money(r.net) + '</b> ر.س في <b class="num">' + r.count + '</b> فاتورة</span><span class="num" dir="ltr">' + sh + '%</span></div><div class="cmbar"><i style="width:' + Math.min(100, sh) + '%"></i></div>' +
        '<footer><span class="cmrt' + (+r.s.commission_rate > 0 ? '' : ' z') + '">' + pct(r.s.commission_rate) + '</span><span class="cmcom"><span class="cml">العمولة</span>' + moneyB(r.com) + '</span></footer></article>';
    }).join('') + '</div></section>' : '';
    const sel = sell.length ? '<section class="cmsec"><header><h2>البائعون</h2><p>كل بائع نسبته من مبيعاته، مرتبين من الأعلى مبيعاً.</p></header>' +
      (zr ? '<div class="cmnote"><span>' + icon('staff') + '</span><div><b>' + (zr === 1 ? 'بائع بدون نسبة عمولة' : '<span class="num">' + zr + '</span> بائعين بدون نسبة عمولة') + '</b><small>عمولتهم تطلع صفر لين تحدد نسبهم.</small></div><button class="btn sm" id="rates2">حدد النسب</button></div>' : '') +
      '<div class="cmlist"><div class="cmhd" aria-hidden="true"><span></span><span>البائع</span><span>المبيعات</span><span>الفواتير</span><span>النسبة</span><span>العمولة</span></div>' +
      sell.slice().sort((a, b) => b.net - a.net || b.com - a.com).map((r, i) => '<div class="cmrow' + (adm ? ' click' : '') + (r.s.active ? '' : ' off') + '"' + (adm ? ' data-st="' + r.s.id + '"' : '') + '><span class="cmrk num">' + (i + 1) + '</span>' + who(r, esc(branchesTxt(r.s)) + (r.s.active ? '' : '، موقوف')) +
        '<span class="cmsl"><span class="num">' + K.money(r.net) + '</span><span class="cmbar"><i style="width:' + Math.round(Math.max(0, r.net) / mx * 100) + '%"></i></span></span><span class="cmct"><b class="num">' + r.count + '</b><small> فاتورة</small></span><span class="cmrt' + (+r.s.commission_rate > 0 ? '' : ' z') + '">' + pct(r.s.commission_rate) + '</span><span class="cmcom">' + moneyB(r.com) + '</span></div>').join('') + '</div></section>' : '';
    return '<div class="cm">' + hero + '<div class="cmper">' + periodChips(p, np => { ui.comP = np; render(); }, 1) + '</div>' + mgr + sel +
      '<div class="cmtot"><span>إجمالي العمولات المستحقة</span><span class="cmcom">' + moneyB(tot) + '</span></div></div>';
  }

  // ---------- شكل صفحة الموظفين: الفرق حسب الفروع ----------
  const RK = { admin: 0, accountant: 1, warehouse: 2, branch_manager: 3, cashier: 4, salesperson: 5 };
  const RI = { own: 'star', mgr: 'leaders', csh: 'pos', sp: 'tag', acc: 'accounting', off: 'eyeoff', '': 'staff' };
  const RC = { admin: 'own', accountant: 'acc', warehouse: 'acc', branch_manager: 'mgr', cashier: 'csh', salesperson: 'sp' };
  // تاريخ بداية العمل ومدته
  const MN_ = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
  const sdTxt = d => { if (!d) return ''; const x = new Date(d + 'T12:00'); return x.getDate() + ' ' + MN_[x.getMonth()] + ' ' + x.getFullYear(); };
  const sdDur = d => { if (!d) return ''; const a = new Date(d + 'T12:00'), b = new Date(K.today() + 'T12:00'); let m = (b.getFullYear() - a.getFullYear()) * 12 + b.getMonth() - a.getMonth(); if (b.getDate() < a.getDate()) m--; if (a > b) return 'يبدأ قريب'; if (m <= 0) { const dd = Math.round((b - a) / 864e5) + 1; return dd === 1 ? 'يوم واحد' : dd === 2 ? 'يومين' : dd + ' يوم'; } const y = Math.floor(m / 12), r = m % 12, Y = y === 1 ? 'سنة' : y === 2 ? 'سنتين' : y + ' سنوات', Mo = r === 1 ? 'شهر' : r === 2 ? 'شهرين' : r + ' أشهر'; return y ? Y + (r ? ' و' + Mo : '') : Mo; };
  K.sdTxt = sdTxt; K.sdDur = sdDur;
  // مهمة الموظف: وش يشتغل بالضبط (تطلع في بطاقته وفي تقرير الإدارة)
  const JOBS = ['مدير فرع', 'بائع في الفرع', 'كاشير', 'مبيعات الواتساب والرد على العملاء', 'تجهيز طلبات المتجر الإلكتروني', 'محاسب', 'تصوير ونشر المحتوى', 'توصيل'];
  const jobOf = s => s.job_title || (s.wa_only ? 'مبيعات الواتساب والرد على العملاء' : { branch_manager: 'مدير فرع', salesperson: 'بائع في الفرع', cashier: 'كاشير', warehouse: 'تجهيز طلبات المتجر الإلكتروني', inv_keeper: 'مدير المستودع: مخزون منتجات الصلاة', accountant: 'محاسب' }[s.role] || ROLE[s.role]);
  K.jobOf = jobOf;
  // تقرير الموظفين للإدارة: الاسم، الصلاحية، الفرع، تاريخ البداية ومدة العمل
  // قبل التقرير: يختار المالك الموظفين اللي يبيهم فيه (فلتر سريع + تحديد يدوي)
  function staffReportPick() {
    const all = st().staff.filter(s => s.active && (isGlobal() || K.worksIn(s, me().branch_id)));
    const grpOf = s => s.wa_only ? 'مبيعات الواتساب' : s.role === 'warehouse' ? 'تجهيز الطلبات' : branchName(s.branch_id) || 'الإدارة';
    const groups = []; all.forEach(s => { const g = grpOf(s); if (!groups.includes(g)) groups.push(g); });
    let sel = new Set((ui.srSel || all.map(s => s.id)).filter(id => all.some(s => s.id === id)));
    if (!sel.size) sel = new Set(all.map(s => s.id));
    const Q = [['all', 'الكل', () => all], ['mgr', 'مدراء الفروع', () => all.filter(s => s.role === 'branch_manager')], ['sp', 'البائعون', () => all.filter(s => s.role === 'salesperson' && !s.wa_only)], ['wa', 'الواتساب', () => all.filter(s => s.wa_only)], ['wh', 'تجهيز الطلبات', () => all.filter(s => s.role === 'warehouse')], ['new', 'بدأوا آخر 3 شهور', () => { const c = new Date(); c.setMonth(c.getMonth() - 3); const t = K.localDay(c); return all.filter(s => s.start_date && s.start_date >= t); }], ['nod', 'بدون تاريخ بداية', () => all.filter(s => !s.start_date)]].filter(q => q[0] === 'all' || q[2]().length);
    const row = x => '<label class="srp-r' + (sel.has(x.id) ? ' on' : '') + '"><input type="checkbox" data-id="' + x.id + '"' + (sel.has(x.id) ? ' checked' : '') + '><span class="srp-av">' + K.avatar(x) + '</span><span class="srp-n"><b>' + esc(x.full_name) + '</b><small>' + esc(jobOf(x)) + (x.start_date ? ' · من ' + esc(sdTxt(x.start_date)) : ' · بدون تاريخ بداية') + '</small></span><i class="srp-ck">' + icon('check') + '</i></label>';
    const d = modal('<div class="srp"><header><h2>' + icon('print') + 'تقرير الموظفين</h2><p class="mute">اختر الموظفين اللي تبيهم في التقرير</p></header>' +
      '<div class="srp-q">' + Q.map(([k, l, f]) => '<button type="button" class="chip" data-q="' + k + '">' + l + ' <span class="num">' + f().length + '</span></button>').join('') + '</div>' +
      '<div class="find srp-f">' + icon('scan') + '<input id="srpQ" placeholder="ابحث باسم الموظف" autocomplete="off"></div>' +
      '<div class="srp-l" id="srpL">' + groups.map(g => { const l = all.filter(s => grpOf(s) === g); return '<section data-g="' + esc(g) + '"><header><b>' + esc(g) + '</b><span class="num mute">' + l.length + '</span><span class="sp"></span><button type="button" class="srp-ga" data-g="' + esc(g) + '">تحديد الكل</button></header>' + l.map(row).join('') + '</section>'; }).join('') + '</div>' +
      '<footer class="srp-ft"><button type="button" class="btn ghost" id="srpN">إلغاء التحديد</button><span class="sp"></span><button type="button" class="btn" data-close>إلغاء</button><button type="button" class="btn pri" id="srpOk">' + icon('print') + 'عرض التقرير <span class="num" id="srpC"></span></button></footer></div>', { noFocus: true });
    d.el.classList.add('srpmod');
    const sync = () => { $$('[data-id]', d.el).forEach(c => { c.checked = sel.has(c.dataset.id); c.closest('.srp-r').classList.toggle('on', c.checked); });
      $('#srpC', d.el).textContent = '(' + sel.size + ')'; $('#srpOk', d.el).disabled = !sel.size;
      $$('.srp-ga', d.el).forEach(b => { const ids = all.filter(s => grpOf(s) === b.dataset.g).map(s => s.id), full = ids.every(i => sel.has(i)); b.textContent = full ? 'شيل الكل' : 'تحديد الكل'; });
      $$('[data-q]', d.el).forEach(b => { const ids = Q.find(q => q[0] === b.dataset.q)[2]().map(s => s.id); b.classList.toggle('on', ids.length === sel.size && ids.every(i => sel.has(i))); }); };
    $$('[data-id]', d.el).forEach(c => c.onchange = () => { c.checked ? sel.add(c.dataset.id) : sel.delete(c.dataset.id); sync(); });
    $$('[data-q]', d.el).forEach(b => b.onclick = () => { sel = new Set(Q.find(q => q[0] === b.dataset.q)[2]().map(s => s.id)); sync(); });
    $$('.srp-ga', d.el).forEach(b => b.onclick = () => { const ids = all.filter(s => grpOf(s) === b.dataset.g).map(s => s.id), full = ids.every(i => sel.has(i)); ids.forEach(i => full ? sel.delete(i) : sel.add(i)); sync(); });
    $('#srpN', d.el).onclick = () => { sel.clear(); sync(); };
    $('#srpQ', d.el).oninput = e => { const q = e.target.value.trim(); $$('.srp-r', d.el).forEach(r => r.hidden = !!q && !r.textContent.includes(q)); $$('#srpL section', d.el).forEach(sc => sc.hidden = !$$('.srp-r', sc).some(r => !r.hidden)); };
    $('#srpOk', d.el).onclick = () => { ui.srSel = [...sel]; d.close(); staffReport([...sel]); };
    sync();
  }
  function staffReport(ids) {
    const L = st().staff.filter(s => s.active && (isGlobal() || K.worksIn(s, me().branch_id)) && (!ids || ids.includes(s.id))).sort((a, b) => RK[a.role] - RK[b.role] || String(a.start_date || '9').localeCompare(String(b.start_date || '9')) || a.full_name.localeCompare(b.full_name, 'ar'));
    const grpOf = s => s.wa_only ? 'مبيعات الواتساب' : s.role === 'warehouse' ? 'تجهيز طلبات المتجر الإلكتروني' : branchName(s.branch_id) || 'الإدارة';
    const by = {}; L.forEach(s => { const k = grpOf(s); (by[k] = by[k] || []).push(s); });
    const DN = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'], T = new Date(K.today() + 'T12:00');
    const when = DN[T.getDay()] + ' ' + sdTxt(K.today());
    const brs = s => s.role === 'warehouse' ? [branchesTxt(s)] : K.branchesOf(s).map(branchName).filter(Boolean);
    const months = d => { const a = new Date(d + 'T12:00'); return Math.max(0, (T.getFullYear() - a.getFullYear()) * 12 + T.getMonth() - a.getMonth()); };
    const dated = L.filter(s => s.start_date && s.start_date <= K.today()), avgM = dated.length ? Math.round(dated.reduce((t, s) => t + months(s.start_date), 0) / dated.length) : 0;
    const avgD = dated.length ? Math.round(dated.reduce((t, s) => t + (T - new Date(s.start_date + 'T12:00')) / 864e5, 0) / dated.length) : 0;
    const avgTxt = !dated.length ? '—' : avgM < 1 ? avgD + ' <small>يوم</small>' : avgM < 12 ? avgM + ' <small>شهر</small>' : (avgM / 12).toFixed(1).replace(/\.0$/, '') + ' <small>سنة</small>';
    const oldest = dated.slice().sort((a, b) => a.start_date.localeCompare(b.start_date))[0];
    const multi = L.filter(s => brs(s).length > 1).length, roleN = {}; L.forEach(s => { const r = s.wa_only ? 'مبيعات الواتساب' : ROLE[s.role]; roleN[r] = (roleN[r] || 0) + 1; });
    const top = '<div class="srx"><div class="srx-h"><div><span class="srx-k">مقدم إلى الإدارة</span><h1>تقرير الموظفين</h1><p>' + esc(when) + '</p></div><img src="img/logo-white.png" alt=""></div>' +
      '<div class="srx-s"><span>عدد الموظفين <b>' + L.length + '</b></span><span>متوسط مدة الخدمة <b>' + avgTxt.replace(/<\/?small>/g, '') + '</b></span>' + (oldest ? '<span>أقدم موظف <b>' + esc(oldest.full_name) + '</b></span>' : '') + (multi ? '<span>يداوم بأكثر من فرع <b>' + multi + '</b></span>' : '') + '</div></div>';
    const SHORT = { admin: 'المالك', accountant: 'محاسب', warehouse: 'تجهيز الطلبات', branch_manager: 'مدير فرع', cashier: 'كاشير', salesperson: 'بائع' };
    const task = s => s.wa_only ? 'مبيعات الواتساب' : SHORT[s.role] || ROLE[s.role];
    const where = s => { const b = brs(s); return b.length ? b.join('، ') : 'الإدارة'; };
    const row = (s, n) => '<tr><td class="srx-i">' + n + '</td><td class="srx-nm">' + esc(s.full_name) + '</td><td><span class="srx-tag">' + esc(task(s)) + '</span></td><td>' + esc(where(s)) + '</td><td class="srx-d">' + (s.start_date ? esc(sdTxt(s.start_date)) : '<i>غير محدد</i>') + '</td><td class="srx-d"><b>' + (s.start_date ? esc(sdDur(s.start_date)) : '<i>—</i>') + '</b></td></tr>';
    const flat = Object.values(by).reduce((t, a) => t.concat(a), []);
    const cols = '<colgroup><col style="width:5%"><col style="width:30%"><col style="width:15%"><col style="width:20%"><col style="width:16%"><col style="width:14%"></colgroup>';
    const B = [{ h: top + '<table class="srx-t srx-t2">' + cols + '<thead><tr><th>#</th><th>اسم الموظف</th><th>المهمة</th><th>الفرع</th><th>بداية العمل</th><th>المدة</th></tr></thead><tbody>' + flat.map((s, k) => row(s, k + 1)).join('') + '</tbody></table>' }];
    K.paper({ title: 'تقرير الموظفين', sub: L.length + ' موظف · ' + when, side: '<div class="zl">' + Object.entries(by).map(([k, a]) => '<span>' + esc(k) + '</span>' + a.length).join('') + '</div>', html: () => K.layout(B, ['تقرير الموظفين', 'كسوة قماش']), name: 'تقرير الموظفين ' + K.today(), wa: 'إرسال بالواتساب',
      note: '*تقرير الموظفين — كسوة قماش*\n' + when + '\nعدد الموظفين: ' + L.length + '\n' + Object.entries(by).map(([k, a]) => '\n*' + k + '*\n' + a.map(s => '• ' + s.full_name + ' — ' + jobOf(s) + (brs(s).length > 1 ? ' — يداوم في ' + brs(s).join(' و') : '') + ' — ' + (s.start_date ? 'من ' + sdTxt(s.start_date) + ' (' + sdDur(s.start_date) + ')' : 'تاريخ البداية غير محدد')).join('\n')).join('\n') });
  }
  function teamView(list, rgs) {
    const u = ui, q = (u.tmQ || '').trim(), rf = u.tmR || '', adm = can('admin');
    const nq = x => K.digits(String(x || '')).replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').toLowerCase();
    const act = list.filter(s => s.active), cnt = k => act.filter(s => s.role === k).length;
    const vis = list.filter(s => (!rf || (rf === 'off' ? !s.active : s.active && s.role === rf)) && (!q || nq(s.full_name + ' ' + (s.phone || '') + ' ' + branchesTxt(s)).includes(nq(q))));
    const F = [['', 'الكل', act.length], ['branch_manager', 'مدراء الفروع', cnt('branch_manager')], ['salesperson', 'البائعون', cnt('salesperson')], ['cashier', 'الكاشيرات', cnt('cashier')]].concat(cnt('accountant') + cnt('warehouse') ? [['acc', 'الإدارة', cnt('accountant') + cnt('warehouse')]] : []).concat(list.some(s => !s.active) ? [['off', 'الموقوفين', list.filter(s => !s.active).length]] : []);
    const vis2 = rf === 'acc' ? list.filter(s => s.active && (s.role === 'accountant' || s.role === 'warehouse') && (!q || nq(s.full_name).includes(nq(q)))) : vis;
    const card = s => { const rg = rgs(s.id), more = K.branchesOf(s).filter(b => b !== s.branch_id).map(branchName);
      return '<article class="tmc r-' + RC[s.role] + (s.active ? '' : ' off') + (adm ? ' click' : '') + '"' + (adm ? ' data-st="' + s.id + '" tabindex="0" role="button"' : '') + '>' +
        '<div class="tmt"><span class="tmav">' + K.avatar(s) + (s.active ? '<i class="tmon" title="نشط"></i>' : '') + '</span><div class="tmn"><b>' + esc(s.full_name) + '</b><span class="tmr">' + icon(s.role === 'warehouse' ? 'stock' : RI[RC[s.role]]) + (s.partner ? 'شريك' : ROLE[s.role]) + '</span></div>'+ (s.active ? '' : '<span class="tmst x">موقوف</span>') + '</div>' +
        '<dl class="tmd"><div><dt>' + icon('pos') + '</dt><dd>' + (rg ? esc(rg) : '<span class="mute">بدون كاشير</span>') + '</dd></div>' +
        (more.length ? '<div><dt>' + icon('transfers') + '</dt><dd>يشتغل بعد في ' + esc(more.join('، ')) + '</dd></div>' : '') +
        '<div><dt>' + icon('clip') + '</dt><dd><b class="tmjob">' + esc(jobOf(s)) + '</b></dd></div>' + '<div><dt>' + icon('cal') + '</dt><dd>' + (s.start_date ? 'بدأ ' + esc(sdTxt(s.start_date)) + ' <span class="tmdur">' + esc(sdDur(s.start_date)) + '</span>' : '<span class="mute">تاريخ البداية غير محدد</span>') + '</dd></div>' + '<div><dt>' + icon('key') + '</dt><dd>' + (s.email ? '<span class="tmok">له دخول للبرنامج</span>' : '<span class="mute">بدون دخول للبرنامج</span>') + '</dd></div></dl>' +
        '<footer>' + (s.phone ? '<a class="tmph num" dir="ltr" href="tel:' + esc(s.phone) + '">' + esc(s.phone) + '</a>' : '<span class="mute small">بدون جوال</span>') + (s.role === 'warehouse' ? '<span class="tmcr z">بدون عمولة</span>' : '<span class="tmcr' + (+s.commission_rate > 0 ? '' : ' z') + '" title="نسبة العمولة"><span class="num" dir="ltr">' + (+s.commission_rate || 0) + '%</span> عمولة</span>') + '</footer></article>'; };
    const bs = st().branches.filter(b => vis2.some(s => s.branch_id === b.id));
    const grp = [['', isGlobal() ? 'الإدارة وكل الفروع' : 'بدون فرع محدد', vis2.filter(s => !s.branch_id || !st().branches.some(b => b.id === s.branch_id))]].concat(bs.map(b => [b.id, b.name, vis2.filter(s => s.branch_id === b.id)])).filter(g => g[2].length);
    const sec = ([id, name, l]) => { l = l.slice().sort((a, b) => b.active - a.active || RK[a.role] - RK[b.role] || a.full_name.localeCompare(b.full_name, 'ar')); const m = l.find(s => s.role === 'branch_manager');
      return '<section class="tmsec"><header><span class="tmbi">' + icon(id ? 'pos' : 'staff') + '</span><div><h2>' + esc(name) + '</h2><p><span class="num">' + l.length + '</span> ' + (l.length === 1 ? 'موظف' : 'موظفين') + (m ? '، المدير ' + esc(m.full_name) : '') + '</p></div><span class="sp"></span><span class="tmstk" aria-hidden="true">' + l.slice(0, 5).map(x => '<span class="r-' + RC[x.role] + '">' + K.avatar(x) + '</span>').join('') + (l.length > 5 ? '<em class="num">+' + (l.length - 5) + '</em>' : '') + '</span></header><div class="tmgrid">' + l.map(card).join('') + '</div></section>'; };
    return '<div class="tm"><div class="tmbar filters"><div class="find tmq">' + icon('scan') + '<input id="tmQ" placeholder="ابحث بالاسم أو الجوال أو الفرع" autocomplete="off" value="' + esc(q) + '"></div></div><div class="tmk" id="tmF">' + F.map(([k, l, n]) => { const c = { '': 'all', branch_manager: 'mgr', salesperson: 'sp', cashier: 'csh', acc: 'acc', off: 'off' }[k]; return '<button data-v="' + k + '" class="tmkb r-' + c + (rf === k ? ' on' : '') + '" aria-pressed="' + (rf === k) + '"><span class="tmki">' + icon(RI[c === 'all' ? '' : c]) + '</span><b class="num">' + n + '</b><small>' + l + '</small></button>'; }).join('') + '</div>' +
      (grp.length ? grp.map(sec).join('') : '<div class="card empty">ما فيه موظف يطابق البحث</div>') + '</div>';
  }
  Views.staff = () => {
    const p = ui.comP || (ui.comP = qNowP()); const tab = ui.sfTab || 'com';
    let body;
    if (tab === 'com') {
      const rows = commissions(p), H = ['الموظف', 'الفرع', 'فواتيره', 'مبيعاته', 'العمولة على', 'النسبة', 'العمولة'];
      const zr = can('admin') ? rows.filter(r => r.s.active && !r.boss && !(+r.s.commission_rate > 0)).length : 0;
      body = commView(rows, p, zr) + '<div hidden>' + table(H, rows.map(r => tr([r.s.full_name + (r.boss ? ' (مدير الفرع)' : ''), branchesTxt(r.s), r.count, sar(r.net), sar(r.base), r.s.commission_rate + '%', sar(r.com)], '', H)), { foot: '<tfoot><tr><td colspan="6">إجمالي العمولات</td><td>' + sar(rows.reduce((a, r) => a + r.com, 0)) + '</td></tr></tfoot>' }) + '</div>';
    } else {
      const list = st().staff.filter(s => isGlobal() || K.worksIn(s, me().branch_id));
      const H = ['الاسم', 'الصلاحية', 'الفرع', 'الكاشير', 'الجوال', 'العمولة', 'الحالة']; const rgs = id => st().register_staff.filter(x => x.staff_id === id).map(x => (st().registers.find(r => r.id === x.register_id) || {}).name).filter(Boolean).join('، ');
      body = teamView(list, rgs) + '<div hidden>' + table(H, list.map(s => tr([s.full_name, ROLE[s.role], branchesTxt(s), rgs(s.id) || '—', s.phone || '', s.commission_rate + '%', s.active ? 'نشط' : 'موقوف'], '', H))) + '</div>';
    }
    return K.head('الموظفون والعمولات', st().staff.filter(s => s.active && (isGlobal() || K.worksIn(s, me().branch_id))).length + ' موظف نشط', exportBtn('الموظفون والعمولات') + (can('admin') ? (API.live && st().staff.some(s => s.active && !s.email && ['branch_manager', 'cashier', 'salesperson'].includes(s.role)) ? '<button class="btn" id="logins">حسابات الدخول</button>' : '') + '<button class="btn" id="stRep">' + icon('print') + 'تقرير الموظفين</button><button class="btn" id="rates">نسب العمولة</button><button class="btn pri" id="newSt">موظف جديد</button>' : '')) +
      '<div class="tabs"><button data-t="com" class="' + (tab === 'com' ? 'on' : '') + '">العمولات</button><button data-t="list" class="' + (tab === 'list' ? 'on' : '') + '">الموظفون والصلاحيات</button></div>' + body;
  };
  // موظف جديد أو تعديل. البائع يكفيه اسمه، وحساب الدخول لمن يستخدم البرنامج بنفسه
  function staffDialog(s, reg) {
    s = s || { role: 'salesperson', commission_rate: 2, active: true, branch_id: reg ? reg.branch_id : null }; const isNew = !s.id, live = API.live, login = live && !isNew && !!s.email; const roles = Object.entries(ROLE).filter(([k]) => !reg || ['salesperson', 'cashier', 'branch_manager'].includes(k));
    const cred = '<div class="grid g2" id="cr"><label class="f">إيميل الدخول<input id="fe" type="email" autocomplete="off" dir="ltr" value="' + esc(s.contact_email || '') + '"></label><label class="f">كلمة مرور مؤقتة (8 خانات أو أكثر)<input id="fw" dir="ltr" autocomplete="off" spellcheck="false"></label></div>';
    const d = modal('<h2 class="sfttl">' + (isNew ? 'موظف جديد' : 'تعديل موظف') + '</h2>' + (reg ? '<p class="mute" style="margin:0">ينضاف إلى ' + esc(reg.name) + '، ' + esc(branchName(reg.branch_id)) + '</p>' : '') + '<div class="sph"><span id="phv">' + K.avatar(s) + '</span><div class="stack" style="gap:6px"><b>الصورة الشخصية</b><div class="row" style="gap:8px"><label class="btn sm" style="position:relative;overflow:hidden">' + icon('camera') + (s.photo_url ? 'تغيير الصورة' : 'إضافة صورة') + '<input type="file" id="fph" accept="image/*" style="position:absolute;inset:0;opacity:0;cursor:pointer"></label>' + (s.photo_url ? '<button class="btn sm ghost" id="phx">إزالة</button>' : '') + '</div><span class="small mute">تطلع جنب اسمه في الكاشير واختيار البائع والتقارير</span></div></div>' + '<section class="sfs"><h3>' + icon('staff') + 'البيانات الأساسية</h3><div class="grid g2"><label class="f">الاسم<input id="fn" value="' + esc(s.full_name || '') + '"></label><label class="f">الجوال<input id="fp" inputmode="tel" value="' + esc(s.phone || '') + '"></label></div></section><section class="sfs"><h3>' + icon('tag') + 'الوظيفة</h3><div class="grid g2"><label class="f">الصلاحية<select id="fr">' + roles.map(([k, v]) => '<option value="' + k + '"' + (s.role === k && !s.partner ? ' selected' : '') + '>' + v + '</option>' + (k === 'accountant' && !reg ? '<option value="partner"' + (s.partner ? ' selected' : '') + '>شريك (لوحة الشركاء)</option>' : '')).join('') + '</select></label>' + (reg ? '' : '<label class="f"><span id="fbl">الفرع</span><select id="fb"><option value="" data-a="كل الفروع / الرئيسي" data-w="المستودع الرئيسي">كل الفروع / الرئيسي</option>' + st().branches.map(b => '<option value="' + b.id + '" data-a="' + esc(b.name) + '" data-w="مستودع ' + esc(b.name) + '"' + (s.branch_id === b.id ? ' selected' : '') + '>' + esc(b.name) + '</option>').join('') + '</select></label>') + '<label class="f" id="fcw">نسبة العمولة %<input id="fc" inputmode="decimal" value="' + (+s.commission_rate || 0) + '"></label></div>' + '<div class="grid g2 sfj"><label class="f">المهمة (وش يشتغل بالضبط)<input id="fjob" list="jobL" value="' + esc(s.job_title || '') + '" placeholder="' + esc(isNew ? 'مثلاً: تجهيز طلبات المستودع' : jobOf(s)) + '"><datalist id="jobL">' + JOBS.map(j => '<option value="' + j + '">').join('') + '</datalist><span class="small mute">اختر من القائمة أو اكتب مهمته بنفسك</span></label>' + '<label class="f">تاريخ بداية العمل' + K.dateField('fsd', s.start_date || (isNew ? K.today() : ''), { title: 'تاريخ بداية العمل', empty: 'غير محدد، اضغط واختر' }) + '</label></div>' + '</section><section class="sfs"><h3>' + icon('key') + 'الدخول والحالة</h3>' +
      (live && !login ? '<label class="sw-row"><span>حساب دخول للبرنامج<br><span class="small mute" id="lh"></span></span><input type="checkbox" role="switch" id="fl"></label>' + cred : '') + (login ? '<p class="small mute" style="margin:0">إيميل الدخول: <span dir="ltr">' + esc(s.email) + '</span></p>' : '') + (isNew ? '' : '<label class="sw-row"><span>نشط</span><input type="checkbox" role="switch" id="fa"' + (s.active ? ' checked' : '') + '></label>') + '<label class="sw-row" id="fpo"><span>لوحة الشركاء فقط<br><span class="small mute">يدخل على «لوحة الشركاء» بس: يشوف المبيعات والفروع والموظفين وطلبات الواتساب مباشرة، وما يقدر يعدل شي</span></span><input type="checkbox" role="switch" id="fpa"' + (s.partner ? ' checked' : '') + '></label>' + '<label class="sw-row" id="fwo"><span>واتساب فقط<br><span class="small mute">يدخل على صفحة «مبيعات الواتساب» بس، بدون الكاشير وباقي البرنامج</span></span><input type="checkbox" role="switch" id="fwa"' + (s.wa_only ? ' checked' : '') + '></label><label class="sw-row" id="fws"><span>يبيع بالواتساب<br><span class="small mute">مدير الفرع يشوف «مبيعات الواتساب» ويسجّل طلباته فيها</span></span><input type="checkbox" role="switch" id="fwsl"' + (s.wa_seller ? ' checked' : '') + '></label></section><div class="row end sfact">' + (login && s.id !== me().id ? '<button class="btn" id="rp">كلمة مرور جديدة</button>' : '') + '<button class="btn" data-close>إلغاء</button><button class="btn pri" id="ok">حفظ</button></div>');
    d.el.classList.add('sfmod');
    let photo = s.photo_url || ''; const noPh = o => { const c = Object.assign({}, o); delete c.photo_url; return c; };
    const square = f => new Promise((ok, no) => { const i = new Image(); i.onload = () => { const z = Math.min(i.width, i.height), c = document.createElement('canvas'); c.width = c.height = 400; c.getContext('2d').drawImage(i, (i.width - z) / 2, (i.height - z) / 2, z, z, 0, 0, 400, 400); URL.revokeObjectURL(i.src); c.toBlob(b => b ? ok(b) : no(new Error('الصورة ما انقرت')), 'image/jpeg', 0.86); }; i.onerror = () => no(new Error('الصورة ما انقرت')); i.src = URL.createObjectURL(f); });
    const fph = $('#fph', d.el); if (fph) fph.onchange = async () => { const f = fph.files[0]; if (!f) return; try { toast('جاري رفع الصورة…'); photo = await API.uploadImage(await square(f)); $('#phv', d.el).innerHTML = K.avatar({ full_name: s.full_name, photo_url: photo }); toast('جاهزة، اضغط حفظ'); } catch (e) { toast(e.userMessage || e.message || 'تعذر رفع الصورة', true); } };
    const phx = $('#phx', d.el); if (phx) phx.onclick = () => { photo = ''; $('#phv', d.el).innerHTML = K.avatar({ full_name: s.full_name }); phx.remove(); };
    const frS = $('#fr', d.el), fr = { get value() { return frS.value === 'partner' ? 'accountant' : frS.value; }, set onchange(f) { frS.onchange = f; } }, isP = () => frS.value === 'partner', fl = $('#fl', d.el); const upd = () => { const ik = fr.value === 'inv_keeper'; $('#fws', d.el).hidden = fr.value !== 'branch_manager'; $('#fwo', d.el).hidden = fr.value !== 'salesperson'; $('#fpo', d.el).hidden = true; $('#fcw', d.el).hidden = fr.value === 'warehouse' || isP(); { const bw = $('#fb', d.el); if (bw) { bw.closest('label').hidden = isP() || ik; if (ik) bw.value = ''; } } $('#fcw', d.el).hidden = fr.value === 'warehouse' || isP() || ik; { const fb = $('#fb', d.el), wh = fr.value === 'warehouse'; if (fb) { [...fb.options].forEach(o => o.textContent = wh ? o.dataset.w : o.dataset.a); $('#fbl', d.el).textContent = wh ? 'مكان العمل' : 'الفرع'; } } if (!fl) return; const noL = fr.value === 'warehouse'; fl.closest('.sw-row').hidden = noL; if (noL) fl.checked = false; const must = !noL && !K.SELL.includes(fr.value); if (must) fl.checked = true; fl.disabled = must; $('#cr', d.el).hidden = !fl.checked; $('#lh', d.el).textContent = must ? 'لازم لأن ' + ROLE[fr.value] + ' يستخدم البرنامج بنفسه' : fr.value === 'salesperson' ? 'البائع يكفيه اسمه، ويختاره الكاشير على الفاتورة' : 'يحتاجه عشان يدخل بنفسه ويفتح الكاشير. تقدر تضيفه بعدين'; }; upd(); fr.onchange = upd; if (fl) fl.onchange = upd;
    $('#ok', d.el).onclick = async () => {
      const name = $('#fn', d.el).value.trim(); if (!name) return toast('اكتب الاسم', true); const v = { photo_url: photo || null, full_name: name, role: fr.value, branch_id: reg ? reg.branch_id : $('#fb', d.el).value || null, phone: $('#fp', d.el).value.trim(), commission_rate: fr.value === 'warehouse' ? 0 : +K.digits($('#fc', d.el).value) || 0, active: isNew ? true : $('#fa', d.el).checked };
      if (['branch_manager', 'cashier', 'salesperson'].includes(v.role) && !v.branch_id) return toast('اختر فرع الموظف', true); const want = fl && fl.checked, em = want ? { email: $('#fe', d.el).value.trim(), password: $('#fw', d.el).value } : null; if (want && (!em.email || em.password.length < 8)) return toast('اكتب إيميل الدخول وكلمة مرور من 8 خانات', true);
      try {
        let x; if (!isNew) { if (want) await run('create_login', Object.assign({ staff_id: s.id }, em)); await run('save_row', 'staff', Object.assign({ id: s.id }, v)); }
        else if (live && !want) x = await run('add_seller', Object.assign(noPh(v), { register_id: reg ? reg.id : null }));
        else { x = live ? await run('create_staff', Object.assign(noPh(v), em)) : await run('save_row', 'staff', v); if (reg) await run('set_register_staff', reg.id, K.staffOf(reg.id).map(z => z.id).concat(x.id)); }
        if (isNew && x && x.id && photo && !x.photo_url) await run('save_row', 'staff', { id: x.id, photo_url: photo }); { const wo = fr.value === 'salesperson' && $('#fwa', d.el).checked, sid = isNew ? x && x.id : s.id; if (sid && wo !== !!s.wa_only) await run('save_row', 'staff', { id: sid, wa_only: wo }); { const ws = fr.value === 'branch_manager' && $('#fwsl', d.el).checked; if (sid && ws !== !!s.wa_seller) await run('save_row', 'staff', { id: sid, wa_seller: ws }); } const po = isP(); if (sid && po !== !!s.partner) await run('save_row', 'staff', { id: sid, partner: po }); const sd = $('#fsd', d.el).value || null; if (sid && sd !== (s.start_date || null)) await run('save_row', 'staff', { id: sid, start_date: sd }); const jb = $('#fjob', d.el).value.trim() || null; if (sid && jb !== (s.job_title || null)) await run('save_row', 'staff', { id: sid, job_title: jb }); }
        d.close(); toast(isNew ? 'انضاف ' + name + (reg ? ' إلى ' + reg.name : '') : 'انحفظ'); render();
      } catch (e) { }
    };
    const rp = $('#rp', d.el); if (rp) rp.onclick = () => {
      const w = modal('<h2>كلمة مرور جديدة</h2><p class="mute">' + esc(s.full_name) + '</p><label class="f">كلمة المرور (8 خانات أو أكثر)<span class="pwin"><input id="nw" dir="ltr" autocomplete="off" spellcheck="false" placeholder="اكتب كلمة المرور الجديدة"><button type="button" class="btn sm ghost" id="nwg" title="اقتراح كلمة مرور">اقتراح</button></span></label><div class="row end"><button class="btn" data-close>إلغاء</button><button class="btn pri" id="ok">حفظ</button></div>');
      const nw = $('#nw', w.el); setTimeout(() => nw.focus(), 60);
      $('#nwg', w.el).onclick = () => { nw.value = easyPass(); nw.focus(); };
      $('#ok', w.el).onclick = async () => { const pw = nw.value; if (pw.length < 8) return toast('كلمة المرور لازم 8 خانات أو أكثر', true); if (weakPass(pw)) return toast('هذي أول كلمة يجربها أي أحد، غيّر فيها شي', true); try { await run('set_password', { staff_id: s.id, password: pw }); w.close(); toast('تغيرت كلمة المرور'); } catch (e) { } };
    };
  }
  K.staffDialog = staffDialog;
  Views.staff_bind = m => { const srp = $('#stRep', m); if (srp) srp.onclick = staffReportPick; const tq = $('#tmQ', m); if (tq) tq.oninput = () => { ui.tmQ = tq.value; clearTimeout(ui.tmT); ui.tmT = setTimeout(() => { App.keepScroll = true; render(); const x = $('#tmQ'); if (x) { x.focus(); x.setSelectionRange(x.value.length, x.value.length); } }, 220); }; $$('#tmF [data-v]', m).forEach(b => b.onclick = () => { ui.tmR = b.dataset.v; App.keepScroll = true; render(); }); $$('.tmph', m).forEach(a => a.onclick = e => e.stopPropagation()); $$('.tmc[data-st]', m).forEach(c => c.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); c.click(); } }); $$('[data-t]', m).forEach(b => b.onclick = () => { ui.sfTab = b.dataset.t; render(); }); $$('[data-st]', m).forEach(r => r.onclick = () => staffDialog(st().staff.find(s => s.id === r.dataset.st))); const n = $('#newSt', m); if (n) n.onclick = () => staffDialog(); const rt = $('#rates', m); if (rt) rt.onclick = ratesDialog; const lg = $('#logins', m); if (lg) lg.onclick = loginsDialog;  const r2_ = $('#rates2', m); if (r2_) r2_.onclick = () => $('#rates', m).click(); };
  Views.mine = () => {
    const p = ui.mineP || (ui.mineP = qNowP());
    const own = st().sales.filter(s => s.salesperson_id === me().id && K.inPeriod(s.at, p)), net = netOf(own), r = { count: own.filter(x => x.kind === 'invoice').length, net, com: r2(net * (+me().commission_rate || 0) / 100) };
    const list = own.slice().sort((a, b) => b.at < a.at ? -1 : 1).slice(0, 50);
    return K.head('مبيعاتي وعمولتي', esc(branchName(me().branch_id)), '<a class="btn pri" href="#leaders">' + icon('leaders') + 'ترتيبي بين البائعين</a>') + periodChips(p, np => { ui.mineP = np; render(); }) +
      '<div class="grid g3" style="margin-top:12px"><div class="card kpi hero"><div class="l">عمولتي (' + me().commission_rate + '%)</div><div class="v">' + sar(r.com) + '</div></div><div class="card kpi"><div class="l">مبيعاتي قبل الضريبة</div><div class="v">' + sar(r.net) + '</div></div><div class="card kpi"><div class="l">عدد الفواتير</div><div class="v num">' + r.count + '</div></div></div>' +
      '<div class="card" style="margin-top:14px"><h2>آخر فواتيري</h2>' + table(['الرقم', 'الوقت', 'الإجمالي'], list.map(s => tr(['<b class="num">' + esc(s.no) + '</b>', dt(s.at), sar(s.kind === 'invoice' ? s.total : -s.total)]))) + '</div>';
  };

  // ================= التقارير =================
  const repTabs = t => can('cashier') ? '' : '<div class="tabs" style="margin-bottom:12px"><button data-rt="sales" class="' + (t === 'sales' ? 'on' : '') + '">المبيعات</button><button data-rt="z" class="' + (t === 'z' ? 'on' : '') + '">إقفالات الكاشير</button>' + (can('admin', 'accountant', 'branch_manager') ? '<button data-rt="wa">' + icon('wa') + 'طلبات الواتساب</button>' : '') + '</div>';
  // الأصناف: بطاقات مرتبة بترتيب، مع حصة كل صنف وربحه وهامشه، وترتيب وبحث وعرض شبكة أو قائمة
  function itemsCard(pRows) {
    const so = ui.rpIS || 'v', vw = ui.rpIV || 'grid', lim = ui.rpIN || 24, prof = v => r2(v.v / 1.15 - v.c);
    const rows = pRows.slice().sort((a, b) => so === 'q' ? b[1].q - a[1].q : so === 'p' ? prof(b[1]) - prof(a[1]) : so === 'm' ? (prof(b[1]) / (b[1].v || 1)) - (prof(a[1]) / (a[1].v || 1)) : b[1].v - a[1].v);
    const tot = r2(pRows.reduce((a, r) => a + r[1].v, 0)), mx = Math.max(1, ...pRows.map(r => r[1].v)), totP = r2(pRows.reduce((a, r) => a + prof(r[1]), 0));
    if (!pRows.length) return '<section class="rpc rpitems"><header><h2>الأصناف</h2></header><div class="empty">ما فيه أصناف مباعة في هذي الفترة</div></section>';
    const best = (f, l, ic) => { const r = pRows.slice().sort((a, b) => f(b[1]) - f(a[1]))[0]; return '<div class="rpib"><span class="rpibi">' + icon(ic) + '</span><div><small>' + l + '</small><b>' + esc(r[0]) + '</b></div></div>'; };
    const SO = [['v', 'الأكثر مبيعاً'], ['q', 'الأكثر كمية'], ['p', 'الأعلى ربحاً'], ['m', 'أعلى هامش']];
    const card = ([k, v], i) => { const p = prod(v.pid) || { name: k }, pr = prof(v), mg = v.v > 0 ? pr / (v.v / 1.15) * 100 : 0, sh = tot > 0 ? v.v / tot * 100 : 0, unit = p.unit || '';
      return '<article class="rpi' + (i < 3 ? ' tp t' + (i + 1) : '') + '" style="--i:' + Math.min(i, 14) + ';--w:' + (v.v / mx * 100).toFixed(1) + '%" data-q="' + esc((k + ' ' + (p.category || '')).toLowerCase()) + '" tabindex="0"><span class="rpirk num">' + (i + 1) + '</span>' +
        '<div class="rpih">' + swatch(p, '', '') + '<div class="rpin"><b>' + esc(k) + '</b><small>' + esc(p.category || 'بدون فئة') + '</small></div></div>' +
        '<div class="rpiv"><b class="num">' + money(v.v) + '</b><em>ر.س</em><span class="rpish num">' + sh.toFixed(1) + '%</span></div><div class="rpibar"><i></i></div>' +
        '<div class="rpif"><span>' + icon('stock') + '<b class="num">' + qtyf(v.q) + '</b> ' + esc(unit) + '</span><span class="' + (pr >= 0 ? 'ok' : 'bad') + '">' + icon('percent') + 'ربح <b class="num">' + money(pr) + '</b></span>' + (v.c > 0 ? '<span class="mg ' + (mg >= 40 ? 'hi' : mg >= 20 ? 'md' : 'lo') + ' num">' + mg.toFixed(0) + '%</span>' : '<span class="nc" title="ما له رأس مال مسجل">بدون رأس مال</span>') + '</div></article>'; };
    return '<section class="rpc rpitems rpi2"><header><h2>الأصناف</h2><span><span class="num">' + pRows.length + '</span> صنف · <span class="num">' + money(tot) + '</span> ر.س · ربح <span class="num">' + money(totP) + '</span></span></header>' +
      '<div class="rpibs">' + best(v => v.v, 'الأكثر مبيعاً', 'star') + best(v => v.q, 'الأكثر كمية', 'stock') + best(prof, 'الأعلى ربحاً', 'percent') + '</div>' +
      '<div class="rpit"><label class="rpiq">' + icon('search') + '<input id="rpIQ" placeholder="ابحث عن صنف أو فئة" autocomplete="off"></label><div class="rpiso">' + SO.map(([k, l]) => '<button data-is="' + k + '" class="' + (so === k ? 'on' : '') + '">' + l + '</button>').join('') + '</div><div class="rpivw"><button data-iv="grid" class="' + (vw === 'grid' ? 'on' : '') + '" aria-label="شبكة">' + icon('grid') + '</button><button data-iv="list" class="' + (vw === 'list' ? 'on' : '') + '" aria-label="قائمة">' + icon('list') + '</button></div></div>' +
      '<div class="rpig ' + vw + '" id="rpIG">' + rows.slice(0, lim).map(card).join('') + '</div><p class="rpie" id="rpIE" hidden>ما فيه صنف بهالاسم</p>' +
      (rows.length > lim ? '<button class="btn rpimore" id="rpIM">' + icon('down') + 'عرض الباقي (' + (rows.length - lim) + ' صنف)</button>' : '') + '</section>';
  }
  Views.reports = () => {
    if (can('cashier') || ui.rpT === 'z') return K.head(can('cashier') ? 'إقفالات الكاشير' : 'التقارير') + repTabs('z') + K.closings();
    const p = ui.rpP || (ui.rpP = periodOf('7d')); const bid = ui.rpB || '';
    const list = K.salesIn(p, bid); const inv = list.filter(s => s.kind === 'invoice');
    const ids = new Set(list.map(s => s.id)); const items = st().sale_items.filter(i => ids.has(i.sale_id));
    const sign = i => (st().sales.find(s => s.id === i.sale_id) || {}).kind === 'credit_note' ? -1 : 1;
    const byP = {}; items.forEach(i => { const k = i.name; byP[k] = byP[k] || { q: 0, v: 0, c: 0, pid: i.product_id, n: 0 }; byP[k].n++; byP[k].q += sign(i) * i.qty; byP[k].v += sign(i) * i.line_total; byP[k].c += sign(i) * i.qty * i.unit_cost; });
    const byCat = {}; items.forEach(i => { const c = prod(i.product_id).category || 'أخرى'; byCat[c] = r2((byCat[c] || 0) + sign(i) * i.line_total); });
    const byDay = {}; list.forEach(s => { const k = localDay(s.at); byDay[k] = r2((byDay[k] || 0) + (s.kind === 'invoice' ? +s.total : -s.total)); });
    const hours = {}; inv.forEach(s => { const h = new Date(s.at).getHours(); hours[h] = (hours[h] || 0) + 1; });
    const net = r2(list.reduce((a, s) => a + (s.kind === 'invoice' ? +s.subtotal : -s.subtotal), 0));
    const cogs = r2(items.reduce((a, i) => a + sign(i) * i.qty * i.unit_cost, 0));
    const R = K.reportData(p, bid); const pRows = Object.entries(byP).sort((a, b) => b[1].v - a[1].v);
    const M = v => '<b class="num">' + money(v) + '</b><i>ر.س</i>', sh = v => R.net > 0 ? Math.max(0, Math.min(100, v / R.net * 100)) : 0, avg = R.inv ? r2(R.net / R.inv) : 0, mg = R.base ? (R.profit / R.base * 100) : 0;
    const pn = p.key === 'custom' ? p.from + ' إلى ' + p.to : K.periodName(p), bn = bid ? branchName(bid) : 'كل الفروع';
    const split = [['cash', 'النقد', R.cash, 'cash'], ['card', 'الشبكة', R.card, 'card'], ['other', 'طرق أخرى', R.other, 'wallet']];
    const card = (t, sub, body, cls) => '<section class="rpc ' + (cls || '') + '"><header><h2>' + t + '</h2>' + (sub ? '<span>' + sub + '</span>' : '') + '</header>' + body + '</section>';
    const days = Object.entries(byDay).sort(), dmx = Math.max(1, ...days.map(d => d[1])), dtop = days.findIndex(d => d[1] === dmx);
    const dayChart = days.length ? '<div class="rpch">' + days.map(([k, v], i) => '<div class="' + (i === dtop ? 'mx' : '') + '" title="' + esc(K.dshort(k + 'T12:00')) + ': ' + money(v) + ' ر.س"><span class="num">' + (v >= 1000 ? (v / 1000).toFixed(1) + 'k' : Math.round(v)) + '</span><i style="height:' + Math.max(3, Math.max(0, v) / dmx * 100).toFixed(1) + '%"></i><small>' + (days.length > 5 ? '<span class="dl">' + esc(K.dshort(k + 'T12:00')) + '</span><span class="ds num">' + +k.slice(8) + '</span>' : esc(K.dshort(k + 'T12:00'))) + '</small></div>').join('') + '</div>' : '<div class="empty">ما فيه مبيعات في هذي الفترة</div>';
    return K.head('التقارير', '', (can('admin', 'accountant') ? '<button class="btn" id="rpMon">' + icon('spark') + 'التقرير الشهري</button>' : '') + '<button class="btn pri" id="rpDoc">' + icon('reports') + 'تقرير PDF للإدارة</button>' + exportBtn('التقارير')) + repTabs('sales') +
      '<div class="rp"><div class="rpbar"><div class="rpper">' + periodChips(p, np => { ui.rpP = np; render(); }, 1) + '</div>' + (visibleBranches().length > 1 ? '<div class="rpbr">' + branchSelect('rpB', bid, true) + '</div>' : '') + '</div>' +
      '<section class="rphero"><div class="rph1"><span class="rpl">صافي المبيعات، ' + esc(pn) + '، ' + esc(bn) + '</span><div class="rpbig">' + M(R.net) + '</div><span class="rps">شامل الضريبة. قبل الضريبة <b class="num">' + money(R.base) + '</b>، والضريبة <b class="num">' + money(R.vat) + '</b></span>' +
        '<div class="rpstack" aria-hidden="true">' + split.map(([k, , v]) => '<i class="s-' + k + '" style="width:' + sh(v).toFixed(1) + '%"></i>').join('') + '</div></div>' +
        '<div class="rph2">' + split.map(([k, t, v, ic]) => '<div class="s-' + k + '"><span class="rpl"><i class="dot"></i>' + t + '</span><div class="rpv">' + M(v) + '</div><small><span class="num">' + sh(v).toFixed(0) + '%</span> من المبيعات</small></div>').join('') + '</div></section>' +
      '<div class="rpk">' +
        '<div class="rpkc ok"><span class="rpl">الربح</span><div class="rpv">' + M(R.profit) + '</div><small>هامش <span class="num">' + mg.toFixed(1) + '%</span> بعد تكلفة البضاعة</small></div>' +
        '<div class="rpkc"><span class="rpl">تكلفة البضاعة</span><div class="rpv">' + M(R.cogs) + '</div><small>رأس مال الأصناف المباعة</small></div>' +
        '<div class="rpkc' + (R.ret ? ' bad' : '') + '"><span class="rpl">المرتجعات</span><div class="rpv">' + M(R.ret) + '</div><small><span class="num">' + R.rets + '</span> ' + (R.rets === 1 ? 'مرتجع' : 'مرتجعات') + '</small></div>' +
        '<div class="rpkc"><span class="rpl">الفواتير</span><div class="rpv"><b class="num">' + R.inv + '</b><i>فاتورة</i></div><small>متوسط الفاتورة <span class="num">' + money(avg) + '</span> ر.س</small></div></div>' +
      (R.nocost > 0 ? '<div class="rpnote">' + icon('note') + '<span>' + K.costNote(R) + '</span></div>' : '') +
      '<div class="rpgrid">' + card(days.length > 1 ? 'المبيعات حسب اليوم' : 'المبيعات', days.length ? '<span class="num">' + days.length + '</span> ' + (days.length === 1 ? 'يوم' : 'أيام') : '', dayChart, 'wide') +
        card('طرق الدفع', '', bars(R.ways.map(w => [w.name, w.net]), 'g')) + card('الفروع', '', bars(visibleBranches().filter(b => !bid || b.id === bid).map(b => [b.name, K.netSales(list.filter(s => s.branch_id === b.id))]).sort((a, b) => b[1] - a[1]))) +
        card('مبيعات الموظفين', '', bars(R.team.map(t => [t.name, t.net]))) +
        (() => { const O = !bid && K.isGlobal() && K.online ? K.online(p.from, p.to) : null; return O ? card('طلبات أونلاين (الواتساب)', '<span class="num">' + money(O.total) + '</span> ر.س · <span class="num">' + O.n + '</span> طلب', bars(O.sellers.map(x => [x.name, r2(x.total)])) + '<div class="row" style="margin-top:10px;justify-content:space-between;align-items:center"><small class="mute">المجموع مع الفروع <b class="num">' + money(r2(R.net + O.total)) + '</b> ر.س</small><button class="btn sm" id="rpWa">' + icon('reports') + 'تقرير الواتساب الكامل</button></div>') : ''; })() + card('حسب الفئة', '', bars(Object.entries(byCat).sort((a, b) => b[1] - a[1]), 'g')) +
        card('أوقات الذروة', 'عدد الفواتير بالساعة', bars(Object.entries(hours).sort((a, b) => a[0] - b[0]).map(([h, c]) => [h + ':00', c, c]), 'g'), 'wide') + '</div>' +
      itemsCard(pRows) + '</div>';
  };
  Views.reports_bind = m => {
    $$('[data-is]', m).forEach(b => b.onclick = () => { ui.rpIS = b.dataset.is; App.keepScroll = true; render(); });
    $$('[data-iv]', m).forEach(b => b.onclick = () => { ui.rpIV = b.dataset.iv; App.keepScroll = true; render(); });
    { const im = $('#rpIM', m); if (im) im.onclick = () => { ui.rpIN = 9999; App.keepScroll = true; render(); }; }
    { const q = $('#rpIQ', m), g = $('#rpIG', m); if (q && g) q.oninput = () => { const t = q.value.trim().toLowerCase(); let n = 0; $$('.rpi', g).forEach(c => { const on = !t || c.dataset.q.includes(t); c.hidden = !on; if (on) n++; }); $('#rpIE', m).hidden = !!n; }; } $$('[data-rt]', m).forEach(b => b.onclick = () => { if (b.dataset.rt === 'wa') { ui.waTab = 'rep'; location.hash = 'wa'; return; } ui.rpT = b.dataset.rt; render(); }); const wr = $('#rpWa', m); if (wr) wr.onclick = () => { ui.waTab = 'rep'; location.hash = 'wa'; }; if (can('cashier') || ui.rpT === 'z') return K.closingsBind(m); $('#rpDoc', m).onclick = () => K.salesReport(ui.rpP, ui.rpB || ''); const mo = $('#rpMon', m); if (mo) mo.onclick = K.monthlyPick; const b = $('#rpB', m); if (b) b.onchange = () => { ui.rpB = b.value; render(); }; };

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
    const fx = K.fx, T = { asset: 'أصول', liability: 'التزامات', equity: 'حقوق ملكية', revenue: 'إيرادات', expense: 'مصروفات' };
    const TI = { asset: 'wallet', liability: 'note', equity: 'key', revenue: 'up', expense: 'expenses' }, TC = { asset: '#4d7488', liability: '#a07850', equity: '#7a6896', revenue: '#4f8a63', expense: '#a65a5a' };
    const M = v => '<b class="num">' + money(v) + '</b>', csv = h => '<div hidden>' + h + '</div>';
    const tile = (ic, c) => '<span class="shbi" style="--h:' + c + '">' + icon(ic) + '</span>';
    let body = '';
    if (tab === 'tb') {
      const rows = st().accounts.filter(a => a.parent_code).map(a => { const [d, c] = sum(allLines, a.code); return [a, d, c]; }).filter(r => r[1] || r[2]);
      const td = r2(rows.reduce((x, r) => x + r[1], 0)), tc = r2(rows.reduce((x, r) => x + r[2], 0)), ok = Math.abs(td - tc) < 0.01, mx = Math.max(1, ...rows.map(r => Math.max(r[1], r[2])));
      const grp = Object.keys(T).map(t => [t, rows.filter(r => r[0].type === t)]).filter(g => g[1].length);
      body = fx.sec('acc', 'ميزان المراجعة', 'الأرصدة التراكمية لكل حساب حتى <bdi class="num">' + esc(p.to) + '</bdi>. المدين لازم يساوي الدائن.', '<span class="shlive' + (ok ? '' : ' bad') + '"><i></i>' + (ok ? 'متوازن' : 'غير متوازن') + '</span>') +
        '<div class="shstat">' + fx.ring(ok ? 100 : Math.min(td, tc) / Math.max(td, tc, 1) * 100, ok ? 'متوازن' : 'توازن', ok ? 'ok' : 'short') + fx.stat('up', 'إجمالي المدين', money(td), 'ر.س') + fx.stat('down', 'إجمالي الدائن', money(tc), 'ر.س') + fx.stat('list', 'الحسابات المتحركة', rows.length, 'حساب') + '</div>' +
        (rows.length ? '<div class="shlist">' + grp.map(([t, l], gi) => { const gd = r2(l.reduce((x, r) => x + r[1] - r[2], 0));
          return fx.day(TI[t], T[t], '<span class="num">' + l.length + '</span> حساب، الصافي <b class="num">' + money(Math.abs(gd)) + '</b> ' + (gd >= 0 ? 'مدين' : 'دائن'), l.map(([a, d, c], i) => { const b = r2(d - c), k = Math.abs(b) < 0.005 ? 'ok' : b > 0 ? 'dr' : 'cr';
            return '<div class="shr fxr fxtb k-' + k + '" style="--h:' + TC[t] + ';--i:' + (gi * 4 + i) + '"><span class="shb">' + tile(TI[t], TC[t]) + '<span class="shbt"><b>' + esc(a.name) + '</b><small>حساب <span class="num">' + esc(a.code) + '</span></small></span></span>' +
              '<span class="fxv"><small>مدين</small>' + M(d) + '<i class="shbar"><i style="--w:' + Math.max(d ? 3 : 0, d / mx * 100).toFixed(1) + '%"></i></i></span>' +
              '<span class="fxv cr"><small>دائن</small>' + M(c) + '<i class="shbar"><i style="--w:' + Math.max(c ? 3 : 0, c / mx * 100).toFixed(1) + '%"></i></i></span>' +
              '<span class="shd">' + (k === 'ok' ? icon('check') + '<b>صفر</b>' : '<b class="num">' + money(Math.abs(b)) + '</b><small>' + (k === 'dr' ? 'مدين' : 'دائن') + '</small>') + '</span></div>'; }).join('')); }).join('') +
          '<div class="fxtot' + (ok ? '' : ' bad') + '"><span>' + icon(ok ? 'check' : 'odd') + '<b>الإجمالي</b>' + (ok ? 'المدين يساوي الدائن' : 'فيه فرق <b class="num">' + money(Math.abs(td - tc)) + '</b>') + '</span><span><small>مدين</small>' + M(td) + '</span><span><small>دائن</small>' + M(tc) + '</span></div></div>'
          : '<div class="shempty">' + icon('acc') + '<b>ما فيه حركة على الحسابات حتى هالتاريخ</b></div>') +
        csv(table(['الحساب', 'مدين', 'دائن', 'الرصيد'], rows.map(([a, d, c]) => tr([a.code + ' ' + esc(a.name), money(d), money(c), money(Math.abs(d - c)) + ' ' + (d >= c ? 'مدين' : 'دائن')]))));
    } else if (tab === 'pl') {
      const bal = code => { const [d, c] = sum(lines, code); return r2(c - d); };
      const rev = bal('4100'), ret = -bal('4200'), cogs = -bal('5100'); const exps = st().accounts.filter(a => a.parent_code === '5300').map(a => [a.name, -bal(a.code)]).filter(x => x[1]); const diff = -bal('5400');
      const netS = r2(rev - ret), gross = r2(netS - cogs), opex = r2(exps.reduce((a, x) => a + x[1], 0) + diff), np = r2(gross - opex), base = Math.max(1, Math.abs(rev));
      const L = [['المبيعات', rev, 'up'], ['مردودات المبيعات', -ret, 'ret'], ['صافي المبيعات', netS, 'invoices', '=', 1], ['تكلفة البضاعة المباعة', -cogs, 'stock'], ['مجمل الربح', gross, 'percent', '=', 1]].concat(exps.map(x => [x[0], -x[1], 'expenses'])).concat([['فروقات الكاشير', -diff, 'odd'], ['صافي الربح', np, 'star', '=', 2]]).map(x => x[3] ? x : [x[0], x[1], x[2], x[1] < 0 || (x[1] === 0 && x[2] !== 'up') ? '−' : '+']);
      body = fx.sec('reports', 'قائمة الدخل', 'من <bdi class="num">' + esc(p.from) + '</bdi> إلى <bdi class="num">' + esc(p.to) + '</bdi>. تنزل من المبيعات لين صافي الربح.') +
        '<div class="shstat">' + fx.ring(netS > 0 ? np / netS * 100 : 0, 'هامش صافي', np >= 0 ? 'ok' : 'short') + fx.stat('invoices', 'صافي المبيعات', money(netS), 'ر.س') + fx.stat('percent', 'مجمل الربح', money(gross), 'ر.س', gross >= 0 ? 'ok' : 'short') + fx.stat('star', 'صافي الربح', money(np), 'ر.س', np >= 0 ? 'ok' : 'short') + '</div>' +
        '<div class="fxpl">' + L.map((x, i) => { const v = x[1], t = x[4], k = t ? (v >= 0 ? 'ok' : 'short') : v < 0 ? 'neg' : 'pos';
          return '<div class="shr fxr fxpr' + (t ? ' tot t' + t : '') + ' k-' + k + '" style="--i:' + i + ';--h:' + (t ? 'var(--brand)' : v < 0 ? '#a65a5a' : '#4f8a63') + '"><span class="fxop">' + x[3] + '</span><span class="shb">' + tile(x[2], t ? 'var(--brand)' : v < 0 ? '#a65a5a' : '#4f8a63') + '<span class="shbt"><b>' + esc(x[0]) + '</b>' + (t ? '<small><span class="num">' + (netS ? Math.round(v / (netS || 1) * 100) : 0) + '%</span> من صافي المبيعات</small>' : '') + '</span></span>' +
            '<span class="fxv"><i class="shbar"><i style="--w:' + Math.min(100, Math.max(v ? 2 : 0, Math.abs(v) / base * 100)).toFixed(1) + '%"></i></i></span><span class="fxam">' + M(t ? v : Math.abs(v)) + '<i>ر.س</i></span></div>'; }).join('') + '</div>' +
        csv(table(['البند', 'المبلغ'], L.map(x => tr([esc(x[0]), money(x[1])]))));
    } else if (tab === 'vat') {
      const [od, oc] = sum(lines, '2200'), [id, ic] = sum(lines, '1300'); const out = r2(oc - od), inp = r2(id - ic), due = r2(out - inp), mx = Math.max(1, out, inp);
      body = fx.sec('percent', 'ملخص الضريبة', 'ضريبة القيمة المضافة من <bdi class="num">' + esc(p.from) + '</bdi> إلى <bdi class="num">' + esc(p.to) + '</bdi>.') +
        '<div class="fxvat"><div class="fxvc k-out"><span class="shbi" style="--h:#4f8a63">' + icon('invoices') + '</span><small>ضريبة المخرجات</small><b class="num">' + money(out) + '</b><em>على المبيعات</em><i class="shbar"><i style="--w:' + (out / mx * 100).toFixed(1) + '%"></i></i></div>' +
        '<div class="fxvop">−</div><div class="fxvc k-in"><span class="shbi" style="--h:#4d7488">' + icon('purchases') + '</span><small>ضريبة المدخلات</small><b class="num">' + money(inp) + '</b><em>المشتريات والمصروفات</em><i class="shbar"><i style="--w:' + (inp / mx * 100).toFixed(1) + '%"></i></i></div>' +
        '<div class="fxvop">=</div><div class="fxvc hero' + (due < 0 ? ' k-back' : '') + '"><span class="shbi">' + icon(due >= 0 ? 'bank' : 'wallet') + '</span><small>' + (due >= 0 ? 'المستحق للهيئة' : 'رصيد مسترد') + '</small><b class="num">' + money(Math.abs(due)) + '</b><em>ر.س</em></div></div>' +
        '<div class="fxnote">' + icon('note') + '<span>هذا ملخص يساعدك، والإقرار نفسه يرفعه المحاسب في بوابة الهيئة.</span></div>' +
        csv(table(['البند', 'المبلغ'], [tr(['ضريبة المخرجات', money(out)]), tr(['ضريبة المدخلات', money(inp)]), tr([due >= 0 ? 'المستحق للهيئة' : 'رصيد مسترد', money(Math.abs(due))])]));
    } else if (tab === 'je') {
      const all = ents.slice().reverse().slice(0, 300), N = ui.jeN || 20, vis = all.slice(0, N), days = [];
      vis.forEach(e => { const g = days[days.length - 1]; if (g && g.d === e.date) g.l.push(e); else days.push({ d: e.date, l: [e] }); });
      const amt = e => r2(linesOf(e).reduce((a, l) => a + (+l.debit || 0), 0)); let n = 0;
      body = fx.sec('note', 'القيود اليومية', 'كل قيد انسجل في الفترة. اضغط القيد يفتح لك حساباته.', '<span class="shlive"><i></i><span class="num">' + all.length + '</span> قيد</span>') +
        (vis.length ? '<div class="shlist">' + days.map(g => fx.day('cal', esc(fx.dayLbl(g.d)), '<span class="num">' + g.l.length + '</span> قيد، <b class="num">' + money(r2(g.l.reduce((a, e) => a + amt(e), 0))) + '</b> ر.س', g.l.map(e => { const ls = linesOf(e), c = e.branch_id ? fx.hue(e.branch_id) : 'var(--brand)';
          return '<div class="fxje"><button class="shr fxr fxjr" data-je="' + e.id + '" aria-expanded="false" style="--h:' + c + ';--i:' + (n++) + '"><span class="shb">' + tile('note', c) + '<span class="shbt"><b>' + esc(e.memo || 'قيد') + '</b><small>قيد <span class="num">' + esc(e.no) + '</span>، ' + esc(e.branch_id ? branchName(e.branch_id) : 'الإدارة') + '</small></span></span><span class="fxjn"><span class="num">' + ls.length + '</span> حسابات</span><span class="fxam">' + M(amt(e)) + '<i>ر.س</i></span><span class="sharr fxch" aria-hidden="true">' + '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>' + '</span></button>' +
            '<div class="fxjl" hidden>' + ls.map(l => '<div class="fxjli ' + (+l.debit ? 'dr' : 'cr') + '"><span class="fxjs">' + (+l.debit ? 'مدين' : 'دائن') + '</span><span class="fxjc"><span class="num">' + esc(l.account_code) + '</span> ' + esc(acc(l.account_code).name) + '</span><b class="num">' + money(+l.debit || +l.credit) + '</b></div>').join('') + '</div></div>'; }).join(''))).join('') + '</div>' +
          (all.length > N ? '<button class="shmore" id="jeMore">' + '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>' + 'عرض أقدم <span class="num">(' + Math.min(20, all.length - N) + ')</span></button>' : '') : '<div class="shempty">' + icon('note') + '<b>ما فيه قيود في هذي الفترة</b></div>') +
        csv(all.map(e => table(['القيد', 'الحساب', 'مدين', 'دائن'], linesOf(e).map(l => tr([esc(e.no + ' ' + (e.memo || '')), esc(l.account_code + ' ' + acc(l.account_code).name), l.debit ? money(l.debit) : '', l.credit ? money(l.credit) : ''])))).join(''));
    } else {
      const roots = st().accounts.filter(a => !a.parent_code), q = (ui.coaQ || '').trim();
      const kids = r => st().accounts.filter(a => a.parent_code === r.code);
      body = fx.sec('list', 'دليل الحسابات', 'شجرة الحسابات اللي تنبني عليها القيود. <span class="num">' + st().accounts.length + '</span> حساب.', '<label class="fxq">' + icon('search') + '<input id="coaQ" placeholder="ابحث برقم أو اسم الحساب" value="' + esc(q) + '" autocomplete="off"></label>') +
        '<div class="shstat fxcoa">' + Object.keys(T).map(t => '<div class="fxct" style="--h:' + TC[t] + '"><span>' + icon(TI[t]) + T[t] + '</span><b class="num">' + st().accounts.filter(a => a.type === t).length + '</b><i>حساب</i></div>').join('') + '</div>' +
        '<div class="shlist" id="coaL">' + roots.map((r, gi) => fx.day(TI[r.type] || 'list', '<span class="num">' + esc(r.code) + '</span> ' + esc(r.name), '<span class="fxtp" style="--h:' + TC[r.type] + '">' + (T[r.type] || '') + '</span>', kids(r).map((a, i) => '<div class="shr fxr fxca" data-q="' + esc((a.code + ' ' + a.name).toLowerCase()) + '" style="--h:' + TC[a.type] + ';--i:' + (gi * 3 + i) + '"><span class="fxcode num">' + esc(a.code) + '</span><span class="shb"><span class="shbt"><b>' + esc(a.name) + '</b><small>تحت ' + esc(r.name) + '</small></span></span><span class="fxtp">' + T[a.type] + '</span></div>').join(''))).join('') + '</div><p class="shempty" id="coaE" hidden>' + icon('search') + '<b>ما فيه حساب بهالاسم</b></p>' +
        csv(table(['الرمز', 'الحساب', 'النوع'], st().accounts.map(a => tr([a.code, esc(a.name), T[a.type]]))));
    }
    if (note && tab !== 'coa') body = note;
    const TABS = [['tb', 'ميزان المراجعة', 'acc'], ['pl', 'قائمة الدخل', 'reports'], ['vat', 'ملخص الضريبة', 'percent'], ['je', 'القيود اليومية', 'note'], ['coa', 'دليل الحسابات', 'list']];
    return K.head('المحاسبة', '', exportBtn('المحاسبة')) + periodChips(p, np => { ui.acP = np; ui.jeN = 0; render(); }, 1) + '<div class="fxtabs">' + fx.seg(TABS, tab, 't', 'أقسام المحاسبة') + '</div><section class="card shlog fxac">' + body + '</section>';
  };
  Views.accounting_bind = m => {
    $$('[data-t]', m).forEach(b => b.onclick = () => { if (ui.acTab === b.dataset.t) return; ui.acTab = b.dataset.t; App.keepScroll = true; render(); });
    K.fx.glide($('.fxtabs .shseg', m), 'ac'); K.fx.tilt(m);
    $$('[data-je]', m).forEach(b => b.onclick = () => { const l = b.nextElementSibling, o = l.hidden; l.hidden = !o; b.setAttribute('aria-expanded', o); b.parentNode.classList.toggle('open', o); });
    const mo = $('#jeMore', m); if (mo) mo.onclick = () => { ui.jeN = (ui.jeN || 20) + 20; App.keepScroll = true; render(); };
    const q = $('#coaQ', m); if (q) q.oninput = () => { ui.coaQ = q.value; const t = q.value.trim().toLowerCase(); let n = 0; $$('.fxca', m).forEach(r => { const on = !t || r.dataset.q.includes(t); r.hidden = !on; if (on) n++; }); $$('#coaL .shday', m).forEach(d => { d.hidden = !!t && !$$('.fxca:not([hidden])', d).length; }); $('#coaE', m).hidden = !!n; };
    if (q && q.value) q.oninput();
  };

  // ================= الإعدادات =================
  Views.settings = () => {
    const s = st().settings; const tab = ui.seTab || 'co';
    let body;
    if (tab === 'co') {
      const G = [['بيانات المنشأة', 'تطلع على الفاتورة وتنرسل لهيئة الزكاة', [['company_name', 'اسم المنشأة', 1], ['company_name_en', 'الاسم بالإنجليزي'], ['vat_number', 'الرقم الضريبي (15 رقم)', 1, 'ltr'], ['cr_number', 'السجل التجاري (10 أرقام)', 1, 'ltr'], ['phone', 'الجوال', 0, 'ltr'], ['address', 'العنوان المختصر على الفاتورة']]],
        ['العنوان الوطني', 'كما هو في شهادة العنوان الوطني من سبل', [['city', 'المدينة', 1], ['district', 'الحي', 1], ['street', 'الشارع', 1], ['building_no', 'رقم المبنى (4 أرقام)', 1, 'ltr'], ['postal_code', 'الرمز البريدي (5 أرقام)', 1, 'ltr'], ['additional_no', 'الرقم الفرعي (4 أرقام)', 0, 'ltr'], ['short_address', 'العنوان الوطني المختصر', 0, 'ltr']]],
        ['البيع', '', [['cashier_max_discount_pct', 'أقصى خصم للكاشير %', 0, 'ltr']]]];
      body = '<form id="sf" class="stack sfm"><div id="sfs"></div>' + G.map(([t, d, F]) => '<section class="sfg"><h3><span class="sfi">' + icon({ 'بيانات المنشأة': 'settings', 'العنوان الوطني': 'pos', 'البيع': 'cart' }[t] || 'note') + '</span><span>' + t + (d ? '<small>' + d + '</small>' : '') + '</span></h3><div class="grid g2">' + F.map(([k, l, r, dir]) => '<label class="f" data-fk="' + k + '"><span>' + l + (r ? '' : ' <span class="mute small">(اختياري)</span>') + '</span><input name="' + k + '" value="' + esc(s[k]) + '"' + (dir ? ' dir="ltr" inputmode="' + (k === 'phone' ? 'tel' : 'numeric') + '"' : '') + '><span class="fe"></span></label>').join('') + (t === 'البيع' ? '<label class="row" style="align-self:end;min-height:44px"><input type="checkbox" name="allow_negative_stock"' + (s.allow_negative_stock ? ' checked' : '') + ' style="width:20px;height:20px;min-height:0"> السماح بالبيع لو الكمية خلصت</label>' : '') + '</div></section>').join('') + '<div class="row end"><button class="btn pri">حفظ</button></div></form>';
    } else if (tab === 'br') {
      const regs = id => st().registers.filter(r => r.branch_id === id).length, ppl = id => st().staff.filter(x => x.active && K.worksIn(x, id)).length;
      body = '<div class="brgrid">' + st().branches.map(b => { const w = st().warehouses.find(w => w.branch_id === b.id), mg = st().staff.find(x => x.active && x.role === 'branch_manager' && x.branch_id === b.id);
        return '<article class="brc click" data-br="' + b.id + '" tabindex="0" role="button"><header><span class="brcode num" dir="ltr">' + esc(b.code) + '</span><span class="bred">' + icon('pen') + '</span></header><h3>' + esc(b.name) + '</h3><p class="brad">' + esc([b.city, b.address].filter(Boolean).join('، ') || 'بدون عنوان') + '</p>' +
          '<dl><div><dt>' + icon('stock') + '</dt><dd>' + esc(w ? w.name : 'بدون مستودع') + '</dd></div><div><dt>' + icon('staff') + '</dt><dd>' + (mg ? 'المدير ' + esc(mg.full_name) : '<span class="mute">بدون مدير</span>') + '</dd></div></dl>' +
          '<footer><span><b class="num">' + ppl(b.id) + '</b> موظف</span><span><b class="num">' + regs(b.id) + '</b> كاشير</span></footer></article>'; }).join('') +
        '<button class="brc brnew" id="newBr"><span>' + icon('plus') + '</span><b>فرع جديد</b><small>يتسوى معه مستودع خاص فيه</small></button></div><p class="small mute stnote">كل فرع له مستودع خاص يتسوى معه، وفيه مستودع رئيسي للكل.</p>';
    } else if (tab === 'ai') {
      body = aiBody();
    } else if (tab === 'wa') {
      body = waBody();
    } else if (tab === 'log') {
      body = logBody();
    } else if (tab === 'bak') {
      body = bakBody();
    } else if (tab === 'pay') {
      body = payBody();
    } else if (tab === 'inv') {
      body = receiptBody();
    } else if (API.live) {
      body = zatcaBody();
    } else {
      const n = st().sales.length;
      body = '<div class="stack"><div class="row"><span class="tag warn">غير مربوط</span><b>الربط مع منصة فاتورة (المرحلة الثانية)</b></div><p>النظام جاهز من الآن بالحقول اللي تحتاجها الهيئة: معرّف UUID لكل فاتورة، عدّاد الفواتير ICV لكل فرع، تسلسل الـ Hash بين الفواتير، ورمز QR للمرحلة الأولى. عدد المستندات المحفوظة: <b class="num">' + n + '</b>.</p>' +
        '<ol><li>تسجيل كل كاشير كجهاز في بوابة فاتورة وأخذ رمز التفعيل (OTP) — خطوة منك من بوابة الهيئة.</li><li>إصدار شهادة الامتثال (CSID) والتشفير لكل جهاز.</li><li>تحويل الفاتورة لصيغة XML (UBL 2.1) وتوقيعها رقمياً.</li><li>رفع الفواتير المبسطة للهيئة خلال 24 ساعة، والضريبية فورياً.</li></ol><p class="mute small">إلى أن يتم الربط، استمر على رواء للفواتير الرسمية.</p></div>';
    }
    if (tab === 'zid') body = K.zidSettings ? K.zidSettings() : '';
    if (tab === 'look') {
      const cur = opt().theme || 'blue', TH = [['blue', 'الأزرق الكلاسيكي', 'هوية كسوة قماش الأصلية', '#eff3f6', '#4a6b87', '#fdfeff', '#4a6b87'], ['glass', 'زجاجي', 'على طريقة أبل: خلفية ناعمة وكل شيء زجاج شفاف', '#eceef1', '#5c6068', 'rgba(255,255,255,.7)', '#2f3339'], ['silk', 'بيج حريري', 'بيج دافئ وبني شوكولاتة، نفس قماش صفحة الدخول', '#f4ebe2', '#3d2c24', '#fffaf5', '#3d2c24'], ['graphite', 'أبيض وجرافيت', 'أبيض نظيف وأسود فاخر، على طريقة الماركات العالمية', '#f5f5f7', '#1d1d1f', '#ffffff', '#1d1d1f'], ['night', 'ليلي وذهبي', 'داكن مريح للعين بلمسة ذهب', '#121519', '#0e1114', '#1b1f24', '#c8a96a'], ['ivory', 'عاجي وكحلي', 'دافي وراقي، كحلي مع خيط ذهبي', '#f6f3ed', '#22304a', '#fffdf9', '#22304a'], ['sage', 'زيتي هادي', 'أخضر زيتي هادي مثل الأقمشة الطبيعية', '#f3f4f0', '#45523f', '#ffffff', '#45523f']];
      body = '<h2 style="margin-top:0">شكل البرنامج</h2><p class="mute" style="margin-top:-4px">يتغير على كل الأجهزة والفروع. تقدر تغيره متى ما بغيت.</p><div class="thg">' + TH.map(([k, n, d, b, h, c, a]) => '<button class="thc' + (k === cur ? ' on' : '') + '" data-th="' + k + '" style="--b:' + b + ';--h:' + h + ';--c:' + c + ';--a:' + a + '"><span class="mk"><span class="h"></span><span class="g">' + '<i></i>'.repeat(6) + '</span><span class="ct"><u></u></span></span><b>' + n + (k === cur ? ' <span class="tag ok" style="margin:0;font-size:11.5px">المستخدم</span>' : '') + '</b><span>' + d + '</span></button>').join('') + '</div>';
    }
    const TABS = [['co', 'المنشأة'], ['br', 'الفروع'], ['pay', 'طرق الدفع'], ['inv', 'الفاتورة والكاشير'], ['ai', 'الذكاء الاصطناعي'], ['wa', 'واتساب الأعمال'], ['bak', 'النسخ الاحتياطي'], ['zatca', 'هيئة الزكاة'], ['zid', 'ربط زد'], ['look', 'المظهر'], ['log', 'سجل التعديلات']];
    const TI = { zid: ['zid', 'حالة طلبات زد من التجهيز'], co: ['settings', 'الاسم والرقم الضريبي والعنوان الوطني'], br: ['pos', 'الفروع والمستودعات اللي معها'], pay: ['card', 'الطرق اللي تظهر للكاشير'], inv: ['print', 'شكل الفاتورة والطباعة'], ai: ['spark', 'قراءة فواتير الشراء بالصور'], wa: ['wa', 'إرسال الفواتير للعملاء'], bak: ['sync', 'نسخة كل ليلة على Google Drive'], zatca: ['check', 'الربط الرسمي للفواتير'], look: ['eye', 'ألوان البرنامج'], log: ['hist', 'مين غيّر وش ومتى'] };
    const cur = TABS.find(t => t[0] === tab) || TABS[0];
    return K.head('الإعدادات') + '<div class="stl"><nav class="stnv" aria-label="أقسام الإعدادات">' + TABS.map(([k, l]) => '<button data-t="' + k + '" class="' + (tab === k ? 'on' : '') + '"' + (tab === k ? ' aria-current="page"' : '') + '><span class="sti">' + icon(TI[k][0]) + '</span><span class="stt"><b>' + l + '</b><small>' + TI[k][1] + '</small></span></button>').join('') + '</nav><div class="stm"><header class="sth"><span class="sti">' + icon(TI[cur[0]][0]) + '</span><div><h2>' + cur[1] + '</h2><p>' + TI[cur[0]][1] + '</p></div></header><div class="card stbody st-' + tab + '">' + body + '</div></div></div>';
  };
  // ---------- الربط مع هيئة الزكاة ----------
  const ENV = { sandbox: 'بيئة المطورين', simulation: 'ربط تجريبي', production: 'ربط رسمي' };
  const ZST = { signed: '<span class="tag warn">بانتظار الإرسال</span>', reported: '<span class="tag ok">وصلت للهيئة</span>', cleared: '<span class="tag ok">معتمدة من الهيئة</span>', warning: '<span class="tag warn">وصلت مع تنبيه</span>', rejected: '<span class="tag bad">مرفوضة</span>' };
  const zDev = id => st().zatca_devices.find(d => d.branch_id === id && d.status === 'active');
  // نفس فحص الخادم قبل الربط، حتى يعرف المالك الناقص قبل ما يطلب الرموز
  function zProblems() {
    const s = st().settings, t = k => String(s[k] || '').trim(), p = [];
    if (!/^3\d{13}3$/.test(t('vat_number')) || /^30{13}3$/.test(t('vat_number'))) p.push('الرقم الضريبي (15 رقم يبدأ وينتهي بـ 3)'); if (!/^\d{10}$/.test(t('cr_number'))) p.push('السجل التجاري (10 أرقام)'); if (!t('company_name')) p.push('اسم المنشأة');
    if (!t('street')) p.push('الشارع'); if (!/^\d{4}$/.test(t('building_no'))) p.push('رقم المبنى (4 أرقام)'); if (!t('district')) p.push('الحي'); if (!t('city')) p.push('المدينة'); if (!/^\d{5}$/.test(t('postal_code'))) p.push('الرمز البريدي (5 أرقام)'); return p;
  }
  function zatcaBody() {
    const s = st().settings, bad = zProblems(), B = st().branches, live = B.filter(b => (zDev(b.id) || {}).env === 'production').length;
    const z = API.lazy('zatca', [], render); const d = z.data;
    const H = ['الفرع', 'الحالة', 'الشهادة تنتهي', ''], D = ['الفاتورة', 'الفرع', 'الربط', 'الحالة', 'ملاحظة الهيئة', ''];
    return '<div class="stack"><div class="zhero"><span class="zring" style="--p:' + Math.round(live / Math.max(1, B.length) * 100) + '"><b class="num">' + live + '</b><small>من ' + B.length + '</small></span><div><h2>' + (live === B.length ? 'كل الفروع مربوطة رسمياً' : live ? live + ' من ' + B.length + ' فروع مربوطة رسمياً' : 'الفروع غير مربوطة رسمياً للحين') + '</h2><p>الربط للبرنامج نفسه، مرة وحدة لكل فرع. كل كمبيوتر أو جوال يدخل بحساب الفرع يشتغل على نفس الربط، وما يحتاج أي إعداد.</p></div>' + (API.live ? '<button class="btn pri" id="zall"' + (bad.length ? ' disabled' : '') + '>' + (live === B.length ? 'تجديد الربط' : 'ربط الفروع') + '</button>' : '') + '</div>' +
      (bad.length ? '<div class="zkbar bad"><b>كمّل بيانات المنشأة قبل الربط</b><span>الناقص: ' + bad.join('، ') + '</span><span class="row"><button class="btn sm" data-t="co">فتح بيانات المنشأة</button></span></div>' : '<p class="mute small" style="margin:0">' + esc(s.company_name) + '، الرقم الضريبي ' + '<span class="num">' + esc(s.vat_number) + '</span>، السجل <span class="num">' + esc(s.cr_number) + '</span>. تأكد إنها مطابقة لشهادة ضريبة القيمة المضافة.</p>') +
      '<div class="zbr">' + B.map(b => { const v = zDev(b.id), c = v ? v.env === 'production' ? 'ok' : 'warn' : 'no'; return '<article class="zbc ' + c + '"><header><b>' + esc(b.name) + '</b><span class="zst"><i></i>' + (v ? ENV[v.env] : 'غير مربوط') + '</span></header><p>' + (v && v.cert_expires_at ? 'الشهادة تنتهي ' + dt(v.cert_expires_at) : v ? 'الشهادة سارية' : 'ما فيه شهادة للحين') + '</p>' + (API.live ? '<button class="btn sm' + (v ? '' : ' pri') + '" data-onb="' + b.id + '"' + (bad.length ? ' disabled' : '') + '>' + (v ? v.env === 'production' ? 'تجديد' : 'تحويل لرسمي' : 'ربط') + '</button>' : '') + '</article>'; }).join('') + '</div>' +
      '<div class="zhow"><div><span class="zhi">' + icon('invoices') + '</span><b>فاتورة الكاشير للأفراد</b><span>تنطبع فوراً، وتوصل للهيئة لحالها خلال لحظات.</span></div><div><span class="zhi">' + icon('check') + '</span><b>فاتورة المنشآت الضريبية</b><span>تعتمدها الهيئة أولاً خلال ثواني، وبعدها تنفتح الطباعة والواتساب.</span></div><div><span class="zhi">' + icon('sync') + '</span><b>إذا انقطع الاتصال بالهيئة</b><span>البيع يتسجل، والنظام يعيد الإرسال كل 10 دقائق.</span></div></div>' +
      '<div class="row between"><h2>الفواتير المرسلة</h2>' + (API.live ? '<button class="btn sm" id="zfl">إرسال المتأخر الآن</button>' : '') + '</div>' +
      (z.loading ? '<div class="empty">جاري التحميل…</div>' : z.error ? '<div class="empty bad">' + esc(z.error) + '</div>' : '<div class="zstat"><div><span>الموقّعة</span><b class="num">' + d.total + '</b></div><div><span>بانتظار الإرسال</span><b class="num">' + d.waiting + '</b></div><div class="' + (d.rejected ? 'bad' : '') + '"><span>مرفوضة</span><b class="num">' + d.rejected + '</b></div></div>' +
        table(D, d.docs.map(x => tr(['<b class="num">' + esc((x.sales || {}).no) + '</b>', esc(branchName(x.zatca_devices.branch_id)), ENV[x.zatca_devices.env], ZST[x.status], '<span class="small" dir="auto">' + esc(x.last_error || '') + '</span>', x.status === 'rejected' ? '<button class="btn sm" data-zrt="' + x.sale_id + '">إعادة الإرسال</button>' : ''], '', D)), { stack: true, empty: 'ما فيه فواتير مرسلة' })) + '</div>';
  }
  // نافذة وحدة لكل الفروع: رمز لكل فرع، والربط يمشي فرعاً فرعاً
  function onboardDialog(bid) {
    const ds = {}; let env = bid ? zDev(bid) ? 'production' : 'simulation' : st().branches.some(b => !zDev(b.id)) ? 'simulation' : 'production', busy = false;
    const all = st().branches.filter(b => !bid || b.id === bid); const left = () => { const l = all.filter(b => env === 'production' ? (zDev(b.id) || {}).env !== 'production' : !zDev(b.id)); return l.length ? l : all.filter(b => env === 'production' || (zDev(b.id) || {}).env !== 'production'); };
    const d = modal('<div class="row between"><h2>' + (bid ? 'ربط ' + esc(branchName(bid)) : 'ربط الفروع') + ' مع هيئة الزكاة</h2><button class="btn sm ghost" data-close>إغلاق</button></div><div class="seg" id="ze"><button data-v="simulation">تجربة</button><button data-v="production">رسمي</button></div><div id="zb" class="stack"></div><div class="row end"><button class="btn pri" id="ok">ربط</button></div>', { noFocus: true });
    const draw = () => {
      const L = left(), n = L.length, P = env === 'production'; $$('#ze button', d.el).forEach(b => b.classList.toggle('on', b.dataset.v === env));
      $('#zb', d.el).innerHTML = '<p class="mute" style="margin:0">' + (P ? 'من لحظة الربط كل فاتورة تصدر من هذه الفروع توصل للهيئة رسمياً، وما ينفع ترجع للتجربة.' : 'يجرب الإرسال مع الهيئة بدون أثر رسمي. فواتيرك الرسمية تبقى على رواء.') + '</p>' +
        '<ol class="zksteps"><li>افتح <a href="https://fatoora.zatca.gov.sa" target="_blank" rel="noopener">بوابة فاتورة</a> وادخل بحساب المنشأة الضريبي' + (P ? '.' : '، ثم اختر بوابة المحاكاة (Fatoora Simulation Portal).') + '</li><li>اختر «تسجيل جهاز جديد» (Onboard New Solution Unit/Device).</li><li>اكتب عدد الرموز <b class="num">' + n + '</b> واضغط إنشاء رمز (Generate OTP Code).</li><li>اكتب كل رمز قدام فرع، أي رمز لأي فرع. الرمز صالح ساعة ولمرة وحدة.</li></ol>' +
        (n ? '' : '<p style="margin:0"><b>كل الفروع مربوطة رسمياً، وما تحتاج تجربة.</b></p>') + '<div class="zo">' + L.map(b => '<label data-b="' + b.id + '"><span><b>' + esc(b.name) + '</b><small>' + ((ds[b.id] || {}).t || '') + '</small></span><input inputmode="numeric" autocomplete="off" dir="ltr" placeholder="000000" data-otp="' + b.id + '" aria-label="رمز ' + esc(b.name) + '"></label>').join('') + '</div>' + (n > 1 ? '<p class="small mute" style="margin:0">تقدر تنسخ الرموز كلها وتلصقها في أول خانة، وتتوزع على الفروع. وتقدر تربط فرعاً واحداً وتترك الباقي.</p>' : '') +
        (P ? '<label class="row zkc"><input type="checkbox" id="zc"><span>بيانات المنشأة صحيحة، وما راح أصدر نفس البيع من رواء ومن هذا النظام.</span></label>' : '');
      const I = $$('[data-otp]', d.el); I.forEach((x, i) => x.oninput = () => { const v = K.digits(x.value), m = v.match(/\d{6}/g); if (m && m.length > 1) m.slice(0, I.length - i).forEach((c, j) => I[i + j].value = c); else { x.value = v.replace(/\D/g, '').slice(0, 6); if (x.value.length === 6 && I[i + 1] && !I[i + 1].value) I[i + 1].focus(); } });
    };
    $$('#ze button', d.el).forEach(b => b.onclick = () => { if (!busy) { env = b.dataset.v; draw(); } }); draw();
    $('#ok', d.el).onclick = async () => {
      const I = $$('[data-otp]', d.el).filter(x => x.value && !x.disabled); if (!I.length) return toast('اكتب رمز فرع واحد على الأقل', true); const short = I.find(x => x.value.length !== 6); if (short) { toast('الرمز لازم 6 أرقام', true); return short.focus(); }
      if (env === 'production' && !$('#zc', d.el).checked) return toast('أكّد صحة البيانات أولاً', true);
      const b = $('#ok', d.el); busy = b.disabled = true; let ok = 0, no = 0;
      for (const x of I) {
        const l = x.closest('label'), n = $('small', l); l.className = ''; n.textContent = 'جاري التسجيل واختبار الفواتير…'; x.disabled = true;
        try { await API.call('zatca_onboard', { branch_id: x.dataset.otp, env, otp: x.value }); ok++; l.className = 'ok'; n.textContent = 'انربط'; } catch (e) { no++; l.className = 'bad'; n.textContent = e.userMessage || e.message; x.disabled = false; x.value = ''; }
      }
      busy = b.disabled = false; render(); if (!no) { d.close(); toast(ok > 1 ? 'انربطت ' + ok + ' فروع' : 'تم ربط الفرع'); } else toast(ok ? 'انربط ' + ok + ' وتعذر ' + no + '. السبب مكتوب عند الفرع' : 'ما تم الربط. السبب مكتوب عند الفرع', true);
    };
  }
  const LOGO = { card: 1, wallet: 1, installment: 1, cash: 1, transfer: 1 };
  // الشعار يتوسط لوحة بيضاء بنسبة البطاقة، عشان كل الشعارات تطلع بنفس المقاس
  const logoBlob = f => new Promise((ok, no) => { const i = new Image(); i.onload = () => { const W = 480, H = 300, P = 10, k = Math.min((W - 2 * P) / i.width, (H - 2 * P) / i.height), w = i.width * k, h = i.height * k, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.imageSmoothingQuality = 'high'; g.drawImage(i, (W - w) / 2, (H - h) / 2, w, h); URL.revokeObjectURL(i.src); c.toBlob(b => b ? ok(b) : no(new Error('الصورة ما انقرت')), 'image/jpeg', 0.92); }; i.onerror = () => no(new Error('الصورة ما انقرت')); i.src = URL.createObjectURL(f); });
  function payBody() {
    const GR = [['cash', 'النقد'], ['card', 'البطاقات على جهاز الشبكة'], ['wallet', 'المحافظ الإلكترونية'], ['installment', 'التقسيط'], ['transfer', 'التحويل البنكي']], L = payMethods(true), on = L.filter(x => x.active).length;
    const acc = x => esc((st().accounts.find(a => a.code === x.account_code) || {}).name || x.account_code);
    return '<div class="pyhd"><p>الطرق المفعّلة تظهر للكاشير بهذا الترتيب. النظام يسجل الطريقة والمبلغ، والخصم نفسه يتم من جهاز الشبكة أو تطبيق المزود.</p><span class="pyct"><b class="num">' + on + '</b> من <span class="num">' + L.length + '</span> مفعّلة</span></div>' +
      GR.map(([k, t]) => { const g = L.filter(x => x.kind === k); return g.length ? '<section class="pygr"><h3>' + t + '</h3><div class="pygrid">' + g.map(x => '<div class="pyc' + (x.active ? ' on' : '') + (x.code === 'cash' ? ' fix' : '') + '">' + (LOGO[x.kind] ? '<button type="button" class="pylg' + (x.logo_url ? ' has' : '') + '" data-lg="' + x.code + '" title="' + (x.logo_url ? 'تغيير الشعار' : 'رفع الشعار') + '" aria-label="' + (x.logo_url ? 'تغيير شعار ' : 'رفع شعار ') + esc(x.name) + '">' + (x.logo_url ? '<img data-fit src="' + esc(x.logo_url) + '" alt="">' : icon('down') + '<small>رفع الشعار</small>') + '</button>' : '<span class="pyi">' + icon({ cash: 'cash', transfer: 'bank' }[x.kind]) + '</span>') + '<label class="pyt" for="pm-' + x.code + '"><span class="pyt"><b>' + esc(x.name) + '</b><small>يتقيد في ' + acc(x) + '</small>' + (x.code === 'cash' ? '<small class="pyfx">دائماً مفعّل</small>' : '') + '</label><input type="checkbox" role="switch" id="pm-' + x.code + '" data-pm="' + x.code + '"' + (x.active ? ' checked' : '') + (x.code === 'cash' ? ' disabled' : '') + ' aria-label="' + esc(x.name) + '"></div>').join('') + '</div></section>' : ''; }).join('');
  }
  function bindPay(m) { $$('[data-lg]', m).forEach(b => b.onclick = () => { const code = b.dataset.lg, x = st().payment_methods.find(p => p.code === code), inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*';
      inp.onchange = async () => { const f = inp.files[0]; if (!f) return; b.classList.add('busy'); try { const blob = await logoBlob(f), url = await API.uploadImage(blob); await run('save_method', code, { logo_url: url }); toast('انحفظ شعار ' + x.name); render(); } catch (e) { toast(e.message || 'الشعار ما انرفع', true); } finally { b.classList.remove('busy'); } };
      if (x.logo_url) { const d = modal('<h2>شعار ' + esc(x.name) + '</h2><div class="pyprev"><img src="' + esc(x.logo_url) + '" alt=""></div><div class="row end"><button class="btn ghost danger" id="lx">إزالة الشعار</button><button class="btn" data-close>إغلاق</button><button class="btn pri" id="lc">تغيير الشعار</button></div>'); $('#lc', d.el).onclick = () => { d.close(); inp.click(); }; $('#lx', d.el).onclick = async () => { try { await run('save_method', code, { logo_url: null }); d.close(); toast('انشال الشعار'); render(); } catch (e) { } }; } else inp.click(); }); $$('[data-pm]', m).forEach(c => c.onchange = async () => { const lb = c.closest('.pyc'); if (lb) lb.classList.toggle('on', c.checked); try { await run('save_method', c.dataset.pm, { active: c.checked }); toast(payName(c.dataset.pm) + (c.checked ? ' ظهرت للكاشير' : ' انخفت من الكاشير')); } catch (e) { c.checked = !c.checked; if (lb) lb.classList.toggle('on', c.checked); } }); }
  const OPTS = [['logo', 'الشعار أعلى الفاتورة'], ['addr', 'عنوان الفرع'], ['tel', 'رقم التواصل'], ['showSales', 'اسم البائع'], ['barcode', 'باركود رقم الفاتورة للمرتجع'], ['autoprint', 'طباعة تلقائية بعد كل بيع'], ['requireRef', 'رقم العملية إلزامي للبطاقات والتحويل'], ['sound', 'صوت عند إضافة صنف']];
  const sampleSale = () => { const l = st().sales.filter(x => x.kind === 'invoice'); if (l.length) return l[l.length - 1]; const P = st().products.filter(p => p.active).slice(0, 2); const its = P.map((p, i) => { const q = p.unit === 'متر' ? 2.5 : 1, t = r2(q * p.price), v = r2(t * 15 / 115); return { product_id: p.id, name: p.name, qty: q, unit_price: p.price, line_total: t, vat: v, net: r2(t - v), discount: 0 }; }); const T = r2(its.reduce((a, i) => a + i.line_total, 0)), V = r2(its.reduce((a, i) => a + i.vat, 0)); return { id: 'x', no: st().branches[0].code + '-000001', kind: 'invoice', at: new Date().toISOString(), branch_id: st().branches[0].id, cashier_id: me().id, salesperson_id: me().id, total: T, vat: V, subtotal: r2(T - V), change_due: 0, qr: 'AQ==', _items: its, _pays: [{ method: 'mada', amount: T }] }; };
  function receiptBody() {
    const o = opt(), s = st().settings;
    return '<div class="grid g2" style="align-items:start"><form id="of" class="stack"><label class="f">مقاس الطباعة<select name="paper"><option value="80"' + (o.paper === '80' ? ' selected' : '') + '>حراري 80 مم</option><option value="58"' + (o.paper === '58' ? ' selected' : '') + '>حراري 58 مم</option><option value="a4"' + (o.paper === 'a4' ? ' selected' : '') + '>ورق A4</option></select></label><label class="f">اسم المؤسسة النظامي (' + esc(s.company_name) + ')<select name="legal">' + [['bottom', 'سطر صغير آخر الفاتورة'], ['top', 'تحت الشعار'], ['none', 'مخفي']].map(([k, l]) => '<option value="' + k + '"' + (o.legal === k ? ' selected' : '') + '>' + l + '</option>').join('') + '</select><span class="small mute" id="lgN"></span></label><div>' + OPTS.map(([k, l]) => '<label class="sw-row"><span>' + l + '</span><input type="checkbox" role="switch" name="' + k + '"' + (o[k] ? ' checked' : '') + '></label>').join('') + '</div><label class="f">نص أسفل الفاتورة (سياسة الاستبدال والشكر)<textarea name="footer" rows="3">' + esc(s.invoice_footer || '') + '</textarea></label><div class="row"><button class="btn pri">حفظ</button><button class="btn" type="button" id="tp">طباعة تجربة</button></div></form><div style="background:var(--sand);border-radius:12px;padding:18px;overflow-x:auto" id="pv"></div></div>';
  }
  function bindReceipt(m) {
    const f = $('#of', m), ex = sampleSale(); const read = () => { const v = { paper: f.paper.value, legal: f.legal.value }; OPTS.forEach(([k]) => v[k] = f[k].checked); return v; };
    const draw = () => { const s = st().settings, a = s.options, b = s.invoice_footer; s.options = read(); s.invoice_footer = f.footer.value; const sz = s.options.paper; $('#lgN', m).textContent = !f.logo.checked ? 'الشعار مخفي، فيطلع الاسم مكانه.' : f.legal.value === 'none' ? 'هيئة الزكاة تطلب اسم البائع على الفاتورة المبسطة. تأكد من محاسبك إن الشعار يكفي.' : ''; $('#pv', m).innerHTML = K.receiptHTML(ex, sz); if (sz === 'a4') $('#pv .rcp', m).style.zoom = 0.5; K.paint($('#pv', m), ex); s.options = a; s.invoice_footer = b; };
    f.oninput = draw; draw(); $('#tp', m).onclick = () => K.printReceipt(ex, f.paper.value);
    f.onsubmit = async e => { e.preventDefault(); const nw = read().paper, was = (st().settings.options || {}).paper || '80'; if (nw !== was && !confirm('مقاس الطباعة إعداد واحد لكل الفروع.\nبتتغيّر كل الفواتير من ' + (was === 'a4' ? 'A4' : was + ' مم') + ' إلى ' + (nw === 'a4' ? 'A4' : nw + ' مم') + '.' + (nw === 'a4' ? '\nطابعات الفواتير الحرارية في الفروع ما تطبع A4 صح.' : '') + '\n\nمتأكد؟')) { f.paper.value = was; draw(); return; } try { await run('save_settings', { options: Object.assign({}, st().settings.options, read()), invoice_footer: f.footer.value.trim() }); toast('انحفظت إعدادات الفاتورة'); } catch (x) { } };
  }
  function aiBody() {
    if (!API.live) return '<p>في النسخة الحقيقية يتفعل هنا الربط مع الذكاء الاصطناعي. نسخة التجربة ترجع فاتورة مثال جاهزة.</p>';
    const on = st().settings.ai_ready, z = API.lazy('ai', [], () => { const k = $('#aik'), v = k && k.value, f = k && k === document.activeElement; render(); const n = $('#aik'); if (n && v) n.value = v; if (n && f) n.focus(); }), d = z.data; // لا تمسح مفتاحاً لصقه المالك قبل وصول الأرقام
    return '<div class="stack" style="max-width:640px"><div class="row"><span class="tag ' + (on ? 'ok' : 'warn') + '">' + (on ? 'مفعّلة' : 'غير مفعّلة') + '</span><b>الذكاء الاصطناعي: المساعد الذكي وقراءة فواتير الموردين</b></div><p class="mute" style="margin:0">القراءة تتم بنموذج Claude من شركة Anthropic، وصورة الفاتورة ترسل لهم للقراءة. تحتاج مفتاح API من حسابك، والتكلفة تنخصم من رصيد حسابك عندهم حسب الاستخدام.</p><ol style="margin:0"><li>افتح <a href="https://platform.claude.com" target="_blank" rel="noopener">platform.claude.com</a> وسجّل حساب.</li><li>اشحن رصيداً من صفحة Billing، وحدد سقفاً شهرياً.</li><li>من API Keys أنشئ مفتاحاً وانسخه.</li><li>الصقه هنا واضغط حفظ.</li></ol><form id="aif" class="stack"><label class="f">مفتاح API<input id="aik" type="password" autocomplete="off" dir="ltr" placeholder="sk-ant-..."></label><div class="row"><button class="btn pri">' + (on ? 'تغيير المفتاح' : 'حفظ وتفعيل') + '</button>' + (on ? '<button class="btn ghost danger" type="button" id="aix">إيقاف القراءة</button>' : '') + '</div></form><p class="small mute" style="margin:0">المفتاح ينحفظ مشفراً في الخادم، وما يظهر لأي أحد بعد الحفظ.</p>' + (d ? '<p style="margin:0">آخر 30 يوم: <b class="num">' + d.n + '</b> فاتورة مقروءة، بتكلفة تقريبية <b class="num">' + d.usd.toFixed(2) + '</b> دولار.</p>' : '') + '</div>';
  }
  // ---------- النسخ الاحتياطي على Google Drive ----------

  // ---------- سجل التعديلات: أي تغيير في الإعدادات والأصناف والأسعار والموظفين والفروع ----------
  const LG_T = { settings: ['الإعدادات', 'settings'], products: ['الأصناف والأسعار', 'price'], staff: ['الموظفين والصلاحيات', 'staff'], branches: ['الفروع', 'pos'], warehouses: ['المستودعات', 'stock'], payment_methods: ['طرق الدفع', 'card'], suppliers: ['الموردين', 'truck'], inv_app_branches: ['مخازن منتجات الصلاة', 'prayer'] };
  const LG_F = { price: 'السعر', cost: 'التكلفة', name: 'الاسم', category: 'الفئة', barcode: 'الباركود', sku: 'الكود', active: 'مفعّل', unit: 'الوحدة', min_qty: 'الحد الأدنى', image_url: 'الصورة', images: 'الصور', alt_barcodes: 'باركودات إضافية', only_branch: 'خاص بفرع', kit: 'طقم', kit_choice: 'اختيار الطقم', color: 'اللون', color_hex: 'لون العرض', size: 'المقاس', specs: 'المواصفات', note: 'ملاحظة', model_name: 'الموديل', model_id: 'الموديل',
    full_name: 'الاسم', email: 'الإيميل', phone: 'الجوال', role: 'الصلاحية', branch_id: 'الفرع', commission_rate: 'نسبة العمولة', wa_only: 'واتساب فقط', wa_seller: 'يبيع بالواتساب', partner: 'شريك', job_title: 'المسمى', start_date: 'تاريخ المباشرة', contact_email: 'إيميل التواصل', photo_url: 'الصورة',
    code: 'الرمز', city: 'المدينة', address: 'العنوان', monthly_target: 'الهدف الشهري', maps_url: 'رابط الخريطة', review_url: 'رابط التقييم', num: 'رقم الفرع', kind: 'النوع', account_code: 'الحساب', sort: 'الترتيب', logo_url: 'الشعار', vat_number: 'الرقم الضريبي', own: 'مخزون خاص', can_edit: 'يعدّل مخزونه', ord: 'الترتيب', name_en: 'الاسم بالإنجليزي', name_bn: 'الاسم بالبنغالي', warehouse_id: 'المستودع',
    company_name: 'اسم المنشأة', company_name_en: 'الاسم بالإنجليزي', cr_number: 'السجل التجاري', invoice_footer: 'نص أسفل الفاتورة', vat_rate: 'نسبة الضريبة', allow_negative_stock: 'البيع بالسالب', cashier_max_discount_pct: 'أعلى خصم للكاشير', street: 'الشارع', building_no: 'رقم المبنى', district: 'الحي', postal_code: 'الرمز البريدي', additional_no: 'الرقم الإضافي', short_address: 'العنوان المختصر', ai_ready: 'الذكاء الاصطناعي', wa_ready: 'واتساب الأعمال', wa_number: 'رقم واتساب',
    'options.paper': 'مقاس الطباعة', 'options.cats': 'ترتيب الفئات', 'options.theme': 'شكل البرنامج', 'options.logo': 'الشعار في الفاتورة', 'options.legal': 'اسم المنشأة في الفاتورة', 'options.addr': 'عنوان الفرع في الفاتورة', 'options.tel': 'رقم التواصل في الفاتورة', 'options.barcode': 'باركود الفاتورة', 'options.showSales': 'اسم البائع في الفاتورة', 'options.autoprint': 'طباعة تلقائية', 'options.requireRef': 'رقم العملية إلزامي', 'options.sound': 'صوت إضافة الصنف', 'options.loyalty': 'نقاط الولاء', 'options.wa_rate': 'عمولة الواتساب', 'options.wa_target': 'هدف الواتساب', 'options.wa_goals': 'أهداف الواتساب' };
  function lgVal(k, v) {
    if (v === null || v === undefined || v === '') return '—';
    if (v === true) return 'نعم'; if (v === false) return 'لا';
    if (k === 'branch_id' || k === 'only_branch') return esc(branchName(v) || String(v).slice(0, 8));
    if (k === 'role') return esc((ROLE && ROLE[v]) || v);
    if (k === 'options.paper') return v === 'a4' ? 'A4' : esc(v) + ' مم';
    if (Array.isArray(v)) return v.length > 6 ? esc(v.slice(0, 6).join('، ')) + '… (' + v.length + ')' : esc(v.join('، ')) || '—';
    if (typeof v === 'object') return 'تغيّر';
    const t = String(v); return esc(t.length > 70 ? t.slice(0, 70) + '…' : t);
  }
  function logBody() {
    if (!API.live) return '<p>في النظام الحقيقي ينكتب هنا كل تعديل: مين سواه ومتى ووش كان ووش صار.</p>';
    const z = API.lazy('audit', [], render), L = z.data || [];
    if (z.loading && !z.data) return '<div class="empty">جاري التحميل…</div>'; if (z.error) return '<div class="empty bad">' + esc(z.error) + '</div>';
    const ft = ui.lgT || '', q = (ui.lgQ || '').trim(), has = [...new Set(L.map(r => r.tbl))];
    const rows = L.filter(r => (!ft || r.tbl === ft) && (!q || (r.label || '').includes(q) || (r.by_name || '').includes(q)));
    const day = r => new Date(r.at).toLocaleDateString('ar-SA-u-ca-gregory-nu-latn', { weekday: 'long', day: 'numeric', month: 'long' }), tm = r => new Date(r.at).toLocaleTimeString('ar-SA-u-nu-latn', { hour: 'numeric', minute: '2-digit' });
    let h = '<div class="alw"><p class="mute" style="margin:0">أي إضافة أو تعديل أو حذف في الإعدادات والأصناف والأسعار والموظفين والفروع ينكتب هنا تلقائياً. السجل ما ينمسح ولا أحد يقدر يعدّله.</p>' +
      '<div class="alf"><div class="chips">' + [['', 'الكل']].concat(has.map(t => [t, (LG_T[t] || [t])[0]])).map(([k, n]) => '<button class="chip' + (ft === k ? ' on' : '') + '" data-lgt="' + k + '">' + esc(n) + '</button>').join('') + '</div><input id="lgQ" type="search" placeholder="ابحث باسم الصنف أو الموظف" value="' + esc(ui.lgQ || '') + '"></div>';
    if (!rows.length) return h + '<div class="empty">ما فيه تعديلات' + (ft || q ? ' بهذا الفلتر' : ' للحين') + '</div></div>';
    let cur = '';
    for (const r of rows.slice(0, 250)) {
      const d = day(r); if (d !== cur) { if (cur) h += '</div>'; h += '<div class="ald"><h4>' + esc(d) + '</h4>'; cur = d; }
      const T = LG_T[r.tbl] || [r.tbl, 'list'], op = r.op === 'insert' ? ['إضافة', 'ok'] : r.op === 'delete' ? ['حذف', 'bad'] : ['تعديل', 'warn'];
      const ch = Object.entries(r.changes || {}).filter(([k]) => k[0] !== '_');
      h += '<article class="alr"><span class="ali">' + icon(T[1]) + '</span><div class="alb"><div class="alh"><b>' + esc(r.label || T[0]) + '</b><span class="tag ' + op[1] + '">' + op[0] + '</span><small>' + esc(T[0]) + '</small></div>' +
        (ch.length ? '<ul class="alc">' + ch.map(([k, v]) => '<li><span>' + esc(LG_F[k] || k.replace(/^options\./, '')) + '</span><s>' + lgVal(k, v && v.from) + '</s><i aria-hidden="true">←</i><b>' + lgVal(k, v && v.to) + '</b></li>').join('') + '</ul>' : '') +
        '</div><div class="alm"><b>' + esc(r.by_name || (r.by ? 'حساب محذوف' : 'النظام تلقائياً')) + '</b><small class="num">' + esc(tm(r)) + '</small></div></article>';
    }
    return h + '</div>' + (rows.length > 250 ? '<p class="mute small">يظهر آخر 250 تعديل</p>' : '') + '</div>';
  }
  function bindLog(m) {
    $$('[data-lgt]', m).forEach(b => b.onclick = () => { ui.lgT = b.dataset.lgt; render(); });
    const q = $('#lgQ', m); if (q) q.oninput = () => { ui.lgQ = q.value; clearTimeout(bindLog.t); bindLog.t = setTimeout(() => { render(); const n = $('#lgQ'); if (n) { n.focus(); n.setSelectionRange(n.value.length, n.value.length); } }, 250); };
  }
  function bakBody() {
    if (!API.live) return '<p>في النظام الحقيقي تنحفظ نسخة كاملة من البيانات كل ليلة في Google Drive حقك.</p>';
    const z = API.lazy('backup', [], render), d = z.data || {};
    if (z.loading) return '<div class="empty">جاري التحميل…</div>'; if (z.error) return '<div class="empty bad">' + esc(z.error) + '</div>';
    const lo = d.last_ok, lf = d.last_fail, mb = b => b ? (b / 1048576).toFixed(1) + ' ميجا' : '—';
    const fresh = lo && Date.now() - new Date(lo.at).getTime() < 26 * 3600e3, bad = lf && (!lo || lf.at > lo.at);
    const st2 = !d.has_key ? ['warn', 'غير مفعّل'] : fresh && !bad ? ['ok', 'شغّال'] : lo ? ['bad', 'آخر نسخة متأخرة'] : ['warn', 'بانتظار أول نسخة'];
    const rec = (d.recent || []).filter(r => r.kind === 'saved');
    return '<div class="stack" style="max-width:720px"><div class="row"><span class="tag ' + st2[0] + '">' + st2[1] + '</span><b>نسخة كاملة من البيانات كل ليلة على Google Drive حقك</b></div>' +
      '<div class="grid g3"><div class="card kpi"><div class="l">آخر نسخة محفوظة</div><div class="v" style="font-size:18px">' + (lo ? esc(dt(lo.at)) : '—') + '</div></div><div class="card kpi"><div class="l">حجمها</div><div class="v" style="font-size:18px">' + (lo ? mb(lo.bytes) : '—') + '</div></div><div class="card kpi"><div class="l">السجلات</div><div class="v" style="font-size:18px"><span class="num">' + (lo && lo.rows ? Number(lo.rows).toLocaleString('en') : '—') + '</span></div></div></div>' +
      (bad ? '<div class="zkbar bad"><b>آخر محاولة فشلت</b><span>' + esc(dt(lf.at)) + ': ' + esc(lf.error || 'بدون تفاصيل') + '</span></div>' : '') +
      '<p class="mute" style="margin:0">سكربت جوجل في حسابك يسحب النسخة كل ليلة الساعة 3 الفجر ويحفظها في مجلد «نسخ كسوة قماش الاحتياطية»: آخر 30 نسخة يومية ونسخة لكل شهر لين سنة، ومعها الصور والمرفقات. إذا ما انحفظت نسخة، يوصلك تنبيه الساعة 8 الصبح.</p>' +
      '<div class="row"><button class="btn ' + (d.has_key ? '' : 'pri') + '" id="bakNew">' + icon('key') + (d.has_key ? 'إنشاء مفتاح جديد' : 'إنشاء مفتاح النسخ') + '</button>' + (d.key_at ? '<span class="small mute">المفتاح الحالي من ' + esc(dt(d.key_at)) + '</span>' : '') + '</div>' +
      (rec.length ? '<div class="card" style="padding:12px 14px"><b>آخر النسخ</b>' + rec.slice(0, 7).map(r => '<div class="row between small" style="padding:6px 0;border-top:1px solid var(--line)"><span>' + esc(dt(r.at)) + '</span><span class="' + (r.ok ? 'ok' : 'bad') + '">' + (r.ok ? mb(r.bytes) + (r.files ? '، ' + r.files + ' ملف جديد' : '') : 'فشلت') + '</span></div>').join('') + '</div>' : '') + '</div>';
  }
  function bakKey() {
    const c = modal('<h2>مفتاح النسخ الاحتياطي</h2><p class="mute" style="margin:0">المفتاح الجديد يوقف المفتاح القديم على طول، ولازم تحطه في سكربت جوجل بدل القديم. تكمل؟</p><div class="row end"><button class="btn" data-close>رجوع</button><button class="btn pri" id="y">أنشئ المفتاح</button></div>', { noFocus: true });
    $('#y', c.el).onclick = async () => { let k; try { k = await run('backup_key_new'); } catch (e) { return; } c.close(); render();
      const d = modal('<h2>انسخ المفتاح الحين</h2><p class="mute" style="margin:0">يطلع مرة وحدة بس. الصقه في سكربت جوجل (خصائص السكربت، باسم <b dir="ltr">BACKUP_KEY</b>)، ولا ترسله لأحد.</p><input id="bk" readonly dir="ltr" style="font-family:monospace;font-size:13px" value="' + esc(k) + '"><div class="row end"><button class="btn" data-close>تم</button><button class="btn pri" id="cp">' + icon('check') + 'نسخ المفتاح</button></div>', { noFocus: true });
      $('#cp', d.el).onclick = async () => { try { await navigator.clipboard.writeText(k); toast('انسخ المفتاح'); } catch (e) { const i = $('#bk', d.el); i.select(); document.execCommand('copy'); toast('انسخ المفتاح'); } };
      d.el.addEventListener('close', () => { k = ''; }); };
  }
  function waBody() {
    if (!API.live) return '<p>في النسخة الحقيقية يتفعل هنا ربط واتساب للأعمال، والفاتورة تنرسل PDF على رقم العميل مباشرة.</p>';
    const s = st().settings, on = s.wa_ready;
    return '<div class="stack" style="max-width:680px"><div class="row"><span class="tag ' + (on ? 'ok' : 'warn') + '">' + (on ? 'مفعّل' : 'غير مفعّل') + '</span><b>إرسال الفاتورة PDF على واتساب العميل مباشرة</b></div>' + (on ? '<p style="margin:0">ينرسل من الرقم <b class="num" dir="ltr">' + esc(s.wa_number || '') + '</b>. في الكاشير بعد الفاتورة اضغط «واتساب» ثم «إرسال للعميل مباشرة».</p>' : '') +
      '<p class="mute" style="margin:0">الربط عن طريق WhatsApp Business Platform من ميتا. ميتا تحسب على كل فاتورة تنرسل، تقريباً 4 هللات، من طريقة الدفع اللي تضيفها في حسابك عندهم.</p>' +
      '<ol style="margin:0;line-height:1.9"><li>افتح <a href="https://developers.facebook.com/apps" target="_blank" rel="noopener">developers.facebook.com/apps</a> وسجّل دخولك بحساب فيسبوك، ثم <b>Create app</b> ← نوع <b>Business</b> ← أضف منتج <b>WhatsApp</b> واربطه بحساب أعمال «مؤسسة كسوة قماش التجارية».</li><li>من <b>WhatsApp ← API Setup</b> أضف رقم المنشأة (رقم ما عليه تطبيق واتساب) وفعّله برسالة التحقق، وانسخ <b>Phone number ID</b>.</li><li>من <b>Message templates</b> أنشئ قالب باسم <b dir="ltr">invoice_pdf</b>، الفئة <b>Utility</b>، اللغة <b>Arabic</b>، الرأس (Header) نوعه <b>Document</b>، والنص سطر ثابت مثل «فاتورتك من كسوة قماش» بدون متغيرات. انتظر الموافقة.</li><li>من <a href="https://business.facebook.com/settings/system-users" target="_blank" rel="noopener">إعدادات الأعمال ← System users</a> أنشئ مستخدم Admin، أعطه التطبيق وحساب واتساب، واضغط <b>Generate token</b> بصلاحية whatsapp_business_messaging و whatsapp_business_management، وبدون انتهاء.</li><li>أضف طريقة دفع في <b>WhatsApp Manager ← Payment settings</b>.</li><li>الصق البيانات هنا واضغط حفظ.</li></ol>' +
      '<form id="waf" class="stack"><div class="grid g2"><label class="f">Phone number ID<input id="wpi" inputmode="numeric" dir="ltr" autocomplete="off" placeholder="1234567890..."></label><label class="f">اسم القالب<input id="wtp" dir="ltr" value="invoice_pdf"></label></div><label class="f">رمز الوصول (Access token)<input id="wtk" type="text" autocomplete="off" data-lpignore="true" spellcheck="false" style="-webkit-text-security:disc" dir="ltr" placeholder="EAA..."></label><label class="f" style="max-width:160px">لغة القالب<input id="wlg" dir="ltr" value="ar"></label><div class="row"><button class="btn pri">' + (on ? 'تحديث الربط' : 'حفظ وتفعيل') + '</button>' + (on ? '<button class="btn ghost danger" type="button" id="wax">إيقاف الربط</button>' : '') + '</div></form><p class="small mute" style="margin:0">الرمز ينحفظ مشفراً في الخادم، وما يظهر لأي أحد بعد الحفظ. البرنامج يتأكد من الرقم مع ميتا قبل الحفظ.</p></div>';
  }
  const url = v => { v = String(v || '').trim(); if (!v) return null; if (!/^https?:\/\//i.test(v)) v = 'https://' + v; return v.replace(/^http:/i, 'https:'); };
  function branchDialog(b) {
    b = b || {};
    const d = modal('<h2>' + (b.id ? 'تعديل فرع' : 'فرع جديد') + '</h2><div class="grid g2"><label class="f">الرمز (إنجليزي، يظهر في رقم الفاتورة)<input id="bc" value="' + esc(b.code || '') + '"></label><label class="f">الاسم<input id="bn" value="' + esc(b.name || '') + '"></label><label class="f">المدينة<input id="bt" value="' + esc(b.city || 'الرياض') + '"></label><label class="f">العنوان<input id="ba" value="' + esc(b.address || '') + '"></label><label class="f">رقم التواصل على الفاتورة<input id="bp" inputmode="tel" dir="ltr" value="' + esc(b.phone || '') + '" placeholder="' + esc(st().settings.phone || '') + '"></label></div><h3 style="margin:4px 0 0;font-size:14.5px">روابط رسائل الواتساب للعملاء</h3><label class="f">رابط موقع الفرع في قوقل ماب<input id="bm" dir="ltr" value="' + esc(b.maps_url || '') + '" placeholder="https://maps.app.goo.gl/..."><small class="mute">من قوقل ماب: افتح الفرع ← مشاركة ← نسخ الرابط</small></label><label class="f">رابط التقييم في قوقل<input id="bv" dir="ltr" value="' + esc(b.review_url || '') + '" placeholder="https://g.page/r/.../review"><small class="mute">من الملف التجاري في قوقل: اطلب تقييمات ← نسخ الرابط</small></label><div class="row end"><button class="btn" data-close>إلغاء</button><button class="btn pri" id="ok">حفظ</button></div>');
    $('#ok', d.el).onclick = async () => { const code = $('#bc', d.el).value.trim().toUpperCase(); if (!/^[A-Z0-9]{2,6}$/.test(code) || !$('#bn', d.el).value.trim()) return toast('الرمز من 2 إلى 6 حروف إنجليزية أو أرقام، والاسم مطلوب', true); try { const nb = await run('save_row', 'branches', { id: b.id, code, name: $('#bn', d.el).value.trim(), city: $('#bt', d.el).value.trim(), address: $('#ba', d.el).value.trim(), phone: K.digits($('#bp', d.el).value).replace(/[^\d+]/g, '') || null, maps_url: url($('#bm', d.el).value), review_url: url($('#bv', d.el).value) }); if (!b.id) await run('save_row', 'warehouses', { code: 'WH-' + code, name: 'مستودع ' + nb.name, branch_id: nb.id }); d.close(); render(); } catch (e) { } };
  }
  Views.settings_bind = m => {
    if ((ui.seTab || 'co') === 'log') bindLog(m);
    const sn = $('.stnv .on', m); if (sn && window.innerWidth <= 820) { const nv = sn.parentElement; nv.scrollLeft = sn.offsetLeft - (nv.clientWidth - sn.offsetWidth) / 2; }
    $$('[data-th]', m).forEach(b => b.onclick = async () => { const t = b.dataset.th, was = opt().theme; K.applyTheme(t); try { await run('save_settings', { options: Object.assign({}, st().settings.options || {}, { theme: t }) }); toast('تغيّر شكل البرنامج'); render(); } catch (e) { K.applyTheme(was); } });
    $$('[data-t]', m).forEach(b => b.onclick = () => { ui.seTab = b.dataset.t; render(); });
    const f = $('#sf', m); if (f) { const T = k => K.digits(f[k] ? f[k].value : '').replace(/\s/g, ''), R = { company_name: () => f.company_name.value.trim() ? '' : 'مطلوب', vat_number: () => !/^3\d{13}3$/.test(T('vat_number')) ? '15 رقم يبدأ وينتهي بـ 3' : /^30{13}3$/.test(T('vat_number')) ? 'هذا رقم عينة، اكتب رقمك' : '', cr_number: () => /^\d{10}$/.test(T('cr_number')) ? '' : '10 أرقام', city: () => f.city.value.trim() ? '' : 'مطلوب', district: () => f.district.value.trim() ? '' : 'مطلوب', street: () => f.street.value.trim() ? '' : 'مطلوب', building_no: () => /^\d{4}$/.test(T('building_no')) ? '' : '4 أرقام', postal_code: () => /^\d{5}$/.test(T('postal_code')) ? '' : '5 أرقام', additional_no: () => !T('additional_no') || /^\d{4}$/.test(T('additional_no')) ? '' : '4 أرقام أو اتركه فاضي' };
      const chk = () => { let n = 0; Object.entries(R).forEach(([k, fn]) => { const e = fn(), l = $('[data-fk="' + k + '"]', f); if (!l) return; l.classList.toggle('bad', !!e); $('.fe', l).textContent = e; if (e) n++; }); $('#sfs', f).innerHTML = n ? '<div class="zkbar bad"><b>' + (n === 1 ? 'خانة وحدة تحتاج تصحيح' : '<span class="num">' + n + '</span> خانات تحتاج تصحيح') + '</b><span>الخانات الحمراء لازم تكتمل قبل الربط مع هيئة الزكاة، وإلا ترفض الفواتير.</span></div>' : '<div class="sfok">' + icon('check') + 'البيانات مكتملة وجاهزة للربط مع هيئة الزكاة</div>'; };
      f.oninput = chk; chk(); }
    if (f) f.onsubmit = async e => { e.preventDefault(); const v = {}; new FormData(f).forEach((x, k) => v[k] = x); v.allow_negative_stock = !!f.allow_negative_stock.checked; v.cashier_max_discount_pct = +v.cashier_max_discount_pct || 0; ['vat_number', 'cr_number', 'building_no', 'postal_code', 'additional_no', 'phone', 'short_address'].forEach(k => v[k] = K.digits(v[k] || '').replace(/\s/g, '').toUpperCase()); if (!/^3\d{13}3$/.test(v.vat_number)) return toast('الرقم الضريبي لازم 15 رقم يبدأ وينتهي بـ 3', true); if (!v.company_name.trim()) return toast('اكتب اسم المنشأة', true); { const S0 = st().settings || {}, big = []; if (v.vat_rate != null && +v.vat_rate !== +S0.vat_rate) big.push('نسبة الضريبة من ' + S0.vat_rate + '% إلى ' + v.vat_rate + '%'); if (!!v.allow_negative_stock !== !!S0.allow_negative_stock) big.push(v.allow_negative_stock ? 'السماح بالبيع لو الكمية خالصة' : 'منع البيع لو الكمية خالصة'); if (+v.cashier_max_discount_pct !== +(S0.cashier_max_discount_pct || 0)) big.push('أعلى خصم للكاشير من ' + (S0.cashier_max_discount_pct || 0) + '% إلى ' + v.cashier_max_discount_pct + '%'); if (v.vat_number !== S0.vat_number) big.push('الرقم الضريبي'); if (big.length && !confirm('هذي التغييرات تنطبق على كل الفروع:\n• ' + big.join('\n• ') + '\n\nمتأكد؟')) return; } try { await run('save_settings', v); toast('انحفظت الإعدادات'); } catch (x) { } };
    const af = $('#aif', m); if (af) af.onsubmit = async e => { e.preventDefault(); const k = $('#aik', m); if (!k.value.trim()) return toast('الصق المفتاح أولاً', true); try { await run('ai_key', k.value.trim()); toast('تفعلت قراءة الفواتير'); render(); } catch (x) { } };
    const wf = $('#waf', m); if (wf) wf.onsubmit = async e => { e.preventDefault(); const v = { phone_id: K.digits($('#wpi', m).value).replace(/\D/g, ''), token: $('#wtk', m).value.trim(), template: $('#wtp', m).value.trim(), lang: $('#wlg', m).value.trim() || 'ar' }; if (!v.phone_id || !v.token) return toast('الصق معرّف الرقم ورمز الوصول', true); const bt = $('button.pri', wf); bt.disabled = true; try { const r = await run('wa_config', v); toast('تفعل الإرسال المباشر من ' + (r.number || 'رقم المنشأة')); render(); } catch (x) { bt.disabled = false; } };
    const bk = $('#bakNew', m); if (bk) bk.onclick = () => bakKey();
    const wx = $('#wax', m); if (wx) wx.onclick = async () => { try { await run('wa_config', null); toast('توقف الإرسال المباشر وانحذف الرمز'); render(); } catch (x) { } };
    const ax = $('#aix', m); if (ax) ax.onclick = async () => { try { await run('ai_key', null); toast('توقفت القراءة وانحذف المفتاح'); render(); } catch (x) { } };
    $$('[data-br]', m).forEach(r => { r.onclick = () => branchDialog(st().branches.find(b => b.id === r.dataset.br)); r.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); r.click(); } }; });
    $$('[data-onb]', m).forEach(b => b.onclick = () => onboardDialog(b.dataset.onb));
    const za = $('#zall', m); if (za) za.onclick = () => onboardDialog();
    $$('[data-zrt]', m).forEach(b => b.onclick = async () => { b.disabled = true; try { const r = await run('zatca_retry', b.dataset.zrt); toast(['cleared', 'reported', 'warning'].includes(r.status) ? 'وصلت للهيئة' : r.error || 'انرسلت من جديد', r.status === 'rejected'); } catch (e) { } render(); });
    const zf = $('#zfl', m); if (zf) zf.onclick = async () => { try { const r = await run('zatca_flush'); toast('انرسل ' + r.reported + (r.failed ? ' · تعذر ' + r.failed : '')); render(); } catch (e) { } };
    const nb = $('#newBr', m); if (nb) nb.onclick = () => branchDialog();
    if (ui.seTab === 'zid' && K.zidSettingsBind) K.zidSettingsBind(m);
    if (ui.seTab === 'inv') bindReceipt(m); if (ui.seTab === 'pay') bindPay(m);

  };
})();
