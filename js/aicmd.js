// أوامر المساعد الذكي: يفتح الصفحات والفواتير على طول، والأوامر اللي تسجل شي تنتظر ضغطة «نفّذ»
(function () {
  'use strict';
  const { $, esc, st, toast, icon, App } = K;
  const ui = App.ui;
  const ask = (n, ...a) => API.live ? API.ask(n, ...a) : Promise.resolve().then(() => DemoEngine.call(n, ...a));
  const fail = m => { throw { userMessage: m }; };
  const nm = s => String(s || '').replace(/[\s()ـ\u064b-\u0652]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').toLowerCase();
  const NAV = ['open_page', 'open_invoice', 'open_closing'];
  const KINDS = ['لون غلط', 'مقاس غلط', 'منتج غلط', 'نقص في الطلب', 'كمية غلط', 'تغليف أو تلف', 'عنوان أو شحن غلط', 'تأخير تجهيز', 'أخرى'];
  // كل صفحة: [الفترة، الفرع، المستودع، البحث] اللي تفهمها
  const P = {
    pos: { b: 'posBranch' }, dash: { p: 'dashP' }, invoices: { p: 'invP', b: 'invB', q: 'invQ' }, reports: { p: 'rpP', b: 'rpB' }, closings: { p: 'zP', b: 'zB' }, expenses: { p: 'exP' }, accounting: { p: 'acP' },
    leaders: { b: 'ldB' }, wa: { p: 'waP' }, mist: { p: 'misP' }, zmatch: { p: 'zmP' }, tasks: { b: 'tkB' }, stock: { w: 'stW', q: 'stQ' }, stockwatch: { w: 'swW' }, moves: { q: 'mvQ' }, customers: { q: 'cuQ' },
  };
  const branch = v => { if (!v || v === 'all') return null; const n = nm(v); return st().branches.find(b => b.id === v || nm(b.code) === n) || st().branches.find(b => nm(b.name) === n || nm(b.name) === 'فرع' + n) || fail('ما عرفت الفرع «' + v + '»'); };
  const day = d => /^\d{4}-\d{2}-\d{2}$/.test(d || '') ? d : '';
  const period = c => day(c.from) ? { key: 'custom', from: c.from, to: day(c.to) && c.to >= c.from ? c.to : c.from } : c.period ? K.periodOf(c.period) : null;
  const one = (L, name) => { const n = nm(name), ex = L.filter(x => nm(x.name) === n), hit = ex.length ? ex : L.filter(x => n && nm(x.name).startsWith(n)); return hit.length === 1 ? hit[0] : fail(hit.length ? 'فيه أكثر من موظف باسم «' + name + '»، اكتب الاسم كامل' : 'ما لقيت موظف باسم «' + name + '»'); };

  async function page(c) {
    const f = P[c.page] || {}, v = c.page === 'closings' ? 'reports' : c.page;
    if (!document.querySelector('#nav a[data-v="' + v + '"]')) fail('هالصفحة مو من صلاحيات حسابك');
    const p = f.p && period(c), main = c.branch === 'MAIN', b = main ? null : branch(c.branch);
    if (p && API.ensure) await API.ensure(p.from, () => toast('جاري تحميل الفترة…'));
    if (p) ui[f.p] = p;
    if (f.b) { if (b) ui[f.b] = b.id; else if (c.page !== 'pos') ui[f.b] = ''; }
    if (f.w) { const w = main ? st().warehouses.find(x => !x.branch_id) : b && st().warehouses.find(x => x.branch_id === b.id); ui[f.w] = w ? w.id : c.page === 'stock' ? 'all' : ''; }
    if (f.q) ui[f.q] = c.search || '';
    if (c.page === 'closings') ui.rpT = 'z'; if (c.page === 'reports') ui.rpT = '';
    if (c.page === 'stock') { ui.it = null; ui.ed = null; if (c.search) ui.stC = ''; } if (c.page === 'customers') ui.cuId = null;
    if (App.view === v) K.render(); else location.hash = v;
  }
  async function invoice(id) {
    let x = st().sales.find(v => v.id === id || String(v.no) === String(id)); if (!x && API.findSale && !/^[0-9a-f-]{36}$/i.test(id || '')) x = await API.findSale(String(id).toUpperCase()).catch(() => null);
    if (!x) fail('ما لقيت الفاتورة، ابحث برقمها في صفحة الفواتير'); K.openSale(x.id);
  }
  function closing(id) { const s = st().shifts.find(x => x.id === id || x.no === id); if (!s) fail('ما لقيت الإقفال، افتحه من التقارير'); K.zReport(s); }

  const lookup = async ref => { const r = await ask('mistake_lookup', ref); if (!r || !r.found) fail('ما لقيت طلب برقم ' + ref); return r; };
  const DO = {
    add_task: async c => { const b = branch(c.branch); if (!(c.title || '').trim()) fail('وش المهمة؟'); const n = await API.taskAdd(b ? b.id : '', c.title.trim(), c.note || '', day(c.due)); if (K.tasksLoad) K.tasksLoad(true); return n > 1 ? 'انرسلت المهمة لـ' + n + ' فروع' : 'انرسلت المهمة'; },
    assign_order: async c => {
      const code = String(c.order_no || '').replace(/\D/g, ''), s = one(await ask('prep_team'), c.staff), r = await lookup(code);
      if (!r.zid) fail('الطلب مو من طلبات زد'); if (r.zid.cancelled) fail('الطلب ملغي في زد'); if (r.prep && r.prep.complete) fail('الطلب جهّزه ' + r.prep.by + ' وخلص');
      await ask('prep_reassign', code, s.id); return 'انسند الطلب ' + code + ' إلى ' + s.name;
    },
    log_mistake: async c => {
      if (!KINDS.includes(c.mistake)) fail('حدد نوع الخطأ'); const ref = String(c.order_no || '').replace(/\D/g, ''), s = one(await ask('mistake_staff'), c.staff), r = await lookup(ref), z = r.zid, w = r.wa && !r.wa.guess ? r.wa : null;
      await ask('mistake_add', { staff_id: s.id, kind: c.mistake, channel: z ? (z.channel === 'store' ? 'store' : 'wa') : 'wa', ref, customer: (z || w || {}).customer || '', ordered: c.ordered || '', sent: c.sent || '', action: '', cost: Math.max(0, +c.cost || 0), day: day(c.day), note: c.note || '', seller_name: (w && w.seller) || '', order_total: z ? z.total : w ? w.amount : '', items: (z || w || {}).items || '' });
      if (K.mistClear) K.mistClear(); return 'انسجل الخطأ على ' + s.name;
    },
  };
  const NAME = { add_task: 'مهمة جديدة', assign_order: 'إسناد طلب للتجهيز', log_mistake: 'تسجيل خطأ' };
  const bname = v => { try { const b = branch(v); return b ? b.name : 'كل الفروع'; } catch (e) { return v; } };
  const rows = c => (c.cmd === 'add_task' ? [['الفرع', bname(c.branch)], ['المهمة', c.title], ['تفاصيل', c.note], ['قبل', c.due]]
    : c.cmd === 'assign_order' ? [['الطلب', c.order_no], ['الموظف', c.staff]]
      : [['الطلب', c.order_no], ['على الموظف', c.staff], ['نوع الخطأ', c.mistake], ['المطلوب', c.ordered], ['اللي انرسل', c.sent], ['التكلفة', +c.cost ? c.cost + ' ر.س' : ''], ['التاريخ', c.day], ['ملاحظة', c.note]]).filter(r => r[1]);

  const isNav = c => c.kind === 'cmd' && NAV.includes(c.cmd);
  const html = (c, key) => isNav(c) ? '<button class="btn" data-ac="' + key + '">' + esc(c.label || 'افتح') + '</button>'
    : !DO[c.cmd] ? '' : '<div class="aicf' + (c.done ? ' did' : '') + '"><b>' + esc(NAME[c.cmd]) + '</b><dl>' + rows(c).map(r => '<dt>' + r[0] + '</dt><dd>' + esc(r[1]) + '</dd>').join('') + '</dl>' +
      (c.done ? '<p class="aicd">' + icon('check') + esc(c.done) + '</p>' : c.off ? '<p class="mute">انلغى الأمر</p>' : '<div class="row"><button class="btn pri" data-ac="' + key + '">' + icon('check') + 'نفّذ</button><button class="btn" data-acx="' + key + '">إلغاء</button></div>') + '</div>';
  const nav = c => c.cmd === 'open_page' ? page(c) : c.cmd === 'open_invoice' ? invoice(c.id) : closing(c.id);
  let busy = false;
  async function run(c, after) {
    if (isNav(c)) { try { await nav(c); } catch (e) { toast(e.userMessage || e.message || 'تعذر الفتح', true); } return; }
    if (busy || c.done || c.off || !DO[c.cmd]) return; busy = true;
    try { c.done = await DO[c.cmd](c); toast(c.done); after(); } catch (e) { toast(e.userMessage || e.message || 'ما تنفذ الأمر', true); } finally { busy = false; }
  }
  // بعد الجواب: إذا الأمر فتح شي واحد، ينفتح لحاله. وإذا معه جواب طويل يبقى زر عشان تقرأ أول
  const auto = (L, text) => { if (String(text || '').length > 90) return; const n = (L || []).filter(isNav); if (n.length === 1 && App.view === 'ai') setTimeout(() => { if (App.view === 'ai') run(n[0]); }, 700); };
  K.aicmd = { html, run, auto };
})();
