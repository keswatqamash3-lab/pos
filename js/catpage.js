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

  Views.cats = () => {
    if (!can('admin')) return K.head('إدارة الفئات', '') + '<div class="card"><p class="mute">هذي الصفحة للمالك.</p></div>';
    const L = catList(); if (!ui.cpC || !L.some(x => x.c === ui.cpC)) ui.cpC = (L[0] || {}).c;
    const q = (ui.cpQ || '').trim(), list = q ? L.filter(x => x.c.includes(q)) : L;
    const cat = ui.cpC, G = cat ? groupsOf(cat) : [], s = (ui.cpS || '').trim().toLowerCase();
    const F = s ? G.filter(v => v.some(p => (p.name || '').toLowerCase().includes(s) || (p.sku || '').toLowerCase().includes(s) || (p.barcode || '').includes(s))) : G;
    const pages = Math.max(1, Math.ceil(F.length / PER)), pg = Math.min(ui.cpN || 0, pages - 1), rows = F.slice(pg * PER, pg * PER + PER), sel = ui.cpSel || (ui.cpSel = new Set());
    const left = '<aside class="card cpl"><label class="cpq">' + icon('search') + '<input id="cpQ" placeholder="ابحث عن الفئات" value="' + esc(ui.cpQ || '') + '" autocomplete="off"></label>' +
      '<div class="cph"><h2>الفئات</h2><button class="lnk" id="cpAdd">' + icon('plus') + 'إضافة</button></div>' +
      '<ol class="cpls" id="cpls">' + list.map((x, i) => '<li class="cpi' + (x.c === cat ? ' on' : '') + '" data-c="' + esc(x.c) + '" data-i="' + i + '">' + (q ? '' : '<span class="cfh" title="اسحب للترتيب" aria-hidden="true"><i></i><i></i><i></i></span>') + '<button class="cpn" data-pick="' + esc(x.c) + '">' + icon('folder') + '<span>' + esc(x.c) + '</span></button><span class="cpc num">' + x.n + '</span></li>').join('') + '</ol>' +
      (list.length ? '' : '<p class="mute small">ما فيه فئة بهالاسم</p>') + '</aside>';
    const tb = '<div class="cpt" role="table"><div class="cpr cphd" role="row"><span><input type="checkbox" id="cpAll" aria-label="تحديد الكل"' + (rows.length && rows.every(v => sel.has(gid(v[0]))) ? ' checked' : '') + '></span><span>المنتج</span><span>الرمز</span><span>السعر</span><span>الإجراء</span></div>' +
      rows.map(v => { const p = v[0], img = v.find(x => x.image_url); return '<div class="cpr" role="row"><span><input type="checkbox" data-sel="' + esc(gid(p)) + '"' + (sel.has(gid(p)) ? ' checked' : '') + ' aria-label="تحديد"></span><span class="cpp">' + (img ? swatch(img, '', 'width:38px;height:38px;border-radius:9px;flex:none') : '<i class="cdot big' + (p.color_hex ? '' : ' none') + '"' + (p.color_hex ? ' style="background:' + esc(p.color_hex) + '"' : '') + '></i>') + '<b>' + esc(title(p)) + '</b>' + (v.length > 1 ? '<em class="cpv">' + v.length + ' ألوان</em>' : '') + (p.active === false ? '<em class="cpv off">مخفي</em>' : '') + '</span><span class="num mute">' + esc(p.barcode || p.sku || '—') + '</span><span class="num">' + money(p.price) + '</span><span><button class="lnk" data-mv="' + esc(gid(p)) + '">نقل</button></span></div>'; }).join('') +
      (rows.length ? '' : '<p class="mute" style="padding:18px">' + (s ? 'ما فيه صنف بهالبحث' : 'الفئة فاضية. انقل لها أصناف من فئة ثانية.') + '</p>') + '</div>';
    const pager = pages > 1 ? '<div class="cppg"><span class="mute small">عرض ' + (pg * PER + 1) + ' إلى ' + Math.min(F.length, pg * PER + PER) + ' من ' + F.length + '</span><span class="sp"></span><button class="btn sm" data-pg="' + (pg - 1) + '"' + (pg ? '' : ' disabled') + '>السابق</button><span class="num">' + (pg + 1) + ' / ' + pages + '</span><button class="btn sm" data-pg="' + (pg + 1) + '"' + (pg < pages - 1 ? '' : ' disabled') + '>التالي</button></div>' : '';
    const n = (L.find(x => x.c === cat) || {}).n || 0;
    const right = '<section class="card cpm"><div class="cpmh"><h2>' + esc(cat || '') + '</h2><span class="cpbd num">' + n + ' منتج</span><span class="sp"></span>' + (cat ? '<button class="btn sm" id="cpRen">' + icon('pen') + 'تغيير الاسم</button>' + (n ? '' : '<button class="btn sm red" id="cpDel">حذف الفئة</button>') : '') + '</div>' +
      '<div class="cpbar"><label class="cpq">' + icon('search') + '<input id="cpS" placeholder="البحث عن المنتجات بالاسم أو الرمز" value="' + esc(ui.cpS || '') + '" autocomplete="off"></label>' + (sel.size ? '<span class="cpsel">' + sel.size + ' محدد</span><button class="btn pri sm" id="cpBulk">نقل المحدد إلى فئة</button><button class="btn sm ghost" id="cpClr">إلغاء التحديد</button>' : '') + '</div>' + tb + pager + '</section>';
    return K.head('إدارة الفئات', 'رتّب الفئات بالسحب، والترتيب نفسه يطلع في الكاشير') + '<div class="cpg">' + left + right + '</div>';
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
