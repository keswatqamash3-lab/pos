// سجل الأخطاء: لون غلط، مقاس غلط، قطعة ناقصة... لكل موظف، مع تقرير يومي للإدارة
(function () {
  'use strict';
  const { $, $$, esc, money, st, me, can, toast, modal, icon, localDay, App, Views } = K;
  const ui = App.ui;
  const ask = (name, ...a) => API.live ? API.ask(name, ...a) : Promise.resolve().then(() => DemoEngine.call(name, ...a)).catch(e => { throw { userMessage: e.userMessage || e.message }; });
  const KINDS = [['لون غلط', '#d9480f'], ['مقاس غلط', '#7048e8'], ['منتج غلط', '#c2255c'], ['نقص في الطلب', '#e67700'], ['كمية غلط', '#1971c2'], ['تغليف أو تلف', '#2b8a3e'], ['عنوان أو شحن غلط', '#0c8599'], ['تأخير تجهيز', '#5c7cfa'], ['أخرى', '#868e96']];
  const KC = k => (KINDS.find(x => x[0] === k) || KINDS[KINDS.length - 1])[1];
  const CH = { store: 'المتجر الإلكتروني', wa: 'الواتساب', branch: 'الفرع' };
  const ACTS = ['إعادة إرسال', 'استبدال', 'استرجاع المبلغ', 'اعتذار فقط'];
  const ROLE = { warehouse: 'تجهيز الطلبات', salesperson: 'بائع', cashier: 'كاشير', branch_manager: 'مدير فرع', accountant: 'محاسب', admin: 'المالك' };
  const M = { key: '', list: null, busy: false, err: '', staff: null };
  const addD = (d, n) => { const x = new Date(d + 'T12:00:00'); x.setDate(x.getDate() + n); return localDay(x); };

  async function load(p, force) {
    const from = p.from < addD(p.to, -29) ? p.from : addD(p.to, -29), key = from + '|' + p.to;
    if (M.busy || (!force && M.key === key && M.list)) return;
    M.busy = true;
    try { const [l, s] = await Promise.all([ask('mistake_list', from, p.to), M.staff ? Promise.resolve(M.staff) : ask('mistake_staff')]); M.list = l || []; M.staff = s || []; M.key = key; M.err = ''; }
    catch (e) { M.err = e.userMessage || e.message; M.list = M.list || []; }
    M.busy = false; if (App.view === 'mist') { App.keepScroll = true; K.render(); }
  }
  const inP = (m, p) => m.day >= p.from && m.day <= p.to;
  const who = m => m.staff_name || 'غير محدد';

  function stats(p) {
    const all = M.list || [], L = all.filter(m => inP(m, p)), d30 = addD(p.to, -29), last30 = all.filter(m => m.day >= d30);
    const by = new Map(); L.forEach(m => { const k = m.staff_id || 'n:' + who(m), x = by.get(k) || { name: who(m), n: 0, cost: 0, kinds: {}, n30: 0 }; x.n++; x.cost += +m.cost || 0; x.kinds[m.kind] = (x.kinds[m.kind] || 0) + 1; by.set(k, x); });
    by.forEach((x, k) => { x.n30 = last30.filter(m => (m.staff_id || 'n:' + who(m)) === k).length; });
    const kinds = {}; L.forEach(m => { kinds[m.kind] = (kinds[m.kind] || 0) + 1; });
    return { L, people: [...by.values()].sort((a, b) => b.n - a.n || b.cost - a.cost), kinds: Object.entries(kinds).sort((a, b) => b[1] - a[1]), cost: L.reduce((a, m) => a + (+m.cost || 0), 0) };
  }

  Views.mist = () => {
    const p = ui.misP || (ui.misP = K.periodOf('today'));
    const head = K.head('سجل الأخطاء', 'أخطاء تجهيز الطلبات والبيع، عشان ما تتكرر', '<button class="btn" id="misRep">' + icon('print') + 'تقرير الإدارة</button><button class="btn pri" id="misAdd">' + icon('plus') + 'تسجيل خطأ</button>');
    const per = K.periodChips(p, np => { ui.misP = np; K.render(); });
    if (!M.list || M.key.split('|')[1] !== p.to || M.key.split('|')[0] > p.from) { load(p); if (!M.list) return head + per + '<div class="card"><p class="mute">جاري التحميل…</p></div>'; }
    const S = stats(p), top = S.kinds[0];
    const kpi = '<div class="mis-k"><div class="hero"><small>عدد الأخطاء</small><b class="num">' + S.L.length + '</b><em>' + esc(K.periodName ? K.periodName(p) || '' : '') + '</em></div>' +
      '<div><small>تكلفة الأخطاء</small><b class="num">' + money(S.cost) + '</b><em>شحن واستبدال</em></div>' +
      '<div><small>أكثر خطأ</small><b>' + (top ? esc(top[0]) : '—') + '</b><em>' + (top ? '<span class="num">' + top[1] + '</span> مرة' : 'ما فيه') + '</em></div>' +
      '<div class="' + (S.people.some(x => x.n30 >= 3) ? 'warn' : '') + '"><small>تكرار (3+ خلال 30 يوم)</small><b class="num">' + S.people.filter(x => x.n30 >= 3).length + '</b><em>موظف</em></div></div>';
    const people = S.people.length ? '<div class="card mis-pp"><h2>حسب الموظف</h2>' + S.people.map((x, i) => '<div class="mis-p' + (x.n30 >= 3 ? ' rep' : '') + '" style="--i:' + i + '">' + K.avatar({ full_name: x.name }) + '<span class="mis-pt"><b>' + esc(x.name) + (x.n30 >= 3 ? '<span class="mis-rep">يتكرر · ' + x.n30 + ' خلال 30 يوم</span>' : '') + '</b><small>' + Object.entries(x.kinds).map(([k, n]) => '<i style="--c:' + KC(k) + '">' + esc(k) + (n > 1 ? ' ×' + n : '') + '</i>').join('') + '</small></span><span class="mis-pn"><b class="num">' + x.n + '</b><small>خطأ</small></span></div>').join('') + '</div>' : '';
    const list = S.L.length ? S.L.map((m, i) => '<article class="mis-it" style="--c:' + KC(m.kind) + ';--i:' + i + '"><div class="mis-ih"><span class="mis-kind">' + esc(m.kind) + '</span><b>جهّزه ' + esc(who(m)) + '</b><span class="mute small">' + esc(CH[m.channel] || m.channel || '') + (m.ref ? ' · طلب <span class="num">#' + esc(m.ref) + '</span>' : '') + '</span><span class="sp"></span><span class="mute small num">' + esc(m.day) + '</span>' + (can('admin') || m.created_by === me().id ? '<button class="mis-x" data-mdel="' + m.id + '" aria-label="حذف">' + icon('trash') + '</button>' : '') + '</div>' +
      (m.ordered || m.sent ? '<div class="mis-cmp"><div><small>طلب العميل</small><b>' + esc(m.ordered || '—') + '</b></div><span class="mis-arr">←</span><div class="bad"><small>اللي انرسل</small><b>' + esc(m.sent || '—') + '</b></div></div>' : '') +
      '<div class="mis-ft">' + (m.customer ? '<span>' + icon('customers') + esc(m.customer) + '</span>' : '') + (m.seller_name ? '<span>' + icon('staff') + 'البائع ' + esc(m.seller_name) + '</span>' : '') + (m.order_total ? '<span>قيمة الطلب <b class="num">' + money(m.order_total) + '</b></span>' : '') + (m.action ? '<span>' + icon('ret') + esc(m.action) + '</span>' : '') + (+m.cost ? '<span class="cost">' + icon('cash') + 'التكلفة <b class="num">' + money(m.cost) + '</b></span>' : '') + (m.proof ? '<button class="mis-pf" data-proof="' + esc(m.proof) + '">' + icon('camera') + 'الإثبات</button>' : '') + (m.note ? '<span class="nt">' + esc(m.note) + '</span>' : '') + '<span class="by">سجّله ' + esc(m.by || '') + '</span></div></article>').join('')
      : '<div class="card mis-empty">' + icon('check') + '<b>ما فيه أخطاء مسجلة في هالفترة</b><span class="mute small">أي خطأ يوصلك من عميل، سجّله هنا عشان يطلع في تقرير الإدارة.</span></div>';
    return '<div class="mis">' + head + per + (M.err ? '<div class="card bad">' + esc(M.err) + '</div>' : '') + kpi + '<div class="mis-g">' + people + '<div class="mis-l">' + list + '</div></div></div>';
  };

  Views.mist_bind = m => {
    const a = $('#misAdd', m); if (a) a.onclick = () => addDialog();
    const r = $('#misRep', m); if (r) r.onclick = () => report(ui.misP);
    $$('[data-proof]', m).forEach(b => b.onclick = () => openProof(b.dataset.proof));
    $$('[data-mdel]', m).forEach(b => b.onclick = async () => { if (!confirm('حذف هذا الخطأ من السجل؟')) return; try { await ask('mistake_del', b.dataset.mdel); toast('انحذف'); K.mistClear && K.mistClear(); load(ui.misP, true); } catch (e) { toast(e.userMessage || e.message, true); } });
  };

  const shrink = (file, max, q) => new Promise((ok, no) => { const i = new Image(), u = URL.createObjectURL(file); i.onload = () => { const k = Math.min(1, max / Math.max(i.width, i.height)), c = document.createElement('canvas'); c.width = Math.round(i.width * k); c.height = Math.round(i.height * k); c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); URL.revokeObjectURL(u); c.toBlob(b => b ? ok(b) : no(), 'image/jpeg', q); }; i.onerror = () => { URL.revokeObjectURL(u); no(); }; i.src = u; });
  const KI = { 'لون غلط': '🎨', 'مقاس غلط': '📏', 'منتج غلط': '🔁', 'نقص في الطلب': '📦', 'كمية غلط': '🔢', 'تغليف أو تلف': '🩹', 'عنوان أو شحن غلط': '🚚', 'تأخير تجهيز': '⏱', 'أخرى': '•' };
  async function addDialog() {
    if (!M.staff) { try { M.staff = await ask('mistake_staff'); } catch (e) { return toast(e.userMessage || e.message, true); } }
    const ALL = (M.staff || []).slice().sort((a, b) => String(a.name).localeCompare(String(b.name), 'ar'));
    const PREP = ALL.filter(s => s.wa_only || s.role === 'warehouse');
    const avatar = s => s.photo ? '<img src="' + esc(s.photo) + '" alt="">' : '<span>' + esc(String(s.name || '؟').trim()[0] || '؟') + '</span>';
    const sec = (n, t, body, cls) => '<section class="msx ' + (cls || '') + '" style="--d:' + n + '"><h3><i>' + n + '</i>' + t + '</h3>' + body + '</section>';
    const d = modal('<div class="msd"><header class="msd-h"><span class="msd-ic">' + icon('odd') + '</span><div><b>تسجيل خطأ</b><small>رقم الطلب، مين جهّزه، وش صار. ويطلع للإدارة في التقرير.</small></div><button class="msd-x" data-close aria-label="إغلاق">' + icon('close') + '</button></header><div class="msd-b">' +
      sec(1, 'الطلب', '<div class="mis-ref"><input id="msR" inputmode="numeric" placeholder="اكتب رقم الطلب" dir="ltr" autocomplete="off"><button type="button" class="msd-go" id="msGet">' + icon('search') + '</button></div><div id="msOrd" class="mis-ord" hidden></div>') +
      sec(2, 'مين جهّز الطلب؟', '<input type="hidden" id="msS"><div class="msp">' + PREP.map((s, i) => '<button type="button" class="mspb" data-sid="' + s.id + '" style="--i:' + i + '"><span class="mspa">' + avatar(s) + '</span><b>' + esc(s.name) + '</b><small>' + (s.wa_only ? 'واتساب' : 'تجهيز الطلبات') + '</small><i class="msck">' + icon('check') + '</i></button>').join('') + '<button type="button" class="mspb more" id="msOther"><span class="mspa">' + icon('plus') + '</span><b>موظف ثاني</b><small>من القائمة</small></button></div><select id="msS2" class="mso" hidden><option value="">اختر الموظف</option>' + ALL.map(s => '<option value="' + s.id + '">' + esc(s.name) + ' · ' + esc(ROLE[s.role] || s.role) + '</option>').join('') + '</select>') +
      sec(3, 'وش الخطأ؟', '<input type="hidden" id="msK"><div class="msk">' + KINDS.map(([k, c], i) => '<button type="button" data-k="' + esc(k) + '" style="--c:' + c + ';--i:' + i + '"><em>' + (KI[k] || '•') + '</em><span>' + esc(k) + '</span></button>').join('') + '</div>' +
        '<div class="msvs"><label><small>العميل طلب</small><input id="msO" placeholder="اضغط المنتج فوق أو اكتب"></label><span class="msarr">' + icon('goback') + '</span><label class="bad"><small>ووصله</small><input id="msT" placeholder="مثلاً رمادي بدل بيج"></label></div>') +
      sec(4, 'المعالجة والتكلفة', '<input type="hidden" id="msA"><div class="msa">' + ACTS.map(a => '<button type="button" data-a="' + esc(a) + '">' + esc(a) + '</button>').join('') + '</div>' +
        '<input type="hidden" id="msCo" value="0"><div class="msc">' + [[0, 'بدون تكلفة'], [40, 'شحن وإرجاع'], [60, 'شحن واستبدال']].map(([v, l], i) => '<button type="button" data-c="' + v + '" class="' + (i === 0 ? 'on' : '') + '"><b class="num">' + (v ? v : '0') + '<small> ر.س</small></b><span>' + l + '</span></button>').join('') + '<label class="mscx"><b><input id="msCx" inputmode="decimal" placeholder="مبلغ ثاني" class="num"></b><span>اكتب المبلغ</span></label></div>') +
      sec(5, 'إثبات المحادثة', '<label class="msup" id="msUp"><input type="file" id="msF" accept="image/*,application/pdf" hidden><span class="msup-e">' + icon('camera') + '<b>ارفع صورة المحادثة</b><small>سكرين شوت من الواتساب أو صورة المنتج اللي وصل</small></span><img id="msImg" alt="" hidden><span class="msup-s" id="msUs" hidden></span></label>') +
      '<details class="msmore"><summary>تفاصيل إضافية (التاريخ والملاحظة)</summary><div class="grid g2"><label class="f"><span>تاريخ الخطأ</span><input id="msD" type="date" value="' + K.today() + '" max="' + K.today() + '"></label><label class="f"><span>ملاحظة</span><input id="msN" placeholder="اختياري"></label></div></details>' +
      '<input type="hidden" id="msC" value="store"><input type="hidden" id="msSe"><input type="hidden" id="msCu"><input type="hidden" id="msTot"><input type="hidden" id="msIt">' +
      '</div><footer class="msd-f"><button class="btn" data-close>إلغاء</button><button class="msd-ok" id="msOk"><span>' + icon('check') + 'حفظ الخطأ</span><small id="msSum">اكتب رقم الطلب</small></button></footer></div>');
    d.el.classList.add('mis-dlg2');
    const $d = id => $('#' + id, d.el), v = id => ($d(id) || {}).value || '';
    const sum = () => { const st = ALL.find(x => x.id === v('msS')); const parts = [v('msK'), st && st.name, +v('msCo') ? money(+v('msCo')) + ' ر.س' : ''].filter(Boolean); $d('msSum').textContent = parts.length ? parts.join(' · ') : 'اكتب رقم الطلب'; };
    $$('.mspb[data-sid]', d.el).forEach(b => b.onclick = () => { $$('.mspb', d.el).forEach(x => x.classList.toggle('on', x === b)); $d('msS').value = b.dataset.sid; $d('msS2').hidden = true; sum(); });
    $d('msOther').onclick = () => { $$('.mspb', d.el).forEach(x => x.classList.remove('on')); $d('msOther').classList.add('on'); const sel = $d('msS2'); sel.hidden = false; sel.focus(); $d('msS').value = sel.value; sum(); };
    $d('msS2').onchange = () => { $d('msS').value = v('msS2'); sum(); };
    $$('.msk button', d.el).forEach(b => b.onclick = () => { $$('.msk button', d.el).forEach(x => x.classList.toggle('on', x === b)); $d('msK').value = b.dataset.k; sum(); });
    $$('.msa button', d.el).forEach(b => b.onclick = () => { const on = !b.classList.contains('on'); $$('.msa button', d.el).forEach(x => x.classList.remove('on')); if (on) b.classList.add('on'); $d('msA').value = on ? b.dataset.a : ''; });
    $$('.msc button', d.el).forEach(b => b.onclick = () => { $$('.msc>*', d.el).forEach(x => x.classList.toggle('on', x === b)); $d('msCo').value = b.dataset.c; $d('msCx').value = ''; sum(); });
    $d('msCx').addEventListener('input', () => { $$('.msc>*', d.el).forEach(x => x.classList.toggle('on', x.classList.contains('mscx'))); $d('msCo').value = (K.digits ? K.digits($d('msCx').value) : $d('msCx').value).replace(/[^\d.]/g, '') || '0'; sum(); });
    let proof = null; $d('msF').onchange = () => { const f = $d('msF').files[0]; if (!f) return; proof = f; const up = $d('msUp'); up.classList.add('has'); const im = $d('msImg'); if (/^image\//.test(f.type)) { im.src = URL.createObjectURL(f); im.hidden = false; } const s2 = $d('msUs'); s2.hidden = false; s2.textContent = f.type === 'application/pdf' ? 'ملف PDF جاهز ✓' : 'الصورة جاهزة ✓ · اضغط لتغييرها'; };
    const itemsOf = t => String(t || '').split(/\s*،\s*/).map(x => x.trim()).filter(Boolean).map(x => x.replace(/ (\d+)$/, ' ×$1'));
    let last = '';
    const fetchO = async () => {
      const ref = (K.digits ? K.digits(v('msR')) : v('msR')).trim(); if (ref.replace(/\D/g, '').length < 3 || ref === last) return; last = ref;
      const box = $d('msOrd'); box.hidden = false; box.className = 'mis-ord busy'; box.innerHTML = '<span class="msld"><i></i><i></i><i></i></span><span class="mute">جاري جلب الطلب…</span>';
      let r; try { r = await ask('mistake_lookup', ref); } catch (e) { box.className = 'mis-ord bad'; box.innerHTML = esc(e.userMessage || e.message); return; }
      if (!r || !r.found) { box.className = 'mis-ord bad'; box.innerHTML = icon('odd') + '<span>ما لقيت طلب بهالرقم. تأكد منه، أو كمّل التسجيل يدوي.</span>'; return; }
      const z = r.zid, w = r.wa, its = itemsOf((z && z.items) || (w && w.items));
      const cust = (z && z.customer) || (w && w.customer) || '', tot = z ? z.total : w ? w.amount : '', day = (z && z.day) || (w && w.day) || '';
      $d('msCu').value = cust; $d('msTot').value = tot || ''; $d('msIt').value = its.join('، '); $d('msSe').value = (w && w.seller) || ''; $d('msC').value = z ? (z.channel === 'store' ? 'store' : 'wa') : 'wa';
      box.className = 'mis-ord ok';
      box.innerHTML = '<div class="mis-oh"><span class="mis-src ' + (z ? 'zid' : 'wa') + '">' + (z ? K.icon('zid') + 'زد' : 'واتساب') + '</span><b>' + esc(cust || 'بدون اسم') + '</b><span class="mute small num">#' + esc(z ? z.code : w.no) + (day ? ' · ' + esc(day) : '') + '</span><span class="sp"></span><b class="num mis-tot">' + money(tot) + ' <small>ر.س</small></b></div>' +
        '<div class="mis-om">' + (z ? '<span>' + esc(z.method || '') + '</span><span>' + (z.channel === 'store' ? 'طلب من المتجر' : 'طلب واتساب') + '</span>' + (z.cancelled ? '<span class="bad">ملغي في زد</span>' : z.status ? '<span>' + esc(z.status) + '</span>' : '') : '<span>' + esc(PMx(w.pay)) + '</span>') + '</div>' +
        (its.length ? '<small class="mis-oq">المنتج اللي صار فيه الخطأ؟</small><div class="mis-its">' + its.map((t, i) => '<button type="button" data-it="' + i + '" style="--i:' + i + '">' + esc(t) + '</button>').join('') + '</div>' : '');
      $$('[data-it]', box).forEach(b => b.onclick = () => { b.classList.toggle('on'); $d('msO').value = $$('[data-it].on', box).map(x => its[+x.dataset.it]).join('، '); });
      if (its.length === 1) { const b = $('[data-it]', box); b.classList.add('on'); $d('msO').value = its[0]; }
      // جهّزه من شاشة تجهيز الطلبات؟ نختار الموظف تلقائياً
      if (r.prep && r.prep.staff_id) { const pb = $('.mspb[data-sid="' + r.prep.staff_id + '"]', d.el); if (pb) pb.click(); else { const sel = $d('msS2'); if ([...sel.options].some(o => o.value === r.prep.staff_id)) { $d('msOther').click(); sel.value = r.prep.staff_id; $d('msS').value = sel.value; sum(); } }
        box.insertAdjacentHTML('beforeend', '<div class="mis-prep">' + icon('scan') + '<span>جهّزه <b>' + esc(r.prep.by || '') + '</b> من شاشة التجهيز' + (r.prep.complete ? '' : ' (انتهى وهو ناقص)') + '</span></div>'); }
    };
    const PMx = k => ({ transfer: 'تحويل', link: 'رابط دفع', applepay: 'أبل باي', tamara: 'تمارا', tabby: 'تابي', mada: 'مدى', cash: 'نقد' }[k] || k || '');
    let tmr; $d('msR').addEventListener('input', () => { clearTimeout(tmr); tmr = setTimeout(() => { if (v('msR').replace(/\D/g, '').length >= 6) fetchO(); }, 500); });
    $d('msR').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); last = ''; fetchO(); } });
    $d('msGet').onclick = () => { last = ''; fetchO(); };
    setTimeout(() => $d('msR').focus(), 350);
    $d('msOk').onclick = async () => {
      if (!v('msR').trim()) { $d('msR').focus(); return toast('اكتب رقم الطلب', true); } if (!v('msS')) return toast('اختر مين جهّز الطلب', true); if (!v('msK')) return toast('اختر وش الخطأ', true);
      const b = $d('msOk'); b.disabled = true; b.classList.add('busy');
      try {
        let path = null; if (proof) { const pdf = proof.type === 'application/pdf'; const blob = pdf ? proof : await shrink(proof, 1800, 0.85); path = await API.uploadMistake(blob, pdf ? 'application/pdf' : 'image/jpeg'); }
        await ask('mistake_add', { staff_id: v('msS'), kind: v('msK'), channel: v('msC'), ref: (K.digits ? K.digits(v('msR')) : v('msR')).trim(), customer: v('msCu'), ordered: v('msO'), sent: v('msT'), action: v('msA'), cost: +v('msCo') || 0, day: v('msD'), note: v('msN'), seller_name: v('msSe'), order_total: v('msTot'), items: v('msIt'), proof: path });
        d.close(); toast('انسجل الخطأ'); K.mistClear && K.mistClear(); const dd = v('msD'); if (ui.misP && (dd < ui.misP.from || dd > ui.misP.to)) ui.misP = K.periodOf('today'); load(ui.misP, true);
      } catch (e) { toast(e.userMessage || e.message, true); b.disabled = false; b.classList.remove('busy'); }
    };
  }
  async function openProof(path) {
    const d = modal('<div class="msprf"><header><b>' + icon('camera') + 'إثبات الخطأ</b><button class="msd-x" data-close>' + icon('close') + '</button></header><div class="msprf-c" id="prC"><span class="msld"><i></i><i></i><i></i></span></div></div>');
    try { const u = await API.mistakeUrl(path), c = $('#prC', d.el); c.innerHTML = /\.pdf$/i.test(path) ? '<iframe src="' + esc(u) + '"></iframe>' : '<img src="' + esc(u) + '" alt="">'; } catch (e) { $('#prC', d.el).innerHTML = '<p class="mute">' + esc(e.userMessage || e.message) + '</p>'; }
  }

  async function report(p) {
    await load(p, true); const S = stats(p); if (!S.L.length) return toast('ما فيه أخطاء في هالفترة', true);
    const per = p.from === p.to ? p.from : p.from + ' إلى ' + p.to, title = 'تقرير الأخطاء', sub = 'أخطاء تجهيز الطلبات والبيع · ' + per;
    const B = [{ h: '<div class="zb"><img src="img/logo-white.png" alt=""><div class="t"><b>' + title + '</b><span>' + esc(sub) + '</span></div></div><div class="zg"></div><div class="zi"><div><span>عدد الأخطاء</span><b><span class="n">' + S.L.length + '</span></b></div><div><span>التكلفة</span><b><span class="n">' + money(S.cost) + '</span></b></div><div><span>أكثر خطأ</span><b>' + esc(S.kinds[0] ? S.kinds[0][0] : '—') + '</b></div><div><span>يتكرر عندهم</span><b><span class="n">' + S.people.filter(x => x.n30 >= 3).length + '</span> موظف</b></div></div>' },
      { t: 'حسب الموظف', c: 'mv', head: ['الموظف', 'الأخطاء', 'الأنواع', 'آخر 30 يوم'], rows: S.people.map(x => ['<b>' + esc(x.name) + '</b>', '<span class="n">' + x.n + '</span>', esc(Object.entries(x.kinds).map(([k, n]) => k + (n > 1 ? ' ×' + n : '')).join('، ')), '<span class="n">' + x.n30 + '</span>' + (x.n30 >= 3 ? ' ⚠' : '')]) },
      { t: 'حسب نوع الخطأ', c: 'mv', head: ['النوع', 'العدد'], rows: S.kinds.map(([k, n]) => ['<b>' + esc(k) + '</b>', '<span class="n">' + n + '</span>']) },
      { t: 'التفاصيل', c: 'inv', head: ['اليوم', 'جهّزه', 'البائع', 'الخطأ', 'الطلب', 'طلب ← وصله', 'الإجراء', 'التكلفة'], rows: S.L.slice().reverse().map(m => ['<span class="n">' + esc(m.day.slice(5)) + '</span>', '<b>' + esc(who(m)) + '</b>', esc(m.seller_name || '—'), esc(m.kind), esc((CH[m.channel] || '') + (m.ref ? ' #' + m.ref : '')), esc((m.ordered || '—') + ' ← ' + (m.sent || '—')), esc(m.action || '—'), '<span class="n">' + money(m.cost) + '</span>']) }];
    const name = ('تقرير الأخطاء - ' + per).replace(/[\/:*?"<>|]/g, ' ');
    K.paper({ title, sub: esc(sub), html: () => K.layout(B, [title, esc(sub)]), name, wa: 'إرسال التقرير بالواتساب', side: '<div class="zl">' + S.people.slice(0, 6).map(x => '<span>' + esc(x.name) + '</span><span class="n">' + x.n + '</span>').join('') + '<b>المجموع</b><b class="n">' + S.L.length + '</b></div>',
      note: title + ' · ' + per + '\nعدد الأخطاء: ' + S.L.length + (S.cost ? '\nالتكلفة: ' + money(S.cost) + ' ر.س' : '') + '\n' + S.people.map(x => '• ' + x.name + ': ' + x.n + ' (' + Object.keys(x.kinds).join('، ') + ')').join('\n') });
  }
  K.mistakesReport = report;
  // ---------- مشتركة: الأخطاء تظهر في كل التقارير واللوحات ----------
  const mayM = () => { try { return can('admin', 'accountant', 'branch_manager') || !!me().wa_only; } catch (e) { return false; } };
  const MC = {}; K.mistClear = () => Object.keys(MC).forEach(k => delete MC[k]);
  K.mistFetch = (f, t) => mayM() ? ask('mistake_list', f, t).then(l => l || []).catch(() => []) : Promise.resolve([]);
  K.mistCache = (f, t, view) => { if (!mayM()) return []; const k = f + '|' + t, c = MC[k]; if (c && (c.l || c.busy) && Date.now() - c.at < 60e3) return c.l; MC[k] = { busy: true, at: Date.now(), l: c && c.l };
    K.mistFetch(f, t).then(l => { MC[k] = { l, at: Date.now() }; if (!view || App.view === view) { App.keepScroll = true; K.render(); } }); return c && c.l; };
  const byP = L => { const m = new Map(); L.forEach(x => { const k = who(x), g = m.get(k) || { name: k, n: 0, cost: 0, kinds: {} }; g.n++; g.cost += +x.cost || 0; g.kinds[x.kind] = (g.kinds[x.kind] || 0) + 1; m.set(k, g); }); return [...m.values()].sort((a, b) => b.n - a.n); };
  K.mistBlocks = (L, o) => { o = o || {}; if (!L || !L.length) return []; if (o.compact) { const P0 = byP(L), c0 = L.reduce((a2, x) => a2 + (+x.cost || 0), 0);
      return [{ h: '<div class="mis-al"><div class="mis-alh"><span class="mis-alb">⚠ تنبيه</span><b>أخطاء تجهيز الطلبات</b><span class="mis-als"><span class="n">' + L.length + '</span> خطأ' + (c0 ? ' · تكلفة على المحل <span class="n">' + money(c0) + '</span> ر.س' : '') + '</span></div>' +
        '<div class="mis-alp">' + P0.map(x => '<div><b>' + esc(x.name) + '</b><span class="n">' + x.n + '</span><small>' + esc(Object.entries(x.kinds).map(([k, n]) => k + (n > 1 ? ' ×' + n : '')).join('، ')) + (x.cost ? ' · ' + money(x.cost) + ' ر.س' : '') + '</small></div>').join('') + '</div>' +
        '<table class="mis-alt"><thead><tr><th>اليوم</th><th>جهّزه</th><th>الخطأ</th><th>رقم الطلب</th><th>الإجراء</th><th>التكلفة</th></tr></thead><tbody>' + L.slice().reverse().map(m => '<tr><td><span class="n">' + esc(String(m.day).slice(5)) + '</span></td><td><b>' + esc(who(m)) + '</b></td><td>' + esc(m.kind) + '</td><td><span class="n">' + esc(m.ref || '—') + '</span></td><td>' + esc(m.action || '—') + '</td><td><span class="n">' + money(m.cost) + '</span></td></tr>').join('') + '</tbody></table>' +
        '<div class="mis-alf"><b>أثر الخطأ:</b> شحن وإرجاع على حساب المحل، وعميل متضايق وثقته بالمتجر تنقص.<br><b>المطلوب:</b> مطابقة كل طلب مع الفاتورة (المنتج، اللون، المقاس، العدد) قبل التغليف، بدون استثناء. وأي خطأ يتكرر من نفس الموظف يُرفع للإدارة.</div></div>' }]; } const P = byP(L), cost = L.reduce((a, x) => a + (+x.cost || 0), 0);
    return [{ h: '<div class="zs mis-rb"><h4>⚠ أخطاء تجهيز الطلبات · ' + L.length + ' خطأ' + (cost ? ' · تكلفتها ' + money(cost) + ' ر.س' : '') + '</h4><div class="mis-rbp">' + P.map(x => '<div><b>' + esc(x.name) + '</b><span class="n">' + x.n + '</span><small>' + esc(Object.entries(x.kinds).map(([k, n]) => k + (n > 1 ? ' ×' + n : '')).join('، ')) + '</small></div>').join('') + '</div></div>' },
      o.compact ? { t: 'تفاصيل الأخطاء', c: 'wrt', head: ['اليوم', 'جهّزه', 'الخطأ', 'رقم الطلب', 'التكلفة'], rows: L.slice().reverse().map(m => ['<span class="n">' + esc(String(m.day).slice(5)) + '</span>', '<b>' + esc(who(m)) + '</b>', esc(m.kind), '<span class="n">' + esc(m.ref || '—') + '</span>', '<span class="n">' + money(m.cost) + '</span>']) } : { t: 'تفاصيل الأخطاء', c: 'inv', head: ['اليوم', 'جهّزه', 'الخطأ', 'الطلب', 'طلب ← وصله', 'التكلفة'], rows: L.slice().reverse().map(m => ['<span class="n">' + esc(String(m.day).slice(5)) + '</span>', '<b>' + esc(who(m)) + '</b>', esc(m.kind), esc((CH[m.channel] || '') + (m.ref ? ' #' + m.ref : '')), esc((m.ordered || '—') + ' ← ' + (m.sent || '—')), '<span class="n">' + money(m.cost) + '</span>']) }]; };
  K.mistText = L => !L || !L.length ? '' : '\n\n⚠ الأخطاء: ' + L.length + '\n' + byP(L).map(x => '• ' + x.name + ': ' + x.n + ' (' + Object.keys(x.kinds).join('، ') + ')').join('\n');
  K.mistCard = (L, opt) => { opt = opt || {}; if (!L) return ''; const P = byP(L), cost = L.reduce((a, x) => a + (+x.cost || 0), 0);
    return '<div class="' + (opt.cls || 'card') + ' mis-card' + (L.length ? ' has' : ' ok') + '"><div class="mis-ch2"><h2>' + icon('odd') + 'أخطاء التجهيز<span class="mis-cn">' + L.length + '</span></h2><a class="btn sm" href="#mist">السجل</a></div>' +
      (L.length ? '<div class="mis-cp">' + P.map((x, i) => '<div class="mis-cr" style="--i:' + i + '">' + K.avatar({ full_name: x.name }) + '<span><b>' + esc(x.name) + '</b><small>' + Object.entries(x.kinds).map(([k, n]) => '<i style="--c:' + KC(k) + '">' + esc(k) + (n > 1 ? ' ×' + n : '') + '</i>').join('') + '</small></span><b class="num mis-cv">' + x.n + '</b></div>').join('') + '</div>' + (cost ? '<p class="mis-cc">تكلفة الأخطاء <b class="num">' + money(cost) + '</b> ر.س</p>' : '') : '<p class="mis-ok">' + icon('check') + 'ما فيه أخطاء مسجلة ' + (opt.when || 'في هالفترة') + '</p>') + '</div>'; };
})();
