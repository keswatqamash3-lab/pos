// مهام الفروع: المالك أو مدير الفرع يرسل مهمة، وموظفو الفرع يضغطون «تم» وتوصل للمرسل
(function () {
  'use strict';
  const { $, $$, esc, st, me, can, branchName, toast, modal, icon, localDay, App, Views } = K;
  const ui = App.ui;
  const T = { list: null, busy: false, at: 0, err: '' };
  const QUICK = ['رتّبوا رف السجاد وأطقم الصلاة', 'جرد سريع لقسم الأقمشة', 'جهّزوا الطلبية للفرع الثاني', 'نظّفوا الواجهة والمدخل', 'صوّروا الأصناف الجديدة', 'تأكدوا من أسعار الأطقم على الرفوف'];
  const canSend = () => can('admin', 'branch_manager');
  const day = d => { if (!d) return ''; const k = String(d).slice(0, 10), t = localDay(new Date()), y = new Date(); y.setDate(y.getDate() - 1); const w = new Date(); w.setDate(w.getDate() + 1); return k === t ? 'اليوم' : k === localDay(y) ? 'أمس' : k === localDay(w) ? 'بكرة' : new Date(k + 'T12:00:00').toLocaleDateString('ar-SA-u-ca-gregory-nu-latn', { day: 'numeric', month: 'long' }); };
  const ago = d => { const m = Math.round((Date.now() - Date.parse(d)) / 60000); return m < 1 ? 'الحين' : m < 60 ? 'قبل ' + m + ' دقيقة' : m < 1440 ? 'قبل ' + Math.round(m / 60) + ' ساعة' : day(d); };
  const late = t => !t.done_at && t.due && String(t.due).slice(0, 10) < localDay(new Date());

  async function load(force) {
    if (T.busy || (!force && T.list && Date.now() - T.at < 60e3)) return T.list;
    T.busy = true;
    try { T.list = await API.tasks(); T.err = ''; } catch (e) { T.err = e.userMessage || e.message; T.list = T.list || []; }
    T.busy = false; T.at = Date.now(); paintKey(); if (App.view === 'tasks') { App.keepScroll = true; K.render(); }
    return T.list;
  }
  const open = () => (T.list || []).filter(t => !t.done_at);
  // زر المهام في الكاشير: يطلع بس إذا فيه مهام مفتوحة لفرع الكاشير
  function paintKey() {
    const b = $('#tkK'); if (!b) return; const bid = K.posBranch ? K.posBranch() : me().branch_id, n = open().filter(t => !bid || t.branch_id === bid).length;
    b.hidden = !n; const c = $('#kTk'); if (c) { c.textContent = n; c.hidden = !n; }
  }
  K.tasksKey = () => { paintKey(); load(); };
  K.tasksLoad = load; K.tasksAll = () => T.list;
  // الكاشير يشوف المهام الجديدة بدون ما يحدّث الصفحة
  setInterval(() => { try { if (me() && (App.view === 'pos' || App.view === 'tasks') && !document.hidden) load(true); } catch (e) { /* قبل الدخول */ } }, 120e3);

  Views.tasks = () => {
    if (!T.list && !T.busy) setTimeout(() => load(true));
    const L = T.list || [], bs = [...new Set(L.map(t => t.branch_id))], f = ui.tkB && bs.includes(ui.tkB) ? ui.tkB : '';
    const vis = L.filter(t => !f || t.branch_id === f), O = vis.filter(t => !t.done_at), D = vis.filter(t => t.done_at);
    const card = t => '<article class="tk' + (late(t) ? ' late' : '') + '"><div class="tkm"><h3>' + esc(t.title) + '</h3>' + (t.note ? '<p>' + esc(t.note) + '</p>' : '') +
      '<div class="tkx"><span class="tag">' + esc(t.branch || branchName(t.branch_id)) + '</span>' + (t.due ? '<span class="' + (late(t) ? 'bad' : '') + '">' + (late(t) ? 'متأخرة، كانت ' : 'قبل ') + esc(day(t.due)) + '</span>' : '') + '<span class="mute">من ' + esc(t.by || 'الإدارة') + '، ' + esc(ago(t.created_at)) + '</span></div></div>' +
      '<div class="tka"><button class="btn pri" data-done="' + t.id + '">' + icon('check') + 'تم</button>' + (can('admin') || t.created_by === me().id ? '<button class="btn sm ghost" data-del="' + t.id + '">حذف</button>' : '') + '</div></article>';
    const row = t => '<div class="tkd"><span class="tkc">' + icon('check') + '</span><div><b>' + esc(t.title) + '</b><div class="small mute">' + esc(t.branch || branchName(t.branch_id)) + '، خلّصها ' + esc(t.done_name || '') + ' ' + esc(ago(t.done_at)) + (t.done_note ? '، «' + esc(t.done_note) + '»' : '') + '</div></div></div>';
    return K.head('المهام', O.length ? O.length + ' مهمة مفتوحة' : 'ما فيه مهام مفتوحة', canSend() ? '<button class="btn pri" id="tkNew">' + icon('plus') + 'مهمة جديدة</button>' : '') +
      (bs.length > 1 ? '<div class="chips" style="margin-bottom:14px"><button class="chip' + (f ? '' : ' on') + '" data-tb="">كل الفروع</button>' + bs.map(b => '<button class="chip' + (f === b ? ' on' : '') + '" data-tb="' + b + '">' + esc(branchName(b)) + '</button>').join('') + '</div>' : '') +
      (T.err ? '<div class="card bad">' + esc(T.err) + '</div>' : '') +
      (!T.list ? '<div class="card"><div class="empty">جاري تحميل المهام…</div></div>' : '<div class="tkl">' + (O.length ? O.map(card).join('') : '<div class="card tke">' + icon('check') + '<b>كل المهام خالصة</b><span class="mute">' + (canSend() ? 'أي مهمة ترسلها للفرع تطلع هنا وعند الكاشير.' : 'لما توصلكم مهمة من الإدارة تطلع هنا وعند الكاشير.') + '</span></div>') + '</div>' +
        (D.length ? '<div class="card" style="margin-top:16px"><h2>خلصت آخر 30 يوم</h2><div class="tkds">' + D.map(row).join('') + '</div></div>' : ''));
  };
  Views.tasks_bind = m => {
    if (T.list && Date.now() - T.at > 60e3) load(true);
    $$('[data-tb]', m).forEach(b => b.onclick = () => { ui.tkB = b.dataset.tb; K.render(); });
    const nb = $('#tkNew', m); if (nb) nb.onclick = newDialog;
    $$('[data-done]', m).forEach(b => b.onclick = () => doneDialog((T.list || []).find(t => t.id === b.dataset.done)));
    $$('[data-del]', m).forEach(b => b.onclick = async () => { const t = (T.list || []).find(x => x.id === b.dataset.del); if (!t) return; const d = modal('<h2>حذف المهمة؟</h2><p class="mute" style="margin:0">«' + esc(t.title) + '» تنشال من ' + esc(t.branch || branchName(t.branch_id)) + '.</p><div class="row end"><button class="btn" data-close>إلغاء</button><button class="btn danger" id="y">حذف</button></div>', { noFocus: true }); $('#y', d.el).onclick = async () => { try { await API.taskDel(t.id); d.close(); toast('انحذفت المهمة'); load(true); } catch (e) { toast(e.userMessage || e.message, true); } }; });
  };

  function newDialog() {
    const adm = can('admin'), bs = adm ? st().branches : st().branches.filter(b => b.id === me().branch_id);
    const d = modal('<h2>مهمة جديدة</h2><label class="f">للفرع<select id="tkb">' + (adm ? '<option value="">كل الفروع</option>' : '') + bs.map(b => '<option value="' + b.id + '">' + esc(b.name) + '</option>').join('') + '</select></label>' +
      '<label class="f">المهمة<input id="tkt" maxlength="200" placeholder="مثلاً: رتّبوا رف السجاد" autocomplete="off"></label><div class="tkq">' + QUICK.map(q => '<button type="button" data-q="' + esc(q) + '">' + esc(q) + '</button>').join('') + '</div>' +
      '<label class="f">تفاصيل <span class="small mute">(اختياري)</span><textarea id="tkn" rows="2" maxlength="600"></textarea></label>' +
      '<label class="f">قبل <span class="small mute">(اختياري)</span><input id="tkd" type="date" min="' + localDay(new Date()) + '"></label><div class="row end"><button class="btn" data-close>إلغاء</button><button class="btn pri" id="ok">إرسال</button></div>');
    $$('[data-q]', d.el).forEach(b => b.onclick = () => { $('#tkt', d.el).value = b.dataset.q; $('#tkt', d.el).focus(); });
    $('#ok', d.el).onclick = async () => {
      const t = $('#tkt', d.el).value.trim(); if (!t) return toast('اكتب المهمة', true); const b = $('#ok', d.el); b.disabled = true;
      try { const n = await API.taskAdd($('#tkb', d.el).value, t, $('#tkn', d.el).value, $('#tkd', d.el).value); d.close(); toast(n > 1 ? 'انرسلت المهمة لـ' + n + ' فروع' : 'انرسلت المهمة'); load(true); }
      catch (e) { toast(e.userMessage || e.message, true); b.disabled = false; }
    };
  }
  function doneDialog(t) {
    if (!t) return;
    const d = modal('<h2>خلّصتوا المهمة؟</h2><p style="margin:0"><b>' + esc(t.title) + '</b></p><label class="f">ملاحظة للإدارة <span class="small mute">(اختياري)</span><input id="dn" maxlength="300" placeholder="مثلاً: رتبناه وحطينا الجديد قدام" autocomplete="off"></label><div class="row end"><button class="btn" data-close>رجوع</button><button class="btn pri" id="ok">' + icon('check') + 'تم</button></div>');
    $('#ok', d.el).onclick = async () => { const b = $('#ok', d.el); b.disabled = true; try { await API.taskDone(t.id, $('#dn', d.el).value); d.close(); toast('تمام، وصلت للإدارة'); load(true); } catch (e) { toast(e.userMessage || e.message, true); b.disabled = false; } };
  }
})();
