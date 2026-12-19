// شاشة الكاشير: ملء الشاشة، سلة محفوظة، تعليق فواتير، خصم، ودفع بلوحة أرقام
(function () {
  'use strict';
  const { $, $$, esc, r2, money, qtyf, digits, App, st, me, isGlobal, branchName, staffName, prod, toast, modal, run, icon, opt, payName, payMethods, render, Views, swatch, beep } = K;
  const ui = App.ui; const key = k => 'kiswa-pos-' + (API.live ? 'live' : 'demo') + '-' + k + '-' + posBranch();
  const load = (k, d) => { try { return JSON.parse(localStorage.getItem(key(k))) || d; } catch (e) { return d; } };
  const save = (k, v) => { try { localStorage.setItem(key(k), JSON.stringify(v)); } catch (e) { /* مساحة */ } };
  const num = v => { const n = +digits(v).replace(',', '.').replace(/[^\d.]/g, ''); return isFinite(n) ? n : 0; };
  const posBranch = () => { if (!isGlobal()) return me().branch_id; const sv = ui.posBranch || K.savedBranch(); return sv && st().branches.some(b => b.id === sv) ? (ui.posBranch = sv) : (ui.posBranch = ((st().shifts.find(s => s.status === 'open') || {}).branch_id || st().branches[0].id)); };
  const whOf = bid => st().warehouses.find(w => w.branch_id === bid && w.active !== false);
  const blank = () => ({ items: [], salesperson_id: '', customer_name: '', customer_phone: '', note: '' });
  let cart = null, cartOf = null;
  function getCart() { const b = posBranch() + me().id; if (!cart || cartOf !== b) { cart = Object.assign(blank(), load('cart', {})); cart.items = cart.items.filter(i => prod(i.product_id).active); cartOf = b; } return cart; }
  const keep = () => save('cart', cart);
  K.cartBusy = () => !!(cart && cart.items.length);
  K.resetCart = () => { cart = null; cartOf = null; };
  const gross = i => r2(i.qty * prod(i.product_id).price);
  const lineT = i => r2(gross(i) - (i.discount || 0));
  function totals() { let t = 0, v = 0, d = 0, g = 0; getCart().items.forEach(i => { const l = lineT(i); t += l; g += gross(i); v += r2(l * 15 / 115); d += +i.discount || 0; }); return { total: r2(t), vat: r2(v), net: r2(t - v), disc: r2(d), gross: r2(g), count: cart.items.length }; }
  const limit = () => me().role === 'cashier' ? +(st().settings.cashier_max_discount_pct || 0) : 100;
  const stockOf = id => { const w = whOf(posBranch()); return w ? (st().stock[w.id] || {})[id] || 0 : 0; };

  // ---------- الرسم ----------
  Views.pos = () => {
    const bid = posBranch(), rg = K.regOf(bid), sh = K.openShiftOf(bid); const held = load('held', []);
    return '<div class="posx"><header class="pbar"><button class="btn icon ghost" id="posMenu" aria-label="القائمة">' + icon('menu') + '</button><span class="wordmark" role="img" aria-label="كسوة قماش"></span>' +
      '<button class="regb" id="posReg" title="تغيير الكاشير"><span class="sdot' + (sh ? '' : ' off') + '"></span><span><b>' + esc(rg ? rg.name : 'بدون كاشير') + '</b><span>' + esc(branchName(bid)) + '</span></span></button>' + '<div class="find">' + icon('scan') + '<input id="posQ" placeholder="امسح الباركود أو اكتب اسم الصنف" autocomplete="off" enterkeyhint="search" value="' + esc(ui.posQ || '') + '"></div><span class="sp"></span>' +
(sh ? '<button class="btn sm" id="posEx" title="تسجيل مصروف من الدرج">' + icon('expenses') + '<span class="lbl">مصروف</span></button><button class="btn sm" id="posHo" title="استلام نقد من الدرج">' + icon('handover') + '<span class="lbl">استلام نقد</span></button><button class="btn sm" id="posSh" title="الوردية المفتوحة">' + icon('shifts') + '<span class="lbl">الوردية</span></button>' : '<button class="btn sm gold" id="openSh">فتح الكاشير</button>') +
      K.syncBtn() + '<button class="btn sm" id="heldB" title="الفواتير المعلقة">' + icon('hold') + '<span class="lbl opt">المعلقة</span>' + (held.length ? '<span class="badge">' + held.length + '</span>' : '') + '</button><button class="btn sm" id="retB" title="مرتجع">' + icon('ret') + '<span class="lbl opt">مرتجع</span></button><button class="btn sm" id="lastB" title="الفواتير">' + icon('invoices') + '<span class="lbl">الفواتير</span></button></header>' +
      '<div class="pbody"><section class="pleft">' + (API.live ? '' : '<div class="demo-bar" style="margin:0">نسخة تجربة ببيانات وهمية.</div>') + '<div class="chips" id="cats"></div><div class="pgrid" id="pg"></div></section><aside class="cart" id="cart" aria-label="الفاتورة"></aside></div><div class="cart-bar"><button class="paybtn" id="showCart"></button></div></div>';
  };
  const norm = s => digits(String(s || '')).toLowerCase().replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').trim();
  function drawGrid() {
    const q = norm(ui.posQ), cat = ui.posCat || ''; const act = st().products.filter(p => p.active);
    const cats = [...new Set(act.map(p => p.category))]; const inCart = {}; getCart().items.forEach(i => inCart[i.product_id] = r2((inCart[i.product_id] || 0) + +i.qty));
    $('#cats').innerHTML = [''].concat(cats).map(x => '<button class="chip' + (cat === x ? ' on' : '') + '" data-cat="' + esc(x) + '">' + esc(x || 'كل الأصناف') + '</button>').join('');
    $$('#cats [data-cat]').forEach(b => b.onclick = () => { ui.posCat = b.dataset.cat; drawGrid(); });
    const words = q.split(/\s+/).filter(Boolean); const list = act.filter(p => (!cat || p.category === cat) && words.every(w => norm(p.name + ' ' + p.sku + ' ' + (p.barcode || '')).includes(w)));
    // ألوان الصنف الواحد تظهر ببطاقة واحدة
    const gm = new Map(); list.forEach(p => { const k = p.model_id || p.id; gm.has(k) ? gm.get(k).push(p) : gm.set(k, [p]); }); const cards = [...gm.values()];
    $('#pg').innerHTML = cards.length ? cards.slice(0, 400).map(v => {
      const p = v[0], many = v.length > 1, s = r2(v.reduce((a, x) => a + Math.max(0, stockOf(x.id)), 0)), c = r2(v.reduce((a, x) => a + (inCart[x.id] || 0), 0)), ps = v.map(x => +x.price), lo = Math.min(...ps), hi = Math.max(...ps); const im = many ? (p.images || [])[0] || (v.find(x => x.image_url) || {}).image_url : p.image_url; const cols = [...new Map(v.filter(x => x.color).map(x => [x.color, x])).values()];
      return '<button class="prod' + (s <= 0 ? ' out' : '') + '" data-p="' + p.id + '"' + (many ? ' data-many="1"' : '') + '>' + swatch(Object.assign({}, p, { image_url: im }), c ? '<span class="q num">' + qtyf(c) + '</span>' : '') + '<span class="b"><b>' + esc(many ? p.model_name : p.name) + '</b>' + (many ? '<span class="dots">' + cols.slice(0, 6).map(x => '<i class="cdot' + (x.color_hex ? '' : ' none') + '"' + (x.color_hex ? ' style="background:' + esc(x.color_hex) + '"' : '') + '></i>').join('') + '<span class="small mute">' + (cols.length > 6 ? '+' + (cols.length - 6) : cols.length ? '' : v.length + ' مقاسات') + '</span></span>' : '') + '<span class="s"><span>' + (hi > lo ? '<span class="small mute">من </span>' : '') + '<span class="p num">' + money(lo) + '</span></span><span class="small mute">' + (s <= 0 ? 'نفد' : '<span class="num">' + qtyf(s) + '</span> ' + esc(p.unit)) + '</span></span></span></button>';
    }).join('') : '<div class="empty" style="grid-column:1/-1">ما لقينا صنف بهذا الاسم. جرّب كلمة أقصر أو امسح الباركود.</div>';
    $$('#pg [data-p]').forEach(b => b.onclick = () => b.dataset.many ? colorDialog(gm.get(prod(b.dataset.p).model_id)) : pick(prod(b.dataset.p)));
  }
  // موظفو الكاشير ظاهرين على الفاتورة: ضغطة وحدة تحدد البائع
  function sellerBar(c, need) {
    const l = K.sellers(posBranch()), sp = c.salesperson_id; const show = sp && !l.some(s => s.id === sp) ? l.concat(st().staff.filter(s => s.id === sp)) : l;
    return '<div class="sellers' + (need ? ' need' : '') + '"><span class="small">' + (need ? 'اختر البائع' : 'البائع') + '</span><div class="sl">' + show.map(s => '<button data-sp="' + s.id + '" class="' + (s.id === sp ? 'on' : '') + '" aria-pressed="' + (s.id === sp) + '">' + esc(K.shortName(s.full_name)) + '</button>').join('') + '<button id="spB" class="more">' + (show.length ? 'غيرهم' : 'اختيار') + '</button></div></div>';
  }
  function drawCart() {
    const c = getCart(), t = totals(), sh = K.openShiftOf(posBranch()), o = opt(); const sp = c.salesperson_id; const needSp = o.requireSales && !sp && c.items.length;
    $('#cart').innerHTML = '<div class="ch"><button class="btn icon ghost sm" id="hideCart" aria-label="رجوع للأصناف" style="display:none">' + icon('back') + '</button><h2 style="flex:1">الفاتورة ' + (t.count ? '<span class="mute small">' + t.count + ' صنف</span>' : '') + '</h2><button class="btn sm" id="newInv">' + icon('plus') + 'فاتورة جديدة</button><button class="btn sm ghost" id="hold"' + (t.count ? '' : ' disabled') + '>تعليق</button><button class="btn sm ghost danger" id="clr"' + (t.count ? '' : ' disabled') + '>إلغاء</button></div>' +
      '<div class="meta">' + sellerBar(c, needSp) + '<button class="pick-b' + (c.customer_name || c.customer_phone ? ' set' : '') + '" id="cuB">' + icon('mine') + '<span>' + esc(c.customer_name || c.customer_phone || 'العميل') + '</span></button></div>' +
      '<div class="lines" id="lines">' + (c.items.length ? c.items.map((i, k) => { const p = prod(i.product_id); return '<div class="line">' + swatch(p) + '<button class="nm" data-ed="' + k + '"><b>' + esc(p.name) + '</b><span class="small mute"><span class="num">' + money(p.price) + '</span> لكل ' + esc(p.unit) + (i.discount ? ' <span class="ok">خصم <span class="num">' + money(i.discount) + '</span></span>' : '') + '</span></button><span class="lt num">' + money(lineT(i)) + '</span><div class="ctl"><div class="qty"><button data-dec="' + k + '" aria-label="إنقاص">−</button><button class="v num" data-ed="' + k + '" aria-label="تعديل الكمية">' + qtyf(i.qty) + '</button><button data-inc="' + k + '" aria-label="زيادة">+</button></div><button class="ib del" data-del="' + k + '" aria-label="حذف ' + esc(p.name) + '" title="حذف">' + icon('trash') + '</button></div></div>'; }).join('') : '<div class="empty blank">' + icon('scan') + '<b>الفاتورة فاضية</b><span>امسح الباركود أو اختر صنف من القائمة</span></div>') + '</div>' +
      '<div class="sum"><div class="row"><button class="btn sm" id="dcB"' + (t.count ? '' : ' disabled') + '>' + icon('percent') + 'خصم على الفاتورة</button><button class="btn sm" id="ntB">' + icon('note') + (c.note ? 'الملاحظة مكتوبة' : 'ملاحظة') + '</button></div><div class="tot">' + (t.disc ? '<span>قبل الخصم</span><span class="num">' + money(t.gross) + '</span><span class="ok">الخصم</span><span class="num ok">' + money(t.disc) + '</span>' : '') + '<span>قبل الضريبة</span><span class="num">' + money(t.net) + '</span><span>الضريبة 15%</span><span class="num">' + money(t.vat) + '</span></div>' +
      '<button class="paybtn" id="pay"' + (t.count && sh ? '' : ' disabled') + '><span>' + (sh ? 'الدفع' : 'افتح الكاشير أولاً') + '</span><span class="num">' + money(t.total) + '</span></button></div>';
    $('#showCart').innerHTML = '<span>الفاتورة ' + (t.count ? '(' + t.count + ')' : '') + '</span><span class="num">' + money(t.total) + '</span>';
    const by = (a, f) => $$('#cart [data-' + a + ']').forEach(b => b.onclick = () => f(+b.dataset[a]));
    by('inc', k => { const i = c.items[k]; i.qty = r2(+i.qty + 1); refit(i); changed(); }); by('dec', k => { const i = c.items[k]; i.qty = r2(+i.qty - 1); if (i.qty <= 0) c.items.splice(k, 1); else refit(i); changed(); });
    by('del', k => { c.items.splice(k, 1); changed(); }); by('ed', k => lineDialog(k));
    $('#hold').onclick = hold; $('#newInv').onclick = () => { if (c.items.length) hold(); else { cart = blank(); changed(); } }; $$('#cart [data-sp]').forEach(b => b.onclick = () => { c.salesperson_id = c.salesperson_id === b.dataset.sp ? '' : b.dataset.sp; changed(); }); $('#clr').onclick = () => { const old = JSON.stringify(c); cart = blank(); changed(); undo('انلغت الفاتورة', () => { cart = JSON.parse(old); changed(); }); };
    $('#spB').onclick = salesDialog; $('#cuB').onclick = customerDialog; $('#dcB').onclick = discountDialog; $('#ntB').onclick = noteDialog; $('#pay').onclick = payDialog;
    const hc = $('#hideCart'); hc.style.display = window.innerWidth <= 820 ? '' : 'none'; hc.onclick = () => $('#cart').classList.remove('open'); $('#showCart').onclick = () => $('#cart').classList.add('open');
  }
  function changed() { keep(); drawCart(); drawGrid(); }
  function undo(msg, f) { const t = toast(msg); const b = document.createElement('button'); b.className = 'btn sm'; b.style.cssText = 'margin-inline-start:12px;color:var(--ink)'; b.textContent = 'تراجع'; b.onclick = () => { t.remove(); f(); }; t.appendChild(b); }
  // الخصم المحفوظ نسبة: يتغير مع الكمية
  function refit(i) { if (i.pct) i.discount = floor2(gross(i) * i.pct / 100); else if (i.discount > floor2(gross(i) * limit() / 100)) i.discount = floor2(gross(i) * limit() / 100); }
  const floor2 = n => Math.floor(n * 100 + 1e-6) / 100;

  function add(p, qty) {
    const c = getCart(); const ex = c.items.find(i => i.product_id === p.id); if (ex) { ex.qty = r2(+ex.qty + qty); refit(ex); } else c.items.push({ product_id: p.id, qty, discount: 0 });
    beep(true); const left = stockOf(p.id) - c.items.find(i => i.product_id === p.id).qty; if (left < 0 && !st().settings.allow_negative_stock) toast('المتوفر من ' + p.name + ' أقل من الكمية المطلوبة', true);
    changed(); const l = $('#lines'); if (l) l.scrollTop = ex ? l.scrollTop : l.scrollHeight;
  }
  function colorDialog(v) {
    const p = v[0], one = new Set(v.map(x => +x.price)).size === 1; const d = modal('<div class="row between"><div><h2>' + esc(p.model_name) + '</h2>' + (one ? '<span class="mute small"><span class="num">' + money(p.price) + '</span> ر.س لكل ' + esc(p.unit) + '</span>' : '') + '</div><button class="btn sm ghost" data-close>إلغاء</button></div><div class="vpick">' + v.map(x => { const s = stockOf(x.id); return '<button data-v="' + x.id + '" class="' + (s <= 0 ? 'out' : '') + '">' + swatch(x) + '<span><b>' + esc([x.color, x.size].filter(Boolean).join('، ') || x.name) + '</b><span class="small mute">' + (one ? '' : '<b class="num" style="display:inline">' + money(x.price) + '</b>، ') + (s <= 0 ? 'نفد' : '<span class="num">' + qtyf(s) + '</span> ' + esc(x.unit)) + '</span></span></button>'; }).join('') + '</div>', { wide: v.length > 6, noFocus: true });
    $$('[data-v]', d.el).forEach(b => b.onclick = () => { d.close(); pick(prod(b.dataset.v)); });
  }
  function pick(p) { p.unit === 'متر' ? padDialog(p.name, 'عدد الأمتار', 1, [0.5, 1, 1.5, 2, 2.5, 3, 4, 5], v => add(p, v), '<p class="mute" style="margin:0">سعر المتر <b class="num">' + money(p.price) + '</b> ر.س، والمتوفر <b class="num">' + qtyf(stockOf(p.id)) + '</b> متر</p>') : add(p, 1); }

  // ---------- لوحة الأرقام ----------
  const PAD = '<div class="pad">' + ['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', '⌫'].map(x => '<button type="button" data-k="' + x + '"' + (x === '⌫' ? ' aria-label="مسح رقم"' : '') + '>' + x + '</button>').join('') + '</div>';
  function typer(get, set) { let fresh = true; const f = k => { let v = fresh ? '' : String(get()); if (k === '⌫') v = fresh ? '' : v.slice(0, -1); else if (k === '.') { if (!v.includes('.')) v = (v || '0') + '.'; } else if (!/\.\d\d$/.test(v) && v.length < 9) v = v === '0' ? k : v + k; fresh = false; set(v); }; f.reset = () => { fresh = true; }; f.typed = () => { fresh = false; }; return f; }
  function padDialog(title, label, val, quick, done, info) {
    const d = modal('<h2>' + esc(title) + '</h2>' + (info || '') + '<div class="pay" style="grid-template-columns:minmax(0,1fr) minmax(0,1fr)"><div class="stack"><label class="f">' + label + '<input id="pv" inputmode="decimal" value="' + qtyf(val).replace(/,/g, '') + '" style="font-size:26px;font-weight:700;text-align:center;min-height:60px" dir="ltr"></label><div class="chips" style="flex-wrap:wrap">' + quick.map(x => '<button class="chip" data-qv="' + x + '">' + x + '</button>').join('') + '</div></div>' + PAD + '</div><div class="row end"><button class="btn" data-close>إلغاء</button><button class="btn pri" id="ok" style="min-width:140px">تأكيد</button></div>');
    const i = $('#pv', d.el); const t = typer(() => i.value, v => { i.value = v; }); i.oninput = () => t.typed(); setTimeout(() => i.select(), 40);
    $$('[data-k]', d.el).forEach(b => b.onclick = () => t(b.dataset.k)); $$('[data-qv]', d.el).forEach(b => b.onclick = () => { d.close(); done(+b.dataset.qv); });
    const ok = () => { const v = r2(num(i.value)); if (!(v > 0)) return toast('اكتب رقم أكبر من صفر', true); d.close(); done(v); }; $('#ok', d.el).onclick = ok; i.onkeydown = e => { if (e.key === 'Enter') ok(); };
  }
  function lineDialog(k) {
    const c = getCart(), i = c.items[k], p = prod(i.product_id), lim = limit(); let pct = i.pct || 0;
    const d = modal('<div class="row">' + swatch(p, '', 'width:52px;height:52px;border-radius:10px') + '<div style="flex:1"><h2>' + esc(p.name) + '</h2><span class="mute small"><span class="num">' + money(p.price) + '</span> ر.س لكل ' + esc(p.unit) + '، المتوفر <span class="num">' + qtyf(stockOf(p.id)) + '</span></span></div></div><div class="grid g2"><label class="f">الكمية (' + esc(p.unit) + ')<input id="lq" inputmode="decimal" dir="ltr" value="' + String(i.qty) + '"></label><label class="f">الخصم على الصنف (ر.س)<input id="ld" inputmode="decimal" dir="ltr" value="' + (i.discount || '') + '" placeholder="0.00"></label></div>' +
      '<div class="chips">' + [5, 10, 15, 20, 25].filter(x => x <= lim).map(x => '<button class="chip" data-pc="' + x + '">خصم ' + x + '%</button>').join('') + '<button class="chip" data-pc="0">بدون خصم</button></div>' + (lim < 100 ? '<p class="mute small" style="margin:0">أقصى خصم لك ' + lim + '%. الأكثر يحتاج مدير الفرع.</p>' : '') + '<div class="chg"><span>إجمالي الصنف</span><span class="num" id="lt"></span></div><div class="row between"><button class="btn danger" id="dl">حذف الصنف</button><div class="row"><button class="btn" data-close>إلغاء</button><button class="btn pri" id="ok">حفظ</button></div></div>');
    const Q = $('#lq', d.el), D = $('#ld', d.el); const g = () => r2(num(Q.value) * p.price); const upd = () => { if (pct) D.value = floor2(g() * pct / 100) || ''; $('#lt', d.el).textContent = money(g() - num(D.value)); };
    Q.oninput = upd; D.oninput = () => { pct = 0; upd(); }; $$('[data-pc]', d.el).forEach(b => b.onclick = () => { pct = +b.dataset.pc; if (!pct) D.value = ''; upd(); }); upd();
    $('#dl', d.el).onclick = () => { c.items.splice(k, 1); d.close(); changed(); };
    $('#ok', d.el).onclick = () => { const q = p.unit === 'متر' ? r2(num(Q.value)) : num(Q.value), x = r2(num(D.value)); if (!(q > 0)) return toast('الكمية لازم أكبر من صفر', true); if (p.unit !== 'متر' && q !== Math.round(q)) return toast('الكمية لازم عدد صحيح لهذا الصنف', true); if (x > r2(q * p.price)) return toast('الخصم أكبر من قيمة الصنف', true); if (x > r2(q * p.price * lim / 100)) return toast('الخصم يتجاوز ' + lim + '% المسموحة لك', true); Object.assign(i, { qty: q, discount: x, pct }); d.close(); changed(); };
  }
  function discountDialog() {
    const c = getCart(), t = totals(), lim = limit();
    const d = modal('<h2>خصم على كامل الفاتورة</h2><p class="mute" style="margin:0">قيمة الفاتورة قبل الخصم <b class="num">' + money(t.gross) + '</b> ر.س. يتوزع الخصم على الأصناف.' + (lim < 100 ? ' أقصى خصم لك ' + lim + '%.' : '') + '</p><div class="chips">' + [5, 10, 15, 20, 25, 30].filter(x => x <= lim).map(x => '<button class="chip" data-pc="' + x + '">' + x + '%</button>').join('') + '</div><label class="f">أو اكتب مبلغ الخصم (ر.س)<input id="dv" inputmode="decimal" dir="ltr" placeholder="0.00"></label><div class="row between"><button class="btn danger" id="rm">إزالة الخصم</button><div class="row"><button class="btn" data-close>إلغاء</button><button class="btn pri" id="ok">تطبيق المبلغ</button></div></div>');
    const pctAll = x => { c.items.forEach(i => { i.pct = x; i.discount = floor2(gross(i) * x / 100); }); d.close(); changed(); };
    $$('[data-pc]', d.el).forEach(b => b.onclick = () => pctAll(+b.dataset.pc)); $('#rm', d.el).onclick = () => pctAll(0);
    $('#ok', d.el).onclick = () => {
      const a = r2(num($('#dv', d.el).value)); if (!(a > 0)) return toast('اكتب مبلغ الخصم', true); if (a > r2(t.gross * lim / 100)) return toast('الخصم يتجاوز الحد المسموح لك (' + money(t.gross * lim / 100) + ')', true);
      c.items.forEach(i => { i.pct = 0; i.discount = floor2(gross(i) * a / t.gross); }); let left = Math.round((a - c.items.reduce((s, i) => s + i.discount, 0)) * 100);
      for (const i of c.items) { while (left > 0 && i.discount + 0.01 <= floor2(gross(i) * lim / 100) + 1e-9) { i.discount = r2(i.discount + 0.01); left--; } } d.close(); changed();
    };
  }
  function noteDialog() { const c = getCart(); const d = modal('<h2>ملاحظة على الفاتورة</h2><label class="f">تظهر للعميل في الفاتورة<input id="nt" maxlength="160" value="' + esc(c.note || '') + '"></label><div class="row end"><button class="btn" data-close>إلغاء</button><button class="btn pri" id="ok">حفظ</button></div>'); $('#ok', d.el).onclick = () => { c.note = $('#nt', d.el).value.trim(); d.close(); changed(); }; }
  function salesDialog() {
    const c = getCart(), bid = posBranch(), rg = K.regOf(bid), mine = rg ? K.staffOf(rg.id) : [], rest = K.branchStaff(bid).filter(s => !mine.includes(s)); const U = l => '<div class="ulist">' + l.map(s => '<button class="ubtn" data-s="' + s.id + '"><b>' + esc(s.full_name) + '</b><span>' + K.ROLE[s.role] + '</span></button>').join('') + '</div>';
    const d = modal('<div class="row between"><h2>البائع</h2>' + (K.can('admin') && rg ? '<button class="btn sm" id="nsp">' + icon('plus') + 'موظف جديد</button>' : '') + '</div><p class="mute small" style="margin:0">الفاتورة والعمولة تنحسب للبائع المختار.</p>' + (mine.length ? '<h3 class="small mute" style="margin:0">موظفو ' + esc(rg.name) + '</h3>' + U(mine) : '') + (rest.length ? (mine.length ? '<h3 class="small mute" style="margin:0">باقي موظفي الفرع</h3>' : '') + U(rest) : '') + (mine.length + rest.length ? '' : '<div class="empty">ما فيه موظفين في هذا الفرع.' + (K.can('admin') ? ' أضف أول موظف من زر «موظف جديد».' : ' المالك يضيفهم من شاشة الكاشيرات.') + '</div>') + '<div class="row end"><button class="btn" data-s="">بدون بائع</button></div>', { noFocus: true }); const ns = $('#nsp', d.el); if (ns) ns.onclick = () => { d.close(); K.staffDialog(null, rg); };
    $$('[data-s]', d.el).forEach(b => b.onclick = () => { c.salesperson_id = b.dataset.s; d.close(); changed(); });
  }
  function customerDialog() {
    const c = getCart(); const seen = new Map(); st().sales.forEach(s => { if (s.customer_phone || s.customer_name) { const k = s.customer_phone || s.customer_name; const o = seen.get(k) || { n: 0 }; seen.set(k, { name: s.customer_name || o.name, phone: s.customer_phone, n: o.n + (s.kind === 'invoice' ? 1 : 0) }); } });
    const d = modal('<h2>العميل</h2><div class="grid g2"><label class="f">الجوال<input id="cp" inputmode="tel" dir="ltr" placeholder="05xxxxxxxx" value="' + esc(c.customer_phone) + '"></label><label class="f">الاسم<input id="cn" value="' + esc(c.customer_name) + '"></label></div><div class="ulist" id="cs"></div><div class="row between"><button class="btn danger" id="rm">بدون عميل</button><div class="row"><button class="btn" data-close>إلغاء</button><button class="btn pri" id="ok">حفظ</button></div></div>');
    const P = $('#cp', d.el), Nm = $('#cn', d.el); const look = () => { const a = digits(P.value), b = norm(Nm.value); const l = a.length < 3 && b.length < 2 ? [] : [...seen.values()].filter(x => (a.length >= 3 && (x.phone || '').includes(a)) || (b.length >= 2 && norm(x.name).includes(b))).slice(0, 6); $('#cs', d.el).innerHTML = l.map((x, i) => '<button class="ubtn" data-i="' + i + '"><b>' + esc(x.name || x.phone) + '</b><span class="num">' + esc(x.phone || '') + '</span> <span>' + x.n + ' فاتورة</span></button>').join(''); $$('[data-i]', d.el).forEach(z => z.onclick = () => { P.value = l[z.dataset.i].phone || ''; Nm.value = l[z.dataset.i].name || ''; }); };
    P.oninput = Nm.oninput = look; const set = (p, n) => { c.customer_phone = p; c.customer_name = n; d.close(); changed(); };
    $('#rm', d.el).onclick = () => set('', ''); $('#ok', d.el).onclick = () => { const p = digits(P.value).replace(/[^\d+]/g, ''); if (p && !/^\+?\d{9,15}$/.test(p)) return toast('رقم الجوال غير صحيح', true); set(p, Nm.value.trim()); };
  }

  // ---------- المعلقة ----------
  function hold() { const c = getCart(); const h = load('held', []); h.unshift({ at: new Date().toISOString(), by: me().full_name, total: totals().total, c }); save('held', h.slice(0, 30)); cart = blank(); keep(); toast('انحفظت الفاتورة في المعلقة'); render(); }
  function heldDialog() {
    const h = load('held', []); const d = modal('<div class="row between"><h2>الفواتير المعلقة</h2><button class="btn sm ghost" data-close>إغلاق</button></div>' + (h.length ? '<div class="stack">' + h.map((x, i) => '<div class="prow" style="cursor:default"><div><b>' + esc(x.c.customer_name || x.c.customer_phone || x.c.items.map(z => prod(z.product_id).name).slice(0, 2).join('، ')) + '</b><div class="small mute">' + K.dt(x.at) + ' ' + esc(x.by) + '، ' + x.c.items.length + ' صنف</div></div><span class="num">' + money(x.total) + '</span><div class="row"><button class="btn sm pri" data-re="' + i + '">استكمال</button><button class="btn sm ghost danger" data-rm="' + i + '">حذف</button></div></div>').join('') + '</div>' : '<div class="empty">ما فيه فواتير معلقة. زر «تعليق» يحفظ الفاتورة الحالية لين يرجع العميل.</div>'), { noFocus: true });
    $$('[data-re]', d.el).forEach(b => b.onclick = () => { const x = h.splice(b.dataset.re, 1)[0]; if (getCart().items.length) h.unshift({ at: new Date().toISOString(), by: me().full_name, total: totals().total, c: cart }); save('held', h); cart = Object.assign(blank(), x.c); keep(); d.close(); render(); });
    $$('[data-rm]', d.el).forEach(b => b.onclick = () => { h.splice(b.dataset.rm, 1); save('held', h); d.close(); render(); heldDialog(); });
  }

  // ---------- الدفع ----------
  const KIND = { cash: 'cash', card: 'card', wallet: 'wallet', transfer: 'bank', installment: 'split' };
  function payDialog() {
    const c = getCart(), o = opt(), bid = posBranch(); if (o.requireSales && !c.salesperson_id) { toast('اختر البائع أولاً', true); return salesDialog(); }
    const total = totals().total, ms = payMethods(); const kind = m => (ms.find(x => x.code === m) || {}).kind; let pays = [], sel = -1;
    const ref = '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, x => (+x ^ crypto.getRandomValues(new Uint8Array(1))[0] & 15 >> +x / 4).toString(16)); // يمنع تكرار الفاتورة لو انقطع النت
    const d = modal('<div class="row between"><h2>الدفع</h2><button class="btn sm ghost" data-close>رجوع للفاتورة</button></div><div class="pay"><div class="stack"><div class="due"><span>المطلوب</span><span class="num">' + money(total) + '</span></div><div class="meth">' + ms.map(m => '<button data-m="' + m.code + '">' + icon(KIND[m.kind]) + esc(m.name) + '</button>').join('') + '</div><div class="stack" id="pr"></div><div class="chg" id="cg"></div></div><div class="stack"><div class="notes" id="nts"></div>' + PAD + '</div></div><button class="paybtn" id="pok" disabled><span>إصدار الفاتورة</span><span class="num">' + money(total) + '</span></button>', { wide: true, noFocus: true, sticky: true });
    const sum = () => r2(pays.reduce((a, p) => a + num(p.amount), 0)); const t = typer(() => pays[sel].amount, v => { pays[sel].amount = v; draw(); });
    const pickM = m => {
      const at = pays.findIndex(p => p.method === m); if (at >= 0) sel = at;
      else { const rem = r2(total - sum()); if (rem > 0 || !pays.length) pays.push({ method: m, amount: String(rem), ref: '' }); else { pays[sel].method = m; pays[sel].ref = ''; if (m !== 'cash') pays[sel].amount = String(r2(total - sum() + num(pays[sel].amount))); } sel = pays.findIndex(p => p.method === m); }
      t.reset(); draw();
    };
    function draw() {
      const paid = sum(), non = r2(pays.filter(p => kind(p.method) !== 'cash').reduce((a, p) => a + num(p.amount), 0)), rem = r2(total - paid);
      $$('[data-m]', d.el).forEach(b => b.classList.toggle('on', pays.some(p => p.method === b.dataset.m)));
      const act = document.activeElement && document.activeElement.dataset.rf; const box = $('#pr', d.el);
      box.innerHTML = pays.map((p, i) => '<div class="prow' + (i === sel ? ' on' : '') + '" data-i="' + i + '"><b>' + esc(payName(p.method)) + '</b><span class="num">' + (p.amount === '' ? '0' : esc(p.amount)) + '</span><button class="btn sm ghost danger" data-x="' + i + '" aria-label="إزالة ' + esc(payName(p.method)) + '">إزالة</button>' + (kind(p.method) !== 'cash' && (o.requireRef || i === sel) ? '<input data-rf="' + i + '" placeholder="رقم العملية أو الموافقة' + (o.requireRef ? '' : ' (اختياري)') + '" value="' + esc(p.ref) + '" dir="auto">' : '') + '</div>').join('') || '<div class="empty" style="padding:14px">اختر طريقة الدفع. تقدر تقسم المبلغ على أكثر من طريقة.</div>';
      $$('[data-i]', box).forEach(r => r.onclick = e => { if (e.target.closest('input,button')) return; sel = +r.dataset.i; t.reset(); draw(); });
      $$('[data-x]', box).forEach(b => b.onclick = () => { pays.splice(b.dataset.x, 1); sel = pays.length - 1; t.reset(); draw(); });
      $$('[data-rf]', box).forEach(i => { i.oninput = () => { pays[i.dataset.rf].ref = i.value; chk(); }; if (act === i.dataset.rf) i.focus(); });
      const cg = $('#cg', d.el), over = non > total; cg.className = 'chg ' + (over || (pays.length && rem > 0) ? 'bad' : pays.length ? 'ok' : ''); cg.innerHTML = over ? '<span>مبلغ البطاقات أكبر من المطلوب</span><span class="num">' + money(non - total) + '</span>' : rem > 0 ? '<span>المتبقي</span><span class="num">' + money(rem) + '</span>' : '<span>الباقي للعميل</span><span class="num">' + money(-rem) + '</span>';
      const cs = sel >= 0 && kind(pays[sel].method) === 'cash'; const need = cs ? r2(total - paid + num(pays[sel].amount)) : total; const qs = [need, ...[10, 50, 100, 200, 500, 1000].map(x => Math.ceil(need / x) * x)].filter((x, i, a) => x > 0 && a.indexOf(x) === i).sort((a, b) => a - b).slice(0, 4);
      $('#nts', d.el).innerHTML = (cs || !pays.length ? qs : []).map((x, i) => '<button class="btn" data-n="' + x + '"><span class="num">' + money(x).replace(/\.00$/, '') + '</span>' + (i === 0 ? ' بالضبط' : '') + '</button>').join('');
      $$('[data-n]', d.el).forEach(b => b.onclick = () => { if (!pays.length) { pays = [{ method: 'cash', amount: '', ref: '' }]; sel = 0; } pays[sel].amount = b.dataset.n; t.reset(); draw(); }); chk();
      if (!d.el.contains(document.activeElement)) $('.dlg', d.el).focus();
    }
    const valid = () => { const paid = sum(), non = r2(pays.filter(p => kind(p.method) !== 'cash').reduce((a, p) => a + num(p.amount), 0)); return (pays.length > 0 || total === 0) && paid >= total && non <= total && pays.every(p => num(p.amount) > 0 || total === 0) && !(o.requireRef && pays.some(p => kind(p.method) !== 'cash' && !p.ref.trim())); };
    const chk = () => { $('#pok', d.el).disabled = !valid(); };
    $$('[data-m]', d.el).forEach(b => b.onclick = () => pickM(b.dataset.m)); $$('[data-k]', d.el).forEach(b => b.onclick = () => { if (sel < 0) pickM('cash'); t(b.dataset.k); });
    d.el.addEventListener('keydown', e => { if (e.target.tagName === 'INPUT') { if (e.key === 'Enter' && valid()) go(); return; } const k = digits(e.key); if (/^[\d.]$/.test(k) || e.key === 'Backspace') { e.preventDefault(); if (sel < 0) pickM('cash'); t(e.key === 'Backspace' ? '⌫' : k); } else if (e.key === 'Enter') { e.preventDefault(); if (valid()) go(); } });
    const dl = $('.dlg', d.el); dl.tabIndex = -1; dl.style.outline = 'none'; dl.focus();
    let sent = false;
    async function go() {
      if (sent) return; sent = true; const b = $('#pok', d.el); b.disabled = true; b.firstChild.textContent = 'جاري الإصدار…'; const sh = K.openShiftOf(bid);
      try {
        const sale = await run('post_sale', { client_ref: ref, branch_id: bid, shift_id: sh && sh.id, salesperson_id: c.salesperson_id || null, customer_name: c.customer_name || null, customer_phone: c.customer_phone || null, note: c.note || null, items: c.items.map(i => ({ product_id: i.product_id, qty: i.qty, discount: i.discount || 0 })), payments: pays.map(p => ({ method: p.method, amount: num(p.amount), reference: p.ref.trim() || null })) });
        d.close(); cart = blank(); keep(); render(); doneDialog(sale);
      } catch (e) { sent = false; b.firstChild.textContent = 'إصدار الفاتورة'; chk(); }
    }
    $('#pok', d.el).onclick = go; draw();
  }
  function doneDialog(sale) {
    const ch = +sale.change_due || 0; const dev = (st().zatca_devices || []).some(x => x.branch_id === sale.branch_id && x.status === 'active' && x.env === 'production');
    const m = modal('<div class="done"><div class="stack"><div class="row"><span class="tick">' + icon('check') + '</span><div><h2>صدرت الفاتورة <span class="num">' + esc(sale.no) + '</span></h2><span class="mute">الإجمالي <span class="num">' + money(sale.total) + '</span> ر.س</span></div></div><div><span class="mute">الباقي للعميل</span><div class="big num' + (ch ? ' ok' : '') + '">' + money(ch) + '</div></div>' + (dev && sale.zatca_status === 'not_sent' ? '<div class="demo-bar">ما اكتمل توقيع الفاتورة لهيئة الزكاة. افتحها من «آخر فاتورة» وأعد المحاولة قبل الطباعة.</div>' : '') + '<div class="row">' + K.receiptActions() + '</div><button class="paybtn" data-close id="nx" style="justify-content:center">فاتورة جديدة</button></div><div class="rw" id="rp">' + K.receiptHTML(sale, opt().paper === 'a4' ? '80' : null) + '</div></div>', { wide: true, noFocus: true });
    K.paint(m.el, sale); K.bindActions(m.el, sale); $('#nx', m.el).focus(); beep(true); if (opt().autoprint) K.printReceipt(sale);
  }

  // ---------- فواتير الفرع: آخر فاتورة أولاً ----------
  function salesDialogList() {
    const bid = posBranch(), sh = K.openShiftOf(bid); let tab = sh ? 'sh' : 'td', q = '';
    const d = modal('<div class="row between"><h2>الفواتير</h2><button class="btn sm ghost" data-close>إغلاق</button></div><div class="filters"><div class="find">' + icon('scan') + '<input id="sq" placeholder="رقم الفاتورة أو العميل أو الجوال" autocomplete="off"></div><div class="seg" id="sg">' + (sh ? '<button data-v="sh">هذه الوردية</button>' : '') + '<button data-v="td">اليوم</button><button data-v="wk">آخر 7 أيام</button></div></div><div class="small mute" id="sm"></div><div id="sl"></div>', { wide: true, noFocus: true });
    const list = () => { const n = norm(q); const P = K.periodOf(tab === 'wk' ? '7d' : 'today'); return st().sales.filter(s => s.branch_id === bid && (tab === 'sh' ? s.shift_id === sh.id : K.inPeriod(s.at, P)) && (!n || norm(s.no + ' ' + (s.customer_name || '') + ' ' + (s.customer_phone || '')).includes(n))).sort((a, b) => b.at < a.at ? -1 : 1); };
    const draw = () => {
      const l = list(), g = s => s.kind === 'invoice' ? 1 : -1; $$('#sg button', d.el).forEach(b => b.classList.toggle('on', b.dataset.v === tab)); $('#sm', d.el).innerHTML = l.length + ' مستند، الصافي <b class="num">' + money(l.reduce((a, s) => a + g(s) * s.total, 0)) + '</b> ر.س'; const H = ['الرقم', 'الوقت', 'العميل', 'البائع', 'الدفع', 'الإجمالي', ''];
      $('#sl', d.el).innerHTML = K.table(H, l.slice(0, 150).map(s => K.tr(['<b class="num">' + esc(s.no) + '</b>' + (s.kind === 'invoice' ? s.status === 'returned' ? ' <span class="tag bad">مرتجعة</span>' : s.status === 'partially_returned' ? ' <span class="tag warn">مرتجع جزئي</span>' : '' : ' <span class="tag bad">إشعار دائن</span>'), K.dt(s.at), esc(s.customer_name || s.customer_phone || ''), esc(s.salesperson_id ? staffName(s.salesperson_id) : ''), esc([...new Set(st().sale_payments.filter(p => p.sale_id === s.id).map(p => payName(p.method)))].join('، ')), '<b class="num' + (g(s) < 0 ? ' bad' : '') + '">' + money(g(s) * s.total) + '</b>', '<button class="ib" data-pt="' + s.id + '" title="طباعة" aria-label="طباعة ' + esc(s.no) + '">' + icon('print') + '</button>'], 'class="click" data-sl="' + s.id + '"', H)), { stack: true, empty: 'ما فيه فواتير هنا' });
      $$('[data-sl]', d.el).forEach(r => r.onclick = () => K.openSale(r.dataset.sl)); $$('[data-pt]', d.el).forEach(b => b.onclick = e => { e.stopPropagation(); K.printReceipt(st().sales.find(s => s.id === b.dataset.pt)); });
    };
    $$('#sg button', d.el).forEach(b => b.onclick = () => { tab = b.dataset.v; draw(); }); const Q = $('#sq', d.el); Q.oninput = () => { q = Q.value; draw(); }; Q.onkeydown = async e => { if (e.key !== 'Enter' || !Q.value.trim()) return; const v = digits(Q.value).trim().toUpperCase(); const s = await K.findSale(/^\d+$/.test(v) && v.length < 7 ? (st().branches.find(x => x.id === bid) || {}).code + '-' + v.padStart(6, '0') : v); if (s) K.openSale(s.id); else if (!list().length) toast('ما لقينا فاتورة بهذا الرقم', true); }; draw();
  }

  // ---------- الأحداث ----------
  function scan(v) {
    const s = digits(v).trim(); const p = st().products.find(x => x.active && (x.barcode === s || x.sku.toLowerCase() === s.toLowerCase())); if (p) { ui.posQ = ''; $('#posQ').value = ''; pick(p); return true; }
    const sale = st().sales.find(x => x.no === s.toUpperCase()); if (sale) { ui.posQ = ''; $('#posQ').value = ''; K.openSale(sale.id); return true; } return false;
  }
  Views.pos_bind = () => {
    const q = $('#posQ'); drawGrid(); drawCart(); const wide = window.matchMedia('(min-width:821px) and (pointer:fine)').matches; if (wide) q.focus();
    q.oninput = () => { ui.posQ = q.value; drawGrid(); };
    q.onkeydown = e => { if (e.key !== 'Enter' || !q.value.trim()) return; e.preventDefault(); if (scan(q.value)) return; const c = $$('#pg [data-p]'); if (c.length === 1) { const one = c[0]; q.value = ''; one.click(); ui.posQ = ''; drawGrid(); } else if (!c.length) { beep(false); toast('ما فيه صنف بهذا الباركود: ' + q.value.trim(), true); q.select(); } };
    drawn = sig(); $('#posReg').onclick = K.registerPicker;
    $('#posMenu').onclick = () => K.drawer(); $('#heldB').onclick = heldDialog; const os = $('#openSh'); if (os) os.onclick = () => K.openShiftDialog((K.regOf(posBranch()) || {}).id); const ps = $('#posSh'); if (ps) ps.onclick = () => K.shiftDialog(K.openShiftOf(posBranch()));
    $('#lastB').onclick = salesDialogList; const pe = $('#posEx'); if (pe) { pe.onclick = () => K.expenseDialog(K.openShiftOf(posBranch())); $('#posHo').onclick = () => K.cashMoveDialog(K.openShiftOf(posBranch()), 'withdrawal'); }
    $('#retB').onclick = () => { const d = modal('<h2>مرتجع</h2><label class="f">امسح باركود الفاتورة أو اكتب رقمها<input id="rn" dir="ltr" placeholder="SLM1-000123" autocomplete="off"></label><div class="row end"><button class="btn" data-close>إلغاء</button><button class="btn pri" id="ok">بحث</button></div>'); const f = async () => { const v = digits($('#rn', d.el).value).trim().toUpperCase(); if (!v) return; const n = /^\d+$/.test(v) ? (st().branches.find(x => x.id === posBranch()) || {}).code + '-' + v.padStart(6, '0') : v; const s = await K.findSale(n); if (!s) return toast('ما لقينا فاتورة برقم ' + n, true); d.close(); K.openSale(s.id, true); }; $('#ok', d.el).onclick = f; $('#rn', d.el).onkeydown = e => { if (e.key === 'Enter') f(); }; };
  };
  // أي كتابة أو مسح باركود خارج الخانات يروح لخانة البحث
  document.addEventListener('keydown', e => { if (App.view !== 'pos' || !$('#posQ') || $('.modal') || e.ctrlKey || e.metaKey || e.altKey) return; const a = document.activeElement; if (a && /^(INPUT|SELECT|TEXTAREA)$/.test(a.tagName)) { if (e.key === 'F9') { e.preventDefault(); $('#pay').click(); } return; } if (e.key === 'F9') { e.preventDefault(); $('#pay').click(); } else if (e.key.length === 1 && e.key !== ' ') $('#posQ').focus(); });
  // تغيرات الأجهزة الثانية: لو تغير الكاشير أو الوردية يُعاد رسم الشريط، وإلا الأصناف والفاتورة فقط
  const sig = () => { const r = K.regOf(posBranch()), h = K.openShiftOf(posBranch()); return JSON.stringify([posBranch(), r && r.name, h && h.id]); };
  let drawn = ''; K.posSync = () => { if (!$('#pg') || $('.modal')) return; if (sig() !== drawn) return render(); drawGrid(); drawCart(); };
})();
