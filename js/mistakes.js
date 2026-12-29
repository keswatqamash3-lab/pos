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
      '<div class="mis-ft">' + (m.customer ? '<span>' + icon('customers') + esc(m.customer) + '</span>' : '') + (m.seller_name ? '<span>' + icon('staff') + 'البائع ' + esc(m.seller_name) + '</span>' : '') + (m.order_total ? '<span>قيمة الطلب <b class="num">' + money(m.order_total) + '</b></span>' : '') + (m.action ? '<span>' + icon('ret') + esc(m.action) + '</span>' : '') + (+m.cost ? '<span class="cost">' + icon('cash') + 'التكلفة <b class="num">' + money(m.cost) + '</b></span>' : '') + (m.note ? '<span class="nt">' + esc(m.note) + '</span>' : '') + '<span class="by">سجّله ' + esc(m.by || '') + '</span></div></article>').join('')
      : '<div class="card mis-empty">' + icon('check') + '<b>ما فيه أخطاء مسجلة في هالفترة</b><span class="mute small">أي خطأ يوصلك من عميل، سجّله هنا عشان يطلع في تقرير الإدارة.</span></div>';
    return '<div class="mis">' + head + per + (M.err ? '<div class="card bad">' + esc(M.err) + '</div>' : '') + kpi + '<div class="mis-g">' + people + '<div class="mis-l">' + list + '</div></div></div>';
  };

  Views.mist_bind = m => {
    const a = $('#misAdd', m); if (a) a.onclick = () => addDialog();
    const r = $('#misRep', m); if (r) r.onclick = () => report(ui.misP);
    $$('[data-mdel]', m).forEach(b => b.onclick = async () => { if (!confirm('حذف هذا الخطأ من السجل؟')) return; try { await ask('mistake_del', b.dataset.mdel); toast('انحذف'); load(ui.misP, true); } catch (e) { toast(e.userMessage || e.message, true); } });
  };

  async function addDialog() {
    if (!M.staff) { try { M.staff = await ask('mistake_staff'); } catch (e) { return toast(e.userMessage || e.message, true); } }
    const S = (M.staff || []).slice().sort((a, b) => (a.role === 'warehouse' ? 0 : 1) - (b.role === 'warehouse' ? 0 : 1) || String(a.name).localeCompare(String(b.name), 'ar'));
    const chips = (id, list, cur) => '<input type="hidden" id="' + id + '" value="' + esc(cur || '') + '"><div class="mis-ch" data-for="' + id + '">' + list.map(([k, l, c]) => '<button type="button" data-v="' + esc(k) + '" class="' + (k === cur ? 'on' : '') + '"' + (c ? ' style="--c:' + c + '"' : '') + '>' + esc(l) + '</button>').join('') + '</div>';
    const d = modal('<h2>' + icon('odd') + ' تسجيل خطأ</h2><p class="mute small" style="margin-top:-4px">اكتب رقم الطلب وتنسحب بياناته كاملة، بعدين حدد اللي جهّزه ووش الخطأ.</p>' +
      '<div class="f"><span>رقم الطلب <b class="req">*</b></span><div class="mis-ref"><input id="msR" inputmode="numeric" placeholder="رقم طلب زد أو الواتساب" dir="ltr" autocomplete="off"><button type="button" class="btn" id="msGet">' + icon('search') + 'جلب</button></div></div>' +
      '<div id="msOrd" class="mis-ord" hidden></div>' +
      '<div class="grid g2"><label class="f"><span>اللي جهّز الطلب <b class="req">*</b></span><select id="msS"><option value="">اختر الموظف</option>' + S.map(s => '<option value="' + s.id + '">' + esc(s.name) + ' · ' + esc(ROLE[s.role] || s.role) + '</option>').join('') + '</select></label>' +
      '<label class="f"><span>البائع (اللي سجّل الطلب)</span><input id="msSe" placeholder="ينسحب من الطلب"></label></div>' +
      '<div class="f"><span>وش الخطأ؟ <b class="req">*</b></span>' + chips('msK', KINDS.map(([k, c]) => [k, k, c]), '') + '</div>' +
      '<div class="f"><span>الطلب من</span>' + chips('msC', Object.entries(CH), 'store') + '</div>' +
      '<div class="grid g2 mis-vs"><label class="f"><span>العميل طلب</span><input id="msO" placeholder="اضغط المنتج فوق أو اكتب"></label><label class="f"><span>ووصله</span><input id="msT" placeholder="مثلاً لون رمادي بدل بيج"></label></div>' +
      '<input type="hidden" id="msCu"><input type="hidden" id="msTot"><input type="hidden" id="msIt">' +
      '<div class="f"><span>وش انعمل؟</span>' + chips('msA', ACTS.map(a => [a, a]), '') + '</div>' +
      '<div class="grid g2"><label class="f"><span>التكلفة على المحل (ر.س)</span><input id="msCo" inputmode="decimal" placeholder="شحن الاستبدال مثلاً"></label><label class="f"><span>تاريخ الخطأ</span><input id="msD" type="date" value="' + K.today() + '" max="' + K.today() + '"></label></div>' +
      '<label class="f"><span>ملاحظة</span><input id="msN" placeholder="اختياري"></label>' +
      '<div class="row end" style="margin-top:14px"><button class="btn" data-close>إلغاء</button><button class="btn pri" id="msOk">' + icon('check') + 'حفظ الخطأ</button></div>');
    d.el.classList.add('mis-dlg');
    const $d = id => $('#' + id, d.el), v = id => ($d(id) || {}).value || '';
    const pick = (id, val) => { const g = $('.mis-ch[data-for="' + id + '"]', d.el); if (!g) return; $$('button', g).forEach(x => x.classList.toggle('on', x.dataset.v === val)); $d(id).value = val; };
    $$('.mis-ch', d.el).forEach(g => $$('button', g).forEach(b => b.onclick = () => { const on = !b.classList.contains('on') || g.dataset.for !== 'msA'; $$('button', g).forEach(x => x.classList.remove('on')); if (on) b.classList.add('on'); $d(g.dataset.for).value = on ? b.dataset.v : ''; }));
    const itemsOf = t => String(t || '').split(/\s*،\s*/).map(x => x.trim()).filter(Boolean).map(x => x.replace(/ (\d+)$/, ' ×$1'));
    let last = '';
    const fetchO = async () => {
      const ref = (K.digits ? K.digits(v('msR')) : v('msR')).replace(/\D/g, ''); if (ref.length < 3 || ref === last) return; last = ref;
      const box = $d('msOrd'); box.hidden = false; box.className = 'mis-ord busy'; box.innerHTML = '<span class="mute">جاري جلب الطلب…</span>';
      let r; try { r = await ask('mistake_lookup', ref); } catch (e) { box.className = 'mis-ord bad'; box.innerHTML = esc(e.userMessage || e.message); return; }
      if (!r || !r.found) { box.className = 'mis-ord bad'; box.innerHTML = icon('odd') + '<span>ما لقيت طلب بهالرقم. تأكد من الرقم، أو كمّل التسجيل يدوي.</span>'; return; }
      const z = r.zid, w = r.wa, its = itemsOf((z && z.items) || (w && w.items));
      const cust = (z && z.customer) || (w && w.customer) || '', tot = z ? z.total : w ? w.amount : '', day = (z && z.day) || (w && w.day) || '';
      $d('msCu').value = cust; $d('msTot').value = tot || ''; $d('msIt').value = its.join('، ');
      if (w && w.seller) $d('msSe').value = w.seller;
      pick('msC', z ? (z.channel === 'store' ? 'store' : 'wa') : 'wa');
      box.className = 'mis-ord ok';
      box.innerHTML = '<div class="mis-oh"><span class="mis-src ' + (z ? 'zid' : 'wa') + '">' + (z ? 'زد' : 'واتساب') + '</span><b>' + esc(cust || 'بدون اسم') + '</b><span class="mute small num">#' + esc(z ? z.code : w.no) + (day ? ' · ' + esc(day) : '') + '</span><span class="sp"></span><b class="num">' + money(tot) + ' <small>ر.س</small></b></div>' +
        '<div class="mis-om">' + (z ? '<span>' + esc(z.method || '') + '</span><span>' + (z.channel === 'store' ? 'طلب من المتجر' : 'سجّله موظف واتساب') + '</span>' + (z.cancelled ? '<span class="bad">ملغي في زد</span>' : z.status ? '<span>' + esc(z.status) + '</span>' : '') : '') + (w ? '<span>البائع: <b>' + esc(w.seller || '—') + '</b>' + (w.guess ? ' <i class="mute">(مطابقة بالمبلغ)</i>' : '') + '</span>' + (w.phone ? '<span dir="ltr" class="num">' + esc(w.phone) + '</span>' : '') : '') + '</div>' +
        (its.length ? '<small class="mis-oq">المنتج اللي صار فيه الخطأ؟</small><div class="mis-its">' + its.map((t, i) => '<button type="button" data-it="' + i + '">' + esc(t) + '</button>').join('') + '</div>' : '');
      $$('[data-it]', box).forEach(b => b.onclick = () => { b.classList.toggle('on'); $d('msO').value = $$('[data-it].on', box).map(x => its[+x.dataset.it]).join('، '); });
      if (its.length === 1) { const b = $('[data-it]', box); b.classList.add('on'); $d('msO').value = its[0]; }
    };
    let tmr; $d('msR').addEventListener('input', () => { clearTimeout(tmr); tmr = setTimeout(() => { if (v('msR').replace(/\D/g, '').length >= 6) fetchO(); }, 500); });
    $d('msR').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); last = ''; fetchO(); } });
    $d('msGet').onclick = () => { last = ''; fetchO(); };
    setTimeout(() => $d('msR').focus(), 300);
    $d('msOk').onclick = async () => {
      if (!v('msR').trim()) return toast('اكتب رقم الطلب', true); if (!v('msS')) return toast('اختر اللي جهّز الطلب', true); if (!v('msK')) return toast('اختر وش الخطأ', true);
      const b = $d('msOk'); b.disabled = true;
      try { await ask('mistake_add', { staff_id: v('msS'), kind: v('msK'), channel: v('msC'), ref: (K.digits ? K.digits(v('msR')) : v('msR')).trim(), customer: v('msCu'), ordered: v('msO'), sent: v('msT'), action: v('msA'), cost: +(K.digits ? K.digits(v('msCo')) : v('msCo')) || 0, day: v('msD'), note: v('msN'), seller_name: v('msSe'), order_total: v('msTot'), items: v('msIt') });
        d.close(); toast('انسجل الخطأ'); const dd = v('msD'); if (ui.misP && (dd < ui.misP.from || dd > ui.misP.to)) ui.misP = K.periodOf('today'); load(ui.misP, true); }
      catch (e) { toast(e.userMessage || e.message, true); b.disabled = false; }
    };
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
})();
