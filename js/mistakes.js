// سجل الأخطاء: لون غلط، مقاس غلط، قطعة ناقصة... لكل موظف، مع تقرير يومي للإدارة
(function () {
  'use strict';
  const { $, $$, esc, money, st, me, can, toast, modal, icon, localDay, App, Views } = K;
  const ui = App.ui;
  const ask = (name, ...a) => API.live ? API.ask(name, ...a) : Promise.resolve().then(() => DemoEngine.call(name, ...a)).catch(e => { throw { userMessage: e.userMessage || e.message }; });
  const KINDS = [['لون غلط', '#d9480f'], ['مقاس غلط', '#7048e8'], ['منتج غلط', '#c2255c'], ['قطعة ناقصة', '#e67700'], ['كمية غلط', '#1971c2'], ['تغليف أو تلف', '#2b8a3e'], ['عنوان أو شحن غلط', '#0c8599'], ['تأخير تجهيز', '#5c7cfa'], ['أخرى', '#868e96']];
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
    const list = S.L.length ? S.L.map((m, i) => '<article class="mis-it" style="--c:' + KC(m.kind) + ';--i:' + i + '"><div class="mis-ih"><span class="mis-kind">' + esc(m.kind) + '</span><b>' + esc(who(m)) + '</b><span class="mute small">' + esc(CH[m.channel] || m.channel || '') + (m.ref ? ' · طلب <span class="num">#' + esc(m.ref) + '</span>' : '') + '</span><span class="sp"></span><span class="mute small num">' + esc(m.day) + '</span>' + (can('admin') || m.created_by === me().id ? '<button class="mis-x" data-mdel="' + m.id + '" aria-label="حذف">' + icon('trash') + '</button>' : '') + '</div>' +
      (m.ordered || m.sent ? '<div class="mis-cmp"><div><small>طلب العميل</small><b>' + esc(m.ordered || '—') + '</b></div><span class="mis-arr">←</span><div class="bad"><small>اللي انرسل</small><b>' + esc(m.sent || '—') + '</b></div></div>' : '') +
      '<div class="mis-ft">' + (m.customer ? '<span>' + icon('customers') + esc(m.customer) + '</span>' : '') + (m.action ? '<span>' + icon('ret') + esc(m.action) + '</span>' : '') + (+m.cost ? '<span class="cost">' + icon('cash') + 'التكلفة <b class="num">' + money(m.cost) + '</b></span>' : '') + (m.note ? '<span class="nt">' + esc(m.note) + '</span>' : '') + '<span class="by">سجّله ' + esc(m.by || '') + '</span></div></article>').join('')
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
    const d = modal('<h2>' + icon('odd') + ' تسجيل خطأ</h2><p class="mute small" style="margin-top:-4px">العميل طلب شي ووصله شي ثاني؟ سجّله هنا ويطلع للإدارة في التقرير اليومي.</p>' +
      '<label class="f"><span>الموظف المسؤول</span><select id="msS"><option value="">اختر الموظف</option>' + S.map(s => '<option value="' + s.id + '">' + esc(s.name) + ' · ' + esc(ROLE[s.role] || s.role) + '</option>').join('') + '</select></label>' +
      '<div class="f"><span>نوع الخطأ</span>' + chips('msK', KINDS.map(([k, c]) => [k, k, c]), '') + '</div>' +
      '<div class="f"><span>الطلب من</span>' + chips('msC', Object.entries(CH), 'store') + '</div>' +
      '<div class="grid g2"><label class="f"><span>رقم الطلب</span><input id="msR" inputmode="numeric" placeholder="مثلاً 504046480" dir="ltr"></label><label class="f"><span>اسم العميل</span><input id="msCu" placeholder="اختياري"></label></div>' +
      '<div class="grid g2 mis-vs"><label class="f"><span>العميل طلب</span><input id="msO" placeholder="مثلاً طقم بيج مقاس L"></label><label class="f"><span>ووصله</span><input id="msT" placeholder="مثلاً طقم رمادي مقاس M"></label></div>' +
      '<div class="f"><span>وش انعمل؟</span>' + chips('msA', ACTS.map(a => [a, a]), '') + '</div>' +
      '<div class="grid g2"><label class="f"><span>التكلفة على المحل (ر.س)</span><input id="msCo" inputmode="decimal" placeholder="شحن الاستبدال مثلاً"></label><label class="f"><span>التاريخ</span><input id="msD" type="date" value="' + K.today() + '" max="' + K.today() + '"></label></div>' +
      '<label class="f"><span>ملاحظة</span><input id="msN" placeholder="اختياري"></label>' +
      '<div class="row end" style="margin-top:14px"><button class="btn" data-close>إلغاء</button><button class="btn pri" id="msOk">' + icon('check') + 'حفظ الخطأ</button></div>');
    d.el.classList.add('mis-dlg');
    $$('.mis-ch', d.el).forEach(g => $$('button', g).forEach(b => b.onclick = () => { const on = !b.classList.contains('on') || g.dataset.for !== 'msA'; $$('button', g).forEach(x => x.classList.remove('on')); if (on) b.classList.add('on'); $('#' + g.dataset.for, d.el).value = on ? b.dataset.v : ''; }));
    const v = id => ($('#' + id, d.el) || {}).value || '';
    $('#msOk', d.el).onclick = async () => {
      if (!v('msK')) return toast('اختر نوع الخطأ', true); if (!v('msS')) return toast('اختر الموظف المسؤول', true);
      const b = $('#msOk', d.el); b.disabled = true;
      try { await ask('mistake_add', { staff_id: v('msS'), kind: v('msK'), channel: v('msC'), ref: K.digits ? K.digits(v('msR')) : v('msR'), customer: v('msCu'), ordered: v('msO'), sent: v('msT'), action: v('msA'), cost: +(K.digits ? K.digits(v('msCo')) : v('msCo')) || 0, day: v('msD'), note: v('msN') }); d.close(); toast('انسجل الخطأ'); const dd = v('msD'); if (ui.misP && (dd < ui.misP.from || dd > ui.misP.to)) ui.misP = K.periodOf('today'); load(ui.misP, true); }
      catch (e) { toast(e.userMessage || e.message, true); b.disabled = false; }
    };
  }

  async function report(p) {
    await load(p, true); const S = stats(p); if (!S.L.length) return toast('ما فيه أخطاء في هالفترة', true);
    const per = p.from === p.to ? p.from : p.from + ' إلى ' + p.to, title = 'تقرير الأخطاء', sub = 'أخطاء تجهيز الطلبات والبيع · ' + per;
    const B = [{ h: '<div class="zb"><img src="img/logo-white.png" alt=""><div class="t"><b>' + title + '</b><span>' + esc(sub) + '</span></div></div><div class="zg"></div><div class="zi"><div><span>عدد الأخطاء</span><b><span class="n">' + S.L.length + '</span></b></div><div><span>التكلفة</span><b><span class="n">' + money(S.cost) + '</span></b></div><div><span>أكثر خطأ</span><b>' + esc(S.kinds[0] ? S.kinds[0][0] : '—') + '</b></div><div><span>يتكرر عندهم</span><b><span class="n">' + S.people.filter(x => x.n30 >= 3).length + '</span> موظف</b></div></div>' },
      { t: 'حسب الموظف', c: 'mv', head: ['الموظف', 'الأخطاء', 'الأنواع', 'آخر 30 يوم'], rows: S.people.map(x => ['<b>' + esc(x.name) + '</b>', '<span class="n">' + x.n + '</span>', esc(Object.entries(x.kinds).map(([k, n]) => k + (n > 1 ? ' ×' + n : '')).join('، ')), '<span class="n">' + x.n30 + '</span>' + (x.n30 >= 3 ? ' ⚠' : '')]) },
      { t: 'حسب نوع الخطأ', c: 'mv', head: ['النوع', 'العدد'], rows: S.kinds.map(([k, n]) => ['<b>' + esc(k) + '</b>', '<span class="n">' + n + '</span>']) },
      { t: 'التفاصيل', c: 'inv', head: ['اليوم', 'الموظف', 'الخطأ', 'الطلب', 'طلب ← وصله', 'الإجراء', 'التكلفة'], rows: S.L.slice().reverse().map(m => ['<span class="n">' + esc(m.day.slice(5)) + '</span>', '<b>' + esc(who(m)) + '</b>', esc(m.kind), esc((CH[m.channel] || '') + (m.ref ? ' #' + m.ref : '')), esc((m.ordered || '—') + ' ← ' + (m.sent || '—')), esc(m.action || '—'), '<span class="n">' + money(m.cost) + '</span>']) }];
    const name = ('تقرير الأخطاء - ' + per).replace(/[\/:*?"<>|]/g, ' ');
    K.paper({ title, sub: esc(sub), html: () => K.layout(B, [title, esc(sub)]), name, wa: 'إرسال التقرير بالواتساب', side: '<div class="zl">' + S.people.slice(0, 6).map(x => '<span>' + esc(x.name) + '</span><span class="n">' + x.n + '</span>').join('') + '<b>المجموع</b><b class="n">' + S.L.length + '</b></div>',
      note: title + ' · ' + per + '\nعدد الأخطاء: ' + S.L.length + (S.cost ? '\nالتكلفة: ' + money(S.cost) + ' ر.س' : '') + '\n' + S.people.map(x => '• ' + x.name + ': ' + x.n + ' (' + Object.keys(x.kinds).join('، ') + ')').join('\n') });
  }
  K.mistakesReport = report;
})();
