// الكاشيرات: كل كاشير مرتبط بفرع وله موظفوه. الفتح والإقفال، وإسناد الموظفين، ومبيعات كل موظف
(function () {
  'use strict';
  const { $, $$, esc, r2, money, sar, dt, ROLE, App, st, me, isGlobal, can, branchName, staffName, visibleBranches, seesBranch, toast, modal, run, icon, table, tr, render, Views } = K;
  const ui = App.ui; const mode = API.live ? 'live' : 'demo';
  const get = k => { try { return localStorage.getItem('kiswa-pos-' + mode + '-' + k); } catch (e) { return null; } };
  const put = (k, v) => { try { localStorage.setItem('kiswa-pos-' + mode + '-' + k, v); } catch (e) { /* مساحة */ } };
  const SELL = ['salesperson', 'cashier', 'branch_manager'];
  const reg = id => (st().registers || []).find(r => r.id === id);
  const regsOf = (bid, all) => (st().registers || []).filter(r => r.branch_id === bid && (all || r.active));
  const order = (a, b) => SELL.indexOf(a.role) - SELL.indexOf(b.role) || a.full_name.localeCompare(b.full_name, 'ar');
  const staffOf = rid => { const ids = new Set((st().register_staff || []).filter(x => x.register_id === rid).map(x => x.staff_id)); return st().staff.filter(s => s.active && ids.has(s.id)).sort(order); };
  const mayUse = r => { if (me().role !== 'cashier') return true; const l = (st().register_staff || []).filter(x => x.register_id === r.id); return !l.length || l.some(x => x.staff_id === me().id); };
  const shiftOn = rid => st().shifts.find(s => s.register_id === rid && s.status === 'open');
  // الكاشير الذي يعمل عليه هذا الجهاز في الفرع
  const regOf = bid => { const l = regsOf(bid).filter(mayUse), k = get('reg-' + bid); return l.find(r => r.id === k) || l.find(r => shiftOn(r.id)) || l[0] || null; };
  const openShiftOf = bid => { const r = regOf(bid); return r ? shiftOn(r.id) : undefined; };
  const useReg = r => { put('reg-' + r.branch_id, r.id); put('branch', r.branch_id); ui.posBranch = r.branch_id; };
  // بائعو الفاتورة: موظفو الكاشير، وإذا ما انسند له أحد فكل موظفي الفرع
  // فروع الموظف: فرعه الأساسي، وأي فرع مسند لكاشير فيه
  const branchesOf = s => [...new Set([s.branch_id].concat((st().register_staff || []).filter(x => x.staff_id === s.id).map(x => (reg(x.register_id) || {}).branch_id)).filter(Boolean))];
  const worksIn = (s, bid) => branchesOf(s).includes(bid);
  const branchStaff = bid => st().staff.filter(s => s.active && worksIn(s, bid) && SELL.includes(s.role)).sort(order);
  const sellers = bid => { const r = regOf(bid), l = r ? staffOf(r.id) : []; return l.length ? l : branchStaff(bid); };
  const short = n => { const w = n.trim().split(/\s+/); return w.slice(0, w[1] === 'عبد' ? 3 : 2).join(' '); };
  const pic = s => s && /^(https:\/\/|data:image\/)/.test(s.photo_url || '') ? String(s.photo_url).replace(/[()'"\\\s]/g, '') : '';
  const av = s => { const u = pic(s); return '<span class="av' + (u ? ' ph' : '') + '" aria-hidden="true"' + (u ? ' style="background-image:url(\'' + esc(u) + '\')"' : '') + '>' + (u ? '' : esc(((s && s.full_name) || '؟').trim()[0])) + '</span>'; };
  Object.assign(K, { regOf, openShiftOf, useReg, sellers, branchStaff, branchesOf, worksIn, SELL, regsOf, staffOf, shortName: short, avatar: av, savedBranch: () => get('branch') });

  function openShiftDialog(rid) {
    if (K.viewOnly('فتح الكاشير وإقفاله')) return;
    const r = reg(rid); if (!r) return toast('ما فيه كاشير مسند لك في هذا الفرع', true); const last = st().shifts.filter(s => s.register_id === rid && s.status === 'closed').slice(-1)[0];
    const d = modal('<h2>فتح ' + esc(r.name) + '</h2><p class="mute" style="margin:0">' + esc(branchName(r.branch_id)) + '</p><label class="f">النقد الموجود في الدرج الآن (ر.س)<input id="oc" inputmode="decimal" dir="ltr" value="' + (last ? +(last.counted_cash != null ? last.counted_cash : last.opening_cash) : 500) + '"></label>' + (last ? '<p class="small mute" style="margin:0">آخر إقفال كان في الدرج <span class="num">' + money(last.counted_cash || 0) + '</span> ر.س. غيّر الرقم إذا الموجود الحين مختلف.</p>' : '') + '<div class="row end"><button class="btn" data-close>إلغاء</button><button class="btn pri" id="ok">فتح الكاشير</button></div>');
    $('#ok', d.el).onclick = async () => { try { await run('open_register', rid, +K.digits($('#oc', d.el).value).replace(/[^\d.]/g, '') || 0); useReg(r); d.close(); toast('انفتح ' + r.name); render(); } catch (e) { } };
  }
  K.openShiftDialog = openShiftDialog;

  // اختيار الكاشير من نقطة البيع
  K.registerPicker = () => {
    const cur = regOf(ui.posBranch || me().branch_id); const d = modal('<div class="row between"><h2>اختر الكاشير</h2><button class="btn sm ghost" data-close>إغلاق</button></div><div class="stack" style="max-height:64vh;overflow-y:auto">' + visibleBranches().map(b => { const l = regsOf(b.id).filter(mayUse); return l.length ? '<div><h3 class="small mute" style="margin:0 0 6px">' + esc(b.name) + '</h3><div class="rpick">' + l.map(r => '<button data-r="' + r.id + '" class="' + (cur && cur.id === r.id ? 'on' : '') + '"><span class="sdot' + (shiftOn(r.id) ? '' : ' off') + '"></span><span><b>' + esc(r.name) + '</b><span class="small mute">' + (shiftOn(r.id) ? 'مفتوح' : 'مقفل') + '</span></span></button>').join('') + '</div></div>' : ''; }).join('') + '</div>', { noFocus: true });
    $$('[data-r]', d.el).forEach(b => b.onclick = () => { useReg(reg(b.dataset.r)); K.resetCart(); d.close(); render(); });
  };

  // ---------- مبيعات اليوم ----------
  const today = () => { const t = K.today(); return st().sales.filter(s => K.localDay(s.at) === t); };
  const net = l => r2(l.reduce((a, s) => a + (s.kind === 'invoice' ? +s.total : -s.total), 0));
  const when = t => K.localDay(t) === K.today() ? new Date(t).toLocaleTimeString('ar-SA-u-nu-latn', { timeZone: 'Asia/Riyadh', hour: '2-digit', minute: '2-digit' }) : K.dshort(t);
  const regOfSale = s => (st().shifts.find(x => x.id === s.shift_id) || {}).register_id;

  Views.shifts = () => {
    if (ui.rg && reg(ui.rg) && seesBranch(reg(ui.rg).branch_id)) return page(reg(ui.rg)); ui.rg = null;
    const bs = visibleBranches(), adm = can('admin'), op = me().role !== 'accountant', T = today(); const all = bs.flatMap(b => regsOf(b.id, adm)), open = all.filter(r => shiftOn(r.id)); const cash = r2(open.reduce((a, r) => a + API.shiftSummary(st(), shiftOn(r.id)).expected_cash, 0));
    const card = r => {
      const sh = shiftOn(r.id), l = staffOf(r.id), t = T.filter(s => regOfSale(s) === r.id), may = mayUse(r) && op;
      return '<div class="card rcard' + (r.active ? '' : ' off') + '"><button class="rhead" data-rg="' + r.id + '"><span class="ricon">' + icon('pos') + '</span><span><b>' + esc(branchName(r.branch_id)) + '</b><span class="small mute">' + esc(r.name) + (sh ? '، فتحه ' + esc(short(staffName(sh.opened_by))) + ' ' + when(sh.opened_at) : '') + '</span></span>' + (sh ? '<span class="tag ok">مفتوح</span>' : r.active ? '<span class="tag">مقفل</span>' : '<span class="tag bad">موقوف</span>') + '</button>' +
        '<div class="rnum"><div><span>مبيعات اليوم</span><b class="num">' + money(net(t)) + '</b></div><div><span>الفواتير</span><b class="num">' + t.filter(s => s.kind === 'invoice').length + '</b></div><div><span>النقد في الدرج</span><b class="num">' + (sh ? money(API.shiftSummary(st(), sh).expected_cash) : '—') + '</b></div></div>' +
        '<button class="rstaff" data-' + (adm ? 'as' : 'rg') + '="' + r.id + '">' + (l.length ? '<span class="avs">' + l.slice(0, 5).map(av).join('') + '</span><span>' + esc(l.slice(0, 2).map(s => short(s.full_name)).join('، ')) + (l.length > 2 ? ' و<span class="num">' + (l.length - 2) + '</span> غيرهم' : '') + '</span>' : '<span class="mute">ما انسند له موظفين</span>') + (adm ? '<span class="lnk">' + (l.length ? 'تعديل' : 'إسناد موظفين') + '</span>' : '') + '</button>' +
        (adm && sh ? '<div class="row"><button class="btn sm" data-mv="' + sh.id + '">حركة الدرج</button><button class="btn sm" data-z="' + sh.id + '">تقرير الوردية</button></div>' : may && !adm && r.active ? '<div class="row">' + (sh ? '<button class="btn pri sm" data-go="' + r.id + '">نقطة البيع</button><button class="btn sm" data-w="' + sh.id + '">استلام نقد</button><button class="btn sm" data-cl="' + sh.id + '">إقفال</button>' : '<button class="btn gold sm" data-open="' + r.id + '">فتح الكاشير</button>') + '</div>' : '') + '</div>';
    };
    const closed = st().shifts.filter(s => s.status === 'closed' && seesBranch(s.branch_id)).sort((a, b) => b.closed_at < a.closed_at ? -1 : 1).slice(0, 40);
    return K.head('الكاشيرات', 'كل كاشير مرتبط بفرعه وموظفيه', (adm ? '<button class="btn pri" id="newRg">' + icon('plus') + 'كاشير جديد</button>' : '') + (op ? '<button class="btn" id="sgAll">' + icon('qr') + 'ورقة باركود الفاتورة</button>' : '')) +
      '<div class="grid g3"><div class="card kpi"><div class="l">مفتوح الآن</div><div class="v"><span class="num">' + open.length + '</span> <span class="small mute">من <span class="num">' + all.filter(r => r.active).length + '</span></span></div></div><div class="card kpi"><div class="l">مبيعات اليوم</div><div class="v">' + sar(net(T.filter(s => seesBranch(s.branch_id)))) + '</div></div><div class="card kpi"><div class="l">النقد في الأدراج المفتوحة</div><div class="v">' + sar(cash) + '</div></div></div>' +
      '<div class="rgrid">' + (all.length ? all.map(card).join('') : '<div class="empty">ما فيه كاشيرات</div>') + '</div>' +
      '<div class="card" style="margin-top:20px"><h2>الورديات المقفلة</h2>' + hist(closed, true) + '</div>';
  };
  function hist(l, wb) {
    const H = ['الوردية'].concat(wb ? ['الفرع', 'الكاشير'] : [], ['فتحه', 'الإقفال', 'المبيعات', 'المتوقع', 'المعدود', 'الفرق']);
    return table(H, l.map(sh => tr(['<b class="num">' + esc(sh.no) + '</b>'].concat(wb ? [esc(branchName(sh.branch_id)), esc(sh.register_name)] : [], [esc(short(staffName(sh.opened_by))), dt(sh.closed_at), '<span class="num">' + money((sh.totals || {}).sales_total) + '</span>', '<span class="num">' + money(sh.expected_cash) + '</span>', '<span class="num">' + money(sh.counted_cash) + '</span>', '<b class="num ' + (sh.cash_diff < 0 ? 'bad' : sh.cash_diff > 0 ? 'warn' : 'ok') + '">' + money(sh.cash_diff) + '</b>']), 'class="click" data-z="' + sh.id + '"', H)), { stack: true, empty: 'ما فيه ورديات مقفلة' });
  }

  // ---------- صفحة الكاشير ----------
  function page(r) {
    const adm = can('admin'), op = me().role !== 'accountant', sh = shiftOn(r.id), l = staffOf(r.id), T = today().filter(s => regOfSale(s) === r.id), may = mayUse(r) && op && r.active; const H = ['الموظف', 'الصلاحية', 'فواتير اليوم', 'مبيعات اليوم'].concat(adm ? [''] : []);
    const mine = s => T.filter(x => x.salesperson_id === s.id); const no = T.filter(x => !x.salesperson_id);
    return K.head('<button class="lnk back" id="bk">الكاشيرات</button> ' + esc(r.name), esc(branchName(r.branch_id)) + (r.active ? '' : '، موقوف'), (may && !adm ? sh ? '<button class="btn pri" data-go="' + r.id + '">' + icon('pos') + 'نقطة البيع</button>' : '<button class="btn gold" data-open="' + r.id + '">فتح الكاشير</button>' : '') + (op && r.active ? '<button class="btn" id="sgOne">' + icon('qr') + 'ورقة الباركود</button>' : '') + (adm ? '<button class="btn" id="edRg">تعديل الكاشير</button>' : '')) +
      '<div class="rpage"><div class="card"><div class="row between" style="margin-bottom:10px"><h2>موظفو الكاشير</h2>' + (adm ? '<div class="row"><button class="btn sm" data-as="' + r.id + '">إسناد موظفين</button><button class="btn sm pri" id="nwS">' + icon('plus') + 'موظف جديد</button></div>' : '') + '</div>' +
      (l.length ? table(H, l.map(s => { const x = mine(s); return tr(['<span class="row" style="flex-wrap:nowrap;gap:10px">' + av(s) + '<span><b>' + esc(s.full_name) + '</b>' + (API.live && !s.email ? '<br><span class="small mute">بدون حساب دخول</span>' : '') + '</span></span>', ROLE[s.role], '<span class="num">' + x.filter(z => z.kind === 'invoice').length + '</span>', '<b class="num">' + money(net(x)) + '</b>'].concat(adm ? ['<button class="btn sm ghost" data-un="' + s.id + '">إزالة</button>'] : []), '', H); }), { stack: true }) + (no.length ? '<p class="small mute" style="margin:10px 0 0">فواتير اليوم بدون بائع: <b class="num">' + no.filter(z => z.kind === 'invoice').length + '</b> بمبلغ <b class="num">' + money(net(no)) + '</b></p>' : '') : '<div class="empty">ما انسند موظفين لهذا الكاشير، فكل موظفي الفرع يقدرون يبيعون عليه.' + (adm ? ' اضغط «إسناد موظفين» أو أضف موظف جديد.' : '') + '</div>') + '</div>' +
      '<div class="card stack"><div class="row between"><h2>الوردية الحالية</h2>' + (sh ? '<span class="tag ok">مفتوح</span>' : '<span class="tag">مقفل</span>') + '</div>' + (sh ? '<div class="small mute"><span class="num">' + esc(sh.no) + '</span>، فتحه ' + esc(staffName(sh.opened_by)) + '<br>' + dt(sh.opened_at) + '</div>' + K.shiftTot(sh, API.shiftSummary(st(), sh)) + '<div class="row">' + (op && !adm ? '<button class="btn sm" data-w="' + sh.id + '">استلام نقد</button>' : '') + '<button class="btn sm" data-mv="' + sh.id + '">الحركة</button>' + (adm ? '<button class="btn sm" data-z="' + sh.id + '">تقرير الوردية</button>' : '<button class="btn sm" data-ex="' + sh.id + '">مصروف</button>') + (op && !adm ? '<button class="btn sm pri" style="flex:1 0 100%" data-cl="' + sh.id + '">إقفال الكاشير</button>' : '') + '</div>' : '<p class="mute" style="margin:0">' + (adm ? 'الكاشير مقفل. الفرع يفتحه من حسابه.' : 'افتح الكاشير عشان تبدأ البيع.') + '</p>') + '</div></div>' +
      '<div class="card" style="margin-top:16px"><h2>الورديات السابقة</h2>' + hist(st().shifts.filter(s => s.register_id === r.id && s.status === 'closed').sort((a, b) => b.closed_at < a.closed_at ? -1 : 1).slice(0, 40)) + '</div>';
  }
  Views.shifts_bind = m => {
    const S = id => st().shifts.find(s => s.id === id), on = (a, f) => $$('[data-' + a + ']', m).forEach(b => b.onclick = () => f(b.dataset[a])), one = (id, f) => { const b = $(id, m); if (b) b.onclick = f; };
    on('rg', id => { ui.rg = id; render(); window.scrollTo(0, 0); }); on('open', openShiftDialog); on('cl', id => K.closeShiftDialog(S(id))); on('w', id => K.cashMoveDialog(S(id), 'withdrawal')); on('mv', id => K.shiftDialog(S(id))); on('ex', id => K.expenseDialog(S(id))); on('z', id => K.zReport(S(id)));
    on('go', id => { useReg(reg(id)); K.resetCart(); location.hash = 'pos'; }); on('as', id => assign(reg(id)));
    one('#bk', () => { ui.rg = null; render(); }); one('#newRg', () => regDialog()); one('#sgAll', () => K.signDialog(visibleBranches().flatMap(b => regsOf(b.id)))); one('#sgOne', () => K.signDialog([reg(ui.rg)])); one('#edRg', () => regDialog(reg(ui.rg))); one('#nwS', () => K.staffDialog(null, reg(ui.rg)));
    on('un', async id => { const r = reg(ui.rg); try { await run('set_register_staff', r.id, staffOf(r.id).map(s => s.id).filter(x => x !== id)); toast('انشال من ' + r.name); render(); } catch (e) { } });
  };
  document.addEventListener('click', e => { if (e.target.closest('#nav a[data-v="shifts"]') && App.view === 'shifts' && ui.rg) { ui.rg = null; render(); } });

  // ---------- ورقة الباركود الثابتة: تنحط على طاولة الكاشير والزبون يمسحها ----------
  const signUrl = r => new URL('c.html?r=' + (r.qr_code || ''), location.href.split(/[?#]/)[0]).href;
  const cleanB = r => branchName(r.branch_id).replace(/[()]/g, ' ').replace(/\s+/g, ' ').trim();
  const signHTML = r => '<div class="sgn" translate="no"><img class="sgbg" src="img/sign-silk.jpg" alt=""><div class="sgin"><img class="sglg" src="img/logo.png" alt=""><h1>فاتورتك على جوالك</h1><p>بدون ورق وبدون تطبيق</p><div class="sgq"><div data-qr="1"></div></div><div class="sgs">' + [['1', 'قل للكاشير:', 'أبيها على جوالي'], ['2', 'امسح الباركود', 'بالكاميرا'], ['3', 'احفظ', 'فاتورتك']].map(x => '<div><i>' + x[0] + '</i><b>' + x[1] + '<br>' + x[2] + '</b></div>').join('') + '</div><div class="sgf">' + esc(cleanB(r)) + '</div></div></div>';
  const signFont = () => Promise.all([600, 700].map(w => document.fonts.load(w + ' 40px Messiri', 'فاتورتك 123').catch(() => 0)));
  const signQR = (root, L) => root.querySelectorAll('[data-qr]').forEach((q, i) => K.makeQR(q, signUrl(L[i])));
  K.signDialog = L => {
    L = L.filter(r => r && r.active); if (!L.length) return toast('ما فيه كاشير شغال', true); if (L.some(r => !r.qr_code)) return toast(API.live ? 'حدّث الصفحة وجرب مرة ثانية' : 'الورقة تطلع في النظام الحقيقي', true);
    let k = 0; const adm = can('admin'), html = l => l.map(signHTML).join('');
    const d = modal('<div class="row between"><div><h2>ورقة باركود الفاتورة</h2><span class="mute small">اطبعها مرة وحدة وحطها على طاولة الكاشير</span></div><button class="btn sm ghost" data-close>إغلاق</button></div>' + (L.length > 1 ? '<div class="chips" id="sgc">' + L.map((r, i) => '<button class="chip" data-i="' + i + '">' + esc(cleanB(r)) + (L.filter(x => x.branch_id === r.branch_id).length > 1 ? '، ' + esc(r.name) : '') + '</button>').join('') + '</div>' : '') + '<div class="sgv"><div id="sgp"></div></div><p class="small mute" style="margin:0">ورقة وحدة لكل كاشير. بعد البيع اضغط «على جواله»، ويمسح الزبون الورقة وتنفتح له الفاتورة.</p><div class="row end">' + (adm && API.live ? '<button class="btn ghost danger" id="sgr" style="margin-inline-end:auto">تغيير الباركود</button>' : '') + '<button class="btn" id="sgd">' + icon('down') + 'تحميل PDF' + (L.length > 1 ? ' للكل' : '') + '</button><button class="btn pri" id="sgw">' + icon('print') + 'طباعة</button></div>', { noFocus: true });
    const draw = () => { $('#sgp', d.el).innerHTML = signHTML(L[k]); signQR($('#sgp', d.el), [L[k]]); $$('[data-i]', d.el).forEach(b => b.classList.toggle('on', +b.dataset.i === k)); }; $$('[data-i]', d.el).forEach(b => b.onclick = () => { k = +b.dataset.i; draw(); }); draw();
    $('#sgw', d.el).onclick = () => K.printHTML(signHTML(L[k]), 'a4', b => signQR(b, [L[k]]));
    $('#sgd', d.el).onclick = async e => { const b = e.currentTarget; b.disabled = true; try { await signFont(); K.saveFile(await K.buildPDF(await K.snap(html(L), 3, h => signQR(h, L)), 'QR')); toast('نزلت الورقة PDF'); } catch (x) { console.error(x); toast('تعذر تجهيز الملف، جرّب مرة ثانية', true); } b.disabled = false; };
    const x = $('#sgr', d.el); if (x) x.onclick = () => { const r = L[k], c = modal('<h2>تغيير باركود ' + esc(cleanB(r)) + '؟</h2><p class="mute" style="margin:0">الورقة الحالية توقف على طول، ولازم تطبع الجديدة.</p><div class="row end"><button class="btn" data-close>رجوع</button><button class="btn danger" id="y">غيّره</button></div>', { noFocus: true }); $('#y', c.el).onclick = async () => { try { r.qr_code = await run('register_qr_reset', r.id); c.close(); draw(); toast('تغيّر الباركود، اطبع الورقة الجديدة'); } catch (e) { /* */ } }; };
  };

  function regDialog(r) {
    const bs = st().branches.filter(b => b.active !== false); const next = bid => { for (let i = 1; ; i++) if (!regsOf(bid, true).some(x => x.name === 'الكاشير ' + i)) return 'الكاشير ' + i; };
    const d = modal('<h2>' + (r ? 'تعديل الكاشير' : 'كاشير جديد') + '</h2>' + (r ? '<p class="mute" style="margin:0">' + esc(branchName(r.branch_id)) + '</p>' : '<label class="f">الفرع<select id="rb">' + bs.map(b => '<option value="' + b.id + '">' + esc(b.name) + '</option>').join('') + '</select></label>') + '<label class="f">اسم الكاشير<input id="rn" maxlength="40" value="' + esc(r ? r.name : next(bs[0].id)) + '"></label>' + (r ? '<label class="sw-row"><span>شغال</span><input type="checkbox" role="switch" id="ra"' + (r.active ? ' checked' : '') + '></label>' : '') + '<div class="row end">' + (r && !st().shifts.some(s => s.register_id === r.id) ? '<button class="btn danger" id="dl" style="margin-inline-end:auto">حذف</button>' : '') + '<button class="btn" data-close>إلغاء</button><button class="btn pri" id="ok">حفظ</button></div>');
    const b = $('#rb', d.el), n = $('#rn', d.el); if (b) b.onchange = () => { if (/^الكاشير \d+$/.test(n.value)) n.value = next(b.value); };
    $('#ok', d.el).onclick = async () => { try { const x = await run('save_register', { id: r ? r.id : null, branch_id: r ? r.branch_id : b.value, name: n.value.trim(), active: r ? $('#ra', d.el).checked : true }); d.close(); toast(r ? 'انحفظ' : 'انضاف الكاشير، أسند له موظفين'); ui.rg = x.id; render(); } catch (e) { } };
    const dl = $('#dl', d.el); if (dl) dl.onclick = async () => { try { await run('delete_register', r.id); d.close(); ui.rg = null; toast('انحذف الكاشير'); render(); } catch (e) { } };
  }
  // ---------- إسناد الموظفين ----------
  function assign(r) {
    const on = new Set(staffOf(r.id).map(s => s.id)); const all = st().staff.filter(s => s.active && SELL.includes(s.role)).sort(order); const here = all.filter(s => worksIn(s, r.branch_id)), out = all.filter(s => !worksIn(s, r.branch_id));
    const row = s => { const o = (st().register_staff || []).filter(x => x.staff_id === s.id && x.register_id !== r.id).map(x => reg(x.register_id)).filter(Boolean); return '<label class="asrow"><input type="checkbox" data-s="' + s.id + '"' + (on.has(s.id) ? ' checked' : '') + '>' + av(s) + '<span><b>' + esc(s.full_name) + '</b><span class="small mute">' + ROLE[s.role] + (s.branch_id !== r.branch_id ? '، فرعه الأساسي ' + esc(branchName(s.branch_id)) : o.length ? '، مسند أيضاً لـ ' + esc(o.map(x => x.name).join('، ')) : '') + '</span></span></label>'; };
    const d = modal('<div class="row between"><div><h2>موظفو ' + esc(r.name) + '</h2><span class="mute small">' + esc(branchName(r.branch_id)) + '</span></div><button class="btn sm" id="nw">' + icon('plus') + 'موظف جديد</button></div>' + (all.length ? '<div class="stack" style="max-height:56vh;overflow-y:auto">' + (here.length ? '<div>' + here.map(row).join('') + '</div>' : '<p class="mute" style="margin:0">ما فيه موظفين في هذا الفرع.</p>') + (out.length ? '<details' + (here.length ? '' : ' open') + '><summary>موظفو الفروع الثانية (<span class="num">' + out.length + '</span>)</summary><p class="small mute" style="margin:8px 0">البائع يبيع في الفرعين ويبقى فرعه الأساسي. المدير والكاشير ينتقلون إلى ' + esc(branchName(r.branch_id)) + '.</p>' + out.map(row).join('') + '</details>' : '') + '</div>' : '<div class="empty">ما أضفت موظفين بعد. أضف أول موظف من زر «موظف جديد».</div>') + '<div class="row end"><button class="btn" data-close>إلغاء</button><button class="btn pri" id="ok">حفظ</button></div>', { noFocus: true });
    $('#nw', d.el).onclick = () => { d.close(); K.staffDialog(null, r); };
    $('#ok', d.el).onclick = async () => { const l = $$('[data-s]', d.el).filter(c => c.checked).map(c => c.dataset.s); try { await run('set_register_staff', r.id, l); d.close(); toast(l.length ? 'انحفظ موظفو ' + r.name : 'الكاشير مفتوح لكل موظفي الفرع'); render(); } catch (e) { } };
  }
  K.assignStaff = assign;
})();
