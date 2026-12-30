// ترتيب البائعين الشهري: منافسة بين بائعي كل الفروع، وشهادة «بائع الشهر» جاهزة للطباعة والنشر
(function () {
  'use strict';
  const { $, $$, esc, r2, money, st, me, can, branchName, toast, modal, icon, localDay, App, Views } = K;
  const ui = App.ui;
  const big = n => Math.round(n).toLocaleString('en-US');
  const ymOf = d => localDay(d).slice(0, 7);
  const monthName = ym => new Date(ym + '-15T12:00:00Z').toLocaleDateString('ar-SA-u-ca-gregory-nu-latn', { month: 'long', year: 'numeric' });
  const range = ym => { const [y, m] = ym.split('-').map(Number), last = new Date(Date.UTC(y, m, 0)).getUTCDate(), cur = ym === ymOf(new Date()); return [ym + '-01', cur ? localDay(new Date()) : ym + '-' + String(last).padStart(2, '0'), cur, last]; };
  const months = () => { const out = [], d = new Date(); for (let i = 0; i < 12; i++) { const x = new Date(d.getFullYear(), d.getMonth() - i, 15); out.push(x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0')); } return out; };

  // البيانات: من القاعدة (كل الفروع)، ونسخة التجربة تحسبها من فواتيرها
  const cache = {};
  function load(ym) {
    const [f, t] = range(ym), c = cache[ym];
    if (!API.live) {
      const m = new Map(); st().sales.forEach(s => { const d = localDay(s.at); if (d < f || d > t || !s.salesperson_id) return; const x = m.get(s.salesperson_id) || { id: s.salesperson_id, net: 0, invoices: 0, returns: 0, branch_id: s.branch_id }; x.net = r2(x.net + (s.kind === 'invoice' ? 1 : -1) * s.total); if (s.kind === 'invoice') x.invoices++; else x.returns = r2(x.returns + +s.total); m.set(s.salesperson_id, x); });
      return [...m.values()].filter(x => x.invoices).map(x => { const s = st().staff.find(z => z.id === x.id) || {}; return Object.assign(x, { name: s.full_name || 'بائع', photo_url: s.photo_url, role: s.role, branch_id: s.branch_id || x.branch_id }); }).sort((a, b) => b.net - a.net);
    }
    if (!c || (!c.busy && Date.now() - c.at > 60000 && range(ym)[2])) {
      const o = cache[ym] = Object.assign(c || {}, { busy: true });
      API.ask('seller_ranking', f, t).then(d => { o.data = d; o.err = null; }, e => { o.err = e.userMessage || e.message; }).then(() => { o.busy = false; o.at = Date.now(); if (App.view === 'leaders') { App.keepScroll = true; K.render(); } });
    }
    return c && c.data;
  }

  const MED = ['#c9a043', '#9aa7b2', '#b67a4b'];
  const av = (x, cls) => x.photo_url ? '<img class="' + cls + '" src="' + esc(x.photo_url) + '" alt="">' : '<span class="' + cls + ' ini">' + esc((x.name || '؟').trim().charAt(0)) + '</span>';
  const short = n => K.shortName ? K.shortName(n || '') : n;

  K.ldData = () => { const ym = ui.ldM || ymOf(new Date()), [, , cur, last] = range(ym), a = load(ym); return a && { rows: ui.ldB ? a.filter(x => x.branch_id === ui.ldB) : a, cur, last }; };
  Views.leaders = () => {
    const ym = ui.ldM || ymOf(new Date()), [, , cur, last] = range(ym), all = load(ym), bf = ui.ldB || '';
    const head = K.head('ترتيب البائعين', 'منافسة كل الفروع على صافي المبيعات · ' + monthName(ym), '<button class="btn" id="ldAw">🎉 تكريم الشهر</button><select id="ldM" style="max-width:190px">' + months().map(m => '<option value="' + m + '"' + (m === ym ? ' selected' : '') + '>' + monthName(m) + (m === ymOf(new Date()) ? ' (الحالي)' : '') + '</option>').join('') + '</select>');
    if (!all) { const c = cache[ym]; return head + '<div class="card"><p class="' + (c && c.err ? 'bad' : 'mute') + '">' + (c && c.err ? esc(c.err) : 'جاري التحميل…') + '</p></div>'; }
    const L = bf ? all.filter(x => x.branch_id === bf) : all, top = L.slice(0, 3), mx = Math.max(1, ...L.map(x => x.net)), mine = L.findIndex(x => x.id === (me() || {}).id);
    const left = cur ? last - new Date().getDate() : 0;
    const chips = '<div class="chips ldb"><button class="chip' + (bf ? '' : ' on') + '" data-b="">كل الفروع</button>' + [...new Set(all.map(x => x.branch_id).filter(Boolean))].map(b => '<button class="chip' + (bf === b ? ' on' : '') + '" data-b="' + b + '">' + esc(branchName(b)) + '</button>').join('') + '</div>';
    const pod = top.length ? '<section class="ldp">' + [1, 0, 2].filter(i => top[i]).map(i => { const x = top[i]; return '<div class="ldc r' + (i + 1) + '"><div class="ldm" style="--m:' + MED[i] + '">' + (i + 1) + '</div>' + av(x, 'lda') + '<b>' + esc(short(x.name)) + '</b><small>' + esc(branchName(x.branch_id)) + '</small><span class="num ldn">' + big(x.net) + ' <small>ر.س</small></span><small class="mute">' + x.invoices + ' فاتورة</small>' + (can('admin', 'accountant', 'branch_manager') ? '<button class="btn sm ldcert" data-c="' + x.id + '">' + icon('spark') + 'شهادة<span class="lx"> ' + (i === 0 ? 'بائع الشهر' : 'تميّز') + '</span>' + '</button>' : '') + '<i class="ldbase"></i></div>'; }).join('') + '</section>' : '';
    const meBar = mine >= 0 ? '<div class="ldme">' + (mine === 0 ? '🏆 أنت الأول' + (cur ? '، حافظ على الصدارة' : ' هذا الشهر') : 'ترتيبك <b class="num">' + (mine + 1) + '</b>' + (cur ? '، باقي <b class="num">' + big(L[mine - 1].net - L[mine].net + 1) + '</b> ر.س وتسبق ' + esc(short(L[mine - 1].name)) : '')) + '</div>' : '';
    const rows = L.map((x, i) => '<div class="ldr' + (x.id === (me() || {}).id ? ' me' : '') + '"><span class="ldk num' + (i < 3 ? ' t' : '') + '" style="' + (i < 3 ? '--m:' + MED[i] : '') + '">' + (i + 1) + '</span>' + av(x, 'ldav') + '<span class="ldnm"><b>' + esc(x.name) + '</b><small>' + esc(branchName(x.branch_id)) + ' · ' + x.invoices + ' فاتورة · متوسط ' + big(x.invoices ? x.net / x.invoices : 0) + '</small></span><span class="ldbar"><i style="width:' + (Math.max(0, x.net) / mx * 100).toFixed(1) + '%"></i></span><b class="num ldv">' + money(x.net) + '</b></div>').join('');
    return head + '<div class="ld">' + (cur ? '<div class="ldt"><span class="lvdot"></span>المنافسة شغالة · باقي <b class="num">' + left + '</b> ' + (left === 1 ? 'يوم' : 'يوم') + ' على نهاية الشهر</div>' : '<div class="ldt done">انتهى الشهر · ' + (top[0] ? 'بائع الشهر: <b>' + esc(top[0].name) + '</b>' : '') + '</div>') + chips + meBar + pod +
      (L.length ? '<section class="card ldl">' + rows + '</section>' : '<div class="card empty">ما فيه مبيعات باسم بائع في هذا الشهر</div>') + '</div>';
  };
  Views.leaders_bind = m => {
    const aw = $('#ldAw', m); if (aw) aw.onclick = () => { const ym = ui.ldM || ymOf(new Date()); K.showAwards(range(ym)[2] ? null : ym, true); };
    const s = $('#ldM', m); if (s) s.onchange = () => { ui.ldM = s.value; K.render(); };
    $$('[data-b]', m).forEach(b => b.onclick = () => { ui.ldB = b.dataset.b; App.keepScroll = true; K.render(); });
    $$('[data-c]', m).forEach(b => b.onclick = () => { const ym = ui.ldM || ymOf(new Date()), L = (load(ym) || []).filter(x => !ui.ldB || x.branch_id === ui.ldB), i = L.findIndex(x => x.id === b.dataset.c); cert(L[i], i, ym, !!ui.ldB); });
  };

  // ---------- الشهادة ----------
  const RANK = ['بائع الشهر', 'المركز الثاني', 'المركز الثالث'];
  // ---------- شهادة فخمة (A4 بالعرض): خط رقعة للعنوان والاسم، أميري للنص، زخارف ذهبية ----------
  const ORD = ['الأول', 'الثاني', 'الثالث'], GOLD = ['#b8892f', '#8f98a3', '#a8693f'], GOLD2 = ['#e3c477', '#d6dce2', '#d9a17a'];
  // كلام بلهجتنا القصيمية، فخم ومن القلب
  const PRAISE = [
    (w, br) => 'يا زين ما سوّيت! تصدّرت مبيعات ' + w + ' هالشهر، ورفعت راسنا بسنعك وطيب تعاملك مع العميل؛ تعرف تاخذ وتعطي معه، وتخلّيه يطلع من عندك مبسوط ويرجع لنا. الله يعطيك العافية، وتراك ذيب.',
    (w, br) => 'ما شاء الله تبارك الله! جيت ثاني المبيعات في ' + w + ' هالشهر، وبيّنت ذربك وحلاة أسلوبك مع العميل. الصدارة قريبة منك، شد حيلك وحنا وراك.',
    (w, br) => 'عساك عالقوة! جيت ثالث المبيعات في ' + w + ' هالشهر، وعميلك يطلع من عندك راضي ومبسوط. تستاهل التقدير، والجاية أحلى بإذن الله.'];
  const cornerG = (x, y, r) => '<g transform="translate(' + x + ' ' + y + ') rotate(' + r + ')" fill="none" stroke="#b8892f" stroke-width="1.6"><path d="M0 104V0h104"/><path d="M8 104V8h96" stroke-width="1"/><path d="M0 46c22 0 44-22 44-44"/><path d="M0 28c12 0 26-14 26-26" stroke-width="1"/><circle cx="26" cy="26" r="6" fill="#b8892f" stroke="none"/><path d="M26 10l4 11 11 5-11 4-4 11-4-11-11-4 11-5z" fill="#e3c477" stroke="#b8892f" stroke-width=".8"/><circle cx="0" cy="0" r="4" fill="#b8892f" stroke="none"/></g>';
  const W0 = 1083, H0 = 754;
  const bg = '<svg class="ce-bg" viewBox="0 0 ' + W0 + ' ' + H0 + '" preserveAspectRatio="none" aria-hidden="true"><defs><pattern id="cep" width="70" height="70" patternUnits="userSpaceOnUse"><path d="M35 5l8 22 22 8-22 8-8 22-8-22-22-8 22-8z" fill="none" stroke="#efe3c4" stroke-width="1"/><circle cx="35" cy="35" r="3" fill="#f1e7cd"/></pattern></defs><rect width="' + W0 + '" height="' + H0 + '" fill="#fbf6ea"/><rect width="' + W0 + '" height="' + H0 + '" fill="url(#cep)"/>' +
    cornerG(8, 8, 0) + cornerG(W0 - 8, 8, 90) + cornerG(W0 - 8, H0 - 8, 180) + cornerG(8, H0 - 8, 270) + '</svg>';
  const medal = i => '<svg class="ce-md" viewBox="0 0 160 190" aria-hidden="true"><path d="M52 112l-22 70 26-14 16 22 14-66z" fill="#1f3346"/><path d="M108 112l22 70-26-14-16 22-14-66z" fill="#2c4a66"/><g transform="translate(80 78)">' +
    Array.from({ length: 24 }, (_, k) => '<path d="M0 -70L6 -54L-6 -54Z" fill="' + GOLD[i] + '" transform="rotate(' + k * 15 + ')"/>').join('') + '</g><circle cx="80" cy="78" r="56" fill="' + GOLD[i] + '"/><circle cx="80" cy="78" r="49" fill="' + GOLD2[i] + '"/><circle cx="80" cy="78" r="44" fill="none" stroke="' + GOLD[i] + '" stroke-width="2" stroke-dasharray="2 4"/></svg>';
  const swash = '<svg class="ce-swl" viewBox="0 0 150 22" aria-hidden="true"><path d="M146 8C110 20 60 18 30 10S4 6 10 14" fill="none" stroke="#22364d" stroke-width="1.4" stroke-linecap="round"/><path d="M120 15c-8 3-22 4-34 2" fill="none" stroke="#22364d" stroke-width=".8" stroke-linecap="round"/></svg>';
  const stamp = '<svg class="ce-stp" viewBox="0 0 140 140" aria-hidden="true"><circle cx="70" cy="70" r="64" fill="none" stroke="#b8892f" stroke-width="2.5"/><circle cx="70" cy="70" r="56" fill="none" stroke="#b8892f" stroke-width="1"/><circle cx="70" cy="70" r="40" fill="none" stroke="#b8892f" stroke-width="1" stroke-dasharray="3 3"/><path d="M70 44l7 19 19 7-19 7-7 19-7-19-19-7 19-7z" fill="#e3c477" stroke="#b8892f"/></svg>';
  function certHTML(x, i, ym, oneBranch) {
    const day = new Date().toLocaleDateString('ar-SA-u-nu-latn-ca-gregory', { timeZone: 'Asia/Riyadh', day: 'numeric', month: 'long', year: 'numeric' });
    const where = oneBranch ? esc(branchName(x.branch_id)) : 'كسوة قماش بكل فروعها';
    return '<div class="cert"><div class="ce-fr"><div class="ce-pp">' + bg +
      '<div class="ce-in">' +
      '<div class="ce-hd"><div class="ce-org"><b>مؤسسة كسوة قماش التجارية</b><span>الإدارة العامة</span></div><img class="ce-logo" src="img/logo.png" alt=""><div class="ce-mdw">' + medal(i) + '<span class="ce-mdt"><b>' + (i + 1) + '</b><small>' + ORD[i] + '</small></span></div></div>' +
      '<div class="ce-t">شهادة شكر وتقدير</div>' +
      '<div class="ce-sub"><i></i><span>' + (i === 0 ? 'الأول في المبيعات' : ORD[i] + ' في المبيعات') + ' · ' + esc(monthName(ym)) + '</span><i></i></div>' +
      '<div class="ce-p">تتشرّف إدارة مؤسسة كسوة قماش التجارية بمنح هذه الشهادة للبائع المتميّز</div>' +
      '<div class="ce-nm">' + esc(x.name) + '</div>' +
      '<div class="ce-br">' + esc(branchName(x.branch_id)) + '</div>' +
      '<div class="ce-pr">' + PRAISE[Math.min(i, 2)](where) + '</div>' +
      '<div class="ce-st"><div><b>' + big(x.net) + '</b><span>صافي مبيعاته (ر.س)</span></div><div><b>' + x.invoices + '</b><span>فاتورة</span></div><div><b>' + big(x.invoices ? x.net / x.invoices : 0) + '</b><span>متوسط الفاتورة (ر.س)</span></div></div>' +
      '<div class="ce-sg"><div class="ce-sgn"><span class="ce-sgl">الشريك</span><b>ريان</b>' + swash + '<i></i></div><div class="ce-dt">' + stamp + '<span>حُررت في ' + esc(day) + '</span></div><div class="ce-sgn"><span class="ce-sgl">الشريك</span><b>سليمان</b>' + swash + '<i></i></div></div>' +
      '</div></div></div></div>';
  }
  K.certFor = (x, i, ym, one) => cert(x, i, ym, one);
  async function cert(x, i, ym, oneBranch) {
    if (!x) return;
    const name = (RANK[i] + ' ' + monthName(ym) + ' ' + x.name).replace(/[^\p{L}\p{N} _.-]/gu, '').replace(/\s+/g, ' ').trim();
    const d = modal('<div class="row between"><div><h2>' + RANK[i] + '</h2><span class="mute small">' + esc(x.name) + ' · ' + esc(monthName(ym)) + '</span></div><button class="btn sm ghost" data-close>إغلاق</button></div><div class="cpv" id="cpv"><p class="mute">جاري تجهيز الشهادة…</p></div><div class="row end" id="ca" hidden><button class="btn" id="cpr">' + icon('print') + 'طباعة</button><button class="btn" id="cpd">' + icon('down') + 'PDF</button><button class="btn pri" id="cim">' + icon('down') + 'صورة للنشر</button></div>', { wide: true, noFocus: true });
    let page;
    try { await Promise.all(['700 30px Readex', '500 40px Nastaliq', '400 40px Vibes', '400 20px Amiri', '700 20px Amiri'].map(f => document.fonts.load(f, 'شهادة شكر وتقدير 0123').catch(() => 0))); page = (await K.snap(certHTML(x, i, ym, oneBranch), 2))[0]; }
    catch (e) { $('#cpv', d.el).innerHTML = '<p class="bad">تعذر تجهيز الشهادة، جرّب مرة ثانية</p>'; return; }
    if (!d.el.isConnected) return;
    const url = page.cv.toDataURL('image/png'); $('#cpv', d.el).innerHTML = '<img src="' + url + '" alt="' + esc(RANK[i]) + '">'; $('#ca', d.el).hidden = false;
    $('#cim', d.el).onclick = () => page.cv.toBlob(b => { K.saveFile(new File([b], name + '.png', { type: 'image/png' })); toast('نزلت الشهادة كصورة'); }, 'image/png');
    $('#cpd', d.el).onclick = async () => { K.saveFile(await K.buildPDF([page], name)); toast('نزلت الشهادة PDF'); };
    $('#cpr', d.el).onclick = () => K.printHTML('<div class="rcp" style="padding:0;width:297mm"><img src="' + url + '" style="width:297mm;height:210mm;display:block" alt=""></div>', [297, 210]);
  }
})();
