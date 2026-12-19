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

  function parts(sale) {
    const s = st().settings; const br = st().branches.find(b => b.id === sale.branch_id) || {};
    return { s, br, o: opt(), items: sale._items || st().sale_items.filter(i => i.sale_id === sale.id), pays: sale._pays || st().sale_payments.filter(p => p.sale_id === sale.id),
      orig: sale.original_sale_id ? st().sales.find(x => x.id === sale.original_sale_id) : null, cn: sale.kind === 'credit_note', unit: i => (K.prod(i.product_id) || {}).unit || '' };
  }
  const gross = i => r2(+i.qty * +i.unit_price);
  const N = v => '<span class="n">' + v + '</span>';

  function receiptHTML(sale, size) {
    const p = parts(sale); const { s, br, o, items, pays, orig, cn } = p; size = size || o.paper;
    if (size === 'a4') return a4(sale, p);
    const disc = r2(items.reduce((a, i) => a + Math.max(0, gross(i) - +i.line_total), 0));
    return '<div class="rcp' + (size === '58' ? ' w58' : '') + '" id="rcpt">' + (API.live ? '' : '<div class="demo">نسخة تجريبية — ليست فاتورة</div>') +
      (o.logo ? '<img class="logo" src="img/logo.png" alt="' + esc(s.company_name) + '">' : '<div class="c" style="font-size:17px;font-weight:700">' + esc(s.company_name) + '</div>') +
      '<div class="c"><b>' + esc(br.name || '') + '</b><br>' + esc(br.address || s.address || '') + (br.phone || s.phone ? '<br>' + N(esc(br.phone || s.phone)) : '') + '</div>' +
      '<div class="ttl">' + (cn ? 'إشعار دائن' : 'فاتورة ضريبية مبسطة') + '<span class="en">' + (cn ? 'Credit Note' : 'Simplified Tax Invoice') + '</span></div>' +
      '<div class="kv"><span>' + (cn ? 'رقم الإشعار' : 'رقم الفاتورة') + '</span><b class="n">' + esc(sale.no) + '</b><span>التاريخ</span>' + '<span>' + dt(sale.at) + '</span><span>الرقم الضريبي</span>' + N(esc(s.vat_number)) + '<span>السجل التجاري</span>' + N(esc(s.cr_number || '')) +
      (orig ? '<span>مرجع الفاتورة</span>' + N(esc(orig.no)) : '') + '<span>الكاشير</span><span>' + esc(staffName(sale.cashier_id)) + '</span>' +
      (o.showSales && sale.salesperson_id ? '<span>البائع</span><span>' + esc(staffName(sale.salesperson_id)) + '</span>' : '') +
      (sale.customer_name || sale.customer_phone ? '<span>العميل</span><span>' + esc([sale.customer_name, sale.customer_phone].filter(Boolean).join(' ')) + '</span>' : '') + '</div>' +
      '<table><thead><tr><th>الكمية × السعر</th><th>الإجمالي</th></tr></thead><tbody>' +
      items.map(i => { const d = r2(gross(i) - +i.line_total); return '<tr class="it"><td colspan="2" style="text-align:start">' + esc(i.name) + '</td></tr><tr class="q"><td>' + N(qtyf(i.qty)) + ' ' + esc(p.unit(i)) + ' × ' + N(money(i.unit_price)) + (d > 0 ? '<br>خصم ' + N(money(d)) : '') + '</td><td>' + N(money(i.line_total)) + '</td></tr>'; }).join('') + '</tbody></table>' +
      '<div class="sum">' + (disc > 0 ? '<span>مجموع الخصم</span>' + N(money(disc)) : '') + '<span>الإجمالي قبل الضريبة</span>' + N(money(sale.subtotal)) + '<span>ضريبة القيمة المضافة 15%</span>' + N(money(sale.vat)) + '</div>' +
      '<div class="gt"><span>' + (cn ? 'المبلغ المسترد' : 'الإجمالي شامل الضريبة') + '</span><span><b class="n">' + money(sale.total) + '</b> ر.س</span></div>' +
      '<div class="sum">' + pays.map(x => '<span>' + esc(payName(x.method)) + (x.reference ? ' (' + N(esc(x.reference)) + ')' : '') + '</span>' + N(money(x.amount))).join('') + (+sale.change_due ? '<span>الباقي للعميل</span>' + N(money(sale.change_due)) : '') + '</div>' +
      (sale.note ? '<div style="margin-top:2mm">ملاحظة: ' + esc(sale.note) + '</div>' : '') +
      '<div class="qr' + (String(sale.qr || '').length > 200 ? ' p2' : '') + '" data-qr></div>' + (o.barcode ? '<div class="bc">' + barcode(sale.no) + '</div><div class="c n">' + esc(sale.no) + '</div>' : '') +
      '<div class="foot">' + esc(s.invoice_footer || '') + '</div></div>';
  }
  function a4(sale, p) {
    const { s, br, o, items, pays, orig, cn } = p;
    return '<div class="rcp a4" id="rcpt">' + (API.live ? '' : '<div class="demo">نسخة تجريبية — ليست فاتورة</div>') + '<div class="hd"><div>' + (o.logo ? '<img class="logo" src="img/logo.png" alt="">' : '') + '<b style="font-size:16px">' + esc(s.company_name) + '</b><br>' + esc(br.name || '') + '<br>' + esc([s.street, s.building_no, s.district, s.city, s.postal_code].filter(Boolean).join('، ') || br.address || s.address || '') + '<br>الرقم الضريبي: ' + N(esc(s.vat_number)) + '<br>السجل التجاري: ' + N(esc(s.cr_number || '')) + '</div>' +
      '<div style="min-width:74mm"><div class="ttl">' + (cn ? 'إشعار دائن' : 'فاتورة ضريبية مبسطة') + '<span class="en">' + (cn ? 'Credit Note' : 'Simplified Tax Invoice') + '</span></div><div class="kv"><span>الرقم</span><b class="n">' + esc(sale.no) + '</b><span>التاريخ</span><span>' + dt(sale.at) + '</span>' + (orig ? '<span>مرجع الفاتورة</span>' + N(esc(orig.no)) : '') + (o.showSales && sale.salesperson_id ? '<span>البائع</span><span>' + esc(staffName(sale.salesperson_id)) + '</span>' : '') + (sale.customer_name ? '<span>العميل</span><span>' + esc(sale.customer_name) + '</span>' : '') + (sale.customer_phone ? '<span>الجوال</span>' + N(esc(sale.customer_phone)) : '') + '</div></div></div>' +
      '<table><thead><tr><th>الصنف</th><th>الكمية</th><th>سعر الوحدة شامل الضريبة</th><th>الخصم</th><th>قبل الضريبة</th><th>الضريبة</th><th>الإجمالي</th></tr></thead><tbody>' + items.map(i => '<tr><td>' + esc(i.name) + '</td><td>' + N(qtyf(i.qty)) + ' ' + esc(p.unit(i)) + '</td><td>' + N(money(i.unit_price)) + '</td><td>' + N(money(Math.max(0, gross(i) - +i.line_total))) + '</td><td>' + N(money(i.net)) + '</td><td>' + N(money(i.vat)) + '</td><td>' + N(money(i.line_total)) + '</td></tr>').join('') + '</tbody></table>' +
      '<div class="end"><div><div class="qr" data-qr></div></div><div><div class="sum"><span>الإجمالي قبل الضريبة</span>' + N(money(sale.subtotal)) + '<span>ضريبة القيمة المضافة 15%</span>' + N(money(sale.vat)) + '</div><div class="gt"><span>' + (cn ? 'المبلغ المسترد' : 'الإجمالي شامل الضريبة') + '</span><span><b class="n">' + money(sale.total) + '</b> ر.س</span></div><div class="sum">' + pays.map(x => '<span>' + esc(payName(x.method)) + '</span>' + N(money(x.amount))).join('') + (+sale.change_due ? '<span>الباقي للعميل</span>' + N(money(sale.change_due)) : '') + '</div></div></div>' +
      (sale.note ? '<p>ملاحظة: ' + esc(sale.note) + '</p>' : '') + '<div class="foot">' + esc(s.invoice_footer || '') + '</div></div>';
  }
  function paint(root, sale) { makeQR(root.querySelector('[data-qr]'), sale.qr); }

  // الطباعة في إطار مستقل: ورقة بطول الفاتورة بالضبط، وما تنطبع أي قطعة من الشاشة
  async function printHTML(html, size, prep) {
    const f = document.createElement('iframe'); f.style.cssText = 'position:fixed;inset-inline-start:-9999px;top:0;width:820px;height:1200px;border:0'; f.setAttribute('aria-hidden', 'true'); f.id = 'printFrame';
    document.querySelectorAll('#printFrame').forEach(x => x.remove()); document.body.appendChild(f);
    const d = f.contentDocument; const base = document.baseURI.split(/[?#]/)[0];
    d.open(); d.write('<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><base href="' + esc(base) + '">' + [...document.querySelectorAll('link[rel=stylesheet]')].map(l => '<link rel="stylesheet" href="' + esc(l.href) + '">').join('') + '<style>html,body{background:#fff!important;margin:0;height:auto}.rcp{margin:0!important}*{-webkit-print-color-adjust:exact;print-color-adjust:exact}</style></head><body>' + html + '</body></html>'); d.close();
    if (prep) prep(d.body);
    await Promise.all([...d.querySelectorAll('link')].map(l => l.sheet ? 0 : new Promise(r => { l.onload = l.onerror = r; setTimeout(r, 3000); })));
    await Promise.all([...d.images].map(i => i.complete ? 0 : new Promise(r => { i.onload = i.onerror = r; setTimeout(r, 3000); }))); try { await d.fonts.ready; } catch (e) { /* قديم */ }
    const el = d.querySelector('.rcp'); const st_ = d.createElement('style');
    st_.textContent = Array.isArray(size) ? '@page{size:' + size[0] + 'mm ' + size[1] + 'mm;margin:0}' : size === 'a4' ? '@page{size:A4;margin:0}' : '@page{size:' + size + 'mm ' + Math.ceil(el.getBoundingClientRect().height / 96 * 25.4 + 2) + 'mm;margin:0}'; d.head.appendChild(st_);
    await new Promise(r => setTimeout(r, 60));
    const was = document.activeElement; try { f.contentWindow.focus(); f.contentWindow.print(); } catch (e) { toast('تعذرت الطباعة من هذا المتصفح', true); }
    f.blur(); window.focus(); if (was && was !== f && was.isConnected && was.focus) was.focus(); // حتى يصل المسح التالي للصفحة لا لإطار الطباعة
  }
  const printReceipt = (sale, size) => { size = size || opt().paper; return printHTML(receiptHTML(sale, size), size, b => paint(b, sale)); };

  function waText(sale) {
    const p = parts(sale); const L = [p.s.company_name + ' — ' + (p.br.name || ''), (p.cn ? 'إشعار دائن ' : 'فاتورة ') + sale.no, dt(sale.at), ''];
    p.items.forEach(i => L.push('• ' + i.name + ' × ' + qtyf(i.qty) + ' = ' + money(i.line_total)));
    L.push('', 'الإجمالي شامل الضريبة: ' + money(sale.total) + ' ر.س', 'منها ضريبة: ' + money(sale.vat) + ' ر.س', '', 'شكراً لتسوقكم معنا'); return L.join('\n');
  }
  const waPhone = v => { let d = K.digits(v).replace(/\D/g, ''); if (/^05\d{8}$/.test(d)) d = '966' + d.slice(1); else if (/^5\d{8}$/.test(d)) d = '966' + d; return /^\d{10,15}$/.test(d) ? d : ''; };
  function shareWhatsApp(sale) {
    const go = p => window.open('https://wa.me/' + p + '?text=' + encodeURIComponent(waText(sale)), '_blank', 'noopener');
    const ph = waPhone(sale.customer_phone || ''); if (ph) return go(ph);
    const d = modal('<h2>إرسال الفاتورة بالواتساب</h2><label class="f">جوال العميل<input id="wp" inputmode="tel" placeholder="05xxxxxxxx" dir="ltr"></label><div class="row end"><button class="btn" data-close>إلغاء</button><button class="btn pri" id="ok">فتح الواتساب</button></div>');
    $('#ok', d.el).onclick = () => { const n = waPhone($('#wp', d.el).value); if (!n) return toast('رقم الجوال غير صحيح', true); d.close(); go(n); };
  }
  const actions = () => '<button class="btn pri" data-a="print">' + K.icon('print') + 'طباعة</button><button class="btn" data-a="a4">A4 أو PDF</button><button class="btn" data-a="wa">' + K.icon('wa') + 'واتساب</button>';
  function bindActions(root, sale) { root.querySelectorAll('[data-a]').forEach(b => b.onclick = () => b.dataset.a === 'wa' ? shareWhatsApp(sale) : printReceipt(sale, b.dataset.a === 'a4' ? 'a4' : null)); }

  function showReceipt(sale, extra) {
    const dev = zatcaDevice(sale.branch_id); const unsigned = dev && sale.zatca_status === 'not_sent' && Date.parse(sale.at) >= Date.parse(dev.activated_at); const size = opt().paper === 'a4' ? '80' : opt().paper;
    const m = modal('<div class="row between"><h2>' + (sale.kind === 'credit_note' ? 'إشعار دائن ' : 'فاتورة ') + '<span class="num">' + esc(sale.no) + '</span></h2><button class="btn sm ghost" data-close>إغلاق</button></div>' +
      (unsigned ? '<div class="demo-bar">الفاتورة انحفظت، لكن ما اكتمل توقيعها لهيئة الزكاة. <button class="btn sm" id="zre">إعادة المحاولة</button></div>' : '') +
      '<div class="done rw1"><div class="rw" style="background:var(--sand);border-radius:12px;padding:16px;grid-column:1/-1">' + receiptHTML(sale, size) + '</div></div><div class="row">' + actions() + (extra || '') + '</div>' + (dev && !unsigned && sale.zatca_status !== 'not_sent' ? '<p class="mute small" style="margin:0">موقّعة لهيئة الزكاة (المرحلة الثانية).</p>' : ''), { noFocus: true });
    paint(m.el, sale); bindActions(m.el, sale);
    const zr = $('#zre', m.el); if (zr) zr.onclick = async () => { zr.disabled = true; const s = await run('zatca_sign', sale.id).catch(() => null); if (s && s.zatca_status !== 'not_sent') { m.close(); showReceipt(s, extra); } else { zr.disabled = false; toast('ما اكتمل التوقيع، حاول بعد شوي', true); } };
    return m;
  }
  Object.assign(K, { receiptHTML, paint, makeQR, barcode, printHTML, printReceipt, showReceipt, shareWhatsApp, receiptActions: actions, bindActions });
})();
