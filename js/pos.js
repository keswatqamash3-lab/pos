// شاشة الكاشير: ملء الشاشة، سلة محفوظة، تعليق فواتير، خصم، ودفع بلوحة أرقام
(function () {
  'use strict';
  const { $, $$, esc, r2, money, qtyf, digits, App, st, me, isGlobal, branchName, staffName, prod, toast, modal, run, icon, opt, payName, payMethods, render, Views, swatch, beep, can } = K;
  const ui = App.ui; const key = k => 'kiswa-pos-' + (API.live ? 'live' : 'demo') + '-' + k + '-' + posBranch();
  const load = (k, d) => { try { return JSON.parse(localStorage.getItem(key(k))) || d; } catch (e) { return d; } };
  const save = (k, v) => { try { localStorage.setItem(key(k), JSON.stringify(v)); } catch (e) { /* مساحة */ } };
  const num = v => { const n = +digits(v).replace(',', '.').replace(/[^\d.]/g, ''); return isFinite(n) ? n : 0; };
  K.posBranch = () => posBranch();
  const posBranch = () => { if (!isGlobal()) return me().branch_id; const sv = ui.posBranch || K.savedBranch(); return sv && st().branches.some(b => b.id === sv) ? (ui.posBranch = sv) : (ui.posBranch = ((st().shifts.find(s => s.status === 'open') || {}).branch_id || st().branches[0].id)); };
  // صنف خاص بفرع: يظهر في كاشير ذاك الفرع فقط
  const here = p => p.active && (!p.only_branch || p.only_branch === posBranch());
  const whOf = bid => st().warehouses.find(w => w.branch_id === bid && w.active !== false);
  const blank = () => ({ items: [], salesperson_id: '', customer_id: '', customer_name: '', customer_phone: '', note: '', quote_id: '' });
  let cart = null, cartOf = null;
  function getCart() { const b = posBranch() + me().id; if (!cart || cartOf !== b) { cart = Object.assign(blank(), load('cart', {})); cart.items = cart.items.filter(i => prod(i.product_id).active); cartOf = b; } return cart; }
  const keep = () => save('cart', cart);
  K.cartBusy = () => !!(cart && cart.items.length);
  K.resetCart = () => { cart = null; cartOf = null; };
  const priceOf = i => i.price != null ? +i.price : +prod(i.product_id).price;
  const gross = i => i.rem ? +i.remP : r2(i.qty * priceOf(i)), listG = i => i.rem ? +i.remP : r2(i.qty * prod(i.product_id).price);
  const lineT = i => r2(gross(i) - (i.discount || 0));
  function totals() { let t = 0, v = 0, d = 0, g = 0; getCart().items.forEach(i => { const l = lineT(i); t += l; g += gross(i); v += r2(l * 15 / 115); d += +i.discount || 0; }); return { total: r2(t), vat: r2(v), net: r2(t - v), disc: r2(d), gross: r2(g), count: cart.items.length }; }
  const limit = () => me().role === 'cashier' ? +(st().settings.cashier_max_discount_pct || 0) : 100;
  // بوكس فيه أكثر من سجادة: كل سجادة تنختار بنقش مختلف
  const isMulti = p => !!(p && p.kit_choice && +p.kit_choice.qty > 1), isPack = o => !!(o && Array.isArray(o.kit) && o.kit.length);
  const shortRug = n => String(n || '').replace(/^سجادة كسوة قماش\s+/, '');
  const robeName = id => { const o = prod(id) || {}; return o.color || (/\(([^)]*)\)\s*$/.exec(o.name || '') || [])[1] || o.name || ''; };
  const flatKit = k => (k || []).flatMap(c => Array(+c.qty || 1).fill(String(c.product_id))), sameSet = (a, b) => a.slice().sort().join() === b.slice().sort().join();
  // نفس المجموعة تعطي نفس المفتاح مهما كان ترتيب الاختيار، والاختيار العادي (نقش واحد ولون البوكس) يبقى معرف واحد
  const chKey = (p, rugs, robes) => { const own = !robes || sameSet(robes, flatKit(p.kit)); return own && new Set(rugs).size === 1 ? rugs[0] : rugs.slice().sort().join(',') + (own ? '' : '|' + robes.slice().sort().join(',')); };
  const tally = (ids, nm) => { const m = new Map(); ids.forEach(x => m.set(x, (m.get(x) || 0) + 1)); return [...m].map(([x, n]) => nm(x) + (n > 1 ? ' ×' + n : '')).join('، '); };
  const choiceText = ch => { const [rg, rb] = String(ch || '').split('|'), ids = rg.split(','); return (ids.length < 2 ? (prod(ids[0]) || {}).name || '' : tally(ids, x => shortRug((prod(x) || {}).name))) + (rb ? ' - الشراشف: ' + tally(rb.split(','), robeName) : ''); };
  // اللون المكتوب في اسم البوكس ما يصدق إذا الشراشف مشكّلة
  const boxName = (p, ch) => String(ch || '').includes('|') ? p.name.replace(/\([^)]*\)/, '( تشكيل )') : p.name;
  // البكج ما له مخزون لحاله: المتوفر منه = أقل عدد تكفيه قطعه في الفرع
  const stockAt = (bid, id) => { const w = whOf(bid); if (!w) return 0; const s = K.avail(w.id), p = K.prod(id); const ch = p && p.kit_choice && Array.isArray(p.kit_choice.options) ? p.kit_choice : null; if (p && ((Array.isArray(p.kit) && p.kit.length) || ch)) { const f = (p.kit || []).map(c => Math.floor((+s[c.product_id] || 0) / (+c.qty || 1))); if (ch) f.push(isMulti(p) ? Math.floor(ch.options.filter(o => !isPack(K.prod(o))).reduce((a, o) => a + Math.max(0, Math.floor(+s[o] || 0)), 0) / +ch.qty) : Math.max(0, ...ch.options.map(o => K.optStock(s, o, +ch.qty || 1)))); return Math.max(0, Math.min(...f)); } return s[id]; };
  const stockOf = id => stockAt(posBranch(), id);
  // كم طقم يطلع من هذا النقش بالذات
  const choiceStock = (p, o) => { const w = whOf(posBranch()); if (!w) return 0; const s = K.avail(w.id); return Math.max(0, Math.min(...K.choiceParts(p, o).map(([id, q]) => Math.floor((+s[id] || 0) / (q || 1))))); };

  const lastZ = rg => rg && st().shifts.filter(s => s.register_id === rg.id && s.status === 'closed').sort((a, b) => b.closed_at < a.closed_at ? -1 : 1)[0];
  // ---------- الرسم ----------
  Views.pos = () => {
    const bid = posBranch(), rg = K.regOf(bid), sh = K.openShiftOf(bid); const held = load('held', []);
    const key = (id, ic, t, title, cls) => '<button class="key' + (cls ? ' ' + cls : '') + '" id="' + id + '" title="' + title + '">' + icon(ic) + '<span>' + t + '</span></button>';
    return '<div class="posx"><header class="phead"><div class="brand"><span class="wordmark" role="img" aria-label="كسوة قماش"></span></div><div class="hnav"><button class="hbtn pmenu" id="posMenu" title="القائمة الرئيسية وكل الصفحات" aria-label="القائمة">' + icon('menu') + '<span>القائمة</span></button></div>' +
      '<button class="regb" id="posReg" title="تغيير الكاشير"><span class="sdot' + (sh ? '' : ' off') + '"></span><span><b>' + esc(rg ? rg.name : 'بدون كاشير') + '</b><span>' + esc(branchName(bid)) + '</span></span></button>' +
      '<nav class="dock" aria-label="أدوات الكاشير"><div class="tray"><i class="dgl" aria-hidden="true"></i>' + (sh ? '' : key('openSh', 'shifts', 'فتح الكاشير', 'ابدأ الوردية عشان تبيع', 'gold')) + key('posHo', 'handover', 'استلام نقد', 'استلام نقد من الدرج') + key('posEx', 'expenses', 'مصروف', 'تسجيل مصروف من الدرج') +
      key('heldB', 'hold', 'المعلقة<i class="num" id="kHd" hidden></i>', 'الفواتير المعلقة') + key('qtL', 'quote', 'العروض', 'عروض الأسعار المحفوظة') + key('rsL', 'gift', 'الحجوزات<i class="num" id="kRs" hidden></i>', 'الحجوزات بالعربون') + key('wtK', 'wait', 'الانتظار<i class="num" id="kWt" hidden></i>', 'عملاء ينتظرون صنف') + key('rmK', 'rem', 'البواقي<i class="num" id="kRm" hidden></i>', 'القطع الباقية بسعر أقل') + key('ldK', 'leaders', 'الترتيب', 'ترتيب البائعين هالشهر') + key('tkK', 'tasks', 'المهام<i class="num" id="kTk" hidden></i>', 'مهام من الإدارة').replace('<button ', '<button hidden ') + key('retB', 'ret', 'مرتجع', 'مرتجع برقم الفاتورة') + key('lastB', 'invoices', 'الفواتير', 'فواتير الفرع') + (sh && owner() ? key('posV', 'reports', 'الوردية', 'تقرير الوردية الحالية') : '') + (sh ? key('posZ', 'lock', 'الإقفال', 'ملخص اليوم وعدّ الدرج والإقفال', 'lockk') : lastZ(rg) ? key('posLz', 'reports', 'آخر إقفال', 'تقرير آخر إقفال') : '') + '</div></nav>' + K.syncBtn() +
      '<div class="pclk" id="pclk"></div>' + (K.langBtn ? K.langBtn() : '') + '<div class="pme" title="' + esc(me().full_name) + '">' + K.avatar(me()) + '<span><b>' + esc(K.shortName(me().full_name)) + '</b><small>' + esc(K.ROLE[me().role].replace(/ \(.*/, '')) + '</small></span></div></header><div class="mqr" id="tkr" role="marquee" hidden></div>' +
      '<div class="pbody"><section class="pleft">' + (API.live ? '' : '<div class="demo-bar" style="margin:0">نسخة تجربة ببيانات وهمية.</div>') + '<div class="catw"><button class="cgo" id="cP" aria-label="الأقسام السابقة" hidden>‹</button><div class="cats" id="cats"></div><button class="cgo n" id="cN" aria-label="باقي الأقسام" hidden>‹</button></div><div class="ptools"><div class="find">' + icon('scan') + '<input id="posQ" aria-label="بحث أو باركود" placeholder="امسح الباركود أو ابحث بالاسم" autocomplete="off" enterkeyhint="search" value="' + esc(ui.posQ || '') + '"><span class="fct" id="qN" aria-live="polite"></span><button class="fx" id="qX" aria-label="مسح البحث" hidden>×</button>' + (SR ? '<button class="qmic" id="qMic" title="البحث بالصوت" aria-label="البحث بالصوت">' + icon('mic') + '</button>' : '') + '</div>' + (can('admin', 'branch_manager', 'cashier', 'salesperson') ? '<button class="fbtn npb" id="npB" title="إضافة صنف جديد للفرع">' + icon('plus') + '<span>صنف جديد</span></button>' : '') + '<div class="ptr"><button class="fbtn" id="fltB">' + icon('filter') + '<span>فلترة</span><i id="fltN" class="num" hidden></i></button><div class="vseg" id="vs" role="group" aria-label="حجم البطاقات">' + VW.map(v => '<button data-vw="' + v[0] + '" title="بطاقات ' + v[1] + '" aria-label="بطاقات ' + v[1] + '">' + icon('v' + v[0]) + '</button>').join('') + '</div></div></div><div class="fon" id="fon" hidden></div><div class="favs" id="favs" hidden></div><div class="pgrid" id="pg"></div></section><aside class="cart" id="cart" aria-label="الفاتورة"></aside></div><div class="cart-bar"><button class="paybtn" id="showCart"></button></div></div>';
  };
  // إضاءة وحدة تنزلق بين أزرار الشريط مع الماوس
  document.addEventListener('pointerover', e => {
    if (e.pointerType !== 'mouse' || App.view !== 'pos') return; const t = $('.tray'); if (!t) return; const g = $('.dgl', t), k = e.target.closest && e.target.closest('.tray .key:not(.gold)'); if (!k) { g.style.opacity = 0; return; }
    if (g.style.opacity !== '1') { g.style.transition = 'opacity .2s'; void g.offsetWidth; } else g.style.transition = '';
    g.style.width = k.offsetWidth + 'px'; g.style.transform = 'translateX(' + k.offsetLeft + 'px)'; g.style.opacity = 1;
  });
  // الحالة الحية تحت أزرار الشريط، والساعة
  function dockInfo() {
    const h = load('held', []).length, sh = K.openShiftOf(posBranch()), tm = d => new Date(d).toLocaleTimeString('ar-SA-u-nu-latn', { hour: 'numeric', minute: '2-digit' });
    const k = $('#kHd'); if (k) { k.hidden = !h; k.textContent = h; } const kr = $('#kRs'), nr = (st().reservations || []).filter(r => r.status === 'open' && r.branch_id === posBranch()).length; if (kr) { kr.hidden = !nr; kr.textContent = nr; } const ks = $('#posSh'); if (ks && sh) ks.title = 'الوردية مفتوحة من ' + tm(sh.opened_at);
    const c = $('#pclk'); if (c) { const t = '<b>' + tm(Date.now()) + '</b><small>' + new Date().toLocaleDateString('ar-SA-u-ca-gregory-nu-latn', { weekday: 'long', day: 'numeric', month: 'long' }) + '</small>'; if (c._t !== t) { c._t = t; c.innerHTML = t; } }
  }
  setInterval(() => { if (App.view === 'pos' && $('#pclk')) dockInfo(); }, 10000);
  const norm = s => digits(String(s || '')).toLowerCase().replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').trim();
  // حجم البطاقات والترتيب محفوظة لكل جهاز، والألوان والسعر للبحث الحالي فقط
  const VW = [['l', 'كبيرة'], ['m', 'متوسطة'], ['w', 'عريضة'], ['s', 'صغيرة']];
  const SORT = [['', 'ترتيب المحل'], ['top', 'الأكثر مبيعاً'], ['new', 'الأحدث'], ['lo', 'الأقل سعراً'], ['hi', 'الأعلى سعراً'], ['az', 'أبجدي']];
  const VK = 'kiswa-pos-cards'; let pv = {}; try { pv = JSON.parse(localStorage.getItem(VK)) || {}; } catch (e) { /* أول مرة */ }
  const F = Object.assign({ view: 'm', sort: '', avail: false }, pv, { colors: [], min: 0, max: 0 });
  const keepView = () => { try { localStorage.setItem(VK, JSON.stringify({ view: F.view, sort: F.sort, avail: F.avail })); } catch (e) { /* مساحة */ } };
  const filtersOn = () => F.colors.length + (F.min || F.max ? 1 : 0) + (F.avail ? 1 : 0) + (F.sort ? 1 : 0);
  const clearF = () => { Object.assign(F, { colors: [], min: 0, max: 0, avail: false, sort: '' }); keepView(); drawGrid(true); };
  function soldMap() { const m = {}, from = Date.now() - 60 * 864e5, ok = new Set(st().sales.filter(s => s.kind === 'invoice' && +new Date(s.at) > from).map(s => s.id)); st().sale_items.forEach(i => { if (ok.has(i.sale_id)) m[i.product_id] = (m[i.product_id] || 0) + 1; }); return m; }
  // الأصناف بعد البحث والقسم والفلترة، ألوان الصنف الواحد ببطاقة واحدة
  // ترتيب يدوي داخل القسم (sort_order)، والباقي بعده بترتيب الإضافة
  const so = v => Math.min(...v.map(p => p.sort_order == null ? 1e9 : +p.sort_order));
  function cardsOf(f) {
    const words = norm(ui.posQ).split(/\s+/).filter(Boolean), cat = ui.posCat || '';
    const list = st().products.filter(p => here(p) && (!cat || p.category === cat) && words.every(w => norm(p.name + ' ' + p.sku + ' ' + (p.barcode || '') + ' ' + (p.alt_barcodes || []).join(' ')).includes(w)) && (!f.avail || stockOf(p.id) > 0) && (!f.min || +p.price >= f.min) && (!f.max || +p.price <= f.max) && (!f.colors.length || f.colors.includes((K.hue(p) || [])[0])));
    const gm = new Map(); list.forEach(p => { const k = p.model_id || p.id; gm.has(k) ? gm.get(k).push(p) : gm.set(k, [p]); }); const c = [...gm.values()]; const cn = {}; list.forEach(p => { cn[p.category] = (cn[p.category] || 0) + 1; }); if (!f.sort) return c.map((v, i) => [v, i]).sort((x, y) => K.catRank(x[0][0].category) - K.catRank(y[0][0].category) || rank(x[0][0].category) - rank(y[0][0].category) || (cat ? 0 : (cn[y[0][0].category] - cn[x[0][0].category]) || String(x[0][0].category).localeCompare(String(y[0][0].category), 'ar')) || so(x[0]) - so(y[0]) || x[1] - y[1]).map(x => x[0]);
    const lo = v => Math.min(...v.map(x => +x.price)), nm = v => v.length > 1 ? v[0].model_name : v[0].name; const sm = f.sort === 'top' ? soldMap() : null, sold = v => v.reduce((a, x) => a + (sm[x.id] || 0), 0);
    // في «الكل» الأقمشة دايماً أول، وأطقم الصلاة والسجاد بعدها، وأي ترتيب مختار يشتغل داخل كل مجموعة
    const grp = (a, b) => cat ? 0 : K.catRank(a[0].category) - K.catRank(b[0].category) || rank(a[0].category) - rank(b[0].category), by = f.sort === 'top' ? (a, b) => sold(b) - sold(a) : f.sort === 'new' ? (a, b) => String(b[0].created_at || '').localeCompare(String(a[0].created_at || '')) : f.sort === 'lo' ? (a, b) => lo(a) - lo(b) : f.sort === 'hi' ? (a, b) => lo(b) - lo(a) : (a, b) => nm(a).localeCompare(nm(b), 'ar');
    return c.sort((a, b) => grp(a, b) || by(a, b));
  }
  // الأقسام فوق: «الكل» ثم أطقم الصلاة والسجاد ثم الأقمشة
  const tabRank = c => K.catIcon(c) === 'set' || K.catIcon(c) === 'rug' ? -1 : rank(c);
  const rank = c => { const i = ['fabric', 'set', 'rug', 'gift', 'acc'].indexOf(K.catIcon(c)); return i < 0 ? 9 : i; }; // القماش أولاً
  let groups = new Map(), names = new Map(), cardsNow = [], lim = 0; const PAGE = 120;
  // وجه البطاقة: صورة الصنف، أو ألوانه كلفّات قماش جنب بعض
  function face(v) {
    const im = (v[0].images || [])[0] || (v.find(x => x.image_url) || {}).image_url; if (v.length === 1) return swatch(v[0]); if (im) return swatch(Object.assign({}, v[0], { image_url: im }));
    const c = [...new Map(v.filter(x => x.color_hex).map(x => [x.color, x])).values()]; return c.length < 2 ? swatch(v[0]) : '<span class="bolts">' + c.slice(0, 7).map(x => swatch(x)).join('') + '</span>';
  }
  // لون هادئ لكل قسم، عشان الأصناف بدون صور تتميز عن بعض
  const TINT = [['#d3e1ee', '#4f7393'], ['#ddd5ec', '#6c5d95'], ['#cfe4da', '#43765e'], ['#ecdcca', '#8f5f37'], ['#eed4d9', '#97505e'], ['#cfe3e6', '#41737b'], ['#e6dfc9', '#75683b'], ['#d6dcef', '#4f5f98'], ['#e8d5e3', '#825277'], ['#d6e6d2', '#52744a'], ['#ead9c7', '#855f43'], ['#d5e0e8', '#58707f']];
  let tintOf = null, tintKey = '';
  const tint = c => { const k = st().products.length; if (!tintOf || tintKey !== k) { tintKey = k; tintOf = new Map([...new Set(st().products.map(p => p.category))].sort((a, b) => a.localeCompare(b, 'ar')).map((x, i) => [x, TINT[i % TINT.length]])); } const t = tintOf.get(c) || TINT[0]; return '--t:' + t[0] + ';--ti:' + t[1]; };
  function card(v) {
    const p = v[0], many = v.length > 1, s = r2(v.reduce((a, x) => a + Math.max(0, stockOf(x.id)), 0)), ps = v.map(x => +x.price), lo = Math.min(...ps), hi = Math.max(...ps), name = many ? p.model_name : p.name; const cols = new Set(v.filter(x => x.color).map(x => x.color)).size; const neg = st().settings.allow_negative_stock, out = s <= 0 && !neg, dup = !many && (names.get(name) || 0) > 1; const low = s > 0 && s <= Math.max(3, many ? 0 : +p.min_qty || 0);
    const left = out ? 'نفد' : s <= 0 ? esc(p.unit) : '<span class="num">' + qtyf(s) + '</span> ' + esc(p.unit);
    return '<div class="prod' + (out ? ' out' : '') + (dup ? ' dup' : '') + '" data-p="' + p.id + '"' + (many ? ' data-many="1"' : '') + '><button class="hit" aria-label="' + esc(name) + '، ' + money(lo) + ' ر.س' + (out ? '، نفد' : '') + '"></button><span class="pic c-' + K.catIcon(p.category) + '" style="' + tint(p.category) + '">' + face(v) + '<span class="pcat">' + esc(p.category) + '</span>' + (many ? '<span class="vars">' + (cols ? cols + ' ' + (cols > 10 ? 'لون' : 'ألوان') : v.length + ' مقاسات') + '</span>' : '') + '</span>' +
      '<span class="b"><b>' + esc(name) + '</b><span class="cd small mute"><span class="cdc">' + esc(p.category) + (many ? '' : '، ') + '</span>' + (many ? '' : '<span class="num">' + esc(p.sku) + '</span>') + '</span><span class="s"><span class="pr">' + (hi > lo ? '<span class="small">من</span> ' : '') + '<span class="p num">' + money(lo) + '</span></span><span class="lf small' + (out ? ' no' : low ? ' low' : '') + '">' + (low ? 'باقي ' : '') + left + '</span></span></span>' +
      '<span class="step">' + (many ? '<span class="qv num"></span>' : '<button data-ci aria-label="زيادة ' + esc(name) + '">' + icon('plus') + '</button><span class="qv num"></span><button data-cd aria-label="إنقاص ' + esc(name) + '">' + icon('minus') + '</button>') + '</span></div>';
  }
  // الكميات على البطاقات تتغير مكانها بدون إعادة رسم الأصناف كلها
  function marks() {
    const q = {}; getCart().items.forEach(i => q[i.product_id] = r2((q[i.product_id] || 0) + +i.qty));
    $$('#pg .prod').forEach(el => { const n = r2((groups.get(el.dataset.p) || []).reduce((a, x) => a + (q[x.id] || 0), 0)), o = $('.qv', el), t = n ? qtyf(n) : ''; if (o.textContent === t) return; o.textContent = t; el.classList.toggle('in', !!n); if (n) pop(o); });
  }
  const pop = el => { if (el && el.animate && !calm()) el.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.18)' }, { transform: 'scale(1)' }], { duration: 220, easing: 'ease-out' }); };
  const calm = () => window.matchMedia('(prefers-reduced-motion:reduce)').matches;
  const put = (el, h) => { if (el._h === h) return false; el._h = h; el.innerHTML = h; return true; };
  function drawGrid(swap) {
    const cat = ui.posCat || '', act = st().products.filter(here), g = new Map(); act.forEach(p => { const k = p.category; g.has(k) || g.set(k, new Set()); g.get(k).add(p.model_id || p.id); }); const all = [...g.values()].reduce((a, x) => a + x.size, 0);
    if (cat && !g.has(cat)) ui.posCat = '';
    if (put($('#cats'), [['', all]].concat([...g].sort((x, y) => K.catRank(x[0]) - K.catRank(y[0]) || tabRank(x[0]) - tabRank(y[0]) || y[1].size - x[1].size).map(([c, x]) => [c, x.size])).map(([x, n]) => '<button class="cat" data-cat="' + esc(x) + '">' + icon(x ? K.catIcon(x) : 'all') + '<span>' + esc(x || 'الكل') + '</span><span class="num">' + n + '</span></button>').join(''))) $$('#cats [data-cat]').forEach(b => b.onclick = () => { ui.posCat = b.dataset.cat; b.scrollIntoView({ block: 'nearest', inline: 'center', behavior: calm() ? 'auto' : 'smooth' }); drawGrid(true); });
    $$('#cats .cat').forEach(b => { const on = b.dataset.cat === (ui.posCat || ''); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
    $$('#vs button').forEach(b => { const on = b.dataset.vw === F.view; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
    const n = filtersOn(); $('#fltN').hidden = !n; $('#fltN').textContent = n; $('#fltB').classList.toggle('on', !!n);
    const cards = cardsOf(F); groups = new Map(cards.map(v => [v[0].id, v])); cardsNow = cards; if (swap === true || !lim) lim = PAGE; names = new Map(); cards.forEach(v => { if (v.length === 1) names.set(v[0].name, (names.get(v[0].name) || 0) + 1); });
    $('#fon').hidden = !n; if (n) { const T = (k, t) => '<button data-uf="' + k + '">' + t + '<span aria-hidden="true">×</span></button>'; $('#fon').innerHTML = '<b><span class="num">' + cards.length + '</span> صنف</b>' + (F.sort ? T('sort', SORT.find(x => x[0] === F.sort)[1]) : '') + (F.avail ? T('avail', 'المتوفر فقط') : '') + (F.min || F.max ? T('price', 'السعر ' + (F.min ? 'من <span class="num">' + F.min + '</span> ' : '') + (F.max ? 'إلى <span class="num">' + F.max + '</span>' : '')) : '') + F.colors.map(c => T('c:' + c, esc(c))).join('') + '<button class="lnk" id="fCl">مسح الفلترة</button>'; $('#fCl').onclick = clearF; $$('#fon [data-uf]').forEach(b => b.onclick = () => { const k = b.dataset.uf; if (k === 'sort') F.sort = ''; else if (k === 'avail') F.avail = false; else if (k === 'price') F.min = F.max = 0; else F.colors = F.colors.filter(c => 'c:' + c !== k); keepView(); drawGrid(true); }); }
    const pg = $('#pg'); pg.className = 'pgrid v-' + F.view;
    put(pg, cards.length ? cards.slice(0, lim).map(card).join('') : '<div class="empty blank" style="grid-column:1/-1">' + icon('scan') + '<b>' + (tq0() ? 'ما لقينا «' + esc(tq0()) + '»' : 'ما فيه صنف يطابق') + '</b><span>' + (n ? 'الفلترة شغالة الحين، جرّب تمسحها.' : tq0() ? can('admin') ? 'إذا الصنف جديد، أضفه الحين ويدخل الفاتورة مباشرة.' : 'جرّب كلمة أقصر. وإذا الصنف جديد، المالك يضيفه.' : 'جرّب كلمة أقصر أو امسح الباركود.') + '</span>' + (n ? '<button class="btn" id="eCl" style="margin-top:8px">مسح الفلترة</button>' : tq0() && can('admin') ? '<button class="btn pri" id="eNp" style="margin-top:10px">' + icon('plus') + (isCode(tq0()) ? 'إضافة صنف بهذا الباركود' : 'إضافة «' + esc(tq0()) + '» كصنف جديد') + '</button>' : '') + (tq0() && !isCode(tq0()) ? '<button class="btn" id="eWt" style="margin-top:10px">' + icon('wait') + 'العميل يبيه؟ سجّله بقائمة الانتظار</button>' : '') + '</div>'); const ew = $('#eWt'); if (ew) ew.onclick = () => K.waitDialog({ text: tq0() }); const ec = $('#eCl'); if (ec) ec.onclick = clearF; const en = $('#eNp'); if (en) en.onclick = () => newProduct(tq0());
    const tq = (ui.posQ || '').trim(); $('#qX').hidden = !tq; $('#qN').innerHTML = tq ? '<span class="num">' + cards.length + '</span> ' + (cards.length > 10 ? 'نتيجة' : 'نتائج') : '';
    drawFavs(); marks(); if (swap === true) { pg.scrollTop = 0; if (pg.animate && !calm()) pg.animate([{ opacity: .35 }, { opacity: 1 }], { duration: 160 }); }
  }
  let tap = null; // آخر بطاقة انضغطت: تطير منها القطعة للفاتورة
  function bindGrid() {
    $('#pg').onclick = e => {
      const el = e.target.closest('.prod'); if (!el) return; const v = groups.get(el.dataset.p); if (!v) return; const p = v[0]; tap = { el: $('.pic', el), at: Date.now() };
      if (e.target.closest('[data-cd]')) { const c = getCart(), k = c.items.findIndex(i => i.product_id === p.id && !i.rem); tap = null; if (k < 0) return; const i = c.items[k]; i.qty = r2(+i.qty - 1); if (i.qty <= 0) c.items.splice(k, 1); else refit(i); flash = { id: p.id, k: 'bump' }; return changed(); }
      if (e.target.closest('[data-ci]')) return add(p, 1); v.length > 1 ? colorDialog(st().products.filter(x => x.active && x.model_id === p.model_id && v.includes(x))) : add(p, 1);
    };
    // باقي الأصناف تنضاف وأنت تنزل
    const pg = $('#pg'); pg.onscroll = () => { if (lim >= cardsNow.length || pg.scrollTop + pg.clientHeight < pg.scrollHeight - 700) return; const more = cardsNow.slice(lim, lim + PAGE); lim += PAGE; pg.insertAdjacentHTML('beforeend', more.map(card).join('')); pg._h = null; marks(); };
    const cs = $('#cats'); cs.onwheel = e => { if (cs.scrollWidth > cs.clientWidth && !e.deltaX) { cs.scrollLeft -= e.deltaY; e.preventDefault(); } }; const ar = () => { if (!$('#cP')) return; const x = Math.abs(cs.scrollLeft), mx = cs.scrollWidth - cs.clientWidth; $('#cP').hidden = x < 8; $('#cN').hidden = mx < 8 || x > mx - 8; }; cs.onscroll = ar; new ResizeObserver(ar).observe(cs); $('#cP').onclick = () => cs.scrollBy({ left: cs.clientWidth * .7, behavior: 'smooth' }); $('#cN').onclick = () => cs.scrollBy({ left: -cs.clientWidth * .7, behavior: 'smooth' }); setTimeout(ar, 60);
    $$('#vs button').forEach(b => b.onclick = () => { F.view = b.dataset.vw; keepView(); drawGrid(true); }); $('#fltB').onclick = filterDialog;
  }
  function fly() {
    const t = tap; tap = null; if (!t || calm() || Date.now() - t.at > 60000 || !t.el.isConnected || !t.el.animate) return; const a = t.el.getBoundingClientRect(), to = $('#cart').getBoundingClientRect().width && getComputedStyle($('#cart')).visibility !== 'hidden' ? $('#lines') : $('#showCart'); const z = to.getBoundingClientRect(); if (!a.width || !z.width) return;
    const s = Math.min(84, a.width), g = t.el.cloneNode(true); g.className += ' flyer'; g.style.cssText = 'left:' + (a.left + a.width / 2 - s / 2) + 'px;top:' + (a.top + a.height / 2 - s / 2) + 'px;width:' + s + 'px;height:' + s + 'px'; document.body.appendChild(g);
    const dx = z.left + z.width / 2 - a.left - a.width / 2, dy = z.top + Math.min(z.height / 2, 120) - a.top - a.height / 2;
    g.animate([{ transform: 'none', opacity: 1 }, { transform: 'translate(' + dx * .5 + 'px,' + (dy * .5 - 46) + 'px) scale(.8)', opacity: 1, offset: .5 }, { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(.3)', opacity: .2 }], { duration: 380, easing: 'cubic-bezier(.4,0,.5,1)' }).onfinish = () => g.remove(); setTimeout(() => g.remove(), 700);
  }
  function filterDialog() {
    const D = { colors: F.colors.slice(), min: F.min, max: F.max, avail: F.avail, sort: F.sort }; const cols = new Map(); st().products.forEach(p => { if (!here(p) || (ui.posCat && p.category !== ui.posCat)) return; const h = K.hue(p); if (h) cols.set(h[0], h[1]); }); D.colors.forEach(c => cols.has(c) || cols.set(c, ''));
    const d = modal('<div class="row between"><h2>فلترة الأصناف</h2><button class="btn sm ghost" data-close>إغلاق</button></div><div class="f">الترتيب<div class="opts">' + SORT.map(x => '<button data-so="' + x[0] + '">' + x[1] + '</button>').join('') + '</div></div>' + (cols.size ? '<div class="f">اللون<div class="opts">' + [...cols].map(([n, h]) => '<button data-co="' + esc(n) + '"><i class="cdot' + (h ? '' : ' none') + '"' + (h ? ' style="background:' + esc(h) + '"' : '') + '></i>' + esc(n) + '</button>').join('') + '</div></div>' : '') +
      '<div class="grid g2"><label class="f">السعر من<input id="fMin" inputmode="decimal" dir="ltr" placeholder="0" value="' + (D.min || '') + '"></label><label class="f">السعر إلى<input id="fMax" inputmode="decimal" dir="ltr" placeholder="بدون حد" value="' + (D.max || '') + '"></label></div><label class="sw"><input type="checkbox" id="fAv"' + (D.avail ? ' checked' : '') + '><span></span>المتوفر في الفرع فقط</label><div class="row between"><button class="btn" id="fRs">مسح الكل</button><button class="btn pri" id="ok" style="min-width:170px"></button></div>', { noFocus: true });
    const draw = () => { $$('[data-so]', d.el).forEach(b => b.classList.toggle('on', b.dataset.so === D.sort)); $$('[data-co]', d.el).forEach(b => b.classList.toggle('on', D.colors.includes(b.dataset.co))); const n = cardsOf(D).length; $('#ok', d.el).innerHTML = n ? 'عرض <span class="num">' + n + '</span> صنف' : 'ما فيه نتائج'; };
    $$('[data-so]', d.el).forEach(b => b.onclick = () => { D.sort = b.dataset.so; draw(); }); $$('[data-co]', d.el).forEach(b => b.onclick = () => { const c = b.dataset.co; D.colors = D.colors.includes(c) ? D.colors.filter(x => x !== c) : D.colors.concat(c); draw(); });
    $('#fMin', d.el).oninput = e => { D.min = num(e.target.value); draw(); }; $('#fMax', d.el).oninput = e => { D.max = num(e.target.value); draw(); }; $('#fAv', d.el).onchange = e => { D.avail = e.target.checked; draw(); };
    $('#fRs', d.el).onclick = () => { d.close(); clearF(); }; $('#ok', d.el).onclick = () => { if (D.max && D.min > D.max) [D.min, D.max] = [D.max, D.min]; Object.assign(F, D); keepView(); d.close(); drawGrid(true); }; draw();
  }
  // البائع يتحدد في نافذة الدفع وهو إلزامي. فرع فيه بائع واحد ينختار لحاله
  const canSell = () => K.branchStaff(posBranch());
  function sellerBar(c) {
    const l = K.sellers(posBranch()), all = canSell(), sp = c.salesperson_id; const show = sp && !l.some(s => s.id === sp) ? l.concat(st().staff.filter(s => s.id === sp)) : l, more = all.some(s => !show.includes(s));
    return '<div class="sellers' + (sp ? '' : ' need') + '"><h2>' + (sp ? 'البائع' : 'مين البائع؟') + '</h2><div class="sl">' + show.map(s => '<button data-sp="' + s.id + '" class="' + (s.id === sp ? 'on' : '') + '" aria-pressed="' + (s.id === sp) + '">' + K.avatar(s) + esc(K.shortName(s.full_name)) + '</button>').join('') + (more ? '<button id="spB" class="more">غيرهم</button>' : '') + '</div></div>';
  }
  let flash = null, shown = 0; const lastQ = new Map(); const qKey = i => i.product_id + '|' + JSON.stringify(i.choice || '') + '|' + (i.rem ? 'r' : '');
  const isM = p => p.unit === 'متر'; const qv = n => qtyf(n).replace(/,/g, '');
  const chName = i => i.choice ? choiceText(i.choice) : '';
  const lineSub = (p, i) => i.rem ? '<span class="chs rmt">' + icon('rem') + 'قطعة بواقي</span>' + (i.discount ? ' <span class="ok">خصم <span class="num">' + money(i.discount) + '</span></span>' : '') : (i.choice ? '<span class="chs" data-chg>' + esc((p.kit_choice || {}).label || 'النوع') + ': <b>' + esc(chName(i)) + '</b>' + icon('pen') + '</span><br>' : '') + '<span class="eprice" title="تعديل السعر لهذي الفاتورة"><span class="num' + (i.price != null ? ' chp' : '') + '">' + money(priceOf(i)) + '</span> لكل ' + esc(p.unit) + icon('pen') + '</span>' + (i.price != null ? ' <s class="num">' + money(p.price) + '</s>' : '') + (i.discount ? ' <span class="ok">خصم <span class="num">' + money(i.discount) + '</span></span>' : '');
  const sumRows = t => (t.disc ? '<span>قبل الخصم</span><span class="num">' + money(t.gross) + '</span><span class="ok">الخصم</span><span class="num ok">' + money(t.disc) + '</span>' : '') + '<span>قبل الضريبة</span><span class="num">' + money(t.net) + '</span><span>الضريبة</span><span class="num">' + money(t.vat) + '</span>';
  function lineHtml(i, k) {
    const p = prod(i.product_id), m = isM(p);
    return '<div class="line pic' + (flash && flash.id === p.id ? ' ' + flash.k : '') + '" data-l="' + k + '">' + swatch(p) + '<button class="nm" data-ed="' + k + '"><b>' + esc(boxName(p, i.choice)) + '</b><span class="small mute sub">' + lineSub(p, i) + '</span></button><span class="lt num">' + money(lineT(i)) + '</span>' +
      (i.rem ? '<div class="qty fixed"><span class="num">' + qtyf(i.qty) + '</span> متر</div>' : '<div class="qty"><button data-dec="' + k + '" aria-label="إنقاص">−</button><input class="v num" data-q="' + k + '" inputmode="' + (m ? 'decimal' : 'numeric') + '" autocomplete="off" dir="ltr" value="' + qv(i.qty) + '" aria-label="' + (m ? 'عدد الأمتار' : 'العدد') + '، ' + esc(p.name) + '"><button data-inc="' + k + '" aria-label="زيادة">+</button></div>') + '<button class="ib del" data-del="' + k + '" aria-label="حذف ' + esc(p.name) + '" title="حذف">' + icon('trash') + '</button></div>';
  }
  // الكتابة في خانة الكمية تحدّث المجاميع مكانها بدون إعادة رسم، عشان زر الدفع يشتغل من أول ضغطة
  function live(k) {
    const i = getCart().items[k], p = prod(i.product_id), el = $('#cart [data-l="' + k + '"]'), t = totals(); lastQ.set(qKey(i), +i.qty); $('.lt', el).textContent = money(lineT(i)); $('.sub', el).innerHTML = lineSub(p, i);
    $('#cart .tot').innerHTML = sumRows(t); $('#pay .num').textContent = money(t.total); $('#showCart .num').textContent = money(t.total); shown = t.total; keep(); marks();
  }
  function bindQty() {
    const c = getCart();
    $$('#cart [data-q]').forEach(q => {
      const k = +q.dataset.q, i = c.items[k], p = prod(i.product_id), ok = v => v > 0 && v < 100000 && (isM(p) || v === Math.round(v));
      q.onfocus = () => { setTimeout(() => q.select(), 0); };
      q.oninput = () => { const v = r2(num(q.value)); if (!ok(v)) return; i.qty = v; refit(i); live(k); };
      q.onblur = () => { if (c.items[k] !== i || !q.isConnected) return; const v = r2(num(q.value)); if (v > 0 && !ok(v)) toast('هذا الصنف ينباع بالعدد، اكتب رقم صحيح', true); q.value = qv(i.qty); };
      q.onkeydown = e => {
        if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); const v = r2(+i.qty + (e.key === 'ArrowUp' ? 1 : -1) ); if (v > 0) { i.qty = v; refit(i); q.value = qv(v); live(k); } return; }
        if (e.key !== 'Enter') return; e.preventDefault(); const s = digits(q.value).trim();
        if (s.length > 6 && !s.includes('.')) { i.qty = +q.dataset.was; refit(i); q.value = qv(i.qty); live(k); q.blur(); if (!scan(s)) { beep(false); toast('ما فيه صنف بهذا الباركود: ' + s, true); } return; } q.blur();
      };
      q.dataset.was = i.qty; q.addEventListener('focus', () => { q.dataset.was = i.qty; });
    });
  }
  // حساب المالك يشوف ويجرب الكاشير بس ما يصدر فواتير (والقاعدة ترفضها بعد)
  const owner = () => { try { return me().role === 'admin' && !window.KISWA_OWNER_SELL; } catch (e) { return false; } };
  function drawCart() {
    const c = getCart(), t = totals(), sh = K.openShiftOf(posBranch()), who = c.customer_name || c.customer_phone, sp = st().staff.find(x => x.id === c.salesperson_id);
    const tool = (id, ic, t, off, cls) => '<button class="ib ct' + (cls || '') + '" id="' + id + '" title="' + t + '" aria-label="' + t + '"' + (off ? ' disabled' : '') + '>' + icon(ic) + '</button>';
    const top0 = ($('#lines') || {}).scrollTop || 0; $('#cart').innerHTML = '<div class="ch"><button class="btn icon ghost sm" id="hideCart" aria-label="رجوع للأصناف" style="display:none">' + icon('back') + '</button>' + (canSell().length ? '<button class="pick-b spk' + (sp ? ' set' : '') + '" id="spC" title="' + esc(sp ? 'البائع: ' + sp.full_name : 'اختيار البائع') + '">' + (sp ? K.avatar(sp) : icon('staff')) + '<span>' + esc(sp ? K.shortName(sp.full_name) : 'البائع') + '</span></button>' : '') + '<button class="pick-b' + (who ? ' set' : '') + '" id="cuB" title="' + esc(who || 'إضافة عميل') + '">' + icon('mine') + '<span>' + esc(who || 'العميل') + (c.company ? ' <em class="tag">ضريبية</em>' : '') + '</span></button>' + tool('newInv', 'plus', 'فاتورة جديدة') + tool('hold', 'hold', 'تعليق الفاتورة', !t.count) + tool('clr', 'trash', 'إلغاء الفاتورة', !t.count, ' red') + '</div>' +
      K.custStrip(c) + (c.resv ? '<div class="rvbar">' + icon('gift') + '<span>استلام الحجز <b class="num">' + esc(c.resv.no) + '</b>، العربون المدفوع <b class="num">' + money(c.resv.deposit) + '</b> ر.س ينخصم من الفاتورة</span><button class="btn sm ghost" id="rvX">إلغاء الاستلام</button></div>' : '') + '<div class="lines" id="lines">' + (c.items.length ? c.items.map(lineHtml).join('') : (K.idle && !c.resv ? K.idle.html(posBranch()) : '<div class="empty blank">' + icon('scan') + '<b>الفاتورة فاضية</b><span>امسح الباركود أو اختر صنف من القائمة</span></div>')) + '</div>' +
      '<div class="sum"><div class="sx"><button class="mini' + (t.disc ? ' set' : '') + (dcHint() && t.count && !t.disc ? ' dchint' : '') + '" id="dcB"' + (t.count ? '' : ' disabled') + '>' + icon('percent') + 'خصم' + (dcHint() && t.count && !t.disc ? '<i class="dctip">خصم ' + dcHint() + '% من هنا</i>' : '') + '</button>' + (c.resv || !API.live ? '' : '<button class="mini" id="rsB" title="حجز الأصناف للعميل بعربون"' + (t.count && sh ? '' : ' disabled') + '>' + icon('gift') + 'حجز</button>') + '<button class="mini' + (c.gift ? ' set' : '') + '" id="gfB"' + (c.gift ? ' title="' + esc([c.gift.to, c.gift.msg].filter(Boolean).join(' · ')) + '"' : '') + '>' + icon('gift') + 'هدية</button><button class="mini' + (c.note ? ' set' : '') + '" id="ntB"' + (c.note ? ' title="' + esc(c.note) + '"' : '') + '>' + icon('note') + 'ملاحظة</button><div class="tot">' + sumRows(t) + '</div></div>' +
      '<div class="payrow"><button class="qtb" id="qtB" title="عرض سعر للعميل بالأصناف الحالية">' + icon('quote') + '<span>عرض سعر</span></button><button class="paybtn' + (owner() ? ' own' : '') + '" id="pay"' + (t.count && sh && !owner() ? '' : ' disabled') + (owner() ? ' title="حساب المالك للاطلاع فقط، البيع من حساب الفرع"' : '') + '><span>' + (owner() ? 'معاينة فقط <small>حساب المالك ما يصدر فواتير</small>' : sh ? 'الدفع' + (t.count ? ' <small>' + (t.count === 1 ? 'صنف واحد' : t.count === 2 ? 'صنفين' : '<i class="num">' + t.count + '</i> ' + (t.count < 11 ? 'أصناف' : 'صنف')) + '</small>' : '') : 'افتح الكاشير أولاً') + '</span><span class="num">' + money(t.total) + '</span></button></div></div>';
    $('#showCart').innerHTML = '<span>الفاتورة ' + (t.count ? '(' + t.count + ')' : '') + '</span><span class="num">' + money(t.total) + '</span>';
    $('#lines').scrollTop = top0; bindQty(); dockInfo();
    // الكمية تدور مثل البكرة لما تتغير بـ + أو −
    { const seen = new Set(); c.items.forEach((i, k) => { const key = qKey(i), o = lastQ.get(key), q = $('#cart [data-q="' + k + '"]'); seen.add(key); if (q && o != null && o !== +i.qty && window.KFx) KFx.drum(q, o, +i.qty); lastQ.set(key, +i.qty); }); [...lastQ.keys()].forEach(x => { if (!seen.has(x)) lastQ.delete(x); }); } if (shown !== t.total) { const was = money(shown || 0); shown = t.total; pop($('#showCart .num')); if (window.KMotion && t.count) KMotion.roll($('#pay>.num'), was, 300); else pop($('#pay .num')); } flash = null; if (K.idle) K.idle.bind(drawCart); if (K.dockTiles) K.dockTiles();
    const by = (a, f) => $$('#cart [data-' + a + ']').forEach(b => b.onclick = () => f(+b.dataset[a]));
    by('inc', k => { const i = c.items[k]; i.qty = r2(+i.qty + 1); refit(i); flash = { id: i.product_id, k: 'bump' }; changed(); }); by('dec', k => { const i = c.items[k]; flash = { id: i.product_id, k: 'bump' }; i.qty = r2(+i.qty - 1); if (i.qty <= 0) c.items.splice(k, 1); else refit(i); changed(); });
    by('del', k => { c.items.splice(k, 1); changed(); }); $$('#cart [data-ed]').forEach(b => b.onclick = e => { const k = +b.dataset.ed, i = c.items[k]; if (i.rem) return toast('قطعة البواقي سعرها وطولها ثابت'); if (e.target.closest('[data-chg]')) return choiceDialog(prod(i.product_id), o => { i.choice = o; changed(); }, i.choice); lineDialog(k, !!e.target.closest('.eprice')); });
    $('#hold').onclick = hold; $('#newInv').onclick = () => { if (c.items.length) hold(); else { cart = blank(); changed(); } }; $('#clr').onclick = () => { const old = JSON.stringify(c); cart = blank(); changed(); undo('انلغت الفاتورة', () => { cart = JSON.parse(old); changed(); }); };
    $('#cuB').onclick = customerDialog; const cps = $('#cpS'); if (cps) cps.onclick = () => K.custProfile(c.customer_id, posBranch(), resvToCart); const rvx = $('#rvX'); if (rvx) rvx.onclick = () => { delete c.resv; changed(); }; const rsb = $('#rsB'); if (rsb) rsb.onclick = reserve; if (c.customer_id && K.wallet && K.wallet(c.customer_id) === undefined) K.loadWallet(c.customer_id).then(() => { if (getCart() === c && $('#cart')) drawCart(); }); if (c.customer_id && API.live && !K.custProfileData(c.customer_id)) K.loadProfile(c.customer_id).then(() => { if (getCart() === c && $('#cart')) drawCart(); }); const sb = $('#spC'); if (sb) sb.onclick = () => salesDialog(changed); $('#dcB').onclick = discountDialog; $('#ntB').onclick = noteDialog; $('#gfB').onclick = () => K.giftDialog(c.gift, g => { if (g) c.gift = g; else delete c.gift; changed(); }); $('#qtB').onclick = () => quoteDialog(); $('#pay').onclick = payDialog;
    const hc = $('#hideCart'); hc.style.display = window.innerWidth <= 820 ? '' : 'none'; hc.onclick = () => $('#cart').classList.remove('open'); $('#showCart').onclick = () => $('#cart').classList.add('open');
  }
  function changed() { keep(); drawCart(); marks(); }
  function undo(msg, f) { const t = toast(msg); const b = document.createElement('button'); b.className = 'btn sm'; b.style.cssText = 'margin-inline-start:12px;color:var(--ink)'; b.textContent = 'تراجع'; b.onclick = () => { t.remove(); f(); }; t.appendChild(b); }
  // الخصم المحفوظ نسبة: يتغير مع الكمية
  function refit(i) { const cap = Math.max(0, floor2(listG(i) * limit() / 100 - Math.max(0, listG(i) - gross(i)))); if (i.pct) i.discount = Math.min(floor2(gross(i) * i.pct / 100), cap); else if (i.discount > cap) i.discount = cap; }
  const floor2 = n => Math.floor(n * 100 + 1e-6) / 100;

  // الضغطة تضيف على طول: متر واحد للقماش وقطعة للباقي، والكمية تتعدل من الفاتورة
  function add(p, qty, ch, src) {
    if (p.kit_choice && !ch) return choiceDialog(p, o => add(p, qty, o, src));
    const c = getCart(), same = i => !i.rem && i.product_id === p.id && (i.choice || '') === (ch || ''); const ex = c.items.find(same); if (ex) { ex.qty = r2(+ex.qty + qty); refit(ex); } else c.items.push(Object.assign({ product_id: p.id, qty, discount: 0 }, ch ? { choice: ch } : {}));
    beep(true); const left = (ch ? choiceStock(p, ch) : stockOf(p.id)) - c.items.filter(i => i.product_id === p.id && (i.choice || '') === (ch || '')).reduce((a, i) => a + +i.qty, 0); if (left < 0) { const tt = toast('المتوفر من ' + p.name + ' أقل من الكمية المطلوبة', !st().settings.allow_negative_stock); if (API.live && tt) { const b = document.createElement('button'); b.className = 'btn sm'; b.style.cssText = 'margin-inline-start:12px;color:var(--ink)'; b.textContent = 'وين متوفر؟'; b.onclick = () => { tt.remove(); K.whereDialog(p, posBranch(), -left); }; tt.appendChild(b); const w = b.cloneNode(); w.textContent = 'قائمة الانتظار'; w.onclick = () => { tt.remove(); K.waitDialog({ product: p }); }; tt.appendChild(w); } }
    const l0 = $('#lines'), top = l0 ? l0.scrollTop : 0; flash = { id: p.id, k: ex ? 'bump' : 'fresh' }; changed(); fly(); if ((ui.posQ || '').trim()) { ui.posQ = ''; const qi = $('#posQ'); if (qi) qi.value = ''; drawGrid(true); } const l = $('#lines'); if (l) { l.scrollTop = ex ? top : l.scrollHeight; const z = ex && $('.line.bump', l); if (z) z.scrollIntoView({ block: 'nearest' }); }
  }
  // نافذة اختيار النقش: إجبارية، وكل نقش جنبه كم طقم يطلع منه في الفرع
  // بطاقة التشكيل اليدوي: مروحة من ثلاث سجادات، وكل وحدة تتبدل بنعومة على نقش ثاني
  function mixCard(p, opts) {
    const l = opts.filter(o => !isPack(o)), n = l.length, at = k => swatch(l[k % n], '', ''), f = [0, 1, 2].map(k => '<i class="mf" style="--k:' + k + '">' + at(k) + (n > 3 ? at(k + 3) : '') + '</i>').join('');
    return '<button class="mcm" id="mcm"><i class="mcm-bg" aria-hidden="true"></i><span class="mcm-t"><b>تشكيل يدوي</b><small>اختر كل سجادة وكل شرشف لحاله</small><span class="mcm-p"><em>' + (+p.kit_choice.qty === 3 ? '3 سجادات' : 'السجاد') + '</em><em>' + (flatKit(p.kit).length === 3 ? '3 شراشف' : 'الشراشف') + '</em></span></span><span class="mcm-f" aria-hidden="true">' + f + '</span></button>';
  }
  function choiceDialog(p, done, cur, to) {
    if (isMulti(p) && /[,|]/.test(cur || '')) return multiChoice(p, done, cur, to);
    const ch = p.kit_choice, opts = (ch.options || []).map(prod).filter(o => o && (o.active !== false || (Array.isArray(o.kit) && o.kit.length)));
    const d = modal('<div class="row between"><div><h2>' + esc(ch.label || 'اختر النوع') + '</h2><span class="mute small">' + esc(p.name) + '</span></div><button class="btn sm ghost" data-close>إغلاق</button></div>' + (isMulti(p) ? mixCard(p, opts) : '') + '<div class="chg">' + opts.map(o => { const n = choiceStock(p, o.id); return '<button class="chc' + (o.id === cur ? ' on' : '') + (n ? '' : ' out') + '" data-o="' + o.id + '">' + swatch(o, '', 'width:100%;height:120px;border-radius:12px') + '<b>' + esc(o.name) + '</b><span class="small ' + (n ? 'mute' : 'bad') + '">' + (n ? 'متوفر ' + n : 'غير متوفر') + '</span></button>'; }).join('') + '</div>', { wide: true, noFocus: true });
    $$('[data-o]', d.el).forEach(b => b.onclick = () => { d.close(); done(b.dataset.o); });
    const mm = $('#mcm', d.el); if (mm) mm.onclick = () => { d.close(); multiChoice(p, done, cur, to); };
  }
  // التشكيل اليدوي لبوكس الثلاث: يبدأ فاضي، وكل ضغطة تزيد حبة، وإذا اكتملت الثلاث ما تنضاف رابعة إلا بعد إنقاص وحدة
  function multiChoice(p, done, cur, to) {
    const ch = p.kit_choice, w = whOf(posBranch()), s = w ? K.avail(w.id) : {}, [rg, rb] = String(cur || '').split('|'), base = flatKit(p.kit);
    const on = l => (l || []).map(prod).filter(o => o && o.id && !isPack(o) && o.active !== false), l0 = rg ? rg.split(',') : [];
    const G = [{ k: 'b', t: 'ألوان الشراشف', N: base.length, opts: on(ch.robes), nm: robeName, pick: rb ? rb.split(',') : l0.length > 1 ? base.slice() : [] },
      { k: 'r', t: 'نقشات السجاد', N: +ch.qty, opts: on(ch.options), nm: id => shortRug(prod(id).name), pick: l0.length > 1 ? l0 : [] }].filter(g => g.opts.length > 1);
    const left = id => Math.max(0, Math.floor(+s[id] || 0)), all = G.reduce((x, g) => x + g.N, 0);
    const lab = to === 'quote' ? 'أضف للعرض' : cur ? 'حفظ التشكيل' : 'أضف للسلة';
    // الشريط العلوي: خانة لكل حبة، والصورة تطير من البطاقة وتركب في خانتها
    const tray = '<div class="mxt" id="mxt"><i class="mcm-bg" aria-hidden="true"></i><div class="mxh"><h2>تشكيل يدوي</h2><small>' + esc(p.name) + '</small></div><div class="mxs">' + G.map(g => '<div class="mxg" data-s="' + g.k + '"><div class="mxr">' + Array.from({ length: g.N }, () => '<button type="button" class="mxo" disabled></button>').join('') + '</div><small>' + (g.k === 'r' ? 'السجاد' : 'الشراشف') + '</small></div>').join('') + '</div>' +
      '<div class="mxd" role="status"><svg viewBox="0 0 44 44" aria-hidden="true"><circle cx="22" cy="22" r="19"/><circle class="pr" cx="22" cy="22" r="19" pathLength="100"/><path d="m14 22.5 5.6 5.6L30.5 17" pathLength="100"/></svg><b><span class="mxw">باقي</span> <span class="num mxn"></span></b></div><button class="mxc" data-close aria-label="إغلاق">×</button></div>';
    const d = modal(tray + G.map(g => '<section class="mcg" data-g="' + g.k + '"><div class="mch"><h3>' + g.t + '</h3><span class="mcc num"></span></div><div class="mcl">' + g.opts.map(o => { const n = left(o.id); return '<div class="mcx' + (n ? '' : ' out') + '" style="--i:' + g.opts.indexOf(o) + '" data-c="' + o.id + '"><button class="mca" data-o="' + o.id + '" aria-label="زيادة ' + esc(o.name) + '">' + swatch(o) + '<b>' + esc(g.nm(o.id)) + '</b><span class="small ' + (n ? 'mute' : 'bad') + '">' + (n ? 'متوفر ' + n : 'غير متوفر') + '</span></button><div class="mcq"><button data-m="' + o.id + '" aria-label="إنقاص ' + esc(o.name) + '">−</button><span class="num"></span><button data-o="' + o.id + '" aria-label="زيادة ' + esc(o.name) + '">+</button></div></div>'; }).join('') + '</div></section>').join('') +
      '<div class="mcf"><button class="btn pri" id="mcok"></button></div>', { wide: true, noFocus: true });
    d.el.classList.add('mxm');
    const ok = $('#mcok', d.el), T = $('#mxt', d.el), EASE = 'cubic-bezier(.3,.9,.3,1)'; let was = false;
    const fly1 = (src, slot) => {
      const im = $('.swatch', slot); if (!im || calm() || !im.animate) return; const A = src.getBoundingClientRect(), B = slot.getBoundingClientRect(); if (!A.width || !B.width) return;
      const c = im.cloneNode(true); c.classList.add('mxf', 'seen'); c.style.cssText += ';left:' + B.left + 'px;top:' + B.top + 'px;width:' + B.width + 'px;height:' + B.height + 'px'; d.el.appendChild(c);
      const dx = A.left + A.width / 2 - B.left - B.width / 2, dy = A.top + A.height / 2 - B.top - B.height / 2, D = 620;
      im.animate([{ opacity: 0 }, { opacity: 0 }], { duration: D - 30 });
      c.animate([{ transform: 'translate(' + dx + 'px,' + dy + 'px) scale(1.15) rotate(0deg)', opacity: .5, easing: 'cubic-bezier(.35,0,.35,1)' }, { transform: 'translate(' + dx * .45 + 'px,' + (dy * .45 - 26) + 'px) scale(1.5) rotate(-5deg)', opacity: 1, offset: .48, easing: 'cubic-bezier(.3,0,.2,1)' }, { transform: 'none', opacity: 1 }], { duration: D }).onfinish = () => { c.remove(); if (slot.isConnected) slot.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.14)' }, { transform: 'scale(.97)' }, { transform: 'scale(1)' }], { duration: 420, easing: 'ease-out' }); };
    };
    const draw = src => {
      let n = 0;
      G.forEach(g => { const e = $('[data-g=' + g.k + ']', d.el), c = $('.mcc', e), S = $$('[data-s=' + g.k + '] .mxo', T); n += g.pick.length; c.textContent = g.pick.length + '/' + g.N; c.classList.toggle('ok', g.pick.length === g.N);
        S.forEach((b, k) => { const id = g.pick[k] || ''; b.classList.toggle('nx', k === g.pick.length); if ((b.dataset.id || '') === id) return; b.dataset.id = id; b.disabled = !id; b.innerHTML = id ? swatch(prod(id)) : ''; if (id) { b.title = g.nm(id); b.setAttribute('aria-label', 'شيل ' + g.nm(id)); const w0 = $('.swatch', b); w0.classList.add('seen'); if (src && src.g === g && k === g.pick.length - 1) fly1(src.el, b); } else { b.removeAttribute('title'); b.removeAttribute('aria-label'); } });
        $$('[data-c]', e).forEach(x => { const q = $('.mcq span', x), m = g.pick.filter(i => i === x.dataset.c).length; x.classList.toggle('on', m > 0); if (q.textContent !== '' && q.textContent !== String(m)) pop(q); q.textContent = m; $('[data-m]', x).disabled = !m; $('.mcq [data-o]', x).disabled = g.pick.length >= g.N; }); });
      const full = n === all; ok.disabled = !full; T.classList.toggle('done', full); $('.pr', T).style.strokeDashoffset = 100 - n / all * 100; $('.mxw', T).textContent = full ? 'اكتمل العدد' : 'باقي'; $('.mxn', T).textContent = full ? '' : all - n;
      if (full !== was || !ok.innerHTML) ok.innerHTML = full ? icon('cart') + '<span>' + lab + '</span>' : '<span>اختر الشراشف والسجاد</span>'; was = full;
    };
    const drop = (g, k) => { if (k < 0) return; const b = $$('[data-s=' + g.k + '] .mxo', T)[k], im = b && $('.swatch', b); if (im && im.animate && !calm()) { const B = b.getBoundingClientRect(), c = im.cloneNode(true); c.classList.add('mxf'); c.style.cssText += ';left:' + B.left + 'px;top:' + B.top + 'px;width:' + B.width + 'px;height:' + B.height + 'px'; d.el.appendChild(c); c.animate([{ transform: 'none', opacity: 1 }, { transform: 'translateY(22px) scale(.6)', opacity: 0 }], { duration: 300, easing: EASE }).onfinish = () => c.remove(); } g.pick.splice(k, 1); draw(); };
    G.forEach(g => { const e = $('[data-g=' + g.k + ']', d.el);
      $$('[data-o]', e).forEach(b => b.onclick = () => { if (g.pick.length >= g.N) return toast(g.k === 'r' ? 'اكتمل السجاد، نقّص وحدة عشان تغيّر' : 'اكتملت الشراشف، نقّص وحدة عشان تغيّر', true); g.pick.push(b.dataset.o); draw({ g, el: $('.swatch', b.closest('.mcx')) }); });
      $$('[data-m]', e).forEach(b => b.onclick = () => drop(g, g.pick.lastIndexOf(b.dataset.m)));
      $$('[data-s=' + g.k + '] .mxo', T).forEach((b, k) => b.onclick = () => { if (g.pick[k]) drop(g, k); }); });
    ok.onclick = () => { if (ok.disabled) return; const by = k => (G.find(g => g.k === k) || {}).pick; d.close(); done(chKey(p, by('r'), by('b'))); if (to !== 'quote') okBadge(cur ? 'انحفظ التشكيل' : 'انضاف للسلة'); };
    draw();
  }
  // علامة صح خفيفة وسط الشاشة، تختفي لحالها وما توقف الشغل
  function okBadge(txt) {
    $$('.okb').forEach(x => x.remove()); const e = document.createElement('div'); e.className = 'okb'; e.setAttribute('role', 'status');
    e.innerHTML = '<svg viewBox="0 0 44 44" aria-hidden="true"><circle cx="22" cy="22" r="19" pathLength="100"/><path d="m14 22.5 5.6 5.6L30.5 17" pathLength="100"/></svg><b>' + esc(txt) + '</b>'; document.body.appendChild(e); setTimeout(() => e.classList.add('bye'), 1250); setTimeout(() => e.remove(), 1650);
  }
  function colorDialog(v) {
    const p = v[0], one = new Set(v.map(x => +x.price)).size === 1; const d = modal('<div class="row between"><div><h2>' + esc(p.model_name) + '</h2>' + (one ? '<span class="mute small"><span class="num">' + money(p.price) + '</span> ر.س لكل ' + esc(p.unit) + '</span>' : '') + '</div><button class="btn sm ghost" data-close>إلغاء</button></div><div class="vpick">' + v.map(x => { const s = stockOf(x.id); return '<button data-v="' + x.id + '" class="' + (s <= 0 ? 'out' : '') + '">' + swatch(x) + '<span><b>' + esc([x.color, x.size].filter(Boolean).join('، ') || x.name) + '</b><span class="small mute">' + (one ? '' : '<b class="num" style="display:inline">' + money(x.price) + '</b>، ') + (s <= 0 ? 'نفد' : '<span class="num">' + qtyf(s) + '</span> ' + esc(x.unit)) + '</span></span></button>'; }).join('') + '</div>', { wide: v.length > 6, noFocus: true });
    $$('[data-v]', d.el).forEach(b => b.onclick = () => { d.close(); add(prod(b.dataset.v), 1); });
  }

  // ---------- لوحة الأرقام ----------
  const PAD = '<div class="pad">' + ['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', '⌫'].map(x => '<button type="button" data-k="' + x + '"' + (x === '⌫' ? ' aria-label="مسح رقم"' : '') + '>' + x + '</button>').join('') + '</div>';
  function typer(get, set) { let fresh = true; const f = k => { let v = fresh ? '' : String(get()); if (k === '⌫') v = fresh ? '' : v.slice(0, -1); else if (k === '.') { if (!v.includes('.')) v = (v || '0') + '.'; } else if (!/\.\d\d$/.test(v) && v.length < 9) v = v === '0' ? k : v + k; fresh = false; set(v); }; f.reset = () => { fresh = true; }; f.typed = () => { fresh = false; }; return f; }
  // تعديل الصنف في السلة: السعر والكمية والخصم. السعر الأقل من سعر القائمة ينحسب خصم ضمن حد الكاشير
  function lineDialog(k, atPrice) {
    const c = getCart(), i = c.items[k], p = prod(i.product_id), lim = limit(); let pct = i.pct || 0;
    const d = modal('<div class="row">' + swatch(p, '', 'width:52px;height:52px;border-radius:10px') + '<div style="flex:1"><h2>' + esc(p.name) + '</h2><span class="mute small">سعر القائمة <span class="num">' + money(p.price) + '</span> ر.س لكل ' + esc(p.unit) + '، المتوفر <span class="num">' + qtyf(stockOf(p.id)) + '</span></span></div></div>' +
      '<div class="grid g3"><label class="f">سعر ال' + esc(p.unit) + ' (ر.س)<input id="lp" inputmode="decimal" dir="ltr" value="' + priceOf(i) + '"></label><label class="f">الكمية (' + esc(p.unit) + ')<input id="lq" inputmode="decimal" dir="ltr" value="' + String(i.qty) + '"></label><label class="f">الخصم (ر.س)<input id="ld" inputmode="decimal" dir="ltr" value="' + (i.discount || '') + '" placeholder="0.00"></label></div><p class="small mute" id="lpn" style="margin:-4px 0 0"></p>' +
      '<div class="chips">' + [5, 10, 15, 20, 25].filter(x => x <= lim).map(x => '<button class="chip" data-pc="' + x + '">خصم ' + x + '%</button>').join('') + '<button class="chip" data-pc="0">بدون خصم</button></div>' + (lim < 100 ? '<p class="mute small" style="margin:0">أقصى خصم لك ' + lim + '% من سعر القائمة، ويدخل فيه تنزيل السعر. الأكثر يحتاج مدير الفرع.</p>' : '') + '<div class="chg"><span>إجمالي الصنف</span><span class="num" id="lt"></span></div><div class="row between"><button class="btn danger" id="dl">حذف الصنف</button><div class="row"><button class="btn" data-close>إلغاء</button><button class="btn pri" id="ok">حفظ</button></div></div>', { noFocus: true });
    if (API.live) { const wb = document.createElement('button'); wb.className = 'btn sm'; wb.type = 'button'; wb.innerHTML = icon('transfers') + 'وين متوفر؟'; wb.onclick = () => { d.close(); K.whereDialog(p, posBranch(), +i.qty); }; $('.row', d.el).appendChild(wb); }
    const P = $('#lp', d.el), Q = $('#lq', d.el), D = $('#ld', d.el); const g = () => r2(num(Q.value) * num(P.value));
    const upd = () => { if (pct) D.value = floor2(g() * pct / 100) || ''; $('#lt', d.el).textContent = money(g() - num(D.value)); const v = r2(num(P.value)), n = $('#lpn', d.el); n.className = 'small ' + (v > p.price ? 'ok' : v < p.price ? 'warn' : 'mute'); n.textContent = v === r2(p.price) || !P.value ? '' : v > p.price ? 'أعلى من سعر القائمة بـ ' + money(v - p.price) + ' ر.س' : 'أقل من سعر القائمة بـ ' + money(p.price - v) + ' ر.س، وينحسب خصم'; };
    P.oninput = upd; Q.oninput = upd; D.oninput = () => { pct = 0; upd(); }; $$('[data-pc]', d.el).forEach(b => b.onclick = () => { pct = +b.dataset.pc; if (!pct) D.value = ''; upd(); }); upd();
    const f = atPrice ? P : null; if (f) setTimeout(() => { f.focus(); f.select(); }, 60);
    $$('input', d.el).forEach(x => x.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); $('#ok', d.el).click(); } });
    $('#dl', d.el).onclick = () => { c.items.splice(k, 1); d.close(); changed(); };
    $('#ok', d.el).onclick = () => {
      const q = p.unit === 'متر' ? r2(num(Q.value)) : num(Q.value), pr = r2(num(P.value)), x = r2(num(D.value)), list = r2(q * p.price), line = r2(q * pr - x);
      if (!(pr > 0)) { toast('اكتب سعر صحيح', true); return P.focus(); } if (!(q > 0)) return toast('الكمية لازم أكبر من صفر', true); if (p.unit !== 'متر' && q !== Math.round(q)) return toast('الكمية لازم عدد صحيح لهذا الصنف', true);
      if (line < 0) return toast('الخصم أكبر من قيمة الصنف', true); if (list - line > r2(list * lim / 100) + 0.001) return toast('التخفيض يتجاوز ' + lim + '% المسموحة لك من سعر القائمة', true);
      Object.assign(i, { qty: q, discount: x, pct, price: pr === r2(p.price) ? null : pr }); d.close(); changed();
    };
  }
  // ---------- جولة «كيف أسوي الخصم»: تظهر بعد «فهمت» في تنبيه الإدارة ----------
  function discTour() {
    let pct = ''; try { pct = localStorage.getItem('kiswa-dctour') || ''; } catch (e) { return; } if (!pct || $('.tour') || $('.ntc') || $('.modal')) return;
    const S = [
      ['#pg', 'الخطوة 1 من 3', 'أضف أصناف العميل للفاتورة', 'اختر الأصناف من هنا أو امسح الباركود، مثل أي بيع عادي.'],
      ['#dcB', 'الخطوة 2 من 3', 'اضغط زر «خصم»', 'الزر تحت الفاتورة، جنب «هدية» و«ملاحظة». بيتلوّن ذهبي عشان تلقاه بسهولة.'],
      ['#dcB', 'الخطوة 3 من 3', 'اختر ' + pct + '% وبعدها اضغط دفع', '<span class="tchips">' + [5, 10, 15, 20].map(x => '<i' + (String(x) === pct ? ' class="on"' : '') + '>' + x + '%</i>').join('') + '</span>بيطلع لك مربع فيه النسب، اضغط ' + pct + '% والخصم ينطبق على الفاتورة كلها.'],
    ];
    const t = document.createElement('div'); t.className = 'tour'; t.innerHTML = '<i class="tspot"></i><div class="tbox" role="dialog" aria-live="polite"></div>'; document.body.appendChild(t);
    const end = () => { try { localStorage.removeItem('kiswa-dctour'); } catch (e) { /* */ } t.remove(); window.removeEventListener('resize', place); };
    let k = 0;
    function place() {
      const el = $(S[k][0]); const sp = $('.tspot', t), bx = $('.tbox', t); if (!el) return end(); const r = el.getBoundingClientRect(), pad = 8;
      Object.assign(sp.style, { left: r.left - pad + 'px', top: r.top - pad + 'px', width: r.width + pad * 2 + 'px', height: r.height + pad * 2 + 'px' });
      const bw = Math.min(340, innerWidth - 24), below = r.bottom + 230 < innerHeight, big = r.height > innerHeight * 0.5;
      let top = big ? r.top + 40 : below ? r.bottom + 16 : r.top - 16 - bx.offsetHeight; let left = Math.min(Math.max(12, r.left + r.width / 2 - bw / 2), innerWidth - bw - 12);
      Object.assign(bx.style, { width: bw + 'px', top: Math.max(12, top) + 'px', left: left + 'px' });
    }
    function step() {
      const [, n, h, p] = S[k];
      $('.tbox', t).innerHTML = '<small>' + n + '</small><b>' + h + '</b><p>' + p + '</p><div class="tnav"><button class="tskip">تخطّي</button><button class="tnext">' + (k === S.length - 1 ? 'تمام، فهمت' : 'التالي') + '</button></div>';
      $('.tskip', t).onclick = end; $('.tnext', t).onclick = () => { k++; k < S.length ? step() : end(); };
      place(); setTimeout(place, 30);
    }
    window.addEventListener('resize', place); step();
  }
  K.discTour = discTour;
  // تلميح مكان زر الخصم بعد تنبيه الإدارة، يختفي أول ما يستخدمه الكاشير
  const dcHint = () => { try { return localStorage.getItem('kiswa-dchint') || ''; } catch (e) { return ''; } };
  function discountDialog() {
    const hp = dcHint(); try { localStorage.removeItem('kiswa-dchint'); } catch (e) { /* */ }
    const c = getCart(), t = totals(), lim = limit();
    const d = modal('<h2>خصم على كامل الفاتورة</h2><p class="mute" style="margin:0">قيمة الفاتورة قبل الخصم <b class="num">' + money(t.gross) + '</b> ر.س. يتوزع الخصم على الأصناف.' + (lim < 100 ? ' أقصى خصم لك ' + lim + '%.' : '') + '</p><div class="chips">' + [5, 10, 15, 20, 25, 30].filter(x => x <= lim).map(x => '<button class="chip" data-pc="' + x + '">' + x + '%</button>').join('') + '</div><label class="f">أو اكتب مبلغ الخصم (ر.س)<input id="dv" inputmode="decimal" dir="ltr" placeholder="0.00"></label><div class="row between"><button class="btn danger" id="rm">إزالة الخصم</button><div class="row"><button class="btn" data-close>إلغاء</button><button class="btn pri" id="ok">تطبيق المبلغ</button></div></div>');
    const pctAll = x => { c.items.forEach(i => { i.pct = x; i.discount = floor2(gross(i) * x / 100); }); d.close(); changed(); };
    $$('[data-pc]', d.el).forEach(b => b.onclick = () => pctAll(+b.dataset.pc)); $('#rm', d.el).onclick = () => pctAll(0); if (hp) { const hc = $('[data-pc="' + hp + '"]', d.el); if (hc) { hc.classList.add('pchint'); hc.insertAdjacentHTML('beforeend', '<i class="dctip">اضغط هنا</i>'); } }
    $('#ok', d.el).onclick = () => {
      const a = r2(num($('#dv', d.el).value)); if (!(a > 0)) return toast('اكتب مبلغ الخصم', true); if (a > r2(t.gross * lim / 100)) return toast('الخصم يتجاوز الحد المسموح لك (' + money(t.gross * lim / 100) + ')', true);
      c.items.forEach(i => { i.pct = 0; i.discount = floor2(gross(i) * a / t.gross); }); let left = Math.round((a - c.items.reduce((s, i) => s + i.discount, 0)) * 100);
      for (const i of c.items) { while (left > 0 && i.discount + 0.01 <= floor2(gross(i) * lim / 100) + 1e-9) { i.discount = r2(i.discount + 0.01); left--; } } d.close(); changed();
    };
  }
  function noteDialog() { const c = getCart(); const d = modal('<h2>ملاحظة على الفاتورة</h2><label class="f">تظهر للعميل في الفاتورة<input id="nt" maxlength="160" value="' + esc(c.note || '') + '"></label><div class="row end"><button class="btn" data-close>إلغاء</button><button class="btn pri" id="ok">حفظ</button></div>'); $('#ok', d.el).onclick = () => { c.note = $('#nt', d.el).value.trim(); d.close(); changed(); }; }
  function salesDialog(done) {
    const c = getCart(), bid = posBranch(), rg = K.regOf(bid), mine = rg ? K.staffOf(rg.id) : [], rest = K.branchStaff(bid).filter(s => !mine.includes(s));
    const U = l => '<div class="spg">' + l.map(s => '<button data-s="' + s.id + '" class="' + (s.id === c.salesperson_id ? 'on' : '') + '" aria-pressed="' + (s.id === c.salesperson_id) + '">' + K.avatar(s) + '<b>' + esc(K.shortName(s.full_name)) + '</b><small>' + esc(K.ROLE[s.role].replace(/ \(.*/, '')) + '</small><i class="ck">' + icon('check') + '</i></button>').join('') + '</div>', H = t => '<h3 class="small mute" style="margin:0;font-weight:500">' + t + '</h3>';
    const d = modal('<div class="row between"><div><h2>مين البائع؟</h2><span class="mute small">الفاتورة والعمولة تنحسب له</span></div><button class="btn sm ghost" data-close>إغلاق</button></div>' + (mine.length ? (rest.length ? H('موظفو ' + esc(rg.name)) : '') + U(mine) : '') + (rest.length ? (mine.length ? H('باقي موظفي الفرع') : '') + U(rest) : '') + (mine.length + rest.length ? '' : '<div class="empty">ما فيه موظفين في هذا الفرع.' + (K.can('admin') ? ' أضف أول موظف من زر «موظف جديد».' : ' المالك يضيفهم من شاشة الكاشيرات.') + '</div>') + (c.salesperson_id || (K.can('admin') && rg) ? '<div class="row between">' + (K.can('admin') && rg ? '<button class="btn sm" id="nsp">' + icon('plus') + 'موظف جديد</button>' : '<span></span>') + (c.salesperson_id ? '<button class="btn sm ghost" data-s="">إلغاء الاختيار</button>' : '') + '</div>' : ''), { noFocus: true }); const ns = $('#nsp', d.el); if (ns) ns.onclick = () => { d.close(); K.staffDialog(null, rg); };
    $$('[data-s]', d.el).forEach(b => b.onclick = () => { c.salesperson_id = b.dataset.s; d.close(); keep(); done(); });
  }
  function setCust(c, x) { c.customer_id = x ? x.id : ''; c.customer_name = x ? x.name : ''; c.customer_phone = x ? x.phone || '' : ''; c.company = !!x && x.kind === 'company'; }
  const customerDialog = () => { const c = getCart(); K.customerPicker(c, x => { setCust(c, x); changed(); }); };
  K.cartCustomer = x => { setCust(getCart(), x); keep(); };
  // «نفس طلبه السابق»: أصناف آخر فاتورة ترجع للسلة بالأسعار الحالية، ونقش الطقم نفسه
  K.repeatSale = (sale, cust) => {
    const its = st().sale_items.filter(i => i.sale_id === sale.id && !i.return_of_item_id), c = getCart(); let n = 0, gone = 0;
    if (cust) setCust(c, cust);
    its.forEach(i => {
      const p = prod(i.product_id); if (!p.id || p.active === false || !(+p.price > 0)) { gone++; return; }
      let ch = ''; if (p.kit_choice) { const o = (p.kit_choice.options || []).map(String), l = (Array.isArray(i.kit) ? i.kit : []).filter(x => o.includes(String(x.product_id))), f = l.flatMap(x => Array(Math.max(1, Math.round(+x.qty || 1))).fill(String(x.product_id))); if (!l.length) { gone++; return; } const rb = (p.kit_choice.robes || []).map(String), br = flatKit((Array.isArray(i.kit) ? i.kit : []).filter(x => rb.includes(String(x.product_id)))); ch = isMulti(p) && f.length === +p.kit_choice.qty ? chKey(p, f, br.length === flatKit(p.kit).length ? br : null) : String(l[l.length - 1].product_id); }
      const ex = c.items.find(x => x.product_id === p.id && (x.choice || '') === ch); if (ex) ex.qty = r2(+ex.qty + +i.qty); else c.items.push(Object.assign({ product_id: p.id, qty: +i.qty, discount: 0 }, ch ? { choice: ch } : {})); n++;
    });
    keep(); if (App.view === 'pos') changed(); else location.hash = 'pos';
    setTimeout(() => toast(n ? 'رجعت ' + n + ' ' + (n === 1 ? 'صنف' : 'أصناف') + ' من الفاتورة ' + sale.no + ' للسلة بالأسعار الحالية' + (gone ? '، و' + gone + ' ما رجع لأنه موقف' : '') : 'أصناف الفاتورة ' + sale.no + ' كلها موقفة', !n), 300);
    return n;
  };

  // ---------- عروض الأسعار ----------
  // العرض ما يمس المخزون ولا الوردية: يتحفظ برقم ويتأرسل للعميل، وبعدين يتحول لفاتورة بنفس الأصناف والأسعار
  const qState = q => q.status === 'sold' ? ['ok', 'انباع'] : q.status === 'cancelled' ? ['bad', 'ملغي'] : q.valid_until && q.valid_until < K.localDay(new Date()) ? ['warn', 'منتهي'] : ['', 'مفتوح'];
  // عرض السعر: فرد أو منشأة، الأصناف تتعدل هنا بدون ما تتغير السلة، وشروط الدفع والتوريد تطلع في المستند
  const PAYT = [['نقدًا', 'cash'], ['شبكة', 'card'], ['تحويل بنكي', 'bank']];
  function quoteDialog(fromList) { if (noRem('عرض السعر')) return;
    const c = getCart(), fromCart = c.items.length > 0; let days = +opt().quote_days || 7, kind = c.company ? 'company' : 'person', cuId = c.customer_id || '';
    let items = c.items.map(i => ({ product_id: i.product_id, choice: i.choice || '', qty: +i.qty, price: priceOf(i), discount: +i.discount || 0 }));
    const cu0 = cuId ? st().customers.find(x => x.id === cuId) || {} : {};
    const F = (id, label, v, extra) => '<label class="f"><span>' + label + '</span><input id="' + id + '" value="' + esc(v || '') + '" autocomplete="off"' + (extra || '') + '></label>';
    const today0 = new Date().toLocaleDateString('ar-SA-u-nu-latn-ca-gregory', { day: 'numeric', month: 'long', year: 'numeric' });
    const d = modal('<header class="qhd"><span class="qic" aria-hidden="true">' + icon('quote') + '</span><div><h2>عرض سعر جديد</h2><small>' + esc(branchName(posBranch())) + '، ' + esc(today0) + '</small></div><button class="qx" data-close aria-label="إغلاق">×</button></header>' +
      '<div class="qwrap"><div class="qform">' +
      '<section class="qsec"><div class="qst"><i class="num">1</i><h3>العميل</h3><button class="qlink" id="qcu">' + icon('mine') + 'من العملاء المحفوظين</button></div><div class="seg" id="qk"><button type="button" data-k="person">فرد</button><button type="button" data-k="company">شركة أو مؤسسة</button></div>' +
        '<div class="grid g2 qco">' + F('qn', '<span id="qnl">اسم العميل</span>', c.customer_name || cu0.name) + F('qp', '<span id="qpl">الجوال</span>', c.customer_phone || cu0.phone, ' inputmode="tel" dir="ltr" placeholder="05xxxxxxxx"') + '</div>' +
        '<div class="grid g2 qbiz">' + F('qvat', 'الرقم الضريبي <span class="mute small">(اختياري)</span>', cu0.vat_number, ' inputmode="numeric" dir="ltr" placeholder="3xxxxxxxxxxxxx3"') + F('qcr', 'السجل التجاري <span class="mute small">(اختياري)</span>', cu0.cr_number, ' inputmode="numeric" dir="ltr"') + F('qcity', 'المدينة', cu0.city) + F('qaddr', 'العنوان <span class="mute small">(الحي والشارع)</span>', [cu0.district, cu0.street].filter(Boolean).join('، ')) + F('qatt', 'اسم المسؤول <span class="mute small">(لعناية)</span>', '', ' placeholder="مثال: أ. خالد، مدير المشتريات"') + F('qmail', 'البريد الإلكتروني <span class="mute small">(اختياري)</span>', '', ' type="email" dir="ltr"') + '</div></section>' +
      '<section class="qsec"><div class="qst"><i class="num">2</i><h3>الأصناف</h3><span class="qcnt" id="qcnt"></span></div><div class="qadd">' + icon('scan') + '<input id="qs" placeholder="اكتب اسم الصنف أو امسح الباركود" autocomplete="off"><div class="qsug" id="qsug" hidden></div></div><div id="qits"></div></section>' +
      '<section class="qsec"><div class="qst"><i class="num">3</i><h3>تفاصيل العرض</h3></div>' + F('qsub', 'وصف العرض <span class="mute small">(اختياري)</span>', '', ' placeholder="مثال: أقمشة فستان سهرة، أو أطقم صلاة مع سجاد"') +
        '<div class="grid g2"><div class="f"><span>العرض صالح لمدة</span><div class="seg" id="qd">' + [3, 7, 15, 30].map(x => '<button type="button" data-d="' + x + '">' + x + (x > 10 ? ' يوم' : ' أيام') + '</button>').join('') + '</div></div>' +
        '<div class="f"><span>طريقة الدفع <span class="mute small">(تقدر تختار أكثر من وحدة)</span></span><div class="qpays" id="qpay">' + PAYT.map(t => '<button type="button" data-py="' + t[0] + '">' + icon(t[1]) + t[0] + '</button>').join('') + '</div></div></div>' +
        '<label class="f"><span>ملاحظات <span class="mute small">(اختياري)</span></span><textarea id="qo" rows="2" placeholder="مثال: السعر يشمل التغليف، أو القماش يتقص حسب الطلب"></textarea></label></section></div>' +
      '<aside class="qside"><div class="qsumm" id="qtot"></div><button class="qsave" id="qok">' + icon('check') + 'حفظ عرض السعر</button><button class="btn ghost qcan" data-close>إلغاء</button></aside></div>', { wide: true, noFocus: true, sticky: true });
    d.el.classList.add('qmod'); let pays = ['نقدًا', 'شبكة'];
    const $d = x => $(x, d.el), val = x => $d(x).value.trim();
    const setKind = k => { kind = k; $$('#qk [data-k]', d.el).forEach(b => b.classList.toggle('on', b.dataset.k === k)); $d('.qbiz').hidden = k !== 'company'; $d('#qnl').textContent = k === 'company' ? 'اسم الشركة أو المؤسسة' : 'اسم العميل'; $d('#qpl').textContent = k === 'company' ? 'جوال المسؤول' : 'الجوال'; };
    $$('#qk [data-k]', d.el).forEach(b => b.onclick = () => setKind(b.dataset.k)); setKind(kind);
    $d('#qcu').onclick = () => { const tmp = {}; K.customerPicker(tmp, x => { if (!x) return; cuId = x.id; $d('#qn').value = x.name || ''; $d('#qp').value = x.phone || ''; $d('#qvat').value = x.vat_number || ''; $d('#qcr').value = x.cr_number || ''; $d('#qcity').value = x.city || ''; $d('#qaddr').value = [x.district, x.street].filter(Boolean).join('، '); setKind(x.kind === 'company' ? 'company' : 'person'); }); };
    const seg = () => $$('#qd [data-d]', d.el).forEach(b => b.classList.toggle('on', +b.dataset.d === days)); seg(); $$('#qd [data-d]', d.el).forEach(b => b.onclick = () => { days = +b.dataset.d; seg(); });
    const pyd = () => $$('#qpay [data-py]', d.el).forEach(b => b.classList.toggle('on', pays.includes(b.dataset.py))); pyd(); $$('#qpay [data-py]', d.el).forEach(b => b.onclick = () => { const v = b.dataset.py; pays = pays.includes(v) ? pays.filter(x => x !== v) : PAYT.map(t => t[0]).filter(x => x === v || pays.includes(x)); pyd(); });
    const sumH = () => { const tot = r2(items.reduce((a, i) => a + lt(i), 0)), vat = r2(tot * 15 / 115), n = items.length; const c0 = $d('#qcnt'); if (c0) c0.textContent = n ? (n === 1 ? 'صنف واحد' : n + ' أصناف') : ''; return '<h4>ملخص العرض</h4><div class="qsr"><span>عدد الأصناف</span><b class="num">' + n + '</b></div><div class="qsr"><span>المجموع قبل الضريبة</span><b class="num">' + money(r2(tot - vat)) + '</b></div><div class="qsr"><span>ضريبة القيمة المضافة 15%</span><b class="num">' + money(vat) + '</b></div><div class="qgt"><span>الإجمالي شامل الضريبة</span><b><i class="num">' + money(tot) + '</i> ر.س</b></div>'; };
    const lt = i => r2(i.qty * i.price - (i.discount || 0));
    const drawItems = () => {
      const tot = r2(items.reduce((a, i) => a + lt(i), 0)), vat = r2(tot * 15 / 115);
      $d('#qits').innerHTML = items.length ? '<div class="qtab"><div class="qh"><span>الصنف</span><span>الكمية</span><span>سعر الوحدة</span><span>الإجمالي</span><span></span></div>' + items.map((i, k) => { const p = prod(i.product_id); return '<div class="qr">' + swatch(p) + '<b>' + esc(boxName(p, i.choice)) + (i.choice ? '<small class="mute">' + esc((p.kit_choice || {}).label || '') + ': ' + esc(chName(i)) + '</small>' : '') + (i.discount ? '<small class="ok"> خصم ' + money(i.discount) + '</small>' : '') + '</b><label class="qin"><input class="num" data-qq="' + k + '" inputmode="decimal" dir="ltr" value="' + qv(i.qty) + '"><small>' + esc(p.unit) + '</small></label><input class="num qpr" data-qpr="' + k + '" inputmode="decimal" dir="ltr" value="' + i.price.toFixed(2) + '"><span class="num" data-qt="' + k + '">' + money(lt(i)) + '</span><button class="ib del" data-qx="' + k + '" aria-label="حذف ' + esc(p.name) + '">' + icon('trash') + '</button></div>'; }).join('') + '</div>' : '<div class="qempty">' + icon('cart') + '<b>ما أضفت أصناف للحين</b><span>ابحث بالاسم أو امسح باركود الصنف من الخانة اللي فوق</span></div>';
      $d('#qtot').innerHTML = sumH(); void vat;
      $$('[data-qq]', d.el).forEach(x => x.oninput = () => { const i = items[+x.dataset.qq], v = r2(num(x.value)); if (v > 0) { i.qty = v; i.discount = Math.min(i.discount, r2(i.qty * i.price)); upd(); } });
      $$('[data-qpr]', d.el).forEach(x => x.oninput = () => { const i = items[+x.dataset.qpr], v = r2(num(x.value)); if (x.value.trim() !== '' && v >= 0) { i.price = v; i.discount = Math.min(i.discount, r2(i.qty * i.price)); upd(); } });
      $$('[data-qx]', d.el).forEach(b => b.onclick = () => { items.splice(+b.dataset.qx, 1); drawItems(); });
    };
    const upd = () => { items.forEach((i, k) => { const e = $('[data-qt="' + k + '"]', d.el); if (e) e.textContent = money(lt(i)); }); $d('#qtot').innerHTML = sumH(); };
    const addP = (p, ch) => { if (p.kit_choice && !ch) return choiceDialog(p, o => addP(p, o), '', 'quote'); const ex = items.find(i => i.product_id === p.id && (i.choice || '') === (ch || '')); if (ex) ex.qty = r2(ex.qty + 1); else items.push({ product_id: p.id, choice: ch || '', qty: 1, price: +p.price, discount: 0 }); $d('#qs').value = ''; $d('#qsug').hidden = true; drawItems(); const r = $$('[data-qq]', d.el); const t = r[items.indexOf(ex || items[items.length - 1])]; if (t) { t.focus(); t.select(); } };
    let sug = [];
    $d('#qs').oninput = () => { const v = norm($d('#qs').value); if (!v) { $d('#qsug').hidden = true; return; } const ws = v.split(/\s+/); sug = st().products.filter(p => here(p) && ws.every(w => norm(p.name + ' ' + p.sku + ' ' + (p.barcode || '') + ' ' + (p.alt_barcodes || []).join(' ')).includes(w))).slice(0, 8); $d('#qsug').innerHTML = sug.length ? sug.map((p, k) => '<button type="button" data-sg="' + k + '">' + swatch(p) + '<b>' + esc(p.name) + '</b><span class="num">' + money(p.price) + '</span></button>').join('') : '<div class="mute small" style="padding:10px">ما فيه صنف بهذا الاسم</div>'; $d('#qsug').hidden = false; $$('[data-sg]', d.el).forEach(b => b.onclick = () => addP(sug[+b.dataset.sg])); };
    $d('#qs').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); const v = digits($d('#qs').value).trim(); const h = K.codeHit(v, here); const p = h ? h.p : sug[0]; if (p) addP(p, h && h.ch || undefined); } if (e.key === 'Escape') $d('#qsug').hidden = true; };
    drawItems();
    let busy = false;
    $d('#qok').onclick = async () => {
      if (busy) return; const n = val('#qn'), ph = digits(val('#qp')).replace(/[^\d+]/g, ''), vat = digits(val('#qvat')).replace(/\s/g, ''), co = kind === 'company';
      if (!items.length) return toast('أضف صنف واحد على الأقل', true);
      if (co && !n) { toast('اكتب اسم الشركة أو المؤسسة', true); return $d('#qn').focus(); }
      if (!n && !ph) { toast('اكتب اسم العميل أو جواله', true); return $d('#qn').focus(); }
      if (ph && !/^(05\d{8}|5\d{8}|\+?\d{10,15})$/.test(ph)) { toast('رقم الجوال غير صحيح', true); return $d('#qp').focus(); }
      if (co && vat && !/^3\d{13}3$/.test(vat)) { toast('الرقم الضريبي 15 رقم يبدأ وينتهي بـ 3', true); return $d('#qvat').focus(); }
      const buyer = co ? { kind: 'company', name: n, vat_number: vat || null, cr_number: digits(val('#qcr')) || null, city: val('#qcity') || null, address: val('#qaddr') || null, attention: val('#qatt') || null, email: val('#qmail') || null } : null;
      busy = true; const b = $d('#qok'); b.disabled = true; b.textContent = 'جاري الحفظ…';
      try {
        const q = await run('save_quote', { branch_id: posBranch(), salesperson_id: c.salesperson_id || null, customer_id: cuId || null, customer_name: n || null, customer_phone: ph || null, buyer, subject: val('#qsub') || null, payment_terms: pays.length ? pays.join(' أو ') : null, delivery: null, note: val('#qo') || null, valid_days: days, items: items.map(i => ({ product_id: i.product_id, choice_id: i.choice || undefined, qty: i.qty, unit_price: i.price, discount: i.discount || 0 })) });
        d.close(); if (fromCart) { cart = blank(); keep(); } render(); quoteView(q, true);
      } catch (e) { busy = false; b.disabled = false; b.innerHTML = icon('check') + 'حفظ عرض السعر'; }
    };
    if (!items.length) setTimeout(() => $d('#qs').focus(), 50); else if (!val('#qn')) setTimeout(() => $d('#qn').focus(), 50);
  }
  function quoteView(q, fresh) {
    const [tc, tl] = qState(q), open = q.status === 'open';
    const m = modal('<div class="done"><div class="stack"><div class="row between"><div class="row">' + (fresh ? '<span class="tick">' + icon('check') + '</span>' : '') + '<div><h2>' + (fresh ? 'انحفظ عرض السعر ' : 'عرض السعر ') + '<span class="num">' + esc(q.no) + '</span></h2><span class="mute">' + esc(q.customer_name || q.customer_phone || '') + '، الإجمالي <span class="num">' + money(q.total) + '</span> ر.س</span></div></div>' + (fresh ? '' : '<span class="tag ' + tc + '">' + tl + '</span>') + '</div>' +
      '<div class="row qact"><button class="btn pri" id="qwa">' + icon('wa') + 'واتساب</button><button class="btn" id="qpdf">' + icon('down') + 'PDF</button><button class="btn" id="qpr">' + icon('print') + 'طباعة</button><button class="btn" id="qa4">طباعة A4</button></div>' +
      (open ? '<button class="paybtn" id="qsell" style="justify-content:center">' + icon('cart') + 'تحويل لفاتورة</button>' : q.sale_id ? '<p class="mute small" style="margin:0">انباع في الفاتورة <b class="num">' + esc(((st().sales.find(x => x.id === q.sale_id)) || {}).no || '') + '</b></p>' : '') +
      '<div class="row between">' + (open ? '<button class="btn sm ghost danger" id="qcx">إلغاء العرض</button>' : q.status === 'cancelled' ? '<button class="btn sm ghost" id="qro">إرجاعه مفتوح</button>' : '<span></span>') + '<button class="btn sm ghost" data-close>إغلاق</button></div></div><div class="rw">' + K.quoteHTML(q, '80') + '</div></div>', { wide: true, noFocus: true });
    $('#qwa', m.el).onclick = () => K.shareQuote(q); $('#qpdf', m.el).onclick = async e => { e.currentTarget.disabled = true; await K.downloadQuote(q); e.currentTarget.disabled = false; };
    $('#qpr', m.el).onclick = () => K.printQuote(q); $('#qa4', m.el).onclick = () => K.printQuote(q, 'a4');
    const sl = $('#qsell', m.el); if (sl) sl.onclick = () => { m.close(); quoteToCart(q); };
    const set = (id, s, msg) => { const b = $(id, m.el); if (b) b.onclick = async () => { try { const r = await run('set_quote_status', q.id, s); toast(msg); m.close(); quoteView(r); } catch (e) { } }; };
    set('#qcx', 'cancelled', 'انلغى العرض'); set('#qro', 'open', 'رجع العرض مفتوح');
  }
  // حجز الأصناف الحالية بعربون
  function reserve() { if (noRem('الحجز')) return;
    const c = getCart(), t = totals(); if (!t.count) return;
    K.resvCreate({ items: c.items.map(i => ({ product_id: i.product_id, choice_id: i.choice || undefined, qty: i.qty, unit_price: i.price != null ? i.price : undefined, discount: i.discount || 0 })), total: t.total, customer_id: c.customer_id, customer_name: c.customer_name, customer_phone: c.customer_phone, salesperson_id: c.salesperson_id, shift: K.openShiftOf(posBranch()) }, () => { cart = blank(); keep(); render(); });
  }
  // استلام الحجز: الأصناف ترجع للسلة، والعربون ينحسب دفعة جاهزة في شاشة الدفع
  function resvToCart(r) {
    if (!r || r.status !== 'open') return; if (r.branch_id !== posBranch()) return toast('الحجز تابع لـ ' + branchName(r.branch_id), true);
    const c = getCart(); if (c.items.length && !c.resv) hold();
    const items = (r.items || []).filter(i => (prod(i.product_id) || {}).active).map(i => { const p = prod(i.product_id), o = { product_id: i.product_id, qty: +i.qty, discount: +i.discount || 0 }; if (+i.unit_price !== +p.price) o.price = +i.unit_price; if (i.choice_id) o.choice = i.choice_id; return o; });
    if (!items.length) return toast('أصناف الحجز ما عادت متوفرة للبيع', true);
    cart = Object.assign(blank(), { items, salesperson_id: r.salesperson_id || '', customer_id: r.customer_id || '', customer_name: r.customer_name || '', customer_phone: r.customer_phone || '', resv: { id: r.id, no: r.no, deposit: +r.deposit } });
    keep(); if (App.view !== 'pos') location.hash = 'pos'; else render(); toast('انتقل الحجز ' + r.no + ' للفاتورة. العربون ينخصم وقت الدفع'); const cr = $('#cart'); if (cr && window.innerWidth <= 820) cr.classList.add('open');
  }
  K.resvToCart = resvToCart;
  function quoteToCart(q) {
    const c = getCart(); if (c.items.length) hold();
    const items = (q.items || []).filter(i => (prod(i.product_id) || {}).active).map(i => { const p = prod(i.product_id); return Object.assign({ product_id: i.product_id, qty: +i.qty, discount: +i.discount || 0, price: +i.unit_price !== +p.price ? +i.unit_price : undefined }, i.choice_id ? { choice: i.choice_id } : {}); });
    if (!items.length) return toast('أصناف العرض ما عادت متوفرة للبيع', true);
    cart = Object.assign(blank(), { items, salesperson_id: q.salesperson_id || '', customer_id: q.customer_id || '', customer_name: q.customer_name || '', customer_phone: q.customer_phone || '', quote_id: q.id });
    items.forEach(i => { if (i.price === undefined) delete i.price; }); keep(); if (App.view !== 'pos') { location.hash = 'pos'; } else render();
    const miss = q.items.length - items.length; toast('انتقل العرض ' + q.no + ' للفاتورة' + (miss ? '، و' + (miss === 1 ? 'صنف واحد' : miss + ' أصناف') + ' ما عاد متوفر' : '') + '. أكمل الدفع'); const cr = $('#cart'); if (cr && window.innerWidth <= 820) cr.classList.add('open');
  }
  function quotesDialog() {
    let f = 'open', qq = '';
    const d = modal('<div class="row between"><h2>عروض الأسعار</h2><div class="row"><button class="btn sm pri" id="qnew">' + icon('plus') + 'عرض سعر جديد</button><button class="btn sm ghost" data-close>إغلاق</button></div></div><div class="filters"><div class="find">' + icon('scan') + '<input id="qq" placeholder="رقم العرض أو اسم العميل أو الجوال" autocomplete="off"></div><div class="seg" id="qf"><button data-v="open">المفتوحة</button><button data-v="all">الكل</button></div></div><div id="ql"></div>', { wide: true, noFocus: true });
    const draw = () => {
      $$('#qf [data-v]', d.el).forEach(b => b.classList.toggle('on', b.dataset.v === f)); const n = norm(qq);
      const l = (st().quotes || []).filter(q => q.branch_id === posBranch() && (f === 'all' || q.status === 'open') && (!n || norm(q.no + ' ' + (q.customer_name || '') + ' ' + (q.customer_phone || '')).includes(n))).sort((a, b) => a.at < b.at ? 1 : -1);
      $('#ql', d.el).innerHTML = l.length ? '<div class="stack">' + l.slice(0, 100).map(q => { const [tc, tl] = qState(q); return '<button class="prow qrow" data-q="' + q.id + '"><div><b class="num">' + esc(q.no) + '</b> <span class="tag ' + tc + '">' + tl + '</span><div class="small mute">' + esc(q.customer_name || q.customer_phone || '') + '، ' + K.dt(q.at) + '، ' + (q.items || []).length + ' صنف</div></div><span class="num">' + money(q.total) + '</span></button>'; }).join('') + '</div>' : '<div class="empty">' + (qq ? 'ما فيه عرض يطابق البحث' : f === 'open' ? 'ما فيه عروض مفتوحة. اضغط «عرض سعر جديد».' : 'ما فيه عروض أسعار للحين') + '</div>';
      $$('[data-q]', d.el).forEach(b => b.onclick = () => { const q = st().quotes.find(x => x.id === b.dataset.q); d.close(); quoteView(q); });
    };
    $('#qnew', d.el).onclick = () => { d.close(); quoteDialog(true); };
    $$('#qf [data-v]', d.el).forEach(b => b.onclick = () => { f = b.dataset.v; draw(); }); $('#qq', d.el).oninput = e => { qq = e.target.value; draw(); }; draw();
  }
  // ---------- صفحة عروض الأسعار ----------
  Views.quotes = () => {
    const u = App.ui, f = u.qtF || 'open', n = norm(u.qtQ || ''), glob = isGlobal(), b = glob ? (u.qtB || '') : me().branch_id;
    const all = (st().quotes || []).filter(q => !b || q.branch_id === b);
    const cnt = k => all.filter(q => k === 'all' || (k === 'open' ? q.status === 'open' : q.status === k)).length;
    const l = all.filter(q => (f === 'all' || (f === 'open' ? q.status === 'open' : q.status === f)) && (!n || norm(q.no + ' ' + (q.customer_name || '') + ' ' + (q.customer_phone || '') + ' ' + ((q.buyer || {}).name || '')).includes(n))).sort((a, c) => a.at < c.at ? 1 : -1);
    const openSum = r2(all.filter(q => q.status === 'open').reduce((a, q) => a + +q.total, 0)), sold = all.filter(q => q.status === 'sold'), rate = all.length ? Math.round(sold.length / all.filter(q => q.status !== 'open').length * 100) || 0 : 0;
    const F = [['open', 'المفتوحة'], ['sold', 'المباعة'], ['cancelled', 'الملغية'], ['all', 'الكل']];
    const H = ['رقم العرض', 'العميل', 'التاريخ', 'صالح حتى', 'الأصناف', 'الإجمالي', 'الحالة'];
    return K.head('عروض الأسعار', '', '<button class="btn pri" id="qtNew">' + icon('plus') + 'عرض سعر جديد</button>') +
      '<div class="kstrip"><div><span class="l">العروض المفتوحة</span><b class="num">' + cnt('open') + '</b><i>عرض</i></div><div><span class="l">قيمتها</span><b class="num">' + money(openSum) + '</b><i>ر.س</i></div><div><span class="l">تحولت لفواتير</span><b class="num">' + sold.length + '</b><i>عرض</i></div><div><span class="l">نسبة التحويل</span><b class="num">' + rate + '%</b><i>من المنتهية</i></div></div>' +
      '<div class="card"><div class="filters"><div class="find">' + icon('scan') + '<input id="qtQ" placeholder="رقم العرض أو اسم العميل أو الجوال" autocomplete="off" value="' + esc(u.qtQ || '') + '"></div>' +
      (glob ? '<select id="qtB" aria-label="الفرع"><option value="">كل الفروع</option>' + st().branches.map(x => '<option value="' + x.id + '"' + (b === x.id ? ' selected' : '') + '>' + esc(x.name) + '</option>').join('') + '</select>' : '') +
      '<div class="seg" id="qtF">' + F.map(([k, t]) => '<button data-v="' + k + '" class="' + (f === k ? 'on' : '') + '">' + t + ' <span class="num small">' + cnt(k) + '</span></button>').join('') + '</div></div>' +
      (l.length ? K.table(H, l.slice(0, 300).map(q => { const [tc, tl] = qState(q); return K.tr(['<b class="num">' + esc(q.no) + '</b>' + (glob && !b ? '<div class="small mute">' + esc(branchName(q.branch_id)) + '</div>' : ''), esc((q.buyer || {}).name || q.customer_name || q.customer_phone || '—'), K.dt(q.at), q.valid_until ? '<span class="num">' + esc(String(q.valid_until).slice(0, 10).split('-').join('/')) + '</span>' : '—', '<span class="num">' + (q.items || []).length + '</span>', '<b class="num">' + money(q.total) + '</b>', '<span class="tag ' + tc + '">' + tl + '</span>'], 'class="click" data-qo="' + q.id + '"', H); }), { stack: true }) :
        '<div class="empty">' + (n ? 'ما فيه عرض يطابق البحث' : f === 'open' ? 'ما فيه عروض مفتوحة. اضغط «عرض سعر جديد».' : 'ما فيه عروض هنا') + '</div>') + '</div>';
  };
  Views.quotes_bind = m => {
    const u = App.ui; $('#qtNew', m).onclick = () => quoteDialog(true);
    $$('#qtF [data-v]', m).forEach(x => x.onclick = () => { u.qtF = x.dataset.v; App.keepScroll = true; render(); });
    const B = $('#qtB', m); if (B) B.onchange = () => { u.qtB = B.value; App.keepScroll = true; render(); };
    const Q = $('#qtQ', m); Q.oninput = () => { u.qtQ = Q.value; clearTimeout(u.qtT); u.qtT = setTimeout(() => { if (App.view !== 'quotes') return; App.keepScroll = true; render(); const x = $('#qtQ'); if (x) { x.focus(); x.setSelectionRange(x.value.length, x.value.length); } }, 250); };
    $$('[data-qo]', m).forEach(r => r.onclick = () => { const q = st().quotes.find(x => x.id === r.dataset.qo); if (q) quoteView(q); });
  };
  // ---------- المعلقة ----------
  function hold() { const c = getCart(); const h = load('held', []); h.unshift({ at: new Date().toISOString(), by: me().full_name, total: totals().total, c }); save('held', h.slice(0, 30)); cart = blank(); keep(); toast('انحفظت الفاتورة في المعلقة'); render(); }
  function heldDialog() {
    const h = load('held', []); const d = modal('<div class="row between"><h2>الفواتير المعلقة</h2><button class="btn sm ghost" data-close>إغلاق</button></div>' + (h.length ? '<div class="stack">' + h.map((x, i) => '<div class="prow" style="cursor:default"><div><b>' + esc(x.c.customer_name || x.c.customer_phone || x.c.items.map(z => prod(z.product_id).name).slice(0, 2).join('، ')) + '</b><div class="small mute">' + K.dt(x.at) + ' ' + esc(x.by) + '، ' + x.c.items.length + ' صنف</div></div><span class="num">' + money(x.total) + '</span><div class="row"><button class="btn sm pri" data-re="' + i + '">استكمال</button><button class="btn sm ghost danger" data-rm="' + i + '">حذف</button></div></div>').join('') + '</div>' : '<div class="empty">ما فيه فواتير معلقة. زر «تعليق» يحفظ الفاتورة الحالية لين يرجع العميل.</div>'), { noFocus: true });
    $$('[data-re]', d.el).forEach(b => b.onclick = () => { const x = h.splice(b.dataset.re, 1)[0]; if (getCart().items.length) h.unshift({ at: new Date().toISOString(), by: me().full_name, total: totals().total, c: cart }); save('held', h); cart = Object.assign(blank(), x.c); cart.items = cart.items.filter(i => prod(i.product_id).active); keep(); d.close(); render(); });
    $$('[data-rm]', d.el).forEach(b => b.onclick = () => { h.splice(b.dataset.rm, 1); save('held', h); d.close(); render(); heldDialog(); });
  }

  // ---------- الدفع ----------
  const KIND = { deposit: 'loyal', cash: 'cash', card: 'card', wallet: 'wallet', transfer: 'bank', installment: 'split' };
  function payDialog() {
    if (owner()) return toast('حساب المالك للاطلاع فقط، ما يصدر فواتير. البيع يكون من حساب الفرع.', true);
    const c = getCart(), o = opt(), bid = posBranch(), staff = canSell(), must = staff.length > 0; if (staff.length === 1 && !c.salesperson_id) { c.salesperson_id = staff[0].id; keep(); }
    const total = totals().total, W = c.customer_id && K.wallet ? K.wallet(c.customer_id) : null, LY = K.loyalty ? K.loyalty() : {}, ms = payMethods().concat(W && W.credit > 0 ? [{ code: 'credit', name: 'رصيد العميل', kind: 'deposit' }] : []); const kind = m => m === 'deposit' ? 'deposit' : (ms.find(x => x.code === m) || {}).kind; let pays = c.resv ? [{ method: 'deposit', amount: String(Math.min(c.resv.deposit, total)), ref: '', fixed: true }] : [], sel = -1, sent = false;
    const ref = '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, x => (+x ^ crypto.getRandomValues(new Uint8Array(1))[0] & 15 >> +x / 4).toString(16)); // يمنع تكرار الفاتورة لو انقطع النت
    const T = totals(); const side = '<aside class="pside"><span>المطلوب</span><div class="due"><span class="num">' + money(total) + '</span><small>ر.س</small></div><div class="pbarx"><i id="pgs"></i></div><div class="pli">' + c.items.map(i => { const p = prod(i.product_id); return '<div>' + swatch(p) + '<span><b>' + esc(p.name) + '</b><span class="small"><span class="num">' + qtyf(i.qty) + '</span> ' + esc(p.unit) + '</span></span><span class="num">' + money(lineT(i)) + '</span></div>'; }).join('') + '</div><dl>' + (T.disc ? '<dt>الخصم</dt><dd class="num">' + money(T.disc) + '</dd>' : '') + '<dt>منها ضريبة</dt><dd class="num">' + money(T.vat) + '</dd>' + (c.customer_name || c.customer_phone ? '<dt>العميل</dt><dd>' + esc(c.customer_name || c.customer_phone) + '</dd>' : '') + '</dl>' + (LY.on && total > 0 ? c.customer_id ? '<div class="lyn">' + icon('loyal') + '<span>يكسب <b class="num">' + Math.floor(total * LY.per).toLocaleString('en-US') + '</b> نقطة</span></div>' : '<button class="lyn" id="lyA">' + icon('loyal') + '<span>أضف جوال العميل ويكسب <b class="num">' + Math.floor(total * LY.per).toLocaleString('en-US') + '</b> نقطة</span></button>' : '') + '</aside>';
    const d = modal('<div class="pay3">' + side + '<div class="pmid"><button class="btn sm pbk" data-close>' + icon('goback') + 'رجوع للسلة</button>' + (must ? '<div id="spw"></div>' : '') + '<h2>طريقة الدفع</h2><div class="meth">' + ms.map(m => '<button data-m="' + m.code + '" class="k-' + m.kind + '"><span class="mi' + (m.logo_url ? ' lg' : '') + '">' + (m.logo_url ? '<img data-fit src="' + esc(m.logo_url) + '" alt="">' : icon(KIND[m.kind])) + '</span><span>' + esc(m.name) + '</span><span class="ma num"></span></button>').join('') + '</div><div class="stack" id="pr"></div><div class="chg" id="cg"></div></div><div class="pnum"><div class="notes" id="nts"></div>' + PAD + '</div></div><button class="paybtn" id="pok" disabled><span>إصدار الفاتورة</span><span class="num">' + money(total) + '</span></button>', { wide: true, noFocus: true, }); $('.dlg', d.el).classList.add('paydlg');
    const drawSp = () => { const w = $('#spw', d.el); if (!w) return; w.innerHTML = sellerBar(c); $$('[data-sp]', w).forEach(b => b.onclick = () => { c.salesperson_id = b.dataset.sp; keep(); drawSp(); chk(); }); const m = $('#spB', w); if (m) m.onclick = () => salesDialog(() => { drawSp(); chk(); }); };
    const sum = () => r2(pays.reduce((a, p) => a + num(p.amount), 0)); const t = typer(() => pays[sel].amount, v => { pays[sel].amount = v; draw(); });
    const pickM = m => {
      const at = pays.findIndex(p => p.method === m); if (at >= 0) sel = at;
      else { const rem = m === 'credit' ? Math.min(W.credit, r2(total - sum())) : r2(total - sum()); if (rem > 0 || !pays.length || sel < 0 || (pays[sel] || {}).fixed) pays.push({ method: m, amount: String(rem), ref: '' }); else { pays[sel].method = m; pays[sel].ref = ''; if (m !== 'cash') { const v = r2(total - sum() + num(pays[sel].amount)); pays[sel].amount = String(m === 'credit' ? Math.min(W.credit, v) : v); } } sel = pays.findIndex(p => p.method === m); }
      t.reset(); draw();
    };
    function draw() {
      const paid = sum(), non = r2(pays.filter(p => kind(p.method) !== 'cash').reduce((a, p) => a + num(p.amount), 0)), rem = r2(total - paid);
      $$('[data-m]', d.el).forEach(b => { const p = pays.find(x => x.method === b.dataset.m); b.classList.toggle('on', !!p); b.setAttribute('aria-pressed', !!p); $('.ma', b).textContent = p ? money(num(p.amount)) : ''; }); $('#pgs', d.el).style.width = (total ? Math.min(100, paid / total * 100) : 100) + '%';
      const act = document.activeElement && document.activeElement.dataset.rf; const box = $('#pr', d.el);
      box.innerHTML = pays.map((p, i) => '<div class="prow' + (i === sel ? ' on' : '') + '" data-i="' + i + '"><b>' + esc(payName(p.method)) + '</b><span class="num amt">' + (p.amount === '' ? '0' : esc(p.amount)) + '</span>' + (p.fixed ? '<span class="tag ok">' + esc(c.resv.no) + '</span>' : '<button class="btn sm ghost danger" data-x="' + i + '" aria-label="إزالة ' + esc(payName(p.method)) + '">إزالة</button>') + '' + (p.method === 'credit' ? '<small class="mute">رصيده <span class="num">' + money(W.credit) + '</span></small>' : kind(p.method) !== 'cash' && !p.fixed && (o.requireRef || i === sel) ? '<input data-rf="' + i + '" placeholder="رقم العملية أو الموافقة' + (o.requireRef ? '' : ' (اختياري)') + '" value="' + esc(p.ref) + '" dir="auto">' : '') + '</div>').join('') || '<div class="empty" style="padding:14px">اختر طريقة الدفع. تقدر تقسم المبلغ على أكثر من طريقة.</div>';
      $$('[data-i]', box).forEach(r => r.onclick = e => { if (e.target.closest('input,button') || pays[+r.dataset.i].fixed) return; sel = +r.dataset.i; t.reset(); draw(); });
      $$('[data-x]', box).forEach(b => b.onclick = () => { pays.splice(b.dataset.x, 1); sel = pays.length - 1; t.reset(); draw(); });
      $$('[data-rf]', box).forEach(i => { i.oninput = () => { pays[i.dataset.rf].ref = i.value; chk(); }; if (act === i.dataset.rf) i.focus(); });
      const cg = $('#cg', d.el), over = non > total; cg.className = 'chg ' + (over || (pays.length && rem > 0) ? 'bad' : pays.length ? 'ok' : ''); cg.innerHTML = over ? '<span>مبلغ البطاقات أكبر من المطلوب</span><span class="num">' + money(non - total) + '</span>' : rem > 0 ? '<span>المتبقي</span><span class="num">' + money(rem) + '</span>' : '<span>الباقي للعميل</span><span class="num">' + money(-rem) + '</span>';
      const cs = sel >= 0 && kind(pays[sel].method) === 'cash'; const need = cs ? r2(total - paid + num(pays[sel].amount)) : total; const qs = [need, ...[10, 50, 100, 200, 500, 1000].map(x => Math.ceil(need / x) * x)].filter((x, i, a) => x > 0 && a.indexOf(x) === i).sort((a, b) => a - b).slice(0, 4);
      $('#nts', d.el).innerHTML = (cs || !pays.length ? qs : []).map((x, i) => '<button class="btn" data-n="' + x + '"><span class="num">' + money(x).replace(/\.00$/, '') + '</span>' + (i === 0 ? ' بالضبط' : '') + '</button>').join('');
      $$('[data-n]', d.el).forEach(b => b.onclick = () => { if (!pays.length) { pays = [{ method: 'cash', amount: '', ref: '' }]; sel = 0; } pays[sel].amount = b.dataset.n; t.reset(); draw(); }); chk();
      if (!d.el.contains(document.activeElement)) $('.dlg', d.el).focus();
    }
    const valid = () => (!must || !!c.salesperson_id) && paidOk();
    const paidOk = () => { const paid = sum(), non = r2(pays.filter(p => kind(p.method) !== 'cash').reduce((a, p) => a + num(p.amount), 0)); return (pays.length > 0 || total === 0) && paid >= total && non <= total && pays.every(p => num(p.amount) > 0 || total === 0) && pays.every(p => p.method !== 'credit' || num(p.amount) <= W.credit) && !(o.requireRef && pays.some(p => kind(p.method) !== 'cash' && p.method !== 'credit' && !p.fixed && !p.ref.trim())); };
    const chk = () => { const v = valid(), b = $('#pok', d.el); if (!sent) b.firstChild.textContent = !paidOk() ? 'اختر طريقة الدفع' : must && !c.salesperson_id ? 'اختر البائع أولاً' : 'إصدار الفاتورة'; if (b.disabled === v && v) pop(b.lastChild); b.disabled = !v; };
    $$('[data-m]', d.el).forEach(b => b.onclick = () => pickM(b.dataset.m)); $$('[data-k]', d.el).forEach(b => b.onclick = () => { if (sel < 0) pickM('cash'); t(b.dataset.k); });
    d.el.addEventListener('keydown', e => { if (e.target.tagName === 'INPUT') { if (e.key === 'Enter' && valid()) go(); return; } const k = digits(e.key); if (/^[\d.]$/.test(k) || e.key === 'Backspace') { e.preventDefault(); if (sel < 0) pickM('cash'); t(e.key === 'Backspace' ? '⌫' : k); } else if (e.key === 'Enter') { e.preventDefault(); if (valid()) go(); } });
    const dl = $('.dlg', d.el); dl.tabIndex = -1; dl.style.outline = 'none'; dl.focus();
    async function go() {
      if (sent) return; sent = true; const b = $('#pok', d.el); b.disabled = true; b.firstChild.textContent = 'جاري الإصدار…'; const sh = K.openShiftOf(bid);
      try {
        const RM = c.items.filter(i => i.rem).map(i => i.rem); const sale = await run(RM.length ? 'post_sale_remnants' : 'post_sale', { remnants: RM.length ? RM : undefined, client_ref: ref, branch_id: bid, shift_id: sh && sh.id, salesperson_id: c.salesperson_id || null, customer_id: c.customer_id || null, customer_name: c.customer_name || null, customer_phone: c.customer_phone || null, note: c.note || null, reservation_id: c.resv ? c.resv.id : undefined, items: c.items.map(i => i.rem ? { product_id: i.product_id, qty: i.qty, discount: Math.max(0, r2(r2(i.qty * prod(i.product_id).price) - lineT(i))) } : { product_id: i.product_id, choice_id: i.choice || undefined, qty: i.qty, unit_price: i.price != null ? i.price : undefined, discount: i.discount || 0 }), payments: pays.map(p => ({ method: p.method, amount: num(p.amount), reference: p.ref.trim() || null })) });
        if (c.gift) { if (API.live) { try { const g = await run('set_sale_gift', sale.id, c.gift); sale.gift = g.gift; } catch (e) { /* تنطبع فاتورة الهدية بدون الكرت */ } } else sale.gift = c.gift; }
        if (RM.length && K.plusLoad) K.plusLoad('rem', true); const qid = c.quote_id; d.close(); cart = blank(); keep(); render(); doneDialog(sale); setTimeout(() => cheer(sale), 650); if (qid) run('set_quote_status', qid, 'sold', sale.id).catch(() => { });
      } catch (e) { sent = false; b.firstChild.textContent = 'إصدار الفاتورة'; chk(); }
    }
    $('#pok', d.el).onclick = go; drawSp(); draw(); const la = $('#lyA', d.el); if (la) la.onclick = () => { d.close(); K.customerPicker(c, async x => { setCust(c, x); changed(); if (x) await K.loadWallet(x.id); payDialog(); }); };
    if (c.customer_id && K.loadWallet) { const had = !!W && W.credit; K.loadWallet(c.customer_id, true).then(w => { if (w && !sent && d.el.isConnected && !pays.some(p => !p.fixed) && (w.credit || 0) !== (had || 0)) { d.close(); payDialog(); } }); }
  }
  function doneDialog(sale) {
    const ch = +sale.change_due || 0, z = K.zatcaState(sale);
    const m = modal('<div class="done"><div class="stack"><div class="row"><span class="tick">' + icon('check') + '</span><div><h2>صدرت الفاتورة <span class="num">' + esc(sale.no) + '</span></h2><span class="mute">الإجمالي <span class="num">' + money(sale.total) + '</span> ر.س</span><span id="dwl"></span></div></div><div><span class="mute">الباقي للعميل</span><div class="big num' + (ch ? ' ok' : '') + '">' + money(ch) + '</div></div>' + K.zatcaBar(sale) + '<div class="row dact"><button class="btn pri" data-close id="nx">' + icon('plus') + 'فاتورة جديدة</button>' + K.receiptActions().replace(/<button class="btn pri" data-a="print">.*?<\/button>/, '') + (sale.customer_phone ? '<button class="btn" id="thx" title="رسالة شكر للعميل مع رابط التقييم وموقع الفرع">' + icon('spark') + 'شكر وتقييم</button>' : '') + '</div><div class="dask"><h3>كيف يبي فاتورته؟</h3><div class="dtwo"><button class="paybtn dprint" data-a="print" style="justify-content:center">' + icon('print') + '<span class="sgx"><b>طباعة ورقة</b></span></button>' + (K.signBtn ? K.signBtn(sale) : '') + '</div></div>' + (K.canKP() ? '<a class="lnk" href="print.html" target="_blank" rel="noopener" style="align-self:center">تبيها تنطبع على طول بدون نافذة؟</a>' : '') + '</div><div class="rwc"><div class="rw" id="rp">' + K.receiptHTML(sale, opt().paper === 'a4' ? '80' : null) + '</div></div></div>', { wide: true, noFocus: true });
    if (K.bindSign) K.bindSign(m.el, sale); if (sale.customer_id && K.loadWallet) K.loadWallet(sale.customer_id, true).then(w => { const b = $('#dwl', m.el); if (w && b && (w.credit || (w.cfg.on && w.points))) b.innerHTML = '<span class="lyd">' + icon('loyal') + (w.cfg.on ? 'نقاطه <b class="num">' + Math.round(w.points).toLocaleString('en-US') + '</b>' : '') + (w.credit ? (w.cfg.on ? '، ' : '') + 'رصيده <b class="num">' + money(w.credit) + '</b> ر.س' : '') + '</span>'; }); K.paint(m.el, sale); K.bindActions(m.el, sale); const thx = $('#thx', m.el); if (thx) thx.onclick = () => K.waMsg('thanks', sale); $('#nx', m.el).focus(); beep(true); if (opt().autoprint && !(z && z.hold)) K.printReceipt(sale);
    K.bindZatca(m.el, sale, () => { m.close(); K.showReceipt(sale); });
  }

  // ---------- مساعدات البيع: المفضلة، البحث بالصوت، احتفال البائع ----------
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  let ins = { key: '' };
  const DAY = 864e5, invOk = s => s.kind === 'invoice';
  // من مبيعات آخر 30 يوم المحملة: أكثر أصناف الفرع، والأصناف اللي تنباع مع بعض في نفس الفاتورة
  function insights() {
    const S = st(), bid = posBranch(), key = bid + ':' + S.sales.length + ':' + S.sale_items.length; if (ins.key === key) return ins;
    const since = Date.now() - 30 * DAY, all = new Set(), mine = new Set();
    S.sales.forEach(s => { if (invOk(s) && Date.parse(s.at) >= since) { all.add(s.id); if (s.branch_id === bid) mine.add(s.id); } });
    const by = new Map(), cnt = new Map();
    S.sale_items.forEach(i => { if (!all.has(i.sale_id)) return; let x = by.get(i.sale_id); if (!x) by.set(i.sale_id, x = new Set()); x.add(i.product_id); });
    by.forEach((ids, sid) => { if (mine.has(sid)) ids.forEach(id => cnt.set(id, (cnt.get(id) || 0) + 1)); });
    const pair = new Map(); by.forEach(ids => { const a = [...ids]; if (a.length < 2 || a.length > 12) return; a.forEach(x => a.forEach(y => { if (x === y) return; let m = pair.get(x); if (!m) pair.set(x, m = new Map()); m.set(y, (m.get(y) || 0) + 1); })); });
    return ins = { key, cnt, pair };
  }
  const kindOf = p => { const n = p.name || ''; if (/سجاد/.test(n)) return 'rug'; if (/جلال|جلباب|شرشف|شراشف|رداء صلاة|إسدال|اسدال/.test(n)) return 'robe'; if (/بطان|تول/.test(n) || p.category === 'بطانة وتول') return 'lining'; if (['أطقم الصلاة والسجاد', 'بوكسات هدايا'].includes(p.category)) return 'other'; return 'fabric'; };
  const NEXT = { robe: 'rug', rug: 'robe', fabric: 'lining' };
  const sellable = p => p && here(p) && +p.price > 0 && !(Array.isArray(p.kit) && p.kit.length && !p.kit_choice) && stockOf(p.id) > 0;
  // المفضلة: أكثر 8 أصناف انباعت في الفرع آخر 30 يوم
  function drawFavs() {
    const el = $('#favs'); if (!el) return; const I = insights();
    const top = [...I.cnt].filter(([id]) => { const p = prod(id); return p && here(p) && +p.price > 0; }).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([id]) => prod(id));
    const show = top.length >= 3 && !(ui.posQ || '').trim() && !filtersOn() && !ui.posCat;
    el.hidden = !show; if (!show) return;
    const html = '<span class="fvh">' + icon('star') + '<b>الأكثر طلبًا</b></span><div class="fvs">' + top.map(p => '<button class="fv" data-fv="' + p.id + '" title="' + esc(p.name) + '">' + swatch(p, '', 'width:34px;height:34px;border-radius:9px;flex:none') + '<span><b>' + esc(p.name) + '</b><small class="num">' + money(p.price) + '</small></span></button>').join('') + '</div>';
    if (el._h !== html) { el._h = html; el.innerHTML = html; $$('[data-fv]', el).forEach(b => b.onclick = () => { const p = prod(b.dataset.fv); if (p) { tap = { el: $('.sw, .pic, img', b) || b, at: Date.now() }; add(p, 1); } }); }
  }
  // البحث بالصوت: يسمع جملة وحدة ويكتبها في البحث
  let rec = null;
  function listen(q, b) {
    if (rec) { try { rec.stop(); } catch (e) { /* */ } return; }
    rec = new SR(); rec.lang = 'ar-SA'; rec.interimResults = true; rec.maxAlternatives = 1; b.classList.add('on'); q.placeholder = 'تكلّم الحين…';
    rec.onresult = e => { const t = [...e.results].map(r => r[0].transcript).join(' ').replace(/[.،؟?!]+$/g, '').trim(); q.value = ui.posQ = t; drawGrid(true); };
    const end = () => { rec = null; b.classList.remove('on'); q.placeholder = 'امسح الباركود أو ابحث بالاسم'; };
    rec.onerror = e => { end(); if (e.error === 'not-allowed' || e.error === 'service-not-allowed') toast('اسمح للمتصفح باستخدام المايك من إعدادات الموقع', true); else if (e.error === 'no-speech') toast('ما سمعت شي، جرّب مرة ثانية'); };
    rec.onend = end; try { rec.start(); } catch (e) { end(); }
  }
  // احتفال البائع: أول ما يتعدى مبيعاته أمس، أو يكسر أعلى يوم له خلال 30 يوم
  function cheer(sale) {
    const sp = sale && sale.salesperson_id; if (!sp || sale.kind !== 'invoice') return;
    const days = new Map(), d0 = K.localDay(new Date()), y0 = K.localDay(new Date(Date.now() - DAY)), since = Date.now() - 31 * DAY;
    st().sales.forEach(s => { if (s.salesperson_id !== sp || Date.parse(s.at) < since) return; const k = K.localDay(s.at); days.set(k, (days.get(k) || 0) + (invOk(s) ? 1 : -1) * +s.total); });
    const now = days.get(d0) || 0, before = now - +sale.total, yest = days.get(y0) || 0;
    const best = Math.max(0, ...[...days].filter(([k]) => k !== d0).map(x => x[1]));
    let kind = null; if (best > 0 && now > best && before <= best && days.size >= 4) kind = 'rec'; else if (yest > 0 && now > yest && before <= yest) kind = 'yest';
    if (!kind) return; const tag = 'kiswa-cheer:' + sp + ':' + d0 + ':' + kind; try { if (localStorage.getItem(tag)) return; localStorage.setItem(tag, '1'); } catch (e) { /* */ }
    const who = st().staff.find(x => x.id === sp) || {}, name = K.shortName(who.full_name || '');
    const w = document.createElement('div'); w.className = 'cheer'; w.setAttribute('role', 'status');
    w.innerHTML = '<canvas aria-hidden="true"></canvas><div class="chc2">' + K.avatar(who) + '<div><b>' + (kind === 'rec' ? 'رقم قياسي جديد يا ' + esc(name) + ' 🏆' : 'تعدّيت مبيعات أمس يا ' + esc(name) + ' 👏') + '</b><span>' + (kind === 'rec' ? 'أعلى يوم لك هالشهر: ' : 'مبيعاتك اليوم ') + '<i class="num">' + money(now) + '</i> ر.س' + (kind === 'yest' ? '، وأمس <i class="num">' + money(yest) + '</i>' : '') + '</span></div></div>';
    document.body.appendChild(w); chime(kind === 'rec'); if (!calm()) confetti($('canvas', w));
    const bye = () => { w.classList.add('out'); setTimeout(() => w.remove(), 400); }; setTimeout(bye, 5200); w.onclick = bye;
  }
  function chime(big) { if (!opt().sound) return; try { const a = new (window.AudioContext || window.webkitAudioContext)(), t = a.currentTime; (big ? [523, 659, 784, 1047] : [659, 880]).forEach((f, i) => { const o = a.createOscillator(), g = a.createGain(); o.type = 'sine'; o.frequency.value = f; g.gain.setValueAtTime(0, t + i * .11); g.gain.linearRampToValueAtTime(.12, t + i * .11 + .02); g.gain.exponentialRampToValueAtTime(.001, t + i * .11 + .5); o.connect(g); g.connect(a.destination); o.start(t + i * .11); o.stop(t + i * .11 + .55); }); setTimeout(() => a.close(), 1500); } catch (e) { /* */ } }
  function confetti(cv) {
    const r = devicePixelRatio || 1, W = innerWidth, H = innerHeight; cv.width = W * r; cv.height = H * r; const x = cv.getContext('2d'); x.scale(r, r);
    const C = ['#c9a45c', '#e9d6a6', '#5b6650', '#8fa37a', '#ffffff', '#b4553f'], P = Array.from({ length: 110 }, () => ({ x: W / 2 + (Math.random() - .5) * W * .3, y: H * .32, vx: (Math.random() - .5) * 13, vy: -Math.random() * 12 - 4, s: 5 + Math.random() * 6, r: Math.random() * 6, vr: (Math.random() - .5) * .3, c: C[Math.floor(Math.random() * C.length)] }));
    const t0 = performance.now(); (function f(t) { const k = (t - t0) / 1000; x.clearRect(0, 0, W, H); P.forEach(p => { p.vy += .32; p.vx *= .99; p.x += p.vx; p.y += p.vy; p.r += p.vr; x.save(); x.globalAlpha = Math.max(0, 1 - k / 2.6); x.translate(p.x, p.y); x.rotate(p.r); x.fillStyle = p.c; x.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); x.restore(); }); if (k < 2.6 && cv.isConnected) requestAnimationFrame(f); else x.clearRect(0, 0, W, H); })(t0);
  }

  // ---------- فحص السعر للعميل: شاشة كاملة، يمسح العميل الباركود ويشوف السعر ----------
  function kiosk() {
    if ($('.kio')) return; const bname = branchName(posBranch()), CAM = !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
    const k = document.createElement('div'); k.className = 'kio'; k.setAttribute('translate', 'no'); k.setAttribute('role', 'dialog'); k.setAttribute('aria-label', 'فحص السعر');
    k.innerHTML = '<header class="kh"><span class="wordmark"></span><span class="kb">' + esc(bname) + '</span><button class="kq" id="kQ" title="اضغط مطولًا للخروج">' + icon('lock') + '<span>اضغط مطولًا للخروج</span><i></i></button></header>' +
      '<main class="km" id="kM"></main>' +
      '<footer class="kf"><div class="ksr">' + icon('scan') + '<input id="kIn" autocomplete="off" enterkeyhint="search" placeholder="اكتب اسم الصنف أو رقم الباركود"><button class="kgo" id="kGo2" aria-label="بحث">' + icon('back') + '</button></div>' + (CAM ? '<button class="kcam" id="kCam">' + icon('camera') + '<span>امسح بالكاميرا</span></button>' : '') + '</footer><i class="kbar" id="kBar"></i>';
    document.body.appendChild(k); document.documentElement.classList.add('kioon');
    const inp = $('#kIn', k), main = $('#kM', k), touch = window.matchMedia('(pointer:coarse)').matches; let tmr = null;
    const P = () => st().products.filter(x => x.active && +x.price > 0 && (!x.only_branch || x.only_branch === posBranch()));
    const idle = () => {
      clearTimeout(tmr); $('#kBar', k).classList.remove('run');
      main.innerHTML = '<div class="kidle"><div class="kscan" aria-hidden="true">' + icon('scan') + '<i></i></div><h1>امسح الباركود لمعرفة السعر</h1><p lang="en">Scan the barcode to see the price</p>' +
        '<div class="kways"><div><span>' + icon('scan') + '</span><b>قارئ الباركود</b><small>وجّه القارئ على ملصق الصنف ويطلع السعر على طول</small></div>' +
        (CAM ? '<button data-kw="cam"><span>' + icon('camera') + '</span><b>كاميرا الجهاز</b><small>اضغط هنا وقرّب الباركود من الكاميرا</small></button>' : '') +
        '<button data-kw="type"><span>' + icon('pen') + '</span><b>اكتب الاسم</b><small>ابحث عن الصنف من الخانة اللي تحت</small></button></div><p class="kvat">الأسعار شاملة ضريبة القيمة المضافة</p></div>';
      $$('[data-kw]', main).forEach(b => b.onclick = () => b.dataset.kw === 'cam' ? cam() : inp.focus());
    };
    const byCode = v => { const s = digits(v).trim(); if (!s) return null; const ids = new Set(P().map(x => x.id)), h = K.codeHit(s, x => ids.has(x.id)); return h ? h.p : null; };
    const byName = v => { const ws = norm(v).split(/\s+/).filter(Boolean); return ws.length ? P().filter(x => ws.every(w => norm(x.name).includes(w))).slice(0, 8) : []; };
    const arm = ms => { clearTimeout(tmr); const bar = $('#kBar', k); bar.classList.remove('run'); void bar.offsetWidth; bar.style.animationDuration = ms / 1000 + 's'; bar.classList.add('run'); tmr = setTimeout(() => { inp.value = ''; idle(); }, ms); };
    const nf = () => { main.innerHTML = '<div class="kidle kno"><h1>ما لقينا هذا الصنف</h1><p>اسأل الموظف وبيساعدك</p></div>'; arm(6000); };
    const list = L => {
      main.innerHTML = '<div class="klist"><h2>اختر الصنف</h2><div>' + L.map(p => '<button data-kp="' + p.id + '">' + swatch(p, '', 'width:56px;height:56px;border-radius:14px;flex:none') + '<span><b>' + esc(p.name) + '</b><small>' + esc(p.category || '') + '</small></span><em class="num">' + money(p.price) + '</em></button>').join('') + '</div></div>';
      $$('[data-kp]', main).forEach(b => b.onclick = () => show(prod(b.dataset.kp))); arm(40000);
    };
    const show = p => {
      if (!p) return nf(); inp.value = ''; if (touch) inp.blur(); arm(25000);
      const s = stockOf(p.id), sib = p.model_id ? P().filter(x => x.model_id === p.model_id && x.id !== p.id) : [];
      const unit = p.unit === 'متر' ? 'للمتر' : 'للقطعة', [ri, rf] = money(p.price).split('.');
      main.innerHTML = '<article class="kres">' + swatch(p, '', '') + '<div class="kinfo"><small class="kcat">' + esc(p.category || '') + '</small><h1>' + esc(p.name) + '</h1>' +
        '<div class="kpr"><b class="num">' + ri + (rf && rf !== '00' ? '<sup>.' + rf + '</sup>' : '') + '</b><span>ر.س<small>' + unit + '، شامل الضريبة</small></span></div>' +
        '<span class="kav ' + (s > 0 ? 'ok' : 'no') + '"><i></i>' + (s > 0 ? 'متوفر في الفرع' : 'غير متوفر حاليًا في الفرع') + '</span>' +
        (sib.length ? '<div class="ksib"><small>ألوان ثانية</small><div>' + sib.slice(0, 8).map(x => '<button data-ks="' + x.id + '">' + swatch(x, '', 'width:30px;height:30px;border-radius:50%') + '<span>' + esc(x.color || x.name) + '</span></button>').join('') + '</div></div>' : '') + '</div></article>';
      $$('[data-ks]', main).forEach(b => b.onclick = () => show(prod(b.dataset.ks)));
    };
    const go = v => { v = (v || '').trim(); if (!v) return; const p = byCode(v); if (p) return show(p); const L = byName(v); L.length === 1 ? show(L[0]) : L.length ? list(L) : nf(); };
    // البحث بالكتابة: النتائج تطلع وأنت تكتب
    inp.oninput = () => { const v = inp.value.trim(); if (v.length < 2 || /^\d+$/.test(digits(v))) return; const L = byName(v); if (L.length) list(L); };
    inp.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); go(inp.value); } };
    $('#kGo2', k).onclick = () => go(inp.value);
    // قارئ الباركود يكتب مثل الكيبورد: نلقط الأرقام حتى لو الخانة مو محددة
    let buf = '', last = 0;
    const onKey = e => { if (!k.isConnected) return document.removeEventListener('keydown', onKey, true); if (document.activeElement === inp || $('.kcamv', k)) return; const now = Date.now(); if (now - last > 120) buf = ''; last = now; if (e.key === 'Enter') { if (buf.length >= 3) { e.preventDefault(); go(buf); } buf = ''; } else if (e.key.length === 1) buf += e.key; };
    document.addEventListener('keydown', onKey, true);
    if (!touch) inp.focus({ preventScroll: true });
    // الخروج بضغطة مطوّلة عشان العميل ما يطلع بالغلط
    const q = $('#kQ', k); let qt = null; const qs = () => { q.classList.add('hold'); qt = setTimeout(close, 1200); }, qe = () => { q.classList.remove('hold'); clearTimeout(qt); };
    q.onpointerdown = qs; q.onpointerup = q.onpointerleave = q.onpointercancel = qe; q.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); close(); } };
    let stream = null;
    const camOff = () => { if (stream) stream.getTracks().forEach(t => t.stop()); stream = null; const v = $('.kcamv', k); if (v) v.remove(); };
    function close() { clearTimeout(tmr); camOff(); document.removeEventListener('keydown', onKey, true); k.remove(); document.documentElement.classList.remove('kioon'); if (App.view === 'price') location.hash = '#pos'; }
    async function cam() {
      if (stream) return camOff();
      const w = document.createElement('div'); w.className = 'kcamv'; w.innerHTML = '<video playsinline muted></video><i></i><p>قرّب باركود الصنف داخل المربع</p><button aria-label="إغلاق الكاميرا">×</button>'; k.appendChild(w); $('button', w).onclick = camOff;
      try { stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1280 } } }); }
      catch (e) { w.remove(); toast(e && e.name === 'NotAllowedError' ? 'الكاميرا مقفلة: اسمح للموقع باستخدامها من إعدادات المتصفح' : 'ما قدرنا نفتح الكاميرا في هذا الجهاز', true); return; }
      const v = $('video', w); v.srcObject = stream; await v.play().catch(() => { });
      let det; try { det = await K.detector(); } catch (e) { camOff(); toast('قارئ الباركود ما اشتغل. تأكد من الإنترنت وجرب مرة ثانية', true); return; }
      (async function loop() { if (!stream) return; let r = []; try { r = await det.detect(v); } catch (e) { /* الإطار مو جاهز */ } if (r[0]) { const val = r[0].rawValue; camOff(); K.beep && K.beep(true); go(val); return; } setTimeout(loop, 200); })();
    }
    const cb = $('#kCam', k); if (cb) cb.onclick = cam;
    idle();
  }
  K.priceCheck = kiosk; K.cheer = cheer;
  Views.price = () => '<div class="card stack kland"><h2>فحص السعر للعميل</h2><p class="mute">شاشة كاملة يمسح فيها العميل باركود الصنف ويشوف سعره وتوفره في الفرع. حطها على جهاز أو شاشة جنب الرفوف مع قارئ باركود.</p><div class="row"><button class="btn pri" id="kGo">' + icon('tag') + ' افتح الشاشة</button></div></div>';
  Views.price_bind = m => { $('#kGo', m).onclick = kiosk; kiosk(); };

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
  const tq0 = () => (ui.posQ || '').trim(), isCode = v => /^[0-9A-Za-z-]{6,}$/.test(digits(v).trim()) && /\d{4}/.test(digits(v));
  // صنف جديد من الكاشير: يتحفظ في المخزون ويدخل الفاتورة على طول. للمالك فقط، مثل شاشة المخزون
  function newProduct(q) {
    q = digits(q || '').trim(); const code = isCode(q), cats = [...new Set(st().products.map(p => p.category).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'ar')), wh = whOf(posBranch()), neg = !!st().settings.allow_negative_stock;
    let unit = 'متر'; const fab = c => K.catIcon(c) === 'fabric';
    const d = modal('<div class="row between"><div><h2>صنف جديد</h2><span class="mute small">' + (can('admin') ? 'ينحفظ في المخزون ويدخل الفاتورة مباشرة' : 'ينضاف لمخزون ' + esc(branchName(posBranch())) + ' فقط ويدخل الفاتورة') + '</span></div><button class="btn sm ghost" data-close>إغلاق</button></div>' +
      '<label class="f">اسم الصنف<input id="nn" value="' + (code ? '' : esc(q)) + '" placeholder="مثال: تفتة روسي سادة" autocomplete="off"></label>' +
      '<div class="grid g2"><label class="f">القسم<input id="nc" list="ncl" value="' + esc(ui.posCat && ui.posCat !== 'all' ? ui.posCat : '') + '" placeholder="اختر أو اكتب قسم جديد" autocomplete="off"><datalist id="ncl">' + cats.map(c => '<option value="' + esc(c) + '">').join('') + '</datalist></label><div class="f"><span>البيع</span><div class="seg" id="nu"><button type="button" data-u="متر">بالمتر</button><button type="button" data-u="قطعة">بالقطعة</button></div></div></div>' +
      '<div class="grid g2"><label class="f"><span id="npl">السعر للمتر شامل الضريبة</span><input id="np" inputmode="decimal" dir="ltr" placeholder="0.00"></label>' + (can('admin', 'branch_manager') ? '<label class="f"><span>التكلفة <span class="mute small">(اختياري)</span></span><input id="ncs" inputmode="decimal" dir="ltr" placeholder="0.00"></label>' : '<input id="ncs" type="hidden" value="">') + '</div>' +
      '<div class="grid g2"><label class="f"><span>الباركود</span><input id="nb" dir="ltr" value="' + (code ? esc(q) : '') + '" placeholder="اتركه فاضي ويتولد تلقائياً" autocomplete="off"></label><label class="f"><span id="nql">الكمية في ' + esc(wh ? wh.name : 'المستودع') + (neg ? ' <span class="mute small">(اختياري)</span>' : '') + '</span><input id="nq" inputmode="decimal" dir="ltr" placeholder="0"></label></div>' +
      '<p class="small mute" id="nh" style="margin:-4px 0 0"></p><div class="row end"><button class="btn" data-close>إلغاء</button><button class="btn pri" id="ok">' + icon('plus') + 'حفظ وإضافة للفاتورة</button></div>', { noFocus: true });
    const $d = x => $(x, d.el), setU = u => { unit = u; $$('#nu button', d.el).forEach(b => b.classList.toggle('on', b.dataset.u === u)); $d('#npl').textContent = 'السعر ' + (u === 'متر' ? 'للمتر' : 'للقطعة') + ' شامل الضريبة'; };
    setU(fab($d('#nc').value || 'أقمشة') ? 'متر' : 'قطعة'); $$('#nu button', d.el).forEach(b => b.onclick = () => setU(b.dataset.u));
    $d('#nc').onchange = () => { const c = $d('#nc').value.trim(); if (c) setU(fab(c) ? 'متر' : 'قطعة'); };
    const hint = () => { const q2 = num($d('#nq').value); $d('#nh').textContent = !neg && !(q2 > 0) ? 'البيع بدون رصيد مقفل في الإعدادات، فاكتب الكمية الموجودة عشان تنباع.' : ''; }; $d('#nq').oninput = hint; hint();
    setTimeout(() => (code ? $d('#nn') : $d('#np')).focus(), 60); if (!code && !q) setTimeout(() => $d('#nn').focus(), 60);
    $$('input', d.el).forEach(x => x.onkeydown = e => { if (e.key === 'Enter' && x.id !== 'nc') { e.preventDefault(); $d('#ok').click(); } });
    $d('#ok').onclick = async () => {
      const name = $d('#nn').value.trim(), cat = $d('#nc').value.trim(), price = r2(num($d('#np').value)), cost = r2(num($d('#ncs').value)), bar = digits($d('#nb').value).trim(), qty = unit === 'متر' ? r2(num($d('#nq').value)) : Math.round(num($d('#nq').value));
      if (name.length < 3) { toast('اكتب اسم الصنف، 3 حروف على الأقل', true); return $d('#nn').focus(); }
      if (!cat) { toast('اختر القسم', true); return $d('#nc').focus(); }
      if (!(price > 0)) { toast('اكتب سعر البيع', true); return $d('#np').focus(); }
      if (!neg && !(qty > 0)) { toast('اكتب الكمية الموجودة في المحل', true); return $d('#nq').focus(); }
      const same = st().products.find(p => p.active && p.name.trim() === name); if (same && !confirm('فيه صنف بنفس الاسم «' + name + '» بسعر ' + money(same.price) + '. تبي تضيف صنف ثاني؟')) return;
      const b = $d('#ok'); b.disabled = true;
      try {
        const p = await run('save_product', { name, category: cat, unit, price, cost, barcode: bar || 'auto', active: true, opening: qty > 0 && wh ? [{ warehouse_id: wh.id, qty }] : [] });
        d.close(); ui.posQ = ''; const qi = $('#posQ'); if (qi) qi.value = ''; drawGrid(true); add(st().products.find(x => x.id === p.id) || p, 1); toast('انضاف «' + name + '» للمخزون والفاتورة');
      } catch (e) { b.disabled = false; }
    };
  }
  function scan(v) {
    tap = null;
    const s = digits(v).trim(); const h = K.codeHit(s, here); if (h) { ui.posQ = ''; $('#posQ').value = ''; drawGrid(); add(h.p, 1, h.ch || undefined); return true; }
    const sale = st().sales.find(x => x.no === K.normNo(s)); if (sale) { ui.posQ = ''; $('#posQ').value = ''; drawGrid(); K.openSale(sale.id); return true; } return false;
  }
  // قطع البواقي والأصناف اللي تجي من شاشات ثانية
  const rems = () => getCart().items.filter(i => i.rem), noRem = t => { if (!rems().length) return false; toast('شيل قطع البواقي أول، ما تدخل في ' + t, true); return true; };
  Object.assign(K, { stockAt, cartNow: getCart, cartRems: () => rems().map(i => i.rem), cartRem: r => { const c = getCart(); if (!r || c.items.some(i => i.rem === r.id)) return; c.items.push({ product_id: r.product_id, qty: +r.qty, discount: 0, rem: r.id, remP: +r.price }); keep(); toast('انضافت القطعة للفاتورة'); }, cartAdd: (p, q) => { if (!p) return; if (p.kit_choice) { ui.posQ = p.name; return; } const c = getCart(), x = c.items.find(i => i.product_id === p.id && !i.rem); if (x) x.qty = r2(+x.qty + q); else c.items.push({ product_id: p.id, qty: p.unit === 'متر' ? q : Math.max(1, Math.round(q)), discount: 0 }); keep(); } });
  Views.pos_bind = () => {
    if (K.morning) setTimeout(() => { if (!getCart().items.length) K.morning(); }, 900);
    setTimeout(discTour, 700);
    const q = $('#posQ'); bindGrid(); $('#qX').onclick = () => { ui.posQ = q.value = ''; drawGrid(true); q.focus(); }; drawGrid(); drawCart(); const wide = window.matchMedia('(min-width:821px) and (pointer:fine)').matches; if (wide) q.focus();
    q.oninput = () => { ui.posQ = q.value; drawGrid(); }; const mic = $('#qMic'); if (mic) mic.onclick = () => listen(q, mic);
    q.onkeydown = e => { if (e.key !== 'Enter' || !q.value.trim()) return; e.preventDefault(); if (scan(q.value)) return; const c = $$('#pg [data-p]'); if (c.length === 1) { const one = c[0]; one.click(); q.value = ''; ui.posQ = ''; drawGrid(); } else if (!c.length) { beep(false); toast('ما فيه صنف بهذا الباركود: ' + q.value.trim() + (can('admin') ? '. تقدر تضيفه من الزر تحت' : ''), true); q.select(); } };
    drawn = sig(); $('#posReg').onclick = K.registerPicker;
    { const tk = $('#tkK'); if (tk) tk.onclick = () => { location.hash = 'tasks'; }; if (K.tasksKey) K.tasksKey(); $('#wtK').onclick = () => { location.hash = 'wait'; }; $('#rmK').onclick = () => { location.hash = 'rem'; }; if (K.plusKeys) K.plusKeys(); } if (K.ticker) K.ticker();
    $('#posMenu').onclick = () => K.drawer(); const np = $('#npB'); if (np) np.onclick = () => newProduct(isCode(q.value) || !$$('#pg [data-p]').length ? q.value : ''); $('#heldB').onclick = heldDialog; $('#qtL').onclick = quotesDialog; $('#rsL').onclick = () => K.resvList(posBranch(), resvToCart); $('#ldK').onclick = () => { location.hash = 'leaders'; }; const os = $('#openSh'); if (os) os.onclick = () => K.openShiftDialog((K.regOf(posBranch()) || {}).id); const pz = $('#posZ'); if (pz) pz.onclick = () => K.closeShiftDialog(K.openShiftOf(posBranch()), { cart: getCart().items.length, held: load('held', []).length }); const pv = $('#posV'); if (pv) pv.onclick = () => K.zReport(K.openShiftOf(posBranch())); const lz = $('#posLz'); if (lz) lz.onclick = () => K.zReport(lastZ(K.regOf(posBranch())));
    $('#lastB').onclick = salesDialogList; const pe = $('#posEx'); if (pe) { pe.onclick = () => K.expenseDialog(K.openShiftOf(posBranch())); $('#posHo').onclick = () => { if (K.viewOnly('حركة نقد الدرج')) return; const h = K.openShiftOf(posBranch()); if (!h) return toast('افتح الكاشير أول عشان تستلم نقد من الدرج', true); K.cashMoveDialog(h, 'withdrawal'); }; }
    $('#retB').onclick = () => { if (K.viewOnly('المرتجع')) return; const d = modal('<h2>مرتجع</h2><label class="f">امسح باركود الفاتورة أو اكتب رقمها<input id="rn" dir="ltr" placeholder="SLM1-000123" autocomplete="off"></label><div class="row end"><button class="btn" data-close>إلغاء</button><button class="btn pri" id="ok">بحث</button></div>'); const f = async () => { const v = digits($('#rn', d.el).value).trim().toUpperCase(); if (!v) return; const n = /^\d+$/.test(v) ? (st().branches.find(x => x.id === posBranch()) || {}).code + '-' + v.padStart(6, '0') : v; const s = await K.findSale(n); if (!s) return toast('ما لقينا فاتورة برقم ' + n, true); d.close(); K.openSale(s.id, true); }; $('#ok', d.el).onclick = f; $('#rn', d.el).onkeydown = e => { if (e.key === 'Enter') f(); }; };
  };
  // أي كتابة أو مسح باركود خارج الخانات يروح لخانة البحث
  document.addEventListener('keydown', e => { if (App.view !== 'pos' || !$('#posQ') || $('.modal') || e.ctrlKey || e.metaKey || e.altKey) return; const a = document.activeElement; if (a && /^(INPUT|SELECT|TEXTAREA)$/.test(a.tagName)) { if (e.key === 'F9') { e.preventDefault(); $('#pay').click(); } return; } if (e.key === 'F9') { e.preventDefault(); $('#pay').click(); } else if ((e.key.length === 1 || /^[^\x00-\x7F]{2}$/.test(e.key)) && e.key !== ' ') $('#posQ').focus(); });
  // أثر الضغط: موجة من مكان الإصبع، واهتزاز خفيف على الأجهزة اللي تدعمه
  document.addEventListener('pointerdown', e => {
    const b = e.target.closest && e.target.closest('.hit,.key,.paybtn,.meth button,.pad button,.notes button,.cat,.step button,.vpick button'); if (!b || b.disabled) return; if (e.pointerType === 'touch' && navigator.vibrate) navigator.vibrate(8); if (calm() || !b.animate) return;
    const r = b.getBoundingClientRect(), z = Math.hypot(r.width, r.height) * 2, s = document.createElement('span'); s.className = 'rip'; s.style.cssText = 'width:' + z + 'px;height:' + z + 'px;left:' + (e.clientX - r.left - z / 2) + 'px;top:' + (e.clientY - r.top - z / 2) + 'px'; b.appendChild(s); s.animate([{ transform: 'scale(.08)', opacity: .32 }, { transform: 'scale(1)', opacity: 0 }], { duration: 480, easing: 'ease-out' }).onfinish = () => s.remove();
  }, { passive: true });
  // تغيرات الأجهزة الثانية: لو تغير الكاشير أو الوردية يُعاد رسم الشريط، وإلا الأصناف والفاتورة فقط
  const sig = () => { const r = K.regOf(posBranch()), h = K.openShiftOf(posBranch()); return JSON.stringify([posBranch(), r && r.name, h && h.id]); };
  let drawn = ''; K.posSync = () => { if (!$('#pg') || $('.modal')) return; if (cart && cart.items.some(i => !prod(i.product_id).id)) { cart.items = cart.items.filter(i => prod(i.product_id).id); keep(); } if (sig() !== drawn) return render(); drawGrid(); drawCart(); };
})();
// تفاعل بطاقات الكاشير: ميلان خفيف مع الماوس، ونبضة وشرارات ناعمة عند الضغط، ولمعة تتبع الماوس على أزرار الأدوات
(function () {
  'use strict';
  const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches, fine = () => matchMedia('(hover: hover) and (pointer: fine)').matches;
  let raf = 0, cur = null;
  const reset = el => { if (!el) return; el.style.removeProperty('--rx'); el.style.removeProperty('--ry'); el.classList.remove('tilt'); };
  document.addEventListener('pointermove', e => {
    if (K.App.view !== 'pos' || calm()) return;
    const k = e.target.closest && e.target.closest('.phead .tray .key'); if (k) { const r = k.getBoundingClientRect(); k.style.setProperty('--mx', (e.clientX - r.left) + 'px'); k.style.setProperty('--my', (e.clientY - r.top) + 'px'); }
    if (!fine()) return;
    const el = e.target.closest && e.target.closest('#pg .prod');
    if (el !== cur) { reset(cur); cur = el; }
    if (!el || raf) return;
    raf = requestAnimationFrame(() => { raf = 0; if (!cur) return; const r = cur.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      cur.classList.add('tilt'); cur.style.setProperty('--rx', ((.5 - y) * 7).toFixed(2) + 'deg'); cur.style.setProperty('--ry', ((x - .5) * 9).toFixed(2) + 'deg'); cur.style.setProperty('--gx', (x * 100).toFixed(1) + '%'); cur.style.setProperty('--gy', (y * 100).toFixed(1) + '%'); });
  }, { passive: true });
  document.addEventListener('pointerleave', () => { reset(cur); cur = null; }, true);
  document.addEventListener('pointerdown', e => {
    if (K.App.view !== 'pos') return;
    const el = e.target.closest && e.target.closest('#pg .prod'); if (!el || el.classList.contains('out') || calm()) return;
    el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); setTimeout(() => el.classList.remove('pop'), 520);
    const r = el.getBoundingClientRect(), s = document.createElement('span'); s.className = 'psp'; s.style.left = (e.clientX - r.left) + 'px'; s.style.top = (e.clientY - r.top) + 'px';
    s.innerHTML = '<i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i>'; el.appendChild(s); setTimeout(() => s.remove(), 700);
  }, { passive: true });
})();
