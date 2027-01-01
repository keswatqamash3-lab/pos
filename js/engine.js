// محرك المعاينة: ينفذ نفس قواعد قاعدة البيانات (supabase/migrations/0003_rpc.sql) داخل المتصفح
// يُستخدم فقط في وضع المعاينة. في التشغيل الحقيقي تنفذ قاعدة البيانات هذه العمليات.
(function () {
  'use strict';
  const KEY = 'kiswa-pos-demo-v5';
  const r2 = n => Math.round((+n + Number.EPSILON) * 100) / 100;
  const r3 = n => Math.round((+n + Number.EPSILON) * 1000) / 1000;
  const uid = () => (crypto.randomUUID ? crypto.randomUUID() : 'id-' + Math.random().toString(36).slice(2) + Date.now().toString(36));
  const err = m => { const e = new Error(m); e.userMessage = m; throw e; };

  // ---------- sha256 (متزامن) ----------
  function sha256(msg) {
    const bytes = new TextEncoder().encode(msg);
    const K = [0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2];
    const H = [0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19];
    const l = bytes.length, withPad = ((l + 9 + 63) >> 6) << 6;
    const m = new Uint8Array(withPad); m.set(bytes); m[l] = 0x80;
    const dv = new DataView(m.buffer); dv.setUint32(withPad - 4, l * 8); dv.setUint32(withPad - 8, Math.floor(l / 0x20000000));
    const w = new Uint32Array(64); const ror = (x, n) => (x >>> n) | (x << (32 - n));
    for (let o = 0; o < withPad; o += 64) {
      for (let i = 0; i < 16; i++) w[i] = dv.getUint32(o + i * 4);
      for (let i = 16; i < 64; i++) { const s0 = ror(w[i-15],7)^ror(w[i-15],18)^(w[i-15]>>>3), s1 = ror(w[i-2],17)^ror(w[i-2],19)^(w[i-2]>>>10); w[i] = (w[i-16]+s0+w[i-7]+s1)|0; }
      let [a,b,c,d,e,f,g,h] = H;
      for (let i = 0; i < 64; i++) { const S1 = ror(e,6)^ror(e,11)^ror(e,25), ch = (e&f)^(~e&g), t1 = (h+S1+ch+K[i]+w[i])|0, S0 = ror(a,2)^ror(a,13)^ror(a,22), mj = (a&b)^(a&c)^(b&c), t2 = (S0+mj)|0; h=g; g=f; f=e; e=(d+t1)|0; d=c; c=b; b=a; a=(t1+t2)|0; }
      H[0]=(H[0]+a)|0; H[1]=(H[1]+b)|0; H[2]=(H[2]+c)|0; H[3]=(H[3]+d)|0; H[4]=(H[4]+e)|0; H[5]=(H[5]+f)|0; H[6]=(H[6]+g)|0; H[7]=(H[7]+h)|0;
    }
    const out = new Uint8Array(32); const odv = new DataView(out.buffer); H.forEach((x, i) => odv.setUint32(i * 4, x >>> 0));
    return out;
  }
  const b64 = u8 => { let s = ''; u8.forEach(c => s += String.fromCharCode(c)); return btoa(s); };
  const INITIAL_HASH = b64(sha256('0'));
  function tlvQR(seller, vat, iso, total, tax) {
    const parts = [];
    [seller, vat, iso, total, tax].forEach((v, i) => { const b = new TextEncoder().encode(String(v)); parts.push(i + 1, b.length, ...b); });
    return b64(new Uint8Array(parts));
  }
  const isoZ = d => new Date(d).toISOString().replace(/\.\d{3}Z$/, 'Z');

  // ---------- الموظفون (عينة، مطابقة لـ supabase/seed_staff.sql) ----------
  const STAFF = [
    ['owner@kiswa.demo', 'المالك (عينة)', 'admin', null, 0],
    ['accountant@kiswa.demo', 'محاسب الشركة (عينة)', 'accountant', null, 0],
    ['warehouse@kiswa.demo', 'أمين المستودع الرئيسي (عينة)', 'warehouse', null, 0],
    ['mgr.slm1@kiswa.demo', 'مدير فرع السلام 1 (عينة)', 'branch_manager', 'SLM1', 0],
    ['mgr.slm2@kiswa.demo', 'مدير فرع السلام 2 (عينة)', 'branch_manager', 'SLM2', 0],
    ['mgr.nsm@kiswa.demo', 'مدير فرع النسيم (عينة)', 'branch_manager', 'NSM', 0],
    ['mgr.nrj@kiswa.demo', 'مدير فرع النرجس (عينة)', 'branch_manager', 'NRJ', 0],
    ['mgr.qsm@kiswa.demo', 'مدير فرع القصيم (عينة)', 'branch_manager', 'QSM', 0],
    ['sales.slm1@kiswa.demo', 'بائع السلام 1 (عينة)', 'salesperson', 'SLM1', 2],
    ['sales.slm2@kiswa.demo', 'بائع السلام 2 (عينة)', 'salesperson', 'SLM2', 2],
    ['sales.nsm@kiswa.demo', 'بائع النسيم (عينة)', 'salesperson', 'NSM', 2],
    ['sales.nrj@kiswa.demo', 'بائع النرجس (عينة)', 'salesperson', 'NRJ', 2],
    ['sales.qsm@kiswa.demo', 'بائع القصيم (عينة)', 'salesperson', 'QSM', 2],
    ['cashier.slm1@kiswa.demo', 'كاشير السلام 1 (عينة)', 'cashier', 'SLM1', 0],
    ['cashier.nsm@kiswa.demo', 'كاشير النسيم (عينة)', 'cashier', 'NSM', 0],
  ];

  let S = null;      // الحالة
  let me = null;     // الموظف الحالي

  // ---------- أدوات ----------
  const by = (arr, k = 'id') => Object.fromEntries(arr.map(x => [x[k], x]));
  const branch = id => S.branches.find(b => b.id === id);
  const product = id => S.products.find(p => p.id === id) || err('الصنف غير موجود');
  const branchWh = bid => S.warehouses.find(w => w.branch_id === bid && w.active);
  const isGlobal = () => me && (me.role === 'admin' || me.role === 'accountant');
  const need = (...roles) => { if (!me || !me.active || !roles.includes(me.role)) err('ليس لديك صلاحية لهذه العملية'); };
  const sameBranch = bid => { if (me.role !== 'admin' && me.branch_id !== bid) err('هذه العملية خارج فرعك'); };
  const canWh = wid => {
    const w = S.warehouses.find(x => x.id === wid) || err('المستودع غير موجود');
    if (me.role === 'admin') return w;
    if (me.role === 'warehouse' && (w.branch_id === null || w.branch_id === me.branch_id)) return w;
    if (me.role === 'branch_manager' && w.branch_id === me.branch_id) return w;
    err('ليس لديك صلاحية على هذا المستودع');
  };
  function nextDoc(doc) { S.counters.doc[doc] = (S.counters.doc[doc] || 0) + 1; return doc + '-' + String(S.counters.doc[doc]).padStart(6, '0'); }
  function stockOf(wid, pid) { return (S.stock[wid] && S.stock[wid][pid]) || 0; }
  function move(at, wid, pid, qty, type, refTable, refId, cost, note) {
    S.stock[wid] = S.stock[wid] || {};
    S.stock[wid][pid] = r3(stockOf(wid, pid) + qty);
    S.stock_moves.push({ id: uid(), at, warehouse_id: wid, product_id: pid, qty: r3(qty), move_type: type, ref_table: refTable, ref_id: refId, unit_cost: cost, note: note || null, created_by: me && me.id });
  }
  function journal(date, branchId, source, sourceId, memo, lines) {
    lines = lines.filter(l => r2(l[1]) || r2(l[2]));
    const dr = r2(lines.reduce((a, l) => a + r2(l[1]), 0)), cr = r2(lines.reduce((a, l) => a + r2(l[2]), 0));
    if (Math.abs(dr - cr) > 0.001) err('القيد غير متوازن (' + dr + ' / ' + cr + ')');
    const e = { id: uid(), no: nextDoc('JE'), date: String(date).slice(0, 10), branch_id: branchId, source, source_id: sourceId, memo, created_by: me && me.id };
    S.journal_entries.push(e);
    lines.forEach(l => S.journal_lines.push({ id: uid(), entry_id: e.id, account_code: l[0], debit: r2(l[1]), credit: r2(l[2]), branch_id: branchId }));
    return e;
  }
  const payAcc = m => m === 'bank' ? '1120' : (S.payment_methods.find(x => x.code === m) || {}).account_code || '1130';

  // ---------- العمليات (نفس أسماء RPC) ----------
  const regLinks = rid => S.register_staff.filter(x => x.register_id === rid);
  function regOk(rid) { if (me.role === 'cashier' && regLinks(rid).length && !regLinks(rid).some(x => x.staff_id === me.id)) err('غير مصرح: أنت غير مسند لهذا الكاشير'); }
  function open_register(rid, opening, at) {
    const r = S.registers.find(x => x.id === rid) || err('الكاشير غير موجود'); need('admin', 'branch_manager', 'cashier'); sameBranch(r.branch_id); if (!r.active) err('الكاشير موقوف: ' + r.name); regOk(rid);
    const o = S.shifts.find(s => s.register_id === rid && s.status === 'open'); if (o) err('الكاشير مفتوح من قبل: ' + r.name); return open_shift(r.branch_id, r.name, opening, at, rid);
  }
  function save_register(v) {
    need('admin'); const name = (v.name || '').trim(); if (!name) err('اكتب اسم الكاشير'); const x = v.id && S.registers.find(r => r.id === v.id), bid = x ? x.branch_id : v.branch_id; if (!S.branches.some(b => b.id === bid)) err('اختر الفرع');
    if (S.registers.some(r => r.branch_id === bid && r.name === name && r !== x)) err('فيه كاشير بنفس الاسم في هذا الفرع'); if (!x) { const r = { id: uid(), branch_id: bid, name, active: v.active !== false, created_at: new Date().toISOString() }; S.registers.push(r); return r; }
    const o = S.shifts.find(s => s.register_id === x.id && s.status === 'open'); if (v.active === false && o) err('أقفل الكاشير أولاً، بعدها أوقفه'); x.name = name; x.active = v.active !== false; if (o) o.register_name = name; return x;
  }
  function delete_register(id) { need('admin'); if (S.shifts.some(s => s.register_id === id)) err('الكاشير عليه ورديات سابقة فما ينحذف. أوقفه بدل الحذف'); S.registers = S.registers.filter(r => r.id !== id); S.register_staff = S.register_staff.filter(x => x.register_id !== id); return true; }
  function moveStaff(s, bid) { if (s.branch_id === bid) return; const was = s.branch_id; s.branch_id = bid; S.register_staff = S.register_staff.filter(x => x.staff_id !== s.id || (S.registers.find(r => r.id === x.register_id) || {}).branch_id !== was); }
  const sellsIn = (s, bid) => s.branch_id === bid || S.register_staff.some(x => x.staff_id === s.id && (S.registers.find(r => r.id === x.register_id) || {}).branch_id === bid);
  function set_register_staff(rid, ids) {
    need('admin'); const r = S.registers.find(x => x.id === rid) || err('الكاشير غير موجود'); S.register_staff = S.register_staff.filter(x => x.register_id !== rid);
    ids.forEach(id => { const s = S.staff.find(x => x.id === id); if (!s || !s.active) err('الموظف موقوف'); if (!['branch_manager', 'cashier', 'salesperson'].includes(s.role)) err('ما يحتاج إسناد: ' + s.full_name); if (s.role !== 'salesperson' && s.branch_id !== r.branch_id && S.shifts.some(z => z.opened_by === id && z.status === 'open')) err(s.full_name + ' عنده كاشير مفتوح في فرعه الحالي، أقفله أولاً'); if (s.role !== 'salesperson') moveStaff(s, r.branch_id); S.register_staff.push({ register_id: rid, staff_id: id }); }); return ids.length;
  }
  function add_seller(v) {
    need('admin'); const r = v.register_id && S.registers.find(x => x.id === v.register_id), bid = r ? r.branch_id : v.branch_id; if (!(v.full_name || '').trim()) err('اكتب اسم الموظف'); if (!bid && v.role !== 'warehouse') err('اختر فرع الموظف'); const c = v.role === 'warehouse' ? 0 : +v.commission_rate || 0; if (c < 0 || c > 100) err('نسبة العمولة غير صحيحة');
    const s = { id: uid(), email: null, full_name: v.full_name.trim(), phone: v.phone || '', role: v.role || 'salesperson', branch_id: bid, commission_rate: c, active: true }; S.staff.push(s); if (r) S.register_staff.push({ register_id: r.id, staff_id: s.id }); return s;
  }
  function open_shift(branchId, register, opening, at, rid) {
    need('admin', 'branch_manager', 'cashier'); sameBranch(branchId);
    register = register || 'الكاشير 1';
    if (S.shifts.some(s => s.branch_id === branchId && s.register_name === register && s.status === 'open')) err('يوجد كاشير مفتوح على نفس الكاشير');
    if (+opening < 0) err('مبلغ الافتتاح غير صحيح');
    const s = { id: uid(), no: nextDoc('SH'), branch_id: branchId, register_id: rid || (S.registers.find(r => r.branch_id === branchId && r.name === register) || {}).id || null, register_name: register, opened_by: me.id, opened_at: at || new Date().toISOString(), opening_cash: r2(opening), status: 'open', closed_by: null, closed_at: null, expected_cash: null, counted_cash: null, cash_diff: null, totals: null, note: null };
    S.shifts.push(s); return s;
  }
  function shiftSummary(sh) {
    const sales = S.sales.filter(x => x.shift_id === sh.id);
    const pays = {}; let cashIn = 0, cashRefund = 0, invoices = 0, returns = 0, salesTotal = 0, returnsTotal = 0;
    sales.forEach(x => {
      const ps = S.sale_payments.filter(p => p.sale_id === x.id);
      if (x.kind === 'invoice') {
        invoices++; salesTotal += x.total;
        ps.forEach(p => { pays[p.method] = r2((pays[p.method] || 0) + p.amount); if (p.method === 'cash') cashIn += p.amount; });
        cashIn -= x.change_due || 0; if (pays.cash) pays.cash = r2(pays.cash - (x.change_due || 0));
      } else {
        returns++; returnsTotal += x.total;
        ps.forEach(p => { pays['refund_' + p.method] = r2((pays['refund_' + p.method] || 0) + p.amount); if (p.method === 'cash') cashRefund += p.amount; });
      }
    });
    const moves = S.cash_moves.filter(m => m.shift_id === sh.id);
    const deposits = r2(moves.filter(m => m.move_type === 'deposit').reduce((a, m) => a + m.amount, 0));
    const withdrawals = r2(moves.filter(m => m.move_type === 'withdrawal').reduce((a, m) => a + m.amount, 0));
    const expenses = r2(S.expenses.filter(e => e.shift_id === sh.id).reduce((a, e) => a + e.amount, 0));
    const expected = r2(sh.opening_cash + cashIn - cashRefund + deposits - withdrawals - expenses);
    return { invoices, returns, sales_total: r2(salesTotal), returns_total: r2(returnsTotal), payments: pays, cash_in: r2(cashIn), cash_refunds: r2(cashRefund), deposits, withdrawals, cash_expenses: expenses, expected_cash: expected };
  }
  function close_shift(shiftId, counted, note, at) {
    const sh = S.shifts.find(s => s.id === shiftId) || err('الوردية غير موجودة');
    need('admin', 'branch_manager', 'cashier'); sameBranch(sh.branch_id);
    if (sh.status !== 'open') err('الكاشير مقفل مسبقاً');
    if (me.role === 'cashier' && sh.opened_by !== me.id) err('الكاشير يقفل الكاشير اللي فتحه فقط');
    const t = shiftSummary(sh);
    Object.assign(sh, { status: 'closed', closed_by: me.id, closed_at: at || new Date().toISOString(), expected_cash: t.expected_cash, counted_cash: r2(counted), cash_diff: r2(counted - t.expected_cash), totals: t, note: note || null });
    if (sh.cash_diff < 0) journal(sh.closed_at, sh.branch_id, 'shift_close', sh.id, 'عجز كاشير ' + sh.no, [['5400', -sh.cash_diff, 0], ['1110', 0, -sh.cash_diff]]);
    if (sh.cash_diff > 0) journal(sh.closed_at, sh.branch_id, 'shift_close', sh.id, 'زيادة كاشير ' + sh.no, [['1110', sh.cash_diff, 0], ['5400', 0, sh.cash_diff]]);
    return sh;
  }
  function add_cash_move(shiftId, type, amount, reason, kind, receiver) {
    const sh = S.shifts.find(s => s.id === shiftId) || err('الوردية غير موجودة'); kind = kind || 'bank'; receiver = (receiver || '').trim() || null;
    if (type === 'withdrawal' && kind === 'handover') need('admin', 'branch_manager', 'cashier'); else need('admin', 'branch_manager'); sameBranch(sh.branch_id);
    if (sh.status !== 'open') err('الكاشير مقفل'); if (type === 'withdrawal' && kind !== 'bank' && !receiver) err('اكتب اسم المستلم'); if (!(+amount > 0)) err('المبلغ غير صحيح');
    if (type === 'withdrawal' && +amount > shiftSummary(sh).expected_cash) err('المبلغ أكبر من النقد الموجود في الدرج');
    const m = { id: uid(), shift_id: shiftId, at: new Date().toISOString(), move_type: type, amount: r2(amount), reason: reason || null, kind, receiver, created_by: me.id }; S.cash_moves.push(m); const acc = kind === 'handover' ? '1160' : kind === 'owner' ? '3200' : '1120';
    journal(m.at, sh.branch_id, 'cash_move', m.id, (type === 'withdrawal' ? 'سحب من الدرج ' : 'إيداع في الدرج ') + sh.no + (receiver ? ' - استلمه ' + receiver : '') + (reason ? ' - ' + reason : ''), type === 'withdrawal' ? [[acc, m.amount, 0], ['1110', 0, m.amount]] : [['1110', m.amount, 0], [acc, 0, m.amount]]); return m;
  }
  function post_sale(p, at) {
    need('admin', 'branch_manager', 'cashier'); sameBranch(p.branch_id);
    const sh = S.shifts.find(s => s.id === p.shift_id);
    if (!sh || sh.status !== 'open' || sh.branch_id !== p.branch_id) err('لا يوجد كاشير مفتوح لهذا الفرع، افتح الكاشير أولاً');
    if (!p.items || !p.items.length) err('الفاتورة فارغة');
    const wh = branchWh(p.branch_id); const br = branch(p.branch_id);
    regOk(sh.register_id); if (p.salesperson_id) { const sp = S.staff.find(x => x.id === p.salesperson_id); if (!sp || !sp.active || !sellsIn(sp, p.branch_id)) err('البائع غير تابع لهذا الفرع'); }
    const maxDisc = S.settings.cashier_max_discount_pct || 10;
    const need_qty = {};
    const items = p.items.map(it => {
      const pr = product(it.product_id); const qty = r3(it.qty);
      if (!(qty > 0)) err('الكمية غير صحيحة: ' + pr.name);
      if (pr.unit !== 'متر' && qty !== Math.round(qty)) err('الكمية لازم تكون عدد صحيح: ' + pr.name);
      const unit = it.unit_price == null ? pr.price : r2(it.unit_price);
      if (!(unit > 0)) err('السعر غير صحيح: ' + pr.name);
      const disc = r2(it.discount || 0); const line = r2(qty * unit - disc);
      if (line < 0) err('الخصم أكبر من قيمة السطر');
      const listTotal = r2(qty * pr.price);
      if (me.role === 'cashier' && listTotal - line > r2(listTotal * maxDisc / 100) + 0.001) err('خصم الكاشير لا يتجاوز ' + maxDisc + '%');
      const vat = r2(line * 15 / 115);
      need_qty[pr.id] = r3((need_qty[pr.id] || 0) + qty);
      return { id: uid(), product_id: pr.id, name: pr.name, qty, unit_price: unit, discount: Math.max(0, r2(listTotal - line)), net: r2(line - vat), vat, line_total: line, unit_cost: pr.cost };
    });
    if (!S.settings.allow_negative_stock) Object.entries(need_qty).forEach(([pid, q]) => { if (stockOf(wh.id, pid) < q) err('الكمية غير متوفرة: ' + product(pid).name + ' (المتوفر ' + stockOf(wh.id, pid) + ')'); });
    const total = r2(items.reduce((a, i) => a + i.line_total, 0)), vat = r2(items.reduce((a, i) => a + i.vat, 0));
    const pays = (p.payments || []).filter(x => +x.amount > 0).map(x => ({ id: uid(), method: x.method, amount: r2(x.amount), reference: x.reference || null }));
    pays.forEach(x => { if (!S.payment_methods.some(m => m.code === x.method && m.active)) err('طريقة دفع غير مفعّلة'); });
    const paid = r2(pays.reduce((a, x) => a + x.amount, 0)); const nonCash = r2(pays.filter(x => x.method !== 'cash').reduce((a, x) => a + x.amount, 0));
    if (paid < total) err('المبلغ المدفوع أقل من الإجمالي');
    if (nonCash > total) err('مبلغ الشبكة أكبر من الإجمالي، الباقي يرجع نقداً فقط');
    const change = r2(paid - total);
    const ctr = S.counters.inv[p.branch_id] || { icv: 0, hash: INITIAL_HASH };
    const icv = ctr.icv + 1; const no = br.code + '-' + String(icv).padStart(6, '0');
    const atIso = at || new Date().toISOString(); const atZ = isoZ(atIso);
    const hash = b64(sha256(no + '|' + total.toFixed(2) + '|' + atZ + '|' + ctr.hash));
    const cu = p.customer_id ? S.customers.find(x => x.id === p.customer_id && x.active) || err('العميل غير موجود، اختره مرة ثانية') : null;
    const sale = { id: uid(), uuid_zatca: uid(), no, kind: 'invoice', original_sale_id: null, branch_id: p.branch_id, warehouse_id: wh.id, shift_id: sh.id, cashier_id: me.id, salesperson_id: p.salesperson_id || null, note: p.note || null, customer_id: cu ? cu.id : null, buyer: cu && cu.kind === 'company' ? { name: cu.name, vat_number: cu.vat_number, cr_number: cu.cr_number, city: cu.city, district: cu.district, street: cu.street, building_no: cu.building_no, postal_code: cu.postal_code } : null, customer_name: cu ? cu.name : p.customer_name || null, customer_phone: cu ? cu.phone : p.customer_phone || null, at: atIso, subtotal: r2(total - vat), discount: r2(items.reduce((a, i) => a + i.discount, 0)), vat, total, paid, change_due: change, status: 'posted', icv, prev_hash: ctr.hash, hash, qr: tlvQR(S.settings.company_name, S.settings.vat_number, atZ, total.toFixed(2), vat.toFixed(2)), zatca_status: 'not_sent' };
    S.counters.inv[p.branch_id] = { icv, hash };
    S.sales.push(sale);
    items.forEach(i => { i.sale_id = sale.id; S.sale_items.push(i); move(atIso, wh.id, i.product_id, -i.qty, 'sale', 'sales', sale.id, i.unit_cost); });
    pays.forEach(x => { x.sale_id = sale.id; S.sale_payments.push(x); });
    const cogs = r2(items.reduce((a, i) => a + i.qty * i.unit_cost, 0));
    const lines = [];
    const byAcc = {}; pays.forEach(x => { byAcc[payAcc(x.method)] = r2((byAcc[payAcc(x.method)] || 0) + x.amount); });
    if (change) byAcc['1110'] = r2(byAcc['1110'] - change);
    Object.entries(byAcc).forEach(([a, v]) => lines.push([a, v, 0]));
    lines.push(['4100', 0, sale.subtotal], ['2200', 0, vat], ['5100', cogs, 0], ['1200', 0, cogs]);
    journal(atIso, p.branch_id, 'sale', sale.id, 'فاتورة مبيعات ' + no, lines);
    return sale;
  }
  const phone_ = v => String(v || '').replace(/[^\d+]/g, '').replace(/^(\+|00)?966(?=5)/, '0').replace(/^5(?=\d{8}$)/, '05') || null;
  function save_quote(p) {
    const b = branch(p.branch_id); if (!b) err('الفرع غير موجود'); if (!(p.items || []).length) err('أضف صنف واحد على الأقل'); if (!String(p.customer_name || '').trim() && !String(p.customer_phone || '').trim()) err('اكتب اسم العميل أو جواله');
    S.quotes = S.quotes || []; let t = 0, d = 0;
    const items = p.items.map(i => { const pr = S.products.find(x => x.id === i.product_id); if (!pr) err('صنف غير موجود'); const q = +i.qty, u = r2(i.unit_price != null ? +i.unit_price : +pr.price), ds = r2(+i.discount || 0), l = r2(q * u - ds); t += l; d += ds; return { product_id: pr.id, name: pr.name, unit: pr.unit, qty: q, unit_price: u, list_price: +pr.price, discount: ds, line_total: l }; });
    const n = S.quotes.filter(x => x.branch_id === b.id).length + 1, vat = r2(t * 15 / 115), now = new Date(), vu = new Date(now.getTime() + Math.min(90, Math.max(1, +p.valid_days || 7)) * 864e5);
    const q = { id: uid(), branch_id: b.id, no: b.code + '-Q' + String(n).padStart(5, '0'), at: now.toISOString(), created_by: me.id, salesperson_id: p.salesperson_id || null, customer_id: p.customer_id || null, customer_name: p.customer_name || null, customer_phone: p.customer_phone || null, items, subtotal: r2(t - vat), vat, total: r2(t), discount: r2(d), note: p.note || null, buyer: p.buyer || null, subject: p.subject || null, payment_terms: p.payment_terms || null, delivery: p.delivery || null, valid_until: vu.toISOString().slice(0, 10), status: 'open', sale_id: null, updated_at: now.toISOString() };
    S.quotes.push(q); return q;
  }
  function set_quote_status(id, st, sale) { const q = (S.quotes || []).find(x => x.id === id); if (!q) err('العرض غير موجود'); q.status = st; q.sale_id = st === 'sold' ? sale || null : null; q.updated_at = new Date().toISOString(); return q; }
  function import_customers(o) {
    need('admin', 'accountant'); const c = { added: 0, updated: 0, skipped: 0 };
    (o.rows || []).forEach(r => { let ph = String(r.phone || '').replace(/[^\d+]/g, '').replace(/^\+?966/, '0').replace(/^5/, '05'); if (!/^05\d{8}$/.test(ph)) { c.skipped++; return; }
      const x = S.customers.find(k => k.active && k.phone === ph && k.kind === 'person'); const ext = { zid: { orders: +r.orders || undefined, spent: +r.spent || undefined, last_order: r.last_order || undefined } };
      if (x) { if (x.name === x.phone) x.name = r.name || x.name; x.city = x.city || r.city || null; x.email = x.email || r.email || null; x.source = x.source || 'zid'; x.ext = Object.assign({}, x.ext, ext); c.updated++; }
      else { S.customers.push({ id: uid(), code: (S.customers.reduce((m, k) => Math.max(m, k.code || 0), 1000) + 1), kind: 'person', name: r.name || ph, phone: ph, city: r.city || null, email: r.email || null, source: 'zid', ext, note: 'من المتجر الإلكتروني (زد)', active: true, created_at: new Date().toISOString() }); c.added++; } });
    return c;
  }
  function save_customer(p) {
    need('admin', 'branch_manager', 'cashier'); const t = k => String(p[k] || '').trim() || null, co = p.kind === 'company'; const v = { kind: co ? 'company' : 'person', phone: phone_(p.phone), name: t('name') || phone_(p.phone), note: t('note') };
    ['vat_number', 'cr_number', 'city', 'district', 'street', 'building_no', 'postal_code'].forEach(k => { v[k] = co ? t(k) : null; }); if (!v.name) err('اكتب اسم العميل أو جواله'); if (v.phone && !/^\+?\d{9,15}$/.test(v.phone)) err('رقم الجوال غير صحيح'); if (co && !/^3\d{13}3$/.test(v.vat_number || '')) err('الرقم الضريبي 15 رقم، يبدأ وينتهي بـ 3');
    const d = v.phone && S.customers.find(x => x.active && x.phone === v.phone && x.kind === v.kind && x.id !== p.id); if (d) err('الجوال مسجل للعميل ' + d.name);
    if (p.id) return Object.assign(S.customers.find(x => x.id === p.id) || err('العميل غير موجود'), v); const c = Object.assign({ id: uid(), code: 1001 + S.customers.length, active: true, created_by: me.id, created_at: new Date().toISOString() }, v); S.customers.push(c); return c;
  }
  function delete_customer(id) { need('admin'); const c = S.customers.find(x => x.id === id) || err('العميل غير موجود'); if (S.sales.some(s => s.customer_id === id)) c.active = false; else S.customers = S.customers.filter(x => x !== c); return true; }
  function return_sale(saleId, reqItems, method, shiftId) {
    need('admin', 'branch_manager', 'cashier');
    const orig = S.sales.find(s => s.id === saleId && s.kind === 'invoice') || err('الفاتورة غير موجودة');
    sameBranch(orig.branch_id);
    const sh = shiftId ? S.shifts.find(s => s.id === shiftId) : S.shifts.filter(s => s.branch_id === orig.branch_id && s.status === 'open').slice(-1)[0];
    if (!sh || sh.status !== 'open' || sh.branch_id !== orig.branch_id) err('لازم يكون فيه كاشير مفتوح في الفرع لعمل المرتجع');
    const origItems = S.sale_items.filter(i => i.sale_id === orig.id);
    const returnedOf = id => r3(S.sale_items.filter(i => i.return_of_item_id === id).reduce((a, i) => a + i.qty, 0));
    let req = reqItems && reqItems.length ? reqItems : origItems.map(i => ({ sale_item_id: i.id, qty: r3(i.qty - returnedOf(i.id)) })).filter(x => x.qty > 0);
    const items = req.map(r => {
      const oi = origItems.find(i => i.id === r.sale_item_id || (!r.sale_item_id && i.product_id === r.product_id)) || err('الصنف غير موجود في الفاتورة');
      const left = r3(oi.qty - returnedOf(oi.id)); const qty = r3(r.qty);
      if (!(qty > 0) || qty > left) err('كمية المرتجع أكبر من المتبقي: ' + oi.name);
      const last = qty === left;
      const doneTotal = r2(S.sale_items.filter(i => i.return_of_item_id === oi.id).reduce((a, i) => a + i.line_total, 0));
      const doneVat = r2(S.sale_items.filter(i => i.return_of_item_id === oi.id).reduce((a, i) => a + i.vat, 0));
      const line = last ? r2(oi.line_total - doneTotal) : r2(oi.line_total * qty / oi.qty);
      const vat = last ? r2(oi.vat - doneVat) : r2(oi.vat * qty / oi.qty);
      return { id: uid(), product_id: oi.product_id, name: oi.name, qty, unit_price: oi.unit_price, discount: 0, net: r2(line - vat), vat, line_total: line, unit_cost: oi.unit_cost, return_of_item_id: oi.id };
    });
    const total = r2(items.reduce((a, i) => a + i.line_total, 0)), vat = r2(items.reduce((a, i) => a + i.vat, 0));
    method = method || 'cash';
    if (method === 'cash' && total > shiftSummary(sh).expected_cash) err('النقد في الدرج لا يكفي للاسترداد');
    const br = branch(orig.branch_id); const ctr = S.counters.inv[orig.branch_id];
    const icv = ctr.icv + 1; const no = br.code + '-' + String(icv).padStart(6, '0'); const atIso = new Date().toISOString(); const atZ = isoZ(atIso);
    const hash = b64(sha256(no + '|' + total.toFixed(2) + '|' + atZ + '|' + ctr.hash));
    const cn = { id: uid(), uuid_zatca: uid(), no, kind: 'credit_note', original_sale_id: orig.id, branch_id: orig.branch_id, warehouse_id: orig.warehouse_id, shift_id: sh.id, cashier_id: me.id, salesperson_id: orig.salesperson_id, customer_id: orig.customer_id || null, buyer: orig.buyer || null, customer_name: orig.customer_name, customer_phone: orig.customer_phone, at: atIso, subtotal: r2(total - vat), discount: 0, vat, total, paid: total, change_due: 0, status: 'posted', icv, prev_hash: ctr.hash, hash, qr: tlvQR(S.settings.company_name, S.settings.vat_number, atZ, total.toFixed(2), vat.toFixed(2)), zatca_status: 'not_sent' };
    S.counters.inv[orig.branch_id] = { icv, hash };
    S.sales.push(cn);
    items.forEach(i => { i.sale_id = cn.id; S.sale_items.push(i); move(atIso, cn.warehouse_id, i.product_id, i.qty, 'sale_return', 'sales', cn.id, i.unit_cost); });
    S.sale_payments.push({ id: uid(), sale_id: cn.id, method, amount: total, reference: null });
    const allBack = origItems.every(i => returnedOf(i.id) >= i.qty);
    orig.status = allBack ? 'returned' : 'partially_returned';
    const cogs = r2(items.reduce((a, i) => a + i.qty * i.unit_cost, 0));
    journal(atIso, orig.branch_id, 'credit_note', cn.id, 'إشعار دائن ' + no + ' عن ' + orig.no, [['4200', cn.subtotal, 0], ['2200', vat, 0], [payAcc(method), 0, total], ['1200', cogs, 0], ['5100', 0, cogs]]);
    return cn;
  }
  function add_expense(p, at) {
    need('admin', 'accountant', 'branch_manager', 'cashier');
    if (p.shift_id) { const sh = S.shifts.find(s => s.id === p.shift_id); if (!sh || sh.status !== 'open') err('الكاشير مقفل'); if (p.pay_method !== 'cash') err('المصروف من الدرج لازم يكون نقداً'); p.branch_id = sh.branch_id; if (+p.amount > shiftSummary(sh).expected_cash) err('النقد في الدرج لا يكفي'); }
    else if (me.role === 'cashier') err('الكاشير يسجل المصروف من الدرج فقط');
    if (p.branch_id) { if (!isGlobal()) sameBranch(p.branch_id); } else if (!isGlobal()) err('اختر الفرع');
    const cat = S.expense_categories.find(c => c.id === p.category_id) || err('اختر بند المصروف');
    const amount = r2(p.amount), vat = r2(p.vat || 0); if (!(amount > 0) || vat >= amount) err('المبلغ غير صحيح');
    const e = { id: uid(), no: nextDoc('EX'), branch_id: p.branch_id || null, shift_id: p.shift_id || null, category_id: cat.id, date: p.date || new Date().toISOString().slice(0, 10), amount, vat, pay_method: p.pay_method, note: p.note || null, created_by: me.id, at: at || new Date().toISOString() };
    S.expenses.push(e);
    journal(e.date, e.branch_id, 'expense', e.id, 'مصروف ' + cat.name + ' ' + e.no, [[cat.account_code, r2(amount - vat), 0], ['1300', vat, 0], [payAcc(e.pay_method), 0, amount]]);
    return e;
  }
  const total_ = pid => r3(Object.values(S.stock).reduce((a, w) => a + (w[pid] || 0), 0));
  function newBarcode() { for (; ;) { S.code_seq = (S.code_seq || 0) + 1; let v = '200' + String(S.code_seq).padStart(9, '0'); const s = [...v].reduce((a, c, i) => a + +c * (i % 2 ? 3 : 1), 0); v += (10 - s % 10) % 10; if (!S.products.some(p => p.barcode === v)) return v; } }
  const newSku = () => 'P-' + String(S.code_seq = (S.code_seq || 0) + 1).padStart(5, '0');
  function checkQty(p, q) { if (!(q > 0)) err('الكمية يجب أن تكون أكبر من صفر: ' + p.name); if (p.unit !== 'متر' && q % 1) err('الكمية يجب أن تكون عدداً صحيحاً للمنتج: ' + p.name); }
  function receive_purchase(p, at) {
    need('admin', 'accountant', 'warehouse', 'branch_manager'); if (me.role !== 'accountant') canWh(p.warehouse_id);
    if (p.client_ref) { const x = S.purchases.find(z => z.client_ref === p.client_ref); if (x) return x; }
    if (!p.items || !p.items.length) err('أضف أصناف الفاتورة'); const sn = p.supplier && (p.supplier.name || '').trim();
    let sup = p.supplier_id ? S.suppliers.find(s => s.id === p.supplier_id) : sn && S.suppliers.find(s => s.name === sn || (p.supplier.vat_number && s.vat_number === p.supplier.vat_number)); if (!sup && !sn) err('اختر المورد');
    if (sup && p.supplier_invoice_no && !p.allow_duplicate) { const x = S.purchases.find(z => z.supplier_id === sup.id && z.supplier_invoice_no === p.supplier_invoice_no && z.status !== 'void'); if (x) err('فاتورة المورد رقم ' + p.supplier_invoice_no + ' مسجلة من قبل في ' + x.no); }
    p.items.forEach(i => { const u = i.product_id ? product(i.product_id) : { name: i.new.name, unit: i.new.unit }; checkQty(u, r3(i.qty)); if (i.product_id && i.price && r2(i.price) !== r2(u.price) && me.role !== 'admin') err('غير مصرح: تغيير سعر البيع للمالك فقط'); if (!i.product_id && i.new.barcode && S.products.some(z => z.barcode === i.new.barcode)) err('الباركود ' + i.new.barcode + ' مستخدم لصنف ثاني'); });
    if (!sup) { sup = { id: uid(), name: sn, vat_number: p.supplier.vat_number || null, phone: p.supplier.phone || null, city: p.supplier.city || null, balance: 0 }; S.suppliers.push(sup); }
    const atIso = at || new Date().toISOString(); const po = { id: uid(), no: nextDoc('PO'), supplier_id: sup.id, warehouse_id: p.warehouse_id, supplier_invoice_no: p.supplier_invoice_no || null, date: p.date || atIso.slice(0, 10), pay_method: p.pay_method || 'credit', status: 'received', created_by: me.id, note: p.note || null, client_ref: p.client_ref, attachments: p.attachments || [], source: p.source || 'manual' };
    let subtotal = 0; S.product_aliases = S.product_aliases || [];
    p.items.forEach(i => {
      let pr = i.product_id ? product(i.product_id) : S.products.find(z => z.name === i.new.name && z.unit === i.new.unit); if (!pr) { pr = { id: uid(), sku: newSku(), barcode: i.new.barcode || newBarcode(), name: i.new.name, category: i.new.category, unit: i.new.unit, cost: 0, price: r2(i.price || 0), active: !!i.price }; S.products.push(pr); }
      const qty = r3(i.qty), line = i.line_total != null ? r2(i.line_total) : r2(qty * r2(i.unit_cost == null ? pr.cost : i.unit_cost)), cost = r2(line / qty), before = Math.max(0, total_(pr.id)); S.purchase_items.push({ id: uid(), purchase_id: po.id, product_id: pr.id, qty, unit_cost: cost, line_total: line });
      move(atIso, p.warehouse_id, pr.id, qty, 'purchase', 'purchases', po.id, cost, po.no); pr.cost = r2((before * pr.cost + line) / (before + qty)); pr.last_cost = cost; if (i.price) { if (!pr.price) pr.active = true; pr.price = r2(i.price); } subtotal = r2(subtotal + line);
      const al = (i.alias || '').trim().replace(/\s+/g, ' ').toLowerCase(); if (al.length > 1) { S.product_aliases = S.product_aliases.filter(z => z.name !== al); S.product_aliases.push({ name: al, product_id: pr.id }); }
    });
    const vat = p.vat == null ? r2(subtotal * 0.15) : r2(p.vat), total = r2(subtotal + vat), paid = po.pay_method === 'credit' ? 0 : (p.paid == null ? total : r2(p.paid)); Object.assign(po, { subtotal, vat, total, paid }); S.purchases.push(po); sup.balance = r2((sup.balance || 0) + total - paid);
    const wh = S.warehouses.find(w => w.id === p.warehouse_id); journal(po.date, wh.branch_id, 'purchase', po.id, 'فاتورة مشتريات ' + po.no + ' - ' + sup.name, [['1200', subtotal, 0], ['1300', vat, 0], [po.pay_method === 'cash' ? '1110' : '1120', 0, paid], ['2100', 0, r2(total - paid)]]); return po;
  }
  function void_purchase(id, reason) {
    need('admin', 'accountant'); const po = S.purchases.find(x => x.id === id) || err('الفاتورة غير موجودة'); if (po.status === 'void') err('الفاتورة ملغاة من قبل'); if (!(reason || '').trim()) err('اكتب سبب الإلغاء'); const its = S.purchase_items.filter(i => i.purchase_id === id);
    its.forEach(i => { if (stockOf(po.warehouse_id, i.product_id) < i.qty) err('ما يمكن الإلغاء: المتبقي من ' + product(i.product_id).name + ' أقل من كمية الفاتورة'); }); const now = new Date().toISOString();
    its.forEach(i => { const pr = product(i.product_id), all = total_(pr.id); move(now, po.warehouse_id, pr.id, -i.qty, 'purchase', 'purchases', id, i.unit_cost, 'إلغاء ' + po.no); if (all - i.qty > 0 && all * pr.cost - i.line_total > 0) pr.cost = r2((all * pr.cost - i.line_total) / (all - i.qty)); });
    const sup = S.suppliers.find(s => s.id === po.supplier_id); sup.balance = r2(sup.balance - (po.total - po.paid)); Object.assign(po, { status: 'void', void_reason: reason.trim(), voided_by: me.id });
    journal(now, (S.warehouses.find(w => w.id === po.warehouse_id) || {}).branch_id, 'purchase', id, 'إلغاء مشتريات ' + po.no, [['2100', r2(po.total - po.paid), 0], [po.pay_method === 'cash' ? '1110' : '1120', po.paid, 0], ['1200', 0, po.subtotal], ['1300', 0, po.vat]]); return po;
  }
  function save_product(v) {
    // مثل القاعدة: موظفو الفروع يضيفون صنفاً جديداً فقط، والكمية في مستودع فرعهم
    if (me && me.role !== 'admin') { need('branch_manager', 'cashier', 'salesperson'); if (v.id) err('غير مصرح: تعديل الأصناف للمالك فقط'); (v.opening || []).forEach(w => { const wh = S.warehouses.find(x => x.id === w.warehouse_id); if (+w.qty && (!wh || wh.branch_id !== me.branch_id)) err('غير مصرح: لا يمكنك العمل على المستودع ' + (wh ? wh.name : '')); }); if (!v.note) v.note = 'أضافه ' + me.full_name + ' من الكاشير'; }
    else need('admin');
    const x = v.id && product(v.id); if (!(v.name || '').trim()) err('اكتب اسم الصنف'); let bar = (v.barcode || '').trim() || null; if (bar === 'auto') bar = newBarcode(); const dup = bar && S.products.find(p => p.barcode === bar && p.id !== v.id); if (dup) err('الباركود ' + bar + ' مستخدم للصنف: ' + dup.name);
    const sku = (v.sku || '').trim() || (x && x.sku) || newSku(); if (S.products.some(p => p.sku === sku && p.id !== v.id)) err('الرمز ' + sku + ' مستخدم لصنف ثاني'); if (x && x.unit !== v.unit && S.stock_moves.some(m => m.product_id === x.id)) err('ما يمكن تغيير الوحدة بعد وجود حركة على الصنف. أضف صنفاً جديداً بالوحدة الصحيحة');
    const o = { sku, barcode: bar, name: v.name.trim(), category: v.category, unit: v.unit, cost: r2(v.cost || 0), price: r2(v.price || 0), active: v.active !== false, image_url: v.image_url || null, min_qty: v.min_qty === '' || v.min_qty == null ? null : +v.min_qty, note: v.note || null };
    ['model_id', 'model_name', 'color', 'color_hex', 'size'].forEach(k => { if (k in v) o[k] = (typeof v[k] === 'string' ? v[k].trim() : v[k]) || null; }); if (v.specs) o.specs = v.specs; if (v.images) o.images = v.images;
    if (x) {
      const was = x.cost; Object.assign(x, o); const by_ = {}; S.warehouses.forEach(w => { const q = stockOf(w.id, x.id); if (q) by_[w.branch_id || ''] = r3((by_[w.branch_id || ''] || 0) + q); });
      if (was !== x.cost) Object.entries(by_).forEach(([b, q]) => { const a = r2(r2(q * x.cost) - r2(q * was)), m = Math.abs(a); if (a) journal(new Date().toISOString(), b || null, 'manual', x.id, 'تعديل رأس مال ' + x.name, a > 0 ? [['1200', m, 0], ['3100', 0, m]] : [['3100', m, 0], ['1200', 0, m]]); });
      return x;
    }
    (v.opening || []).forEach(w => +w.qty && checkQty(o, +w.qty)); const p = Object.assign({ id: uid() }, o); S.products.push(p); const now = new Date().toISOString();
    (v.opening || []).filter(w => +w.qty > 0).forEach(w => { move(now, w.warehouse_id, p.id, +w.qty, 'opening', 'stock_moves', null, p.cost, 'رصيد افتتاحي'); const a = r2(w.qty * p.cost); if (a) journal(now, null, 'manual', null, 'رصيد افتتاحي ' + p.name, [['1200', a, 0], ['3100', 0, a]]); }); return p;
  }
  function delete_products(ids) { need('admin'); let d = 0, k = 0; (ids || []).forEach(id => { try { delete_product(id); d++; } catch (e) { k++; } }); return { deleted: d, kept: k }; }
  function delete_product(id) { need('admin'); if (S.stock_moves.some(m => m.product_id === id) || S.sale_items.some(m => m.product_id === id)) err('الصنف له حركة سابقة فما ينحذف. أخفه من الكاشير بدل الحذف'); S.products.splice(S.products.findIndex(p => p.id === id), 1); return true; }
  const full_ = (n, c, z) => [n, c, z].map(t => (t || '').trim()).filter(Boolean).join(' ');
  function save_model(v) {
    need('admin'); const name = (v.name || '').trim(); if (!name) err('اكتب اسم الصنف'); const L = v.variants || []; if (!L.length) err('أضف لوناً أو مقاساً واحداً على الأقل'); let mid = v.model_id || null;
    if (mid || L.length > 1 || L.some(x => x.color || x.size)) { const k = L.map(x => (x.color || '').trim() + '|' + (x.size || '').trim()); if (new Set(k).size !== k.length) err('فيه لون ومقاس مكرر'); mid = mid || uid(); }
    const ids = L.map(x => {
      const old = x.id && product(x.id); if (old && old.model_id && old.model_id !== mid) err('الصنف ' + old.name + ' تابع لصنف ثاني'); const { delta, ...r } = x;
      const p = save_product(Object.assign(r, { name: full_(name, x.color, x.size), category: v.category, unit: v.unit, note: v.note, min_qty: v.min_qty, specs: v.specs || {}, images: v.images || [], image_url: mid ? x.image_url : (v.images || [])[0], model_id: mid, model_name: mid ? name : null }));
      if (old) (delta || []).forEach(d => +d.qty && change_stock(d.warehouse_id, p.id, +d.qty, 'تعديل من بطاقة الصنف')); return p.id;
    });
    if (mid) S.products.filter(p => p.model_id === mid && !ids.includes(p.id)).forEach(p => Object.assign(p, { model_name: name, name: full_(name, p.color, p.size), category: v.category, note: v.note || null, specs: v.specs || {}, images: v.images || [] }));
    return { model_id: mid, ids };
  }
  function change_stock_many(rows, note) { let n = 0; rows.forEach(r => { if (+r.qty) { change_stock(r.warehouse_id, r.product_id, +r.qty, note); n++; } }); return n; }
  function set_products_order(gs) {
    need('admin'); let c = 0; (gs || []).forEach((ids, i) => ids.forEach(id => { const p = S.products.find(x => x.id === id); if (p) { p.sort_order = (i + 1) * 10; c++; } })); save(); return c;
  }
  function rename_category(o, n) {
    need('admin'); n = String(n || '').trim(); if (!n) err('اكتب اسم الفئة'); let c = 0;
    S.products.forEach(p => { if (p.category === o) { p.category = n; p.updated_at = new Date().toISOString(); c++; } }); save(); return c;
  }
  function bulk_products(ids, act, val, rnd) {
    need('admin'); const l = S.products.filter(p => ids.includes(p.id)); let n = 0;
    if (/^price_/.test(act)) l.forEach(p => { if (!(p.price > 0) && act !== 'price_set') return; let x = act === 'price_pct' ? p.price * (1 + val / 100) : act === 'price_add' ? p.price + +val : +val; if (rnd > 0) x = Math.round(x / rnd) * rnd; p.price = r2(Math.max(0, x)); n++; if (p.active && !p.price) err('السعر الجديد لازم يكون أكبر من صفر'); });
    else if (act === 'category') { const m = new Set(l.map(p => p.model_id).filter(Boolean)); S.products.forEach(p => { if (ids.includes(p.id) || m.has(p.model_id)) { p.category = val; n++; } }); }
    else if (act === 'active') l.forEach(p => { const on = val === 'true'; if (!on || p.price > 0) { p.active = on; n++; } }); else if (act === 'min_qty') l.forEach(p => { p.min_qty = val === '' ? null : +val; n++; }); return n;
  }
  function import_products(rows, wid, upd) {
    need('admin'); const c = { created: 0, updated: 0, skipped: 0 };
    rows.forEach(r => { try {
      const x = (r.barcode && S.products.find(p => p.barcode === r.barcode)) || (r.sku && S.products.find(p => p.sku === r.sku)); if (!x && S.products.some(p => (p.alt_barcodes || []).some(b => b === r.barcode || b === r.sku))) { c.skipped++; return; }
      if (x) { if (!upd) { c.skipped++; return; } const o = {}; if (!x.model_id) { if (r.name) o.name = r.name; if (r.category) o.category = r.category; } ['barcode', 'cost', 'price'].forEach(k => { if (r[k] != null && r[k] !== '') o[k] = r[k]; }); save_product(Object.assign({}, x, o)); c.updated++; }
      else { save_product(Object.assign({}, r, { category: r.category || 'أقمشة', barcode: r.barcode || 'auto', active: +r.price > 0, opening: +r.qty > 0 ? [{ warehouse_id: wid, qty: +r.qty }] : [] })); c.created++; }
    } catch (e) { err('السطر ' + r.row + ': ' + (e.userMessage || e.message)); } }); return c;
  }
  function change_stock(wid, pid, d, note) { const h = stockOf(wid, pid); if (h + +d < 0) err('الرصيد الحالي ' + h + ' فقط'); return adjust_stock(wid, pid, r3(h + +d), note); }
  // نسخة التجربة: فاتورة مثال ثابتة تمر على نفس شاشة المراجعة
  function scan_invoice() {
    const a = S.products.find(p => p.unit === 'متر'), q = 20, c = r2(a.cost + 1), t = r2(q * c); const it = (name, unit, qty, unit_price, x) => Object.assign({ name, code: null, unit, qty, unit_price, discount: null, line_total: r2(qty * unit_price), match: null, unclear: false }, x); const items = [it(a.name, 'متر', q, c), it('جلال صلاة كريب كحلي', 'طقم', 12, 62, {}), it('سجادة جيب سفر', 'قطعة', 30, 14.5, { unclear: true })]; const sub = r2(items.reduce((z, i) => z + i.line_total, 0)), vat = r2(sub * 0.15);
    return { is_invoice: true, supplier: { name: 'مؤسسة نسيج الرياض (مثال)', vat_number: '310000000000003', phone: '0500000000', city: 'الرياض' }, invoice_no: 'INV-' + (2000 + S.purchases.length), date: new Date().toISOString().slice(0, 10), prices_include_vat: false, items, subtotal: sub, discount: null, vat, total: r2(sub + vat), warnings: ['هذه فاتورة مثال في نسخة التجربة، وليست قراءة لصورتك'] };
  }
  function send_transfer(p, at) {
    need('admin', 'warehouse', 'branch_manager'); canWh(p.from_warehouse_id);
    if (p.from_warehouse_id === p.to_warehouse_id) err('اختر مستودعين مختلفين');
    if (!p.items || !p.items.length) err('أضف الأصناف');
    p.items.forEach(i => { if (!(+i.qty > 0)) err('الكمية غير صحيحة'); if (!S.settings.allow_negative_stock && stockOf(p.from_warehouse_id, i.product_id) < +i.qty) err('الكمية غير متوفرة: ' + product(i.product_id).name); });
    const atIso = at || new Date().toISOString();
    const t = { id: uid(), no: nextDoc('TR'), from_warehouse_id: p.from_warehouse_id, to_warehouse_id: p.to_warehouse_id, status: 'sent', sent_at: atIso, sent_by: me.id, received_at: null, received_by: null, note: p.note || null };
    S.transfers.push(t);
    p.items.forEach(i => { S.transfer_items.push({ id: uid(), transfer_id: t.id, product_id: i.product_id, qty: r3(i.qty) }); move(atIso, t.from_warehouse_id, i.product_id, -r3(i.qty), 'transfer_out', 'transfers', t.id, product(i.product_id).cost); });
    return t;
  }
  function receive_transfer(id, at) {
    const t = S.transfers.find(x => x.id === id) || err('التحويل غير موجود');
    need('admin', 'warehouse', 'branch_manager'); canWh(t.to_warehouse_id);
    if (t.status !== 'sent') err('التحويل مستلم مسبقاً');
    const atIso = at || new Date().toISOString();
    S.transfer_items.filter(i => i.transfer_id === t.id).forEach(i => move(atIso, t.to_warehouse_id, i.product_id, i.qty, 'transfer_in', 'transfers', t.id, product(i.product_id).cost));
    Object.assign(t, { status: 'received', received_at: atIso, received_by: me.id });
    return t;
  }
  function adjust_stock(wid, pid, counted, note) {
    need('admin', 'warehouse', 'branch_manager'); const w = canWh(wid); const pr = product(pid);
    const diff = r3(+counted - stockOf(wid, pid)); if (!diff) return { warehouse_id: wid, product_id: pid, qty: stockOf(wid, pid) };
    const at = new Date().toISOString(); move(at, wid, pid, diff, 'adjust', 'stock', null, pr.cost, note || 'جرد');
    const val = r2(Math.abs(diff) * pr.cost);
    if (val) journal(at, w.branch_id, 'manual', null, 'تسوية جرد ' + pr.name + ' (' + w.name + ')', diff < 0 ? [['5100', val, 0], ['1200', 0, val]] : [['1200', val, 0], ['5100', 0, val]]);
    return { warehouse_id: wid, product_id: pid, qty: stockOf(wid, pid) };
  }
  // إدارة (المالك فقط)
  function save_row(table, row) {
    need('admin');
    const list = S[table]; if (!list) err('جدول غير معروف');
    if (row.id) { const x = list.find(r => r.id === row.id); if (x) { if (table === 'staff' && 'branch_id' in row) moveStaff(x, row.branch_id); Object.assign(x, row); return x; } }
    const n = Object.assign({ active: true }, row, { id: uid() }); list.push(n); if (table === 'branches') save_register({ branch_id: n.id, name: 'الكاشير 1' }); return n;
  }
  function save_method(code, v) { need('admin'); Object.assign(S.payment_methods.find(x => x.code === code) || err('طريقة الدفع غير موجودة'), v); return true; }
  function pay_supplier(p) {
    need('admin', 'accountant'); const s = S.suppliers.find(x => x.id === p.supplier_id) || err('المورد غير موجود'); const a = r2(p.amount);
    if (!(a > 0)) err('المبلغ يجب أن يكون أكبر من صفر'); if (a > r2(s.balance || 0)) err('المبلغ أكبر من المستحق للمورد (' + r2(s.balance || 0).toFixed(2) + ')');
    const x = { id: uid(), no: nextDoc('SP'), supplier_id: s.id, date: p.date || new Date().toISOString().slice(0, 10), amount: a, pay_method: p.pay_method || 'bank', reference: p.reference || null, note: p.note || null, created_by: me.id };
    S.supplier_payments.push(x); s.balance = r2(s.balance - a); journal(x.date, null, 'supplier_payment', x.id, 'سداد مورد ' + x.no + ' - ' + s.name, [['2100', a, 0], [x.pay_method === 'bank' ? '1120' : '1110', 0, a]]); return x;
  }
  function save_settings(v) { need('admin'); Object.assign(S.settings, v); return S.settings; }

  // ---------- البيانات الأولية + سجل تجريبي لآخر أسبوعين ----------
  function fresh() {
    const sd = JSON.parse(JSON.stringify(window.SEED));
    const st = { settings: sd.settings, branches: sd.branches, warehouses: sd.warehouses, products: sd.products, suppliers: sd.suppliers.map(s => Object.assign({ balance: 0 }, s)), accounts: sd.accounts, expense_categories: sd.expense_categories, payment_methods: sd.payment_methods, supplier_payments: [], product_aliases: [], code_seq: 0, customers: [], quotes: [], reservations: [], transfer_requests: [], stock: {}, staff: [], registers: [], register_staff: [], shifts: [], cash_moves: [], expenses: [], sales: [], sale_items: [], sale_payments: [], purchases: [], purchase_items: [], transfers: [], transfer_items: [], stock_moves: [], journal_entries: [], journal_lines: [], counters: { doc: {}, inv: {} } };
    // أصناف التجربة بألوانها ومواصفاتها
    const G = (id, name, specs, l) => l.forEach(([sku, color, hex, size]) => { const p = st.products.find(x => x.sku === sku); if (p) Object.assign(p, { model_id: id, model_name: name, color, color_hex: hex, size: size || null, specs, name: full_(name, color, size) }); });
    const more = (from, sku, i, qx) => { const a = st.products.find(x => x.sku === from), p = Object.assign({}, a, { id: 'demo-' + sku, sku, barcode: '62812340009' + String(i).padStart(2, '0') }); st.products.push(p); sd.stock.filter(x => x.product_id === a.id).forEach(x => sd.stock.push({ warehouse_id: x.warehouse_id, product_id: p.id, qty: Math.round(x.qty * qx) })); };
    [['B', 0.7], ['C', 0.35], ['D', 1.2], ['E', 0.1]].forEach(([k, q], i) => more('FAB-007', 'FAB-007-' + k, i, q)); [['B', 0.8], ['C', 0.5]].forEach(([k, q], i) => more('RUG-001', 'RUG-001-' + k, 10 + i, q));
    G('demo-m1', 'كريب ملكي اندنوسي', { material: 'كريب بوليستر', width: '150', weight: 'وسط', origin: 'اندونيسيا', roll: '50' }, [['FAB-007', 'أسود', '#1f1d1c'], ['FAB-007-B', 'كحلي', '#27344f'], ['FAB-007-C', 'عنابي', '#6d2230'], ['FAB-007-D', 'بيج', '#d9c6a6'], ['FAB-007-E', 'زيتي', '#5d6140']]);
    G('demo-m2', 'جلال صلاة مربع', { material: 'كريب', cut: 'مربع', pieces: 'قطعتين' }, [['PRS-001', 'عنابي', '#6d2230'], ['PRS-002', 'زيتي', '#5d6140'], ['PRS-003', 'بيج', '#d9c6a6']]);
    G('demo-m3', 'سجادة صلاة مخمل', { material: 'مخمل', back: 'مانع انزلاق', origin: 'تركيا' }, [['RUG-001', 'أخضر', '#3f6650', '70×110'], ['RUG-001-B', 'كحلي', '#27344f', '70×110'], ['RUG-001-C', 'كحلي', '#27344f', '80×120']]);
    const bcode = by(st.branches, 'code');
    st.staff = STAFF.map(([email, name, role, bc, rate], i) => ({ id: 'staff-' + (i + 1), email, full_name: name, phone: '05000001' + String(i).padStart(2, '0'), role, branch_id: bc ? bcode[bc].id : null, commission_rate: rate, active: true }));
    S = st; me = st.staff[0];
    S.branches.forEach(b => { const r = save_register({ branch_id: b.id, name: 'الكاشير 1' }); set_register_staff(r.id, S.staff.filter(s => s.branch_id === b.id && ['branch_manager', 'cashier', 'salesperson'].includes(s.role)).map(s => s.id)); });
    [['SLM1', 'نورة', 2], ['SLM1', 'هند', 2], ['NSM', 'سارة', 3]].forEach(([c, n, r]) => add_seller({ full_name: n + ' (عينة)', commission_rate: r, register_id: S.registers.find(x => x.branch_id === bcode[c].id).id })); save_register({ branch_id: bcode.NSM.id, name: 'الكاشير 2' });
    // رصيد افتتاحي
    const start = new Date(); start.setDate(start.getDate() - 15); start.setHours(6, 0, 0, 0);
    let opening = 0;
    sd.stock.forEach(x => { if (+x.qty) { move(start.toISOString(), x.warehouse_id, x.product_id, +x.qty, 'opening', 'seed', null, product(x.product_id).cost); opening += +x.qty * product(x.product_id).cost; } });
    journal(start.toISOString(), null, 'manual', null, 'رصيد المخزون الافتتاحي', [['1200', r2(opening), 0], ['3100', 0, r2(opening)]]);
    history();
    me = null;
    return S;
  }
  function history() {
    let seed = 20261219; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const pick = a => a[Math.floor(rnd() * a.length)];
    const products = S.products.filter(p => p.active);
    const owner = S.staff[0];
    const main = S.warehouses.find(w => !w.branch_id);
    // تحويل من الرئيسي لكل فرع
    me = S.staff.find(s => s.role === 'warehouse');
    const d0 = new Date(); d0.setDate(d0.getDate() - 10); d0.setHours(8, 0, 0, 0);
    S.branches.forEach(b => {
      const t = send_transfer({ from_warehouse_id: main.id, to_warehouse_id: branchWh(b.id).id, items: products.filter(p => stockOf(main.id, p.id) >= (p.unit === 'متر' ? 50 : 10) * 7).slice(0, 6).map(p => ({ product_id: p.id, qty: p.unit === 'متر' ? 50 : 10 })), note: 'تزويد أسبوعي' }, d0.toISOString());
      me = owner; receive_transfer(t.id, new Date(d0.getTime() + 3 * 3600e3).toISOString()); me = S.staff.find(s => s.role === 'warehouse');
    });
    me = owner;
    receive_purchase({ supplier_id: S.suppliers[0].id, warehouse_id: main.id, supplier_invoice_no: 'INV-88214', pay_method: 'credit', items: products.filter(p => p.category === 'أطقم صلاة').map(p => ({ product_id: p.id, qty: 40, unit_cost: p.cost })) }, d0.toISOString());
    receive_purchase({ supplier_id: S.suppliers[1].id, warehouse_id: main.id, supplier_invoice_no: 'F-1207', pay_method: 'bank', items: products.filter(p => p.category === 'أقمشة').slice(0, 4).map(p => ({ product_id: p.id, qty: 200, unit_cost: p.cost })) }, new Date(d0.getTime() + 86400e3).toISOString());
    const weight = { SLM1: 1.2, SLM2: 0.8, NSM: 1.4, NRJ: 0.9, QSM: 0.7 };
    for (let day = 8; day >= 0; day--) {
      S.branches.forEach(b => {
        const mgr = S.staff.find(s => s.role === 'branch_manager' && s.branch_id === b.id);
        const sp = S.staff.find(s => s.role === 'salesperson' && s.branch_id === b.id);
        const cashier = S.staff.find(s => s.role === 'cashier' && s.branch_id === b.id) || mgr;
        const d = new Date(); d.setDate(d.getDate() - day); d.setHours(10, 0, 0, 0);
        if (day === 0 && new Date().getHours() < 10) d.setHours(Math.max(0, new Date().getHours() - 1));
        me = cashier; const sh = open_shift(b.id, 'الكاشير 1', 500, d.toISOString());
        const n = Math.round((6 + rnd() * 10) * weight[b.code]);
        const wh = branchWh(b.id);
        for (let k = 0; k < n; k++) {
          const t = new Date(d.getTime() + (k + 1) * (day === 0 ? 8 : 40) * 60e3 * (0.6 + rnd() * 0.8));
          if (t > new Date()) break;
          const lines = []; const cnt = 1 + Math.floor(rnd() * 3);
          for (let j = 0; j < cnt; j++) { const p = pick(products); const q = p.unit === 'متر' ? [1.5, 2, 2.5, 3, 4, 5][Math.floor(rnd() * 6)] : 1 + Math.floor(rnd() * 2); if (stockOf(wh.id, p.id) >= q && !lines.some(l => l.product_id === p.id)) lines.push({ product_id: p.id, qty: q }); }
          if (!lines.length) continue;
          const total = r2(lines.reduce((a, l) => a + l.qty * product(l.product_id).price, 0));
          const r = rnd(); const pays = r < 0.35 ? [{ method: 'cash', amount: Math.ceil(total / 10) * 10 }] : r < 0.8 ? [{ method: 'mada', amount: total }] : r < 0.93 ? [{ method: 'visa', amount: total }] : [{ method: 'cash', amount: 50 }, { method: 'mada', amount: r2(total - 50) }];
          if (pays[1] && pays[1].amount <= 0) { pays.splice(1, 1); pays[0].amount = Math.ceil(total / 10) * 10; }
          try { post_sale({ branch_id: b.id, shift_id: sh.id, salesperson_id: rnd() < 0.7 ? sp.id : null, items: lines, payments: pays }, t.toISOString()); } catch (e) { /* تجاهل */ }
        }
        if (day > 0) {
          me = mgr;
          if (rnd() < 0.3) add_expense({ shift_id: sh.id, category_id: S.expense_categories.find(c => c.name === 'ضيافة').id, amount: 25 + Math.round(rnd() * 40), pay_method: 'cash', note: 'ماء وقهوة' }, d.toISOString());
          const sum = shiftSummary(sh);
          if (sum.expected_cash > 1500) add_cash_move(sh.id, 'withdrawal', Math.floor((sum.expected_cash - 500) / 100) * 100, 'إيداع البنك');
          me = cashier;
          const exp = shiftSummary(sh).expected_cash; const diff = rnd() < 0.8 ? 0 : (rnd() < 0.5 ? -10 : 5);
          close_shift(sh.id, r2(exp + diff), diff ? 'فرق عد' : null, new Date(d.getTime() + 11 * 3600e3).toISOString());
        }
      });
    }
    me = owner;
    const firstDay = new Date(); firstDay.setDate(1);
    S.branches.forEach(b => add_expense({ branch_id: b.id, category_id: S.expense_categories.find(c => c.name === 'كهرباء').id, amount: 800 + Math.round(rnd() * 600), vat: 0, pay_method: 'bank', date: firstDay.toISOString().slice(0, 10), note: 'فاتورة كهرباء' }));
  }

  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* مساحة */ } }
  function load() {
    try { const x = localStorage.getItem(KEY); if (x) { S = JSON.parse(x); plusSeed(S); S.customers = S.customers || []; S.quotes = S.quotes || []; return S; } } catch (e) { /* */ }
    fresh(); plusSeed(S); save(); return S;
  }
  const plusSeed = o => { (o.registers || []).forEach((r, i) => { r.qr_code = r.qr_code || ('de' + i).padEnd(16, '0'); }); if (!o.payment_methods.some(m => m.code === 'credit')) { o.payment_methods.push({ code: 'credit', name: 'رصيد العميل', kind: 'deposit', account_code: '2410', active: true, sort: 98 }); o.accounts.push({ code: '2410', name: 'أرصدة العملاء', type: 'liability', parent_code: '2000' }, { code: '5309', name: 'مكافآت نقاط الولاء', type: 'expense', parent_code: '5300' }); } };
  function reset() { try { localStorage.removeItem(KEY); } catch (e) { /* */ } fresh(); plusSeed(S); save(); return S; }


  // ---------- نسخة التجربة: الانتظار، البواقي، العمليات الغريبة، المحفظة ----------
  const L_ = k => S[k] = S[k] || [], now_ = () => new Date().toISOString(), nm_ = id => (S.staff.find(x => x.id === id) || {}).full_name, mineB = b => isGlobal() || me.branch_id === b;
  const my_waitlist = () => L_('waitlist').filter(w => mineB(w.branch_id)).map(w => Object.assign({}, w, { by: nm_(w.created_by) })).reverse();
  function waitlist_add(p) { const ph = phone_(p.phone); if (!ph) err('اكتب جوال العميل عشان نبلغه'); const w = p.product_id ? product(p.product_id).name : String(p.wanted || '').trim(); if (!w) err('اكتب وش يبي العميل'); if (L_('waitlist').some(x => x.branch_id === p.branch_id && x.phone === ph && x.wanted === w && x.status === 'open')) err('مسجل من قبل بنفس الجوال والصنف'); const c = S.customers.find(x => x.active && x.phone === ph); const x = { id: uid(), branch_id: p.branch_id, product_id: p.product_id || null, wanted: w, qty: p.qty || null, stock_at: p.stock_at || 0, customer_id: c ? c.id : null, customer_name: String(p.name || '').trim() || null, phone: ph, note: String(p.note || '').trim() || null, status: 'open', created_by: me.id, created_at: now_() }; S.waitlist.push(x); return x.id; }
  function waitlist_set(id, s) { const w = L_('waitlist').find(x => x.id === id) || err('الطلب غير موجود'); w.status = s; if (s === 'told') w.told_at = now_(); w.closed_at = s === 'done' || s === 'cancelled' ? now_() : null; }
  const my_remnants = () => L_('remnants').filter(r => mineB(r.branch_id) && r.status !== 'removed').map(r => Object.assign({}, r, { by: nm_(r.created_by) })).reverse();
  function remnant_add(p) { const pr = product(p.product_id), q = r3(p.qty), v = r2(p.price); if (pr.unit !== 'متر') err('البواقي للأقمشة اللي تنباع بالمتر'); if (!(q > 0) || !(v > 0)) err('اكتب الطول والسعر'); if (v > r2(q * pr.price)) err('سعر القطعة أعلى من سعرها العادي (' + r2(q * pr.price) + ')'); const r = { id: uid(), branch_id: p.branch_id, product_id: pr.id, qty: q, price: v, note: String(p.note || '').trim() || null, status: 'open', created_by: me.id, created_at: now_() }; L_('remnants').push(r); return r.id; }
  function remnant_remove(id) { const r = L_('remnants').find(x => x.id === id && x.status === 'open') || err('القطعة مو موجودة'); r.status = 'removed'; }
  function post_sale_remnants(p) { const R = p.remnants.map(id => L_('remnants').find(r => r.id === id && r.status === 'open') || err('فيه قطعة بواقي انباعت من قبل، احذفها من الفاتورة')); const s = sale_(p); R.forEach(r => Object.assign(r, { status: 'sold', sale_id: s.id, sale_no: s.no, closed_at: now_() })); return s; }
  const bal_ = (c, k) => r2(L_('wallet').filter(w => w.customer_id === c && w.kind === k).reduce((a, w) => a + w.amount, 0)), loy = () => Object.assign({ on: false, per: 1, val: 3, min: 500 }, (S.settings.options || {}).loyalty);
  const wadd = (c, kind, amount, reason, sale) => L_('wallet').push({ customer_id: c, kind, amount, reason, sale_id: sale ? sale.id : null, no: sale ? sale.no : null, branch: (branch(sale ? sale.branch_id : me.branch_id) || {}).name, at: now_() });
  function sale_(p) { const x = (p.payments || []).filter(y => y.method === 'credit').reduce((a, y) => a + +y.amount, 0); if (x && !p.customer_id) err('الرصيد يحتاج عميل مسجل بجواله'); if (x > bal_(p.customer_id, 'credit')) err('رصيد العميل ما يكفي'); const s = post_sale(p), l = loy(); if (x) wadd(s.customer_id, 'credit', -x, 'spend', s); if (l.on && s.customer_id && Math.floor(s.total * l.per)) wadd(s.customer_id, 'points', Math.floor(s.total * l.per), 'earn', s); return s; }
  function ret_(id, items, m, sh, cust) { const o = S.sales.find(s => s.id === id), c = (o || {}).customer_id || cust; if (m === 'credit' && !c) err('الرصيد يحتاج عميل مسجل بجواله'); const cn = return_sale(id, items, m, sh); if (m === 'credit') wadd(c, 'credit', cn.total, 'refund', cn); const e = L_('wallet').filter(w => w.sale_id === id && w.kind === 'points'), g = e.filter(w => w.reason === 'earn').reduce((a, w) => a + w.amount, 0); if (g) { const back = S.sales.filter(s => s.original_sale_id === id).reduce((a, s) => a + s.total, 0), d = Math.floor(g * Math.max(0, 1 - back / o.total)) - e.reduce((a, w) => a + w.amount, 0); if (d < 0) wadd(c, 'points', d, 'earn_back', o); } return cn; }
  const return_to_credit = (id, items, sh, c) => ret_(id, items, 'credit', sh, c);
  const customer_wallet_of = c => ({ credit: bal_(c, 'credit'), points: bal_(c, 'points'), cfg: loy(), log: L_('wallet').filter(w => w.customer_id === c).slice(-12).reverse() });
  function points_convert(c, p) { const l = loy(); if (!l.on) err('نقاط الولاء موقفة'); if (p < l.min || p % 100) err('أقل تحويل ' + l.min + ' نقطة، وبالمئات'); if (p > bal_(c, 'points')) err('نقاط العميل ما تكفي'); const v = r2(p / 100 * l.val); wadd(c, 'points', -p, 'convert'); wadd(c, 'credit', v, 'convert'); journal(now_(), me.branch_id, 'loyalty', uid(), 'تحويل نقاط ولاء', [['5309', v, 0], ['2410', 0, v]]); return customer_wallet_of(c); }
  function wallet_summary() { need('admin', 'accountant'); const ids = [...new Set(L_('wallet').map(w => w.customer_id))], rows = ids.map(id => { const c = S.customers.find(x => x.id === id) || {}, W = S.wallet.filter(w => w.customer_id === id); return { customer_id: id, name: c.name, phone: c.phone, credit: bal_(id, 'credit'), points: bal_(id, 'points'), at: W[W.length - 1].at }; }), sum = k => r2(rows.reduce((a, r) => a + r[k], 0)); return { cfg: loy(), credit: sum('credit'), points: sum('points'), people: ids.length, earned: S.wallet.filter(w => w.kind === 'points' && /^earn/.test(w.reason)).reduce((a, w) => a + w.amount, 0), converted: S.wallet.filter(w => w.kind === 'credit' && w.reason === 'convert').reduce((a, w) => a + w.amount, 0), rows: rows.sort((a, b) => b.credit - a.credit) }; }
  function loyalty_set(p) { need('admin'); if (!(p.per > 0) || !(p.val > 0) || p.min < 100 || p.min % 100) err('في قيمة غير صحيحة. أقل نقاط للتحويل يكون بالمئات'); S.settings.options = Object.assign({}, S.settings.options, { loyalty: p }); }
  const oddC = () => Object.assign({ pct: 40, min: 50, ret: 300, cash: 20 }, (S.settings.options || {}).odd);
  function odd_ops() {
    need('admin', 'accountant'); const c = oddC(), R = [], add = (kind, id, o, x) => { const k = kind + ':' + id, z = (S.odd_seen || {})[k]; R.push(Object.assign({ k, kind, at: o.at || o.closed_at, branch_id: o.branch_id, branch: branch(o.branch_id).name, no: o.no, sale_id: o.kind ? o.id : null, seen: z ? z.at : null, seen_by: z ? z.by : null }, x)); };
    S.sales.forEach(s => { const by = nm_(s.salesperson_id || s.cashier_id); if (s.kind === 'invoice') { if (L_('remnants').some(r => r.sale_id === s.id)) return; if (s.discount >= c.min && s.discount >= (s.total + s.discount) * c.pct / 100) add('disc', s.id, s, { who: by, amount: s.discount, x: Math.round(s.discount / (s.total + s.discount) * 100), y: s.total }); }
      else { const o = S.sales.find(x => x.id === s.original_sale_id), cash = id => S.sale_payments.some(p => p.sale_id === id && p.method === 'cash'); if (cash(s.id) && !cash(o.id)) add('swap', s.id, s, { who: nm_(s.cashier_id), amount: s.total, t: o.no }); if (s.total >= c.ret) add('ret', s.id, s, { who: nm_(s.cashier_id), amount: s.total, t: o.no }); } });
    S.shifts.filter(h => h.status === 'closed' && Math.abs(h.cash_diff) >= c.cash).forEach(h => add('cash', h.id, { at: h.closed_at, branch_id: h.branch_id, no: h.no }, { who: nm_(h.closed_by), amount: h.cash_diff })); return { cfg: c, rows: R.sort((a, b) => b.at < a.at ? -1 : 1) };
  }
  function odd_ack(ks) { S.odd_seen = S.odd_seen || {}; ks.forEach(k => { S.odd_seen[k] = { at: now_(), by: me.full_name }; }); }
  function odd_set(p) { need('admin'); S.settings.options = Object.assign({}, S.settings.options, { odd: p }); }
  // مبيعات الواتساب (نسخة التجربة)
  const waOff = o => o.status === 'returned' || o.status === 'cancelled', waBoss = () => ['admin', 'accountant'].includes(me.role);
  function waSeed() { if (S.wa_orders) return; S.wa_orders = []; const sp = S.staff.filter(x => x.role === 'salesperson').slice(0, 3), N = ['ام محمد', 'عليا', 'ام علي', 'احمد صالح', 'نورة', 'ام فهد', 'سارة', 'ابو مهند'], P = ['مخمل استرتش', 'قطن', 'مخمل شيفون', 'مجموعة اقمشه', 'كريب', 'شيفون جرجيت'], M = ['transfer', 'transfer', 'transfer', 'tamara', 'tabby', null];
    for (let i = 0; i < 60; i++) { const d = new Date(Date.now() - (i % 35) * 864e5).toISOString().slice(0, 10), s = sp[i % sp.length] || me; S.wa_orders.push({ id: uid(), no: 'WS-2026-' + (9000 + i), day: d, customer_name: N[i % N.length], phone: '05' + String(50000000 + i * 7919).slice(0, 8), items: P[i % P.length], amount: [90, 75, 230, 404, 289, 380, 474, 250][i % 8], seller_id: s.id, status: i === 7 ? 'returned' : 'shipped', pay_status: 'paid', pay_method: M[i % M.length], has_receipt: i % 3 > 0, deleted: false, created_at: now_() }); } }
  const wa_list = (f, t) => (waSeed(), L_('wa_orders')).filter(o => !o.deleted && o.day >= f && o.day <= t && (waBoss() || o.seller_id === me.id)).sort((a, b) => b.day < a.day ? -1 : b.day > a.day ? 1 : 0);
  const wa_team = (f, t) => { waSeed(); const m = new Map(); L_('wa_orders').filter(o => !o.deleted && !waOff(o) && o.day >= f && o.day <= t).forEach(o => { const k = o.seller_id || o.seller_name; const x = m.get(k) || { seller_id: o.seller_id, seller: nm_(o.seller_id) || o.seller_name || 'بدون بائع', sales: 0, orders: 0 }; x.sales = Math.round((x.sales + +o.amount) * 100) / 100; x.orders++; m.set(k, x); }); return [...m.values()].sort((a, b) => b.sales - a.sales); };
  function wa_save(p) { const amt = Math.round(+p.amount * 100) / 100; if (!(amt >= 0) || p.amount === '' || p.amount == null) err('اكتب مبلغ الطلب'); if (!String(p.customer_name || '').trim() && !String(p.phone || '').trim()) err('اكتب اسم العميل أو جواله');
    const seller = waBoss() ? p.seller_id || me.id : me.id, f = { day: p.day || now_().slice(0, 10), customer_name: p.customer_name || null, phone: p.phone || null, country: p.country || null, items: p.items || null, amount: amt, seller_id: seller, status: p.status || 'shipped', pay_status: p.pay_status || 'paid', pay_method: p.pay_method || null, branch_id: p.branch_id || null, note: p.note || null, has_receipt: !!p.has_receipt };
    if (p.id) { const o = L_('wa_orders').find(x => x.id === p.id && !x.deleted) || err('الطلب غير موجود'); if (!waBoss() && o.seller_id !== me.id) err('تقدر تعدل طلباتك بس'); Object.assign(o, f, { seller_name: null }); return o.id; }
    const o = Object.assign({ id: uid(), no: 'WA-' + (1001 + L_('wa_orders').length), created_at: now_(), deleted: false, source: 'whatsapp' }, f); S.wa_orders.push(o); return o.id; }
  function wa_set(id, s) { const o = L_('wa_orders').find(x => x.id === id && !x.deleted) || err('الطلب غير موجود'); if (!waBoss() && o.seller_id !== me.id) err('تقدر تعدل طلباتك بس'); if (s === 'deleted') { if (me.role !== 'admin') err('الحذف للمالك بس'); o.deleted = true; return; } o.status = s; }
  function wa_import(rows) { if (me.role !== 'admin') err('الاستيراد للمالك بس'); rows.forEach(r => { const o = L_('wa_orders').find(x => x.no === r.no); const v = Object.assign({}, r, { seller_id: r.seller_id || null, branch_id: r.branch_id || null, pay_method: r.pay_method || null, deleted: false }); if (o) Object.assign(o, v); else S.wa_orders.push(Object.assign({ id: uid(), created_at: now_() }, v)); }); return { rows: rows.length }; }
  function wa_receipt(id, path) { const o = L_('wa_orders').find(x => x.id === id && !x.deleted) || err('الطلب غير موجود'); if (!waBoss() && o.seller_id !== me.id) err('تقدر تعدل طلباتك بس'); o.receipt = path || null; if (path) o.has_receipt = true; }
  const waKey = o => { const d = String(o.phone || '').replace(/\D/g, '').slice(-9); return d || 'n:' + String(o.customer_name || '').trim().toLowerCase(); };
  const waMine = () => (waSeed(), L_('wa_orders')).filter(o => !o.deleted && (waBoss() || o.seller_id === me.id));
  function wa_customers() { const m = new Map(); waMine().filter(o => o.phone || o.customer_name).sort((a, b) => a.day < b.day ? 1 : -1).forEach(o => { const k = waKey(o); const c = m.get(k) || { k, name: o.customer_name, phone: o.phone, country: o.country, orders: 0, total: 0, off: 0, first: o.day, last: o.day, sellers: [] }; if (waOff(o)) c.off++; else { c.orders++; c.total = Math.round((c.total + +o.amount) * 100) / 100; } if (o.day < c.first) c.first = o.day; if (o.day > c.last) c.last = o.day; const sn = nm_(o.seller_id) || o.seller_name; if (sn && !c.sellers.includes(sn)) c.sellers.push(sn); m.set(k, c); }); return [...m.values()].sort((a, b) => b.total - a.total); }
  const wa_customer_orders = k => waMine().filter(o => waKey(o) === k).sort((a, b) => a.day < b.day ? 1 : -1);
  function wa_commissions() { const O = waMine().filter(o => !waOff(o)), P = (S.wa_payouts || []).filter(p => !p.deleted && (waBoss() || p.seller_id === me.id)), ids = [...new Set(waMine().map(o => o.seller_id).filter(Boolean))];
    return { sellers: ids.map(id => { const mo = O.filter(o => o.seller_id === id), mp = P.filter(p => p.seller_id === id), mm = {}; mo.forEach(o => { const k = o.day.slice(0, 7); mm[k] = Math.round(((mm[k] || 0) + +o.amount) * 100) / 100; }); return { seller_id: id, seller: nm_(id), sales: Math.round(mo.reduce((a, o) => a + +o.amount, 0) * 100) / 100, orders: mo.length, paid: mp.reduce((a, p) => a + p.amount, 0), last_paid: mp.map(p => p.day).sort().pop() || null, months: Object.keys(mm).sort().reverse().map(k => ({ mon: k, sales: mm[k] })) }; }).sort((a, b) => b.sales - a.sales),
      payouts: P.slice().sort((a, b) => a.day < b.day ? 1 : -1).map(p => Object.assign({ seller: nm_(p.seller_id), by: nm_(p.created_by) }, p)), unassigned: waBoss() ? { orders: O.filter(o => !o.seller_id).length, sales: O.filter(o => !o.seller_id).reduce((a, o) => a + +o.amount, 0) } : null }; }
  function wa_payout(p) { if (!waBoss()) err('صرف العمولات للمالك والمحاسب بس'); const a = Math.round(+p.amount * 100) / 100; if (!(a > 0)) err('اكتب المبلغ المصروف'); if (!S.staff.some(x => x.id === p.seller_id)) err('اختر البائع'); S.wa_payouts = S.wa_payouts || []; const r = { id: uid(), seller_id: p.seller_id, amount: a, day: p.day || now_().slice(0, 10), period_from: p.period_from || null, period_to: p.period_to || null, method: p.method || null, note: p.note || null, created_by: me.id, deleted: false }; S.wa_payouts.push(r); return r.id; }
  function wa_payout_del(id) { if (me.role !== 'admin') err('إلغاء الصرف للمالك بس'); const r = (S.wa_payouts || []).find(x => x.id === id && !x.deleted) || err('الصرف غير موجود'); r.deleted = true; }
  function wa_store_daily(f, t) { if (!waBoss()) err('غير مصرح'); waSeed(); const R = [], d = new Date(t + 'T12:00'), s0 = new Date(f + 'T12:00'); let i = 0;
    while (d >= s0 && i++ < 400) { const k = d.toISOString().slice(0, 10), W = L_('wa_orders').filter(o => !o.deleted && !waOff(o) && o.day === k), h = [...k].reduce((a, c) => a + c.charCodeAt(0), 0); R.push({ day: k, store_orders: 8 + h % 17, store_total: 2200 + (h * 137) % 6400, store_cancelled: h % 9 === 0 ? 1 : 0, store_unknown: 0, wa_orders: W.length, wa_total: Math.round(W.reduce((a, o) => a + +o.amount, 0) * 100) / 100 }); d.setDate(d.getDate() - 1); }
    return R; }
  function wa_store_set(d, a, n) { S.wa_store_days = (S.wa_store_days || []).filter(x => x.day !== d); if (a !== '' && a != null) S.wa_store_days.push({ day: d, amount: Math.round(+a * 100) / 100, note: n || null, by: me.full_name }); }
  const wa_store_days_list = (f, t) => (S.wa_store_days || []).filter(x => x.day >= f && x.day <= t).sort((a, b) => a.day < b.day ? 1 : -1);
  const zid_split = () => [];
  const zid_cancel = () => ({ ok: true });
  function wa_return_part(id, a, n) { const o = L_('wa_orders').find(x => x.id === id && !x.deleted) || err('الطلب غير موجود'); if (!waBoss() && o.seller_id !== me.id) err('تقدر تعدل طلباتك بس'); const full = +o.amount + (+o.returned_amount || 0); a = Math.round((+a || 0) * 100) / 100; if (a < 0 || a >= full) err('مبلغ المرتجع لازم يكون أقل من مبلغ الطلب ' + full); o.amount = full - a; o.returned_amount = a; o.return_note = a ? n || null : null; o.returned_at = a ? new Date().toISOString() : null; return { ok: true }; }
  const wa_team_list = (f, t) => L_('wa_orders').filter(o => !o.deleted && o.day >= f && o.day <= t).map(o => Object.assign({}, o));
  const mistake_staff = () => S.staff.filter(s => s.active !== false).map(s => ({ id: s.id, name: s.full_name, role: s.role, branch_id: s.branch_id }));
  const mistake_add = p => { if (!p.kind) err('اختر نوع الخطأ'); const s = S.staff.find(x => x.id === p.staff_id) || {}; const m = Object.assign({ id: uid(), day: new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Riyadh' }), created_at: now_(), created_by: me.id }, p, { staff_name: s.full_name || p.staff_name || null, cost: +p.cost || 0, branch_id: s.branch_id || null }); L_('mistakes').push(m); return m.id; };
  const mistake_list = (f, t) => L_('mistakes').filter(m => m.day >= f && m.day <= t).map(m => Object.assign({}, m, { by: nm_(m.created_by) })).sort((a, b) => a.day < b.day ? 1 : -1);
  const mistake_del = id => { S.mistakes = L_('mistakes').filter(m => m.id !== id); };
  const mistake_lookup = r => { r = String(r || '').replace(/\D/g, ''); const w = L_('wa_orders').find(o => !o.deleted && String(o.no || '').replace(/\D/g, '').endsWith(r)); return w ? { found: true, zid: null, wa: { no: w.no, day: w.day, customer: w.customer_name, phone: w.phone, items: w.items, amount: w.amount, seller: nm_(w.seller_id) || w.seller_name, seller_id: w.seller_id } } : { found: false }; };
  // مطابقة زد / تجهيز الطلب / تنبيهات المخزون (نسخة العرض)
  const wa_zid_match = (f, t) => { const W = L_('wa_orders').filter(o => !o.deleted && o.day >= f && o.day <= t); return W.map((o, i) => i % 5 === 3 ? { st: 'diff', code: '50' + (4100000 + i), day: o.day, at: o.day + 'T12:00:00Z', total: r2(+o.amount + 50), paid: true, method: 'تحويل بنكي', customer: o.customer_name, wa: [{ id: o.id, no: o.no, day: o.day, customer: o.customer_name, amount: o.amount, full: o.amount, pay: o.pay_method, seller: nm_(o.seller_id) || o.seller_name }] } : { st: 'ok', code: '50' + (4100000 + i), day: o.day, at: o.day + 'T12:00:00Z', total: o.amount, paid: true, method: 'رابط دفع', customer: o.customer_name, wa: [{ id: o.id, no: o.no, day: o.day, customer: o.customer_name, amount: o.amount, full: o.amount, pay: o.pay_method, seller: nm_(o.seller_id) || o.seller_name }] }).concat([{ st: 'missing', code: '504070251', day: t, at: t + 'T15:00:00Z', total: 40, paid: true, method: 'تحويل بنكي', customer: 'هياء محمد', wa: [] }]); };
  const wa_link_zid = (id, c) => { const o = L_('wa_orders').find(x => x.id === id); if (o) o.store_order = String(c || '').replace(/\D/g, ''); return null; };
  const prep_get = c => { c = String(c || '').replace(/\D/g, ''); if (c.length < 3) return { found: false }; const P = S.products.filter(p => p.barcode).slice(0, 3); if (!P.length) return { found: false };
    return { found: true, code: c, status: 'جديد', at: now_(), cancelled: false, customer: 'عميلة تجربة', total: 574, method: 'رابط دفع', channel: 'wa', unmatched: [], lines: [{ line: 1, name: 'طقم صلاة تجربة مع سجادة', qty: 1, price: 574 }], preps: L_('order_preps').filter(x => x.code === c).map(x => ({ at: x.done_at, by: x.staff_name, complete: x.complete, wrong: x.wrong.length })),
      items: P.map((p, i) => ({ line: 1, title: 'طقم صلاة تجربة', sku: p.sku, qty: i === 0 ? 2 : 1, product: { id: p.id, name: p.name, barcode: p.barcode, alt: p.alt_barcodes || [], image: p.image_url, color: p.color, color_hex: p.color_hex, size: p.size, sku: p.sku } })) }; };
  const prep_mine = () => { const m = (window.API && API.me && API.me()) || me || {}; return prep_queue(3).filter(x => x.owner_id && x.owner_id === m.id && !x.prepped).map(x => ({ code: x.code, at: x.at, assigned_at: x.at, how: x.owner_how, status: x.status, customer: x.customer, total: x.total, method: x.method, kind: x.kind, items: [{ name: x.kind === 'fabric' ? 'تويل كشميري' : 'طقم صلاة تجربة مع سجادة', qty: 1 }] })); };
  const HO = () => { try { return JSON.parse(localStorage.getItem('demo-pho') || '[]'); } catch (e) { return []; } }, HOs = a => localStorage.setItem('demo-pho', JSON.stringify(a));
  const meNow = () => (window.API && API.me && API.me()) || me || {};
  const prep_inbox = () => { const m = meNow(), T = DTEAM(), nm = id => (T.find(t => t.id === id) || {}).name || '—', W = 30 * 60000;
    return { wait_min: 30, rows: HO().filter(h => { const late = h.status === 'pending' && Date.now() - Date.parse(h.at) > W; return (h.to_id === m.id && h.status === 'pending' && !late) || (h.from_id === m.id) || (m.role === 'admin' && (h.status === 'rejected' || late)); })
      .map(h => Object.assign({}, h, { from: nm(h.from_id), to: nm(h.to_id), late: h.status === 'pending' && Date.now() - Date.parse(h.at) > W, deadline: new Date(Date.parse(h.at) + W).toISOString(), role: h.to_id === m.id ? 'in' : h.from_id === m.id ? 'out' : 'admin' })) }; };
  const setOwner = (c, id) => { const m = JSON.parse(localStorage.getItem('demo-passign') || '{}'); m[c] = id; localStorage.setItem('demo-passign', JSON.stringify(m)); };
  const prep_handover_ask = (c, r) => { const m = meNow(), q = prep_queue(3).find(x => x.code === c); if (!q || q.owner_id !== m.id) throw new Error('التحويل يطلبه صاحب الطلب بس'); const A = HO(); if (A.some(h => h.code === c && h.status === 'pending')) throw new Error('فيه طلب تحويل لهالطلب ينتظر الرد'); const to = DTEAM().find(t => t.id !== m.id); const id = uid(); A.push({ id, code: c, from_id: m.id, to_id: to.id, reason: r || null, status: 'pending', at: now_(), kind: q.kind, customer: q.customer }); HOs(A); return id; };
  const prep_handover_answer = (id, ok, n) => { const m = meNow(), A = HO(), h = A.find(x => x.id === id); if (!h || h.to_id !== m.id) throw new Error('هذا الطلب مو موجه لك'); if (h.status !== 'pending') throw new Error('انرد على هالطلب من قبل'); h.status = ok ? 'accepted' : 'rejected'; h.note = n || null; h.answered_at = now_(); if (ok) setOwner(h.code, m.id); HOs(A); return h.status; };
  const prep_handover_cancel = id => { const A = HO(), h = A.find(x => x.id === id); if (h && h.status === 'pending') h.status = 'cancelled'; HOs(A); };
  const prep_handover_admin = (id, s) => { const A = HO(), h = A.find(x => x.id === id); if (!h) throw new Error('غير موجود'); h.status = 'admin_done'; h.admin_to = s; setOwner(h.code, s); HOs(A); };
  const prep_get2 = c => { const o = prep_get(c); if (!o.found) return o; o.phone = o.phone || '9665' + String(o.code).slice(-8); o.address = o.address || 'حي الياسمين, الرياض, السعودية'; o.carrier = o.carrier || 'أرامكس'; o.note = o.note || 'الرجاء التغليف كهدية'; o.summary = o.summary || ['قيمة المنتجات 279.00 SAR', 'التوصيل 26.00 SAR', 'خصم التوصيل -26.00 SAR', 'حالة الدفع مدفوع تمارا', 'المجموع الكلي 279.00 SAR']; const q = (prep_queue(7) || []).find(x => x.code === o.code); if (q && q.kind === 'fabric') Object.assign(o, { items: [], lines: [], unmatched: [{ name: 'تويل كشميري', qty: 2, price: 99 }, { name: 'مخمل شيفون', qty: 1, price: 424 }] }); return q ? Object.assign(o, { channel: q.channel, method: q.method, customer: q.customer, total: q.total, status: q.status, owner_id: q.owner_id || null, owner: q.owner || null }) : o; };
  const prep_save = p => { const id = uid(); L_('order_preps').push({ id, code: String(p.code).replace(/\D/g, ''), staff_id: me.id, staff_name: me.full_name, started_at: p.started_at, done_at: now_(), complete: p.complete !== false, items: p.items || [], wrong: p.wrong || [] }); return id; };
  const prep_list = (f, t) => L_('order_preps').filter(x => x.done_at.slice(0, 10) >= f && x.done_at.slice(0, 10) <= t).map(x => ({ id: x.id, code: x.code, by: x.staff_name, staff_id: x.staff_id, at: x.done_at, started_at: x.started_at, complete: x.complete, n: x.items.reduce((a, i) => a + +i.qty, 0), wrong: x.wrong })).reverse();
  const stock_watch = () => { const since = new Date(Date.now() - 29 * 864e5).toISOString().slice(0, 10), sold = {};
    (S.stock_moves || []).filter(m => (m.move_type === 'sale' || m.move_type === 'sale_return') && String(m.at).slice(0, 10) >= since).forEach(m => { sold[m.product_id] = (sold[m.product_id] || 0) - +m.qty; });
    return { since, days: 30, today: new Date().toISOString().slice(0, 10), items: S.products.filter(p => p.active !== false && !p.kit).map(p => { const wh = {}; let q = 0; Object.keys(S.stock).forEach(w => { const v = S.stock[w][p.id]; if (v) { wh[w] = v; q += v; } }); return { id: p.id, name: p.name, sku: p.sku, cat: p.category, color: p.color, color_hex: p.color_hex, size: p.size, image: p.image_url, min: p.min_qty, price: p.price, cost: p.cost, wh, qty: q, sold: sold[p.id] || 0, sold_wh: {}, last_sale: null }; }) }; };
  const zcf = () => S.zid_conf = S.zid_conf || { after_prep: 'preparing' };
  const zid_conf_status = () => { const c = zcf(); return { connected: !!c.t, has_auth: !!c.a, set_at: c.set_at || null, last_ok_at: c.ok || null, last_err: null, tail: c.t ? String(c.t).slice(-4) : null, after_prep: c.after_prep, has_secret: !!c.sec }; };
  const zid_conf_set = (m, a) => { need('admin'); Object.assign(zcf(), { t: m, a: a || null, set_at: now_(), ok: null }); return null; };
  const zid_conf_secret = v => { need('admin'); zcf().sec = v; return null; };
  const zid_oauth_begin = () => { need('admin'); if (!zcf().sec) throw new Error('أدخل Client Secret أولاً'); return 'demo'; };
  const zid_conf_clear = () => { need('admin'); Object.assign(zcf(), { t: null, a: null }); return null; };
  const zid_conf_after = p => { need('admin'); zcf().after_prep = p; return null; };
  const zid_api = b => { const c = zcf(); if (!c.t) return { connected: false }; if (b.action === 'test') { c.ok = now_(); return { connected: true, ok: true, store: 'كسوة قماش (عينة)' }; } if (b.action === 'status') return { connected: true, status: 'new', label: 'جديد' }; if (b.action === 'sync') return { connected: true, synced: 6, changed: 0, cancelled: 0 }; if (b.action === 'prepared') return { connected: true, result: c.after_prep === 'none' ? '' : 'تحولت حالته في زد إلى «جاري التجهيز» (نسخة العرض)' }; return {}; };
  const push_sub_save = () => ({ ok: true, devices: 1 }), push_test = () => ({ ok: true, devices: 1 }), push_sub_del = () => null;
  const zid_status_sync = r => ({ seen: (r || []).length, same: Math.max(0, (r || []).length - 2), changed: (r || []).slice(0, 2).map(x => ({ code: x.code, from: 'جديد', to: x.status })), missing: [], cancel: [], bad: 0 });
  const prep_queue = d => Array.from({ length: 6 }, (_, i) => { const code = String(504100000 + i * 137), pr = L_('order_preps').find(x => x.code === code); return { code, at: new Date(Date.now() - i * 3.6e6).toISOString(), status: i === 5 ? 'جاهز' : 'جديد', zid_done: i === 5, customer: ['أم فهد', 'سارة العتيبي', 'عبدالله', 'نوف', 'أبو محمد', 'هيا'][i], total: [574, 279, 129, 399, 204, 85][i], method: i % 2 ? 'تمارا' : 'تحويل بنكي', channel: i % 2 ? 'store' : 'wa', pcs: [6, 2, 1, 3, 2, 1][i], prepped: !!pr || i === 5, kind: i === 3 ? 'fabric' : 'prayer', by: pr ? pr.staff_name : null, by_id: pr ? pr.staff_id : null, pat: pr ? pr.done_at : null, ...(i % 2 ? {} : i === 4 ? { wa_st: 'missing' } : { wa_st: 'ok', wa_seller: i === 0 ? 'شهاب' : 'عبد الرحيم' }), ...(i % 2 ? (() => { const T = DTEAM(), m = JSON.parse(localStorage.getItem('demo-passign') || '{}'), o = T.find(t => t.id === m[code]) || T[((i - 1) / 2) % Math.max(1, T.length)]; return o ? { owner_id: o.id, owner: o.name, owner_how: m[code] ? 'manual' : 'auto' } : {}; })() : {}) }; });
    const DTEAM = () => ((S.staff || []).filter(x => x.wa_only).length ? S.staff.filter(x => x.wa_only) : (S.staff || []).filter(x => x.role === 'salesperson')).slice(0, 2).map(x => ({ id: x.id, name: x.full_name }));
  const prep_team = () => { const T = DTEAM(), Q = prep_queue(1); return T.map(t => ({ id: t.id, name: t.name, assigned: Q.filter(q => q.owner_id === t.id).length, done: Q.filter(q => q.owner_id === t.id && q.prepped).length, covered: 0, big: Q.filter(q => q.owner_id === t.id && q.kind === 'prayer').length, small: 1, fab: Q.filter(q => q.owner_id === t.id && q.kind === 'fabric').length })); };
  const prep_reassign = (c, id) => { const T = DTEAM().find(t => t.id === id); if (!T) throw { userMessage: 'الموظف مو من فريق التجهيز' }; const m = JSON.parse(localStorage.getItem('demo-passign') || '{}'); m[c] = id; localStorage.setItem('demo-passign', JSON.stringify(m)); return { ok: true }; };
  const gen_barcode = id => { const p = (S.products || []).find(x => x.id === id); if (!p) throw new Error('الصنف غير موجود'); if (p.barcode) return p.barcode; let n = 2000000009000; const has = new Set(S.products.map(x => x.barcode)); while (has.has(String(n))) n++; p.barcode = String(n); return p.barcode; };
  const kit_codes = id => { const p = (S.products || []).find(x => x.id === id); if (!p || !p.kit_choice) throw new Error('الصنف هذا ما فيه اختيار سجادة'); const c = p.kit_choice.codes || {}, has = new Set(S.products.map(x => x.barcode)); let n = 2000000008000; (p.kit_choice.options || []).forEach(o => { if (!c[o]) { while (has.has(String(n)) || Object.values(c).includes(String(n))) n++; c[o] = String(n++); } }); p.kit_choice.codes = c; return c; };
  const zid_swap = () => ({ ok: true, stock: true });
  const swap_stock = ids => { const w = (S.warehouses || []).find(x => !x.branch_id) || S.warehouses[0], o = {}; (ids || []).forEach(id => { const q = stockOf(w.id, id); if (q) o[id] = q; }); return o; };
  const zid_inv = () => ({ items: [] });
  const OPS = { zid_inv, zid_swap, swap_stock, kit_codes, gen_barcode, prep_inbox, prep_handover_ask, prep_handover_answer, prep_handover_cancel, prep_handover_admin, prep_mine, prep_team, prep_reassign, prep_queue, zid_status_sync, push_sub_save, push_test, push_sub_del, zid_conf_status, zid_conf_secret, zid_oauth_begin, zid_conf_set, zid_conf_clear, zid_conf_after, zid_api, wa_zid_match, wa_link_zid, prep_get: prep_get2, prep_save, prep_list, stock_watch, mistake_lookup, mistake_staff, mistake_add, mistake_list, mistake_del, zid_split, zid_cancel, wa_return_part, wa_team_list, wa_list, wa_store_set, wa_store_days_list, wa_team, wa_save, wa_set, wa_import, wa_receipt, wa_customers, wa_customer_orders, wa_commissions, wa_payout, wa_payout_del, wa_store_daily, my_waitlist, waitlist_add, waitlist_set, my_remnants, remnant_add, remnant_remove, post_sale_remnants, return_to_credit, customer_wallet_of, points_convert, wallet_summary, loyalty_set, odd_ops, odd_ack, odd_set, set_products_order, rename_category, save_quote, set_quote_status, save_customer, import_customers, delete_customer, open_register, save_register, delete_register, set_register_staff, add_seller, open_shift, close_shift, add_cash_move, post_sale: sale_, return_sale: (a, b, c, d) => ret_(a, b, c, d), add_expense, receive_purchase, send_transfer, receive_transfer, adjust_stock, save_row, save_settings, save_method, pay_supplier, save_product, delete_products, save_model, change_stock_many, bulk_products, import_products, delete_product, change_stock, void_purchase, scan_invoice };
  function call(name, ...args) {
    const snap = JSON.stringify(S);
    if (me && me.role === 'admin' && ['open_register', 'open_shift', 'close_shift', 'add_cash_move', 'add_expense', 'save_reservation', 'cancel_reservation'].includes(name)) err('حساب المالك للاطلاع فقط. التنفيذ من حساب الفرع.');
    try { const r = OPS[name](...args); save(); return r; } catch (e) { S = JSON.parse(snap); throw e; }
  }
  window.DemoEngine = {
    load, reset, call, shiftSummary: sh => shiftSummary(sh), state: () => S,
    setUser: id => { me = S.staff.find(s => s.id === id) || null; return me; }, user: () => me,
    stockOf, sha256hex: s => Array.from(sha256(s)).map(b => b.toString(16).padStart(2, '0')).join(''),
  };
})();
