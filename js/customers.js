// العملاء: البحث والاختيار من الكاشير، إضافة فرد أو منشأة، وصفحة إدارة العملاء
(function () {
  'use strict';
  const { $, $$, esc, money, sar, dt, st, can, App, digits, modal, toast, run, icon, render, table, tr, Views } = K;
  const ui = App.ui, PAGE = 100;
  const norm = s => digits(String(s || '')).toLowerCase().replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/\s+/g, ' ').trim();
  const phone = v => digits(String(v || '')).replace(/[^\d+]/g, '').replace(/^(\+|00)?966(?=5)/, '0').replace(/^5(?=\d{8}$)/, '05');
  const all = () => (st().customers || []).filter(c => c.active); const get = id => (st().customers || []).find(c => c.id === id);
  const TAG = c => (c.kind === 'company' ? ' <span class="tag">منشأة</span>' : '') + (c.source === 'zid' ? ' <span class="tag zid">' + K.icon('zid') + 'زد</span>' : '');
  const addr = c => [c.street, c.building_no && 'مبنى ' + c.building_no, c.district, c.city, c.postal_code].filter(Boolean).join('، ');
  function find(q, list) {
    const t = norm(q); if (!t) return list; const n = phone(q).replace(/^\+/, ''), words = t.split(' ');
    return list.filter(c => { const s = norm(c.name); return words.every(w => s.includes(w)) || (/^\d{3,}$/.test(n) && ((c.phone || '').includes(n) || String(c.code) === n || (c.vat_number || '').includes(n))); });
  }
  // اللي اشترى قريب يطلع أول
  function recent() { const at = new Map(); st().sales.forEach(s => { if (s.customer_id) at.set(s.customer_id, s.at); }); return all().sort((a, b) => (at.get(b.id) || '') < (at.get(a.id) || '') ? -1 : (at.get(b.id) || '') > (at.get(a.id) || '') ? 1 : b.code - a.code); }

  // ---------- اختيار العميل من الكاشير ----------
  function customerPicker(cur, done) {
    const base = recent(); let l = [];
    const d = modal('<div class="row between"><h2>العميل</h2><button class="btn sm ghost" data-close>إغلاق</button></div><div class="cuf filters"><div class="find">' + icon('mine') + '<input id="cq" placeholder="اسم العميل أو جواله" autocomplete="off" aria-label="بحث عن عميل"></div><button class="btn pri" id="cNw">' + icon('plus') + 'عميل جديد</button></div><div class="culist" id="cl"></div>' + (cur && (cur.customer_name || cur.customer_phone) ? '<div class="row"><button class="btn danger" id="cR">شيل العميل من الفاتورة</button></div>' : ''));
    const Q = $('#cq', d.el), pick = c => { d.close(); done(c); }; const fresh = () => { const v = Q.value.trim(), n = phone(v); return /^\+?\d{4,}$/.test(n) ? { phone: n } : { name: v }; };
    const draw = () => {
      l = find(Q.value, base).slice(0, 60); const v = Q.value.trim();
      $('#cl', d.el).innerHTML = l.length ? l.map((c, i) => '<button data-i="' + i + '"><span><b>' + esc(c.name) + '</b>' + TAG(c) + (c.kind === 'company' ? '<small class="num">' + esc(c.vat_number) + '</small>' : '') + '</span><span class="num">' + esc(c.phone || '') + '</span></button>').join('') : '<div class="empty">' + (v ? 'ما فيه عميل بهذا الاسم أو الرقم.<br><button class="btn" id="cA" style="margin-top:10px">' + icon('plus') + 'إضافة «' + esc(v) + '»</button>' : 'ما فيه عملاء مسجلين للحين. أضف أول عميل.') + '</div>';
      $$('[data-i]', d.el).forEach(b => b.onclick = () => pick(l[b.dataset.i])); const a = $('#cA', d.el); if (a) a.onclick = add;
    };
    const add = () => customerDialog(fresh(), c => pick(c)); $('#cNw', d.el).onclick = add; const r = $('#cR', d.el); if (r) r.onclick = () => pick(null);
    Q.oninput = draw; Q.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); if (l.length === 1) pick(l[0]); else if (!l.length && Q.value.trim()) add(); } }; draw();
  }

  // ---------- إضافة وتعديل ----------
  function customerDialog(c, done) {
    c = c || {}; let kind = c.kind || 'person'; const F = (k, l, x) => '<label class="f">' + l + '<input data-k="' + k + '" autocomplete="off" value="' + esc(c[k] || '') + '"' + (x || '') + '></label>', dir = ' dir="ltr" inputmode="numeric"';
    const d = modal('<h2>' + (c.id ? 'تعديل العميل' : 'عميل جديد') + '</h2><div class="seg" id="ck"><button type="button" data-v="person">عميل عادي</button><button type="button" data-v="company">منشأة (فاتورة ضريبية)</button></div><div class="grid g2">' + F('phone', 'الجوال', ' dir="ltr" inputmode="tel" placeholder="05xxxxxxxx"') + '<label class="f"><span id="cnl"></span><input data-k="name" autocomplete="off" maxlength="150" value="' + esc(c.name || '') + '"></label></div>' +
      '<div id="cx" class="stack"><div class="grid g2">' + F('vat_number', 'الرقم الضريبي', dir + ' maxlength="15" placeholder="3xxxxxxxxxxxxx3"') + F('cr_number', 'السجل التجاري (اختياري)', dir + ' maxlength="20"') + '</div><h3 style="margin:4px 0 0">العنوان الوطني</h3><div class="grid cua">' + F('city', 'المدينة') + F('district', 'الحي') + F('street', 'الشارع') + F('building_no', 'رقم المبنى (4 أرقام)', dir + ' maxlength="4"') + F('postal_code', 'الرمز البريدي (5 أرقام)', dir + ' maxlength="5"') + '</div></div>' +
      '<label class="f">ملاحظات<textarea data-k="note" rows="2" maxlength="500">' + esc(c.note || '') + '</textarea></label><div class="small bad" id="ce" role="alert"></div><div class="row end"><button class="btn" data-close>إلغاء</button><button class="btn pri" id="ok">' + (c.id ? 'حفظ' : done ? 'إضافة للفاتورة' : 'إضافة') + '</button></div>');
    const set = k => { kind = k; $$('#ck button', d.el).forEach(b => b.classList.toggle('on', b.dataset.v === k)); $('#cx', d.el).hidden = k !== 'company'; $('#cnl', d.el).textContent = k === 'company' ? 'اسم المنشأة' : 'الاسم'; }; $$('#ck button', d.el).forEach(b => b.onclick = () => set(b.dataset.v)); set(kind);
    const E = k => $('[data-k="' + k + '"]', d.el); if (c.phone && !c.name) setTimeout(() => E('name').focus(), 60);
    const bad = (k, m) => { $('#ce', d.el).textContent = m; if (k) E(k).focus(); };
    const go = async () => {
      const v = { id: c.id || null, kind }; $$('[data-k]', d.el).forEach(i => { v[i.dataset.k] = i.value.trim(); }); v.phone = phone(v.phone); ['vat_number', 'cr_number', 'building_no', 'postal_code'].forEach(k => { v[k] = digits(v[k]).replace(/\s/g, ''); });
      if (v.phone && !/^\+?\d{9,15}$/.test(v.phone)) return bad('phone', 'رقم الجوال غير صحيح'); if (!v.name && (kind === 'company' || !v.phone)) return bad('name', kind === 'company' ? 'اكتب اسم المنشأة' : 'اكتب الاسم أو الجوال');
      if (kind === 'company') { if (!/^3\d{13}3$/.test(v.vat_number)) return bad('vat_number', 'الرقم الضريبي 15 رقم، يبدأ وينتهي بـ 3'); for (const [k, m] of [['city', 'اكتب المدينة'], ['district', 'اكتب الحي'], ['street', 'اكتب الشارع']]) if (!v[k]) return bad(k, m); if (!/^\d{4}$/.test(v.building_no)) return bad('building_no', 'رقم المبنى 4 أرقام'); if (!/^\d{5}$/.test(v.postal_code)) return bad('postal_code', 'الرمز البريدي 5 أرقام'); }
      const same = !c.id && v.phone && all().find(x => x.phone === v.phone && x.kind === kind); if (same) { if (done) { d.close(); toast('الجوال مسجل من قبل باسم ' + same.name); return done(same); } return bad('phone', 'الجوال مسجل للعميل ' + same.name); }
      const b = $('#ok', d.el); b.disabled = true; try { const r = await run('save_customer', v); d.close(); toast(c.id ? 'انحفظت بيانات العميل' : 'انضاف ' + r.name); if (done) done(r); else render(); } catch (e) { b.disabled = false; bad('', e.userMessage || e.message); }
    };
    $('#ok', d.el).onclick = go; $$('input', d.el).forEach(i => { i.oninput = () => { $('#ce', d.el).textContent = ''; }; i.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); go(); } }; });
  }

  // ---------- صفحة العملاء ----------
  const stats = () => {
    if (API.live) { const z = API.lazy('customers', [], render); return z.data || null; }
    const m = {}; st().sales.forEach(s => { if (!s.customer_id) return; const x = m[s.customer_id] = m[s.customer_id] || { invoices: 0, total: 0, last_at: null }; if (s.kind === 'invoice') { x.invoices++; x.last_at = s.at; } x.total += s.kind === 'invoice' ? +s.total : -s.total; }); return m;
  };
  const last = iso => iso ? new Date(iso).toLocaleDateString('ar-SA-u-ca-gregory-nu-latn', { timeZone: 'Asia/Riyadh', day: 'numeric', month: 'long', year: 'numeric' }) : '—';
  // ===== استيراد عملاء المتجر الإلكتروني (زد) من ملف التصدير =====
  // زد ما يعطي ربط مباشر بدون اشتراك الـ API المدفوع، فنسحب العملاء من ملف التصدير اللي يطلع من لوحة زد ← العملاء ← تصدير
  const ZCOL = [['name', /^(اسم|الاسم|name|customer name|اسم العميل)/i], ['first', /(الاسم الاول|الاسم الأول|first)/i], ['last', /(الاسم الاخير|الاسم الأخير|اسم العائله|اسم العائلة|last)/i], ['phone', /(جوال|الجوال|هاتف|الهاتف|موبايل|mobile|phone|رقم التواصل|رقم الجوال)/i], ['email', /(بريد|email|e-mail)/i], ['city', /(مدينه|مدينة|city)/i], ['orders', /(عدد الطلبات|الطلبات|orders)/i], ['spent', /(اجمالي|إجمالي|مجموع|المشتريات|المبيعات|total|spent)/i], ['last_order', /(اخر طلب|آخر طلب|last order)/i], ['joined', /(تاريخ التسجيل|تاريخ الانضمام|created|registered|joined)/i]];
  function zidMap(head) {
    const m = {}; head.forEach((h, i) => { const t = String(h || '').trim(); for (const [k, re] of ZCOL) if (m[k] == null && re.test(t) && !(k === 'name' && /(اول|أول|اخير|أخير|عائل)/.test(t))) { m[k] = i; break; } }); return m;
  }
  function zidImport() {
    const d = modal('<div class="row between"><div><h2>عملاء المتجر الإلكتروني (زد)</h2><span class="mute small">يضيف عملاء زد هنا، واللي مسجل عندك بنفس الجوال يتحدث بدون تكرار</span></div><button class="btn sm ghost" data-close>إغلاق</button></div><div id="zb" class="stack"></div>', { wide: true, noFocus: true });
    const B = $('#zb', d.el);
    const first = () => {
      B.innerHTML = '<ol class="zsteps"><li>افتح <b>لوحة تحكم زد ← العملاء</b>.</li><li>اضغط أيقونة <b>تصدير بيانات العملاء</b>، وينزل عندك ملف إكسل.</li><li>اختر الملف هنا.</li></ol>' +
        '<label class="drop">' + icon('down') + '<b>اختر ملف عملاء زد</b><span>ملف إكسل (xlsx) أو CSV</span><input type="file" id="zf" accept=".xlsx,.csv,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" hidden></label>' +
        '<p class="small mute" style="margin:0">زد ما يسمح بسحب العملاء تلقائياً إلا باشتراك الربط المدفوع، فالمزامنة تكون بالملف. كررها متى ما تبي تحدّث القائمة.</p>';
      $('#zf', B).onchange = async e => {
        const f = e.target.files[0]; if (!f) return; if (/\.xls$/i.test(f.name)) return toast('صيغة xls قديمة. افتح الملف في إكسل واحفظه بصيغة xlsx', true);
        let rows; try { rows = /\.csv$/i.test(f.name) ? K.readCsv(await f.text()) : await K.readXlsx(await f.arrayBuffer()); } catch (x) { return toast('ما قدرنا نقرأ الملف. تأكد إنه ملف التصدير من زد', true); }
        let h = rows.findIndex(r => { const m = zidMap(r); return m.phone != null; }); if (h < 0) return toast('ما لقيت عمود الجوال في الملف', true);
        const m = zidMap(rows[h]), cell = (r, k) => m[k] == null ? '' : String(r[m[k]] == null ? '' : r[m[k]]).trim();
        const list = rows.slice(h + 1).map(r => ({ name: cell(r, 'name') || [cell(r, 'first'), cell(r, 'last')].filter(Boolean).join(' '), phone: phone(cell(r, 'phone')), email: cell(r, 'email'), city: cell(r, 'city'), orders: digits(cell(r, 'orders')).replace(/[^\d.]/g, ''), spent: digits(cell(r, 'spent')).replace(/[^\d.]/g, ''), last_order: cell(r, 'last_order'), joined: cell(r, 'joined') })).filter(x => x.name || x.phone);
        const ok = list.filter(x => /^\+?\d{9,15}$/.test(x.phone)), have = new Set(all().map(c => c.phone)), nw = ok.filter(x => !have.has(x.phone)).length;
        B.innerHTML = '<div class="grid g3"><div class="card kpi"><div class="l">في الملف</div><div class="v num">' + list.length + '</div></div><div class="card kpi"><div class="l">جدد</div><div class="v num">' + nw + '</div></div><div class="card kpi"><div class="l">موجودين (يتحدثون)</div><div class="v num">' + (ok.length - nw) + '</div></div></div>' +
          (list.length - ok.length ? '<p class="small mute" style="margin:0">' + (list.length - ok.length) + ' بدون جوال صحيح، ما راح ينضافون.</p>' : '') +
          '<div class="tbl-wrap" style="max-height:260px;overflow:auto">' + table(['الاسم', 'الجوال', 'المدينة', 'طلبات زد'], ok.slice(0, 50).map(x => tr([esc(x.name || '—') + (have.has(x.phone) ? ' <span class="tag">موجود</span>' : ''), '<span class="num">' + esc(x.phone) + '</span>', esc(x.city || '—'), '<span class="num">' + (x.orders || '—') + '</span>']))) + '</div>' +
          (ok.length > 50 ? '<p class="small mute" style="margin:0">أول 50 من ' + ok.length + '</p>' : '') +
          '<div class="row end"><button class="btn" id="zbk">ملف ثاني</button><button class="btn pri" id="zgo"' + (ok.length ? '' : ' disabled') + '>' + icon('sync') + 'استيراد ' + ok.length + ' عميل</button></div>';
        $('#zbk', B).onclick = first;
        $('#zgo', B).onclick = async () => {
          const b = $('#zgo', B); b.disabled = true; b.textContent = 'جاري الاستيراد…'; const tot = { added: 0, updated: 0, skipped: 0 };
          try { for (let i = 0; i < ok.length; i += 1000) { const r = await run('import_customers', { rows: ok.slice(i, i + 1000), source: 'zid' }); ['added', 'updated', 'skipped'].forEach(k => tot[k] += +(r && r[k]) || 0); } }
          catch (e) { b.disabled = false; b.textContent = 'حاول مرة ثانية'; return; }
          d.close(); toast('تم: ' + tot.added + ' عميل جديد، و' + tot.updated + ' تحدّث'); ui.cuF = ''; render();
        };
      };
    };
    first();
  }

  K.custAll = all; K.custStats = stats;
  Views.customers = () => {
    const c = ui.cuId && get(ui.cuId); if (c) return page(c); ui.cuId = null;
    const A = all(), f = ui.cuF || '', S = stats(), l = find(ui.cuQ || '', recent()).filter(x => !f || (f === 'zid' ? x.source === 'zid' : x.kind === f)), lim = ui.cuN || PAGE, n = k => A.filter(x => x.kind === k).length; const H = ['العميل', 'الجوال', 'النوع', 'الفواتير', 'مشترياته', 'آخر شراء'];
    return K.head('العملاء', A.length + ' عميل', (can('accountant') ? '' : '<button class="btn pri" id="cuNew">' + icon('plus') + 'عميل جديد</button>') + (can('admin', 'accountant') ? '<button class="btn" id="cuZ">' + icon('sync') + 'عملاء زد</button>' : '') + (can('admin') ? '<button class="btn sm" id="cuX">' + icon('down') + 'تصدير إكسل</button>' : '')) +
      '<div class="card"><div class="filters"><div class="find">' + icon('mine') + '<input id="cuQ" placeholder="اسم العميل أو جواله أو رقمه الضريبي" autocomplete="off" value="' + esc(ui.cuQ || '') + '"></div><div class="seg" id="cuF"><button data-v="" class="' + (f ? '' : 'on') + '">الكل</button><button data-v="person" class="' + (f === 'person' ? 'on' : '') + '">عادي <span class="num">' + n('person') + '</span></button><button data-v="company" class="' + (f === 'company' ? 'on' : '') + '">منشآت <span class="num">' + n('company') + '</span></button>' + (A.some(x => x.source === 'zid') ? '<button data-v="zid" class="' + (f === 'zid' ? 'on' : '') + '">من زد <span class="num">' + A.filter(x => x.source === 'zid').length + '</span></button>' : '') + '</div></div><div id="cuL" style="margin-top:14px">' +
      table(H, l.slice(0, lim).map(x => { const s = S && S[x.id]; return tr(['<b>' + esc(x.name) + '</b>' + (x.source === 'zid' ? ' <span class="tag zid">' + K.icon('zid') + 'زد</span>' : '') + '<br><span class="small mute num">' + x.code + '</span>', '<span class="num">' + esc(x.phone || '—') + '</span>', x.kind === 'company' ? '<span class="tag">منشأة</span>' : 'عادي', S ? '<span class="num">' + (s ? s.invoices : 0) + '</span>' : '…', S ? '<b class="num">' + money(s ? s.total : 0) + '</b>' : '…', S ? last(s && s.last_at) : '…'], 'class="click" data-cu="' + x.id + '"', H); }), { stack: true, empty: ui.cuQ || f ? 'ما فيه عميل يطابق البحث' : 'ما فيه عملاء للحين. ينضافون من هنا أو من الكاشير وقت البيع.' }) + (l.length > lim ? '<div class="row" style="justify-content:center;margin-top:12px"><button class="btn" id="cuM">عرض المزيد (<span class="num">' + (l.length - lim) + '</span>)</button></div>' : '') + '</div></div>';
  };
  const lastInv = z => z && !z.loading && !z.error && (z.data || []).find(x => x.kind === 'invoice' && x.status !== 'returned');
  function page(c) {
    if (API.live && c.ext === undefined) { const e = API.lazy('cext', [c.id], render); if (e.data !== undefined) c = Object.assign({}, c, { ext: e.data }); }
    const S = stats(), s = S && S[c.id], z = API.live ? API.lazy('csales', [c.id], render) : { data: st().sales.filter(x => x.customer_id === c.id).slice().reverse() }, H = ['الفاتورة', 'الفرع', 'الوقت', 'الإجمالي']; const kv = (a, b) => b ? '<div><span>' + a + '</span><b>' + b + '</b></div>' : '', N = v => v ? '<span class="num">' + esc(v) + '</span>' : '';
    return K.head('<button class="lnk back" id="bk">العملاء</button> ' + esc(c.name), 'رقم العميل ' + c.code + (c.kind === 'company' ? '، منشأة' : ''), (can('accountant') ? '' : (lastInv(z) ? '<button class="btn pri" id="cuRe" title="أصناف فاتورته ' + esc(lastInv(z).no) + ' ترجع للسلة">' + icon('ret') + 'نفس طلبه السابق</button>' : '') + '<button class="btn' + (lastInv(z) ? '' : ' pri') + '" id="cuSell">' + icon('pos') + 'فاتورة له</button><button class="btn" id="cuEd">تعديل</button>') + (c.phone ? '<button class="btn" id="cuWa">' + icon('wa') + 'واتساب</button>' : '') + (can('admin') ? '<button class="btn danger" id="cuDel">حذف</button>' : '')) +
      '<div class="grid g3"><div class="card kpi"><div class="l">مشترياته</div><div class="v">' + sar(s ? s.total : 0) + '</div></div><div class="card kpi"><div class="l">الفواتير</div><div class="v num">' + (s ? s.invoices : 0) + '</div></div><div class="card kpi"><div class="l">آخر شراء</div><div class="v" style="font-size:18px">' + last(s && s.last_at) + '</div></div></div>' +
      '<div id="cuW"></div><div class="card" style="margin-top:14px"><h2>بياناته</h2><div class="cukv">' + kv('الجوال', N(c.phone)) + kv('الرقم الضريبي', N(c.vat_number)) + kv('السجل التجاري', N(c.cr_number)) + kv('العنوان', esc(addr(c))) + kv('البريد', c.email ? '<span dir="ltr">' + esc(c.email) + '</span>' : '') + kv('المدينة', c.kind === 'person' ? esc(c.city || '') : '') + (c.ext && c.ext.zid ? kv('في متجر زد', [c.ext.zid.orders ? '<span class="num">' + c.ext.zid.orders + '</span> طلب' : '', c.ext.zid.spent ? sar(c.ext.zid.spent) : '', c.ext.zid.last_order ? 'آخر طلب ' + esc(c.ext.zid.last_order) : ''].filter(Boolean).join('، ') || 'عميل في المتجر') : '') + kv('ملاحظات', esc(c.note || '')) + kv('مسجل من', last(c.created_at)) + '</div></div><div class="card" style="margin-top:14px"><h2>فواتيره</h2>' +
      (z.loading ? '<div class="empty">جاري التحميل…</div>' : z.error ? '<div class="empty bad">' + esc(z.error) + '</div>' : table(H, z.data.map(x => tr(['<b class="num">' + esc(x.no) + '</b>' + (x.kind === 'invoice' ? '' : ' <span class="tag bad">مرتجع</span>'), esc(K.branchName(x.branch_id)), dt(x.at), sar(x.kind === 'invoice' ? x.total : -x.total)], 'class="click" data-no="' + esc(x.no) + '"', H)), { stack: true, empty: 'ما فيه فواتير باسمه' })) + '</div>';
  }
  Views.customers_bind = m => {
    const on = (id, f) => { const b = $(id, m); if (b) b.onclick = f; }, c = ui.cuId && get(ui.cuId);
    if (c) {
      const wd = w => { const b = $('#cuW'); if (b && K.walletCard) { b.innerHTML = K.walletCard(w); K.bindWallet(b, c.id, wd); } }; if (K.loadWallet) K.loadWallet(c.id).then(wd); on('#bk', () => { ui.cuId = null; render(); }); on('#cuEd', () => customerDialog(c)); on('#cuSell', () => { K.cartCustomer(c); location.hash = 'pos'; });
      on('#cuRe', async () => { const z = API.live ? API.lazy('csales', [c.id], render) : { data: st().sales.filter(x => x.customer_id === c.id).slice().reverse() }, l = lastInv(z); if (!l) return; const b = $('#cuRe', m); b.disabled = true; try { const s = (API.findSale && await API.findSale(l.no)) || st().sales.find(x => x.no === l.no); if (!s) throw new Error('ما لقيت الفاتورة'); K.repeatSale(s, c); } catch (e) { toast(e.userMessage || e.message, true); b.disabled = false; } });
      on('#cuWa', () => window.open('https://wa.me/' + c.phone.replace(/^\+/, '').replace(/^05/, '9665'), '_blank', 'noopener'));
      on('#cuDel', () => { const d = modal('<h2>حذف ' + esc(c.name) + '؟</h2><p class="mute" style="margin:0">ينشال من قائمة العملاء، وفواتيره السابقة تبقى مثل ما هي.</p><div class="row end"><button class="btn" data-close>إلغاء</button><button class="btn danger" id="y">حذف</button></div>', { noFocus: true }); $('#y', d.el).onclick = async () => { try { await run('delete_customer', c.id); d.close(); ui.cuId = null; toast('انحذف ' + c.name); render(); } catch (e) { /* */ } }; });
      $$('[data-no]', m).forEach(r => r.onclick = async () => { const s = (API.findSale && await API.findSale(r.dataset.no)) || st().sales.find(x => x.no === r.dataset.no); if (s) K.openSale(s.id); }); return;
    }
    const q = $('#cuQ', m); q.oninput = () => { ui.cuQ = q.value; ui.cuN = 0; clearTimeout(ui.cuT); ui.cuT = setTimeout(() => { if (App.view !== 'customers') return; render(); const n = $('#cuQ'); if (n) { n.focus(); n.setSelectionRange(n.value.length, n.value.length); } }, 200); };
    $$('#cuF button', m).forEach(b => b.onclick = () => { ui.cuF = b.dataset.v; ui.cuN = 0; render(); }); $$('[data-cu]', m).forEach(r => r.onclick = () => { ui.cuId = r.dataset.cu; render(); window.scrollTo(0, 0); });
    on('#cuNew', () => customerDialog()); on('#cuM', () => { ui.cuN = (ui.cuN || PAGE) + 200; App.keepScroll = true; render(); });
    on('#cuZ', zidImport);
    on('#cuX', () => { const S = stats() || {}; K.csv('العملاء', [['الرقم', 'النوع', 'الاسم', 'الجوال', 'الرقم الضريبي', 'السجل التجاري', 'المدينة', 'الحي', 'الشارع', 'المبنى', 'الرمز البريدي', 'ملاحظات', 'الفواتير', 'المشتريات']].concat(all().map(c => { const s = S[c.id] || {}; return [c.code, c.kind === 'company' ? 'منشأة' : 'عادي', c.name, c.phone, c.vat_number, c.cr_number, c.city, c.district, c.street, c.building_no, c.postal_code, c.note, s.invoices || 0, s.total || 0]; }))); });
  };
  document.addEventListener('click', e => { if (e.target.closest('#nav a[data-v="customers"]') && App.view === 'customers' && ui.cuId) { ui.cuId = null; render(); } });
  Object.assign(K, { customerPicker, customerDialog, customerAddr: addr });
})();
