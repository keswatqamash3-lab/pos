// الفاتورة: القالب الحراري (٨٠ و٥٨ مم) وA4، الطباعة في إطار مستقل، والمشاركة بالواتساب
(function () {
  'use strict';
  const { $, esc, r2, money, qtyf, dt, st, staffName, payName, modal, toast, run, opt } = K;

  // Code 128 (المجموعة B) بصيغة SVG — رقم الفاتورة يُمسح عند المرتجع
  const C128 = '212222 222122 222221 121223 121322 131222 122213 122312 132212 221213 221312 231212 112232 122132 122231 113222 123122 123221 223211 221132 221231 213212 223112 312131 311222 321122 321221 312212 322112 322211 212123 212321 232121 111323 131123 131321 112313 132113 132311 211313 231113 231311 112133 112331 132131 113123 113321 133121 313121 211331 231131 213113 213311 213131 311123 311321 331121 312113 312311 332111 314111 221411 431111 111224 111422 121124 121421 141122 141221 112214 112412 122114 122411 142112 142211 241211 221114 413111 241112 134111 111242 121142 121241 114212 124112 124211 411212 421112 421211 212141 214121 412121 111143 111341 131141 114113 114311 411113 411311 113141 114131 311141 411131 211412 211214 211232 2331112'.split(' ');
  function barcode(text) {
    // أرقام فقط: المجموعة C أقصر بالنصف، فيُقرأ الملصق الصغير
    const pair = t => t.match(/\d\d/g).map(Number); const v = /^\d{4,}$/.test(text) ? text.length % 2 ? [104, +text[0] + 16, 99].concat(pair(text.slice(1))) : [105].concat(pair(text)) : [104].concat([...text].map(c => c.charCodeAt(0) - 32)); if (v.some(x => x < 0 || x > 105)) return '';
    v.push(v.reduce((a, x, i) => a + x * (i || 1), 0) % 103, 106);
    let x = 0, d = ''; v.forEach(c => [...C128[c]].forEach((w, i) => { if (i % 2 === 0) d += 'M' + x + ' 0h' + w + 'v10h-' + w + 'z'; x += +w; }));
    return '<svg viewBox="0 0 ' + x + ' 10" preserveAspectRatio="none" shape-rendering="crispEdges" xmlns="http://www.w3.org/2000/svg"><path d="' + d + '"/></svg>';
  }
  const makeQR = (el, text) => { if (!el || !text) return; try { new QRCode(el, { text, width: 420, height: 420, correctLevel: text.length > 200 ? QRCode.CorrectLevel.L : QRCode.CorrectLevel.M }); } catch (e) { el.textContent = 'تعذر رسم الرمز'; } };
  const zatcaDevice = bid => (st().zatca_devices || []).find(d => d.branch_id === bid && d.status === 'active' && d.env === 'production');

  // حالة الفاتورة عند الهيئة لفرع مربوط فعلياً. hold: فاتورة منشأة ما اعتمدتها الهيئة، فما تتسلم للمشتري
  function zatcaState(sale) {
    const dev = zatcaDevice(sale.branch_id), z = sale.zatca_status; if (!dev || Date.parse(sale.at) < Date.parse(dev.activated_at)) return null;
    if (['cleared', 'reported', 'warning'].includes(z) || (z === 'signed' && !sale.buyer)) return { ok: true };
    return { ok: false, hold: !!sale.buyer, rejected: z === 'rejected', unsigned: z === 'not_sent' };
  }
  const held = sale => { const z = zatcaState(sale); if (!z || !z.hold) return false; toast(z.rejected ? 'الهيئة رفضت هذه الفاتورة. صححها وأعد إرسالها قبل تسليمها للعميل' : 'انتظر اعتماد الهيئة قبل تسليم فاتورة المنشأة', true); return true; };
  function zatcaBar(sale) {
    const z = zatcaState(sale); if (!z) return ''; if (z.ok) return '';
    const boss = ['admin', 'branch_manager'].includes(K.me().role), why = sale.zatca_error ? '<span class="small" dir="auto">' + esc(sale.zatca_error) + '</span>' : '';
    if (z.rejected) return '<div class="zkbar bad"><b>الهيئة رفضت الفاتورة</b>' + why + '<span>' + (boss ? sale.buyer ? 'صحّح بيانات المنشأة ثم أعد الإرسال.' : 'عالج السبب ثم أعد الإرسال.' : 'بلّغ مدير الفرع يصححها ويعيد إرسالها.') + '</span>' + (boss ? '<span class="row">' + (sale.customer_id ? '<button class="btn sm" id="zcu">تعديل بيانات العميل</button>' : '') + '<button class="btn sm pri" id="zfx">إعادة الإرسال</button></span>' : '') + '</div>';
    return '<div class="zkbar"><b>' + (z.hold ? 'بانتظار اعتماد الهيئة' : 'ما اكتمل توقيع الفاتورة لهيئة الزكاة') + '</b>' + why + '<span>' + (z.hold ? 'البيع انحفظ. الطباعة والإرسال يفتحون بعد الاعتماد، والنظام يعيد المحاولة كل 10 دقائق.' : 'البيع انحفظ. أعد المحاولة قبل الطباعة.') + '</span><span class="row"><button class="btn sm" id="zre">إعادة المحاولة</button></span></div>';
  }
  // again: يعيد رسم النافذة بعد تغير الحالة
  function bindZatca(root, sale, again) {
    const on = (id, f) => { const b = $(id, root); if (b) b.onclick = async () => { b.disabled = true; const s = await f().catch(() => null); if (b.isConnected) b.disabled = false; if (s === null) return; Object.assign(sale, st().sales.find(x => x.id === sale.id)); const z = zatcaState(sale); if (z && !z.ok) toast(z.rejected ? 'الهيئة رفضتها، والسبب مكتوب فوق' : z.hold ? 'ما وصل اعتماد الهيئة، حاول بعد شوي' : 'ما اكتمل التوقيع، حاول بعد شوي', true); else toast('تم، الفاتورة جاهزة للتسليم'); again(); }; };
    on('#zre', () => run('zatca_sign', sale.id)); on('#zfx', () => run('zatca_retry', sale.id));
    const c = $('#zcu', root); if (c) c.onclick = () => { const x = st().customers.find(v => v.id === sale.customer_id); if (x) K.customerDialog(x, () => toast('انحفظت بيانات العميل. اضغط إعادة الإرسال')); };
  }

  function parts(sale) {
    const s = st().settings; const br0 = st().branches.find(b => b.id === sale.branch_id) || {}; const mgr = (st().staff || []).find(x => x.active && x.role === 'branch_manager' && x.branch_id === br0.id && x.phone); const br = Object.assign({}, br0, { phone: br0.phone || (mgr ? mgr.phone : '') });
    const o = opt(); if (sale.buyer && o.legal === 'none') o.legal = 'bottom'; return { s, br, o, items: sale._items || st().sale_items.filter(i => i.sale_id === sale.id), pays: sale._pays || st().sale_payments.filter(p => p.sale_id === sale.id),
      orig: sale.original_sale_id ? st().sales.find(x => x.id === sale.original_sale_id) : null, cn: sale.kind === 'credit_note', unit: i => (K.prod(i.product_id) || {}).unit || '' };
  }
  const gross = i => r2(+i.qty * +i.unit_price);
  const N = v => '<span class="n">' + v + '</span>';

  // منشأة برقم ضريبي: فاتورة ضريبية كاملة ببيانات المشتري
  const docTitle = s => s.kind === 'credit_note' ? 'إشعار دائن' : s.buyer ? 'فاتورة ضريبية' : 'فاتورة ضريبية مبسطة';
  const bAddr = b => [b.street, b.building_no, b.district, b.city, b.postal_code].filter(Boolean).join('، ');
  function receiptHTML(sale, size) {
    const p = parts(sale); const { s, br, o, items, pays, orig, cn } = p; size = size || o.paper;
    if (size === 'a4') return a4(sale, p);
    const disc = r2(items.reduce((a, i) => a + Math.max(0, gross(i) - +i.line_total), 0));
    return '<div class="rcp' + (size === '58' ? ' w58' : '') + '" id="rcpt">' + (API.live ? '' : '<div class="demo">نسخة تجريبية — ليست فاتورة</div>') +
      (o.logo ? '<img class="logo" src="img/logo.png" alt="' + esc(s.company_name) + '">' : '<div class="c nm0">' + esc(s.company_name) + '</div>') + (o.logo && o.legal === 'top' ? '<div class="c co">' + esc(s.company_name) + '</div>' : '') +
      '<div class="c rwho"><b>' + esc(br.name || '') + '</b>' + (o.addr && (br.address || s.address) ? '<span>' + esc(br.address || s.address) + '</span>' : '') + (o.tel && (br.phone || s.phone) ? '<span>للتواصل ' + N(esc(br.phone || s.phone)) + '</span>' : '') + '</div>' +
      '<div class="ttl">' + docTitle(sale) + '</div>' +
      '<div class="kv"><span>' + (cn ? 'رقم الإشعار' : 'رقم الفاتورة') + '</span><b>' + N(esc(sale.no)) + '</b><span>التاريخ</span><b>' + dt(sale.at) + '</b><span>الرقم الضريبي</span><b>' + N(esc(s.vat_number)) + '</b>' +
      (orig ? '<span>مرجع الفاتورة</span><b>' + N(esc(orig.no)) + '</b>' : '') + (o.showSales && sale.salesperson_id ? '<span>البائع</span><b>' + esc(staffName(sale.salesperson_id)) + '</b>' : '') +
      (sale.buyer ? '</div><div class="kv by"><span>المشتري</span><b>' + esc(sale.buyer.name) + '</b><span>رقمه الضريبي</span><b>' + N(esc(sale.buyer.vat_number)) + '</b>' + (sale.buyer.cr_number ? '<span>السجل التجاري</span><b>' + N(esc(sale.buyer.cr_number)) + '</b>' : '') + '<span>العنوان</span><b>' + esc(bAddr(sale.buyer)) + '</b>' : sale.customer_name || sale.customer_phone ? '<span>العميل</span><b>' + [esc(sale.customer_name || ''), sale.customer_phone ? N(esc(sale.customer_phone)) : ''].filter(Boolean).join('، ') + '</b>' : '') + '</div>' +
      '<div class="its">' + items.map(i => { const d = r2(gross(i) - +i.line_total); return '<div><b>' + esc(i.name) + '</b><b>' + N(money(i.line_total)) + '</b><span>' + N(qtyf(i.qty)) + ' ' + esc(p.unit(i)) + ' × ' + N(money(i.unit_price)) + '</span>' + (d > 0 ? '<span>خصم ' + N(money(d)) + '</span>' : '') + '</div>'; }).join('') + '</div>' +
      '<div class="sum">' + (disc > 0 ? '<span>مجموع الخصم</span>' + N(money(disc)) : '') + '<span>قبل الضريبة</span>' + N(money(sale.subtotal)) + '<span>ضريبة القيمة المضافة ' + N('15%') + '</span>' + N(money(sale.vat)) + '</div>' +
      '<div class="gt"><span>' + (cn ? 'المبلغ المسترد' : 'الإجمالي') + '</span><span><b class="n">' + money(sale.total) + '</b> ر.س</span></div>' +
      '<div class="sum">' + pays.map(x => '<span>' + esc(payName(x.method)) + (x.reference ? ' (' + N(esc(x.reference)) + ')' : '') + '</span>' + N(money(x.amount))).join('') + (+sale.change_due ? '<span>الباقي للعميل</span>' + N(money(sale.change_due)) : '') + '</div>' +
      (sale.note ? '<div class="note">ملاحظة: ' + esc(sale.note) + '</div>' : '') +
      '<div class="qr' + (String(sale.qr || '').length > 200 ? ' p2' : '') + '" data-qr></div>' + (s.invoice_footer ? '<div class="foot">' + esc(s.invoice_footer) + '</div>' : '') + (o.barcode ? '<div class="bc">' + barcode(sale.no) + '</div>' : '') + (o.logo && o.legal === 'bottom' ? '<div class="lg">' + esc(s.company_name) + '</div>' : '') + '</div>';
  }
  function a4(sale, p) {
    const { s, br, o, items, pays, orig, cn } = p;
    return '<div class="rcp a4" id="rcpt">' + (API.live ? '' : '<div class="demo">نسخة تجريبية — ليست فاتورة</div>') + '<div class="hd"><div>' + (o.logo ? '<img class="logo" src="img/logo.png" alt="">' : '') + (!o.logo || o.legal === 'top' ? '<b style="font-size:16px">' + esc(s.company_name) + '</b><br>' : '') + '<b>' + esc(br.name || '') + '</b><br>' + esc([s.street, s.building_no, s.district, s.city, s.postal_code].filter(Boolean).join('، ') || br.address || s.address || '') + (s.short_address ? '<br>العنوان المختصر: ' + N(esc(s.short_address)) : '') + (o.tel && (br.phone || s.phone) ? '<br>للتواصل ' + N(esc(br.phone || s.phone)) : '') + '<br>الرقم الضريبي: ' + N(esc(s.vat_number)) + '</div>' +
      '<div style="min-width:74mm"><div class="ttl">' + docTitle(sale) + '</div><div class="kv"><span>الرقم</span><b class="n">' + esc(sale.no) + '</b><span>التاريخ</span><span>' + dt(sale.at) + '</span>' + (orig ? '<span>مرجع الفاتورة</span>' + N(esc(orig.no)) : '') + (o.showSales && sale.salesperson_id ? '<span>البائع</span><span>' + esc(staffName(sale.salesperson_id)) + '</span>' : '') + (sale.customer_name && !sale.buyer ? '<span>العميل</span><span>' + esc(sale.customer_name) + '</span>' : '') + (sale.customer_phone ? '<span>الجوال</span>' + N(esc(sale.customer_phone)) : '') + '</div></div></div>' +
      (sale.buyer ? '<div class="bx"><b>المشتري: ' + esc(sale.buyer.name) + '</b><br>الرقم الضريبي: ' + N(esc(sale.buyer.vat_number)) + (sale.buyer.cr_number ? '، السجل التجاري: ' + N(esc(sale.buyer.cr_number)) : '') + '<br>' + esc(bAddr(sale.buyer)) + '</div>' : '') +
      '<table><thead><tr><th>الصنف</th><th>الكمية</th><th>سعر الوحدة شامل الضريبة</th><th>الخصم</th><th>قبل الضريبة</th><th>الضريبة</th><th>الإجمالي</th></tr></thead><tbody>' + items.map(i => '<tr><td>' + esc(i.name) + '</td><td>' + N(qtyf(i.qty)) + ' ' + esc(p.unit(i)) + '</td><td>' + N(money(i.unit_price)) + '</td><td>' + N(money(Math.max(0, gross(i) - +i.line_total))) + '</td><td>' + N(money(i.net)) + '</td><td>' + N(money(i.vat)) + '</td><td>' + N(money(i.line_total)) + '</td></tr>').join('') + '</tbody></table>' +
      '<div class="end"><div><div class="qr" data-qr></div></div><div><div class="sum"><span>الإجمالي قبل الضريبة</span>' + N(money(sale.subtotal)) + '<span>ضريبة القيمة المضافة ' + N('15%') + '</span>' + N(money(sale.vat)) + '</div><div class="gt"><span>' + (cn ? 'المبلغ المسترد' : 'الإجمالي شامل الضريبة') + '</span><span><b class="n">' + money(sale.total) + '</b> ر.س</span></div><div class="sum">' + pays.map(x => '<span>' + esc(payName(x.method)) + '</span>' + N(money(x.amount))).join('') + (+sale.change_due ? '<span>الباقي للعميل</span>' + N(money(sale.change_due)) : '') + '</div></div></div>' +
      (sale.note ? '<p>ملاحظة: ' + esc(sale.note) + '</p>' : '') + '<div class="foot">' + esc(s.invoice_footer || '') + (o.logo && o.legal === 'bottom' ? '<div class="lg">' + esc(s.company_name) + '</div>' : '') + '</div></div>';
  }
  // ---------- عرض السعر: نفس هوية الفاتورة، بدون رمز الهيئة ولا دفع ----------
  const qDate = d => d ? String(d).slice(0, 10).split('-').join('/') : '';
  function quoteHTML(q, size) {
    const p = parts({ branch_id: q.branch_id }), { s, br, o } = p, its = q.items || [], disc = r2(its.reduce((a, i) => a + (+i.discount || 0), 0)), by = q.buyer;
    const who = [q.customer_name ? esc(q.customer_name) : '', q.customer_phone ? N(esc(q.customer_phone)) : ''].filter(Boolean).join('، ');
    const terms = [['صلاحية العرض', 'حتى ' + N(qDate(q.valid_until))], q.payment_terms ? ['طريقة الدفع', esc(q.payment_terms)] : null, q.delivery ? ['مدة التوريد', esc(q.delivery)] : null, ['الأسعار', 'بالريال السعودي وشاملة ضريبة القيمة المضافة ' + N('15%')]].filter(Boolean);
    if (size === 'a4') {
      const bx = by ? '<div class="bx qby"><div><span class="mute">مقدّم إلى</span><b class="qbn">' + esc(by.name) + '</b>' + [by.vat_number ? 'الرقم الضريبي: ' + N(esc(by.vat_number)) : '', by.cr_number ? 'السجل التجاري: ' + N(esc(by.cr_number)) : '', [by.address, by.city].filter(Boolean).map(esc).join('، ')].filter(Boolean).join('<br>') + '</div><div>' + [by.attention ? '<span class="mute">لعناية</span><b>' + esc(by.attention) + '</b>' : '', q.customer_phone ? 'الجوال: ' + N(esc(q.customer_phone)) : '', by.email ? N(esc(by.email)) : ''].filter(Boolean).join('<br>') + '</div></div>'
        : who ? '<div class="bx"><span class="mute">مقدّم إلى: </span><b>' + who + '</b></div>' : '';
      return '<div class="rcp a4 qt" id="rcpt">' + (API.live ? '' : '<div class="demo">نسخة تجريبية</div>') + '<div class="hd"><div>' + (o.logo ? '<img class="logo" src="img/logo.png" alt="">' : '') + '<b style="font-size:15px">' + esc(s.company_name) + '</b><br>' + esc(br.name || '') + (br.address || s.address ? '، ' + esc(br.address || s.address) : '') + ((br.phone || s.phone) ? '<br>للتواصل ' + N(esc(br.phone || s.phone)) : '') + '<br>الرقم الضريبي: ' + N(esc(s.vat_number)) + (s.cr_number ? '، السجل التجاري: ' + N(esc(s.cr_number)) : '') + '</div>' +
        '<div style="min-width:74mm"><div class="ttl">عرض سعر</div><div class="kv"><span>رقم العرض</span><b class="n">' + esc(q.no) + '</b><span>التاريخ</span><span>' + dt(q.at) + '</span><span>صالح حتى</span>' + N(qDate(q.valid_until)) + (q.salesperson_id ? '<span>مقدّم العرض</span><span>' + esc(staffName(q.salesperson_id)) + '</span>' : '') + '</div></div></div>' + bx +
        (q.subject ? '<p class="qsubj"><b>الموضوع: </b>' + esc(q.subject) + '</p>' : '') + '<p class="qintro">' + (by ? 'السادة ' + esc(by.name) + ' المحترمين،' : '') + ' يسرّنا أن نقدم لكم عرض السعر التالي:</p>' +
        '<table><thead><tr><th>#</th><th>الصنف</th><th>الكمية</th><th>سعر الوحدة</th>' + (disc ? '<th>الخصم</th>' : '') + '<th>الإجمالي</th></tr></thead><tbody>' + its.map((i, k) => '<tr><td>' + N(k + 1) + '</td><td>' + esc(i.name) + '</td><td>' + N(qtyf(i.qty)) + ' ' + esc(i.unit || '') + '</td><td>' + N(money(i.unit_price)) + '</td>' + (disc ? '<td>' + (+i.discount ? N(money(i.discount)) : '') + '</td>' : '') + '<td>' + N(money(i.line_total)) + '</td></tr>').join('') + '</tbody></table>' +
        '<div class="end"><div class="qterms"><b>الشروط</b><div class="kv">' + terms.map(t => '<span>' + t[0] + '</span><span>' + t[1] + '</span>').join('') + '</div>' + (q.note ? '<p>' + esc(q.note).replace(/\n/g, '<br>') + '</p>' : '') + '</div><div><div class="sum">' + (disc ? '<span>مجموع الخصم</span>' + N(money(disc)) : '') + '<span>الإجمالي قبل الضريبة</span>' + N(money(q.subtotal)) + '<span>ضريبة القيمة المضافة ' + N('15%') + '</span>' + N(money(q.vat)) + '</div><div class="gt"><span>الإجمالي شامل الضريبة</span><span><b class="n">' + money(q.total) + '</b> ر.س</span></div></div></div>' +
        '<div class="qsign"><div><span>الختم</span></div><div><span>التوقيع</span>' + (q.salesperson_id ? '<b>' + esc(staffName(q.salesperson_id)) + '</b>' : '') + '</div></div>' +
        '<div class="foot">هذا عرض سعر وليس فاتورة ضريبية. ' + esc(s.invoice_footer || '') + '</div></div>';
    }
    return '<div class="rcp qt' + (size === '58' ? ' w58' : '') + '" id="rcpt">' + (API.live ? '' : '<div class="demo">نسخة تجريبية</div>') + (o.logo ? '<img class="logo" src="img/logo.png" alt="' + esc(s.company_name) + '">' : '<div class="c nm0">' + esc(s.company_name) + '</div>') +
      '<div class="c rwho"><b>' + esc(br.name || '') + '</b>' + (br.address || s.address ? '<span>' + esc(br.address || s.address) + '</span>' : '') + ((br.phone || s.phone) ? '<span>للتواصل ' + N(esc(br.phone || s.phone)) + '</span>' : '') + '</div><div class="ttl">عرض سعر</div>' +
      '<div class="kv"><span>رقم العرض</span><b>' + N(esc(q.no)) + '</b><span>التاريخ</span><b>' + dt(q.at) + '</b><span>صالح حتى</span><b>' + N(qDate(q.valid_until)) + '</b>' + (by ? '<span>مقدّم إلى</span><b>' + esc(by.name) + '</b>' + (by.vat_number ? '<span>الرقم الضريبي</span><b>' + N(esc(by.vat_number)) + '</b>' : '') + (by.attention ? '<span>لعناية</span><b>' + esc(by.attention) + '</b>' : '') + (q.customer_phone ? '<span>الجوال</span><b>' + N(esc(q.customer_phone)) + '</b>' : '') : who ? '<span>العميل</span><b>' + who + '</b>' : '') + (q.subject ? '<span>الموضوع</span><b>' + esc(q.subject) + '</b>' : '') + '</div>' +
      '<div class="its">' + its.map(i => '<div><b>' + esc(i.name) + '</b><b>' + N(money(i.line_total)) + '</b><span>' + N(qtyf(i.qty)) + ' ' + esc(i.unit || '') + ' × ' + N(money(i.unit_price)) + '</span>' + (+i.discount ? '<span>خصم ' + N(money(i.discount)) + '</span>' : '') + '</div>').join('') + '</div>' +
      '<div class="sum">' + (disc ? '<span>مجموع الخصم</span>' + N(money(disc)) : '') + '<span>قبل الضريبة</span>' + N(money(q.subtotal)) + '<span>ضريبة القيمة المضافة ' + N('15%') + '</span>' + N(money(q.vat)) + '</div><div class="gt"><span>الإجمالي</span><span><b class="n">' + money(q.total) + '</b> ر.س</span></div>' +
      '<div class="sum">' + terms.slice(1, -1).map(t => '<span>' + t[0] + '</span><span>' + t[1] + '</span>').join('') + '</div>' + (q.note ? '<div class="note">' + esc(q.note) + '</div>' : '') + '<div class="foot">الأسعار شاملة ضريبة القيمة المضافة. هذا عرض سعر وليس فاتورة.</div></div>';
  }
  const quoteName = q => 'عرض سعر ' + q.no;
  const makeQuotePDF = async q => buildPDF(await snap(quoteHTML(q, 'a4'), 2.5), quoteName(q));
  const printQuote = (q, size) => { size = size || opt().paper; return printHTML(quoteHTML(q, size), size); };
  const downloadQuote = async q => { try { saveFile(await makeQuotePDF(q)); toast('نزل ' + quoteName(q) + ' بصيغة PDF'); } catch (e) { toast('تعذر تجهيز ملف PDF، جرّب مرة ثانية', true); } };
  const shareQuote = q => shareDoc({ doc: 'عرض السعر', title: 'إرسال عرض السعر بالواتساب', name: quoteName(q), phone: q.customer_phone || '', anyone: true, pdfOnly: true, make: () => makeQuotePDF(q) });
  function paint(root, sale) { makeQR(root.querySelector('[data-qr]'), sale.qr); }

  // الطباعة في إطار مستقل: ورقة بطول الفاتورة بالضبط، وما تنطبع أي قطعة من الشاشة
  // الطباعة المباشرة: البرنامج مفتوح من اختصار Kiswa Cashier، والمتصفح يطبع على الطابعة الافتراضية بدون نافذة
  let KP = false; try { if (new URLSearchParams(location.search).has('kp')) localStorage.setItem('kiswa-kp', '1'); KP = localStorage.getItem('kiswa-kp') === '1'; } catch (e) { /* */ }
  const canKP = () => !KP && API.live && /Windows/.test(navigator.userAgent);
  function sheetText(href) {
    const sh = [...document.styleSheets].find(x => x.href === href); if (!sh) return ''; let rules; try { rules = sh.cssRules; } catch (e) { return ''; }
    const dir = href.replace(/[?#].*$/, '').replace(/[^/]*$/, ''); let out = '';
    for (const r of rules) out += r.cssText.replace(/url\((['"]?)(?!data:|https?:|#|\/)([^'")]+)\1\)/g, (m, q, u) => 'url(' + q + new URL(u, dir).href + q + ')') + '\n';
    return out;
  }
  async function printHTML(html, size, prep, title) {
    if (KP && (size === 'a4' || Array.isArray(size))) return toast('هذا الجهاز يطبع على طابعة الفواتير بس. نزّله PDF واطبعه من هناك', true);
    const f = document.createElement('iframe'); f.style.cssText = 'position:fixed;inset-inline-start:-9999px;top:0;width:820px;height:1200px;border:0'; f.setAttribute('aria-hidden', 'true'); f.id = 'printFrame';
    document.querySelectorAll('#printFrame').forEach(x => x.remove()); document.body.appendChild(f);
    const d = f.contentDocument; const base = document.baseURI.split(/[?#]/)[0];
    // التنسيق ينكتب داخل الإطار نفسه من الصفحة المفتوحة (مو روابط تتحمّل من جديد)، عشان لو النت بطيء في الفرع ما تطلع الفاتورة بدون تنسيق
    d.open(); d.write('<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><base href="' + esc(base) + '">' + [...document.querySelectorAll('link[rel=stylesheet]')].map(l => '<link rel="stylesheet" href="' + esc(l.href) + '">').join('') + '<style>html,body{background:#fff!important;margin:0;height:auto}.rcp{margin:0!important}*{-webkit-print-color-adjust:exact;print-color-adjust:exact}</style></head><body>' + html + '</body></html>'); d.close();
    if (prep) prep(d.body);
    await Promise.all([...d.querySelectorAll('link')].map(l => l.sheet ? 0 : new Promise(r => { l.onload = l.onerror = r; setTimeout(r, 3000); })));
    // لو ملف تنسيق ما وصل (نت بطيء)، ننسخه من الصفحة المفتوحة بس هو، عشان ما تنطبع فاتورة بدون تنسيق
    for (const l of d.querySelectorAll('link[rel=stylesheet]')) { let ok = false; try { ok = !!(l.sheet && l.sheet.cssRules.length); } catch (e) { ok = true; } if (ok) continue; const t = sheetText(l.href); if (t) { const x = d.createElement('style'); x.textContent = t; l.after(x); } }
    await Promise.all([...d.images].map(i => i.complete ? 0 : new Promise(r => { i.onload = i.onerror = r; setTimeout(r, 3000); }))); try { await d.fonts.ready; } catch (e) { /* قديم */ }
    const el = d.querySelector('.rcp'); const st_ = d.createElement('style');
    st_.textContent = Array.isArray(size) ? '@page{size:' + size[0] + 'mm ' + size[1] + 'mm;margin:0}' : size === 'a4' ? '@page{size:A4;margin:0}' : '@page{size:' + size + 'mm ' + Math.ceil(el.getBoundingClientRect().height / 96 * 25.4 + 2) + 'mm;margin:0}'; d.head.appendChild(st_);
    await new Promise(r => setTimeout(r, 60));
    const t0 = document.title; if (title) { d.title = title; document.title = title; setTimeout(() => { document.title = t0; }, 4000); window.addEventListener('afterprint', () => { document.title = t0; }, { once: true }); }
    const was = document.activeElement; try { f.contentWindow.focus(); f.contentWindow.print(); if (KP) toast('انرسلت للطابعة'); } catch (e) { toast('تعذرت الطباعة من هذا المتصفح', true); }
    f.blur(); window.focus(); if (was && was !== f && was.isConnected && was.focus) was.focus(); // حتى يصل المسح التالي للصفحة لا لإطار الطباعة
  }
  const printReceipt = (sale, size) => { if (held(sale)) return; size = size || opt().paper; return printHTML(receiptHTML(sale, size), size, b => paint(b, sale)); };

  // ---------- PDF: نفس الفاتورة المعروضة بالضبط ----------
  // نرسم كل كلمة وخط ورمز من مكانه في الصفحة على لوحة، ثم نحفظها صفحة PDF بنفس مقاس الفاتورة
  const toCanvas = (sale, size) => snap(receiptHTML(sale, size), size === 'a4' ? 2.5 : 4, h => paint(h, sale)).then(r => r[0]);
  // يرجع لوحة لكل صفحة (كل عنصر رئيسي في القالب صفحة)
  async function snap(html, k, prep) {
    const h = document.createElement('div'); h.style.cssText = 'position:fixed;left:-12000px;top:0;width:820px;background:#fff'; h.setAttribute('aria-hidden', 'true'); h.innerHTML = html; document.body.appendChild(h);
    try {
      const roots = [...h.children]; roots.forEach(root => { root.removeAttribute('id'); root.style.margin = '0'; root.style.maxWidth = 'none'; }); if (prep) prep(h);
      // الرسوم البيانية (SVG فيها أكثر من شكل) تتحول صورة قبل الرسم، والباركود يبقى مسار واحد
      await Promise.all([...h.querySelectorAll('svg')].filter(g => g.querySelectorAll('*').length > 1).map(g => { const r = g.getBoundingClientRect(); if (!r.width) return 0; const c = g.cloneNode(true); c.setAttribute('xmlns', 'http://www.w3.org/2000/svg'); c.setAttribute('width', r.width); c.setAttribute('height', r.height); c.setAttribute('font-family', 'Readex, Tahoma, Arial, sans-serif'); c.querySelectorAll('[fill^="var("]').forEach(e => e.setAttribute('fill', '#ffffff')); c.querySelectorAll('title').forEach(e => e.remove()); const i = new Image(r.width, r.height); i.style.cssText = 'display:block;width:' + r.width + 'px;height:' + r.height + 'px'; i.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(c.outerHTML); g.replaceWith(i); return i.decode().catch(() => 0); }));
      await Promise.all([400, 500, 600, 700].map(w => document.fonts.load(w + ' 14px Readex', 'فاتورة 0123').catch(() => 0))); await Promise.all([...h.querySelectorAll('img')].map(i => i.complete ? 0 : new Promise(r => { i.onload = i.onerror = r; setTimeout(r, 4000); })));
      return roots.map(root => {
      const B = root.getBoundingClientRect(), cv = document.createElement('canvas'); cv.width = Math.round(B.width * k); cv.height = Math.ceil(B.height * k); const x = cv.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, cv.width, cv.height); x.scale(k, k); x.translate(-B.left, -B.top);
      const walk = el => {
        const s = getComputedStyle(el); if (s.display === 'none') return; const r = el.getBoundingClientRect();
        if (el.hasAttribute('data-qr')) { const q = el.querySelector('canvas'); if (q) { x.imageSmoothingEnabled = false; x.drawImage(q, r.left, r.top, r.width, r.height); x.imageSmoothingEnabled = true; } return; }
        if (el.tagName === 'IMG') { if (el.naturalWidth) x.drawImage(el, r.left, r.top, r.width, r.height); return; }
        if (el.tagName === 'svg') { const v = el.viewBox.baseVal; x.save(); x.translate(r.left, r.top); x.scale(r.width / v.width, r.height / v.height); x.fillStyle = '#000'; x.fill(new Path2D(el.querySelector('path').getAttribute('d'))); x.restore(); return; }
        if (!/^rgba\(0, 0, 0, 0\)$|transparent/.test(s.backgroundColor)) { x.fillStyle = s.backgroundColor; const q = Math.min(parseFloat(s.borderTopLeftRadius) || 0, r.width / 2, r.height / 2); if (q) { x.beginPath(); x.moveTo(r.left + q, r.top); x.arcTo(r.right, r.top, r.right, r.bottom, q); x.arcTo(r.right, r.bottom, r.left, r.bottom, q); x.arcTo(r.left, r.bottom, r.left, r.top, q); x.arcTo(r.left, r.top, r.right, r.top, q); x.closePath(); x.fill(); } else x.fillRect(r.left, r.top, r.width, r.height); }
        const W = ['Top', 'Right', 'Bottom', 'Left'].map(n => s['border' + n + 'Style'] === 'none' ? 0 : parseFloat(s['border' + n + 'Width'])), rad = Math.min(parseFloat(s.borderTopLeftRadius) || 0, r.width / 2, r.height / 2);
        const pen = (n, w) => { x.strokeStyle = s['border' + n + 'Color']; x.lineWidth = w; x.setLineDash(/dash|dot/.test(s['border' + n + 'Style']) ? [3, 3] : []); };
        if (rad && W.every(w => w)) { const w = W[0]; pen('Top', w); x.beginPath(); const a = r.left + w / 2, b = r.top + w / 2, c = r.right - w / 2, d = r.bottom - w / 2, q = rad - w / 2; x.moveTo(a + q, b); x.arcTo(c, b, c, d, q); x.arcTo(c, d, a, d, q); x.arcTo(a, d, a, b, q); x.arcTo(a, b, c, b, q); x.closePath(); x.stroke(); }
        else [['Top', r.left, r.top + W[0] / 2, r.right, r.top + W[0] / 2], ['Right', r.right - W[1] / 2, r.top, r.right - W[1] / 2, r.bottom], ['Bottom', r.left, r.bottom - W[2] / 2, r.right, r.bottom - W[2] / 2], ['Left', r.left + W[3] / 2, r.top, r.left + W[3] / 2, r.bottom]].forEach(([n, a, b, c, d], i) => { if (!W[i]) return; pen(n, W[i]); x.beginPath(); x.moveTo(a, b); x.lineTo(c, d); x.stroke(); });
        x.setLineDash([]);
        el.childNodes.forEach(n => {
          if (n.nodeType === 1) return walk(n); if (n.nodeType !== 3) return; x.font = s.fontStyle + ' ' + s.fontWeight + ' ' + s.fontSize + ' ' + s.fontFamily; x.fillStyle = s.color; x.direction = s.direction; x.textAlign = 'left'; x.textBaseline = 'alphabetic'; const g = document.createRange();
          for (const m of n.data.matchAll(/\S+/g)) { g.setStart(n, m.index); g.setEnd(n, m.index + m[0].length); const rs = g.getClientRects(); if (!rs.length) continue; const l = Math.min(...[...rs].map(z => z.left)), mt = x.measureText(m[0]); x.fillText(m[0], l, rs[0].top + (rs[0].height - mt.fontBoundingBoxAscent - mt.fontBoundingBoxDescent) / 2 + mt.fontBoundingBoxAscent); }
        });
      };
      walk(root); return { cv, mm: [B.width / 96 * 25.4, B.height / 96 * 25.4] };
      });
    } finally { h.remove(); }
  }
  const makePDF = async (sale, size) => buildPDF([await toCanvas(sale, size)], pdfName(sale));
  // اسم الملف: على الجوال عربي واضح مثل «إقفال فرع القصيم - 27 ديسمبر 2026». وعلى الكمبيوتر إنجليزي واضح، لأن واتساب الكمبيوتر يخرّب الأسماء العربية
  const EN = [['إقفالات', 'Closing'], ['إقفال', 'Closing'], ['التقرير الشهري', 'Monthly-Report'], ['تقرير', 'Report'], ['وردية', 'Shift'], ['كل الفروع', 'All-Branches'], ['النسيم', 'Naseem'], ['السلام', 'Salam'], ['النرجس', 'Narjis'], ['القصيم', 'Qassim'], ['إشعار دائن', 'Credit-Note'], ['فاتورة', 'Invoice'], ['عرض سعر', 'Quote'], [' إلى ', ' to ']].concat('يناير فبراير مارس أبريل مايو يونيو يوليو أغسطس سبتمبر أكتوبر نوفمبر ديسمبر'.split(' ').map((m, i) => [m, String(i + 1).padStart(2, '0')]));
  const onPhone = () => /iPhone|iPad|iPod|Android/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  function fileName(title) {
    const t = String(title || '').normalize('NFC'); if (onPhone() && t) return t.replace(/[\\/:*?"<>|()]/g, ' ').replace(/\s+/g, ' ').trim();
    const e = EN.reduce((v, [a, b]) => v.split(a).join(' ' + b.trim() + ' '), t), fn = (e.match(/[A-Za-z0-9][A-Za-z0-9-]*/g) || []).join('-') || new Date().toISOString().slice(0, 10); return 'Kiswa-' + fn;
  }
  async function buildPDF(pages, title) {
    const imgs = []; for (const p of pages) imgs.push(p.jpg || new Uint8Array(await (await new Promise((ok, no) => p.cv.toBlob(b => b ? ok(b) : no(new Error('pdf')), 'image/jpeg', .94))).arrayBuffer()));
    const enc = new TextEncoder(), out = [], at = []; let n = 0; const put = v => { const b = typeof v === 'string' ? enc.encode(v) : v; out.push(b); n += b.length; }; const obj = (i, ...v) => { at[i] = n; put(i + ' 0 obj\n'); v.forEach(put); put('\nendobj\n'); };
    const hex = t => '<FEFF' + [...t].map(c => c.charCodeAt(0).toString(16).padStart(4, '0')).join('') + '>', pt = mm => (mm / 25.4 * 72).toFixed(2), P = i => 4 + i * 3, N = 4 + pages.length * 3;
    put('%PDF-1.4\n'); put(new Uint8Array([37, 226, 227, 207, 211, 10])); obj(1, '<</Type/Catalog/Pages 2 0 R/ViewerPreferences<</DisplayDocTitle true>>>>'); obj(2, '<</Type/Pages/Kids[' + pages.map((_, i) => P(i) + ' 0 R').join(' ') + ']/Count ' + pages.length + '>>'); obj(3, '<</Title' + hex(title) + '/Author' + hex(st().settings.company_name || '') + '>>');
    pages.forEach((p, i) => {
      const w = pt(p.mm[0]), h = pt(p.mm[1]), o = P(i), body = 'q ' + w + ' 0 0 ' + h + ' 0 0 cm /I Do Q'; obj(o, '<</Type/Page/Parent 2 0 R/MediaBox[0 0 ' + w + ' ' + h + ']/Resources<</XObject<</I ' + (o + 1) + ' 0 R>>>>/Contents ' + (o + 2) + ' 0 R>>');
      obj(o + 1, '<</Type/XObject/Subtype/Image/Width ' + p.cv.width + '/Height ' + p.cv.height + '/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ' + imgs[i].length + '>>stream\n', imgs[i], '\nendstream'); obj(o + 2, '<</Length ' + body.length + '>>stream\n' + body + '\nendstream');
    });
    const x0 = n; put('xref\n0 ' + N + '\n0000000000 65535 f \n' + at.slice(1).map(v => String(v).padStart(10, '0') + ' 00000 n \n').join('') + 'trailer\n<</Size ' + N + '/Root 1 0 R/Info 3 0 R>>\nstartxref\n' + x0 + '\n%%EOF');
    return new File(out, fileName(title) + '.pdf', { type: 'application/pdf' });
  }
  // ملصقات الباركود كملف PDF بمقاس الملصق بالضبط (كل ملصق صفحة)، ينفتح في عارض PDF ويطبع مثل أي ملف
  // أبيض وأسود صافي: طابعات الملصقات الحرارية تطبع الرمادي نقط، فتطلع حواف الباركود مشرشرة
  function bw(cv) { const x = cv.getContext('2d'), im = x.getImageData(0, 0, cv.width, cv.height), a = im.data; for (let i = 0; i < a.length; i += 4) { const v = (a[i] * 299 + a[i + 1] * 587 + a[i + 2] * 114) / 1000 < 150 ? 0 : 255; a[i] = a[i + 1] = a[i + 2] = v; a[i + 3] = 255; } x.putImageData(im, 0, 0); }
  async function labelsPDF(htmls, mm, name) {
    const pages = []; const k = mm[0] > 100 ? 3 : 6;
    for (let i = 0; i < htmls.length; i += 40) { const r = await snap(htmls.slice(i, i + 40).join(''), k); r.forEach(x => { bw(x.cv); pages.push({ cv: x.cv, mm }); }); }
    return buildPDF(pages, name);
  }
  const pdfName = s => (s.kind === 'credit_note' ? 'إشعار دائن كسوة قماش ' : 'فاتورة كسوة قماش ') + s.no;
  const pdfSize = sale => sale.buyer || opt().paper === 'a4' ? 'a4' : '80';
  const saveFile = f => { const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); };
  async function downloadPDF(sale) { if (held(sale)) return; try { const f = await makePDF(sale, pdfSize(sale)); saveFile(f); toast('نزلت ' + pdfName(sale) + ' بصيغة PDF'); } catch (e) { toast('تعذر تجهيز ملف PDF، جرّب مرة ثانية', true); } }
  const waPhone = v => { let d = K.digits(v).replace(/\D/g, ''); if (/^05\d{8}$/.test(d)) d = '966' + d.slice(1); else if (/^5\d{8}$/.test(d)) d = '966' + d; return /^\d{10,15}$/.test(d) ? d : ''; };
  const waNote = sale => { const p = parts(sale), s = p.s, br = p.br; return [(sale.kind === 'credit_note' ? 'إشعار دائن' : 'فاتورتك') + ' رقم ' + sale.no + ' من ' + (s.company_name || 'كسوة قماش') + (br.name ? '، ' + br.name : ''), 'المبلغ: ' + money(sale.total) + ' ر.س', br.address ? 'العنوان: ' + br.address : '', br.phone ? 'للتواصل: ' + br.phone : '', 'شكراً لزيارتكم'].filter(Boolean).join('\n'); };
  const custPhone = sale => sale.customer_phone || ((st().customers || []).find(c => c.id === sale.customer_id) || {}).phone || '';
  const shareWhatsApp = sale => !held(sale) && shareDoc({ title: 'إرسال الفاتورة بالواتساب', name: pdfName(sale), phone: custPhone(sale), anyone: true, pdfOnly: true, direct: window.API && API.live && st().settings.wa_ready ? sale : null, make: () => makePDF(sale, pdfSize(sale)) });
  // o.note: رسالة مكتوبة مع المحادثة. o.anyone: الرقم اختياري، وبدونه يختار المستلم من واتساب
  function shareDoc(o) {
    let file = null; const touch = window.matchMedia('(pointer:coarse)').matches;
    const d = modal('<div class="row between"><h2>' + o.title + '</h2><button class="btn sm ghost" data-close>إغلاق</button></div><div class="pdfc"><span class="pdfi">PDF</span><span><b>' + esc(o.name) + '.pdf</b><span class="small mute" id="wst">جاري تجهيز الملف…</span></span></div><label class="f">' + (o.anyone ? 'رقم المستلم (اختياري)' : 'جوال العميل') + '<input id="wp" inputmode="tel" placeholder="05xxxxxxxx" dir="ltr" value="' + esc(o.phone) + '"></label><div class="stack" id="wb" style="gap:8px"></div><p class="small mute" id="wh" style="margin:0"></p>', { noFocus: !!o.phone || touch });
    const draw = () => {
      const can = !!(file && navigator.canShare && navigator.canShare({ files: [file] })), first = can && (touch || !!o.note); const A = (id, t, p) => '<button class="btn' + (p ? ' pri' : '') + '" id="' + id + '" style="min-height:50px"' + (file ? '' : ' disabled') + '>' + t + '</button>';
      if (o.pdfOnly) {
        const D = o.doc || 'الفاتورة';
        const ph = waPhone($('#wp', d.el).value.trim());
        if (o.direct) {
          $('#wb', d.el).innerHTML = A('wdr', K.icon('wa') + 'إرسال للعميل مباشرة', 1) + (can ? A('wsh', 'مشاركة الملف من الجهاز') : '');
          $('#wh', d.el).textContent = ph ? 'توصل الفاتورة PDF على واتساب ' + $('#wp', d.el).value.trim() + ' من رقم المنشأة، بدون ما تفتح واتساب.' : 'اكتب رقم جوال العميل، وتوصله الفاتورة PDF على واتساب من رقم المنشأة.';
        } else {
        $('#wb', d.el).innerHTML = (can ? A('wsh', K.icon('wa') + 'إرسال ' + D + ' PDF بالواتساب', 1) : '') + A('wop', can ? (ph ? 'فتح محادثة العميل وتنزيل الملف' : 'تنزيل الملف وفتح واتساب') : K.icon('wa') + (ph ? 'فتح محادثة العميل وتنزيل الملف' : 'تنزيل الملف وفتح واتساب'), !can);
        $('#wh', d.el).textContent = can ? 'تطلع قائمة المشاركة: اختر واتساب، وبعدها ' + (ph ? 'ابحث عن رقم العميل ' + $('#wp', d.el).value.trim() : 'العميل') + '. ينرسل ملف ' + D + ' نفسه بدون أي كلام.' : 'ينزل ملف ' + D + ' وتنفتح المحادثة. اسحب الملف للمحادثة واضغط إرسال.';
        }
      } else
      $('#wb', d.el).innerHTML = first ? A('wsh', K.icon('wa') + 'إرسال ملف PDF', 1) + A('wop', o.anyone ? 'فتح واتساب' : 'فتح محادثة الرقم') : A('wop', K.icon('wa') + (o.anyone ? 'تنزيل الملف وفتح واتساب' : 'تنزيل الملف وفتح محادثة العميل'), 1) + (can ? A('wsh', 'مشاركة الملف من الجهاز') : '');
      if (!o.pdfOnly) $('#wh', d.el).textContent = first ? 'اختر واتساب من القائمة ثم المستلم، والملف يوصله كمرفق.' + (o.anyone ? '' : ' إذا الرقم مو محفوظ عندك استخدم «فتح محادثة الرقم»: ينزل الملف وتفتح المحادثة، وترفقه من الملفات.') : 'تفتح المحادثة والملف ينزل في التنزيلات. اسحبه للمحادثة واضغط إرسال.';
      const s = $('#wsh', d.el), op = $('#wop', d.el); if (s) s.onclick = async () => { try { await navigator.share({ files: [file] }); d.close(); } catch (e) { if (e.name !== 'AbortError') { saveFile(file); toast('تعذرت المشاركة من هذا المتصفح، ونزل الملف على الجهاز', true); } } };
      const dr = $('#wdr', d.el); if (dr) dr.onclick = async () => { const v = $('#wp', d.el).value.trim(); if (!waPhone(v)) { toast(v ? 'رقم الجوال غير صحيح' : 'اكتب رقم جوال العميل', true); return $('#wp', d.el).focus(); }
        dr.disabled = true; $('#wst', d.el).textContent = 'جاري الإرسال…';
        try { const b64 = await new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1]); r.onerror = no; r.readAsDataURL(file); }); await run('wa_send', { sale_id: o.direct.id, phone: v, pdf: b64 }); toast('انرسلت الفاتورة PDF على واتساب ' + v); d.close(); }
        catch (e) { dr.disabled = false; if (d.el.isConnected) $('#wst', d.el).textContent = 'ما انرسلت. جرّب مرة ثانية أو شارك الملف من الجهاز'; } };
      if (op) op.onclick = () => { const v = $('#wp', d.el).value.trim(), n = waPhone(v); if (!n && (v || !o.anyone)) { toast(v ? 'رقم الجوال غير صحيح' : 'اكتب رقم جوال العميل', true); return $('#wp', d.el).focus(); } if (o.sent) o.sent(v); saveFile(file); window.open('https://wa.me/' + (n || ''), '_blank', 'noopener'); $('#wst', d.el).textContent = 'نزل الملف. أرفقه في المحادثة المفتوحة'; };
    };
    draw(); $('#wp', d.el).oninput = () => { if (o.pdfOnly && file) draw(); }; o.make().then(f => { file = f; if (!d.el.isConnected) return; $('#wst', d.el).textContent = 'جاهز، ' + Math.max(1, Math.round(f.size / 1024)) + ' كيلوبايت'; draw(); }).catch(() => { if (d.el.isConnected) $('#wst', d.el).textContent = 'تعذر تجهيز الملف. أغلق النافذة وجرّب مرة ثانية'; });
  }
  const actions = () => '<button class="btn pri" data-a="print">' + K.icon('print') + 'طباعة</button><button class="btn" data-a="wa">' + K.icon('wa') + 'واتساب</button><button class="btn" data-a="pdf">' + K.icon('down') + 'PDF</button><button class="btn" data-a="a4">طباعة A4</button>';
  function bindActions(root, sale) { root.querySelectorAll('[data-a]').forEach(b => b.onclick = async () => { const a = b.dataset.a; if (a === 'wa') shareWhatsApp(sale); else if (a === 'pdf') { b.disabled = true; await downloadPDF(sale); b.disabled = false; } else if (a === 'a4' && KP) { b.disabled = true; await downloadPDF(sale); b.disabled = false; } else printReceipt(sale, a === 'a4' ? 'a4' : null); }); if (K.saleExtras) K.saleExtras(root, sale); }

  function showReceipt(sale, extra) {
    const z = zatcaState(sale); const size = opt().paper === 'a4' ? '80' : opt().paper;
    const m = modal('<div class="row between"><h2>' + (sale.kind === 'credit_note' ? 'إشعار دائن ' : 'فاتورة ') + '<span class="num">' + esc(sale.no) + '</span></h2><button class="btn sm ghost" data-close>إغلاق</button></div>' +
      zatcaBar(sale) +
      '<div class="done rw1"><div class="rw" style="background:var(--sand);border-radius:12px;padding:16px;grid-column:1/-1">' + receiptHTML(sale, size) + '</div></div><div class="row">' + actions() + (extra || '') + '</div>' + (z && z.ok ? '<p class="mute small" style="margin:0">' + (sale.zatca_status === 'cleared' ? 'معتمدة من هيئة الزكاة (المرحلة الثانية).' : 'موقّعة لهيئة الزكاة (المرحلة الثانية).') + '</p>' : ''), { noFocus: true });
    paint(m.el, sale); bindActions(m.el, sale);
    bindZatca(m.el, sale, () => { m.close(); K.openSale && extra ? K.openSale(sale.id) : showReceipt(sale, extra); });
    if (z && z.rejected && sale.buyer && !sale.zatca_error) run('zatca_sign', sale.id).then(() => { Object.assign(sale, st().sales.find(x => x.id === sale.id)); const b = $('.zkbar', m.el); if (b && sale.zatca_error) b.firstChild.insertAdjacentHTML('afterend', '<span class="small" dir="auto">' + esc(sale.zatca_error) + '</span>'); }).catch(() => { }); // سبب الرفض من الخادم
    return m;
  }
  Object.assign(K, { labelsPDF, saveFile, canKP, quoteHTML, printQuote, downloadQuote, shareQuote, makeQuotePDF, zatcaState, zatcaBar, bindZatca, receiptHTML, paint, makeQR, barcode, printHTML, printReceipt, showReceipt, shareWhatsApp, shareDoc, saveFile, snap, buildPDF, fileName, makePDF, receiptActions: actions, bindActions });
})();
