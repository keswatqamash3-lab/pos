// طبقة الوصول للبيانات: وضع المعاينة (في المتصفح) أو Supabase (التشغيل الحقيقي)
(function () {
  'use strict';
  const cfg = window.KISWA_CONFIG || {};
  const demo = new URLSearchParams(location.search).has('demo'); // ‎?demo يفتح نسخة التجربة
  const live = !demo && !!(cfg.supabaseUrl && cfg.supabaseKey);
  const r2 = n => Math.round((+n + Number.EPSILON) * 100) / 100;

  // ملخص الوردية (نفس معادلة close_shift في قاعدة البيانات)
  let shiftSummary = function (st, sh) {
    const pays = {}; let cashIn = 0, cashRefund = 0, invoices = 0, returns = 0, salesTotal = 0, returnsTotal = 0;
    st.sales.filter(x => x.shift_id === sh.id).forEach(x => {
      const ps = st.sale_payments.filter(p => p.sale_id === x.id);
      if (x.kind === 'invoice') {
        invoices++; salesTotal += +x.total;
        ps.forEach(p => { pays[p.method] = r2((pays[p.method] || 0) + +p.amount); if (p.method === 'cash') cashIn += +p.amount; });
        cashIn -= +x.change_due || 0; if (pays.cash) pays.cash = r2(pays.cash - (+x.change_due || 0));
      } else {
        returns++; returnsTotal += +x.total;
        ps.forEach(p => { pays['refund_' + p.method] = r2((pays['refund_' + p.method] || 0) + +p.amount); if (p.method === 'cash') cashRefund += +p.amount; });
      }
    });
    const mv = st.cash_moves.filter(m => m.shift_id === sh.id);
    const deposits = r2(mv.filter(m => m.move_type === 'deposit').reduce((a, m) => a + +m.amount, 0));
    const withdrawals = r2(mv.filter(m => m.move_type === 'withdrawal').reduce((a, m) => a + +m.amount, 0));
    const expenses = r2(st.expenses.filter(e => e.shift_id === sh.id).reduce((a, e) => a + +e.amount, 0));
    return { invoices, returns, sales_total: r2(salesTotal), returns_total: r2(returnsTotal), payments: pays, cash_in: r2(cashIn), cash_refunds: r2(cashRefund), deposits, withdrawals, cash_expenses: expenses, expected_cash: r2(+sh.opening_cash + cashIn - cashRefund + deposits - withdrawals - expenses) };
  };

  // ---------- وضع المعاينة ----------
  const Demo = {
    live: false,
    async init() { DemoEngine.load(); },
    state: () => DemoEngine.state(),
    users: () => DemoEngine.state().staff.filter(s => s.active),
    async notices() { const me = DemoEngine.user(); if (!me || !['branch_manager', 'cashier'].includes(me.role) || window.KISWA_NO_NOTICE || localStorage.getItem('demo-ack')) return []; const m = DemoEngine.state().staff.find(x => x.role === 'branch_manager' && x.branch_id === me.branch_id); return [{ id: 'demo', title: 'تم تحديث أسعار أطقم الصلاة والسجاد', body: 'نرجو الانتباه للأسعار الجديدة عند البيع، وتأكيدها مع العميل قبل إصدار الفاتورة.', items: [{ n: 'سجاد كسوة قماش (الثريا، السعف، المحراب، الورود)', p: 235 }, { n: 'طقم 3 شراشف مربعة مع سجاد', p: 799 }, { n: 'طقم شرشف مربع مع سجادة', p: 319 }, { n: 'طقم 3 شراشف مفصّلة مع سجاد', p: 899 }, { n: 'طقم شرشف مفصّل مع سجادة', p: 369 }, { n: 'جلباب الصلاة مفصّل', p: 219 }, { n: 'جلال الصلاة مربع', p: 186 }], promo: { pct: 15, t: 'خصم 15% لعملائكم على أطقم الصلاة والسجاد', s: ['أضف الأصناف للفاتورة', 'اضغط زر «خصم» تحت الفاتورة', 'اختر 15% واضغط دفع'] }, manager: m || null }]; },
    async ackNotice() { localStorage.setItem('demo-ack', '1'); },
    // مهام الفروع في نسخة التجربة: محفوظة في المتصفح
    async tasks() { const me = DemoEngine.user(), S = DemoEngine.state(), L = Demo._tk(), mon = Date.now() - 30 * 864e5; return L.filter(t => (!t.done_at || Date.parse(t.done_at) > mon) && (['admin', 'accountant'].includes(me.role) || t.branch_id === me.branch_id)).map(t => Object.assign({}, t, { branch: (S.branches.find(b => b.id === t.branch_id) || {}).name, by: (S.staff.find(x => x.id === t.created_by) || {}).full_name, done_name: (S.staff.find(x => x.id === t.done_by) || {}).full_name })).sort((a, b) => (!!a.done_at - !!b.done_at) || String(a.due || '9999').localeCompare(String(b.due || '9999')) || b.created_at.localeCompare(a.created_at)); },
    _tk() { try { return JSON.parse(localStorage.getItem('demo-tasks') || '[]'); } catch (e) { return []; } }, _tkSave(L) { localStorage.setItem('demo-tasks', JSON.stringify(L)); },
    async taskAdd(b, t, n, d) { const me = DemoEngine.user(); if (!['admin', 'branch_manager'].includes(me.role)) throw { userMessage: 'إرسال المهام للمالك ومدير الفرع فقط' }; if (!(t || '').trim()) throw { userMessage: 'اكتب المهمة' }; const L = Demo._tk(), bs = b ? [b] : DemoEngine.state().branches.map(x => x.id); bs.forEach(id => L.push({ id: 't' + Math.random().toString(36).slice(2), branch_id: id, title: t.trim(), note: (n || '').trim() || null, due: d || null, created_by: me.id, created_at: new Date().toISOString(), done_at: null })); Demo._tkSave(L); return bs.length; },
    async taskDone(id, n) { const me = DemoEngine.user(), L = Demo._tk(), t = L.find(x => x.id === id); if (t && !t.done_at) { t.done_at = new Date().toISOString(); t.done_by = me.id; t.done_note = (n || '').trim() || null; Demo._tkSave(L); } },
    async taskDel(id) { Demo._tkSave(Demo._tk().filter(x => x.id !== id)); },
    // شات تجريبي يعيش في ذاكرة الجهاز
    chat: (() => {
      const K_ = 'demo-chat', load = () => { try { return JSON.parse(localStorage.getItem(K_)) || { rooms: [], msgs: [], reads: {}, n: 0 }; } catch (e) { return { rooms: [], msgs: [], reads: {}, n: 0 }; } }, save = d => localStorage.setItem(K_, JSON.stringify(d));
      const S = () => DemoEngine.state(), me = () => DemoEngine.user(), staff = () => (S().staff || []).filter(x => x.active !== false);
      const member = (r, id) => { const s = staff().find(x => x.id === id); if (!s) return false; return r.kind === 'all' || (r.kind === 'branch' && (s.branch_id === r.branch_id || s.role === 'admin')) || (r.kind === 'dm' && [r.a, r.b].includes(id)); };
      const ensure = d => { if (!d.rooms.some(r => r.kind === 'all')) d.rooms.push({ id: 'all', kind: 'all' }); (S().branches || []).forEach(b => { if (!d.rooms.some(r => r.kind === 'branch' && r.branch_id === b.id)) d.rooms.push({ id: 'b-' + b.id, kind: 'branch', branch_id: b.id }); }); };
      const unread = (d, r, id) => d.msgs.filter(m => m.room_id === r.id && !m.deleted && m.sender_id !== id && m.id > (d.reads[r.id + '|' + id] || 0)).length;
      const files = {};
      return {
        async list() {
          const d = load(), u = me(), adm = u.role === 'admin'; ensure(d); save(d); const nm = id => (staff().find(x => x.id === id) || {}).full_name || '';
          const rooms = d.rooms.filter(r => r.kind === 'all' || (r.kind === 'branch' && (adm || r.branch_id === u.branch_id)) || (r.kind === 'dm' && ([r.a, r.b].includes(u.id) || (adm && r.last_at)))).map(r => {
            const o = r.kind === 'dm' ? (r.a === u.id ? r.b : r.a) : null, os = staff().find(x => x.id === o) || {};
            return Object.assign({}, r, { title: r.kind === 'all' ? 'كل الموظفين' : r.kind === 'branch' ? ((S().branches || []).find(b => b.id === r.branch_id) || {}).name : os.full_name, pair: r.kind === 'dm' && ![r.a, r.b].includes(u.id) ? nm(r.a) + ' و ' + nm(r.b) : null,
              photo: os.photo_url || null, other: o, member: member(r, u.id), unread: unread(d, r, u.id), last_by_name: nm(r.last_by), ord: r.kind === 'all' ? 0 : r.kind === 'branch' ? 1 : 2 });
          }).filter(x => x.member || x.last_at || x.kind !== 'dm').sort((x, y) => (y.last_at || '').localeCompare(x.last_at || '') || x.ord - y.ord);
          return { me: u.id, admin: adm, rooms, people: staff().filter(x => x.id !== u.id).map(x => ({ id: x.id, name: x.full_name, photo: x.photo_url, role: x.role, branch: ((S().branches || []).find(b => b.id === x.branch_id) || {}).name })) };
        },
        async dm(id) { const d = load(), u = me(), [a, b] = [u.id, id].sort(); let r = d.rooms.find(x => x.kind === 'dm' && x.a === a && x.b === b); if (!r) { r = { id: 'dm-' + a + '-' + b, kind: 'dm', a, b }; d.rooms.push(r); save(d); } return r.id; },
        async msgs(room, before) { const d = load(), u = me().id, nm = id => staff().find(x => x.id === id) || {};
          return d.msgs.filter(m => m.room_id === room && (!before || m.id < before)).slice(-60).map(m => { const q = m.reply_to && d.msgs.find(x => x.id === m.reply_to), R = m.reacts || {}, g = {};
            Object.keys(R).forEach(k => { const e = R[k]; g[e] = g[e] || { e, n: 0, mine: false, who: [] }; g[e].n++; if (k === u) g[e].mine = true; g[e].who.push(nm(k).full_name); });
            return Object.assign({}, m, { sender: nm(m.sender_id).full_name, photo: nm(m.sender_id).photo_url, body: m.deleted ? null : m.body, path: m.deleted ? null : m.path,
              reply: q ? { id: q.id, sender: nm(q.sender_id).full_name, sender_id: q.sender_id, kind: q.kind, deleted: q.deleted, body: q.deleted ? null : (q.body || '').slice(0, 140), name: q.name } : null,
              reacts: Object.values(g).length ? Object.values(g).map(x => Object.assign(x, { who: x.who.join('، ') })) : null }); }); },
        async send(p) { const d = load(), u = me(), r = d.rooms.find(x => x.id === p.room); if (!r || !member(r, u.id)) throw { userMessage: 'ما تقدر تكتب في هالمحادثة' }; if ((p.kind || 'text') === 'text' && !(p.body || '').trim()) throw { userMessage: 'اكتب رسالة' };
          const m = { id: ++d.n, room_id: r.id, sender_id: u.id, reply_to: p.reply || null, kind: p.kind || 'text', body: (p.body || '').trim() || null, path: p.path || null, name: p.name || null, size: p.size || null, dur: p.dur || null, created_at: new Date().toISOString(), deleted: false };
          d.msgs.push(m); r.last_at = m.created_at; r.last_by = u.id; r.last_text = m.kind === 'image' ? '📷 صورة' : m.kind === 'voice' ? '🎤 رسالة صوتية' : m.kind === 'file' ? '📎 ' + (m.name || 'ملف') : m.body; d.reads[r.id + '|' + u.id] = m.id; save(d);
          setTimeout(() => document.dispatchEvent(new CustomEvent('kiswa:chat', { detail: r.id })), 50); return { id: m.id, created_at: m.created_at }; },
        async read(room, last) { const d = load(), k = room + '|' + me().id; d.reads[k] = Math.max(d.reads[k] || 0, last || 0); save(d); },
        async react(id, e) { const d = load(), m = d.msgs.find(x => x.id === id); if (!m) return; m.reacts = m.reacts || {}; const u = me().id; if (m.reacts[u] === e) delete m.reacts[u]; else m.reacts[u] = e; save(d); setTimeout(() => document.dispatchEvent(new CustomEvent('kiswa:chat', { detail: m.room_id })), 30); },
        async seen(room) { const d = load(), u = me(), r = d.rooms.find(x => x.id === room); if (!r) return []; return staff().filter(x => x.id !== u.id && member(r, x.id)).map(x => ({ id: x.id, name: x.full_name, last: d.reads[room + '|' + x.id] || 0 })); },
        async typing() { },
        async unread() { const d = load(), u = me(); ensure(d); return d.rooms.filter(r => member(r, u.id)).reduce((a, r) => a + unread(d, r, u.id), 0); },
        async del(id) { const d = load(), m = d.msgs.find(x => x.id === id && x.sender_id === me().id); if (!m) throw { userMessage: 'ما تقدر تحذف هالرسالة' }; m.deleted = true; save(d); setTimeout(() => document.dispatchEvent(new CustomEvent('kiswa:chat', { detail: m.room_id })), 50); },
        async upload(room, blob, ext) { const k = room + '/' + Math.random().toString(36).slice(2) + '.' + ext; files[k] = URL.createObjectURL(blob); return k; },
        async url(p) { if (!files[p]) throw { userMessage: 'ملفات نسخة التجربة ما تنحفظ بعد تحديث الصفحة' }; return files[p]; },
      };
    })(),
    async signIn(id) { return DemoEngine.setUser(id); },
    keepSession() { }, tabSession: () => true,
    async signOut() { DemoEngine.setUser(null); },
    me: () => DemoEngine.user(),
    async call(name, ...args) { if (name === 'scan_invoice') await new Promise(r => setTimeout(r, 1500)); return DemoEngine.call(name, ...args); },
    async refresh() { },
    async reset() { DemoEngine.reset(); },
    files: {}, async uploadInvoice(b, type) { const k = 'demo-' + Math.random().toString(36).slice(2) + (type === 'application/pdf' ? '.pdf' : '.jpg'); Demo.files[k] = URL.createObjectURL(b); return k; },
    uploadWa: (b, type) => Demo.uploadInvoice(b, type), waUrl: p => Demo.fileUrl(p), uploadMistake: (b, type) => Demo.uploadInvoice(b, type), mistakeUrl: p => Demo.fileUrl(p),
    async fileUrl(p) { if (!Demo.files[p]) throw { userMessage: 'صور نسخة التجربة ما تنحفظ بعد تحديث الصفحة' }; return Demo.files[p]; },
    uploadImage: b => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(b); }),
  };

  // ---------- Supabase (التشغيل الحقيقي) ----------
  // المزامنة: عند الدخول تُحمَّل الجداول الثابتة + آخر ٣١ يوم من الحركة، وبعدها يُسحب الجديد فقط.
  // المحاسبة وحركة المخزون كبيرة، فتُحسب/تُقرأ من القاعدة وقت فتح شاشتها (API.lazy).
  let floor = null; let sb = null, st = null, meRow = null, marks = {}, syncing = null, gen = 0, syncedAt = 0, fullAt = 0, custAt = 0, custLoading = null;
  const PAGE = 1000, DAYS = 31;
  const FULL = ['settings', 'branches', 'warehouses', 'staff', 'products', 'stock', 'suppliers', 'accounts', 'expense_categories', 'zatca_devices', 'payment_methods', 'product_aliases', 'registers', 'register_staff', 'customers'];
  const KEYS = { register_staff: ['register_id', 'staff_id'], stock: ['warehouse_id', 'product_id'], accounts: ['code'], payment_methods: ['code'], product_aliases: ['name'] };
  // الجدول: [عمود التغيير، كم يوم يُحمَّل]
  const FEED = { shifts: ['updated_at', 120], sales: ['updated_at', DAYS], transfers: ['updated_at', 365], sale_items: ['created_at', DAYS], sale_payments: ['created_at', DAYS], cash_moves: ['created_at', DAYS], expenses: ['created_at', 62], purchases: ['updated_at', 365], purchase_items: ['created_at', 365], transfer_items: ['created_at', 365], supplier_payments: ['created_at', 365], quotes: ['updated_at', 120], reservations: ['updated_at', 365], transfer_requests: ['updated_at', 60] };
  // جدولان كبيران: يُقرآن كاملين مرة، وبعدها المتغير فقط
  const INC = { products: 'id', stock: 'product_id', customers: 'id' };
  const PULL = ['products', 'stock', 'customers', 'suppliers', 'settings', 'branches', 'warehouses', 'staff', 'zatca_devices', 'payment_methods', 'registers', 'register_staff'];
  const WITH = { sales: ['sales', 'sale_items', 'sale_payments'], purchases: ['purchases', 'purchase_items'], transfers: ['transfers', 'transfer_items'] };
  const SORT = { reservations: 'at', transfer_requests: 'at', quotes: 'at', purchases: 'created_at', shifts: 'opened_at', sales: 'at', transfers: 'sent_at' };

  const AR = [
    [/duplicate key.*sku/i, 'الرمز (SKU) مستخدم لصنف ثاني'], [/duplicate key.*variant/i, 'فيه لون ومقاس مكرر'], [/duplicate key.*barcode/i, 'الباركود مستخدم لصنف ثاني'],
    [/duplicate key.*code/i, 'الرمز مستخدم مسبقاً'], [/duplicate key/i, 'البيانات مكررة'],
    [/staff_branch_required/i, 'اختر فرع الموظف'], [/row-level security|permission denied|0 rows|multiple \(or no\) rows/i, 'ليس لديك صلاحية لهذه العملية'],
    [/JWT|session|refresh token/i, 'انتهت الجلسة، سجّل الدخول من جديد'], [/fetch|network|load failed/i, 'ما فيه اتصال بالإنترنت، حاول مرة ثانية'],
    [/violates check constraint|invalid input|out of range|numeric field overflow/i, 'في قيمة غير صحيحة، راجع البيانات'],
  ];
  function fail(error) {
    // رسائل القاعدة القديمة تسمي الكاشير «الصندوق»
    const m = String((error && error.message) || error || '').replace(/صندوقه/g, 'الكاشير اللي فتحه').replace(/من الصندوق/g, 'من الدرج').replace(/في الصندوق/g, 'في الدرج').replace(/الصندوق/g, 'الكاشير').replace(/صندوق/g, 'كاشير'); const hit = /[\u0600-\u06FF]/.test(m) ? null : AR.find(x => x[0].test(m));
    const e = new Error(hit ? hit[1] : m || 'صار خطأ'); e.userMessage = /[\u0600-\u06FF]/.test(e.message) ? e.message : 'صار خطأ غير متوقع، حاول مرة ثانية';
    e.network = /fetch|network|load failed/i.test(m); return e;
  }
  // يقرأ كل الصفوف على صفحات: الخادم لا يرجع أكثر من ١٠٠٠ صف في الطلب الواحد
  async function readAll(make) {
    const first = await make(true).range(0, PAGE - 1);
    if (first.error) throw fail(first.error);
    const rows = first.data || []; const total = first.count == null ? rows.length : first.count;
    const from = []; for (let i = rows.length; i < total && rows.length; i += rows.length) from.push(i);
    for (let i = 0; i < from.length; i += 6) {
      const part = await Promise.all(from.slice(i, i + 6).map(f => make(false).range(f, f + rows.length - 1)));
      part.forEach(r => { if (r.error) throw fail(r.error); rows.push(...r.data); });
    }
    return rows;
  }
  // العملاء كثير: نسحب الأعمدة اللي تحتاجها الشاشات بس (بيانات زد التفصيلية تنقرأ وقت فتح ملف العميل)
  const COLS = { customers: 'id,code,kind,name,phone,vat_number,cr_number,city,district,street,building_no,postal_code,note,active,created_at,updated_at,source,email' };
  const q = (t, count) => sb.from(t).select(COLS[t] || '*', count ? { count: 'exact' } : {});

  // ---------- نسخة محفوظة في الجهاز ----------
  // البرنامج يفتح على آخر بيانات محفوظة في الجوال على طول، وبعدها يسحب الجديد بس من السيرفر
  const CV = 2, IDB = {
    open() { return this.p || (this.p = new Promise((ok, no) => { const r = indexedDB.open('kiswa-cache', 2); r.onupgradeneeded = () => { if (!r.result.objectStoreNames.contains('c')) r.result.createObjectStore('c'); }; r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); })); },
    async run(mode, f) { const d = await this.open(); return new Promise(ok => { const t = d.transaction('c', mode), r = f(t.objectStore('c')); t.oncomplete = () => ok(r && r.result); t.onerror = t.onabort = () => ok(null); }); },
    get(k) { return this.run('readonly', o => o.get(k)).catch(() => null); },
    put(k, v) { return this.run('readwrite', o => o.put(v, k)).catch(() => null); },
    del(k) { return this.run('readwrite', o => o.delete(k)).catch(() => null); },
  };
  const ckey = () => 'st:' + cfg.supabaseUrl + ':' + (meRow && meRow.id);
  let saveT = null;
  const saveSoon = () => { clearTimeout(saveT); saveT = setTimeout(saveNow, 1500); };
  async function saveNow() {
    if (!st || !meRow || custLoading) return;
    ['sales', 'sale_items', 'sale_payments', 'cash_moves', 'expenses'].forEach(t => { const [c, d] = FEED[t], lim = ago(d + 1); if (st[t]) st[t] = st[t].filter(r => !r[c] || r[c] >= lim); });
    await IDB.put(ckey(), { v: CV, at: Date.now(), st, marks, fullAt, custAt });
  }
  // شغل بالخلفية: إذا جاب شي جديد الشاشة تتحدث لحالها
  const bg = p => { p.then(ch => { saveSoon(); if (ch && Live.onRemote) Live.onRemote(Promise.resolve(true)); }, () => { }); };
  function loadCustomers() {
    const my = gen; custLoading = full('customers').then(rows => { if (my !== gen || !st) return false; bump('customers', rows); putFull(st, 'customers', rows); custAt = Date.now(); lazy = {}; return true; }).finally(() => { custLoading = null; });
    return custLoading;
  }
  const full = t => readAll(c => (KEYS[t] || ['id']).reduce((x, k) => x.order(k), q(t, c)));
  const since = (t, iso) => readAll(c => q(t, c).gte(FEED[t][0], iso).order(FEED[t][0]).order('id'));
  const ago = d => new Date(Date.now() - d * 86400e3).toISOString();

  function putFull(o, t, rows) {
    if (t === 'settings') o.settings = rows[0] || {};
    else if (t === 'stock') { const m = {}; rows.forEach(s => { (m[s.warehouse_id] = m[s.warehouse_id] || {})[s.product_id] = +s.qty; }); o.stock = m; }
    else o[t] = rows.sort((a, b) => a.created_at < b.created_at ? -1 : a.created_at > b.created_at ? 1 : String(a.sku || a.code || a.name || '').localeCompare(String(b.sku || b.code || b.name || '')));
  }
  function bump(t, rows) { const c = FEED[t] ? FEED[t][0] : 'updated_at'; rows.forEach(r => { const v = r[c]; if (v && (!marks[t] || Date.parse(v) > Date.parse(marks[t]))) marks[t] = v; }); }
  // التداخل دقيقتين لأن عملية طويلة قد تُحفظ بعد عملية بدأت بعدها
  const back = t => new Date(Date.parse(marks[t]) - 120e3).toISOString();
  const changedRows = t => readAll(c => (KEYS[t] || ['id']).reduce((x, k) => x.order(k), q(t, c).gte('updated_at', back(t))));
  function mergeStock(o, rows) { let ch = 0; rows.forEach(s => { const w = o.stock[s.warehouse_id] = o.stock[s.warehouse_id] || {}; if (w[s.product_id] !== +s.qty) { w[s.product_id] = +s.qty; ch++; } }); return ch; }
  function merge(o, t, rows) {
    const list = o[t]; let changed = 0; if (!rows.length) return 0;
    const at = new Map(list.map((r, i) => [r.id, i]));
    rows.forEach(r => { const i = at.get(r.id); if (i == null) { at.set(r.id, list.push(r) - 1); changed++; } else if (JSON.stringify(list[i]) !== JSON.stringify(r)) { list[i] = r; changed++; } });
    const k = SORT[t] || 'created_at'; if (changed) list.sort((a, b) => Date.parse(a[k]) - Date.parse(b[k]));
    return changed;
  }
  async function loadAll() {
    const feeds = Object.keys(FEED); const my = ++gen; marks = {}; floor = ago(DAYS);
    const c = await IDB.get(ckey()); if (my !== gen) return;
    if (c && c.v === CV && c.st && c.marks && c.st.customers) { st = c.st; marks = c.marks; fullAt = c.fullAt || 0; custAt = c.custAt || 0; syncedAt = 0; bg(sync()); return; }
    const first = FULL.filter(t => t !== 'customers');
    const [a, b, open] = await Promise.all([
      Promise.all(first.map(full)), Promise.all(feeds.map(t => since(t, ago(FEED[t][1])))),
      readAll(c => q('shifts', c).eq('status', 'open').order('id')),
    ]);
    if (my !== gen) return;
    const o = { stock_moves: [], journal_entries: [], journal_lines: [] };
    first.forEach((t, i) => { if (INC[t]) bump(t, a[i]); putFull(o, t, a[i]); }); o.customers = [];
    feeds.forEach((t, i) => { o[t] = b[i]; bump(t, b[i]); });
    merge(o, 'shifts', open); ['sales', 'transfers'].forEach(t => o[t].sort((x, y) => Date.parse(x[SORT[t]]) - Date.parse(y[SORT[t]])));
    st = o; syncedAt = fullAt = Date.now();
    bg(loadCustomers());
  }
  // يسحب التغييرات فقط. fullT: جداول صغيرة تُقرأ كاملة، feeds: جداول الحركة، whole: جداول انحذف منها شي فتُقرأ كاملة
  async function pull(fullT, feeds, whole) {
    const my = gen, old = Date.now() - fullAt > 600e3, all = !fullT; fullT = fullT || PULL; feeds = feeds || Object.keys(FEED); whole = whole || [];
    // العملاء ينقروا كاملين مرة كل 3 أيام بس، وبين كذا ينسحب المتغير منهم
    const stale = t => t === 'customers' ? Date.now() - custAt > 3 * 864e5 : old;
    if (custLoading) fullT = fullT.filter(t => t !== 'customers');
    const inc = fullT.filter(t => INC[t] && marks[t] && !stale(t) && !whole.includes(t)), rest = fullT.filter(t => !inc.includes(t));
    const [a, b, c] = await Promise.all([Promise.all(rest.map(full)), Promise.all(feeds.map(t => since(t, marks[t] ? back(t) : ago(FEED[t][1])))), Promise.all(inc.map(changedRows))]);
    if (my !== gen || !st) return false;
    let ch = 0;
    rest.forEach((t, i) => { const was = JSON.stringify(st[t]); if (INC[t]) bump(t, a[i]); putFull(st, t, a[i]); if (JSON.stringify(st[t]) !== was) ch++; });
    inc.forEach((t, i) => { ch += t === 'stock' ? mergeStock(st, c[i]) : merge(st, t, c[i]); bump(t, c[i]); });
    feeds.forEach((t, i) => { ch += merge(st, t, b[i]); bump(t, b[i]); });
    const mine = st.staff.find(s => s.id === meRow.id); if (mine) meRow = mine;
    if (rest.includes('customers')) custAt = Date.now();
    if (ch) { lazy = {}; saveSoon(); } syncedAt = Date.now(); if (all && old) fullAt = syncedAt;
    return ch > 0;
  }
  // طلب مزامنة واحد في الوقت نفسه؛ واللي يجي أثناءها ينتظر دورة جديدة عشان يشوف عمليته
  function sync(...args) { const p = (syncing || Promise.resolve()).catch(() => { }).then(() => pull(...args)); syncing = p; return p; }

  // ---------- المزامنة الفورية ----------
  // القاعدة ترسل اسم الجدول اللي تغير فقط، والجهاز يسحب الجديد منه حسب صلاحيته
  let chan = null, joined = false, again = null, wait = null, dirty = new Set(), gone = new Set();
  function unlisten() { clearTimeout(again); clearTimeout(wait); dirty.clear(); gone.clear(); joined = false; if (chan) { const c = chan; chan = null; sb.removeChannel(c); } }
  const link = v => { if (joined !== v) { joined = v; if (Live.onLink) Live.onLink(); } };
  async function listen() {
    unlisten(); const { data } = await sb.auth.getSession(); if (!data.session || !meRow) return; sb.realtime.setAuth(data.session.access_token);
    const c = chan = sb.channel('kiswa', { config: { private: true } });
    c.on('broadcast', { event: 'change' }, m => { const p = m.payload || {}; if (!p.t) return; if (p.t === 'zid_orders') { if (Live.onZid) setTimeout(() => Live.onZid(), 600); setTimeout(() => document.dispatchEvent(new Event('kiswa:zid')), 400); } if (/^wa_/.test(p.t)) { if (Live.onWa) Live.onWa(p.t); return; } if (p.t === 'chat') { document.dispatchEvent(new CustomEvent('kiswa:chat', { detail: p.r })); return; } if (p.t === 'chat_seen' || p.t === 'chat_typing') { document.dispatchEvent(new CustomEvent('kiswa:chatx', { detail: p })); return; } if (/^prep_/.test(p.t)) { document.dispatchEvent(new Event('kiswa:prep')); return; } dirty.add(p.t); if (p.d) gone.add(p.t); clearTimeout(wait); wait = setTimeout(flush, 200 + Math.random() * 200); });
    let was = false;
    c.subscribe(s => {
      if (c !== chan) return; if (s === 'SUBSCRIBED') { link(true); if (was) Live.onRemote && Live.onRemote(sync()); was = true; return; }
      link(false); if (s === 'CHANNEL_ERROR' || s === 'TIMED_OUT' || s === 'CLOSED') { clearTimeout(again); again = setTimeout(() => { if (c === chan && !joined) listen(); }, 8000); }
    });
  }
  function flush() {
    if (!meRow || !dirty.size) return; const t = [...dirty], g = [...gone]; dirty.clear(); gone.clear(); const ful = t.filter(x => PULL.includes(x)), fd = t.flatMap(x => WITH[x] || (FEED[x] ? [x] : []));
    const p = sync(ful, fd, g); if (Live.onRemote) Live.onRemote(p); p.catch(() => t.forEach(x => dirty.add(x)));
  }

  let lazy = {};
  const LAZY = {
    async backup() { const r = await sb.rpc('backup_status'); if (r.error) throw fail(r.error); return r.data; },
    async audit() { const r = await sb.from('audit_log').select('*').order('at', { ascending: false }).limit(400); if (r.error) throw fail(r.error); return r.data; },
    // أرصدة الحسابات + آخر القيود في الفترة
    async accounting(from, to) {
      const [bal, je] = await Promise.all([sb.rpc('account_balances', { p_from: from, p_to: to }),
        sb.from('journal_entries').select('*, journal_lines(*)').gte('date', from).lte('date', to).order('no', { ascending: false }).limit(150)]);
      if (bal.error) throw fail(bal.error); if (je.error) throw fail(je.error);
      return { balances: bal.data, entries: je.data };
    },
    async moves(wid) {
      const r = await sb.from('stock_moves').select('*').eq('warehouse_id', wid).order('at', { ascending: false }).limit(200);
      if (r.error) throw fail(r.error); return r.data;
    },
    async cext(id) { const r = await sb.from('customers').select('ext').eq('id', id).maybeSingle(); if (r.error) throw fail(r.error); return (r.data && r.data.ext) || null; },
    async zid() { const r = await sb.from('zid_orders').select('code, status, at, applied, cancelled, lines, unmatched').order('at', { ascending: false }).limit(300); if (r.error) throw fail(r.error); return r.data; },
    async legacy() { const r = await sb.from('legacy_inv_moves').select('*').order('at', { ascending: false }).limit(1000); if (r.error) throw fail(r.error); return r.data; },
    async pmoves(pid) { const r = await sb.from('stock_moves').select('*').in('product_id', String(pid).split(',')).order('at', { ascending: false }).limit(80); if (r.error) throw fail(r.error); return r.data; },
    async customers() { const r = await readAll(() => sb.from('customer_stats').select('*', { count: 'exact' }).order('customer_id')); return Object.fromEntries(r.map(x => [x.customer_id, x])); },
    async csales(id) { const r = await sb.from('sales').select('id, no, kind, branch_id, at, total').eq('customer_id', id).order('at', { ascending: false }).limit(200); if (r.error) throw fail(r.error); return r.data; },
    async ai() { const r = await sb.from('ai_scans').select('ok, input_tokens, output_tokens').gte('created_at', ago(30)).limit(1000); if (r.error) throw fail(r.error); return { n: r.data.filter(x => x.ok).length, usd: r.data.reduce((a, x) => a + (x.input_tokens || 0) * 4e-6 + (x.output_tokens || 0) * 20e-6, 0) }; },
    async zatca() {
      const c = (...f) => f.reduce((x, [k, v]) => x.eq(k, v), sb.from('zatca_docs').select('sale_id', { count: 'exact', head: true }));
      const r = await Promise.all([c(), c(['status', 'signed']), c(['status', 'rejected']),
        sb.from('zatca_docs').select('sale_id, icv, status, last_error, attempts, signed_at, reported_at, sales(no), zatca_devices(env, branch_id)').order('signed_at', { ascending: false }).limit(50)]);
      r.forEach(x => { if (x.error) throw fail(x.error); });
      return { total: r[0].count, waiting: r[1].count, rejected: r[2].count, docs: r[3].data };
    },
  };

  const RPC = {
    backup_key_new: () => ({}),
    open_register: (r, o) => ({ p_register_id: r, p_opening_cash: o }),
    save_register: p => ({ p_payload: p }),
    delete_register: id => ({ p_register_id: id }),
    set_register_staff: (r, l) => ({ p_register_id: r, p_staff_ids: l }),
    add_seller: p => ({ p_payload: p }),
    close_shift: (s, c, n) => ({ p_shift_id: s, p_counted_cash: c, p_note: n }),
    add_cash_move: (s, t, a, r, k, w) => ({ p_shift_id: s, p_type: t, p_amount: a, p_reason: r, p_kind: k || 'bank', p_receiver: w || null }),
    save_customer: p => ({ p_payload: p }),
    import_customers: p => ({ p_rows: p.rows, p_source: p.source || 'zid' }),
    delete_customer: id => ({ p_customer_id: id }),
    save_product: p => ({ p_payload: p }),
    save_model: p => ({ p_payload: p }),
    change_stock_many: (r, n) => ({ p_rows: r, p_note: n }),
    set_products_order: g => ({ p_groups: g }),
    rename_category: (o, n) => ({ p_old: o, p_new: n }),
    bulk_products: (ids, a, v, r) => ({ p_ids: ids, p_action: a, p_value: String(v), p_round: r || 0 }),
    import_products: (r, w, u) => ({ p_rows: r, p_warehouse_id: w, p_update: u !== false }),
    delete_product: id => ({ p_product_id: id }),
    delete_products: ids => ({ p_ids: ids }),
    change_stock: (w, p, d, n) => ({ p_warehouse_id: w, p_product_id: p, p_delta: d, p_note: n }),
    void_purchase: (id, r) => ({ p_purchase_id: id, p_reason: r }),
    post_sale: p => ({ p_payload: p }),
    save_quote: p => ({ p: p }),
    save_reservation: p => ({ p: p }),
    cancel_reservation: (id, sh, m, r) => ({ p_id: id, p_shift_id: sh, p_method: m, p_reason: r || null }),
    stock_where: id => ({ p_product: id }),
    request_transfer: p => ({ p: p }),
    answer_transfer_request: (id, a, q, r) => ({ p_id: id, p_action: a, p_qty: q == null ? null : q, p_reply: r || null }),
    customer_profile: id => ({ p_customer_id: id }),
    report_share_new: (n, p) => ({ p_name: n, p_pages: p }), report_share_seen: t => ({ p_token: t }),
    invoice_opened: id => ({ p_sale: id }), register_qr_reset: id => ({ p_register: id }), sign_send: (id, r) => ({ p_sale: id, p_register: r || null }),
    wa_zid_match: (f, t) => ({ p_from: f, p_to: t }), wa_link_zid: (id, c) => ({ p_id: id, p_code: c }), prep_get: c => ({ p_code: c }), swap_stock: ids => ({ p_ids: ids }), zid_swap: (c, f, t, q, n) => ({ p_code: c, p_from: f, p_to: t, p_q: q, p_note: n || null }), prep_queue: d => ({ p_days: d }), prep_mine: () => ({}), gen_barcode: id => ({ p_id: id }), kit_codes: id => ({ p_id: id }), prep_inbox: () => ({}), prep_handover_ask: (c, r) => ({ p_code: c, p_reason: r || null }), prep_handover_answer: (id, ok, n) => ({ p_id: id, p_ok: !!ok, p_note: n || null }), prep_handover_cancel: id => ({ p_id: id }), prep_handover_admin: (id, s) => ({ p_id: id, p_staff: s }), prep_team: d => ({ p_day: d || null }), prep_reassign: (c, id) => ({ p_code: c, p_staff: id }), prep_save: p => ({ p }), prep_list: (f, t) => ({ p_from: f, p_to: t }), stock_watch: () => ({}), zid_conf_set: (m, a) => ({ p_manager: m, p_auth: a || null }), zid_conf_clear: () => ({}), zid_conf_status: () => ({}), zid_conf_after: p => ({ p }), zid_conf_secret: v => ({ p: v }), zid_oauth_begin: () => ({}), zid_brief: c => ({ p_codes: c }), zid_status_sync: r => ({ p_rows: r }), push_sub_save: j => ({ p: j }), push_sub_del: e => ({ p_endpoint: e }), push_test: () => ({}),
    wa_list: (f, t) => ({ p_from: f, p_to: t }), mistake_staff: () => ({}), mistake_add: p => ({ p }), mistake_list: (f, t) => ({ p_from: f, p_to: t }), mistake_del: id => ({ p_id: id }), mistake_lookup: r => ({ p_ref: r }), wa_team_list: (f, t) => ({ p_from: f, p_to: t }), wa_team: (f, t) => ({ p_from: f, p_to: t }), wa_save: p => ({ p }), wa_set: (id, s) => ({ p_id: id, p_status: s }), wa_return_part: (id, a, n) => ({ p_id: id, p_amount: a, p_note: n || null }), wa_import: p => ({ p }), wa_receipt: (id, path) => ({ p_id: id, p_path: path || null }), wa_customers: () => ({}), wa_customer_orders: k => ({ p_key: k }), wa_commissions: () => ({}), wa_payout: p => ({ p }), wa_payout_del: id => ({ p_id: id }), wa_store_daily: (f, t) => ({ p_from: f, p_to: t }), wa_store_set: (d, a, n) => ({ p_day: d, p_amount: a === '' || a == null ? null : a, p_note: n || null }), zid_split: (f, t) => ({ p_from: f, p_to: t }), zid_cancel: c => ({ p_code: c }), wa_store_days_list: (f, t) => ({ p_from: f, p_to: t }),
    my_waitlist: () => ({}), waitlist_add: p => ({ p }), waitlist_set: (id, s) => ({ p_id: id, p_status: s }),
    my_remnants: () => ({}), remnant_add: p => ({ p }), remnant_remove: id => ({ p_id: id }), post_sale_remnants: p => ({ p_payload: p }),
    odd_ops: d => ({ p_days: d }), odd_ack: k => ({ p_keys: k }), odd_set: p => ({ p }),
    customer_wallet_of: id => ({ p_customer: id }), points_convert: (id, n) => ({ p_customer: id, p_points: n }), wallet_summary: () => ({}), loyalty_set: p => ({ p }),
    return_to_credit: (id, items, sh, c) => ({ p_sale_id: id, p_items: items, p_shift_id: sh || null, p_customer: c }),
    seller_ranking: (f, t) => ({ p_from: f, p_to: t }),
    branch_pulse: b => ({ p_branch: b }),
    month_awards: m => ({ p_month: m }),
    set_sale_gift: (id, g) => ({ p_sale_id: id, p_gift: g }),
    monthly_report: m => ({ p_month: m }),
    set_customer_note: (id, n) => ({ p_customer_id: id, p_note: n }),
    set_quote_status: (id, s, sale) => ({ p_id: id, p_status: s, p_sale_id: sale || null }),
    return_sale: (id, items, m, sh) => ({ p_sale_id: id, p_items: items, p_refund_method: m, p_shift_id: sh || null }),
    add_expense: p => ({ p_payload: p }),
    receive_purchase: p => ({ p_payload: p }),
    send_transfer: p => ({ p_payload: p }),
    receive_transfer: id => ({ p_transfer_id: id }),
    pay_supplier: p => ({ p_payload: p }),
    adjust_stock: (w, p, n, t) => ({ p_warehouse_id: w, p_product_id: p, p_counted_qty: n, p_note: t }),
  };
  const FEEDBACK = { open_register: 'shifts', close_shift: 'shifts', add_cash_move: 'cash_moves', post_sale: 'sales', return_sale: 'sales', post_sale_remnants: 'sales', return_to_credit: 'sales', add_expense: 'expenses', receive_purchase: 'purchases', send_transfer: 'transfers', receive_transfer: 'transfers', pay_supplier: 'supplier_payments', void_purchase: 'purchases', save_quote: 'quotes', set_quote_status: 'quotes', save_reservation: 'reservations', set_sale_gift: 'sales', cancel_reservation: 'reservations', request_transfer: 'transfer_requests', answer_transfer_request: 'transfer_requests' };
  async function fn(action, body, name) {
    const { data, error } = await sb.functions.invoke(name || 'accounts', { body: Object.assign({ action }, body) });
    if (!error) return data;
    let m = null; try { m = (await error.context.json()).error; } catch (e) { /* الرد ليس JSON */ }
    throw fail(m || error);
  }
  // توقيع الفاتورة لهيئة الزكاة قبل الطباعة (لو الفرع مربوط). الفشل هنا ما يلغي البيع: يعاد من الفاتورة أو من المهمة المجدولة.
  async function zatcaSign(sale) {
    const d = (st.zatca_devices || []).find(x => x.branch_id === sale.branch_id && x.status === 'active');
    if (!d || Date.parse(sale.at) < Date.parse(d.activated_at)) return;
    const go = fn('submit', { sale_id: sale.id }, 'zatca');
    if (d.env !== 'production') return void go.catch(e => console.warn('zatca', e)); // التجربة ما تغير الفاتورة، فما ننتظرها
    // فاتورة المنشأة تنتظر اعتماد الهيئة قبل تسليمها، فمهلتها أطول
    try { zatcaSet(sale, await Promise.race([go, new Promise((_, no) => setTimeout(() => no(new Error('timeout')), sale.buyer ? 45000 : 15000))])); }
    catch (e) { console.warn('zatca', e); if (sale.buyer) zatcaSet(sale, { error: 'ما وصل رد الهيئة' }); }
  }
  function zatcaSet(sale, r) {
    const row = st.sales.find(x => x.id === sale.id) || sale;
    [row, sale].forEach(x => { if (r.env === 'production' && r.qr) { x.qr = r.qr; x.zatca_status = r.status; } x.zatca_error = r.error || null; });
  }
  // ساعة الجهاز إذا كانت غلط (متقدمة أو متأخرة) الجلسة تنتهي عنده على طول وكل الطلبات ترجع «ليس لديك صلاحية»
  // يقارن ساعة الجهاز بساعة السيرفر نفسه (مو بوقت إصدار الجلسة: الجلسة المحفوظة ممكن عمرها ساعة وهذا كان يطلع خطأ كاذب)
  async function clockCheck() {
    try {
      const t0 = Date.now(); const r = await sb.rpc('server_now'); const t1 = Date.now();
      if (r.error || !r.data) return;                      // ما قدرنا نسأل السيرفر: لا نوقف الدخول
      if (t1 - t0 > 20e3) return;                          // الشبكة بطيئة جدًا: القياس غير دقيق
      const srv = new Date(r.data).getTime(); if (!isFinite(srv)) return;
      const skew = (t0 + t1) / 2 - srv; if (Math.abs(skew) < 5 * 60e3) return;
      const f = ms => new Date(ms).toLocaleString('ar-SA-u-nu-latn-ca-gregory', { timeZone: 'Asia/Riyadh', day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit' });
      await sb.auth.signOut({ scope: 'local' });
      throw fail('ساعة الجهاز غلط: الجهاز يقول ' + f(t1) + ' والوقت الصحيح ' + f(srv) + '. صحّح التاريخ والوقت من إعدادات الجهاز (فعّل «ضبط الوقت تلقائيًا» والمنطقة الزمنية الرياض) ثم سجّل دخول من جديد.');
    } catch (e) { if (e && e.userMessage) throw e; }
  }
  async function enter(user) {
    const [, { data, error }] = await Promise.all([clockCheck(), sb.from('staff').select('*').eq('id', user.id).maybeSingle()]);
    if (error) throw fail(error);
    if (!data || !data.active) { await sb.auth.signOut(); throw fail('حسابك غير مفعّل في النظام، راجع المالك'); }
    // أمين مخزون منتجات الصلاة: حسابه للمخزون بس، يفتح له على طول
    if (data.role === 'inv_keeper') { location.replace('inv/'); throw fail('جاري فتح مخزون منتجات الصلاة…'); }
    meRow = data; lazy = {}; await loadAll(); listen(); return meRow;
  }
  function leave() { gen++; clearTimeout(saveT); meRow = null; st = null; marks = {}; lazy = {}; custAt = 0; unlisten(); }
  const SOK = 'kiswa-session-tab';
  const Live = {
    live: true,
    invMe: async () => { const r = await sb.rpc('inv_me'); if (r.error) throw fail(r.error); return r.data; },
    // شات الموظفين
    chat: (() => {
      const rpc = async (n, a) => { const r = await sb.rpc(n, a); if (r.error) throw fail(r.error); return r.data; };
      return {
        list: () => rpc('chat_list'), dm: id => rpc('chat_dm', { p_staff: id }), unread: () => rpc('chat_unread'),
        msgs: (room, before) => rpc('chat_msgs', { p_room: room, p_before: before || null, p_limit: 60 }),
        send: p => rpc('chat_send', { p }), read: (room, last) => rpc('chat_read', { p_room: room, p_last: last }), del: id => rpc('chat_del', { p_id: id }),
        react: (id, e) => rpc('chat_react', { p_id: id, p_emoji: e }), seen: room => rpc('chat_seen', { p_room: room }), typing: room => rpc('chat_typing', { p_room: room }),
        async upload(room, blob, ext, type) {
          const name = room + '/' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8) + '.' + ext;
          const { error } = await sb.storage.from('chat').upload(name, blob, { contentType: type || blob.type || 'application/octet-stream' });
          if (error) throw fail(/size|large/i.test(error.message) ? 'الملف كبير، الحد 25 ميجا' : /policy|denied/i.test(error.message) ? 'ما تقدر ترسل في هالمحادثة' : error); return name;
        },
        async url(p) { const { data, error } = await sb.storage.from('chat').createSignedUrl(p, 3600); if (error) throw fail(error); return data.signedUrl; },
      };
    })(),
    async init() {
      // الجلسة: على الجهاز الخاص تنحفظ دايم، وعلى الأجهزة المشتركة (للمالك والمحاسب) تنحفظ في هالنافذة بس وتروح لما يتسكر المتصفح
      const SO = () => { try { return localStorage.getItem(SOK) === '1'; } catch (e) { return false; } };
      const store = {
        getItem: k => { try { const v = sessionStorage.getItem(k); return v != null ? v : localStorage.getItem(k); } catch (e) { return null; } },
        setItem: (k, v) => { try { if (SO()) { sessionStorage.setItem(k, v); localStorage.removeItem(k); } else { localStorage.setItem(k, v); sessionStorage.removeItem(k); } } catch (e) { /* */ } },
        removeItem: k => { try { localStorage.removeItem(k); sessionStorage.removeItem(k); } catch (e) { /* */ } }
      };
      sb = window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseKey, { auth: { storage: store } });
      sb.auth.onAuthStateChange(ev => { if (ev === 'SIGNED_OUT' && meRow) { leave(); if (Live.onSignedOut) Live.onSignedOut(); } });
      const { data } = await sb.auth.getSession();
      if (data.session) await enter(data.session.user);
    },
    state: () => st,
    users: () => [],
    async signIn(email, password) {
      const { data, error } = await sb.auth.signInWithPassword({ email, password });
      if (error) throw fail(/fetch|network/i.test(error.message) ? error : 'الإيميل أو كلمة المرور غير صحيحة، أو الحساب ما فتحه المالك للحين');
      return enter(data.user);
    },
    // نسيت كلمة المرور: رمز يوصل على الإيميل، وبعدها كلمة جديدة
    async resetSend(email) {
      const { error } = await sb.auth.resetPasswordForEmail(email);
      if (error) throw fail(/rate|seconds|limit/i.test(error.message) ? 'طلبت رمز قبل شوي، انتظر دقيقة وجرب مرة ثانية' : /fetch|network/i.test(error.message) ? error : 'ما قدرنا نرسل الرمز، تأكد من الإيميل وجرب مرة ثانية');
    },
    async resetVerify(email, code, password) {
      const v = await sb.auth.verifyOtp({ email, token: code, type: 'recovery' });
      if (v.error) throw fail(/expired|invalid|token/i.test(v.error.message) ? 'الرمز غير صحيح أو انتهى، اطلب رمز جديد' : v.error);
      const u = await sb.auth.updateUser({ password });
      if (u.error) throw fail(/different|same/i.test(u.error.message) ? 'اختر كلمة مرور مختلفة عن القديمة' : /password/i.test(u.error.message) ? 'كلمة المرور ضعيفة، اختر كلمة أقوى' : u.error);
      return enter(v.data.user);
    },
    // persist=true: الجلسة تبقى بعد قفل المتصفح. false: تنحفظ في النافذة بس
    keepSession(persist) { try { if (persist) localStorage.removeItem(SOK); else localStorage.setItem(SOK, '1'); const [from, to] = persist ? [sessionStorage, localStorage] : [localStorage, sessionStorage]; Object.keys(from).filter(k => /^sb-/.test(k)).forEach(k => { to.setItem(k, from.getItem(k)); from.removeItem(k); }); } catch (e) { /* */ } },
    tabSession() { try { return Object.keys(sessionStorage).some(k => /^sb-.*auth-token/.test(k)); } catch (e) { return false; } },
    async signOut() { const k = ckey(); clearTimeout(saveT); leave(); await IDB.del(k); await sb.auth.signOut({ scope: 'local' }); },
    me: () => meRow,
    // المساعد الذكي
    aiAsk: (q, history) => fn('ask', { question: q, history }, 'assistant'),
    // تنبيهات الإدارة: اللي ما ضغط عليها «فهمت»
    async notices() { const r = await sb.rpc('my_notices'); if (r.error) throw fail(r.error); return r.data || []; },
    async ackNotice(id) { const r = await sb.rpc('ack_notice', { p_id: id }); if (r.error) throw fail(r.error); },
    async tasks() { const r = await sb.rpc('my_tasks'); if (r.error) throw fail(r.error); return r.data || []; },
    async taskAdd(b, t, n, d) { const r = await sb.rpc('task_add', { p_branch: b || null, p_title: t, p_note: n || null, p_due: d || null }); if (r.error) throw fail(r.error); return r.data; },
    async taskDone(id, n) { const r = await sb.rpc('task_done', { p_id: id, p_note: n || null }); if (r.error) throw fail(r.error); },
    async taskDel(id) { const r = await sb.rpc('task_delete', { p_id: id }); if (r.error) throw fail(r.error); },
    aiWarm: () => { if (live) fetch(cfg.supabaseUrl + '/functions/v1/assistant', { method: 'GET', headers: { apikey: cfg.supabaseKey } }).catch(() => 0); },
    // نفس السؤال لكن بالبث: الجواب يوصل وهو ينكتب
    aiStream: async (q, history, on) => {
      const { data } = await sb.auth.getSession(); const tok = data.session && data.session.access_token;
      const r = await fetch(cfg.supabaseUrl + '/functions/v1/assistant', { method: 'POST', headers: { Authorization: 'Bearer ' + tok, apikey: cfg.supabaseKey, 'content-type': 'application/json' }, body: JSON.stringify({ action: 'ask', question: q, history }) });
      if (!r.ok || !r.body) { let m = null; try { m = (await r.json()).error; } catch (e) { /* */ } throw fail(m || 'تعذر الاتصال بالمساعد'); }
      if (!/event-stream/.test(r.headers.get('content-type') || '')) { const j = await r.json(); if (j.error) throw fail(j.error); return j; }
      const rd = r.body.pipeThrough(new TextDecoderStream()).getReader(); let buf = '', out = null;
      for (;;) {
        const { value, done } = await rd.read(); if (done) break; buf += value; let i;
        while ((i = buf.indexOf('\n\n')) >= 0) {
          const line = buf.slice(0, i); buf = buf.slice(i + 2); if (!line.startsWith('data:')) continue;
          let e; try { e = JSON.parse(line.slice(5)); } catch (x) { continue; }
          if (e.t === 'error') throw fail(e.d); if (e.t === 'done') out = e.d; else on(e);
        }
      }
      if (!out) throw fail('انقطع الاتصال قبل ما يكمل الجواب، حاول مرة ثانية'); return out;
    },
    // سجل تعديلات الأسعار (آخر 400)
    async priceLog() { const r = await sb.from('price_changes').select('*').order('at', { ascending: false }).limit(400); if (r.error) throw fail(r.error); return r.data; },
    // قراءة فقط من القاعدة بدون مزامنة بعدها
    async ask(name, ...args) { if (name === 'zid_api') return fn(args[0].action, args[0], 'zid-api'); if (name === 'zid_inv') return fn('inv', { code: args[0] }, 'zid-inv'); if (name === 'backup_key_new') { const r = await sb.rpc(name); if (r.error) throw fail(r.error); lazy = {}; return r.data; } const r = await sb.rpc(name, RPC[name](...args)); if (r.error) throw fail(r.error); return r.data; },
    async zidNew(since) { const r = await sb.from('zid_orders').select('code, status, at, created_at, cancelled, lines, unmatched').gt('created_at', since).order('created_at', { ascending: true }).limit(20); if (r.error) throw fail(r.error); return r.data; },
    async zidLast() { const r = await sb.from('zid_orders').select('created_at').order('created_at', { ascending: false }).limit(1); if (r.error) throw fail(r.error); return r.data[0] ? r.data[0].created_at : null; },
    setupOwner: v => fn('setup_owner', v),
    async changePassword(p) { const { error } = await sb.auth.updateUser({ password: p }); if (error) throw fail(/different|same/i.test(error.message) ? 'اختر كلمة مرور مختلفة عن الحالية' : /password/i.test(error.message) ? 'كلمة المرور ضعيفة، اختر كلمة أقوى' : error); },
    async call(name, ...args) {
      if (name === 'zatca_onboard') { const r = await fn('onboard', args[0], 'zatca'); lazy = {}; await sync().catch(() => { }); return r; }
      if (name === 'zatca_flush') { const r = await fn('flush', {}, 'zatca'); lazy = {}; return r; }
      if (name === 'zatca_retry') {
        const r = await fn('retry', { sale_id: args[0] }, 'zatca'); lazy = {}; const s = st.sales.find(x => x.id === args[0]);
        if (s) { const { data } = await sb.from('sales').select('*').eq('id', s.id).maybeSingle(); if (data) Object.assign(s, data); zatcaSet(s, r); }
        return r;
      }
      if (name === 'zatca_sign') { const s = st.sales.find(x => x.id === args[0]); await zatcaSign(s); return s; }
      if (name === 'create_staff' || name === 'set_password' || name === 'create_login') { const r = await fn(name, args[0]); await sync().catch(() => { }); return r; }
      if (name === 'scan_invoice') { const r = await fn('scan', { paths: args[0] }, 'invoice-ai'); lazy = {}; return r; }
      if (name === 'wa_config') { const r = await fn(args[0] ? 'set_config' : 'remove_config', args[0] || {}, 'whatsapp'); lazy = {}; await sync(['settings']).catch(() => { }); return r; }
      if (name === 'wa_send') return fn('send', args[0], 'whatsapp');
      if (name === 'ai_key') { const r = await fn(args[0] ? 'set_key' : 'remove_key', { key: args[0] }, 'invoice-ai'); st.settings.ai_ready = r.ready; lazy = {}; await sync(['settings']).catch(() => { }); return r; }
      if (name === 'save_row') {
        const [table, row] = args; const { id, ...v } = row;
        const r = id ? await sb.from(table).update(v).eq('id', id).select().single() : await sb.from(table).insert(v).select().single();
        if (r.error) throw fail(r.error); await sync().catch(() => { }); return r.data;
      }
      if (name === 'save_method') { const { error } = await sb.from('payment_methods').update(args[1]).eq('code', args[0]).select().single(); if (error) throw fail(error); await sync().catch(() => { }); return true; }
      if (name === 'save_settings') {
        // نحفظ بس الخيارات اللي تغيّرت فعلاً فوق آخر نسخة في القاعدة، عشان جهاز عنده نسخة قديمة ما يرجّع إعداد غيّره غيره (مثل مقاس الطباعة)
        const v = Object.assign({}, args[0]);
        if (v.options) { const old = (st.settings && st.settings.options) || {}, ch = {}; for (const k of Object.keys(v.options)) if (JSON.stringify(v.options[k]) !== JSON.stringify(old[k])) ch[k] = v.options[k];
          const cur = await sb.from('settings').select('options').eq('id', 1).single(); if (cur.error) throw fail(cur.error); v.options = Object.assign({}, cur.data.options || {}, ch); }
        const { error } = await sb.from('settings').update(v).eq('id', 1).select().single(); if (error) throw fail(error); await sync().catch(() => { }); return st.settings; }
      let r;
      for (let i = 0; ; i++) {
        r = await sb.rpc(name, RPC[name](...args));
        // انقطاع الشبكة أثناء البيع: نعيد بنفس client_ref فترجع نفس الفاتورة لو كانت انحفظت
        if (r.error && (/^post_sale/.test(name) || name === 'receive_purchase') && args[0].client_ref && fail(r.error).network && i < 2) { await new Promise(z => setTimeout(z, 1200)); continue; }
        break;
      }
      if (r.error) throw fail(r.error);
      const row = r.data; if (/^(post_sale|return_sale|post_sale_remnants|return_to_credit)$/.test(name)) await zatcaSign(row);
      if (FEEDBACK[name] && st) merge(st, FEEDBACK[name], [row]);
      lazy = {};
      // العملية انحفظت في القاعدة؛ لو فشلت المزامنة بعدها لا نعتبرها فاشلة
      for (let i = 0; i < 3; i++) { try { await sync(['stock', 'products', 'suppliers'].concat(name === 'receive_purchase' ? ['product_aliases'] : /customer/.test(name) ? ['customers'] : /register|add_seller/.test(name) ? ['registers', 'register_staff', 'staff'] : [])); break; } catch (e) { await new Promise(z => setTimeout(z, 800)); } }
      return row;
    },
    // فترة أقدم من المحمَّل: تُسحب من القاعدة مرة واحدة وتبقى في الذاكرة
    async ensure(from, start) {
      const want = new Date(from + 'T00:00:00+03:00').toISOString(); if (!floor || want >= floor) return false;
      if (start) start(); const my = gen, to = floor; const old = (t, c, a, b) => readAll(n => q(t, n).gte(c, a).lt(c, b).order(c).order('id'));
      const r = await Promise.all([old('sales', 'at', want, to), old('sale_items', 'created_at', want, to), old('sale_payments', 'created_at', want, to), old('expenses', 'date', from, '9999-12-31'), old('cash_moves', 'created_at', want, to), old('shifts', 'created_at', want, to), old('supplier_payments', 'created_at', want, to)]);
      if (my !== gen) return false; ['sales', 'sale_items', 'sale_payments', 'expenses', 'cash_moves', 'shifts', 'supplier_payments'].forEach((t, i) => merge(st, t, r[i])); floor = want; return true;
    },
    async findSale(no) {
      const a = await sb.from('sales').select('*').eq('no', no).maybeSingle(); if (a.error || !a.data) return null; const id = a.data.id;
      const orig = await sb.from('sales').select('*').or('original_sale_id.eq.' + id + (a.data.original_sale_id ? ',id.eq.' + a.data.original_sale_id : '')); const ids = [id].concat((orig.data || []).map(x => x.id));
      const [i, p] = await Promise.all([sb.from('sale_items').select('*').in('sale_id', ids), sb.from('sale_payments').select('*').in('sale_id', ids)]); if (i.error || p.error) throw fail(i.error || p.error);
      merge(st, 'sales', [a.data].concat(orig.data || [])); merge(st, 'sale_items', i.data); merge(st, 'sale_payments', p.data); return st.sales.find(x => x.id === id);
    },
    async uploadImage(blob) {
      const name = Date.now().toString(36) + Math.random().toString(36).slice(2, 8) + '.jpg'; const { error } = await sb.storage.from('products').upload(name, blob, { contentType: 'image/jpeg', cacheControl: '31536000' });
      if (error) throw fail(/policy|denied|unauthor/i.test(error.message) ? 'رفع الصور للمالك فقط' : error); return sb.storage.from('products').getPublicUrl(name).data.publicUrl;
    },
    async uploadInvoice(blob, type) {
      const name = meRow.id + '/' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8) + (type === 'application/pdf' ? '.pdf' : '.jpg'); const { error } = await sb.storage.from('invoices').upload(name, blob, { contentType: type });
      if (error) throw fail(/policy|denied|unauthor/i.test(error.message) ? 'رفع فواتير الشراء غير متاح لصلاحيتك' : /size/i.test(error.message) ? 'الملف كبير جداً' : error); return name;
    },
    async uploadWa(blob, type) {
      const name = meRow.id + '/' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8) + (type === 'application/pdf' ? '.pdf' : '.jpg'); const { error } = await sb.storage.from('wa-receipts').upload(name, blob, { contentType: type });
      if (error) throw fail(/size/i.test(error.message) ? 'الملف كبير جداً' : error); return name;
    },
    async uploadMistake(blob, type) {
      const name = meRow.id + '/' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8) + (type === 'application/pdf' ? '.pdf' : '.jpg'); const { error } = await sb.storage.from('mistakes').upload(name, blob, { contentType: type });
      if (error) throw fail(/size/i.test(error.message) ? 'الصورة كبيرة جداً' : error); return name;
    },
    async mistakeUrl(p) { const { data, error } = await sb.storage.from('mistakes').createSignedUrl(p, 3600); if (error) throw fail(error); return data.signedUrl; },
    async waUrl(p) { const { data, error } = await sb.storage.from('wa-receipts').createSignedUrl(p, 3600); if (error) throw fail(/not found|denied|policy/i.test(error.message) ? 'ما تقدر تفتح هالإيصال' : error); return data.signedUrl; },
    async fileUrl(p) { const { data, error } = await sb.storage.from('invoices').createSignedUrl(p, 3600); if (error) throw fail(/not found|denied|policy/i.test(error.message) ? 'ليس لديك صلاحية لهذه العملية' : error); return data.signedUrl; },
    refresh: all => { if (!meRow) return Promise.resolve(false); if (all) fullAt = 0; return sync(); },
    link: () => ({ live: joined, at: syncedAt }),
    // يرجع البيانات لو محملة، وإلا يطلبها ويستدعي done بعد وصولها
    lazy(kind, args, done) {
      const k = kind + '|' + args.join('|'); const x = lazy[k];
      if (x) return x;
      const box = lazy; box[k] = { loading: true };
      LAZY[kind](...args).then(d => { box[k] = { data: d }; }, e => { box[k] = { error: e.userMessage || e.message }; }).then(() => { if (box === lazy) done(); });
      return box[k];
    },
    async reset() { },
  };
  // الوردية المقفلة: الأرقام المحفوظة وقت الإقفال هي المرجع، حتى لو فواتيرها أقدم من المحمَّل هنا
  const demoSummary = shiftSummary;
  shiftSummary = (s, sh) => {
    const t = sh.status === 'closed' && sh.totals; if (!t || !t.by_method) return demoSummary(s, sh);
    const payments = {}; Object.entries(t.by_method).forEach(([m, v]) => { if (+v.sales) payments[m] = +v.sales; if (+v.refunds) payments['refund_' + m] = +v.refunds; });
    return { invoices: t.invoices_count, returns: t.credit_notes_count, sales_total: +t.sales_total, returns_total: +t.returns_total, payments, cash_in: +t.cash_sales, cash_refunds: +t.cash_refunds, deposits: +t.deposits, withdrawals: +t.withdrawals, cash_expenses: +t.cash_expenses, expected_cash: +t.expected_cash };
  };

  window.API = Object.assign(live ? Live : Demo, { shiftSummary });
})();
