// إدارة الفئات (مثل رواء): الفئات على اليمين بعددها، وأصناف الفئة المختارة على اليسار
// تضيف فئة، ترتبها بالسحب، تغير اسمها (يتغير لكل أصنافها)، وتنقل أصناف من فئة لفئة.
(function () {
  'use strict';
  const { $, $$, esc, money, App, Views, st, can, toast, modal, run, icon, swatch, render } = K;
  const ui = App.ui, PER = 25;
  const opts = () => (st().settings || {}).options || {};
  const gid = p => p.model_id || p.id;
  const title = p => p.model_name || p.name;

  // الفئات بترتيب المالك ثم الباقي، مع عدد الأصناف (كل موديل بألوانه = صنف واحد)
  function catList() {
    const n = new Map(), seen = new Map();
    st().products.forEach(p => { const c = p.category || 'بدون فئة'; if (!seen.has(c)) seen.set(c, new Set()); seen.get(c).add(gid(p)); });
    seen.forEach((v, k) => n.set(k, v.size));
    const own = (opts().cats || []).filter(Boolean), all = [...new Set(own.concat([...n.keys()].sort((a, b) => K.catRank(a) - K.catRank(b) || (n.get(b) - n.get(a)))))];
    return all.map(c => ({ c, n: n.get(c) || 0 }));
  }
  const saveOrder = names => run('save_settings', { options: Object.assign({}, opts(), { cats: names }) });

  function groupsOf(cat) {
    const m = new Map(); st().products.forEach(p => { if ((p.category || 'بدون فئة') !== cat) return; const k = gid(p); if (!m.has(k)) m.set(k, []); m.get(k).push(p); });
    const so = v => Math.min(...v.map(p => p.sort_order == null ? 1e9 : +p.sort_order));
    return [...m.values()].sort((a, b) => so(a) - so(b) || title(a[0]).localeCompare(title(b[0]), 'ar'));
  }

  // لون ثابت لكل فئة: حسب نوعها (قماش، أطقم، سجاد، هدايا، إكسسوار) وإذا تكرر النوع ناخذ لون ثاني
  const KIND = { fabric: '#3f6f94', set: '#2e7d62', rug: '#a0522d', gift: '#b8862b', acc: '#7b55a8' }, MORE = ['#b0476b', '#2f7f8f', '#6b6f2a', '#8a5a3c', '#4c5fa8'];
  function tones(L) { const used = new Set(), t = new Map(); L.forEach(x => { let c = KIND[K.catIcon(x.c)]; if (!c || used.has(c)) c = MORE.find(m => !used.has(m)) || '#5b6b78'; used.add(c); t.set(x.c, c); }); return t; }

  Views.cats = () => {
    if (!can('admin')) return K.head('إدارة الفئات', '') + '<div class="card"><p class="mute">هذي الصفحة للمالك.</p></div>';
    const L = catList(); if (!ui.cpC || !L.some(x => x.c === ui.cpC)) ui.cpC = (L[0] || {}).c;
    const T = tones(L), tot = L.reduce((a, x) => a + x.n, 0) || 1, mx = Math.max(1, ...L.map(x => x.n));
    const q = (ui.cpQ || '').trim(), list = q ? L.filter(x => x.c.includes(q)) : L;
    const cat = ui.cpC, G = cat ? groupsOf(cat) : [], s = (ui.cpS || '').trim().toLowerCase(), grid = ui.cpV !== 'l';
    const F = s ? G.filter(v => v.some(p => (p.name || '').toLowerCase().includes(s) || (p.sku || '').toLowerCase().includes(s) || (p.barcode || '').includes(s))) : G;
    const per = grid ? 24 : PER, pages = Math.max(1, Math.ceil(F.length / per)), pg = Math.min(ui.cpN || 0, pages - 1), rows = F.slice(pg * per, pg * per + per), sel = ui.cpSel || (ui.cpSel = new Set());
    const P = st().products, hid = P.filter(p => p.active === false).length;

    // فوق: لمحة سريعة + توزيع الأصناف على الفئات بالألوان
    const tile = (ic, n, l, cls) => '<div class="fzk' + (cls || '') + '"><span class="fzki">' + icon(ic) + '</span><b class="num">' + n + '</b><small>' + l + '</small></div>';
    const top = '<section class="fzs">' + tile('folder', L.length, 'فئة') + tile('stock', L.reduce((a, x) => a + x.n, 0), 'صنف') + tile('tag', P.length, 'لون ومقاس') + tile('eyeoff', hid, 'مخفي عن الكاشير', hid ? ' warn' : '') +
      '<div class="fzd"><div class="fzdh"><b>توزيع الأصناف</b><small>اضغط على أي لون يفتح فئته</small></div><div class="fzdb">' + L.filter(x => x.n).map(x => '<button data-pick="' + esc(x.c) + '" style="--t:' + T.get(x.c) + ';flex:' + x.n + '" title="' + esc(x.c) + ': ' + x.n + '"' + (x.c === cat ? ' class="on"' : '') + '></button>').join('') + '</div>' +
      '<div class="fzdl">' + L.filter(x => x.n).map(x => '<span style="--t:' + T.get(x.c) + '"><i></i>' + esc(x.c) + ' <b class="num">' + Math.round(x.n * 100 / tot) + '%</b></span>').join('') + '</div></div></section>';

    const left = '<aside class="fzl"><div class="fzlh"><h2>الفئات</h2><button class="btn pri sm" id="cpAdd">' + icon('plus') + 'فئة جديدة</button></div>' +
      '<label class="fzq">' + icon('search') + '<input id="cpQ" placeholder="ابحث عن فئة" value="' + esc(ui.cpQ || '') + '" autocomplete="off"></label>' +
      '<ol class="fzls" id="cpls">' + list.map((x, i) => '<li class="cpi fzc' + (x.c === cat ? ' on' : '') + '" data-c="' + esc(x.c) + '" data-i="' + i + '" style="--t:' + T.get(x.c) + '">' + (q ? '' : '<span class="cfh" title="اسحب للترتيب" aria-hidden="true"><i></i><i></i><i></i></span>') +
        '<button class="fzcb" data-pick="' + esc(x.c) + '"><span class="fzci">' + icon(K.catIcon(x.c)) + '</span><span class="fzct"><b>' + esc(x.c) + '</b><span class="fzcm"><i style="width:' + Math.max(4, x.n * 100 / mx) + '%"></i></span></span><span class="fzcn num">' + x.n + '</span></button></li>').join('') + '</ol>' +
      (list.length ? '' : '<p class="mute small">ما فيه فئة بهالاسم</p>') + '<p class="fzhint">' + icon('sort') + 'اسحب من النقاط لترتيب الفئات، والترتيب نفسه يطلع في الكاشير</p></aside>';

    const t = T.get(cat) || '#5b6b78', n = (L.find(x => x.c === cat) || {}).n || 0, vars = G.reduce((a, v) => a + v.length, 0), pr = G.flat().map(p => +p.price).filter(x => x > 0);
    const hero = '<header class="fzh" style="--t:' + t + '"><span class="fzhi">' + icon(K.catIcon(cat || '')) + '</span><div class="fzht"><h2>' + esc(cat || '') + '</h2><div class="fzhc"><span><b class="num">' + n + '</b> صنف</span><span><b class="num">' + vars + '</b> لون ومقاس</span>' + (pr.length ? '<span>السعر <b class="num">' + money(Math.min(...pr)) + '</b>' + (Math.max(...pr) > Math.min(...pr) ? ' إلى <b class="num">' + money(Math.max(...pr)) + '</b>' : '') + '</span>' : '') + '</div></div>' +
      (cat ? '<div class="fzha"><button class="btn sm" id="cpRen">' + icon('pen') + 'تغيير الاسم</button>' + (n ? '' : '<button class="btn sm red" id="cpDel">حذف الفئة</button>') + '</div>' : '') + '</header>';
    const bar = '<div class="fzb"><label class="fzq">' + icon('search') + '<input id="cpS" placeholder="ابحث في أصناف الفئة بالاسم أو الباركود" value="' + esc(ui.cpS || '') + '" autocomplete="off"></label>' +
      '<label class="fzall"><input type="checkbox" id="cpAll"' + (rows.length && rows.every(v => sel.has(gid(v[0]))) ? ' checked' : '') + '>تحديد الصفحة</label>' +
      '<div class="fzv" role="group" aria-label="طريقة العرض"><button data-view="g"' + (grid ? ' class="on" aria-pressed="true"' : '') + '>' + icon('grid') + 'بطاقات</button><button data-view="l"' + (grid ? '' : ' class="on" aria-pressed="true"') + '>' + icon('list') + 'قائمة</button></div></div>' +
      (sel.size ? '<div class="fzsel" style="--t:' + t + '"><b class="num">' + sel.size + '</b> صنف محدد<span class="sp"></span><button class="btn pri sm" id="cpBulk">' + icon('folder') + 'نقل إلى فئة</button><button class="btn sm ghost" id="cpClr">إلغاء التحديد</button></div>' : '');
    const dots = v => v.length > 1 ? '<span class="fzdots">' + v.slice(0, 7).map(x => '<i style="background:' + esc(x.color_hex || (K.hue(x) || [])[1] || '#ccc') + '"></i>').join('') + (v.length > 7 ? '<em class="num">+' + (v.length - 7) + '</em>' : '') + '</span>' : '';
    const card = v => { const p = v[0], img = v.find(x => x.image_url) || p, on = sel.has(gid(p)); return '<article class="fzp' + (on ? ' on' : '') + '"><label class="fzpk"><input type="checkbox" data-sel="' + esc(gid(p)) + '"' + (on ? ' checked' : '') + ' aria-label="تحديد ' + esc(title(p)) + '"></label>' + swatch(img, '', 'width:100%;height:auto;aspect-ratio:4/3;border-radius:14px') +
      '<div class="fzpb"><b>' + esc(title(p)) + '</b>' + dots(v) + '<div class="fzpf"><span class="fzpp num">' + money(p.price) + '</span>' + (p.active === false ? '<em class="fzoff">مخفي</em>' : '') + (v.length > 1 ? '<em class="fzvn">' + v.length + ' ألوان</em>' : '') + '<span class="sp"></span><button class="fzmv" data-mv="' + esc(gid(p)) + '" title="نقل إلى فئة ثانية">' + icon('folder') + 'نقل</button></div></div></article>'; };
    const line = v => { const p = v[0], img = v.find(x => x.image_url) || p, on = sel.has(gid(p)); return '<div class="fzr' + (on ? ' on' : '') + '"><input type="checkbox" data-sel="' + esc(gid(p)) + '"' + (on ? ' checked' : '') + ' aria-label="تحديد">' + swatch(img, '', 'width:44px;height:44px;border-radius:12px;flex:none') + '<span class="fzrn"><b>' + esc(title(p)) + '</b>' + dots(v) + '</span><span class="num mute fzrc">' + esc(p.barcode || p.sku || '—') + '</span>' + (p.active === false ? '<em class="fzoff">مخفي</em>' : '<span></span>') + '<span class="fzpp num">' + money(p.price) + '</span><button class="fzmv" data-mv="' + esc(gid(p)) + '">' + icon('folder') + 'نقل</button></div>'; };
    const body = rows.length ? (grid ? '<div class="fzg">' + rows.map(card).join('') + '</div>' : '<div class="fzrl">' + rows.map(line).join('') + '</div>')
      : '<div class="fzempty" style="--t:' + t + '"><span>' + icon(s ? 'search' : 'folder') + '</span><b>' + (s ? 'ما فيه صنف بهالبحث' : 'الفئة فاضية') + '</b><small>' + (s ? 'جرّب اسم ثاني أو الباركود' : 'افتح فئة ثانية وانقل منها أصناف لهنا') + '</small></div>';
    const pager = pages > 1 ? '<div class="fzpg"><span class="mute small">' + (pg * per + 1) + ' إلى ' + Math.min(F.length, pg * per + per) + ' من ' + F.length + '</span><span class="sp"></span><button class="btn sm" data-pg="' + (pg - 1) + '"' + (pg ? '' : ' disabled') + '>السابق</button><span class="num">' + (pg + 1) + ' / ' + pages + '</span><button class="btn sm" data-pg="' + (pg + 1) + '"' + (pg < pages - 1 ? '' : ' disabled') + '>التالي</button></div>' : '';
    return K.head('إدارة الفئات', 'رتّب الفئات بالسحب، والترتيب نفسه يطلع في الكاشير') + top + '<div class="fzw">' + left + '<section class="fzm" style="--t:' + t + '">' + hero + bar + body + pager + '</section></div>';
  };

  function moveDialog(ids) {
    const L = catList().map(x => x.c).filter(c => c !== ui.cpC);
    const d = modal('<h2>نقل ' + ids.length + ' صنف إلى فئة</h2><div class="cat-g">' + L.map(c => '<button data-c="' + esc(c) + '">' + esc(c) + '</button>').join('') + '</div><label class="f">أو فئة جديدة<span class="inline"><input id="nc" maxlength="60"><button class="btn" id="ncb">نقل</button></span></label><div class="row end"><button class="btn" data-close>إلغاء</button></div>', { noFocus: true });
    const go = async c => { c = (c || '').trim(); if (!c) return; try { const n = await run('bulk_products', ids, 'category', c, 0); if (!(opts().cats || []).includes(c) && (opts().cats || []).length) await saveOrder(catList().map(x => x.c).concat(c)); ui.cpSel = null; d.close(); toast('انتقلت إلى ' + c + ' (' + n + ')'); App.keepScroll = true; render(); } catch (e) { /* الرسالة طلعت */ } };
    $$('[data-c]', d.el).forEach(b => b.onclick = () => go(b.dataset.c)); $('#ncb', d.el).onclick = () => go($('#nc', d.el).value);
  }
  function nameDialog(t, v, ok) {
    const d = modal('<h2>' + t + '</h2><label class="f">اسم الفئة<input id="cfN" maxlength="60" value="' + esc(v || '') + '"></label><div class="row end"><button class="btn" data-close>إلغاء</button><button class="btn pri" id="cfOk">حفظ</button></div>');
    const i = $('#cfN', d.el); i.focus(); i.select();
    const go = async () => { const x = i.value.trim(); if (!x) return toast('اكتب اسم الفئة', true); if (x !== v && catList().some(c => c.c === x)) return toast('الفئة موجودة', true); $('#cfOk', d.el).disabled = true; try { await ok(x); d.close(); } catch (e) { $('#cfOk', d.el).disabled = false; } };
    $('#cfOk', d.el).onclick = go; i.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); go(); } };
  }

  Views.cats_bind = m => {
    if (!can('admin')) return;
    const L = () => catList().map(x => x.c), keep = () => { App.keepScroll = true; render(); };
    const q = $('#cpQ', m); if (q) q.oninput = () => { ui.cpQ = q.value; keep(); setTimeout(() => { const e = $('#cpQ'); if (e) { e.focus(); e.setSelectionRange(e.value.length, e.value.length); } }); };
    const sI = $('#cpS', m); if (sI) sI.oninput = () => { ui.cpS = sI.value; ui.cpN = 0; keep(); setTimeout(() => { const e = $('#cpS'); if (e) { e.focus(); e.setSelectionRange(e.value.length, e.value.length); } }); };
    $$('[data-pick]', m).forEach(b => b.onclick = () => { ui.cpC = b.dataset.pick; ui.cpS = ''; ui.cpN = 0; ui.cpSel = null; keep(); });
    $$('[data-pg]', m).forEach(b => b.onclick = () => { ui.cpN = +b.dataset.pg; keep(); });
    $$('[data-view]', m).forEach(b => b.onclick = () => { ui.cpV = b.dataset.view; ui.cpN = 0; keep(); });
    $('#cpAdd', m).onclick = () => nameDialog('فئة جديدة', '', async x => { await saveOrder(L().concat(x)); ui.cpC = x; toast('انضافت الفئة'); keep(); });
    const ren = $('#cpRen', m); if (ren) ren.onclick = () => { const o = ui.cpC; nameDialog('تغيير اسم الفئة', o, async x => { if (x === o) return; await run('rename_category', o, x); await saveOrder(L().map(c => c === o ? x : c).filter((c, i, a) => a.indexOf(c) === i)); ui.cpC = x; toast('تغير الاسم لكل أصنافها'); keep(); }); };
    const del = $('#cpDel', m); if (del) del.onclick = async () => { const o = ui.cpC; try { await saveOrder(L().filter(c => c !== o)); ui.cpC = null; toast('انحذفت الفئة'); keep(); } catch (e) { /* */ } };
    const sel = ui.cpSel || (ui.cpSel = new Set());
    $$('[data-sel]', m).forEach(c => c.onchange = () => { c.checked ? sel.add(c.dataset.sel) : sel.delete(c.dataset.sel); keep(); });
    const all = $('#cpAll', m); if (all) all.onchange = () => { $$('[data-sel]', m).forEach(c => all.checked ? sel.add(c.dataset.sel) : sel.delete(c.dataset.sel)); keep(); };
    const idsOf = keys => st().products.filter(p => keys.has(gid(p))).map(p => p.id);
    $$('[data-mv]', m).forEach(b => b.onclick = () => moveDialog(idsOf(new Set([b.dataset.mv]))));
    const bk = $('#cpBulk', m); if (bk) bk.onclick = () => moveDialog(idsOf(sel));
    const cl = $('#cpClr', m); if (cl) cl.onclick = () => { ui.cpSel = null; keep(); };
    // ترتيب الفئات بالسحب، ويتحفظ على طول
    const box = $('#cpls', m);
    $$('.cfh', box).forEach(h => h.onpointerdown = e => {
      e.preventDefault(); const li = h.closest('.cpi'), items = $$('.cpi', box), from = items.indexOf(li), y0 = e.clientY; let to = from;
      li.classList.add('drag');
      const mv = ev => { const dy = ev.clientY - y0; li.style.transform = 'translateY(' + dy + 'px)'; const r0 = li.getBoundingClientRect(), mid = r0.top + r0.height / 2; to = items.filter(x => x !== li).findIndex(x => { const r = x.getBoundingClientRect(); return mid < r.top + r.height / 2; }); if (to < 0) to = items.length - 1; items.forEach((x, j) => x.classList.toggle('gap', x !== li && items.filter(z => z !== li).indexOf(x) === to)); };
      const up = async () => { document.removeEventListener('pointermove', mv); document.removeEventListener('pointerup', up); document.removeEventListener('pointercancel', up); const names = items.map(x => x.dataset.c); const [c] = names.splice(from, 1); names.splice(to, 0, c); li.style.transform = ''; if (to === from) return keep(); try { await saveOrder(names); toast('انحفظ ترتيب الفئات'); } catch (e) { /* */ } keep(); };
      document.addEventListener('pointermove', mv); document.addEventListener('pointerup', up); document.addEventListener('pointercancel', up);
    });
  };
})();
