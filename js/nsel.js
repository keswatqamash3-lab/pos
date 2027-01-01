// قوائم الاختيار: بدل القائمة السوداء حقت الجهاز، لوحة أنيقة بنفس ألوان البرنامج.
// تشتغل على أي <select> في الصفحة لحالها؛ القائمة الأصلية تبقى مخفية وتتحدث، فكل الأكواد اللي تسمع لـ change تشتغل مثل ما هي.
// لاستثناء قائمة: data-native
(function () {
  if (window.__nsel) return; window.__nsel = true;
  const CHEV = '<svg class="nsc" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';
  const TICK = '<svg class="nst" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const GRID = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>';
  const hue = k => { let h = 0; for (const c of String(k)) h = (h * 31 + c.charCodeAt(0)) % 360; return h; };
  let open = null; // { sel, btn, pop }  (btn هي القائمة نفسها: تبقى مكانها وبتصميمها، بس الضغط عليها يفتح لوحتنا)
  function enhance(sel) {
    if (sel.__ns || sel.multiple || sel.hasAttribute('data-native') || +sel.size > 1) return;
    sel.__ns = true; sel.classList.add('nsx');
    sel.addEventListener('keydown', e => { if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key) && !e.altKey) { e.preventDefault(); show(sel); } });
    sel.addEventListener('mousedown', e => { e.preventDefault(); });
  }
  // القائمة ما تستقبل الضغط (pointer-events:none عشان ما تفتح قائمة الجهاز)، فنلقط الضغطة من اللي تحتها ونشوف هل هي فوق قائمة
  function hit(e) {
    const x = e.clientX, y = e.clientY; let n = e.target; const top = n.closest ? n.closest('.modal') : null; // نافذة فوق نافذة: ما نلقط قائمة من النافذة اللي تحت
    for (let d = 0; n && d < 6; d++, n = n.parentElement) {
      if (!n.querySelectorAll) continue;
      for (const s of n.querySelectorAll('select.nsx')) { if (s.disabled || s.closest('.modal') !== top) continue; const r = s.getBoundingClientRect(); if (r.width && x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) return s; }
    }
    return null;
  }
  document.addEventListener('pointerdown', e => {
    if (open && open.pop.contains(e.target)) return;
    const s = hit(e); if (!s) { if (open) close(); return; }
    e.preventDefault(); e.stopPropagation(); if (open && open.sel === s) return close(); s.focus({ preventScroll: true }); show(s);
  }, true);
  document.addEventListener('click', e => { if (hit(e)) { e.preventDefault(); e.stopPropagation(); } }, true);
  function close(focus) {
    if (!open) return; const { btn, pop } = open; open = null; btn.classList.remove('on');
    pop.classList.add('out'); setTimeout(() => pop.remove(), 120); if (focus) btn.focus();
  }
  function place(btn, pop) {
    if (innerWidth <= 700) { pop.classList.add('sheet'); return; }
    const r = btn.getBoundingClientRect(), vh = innerHeight, vw = innerWidth, gap = 6;
    pop.style.minWidth = Math.max(r.width, 260) + 'px'; pop.style.maxWidth = Math.min(440, vw - 16) + 'px';
    const h = Math.min(pop.scrollHeight, 420), below = vh - r.bottom - gap - 8, up = below < Math.min(h, 220) && r.top > below;
    pop.style.maxHeight = Math.max(160, Math.min(420, up ? r.top - gap - 8 : below)) + 'px';
    pop.style.top = up ? '' : (r.bottom + gap) + 'px'; pop.style.bottom = up ? (vh - r.top + gap) + 'px' : '';
    const w = pop.offsetWidth, rtl = getComputedStyle(btn).direction === 'rtl';
    let x = rtl ? r.right - w : r.left; x = Math.max(8, Math.min(x, vw - w - 8)); pop.style.left = x + 'px';
    pop.style.transformOrigin = (up ? 'bottom ' : 'top ') + (rtl ? 'right' : 'left');
  }
  function show(sel) {
    close(); const btn = sel; if (sel.disabled) return;
    const pop = document.createElement('div'); pop.className = 'nspop'; pop.setAttribute('role', 'listbox'); pop.dir = getComputedStyle(btn).direction;
    let h = '', i = 0;
    for (const n of sel.children) {
      if (n.tagName === 'OPTGROUP') { h += '<div class="nsg">' + esc(n.label) + '</div>'; for (const o of n.children) h += opt(o, i++); }
      else if (n.tagName === 'OPTION') h += opt(n, i++);
    }
    // كل خيار بطاقة: «الكل» بطاقة بارزة، وباقي الخيارات بدائرة ملونة بأول حرف (أو شعار طريقة الدفع)
    function opt(o, k) { const on = o.selected, t = String(o.textContent || '').trim(), logo = window.K && K.payLogo && o.value && !sel.hasAttribute('data-nologo') ? K.payLogo(o.value, 'sm') : '', all = !o.value || /^(كل|الكل|جميع)\b/.test(t);
      const ic = o.dataset.ic && window.NSEL_IC && NSEL_IC[o.dataset.ic], rich = ic || o.dataset.v != null;
      const lead = ic ? '<span class="nsic nsic2"' + (o.dataset.h ? ' style="--sh:' + (+o.dataset.h || 0) + '"' : '') + '>' + ic + '</span>' : logo || (all ? '<span class="nsic">' + GRID + '</span>' : '<span class="nsav" style="--h:' + hue(o.value || t) + '">' + esc(t.replace(/^(فرع|طقم|سجادة|جلال)\s+/, '').replace(/^ال(?=\S{2})/, '').charAt(0) || '•') + '</span>');
      // خيار فيه أيقونة أو رقم: سطرين (الاسم فوق والتفاصيل تحت) وشريط صغير بحجم الرقم
      let body = '<span>' + esc(t) + '</span>';
      if (rich) { const j = t.indexOf(' · '), a = j < 0 ? t : t.slice(0, j), b = j < 0 ? '' : t.slice(j + 3), mx = Math.max(1, ...[...sel.options].map(x => +x.dataset.v || 0));
        body = '<span class="nsr"><b>' + esc(a) + '</b>' + (b ? '<small>' + esc(b) + '</small>' : '') + (o.dataset.v != null ? '<em class="nsbar"' + (o.dataset.h ? ' style="--sh:' + (+o.dataset.h || 0) + '"' : '') + '><i style="width:' + Math.round((+o.dataset.v || 0) / mx * 100) + '%"></i></em>' : '') + '</span>'; }
      return o.hidden ? '' : '<button type="button" role="option" class="nso' + (on ? ' on' : '') + (rich ? ' rich' : '') + (all && k === 0 && !rich ? ' hero' : '') + '" aria-selected="' + on + '" data-i="' + k + '" style="--i:' + Math.min(k, 14) + '"' + (o.disabled ? ' disabled' : '') + '>' + lead + body + TICK + '</button>'; }
    const lb = sel.getAttribute('aria-label') || (sel.id && (document.querySelector('label[for="' + sel.id + '"]') || {}).textContent) || (sel.closest('label') && (sel.closest('label').querySelector('span,b,small') || {}).textContent) || '';
    pop.innerHTML = (lb && lb.trim().length < 40 ? '<div class="nsh">' + esc(lb.trim()) + '</div>' : '') + (h || '<div class="nsg">ما فيه خيارات</div>');
    (btn.closest('dialog') || document.body).appendChild(pop); place(btn, pop);
    open = { sel, btn, pop }; btn.classList.add('on');
    const cur = pop.querySelector('.nso.on') || pop.querySelector('.nso:not([disabled])'); if (cur) { cur.focus({ preventScroll: true }); cur.scrollIntoView({ block: 'nearest' }); }
    pop.addEventListener('click', e => { const o = e.target.closest('.nso'); if (!o || o.disabled) return; const all = [...sel.querySelectorAll('option')], v = all[+o.dataset.i]; close(true); if (v && !v.selected) { v.selected = true; sel.dispatchEvent(new Event('input', { bubbles: true })); sel.dispatchEvent(new Event('change', { bubbles: true })); } });
    pop.addEventListener('keydown', e => {
      const l = [...pop.querySelectorAll('.nso:not([disabled])')], k = l.indexOf(document.activeElement);
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(true); }
      else if (e.key === 'ArrowDown') { e.preventDefault(); (l[k + 1] || l[0]).focus(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); (l[k - 1] || l[l.length - 1]).focus(); }
      else if (e.key === 'Home') { e.preventDefault(); l[0].focus(); } else if (e.key === 'End') { e.preventDefault(); l[l.length - 1].focus(); }
      else if (e.key === 'Tab') close();
    });
  }
  addEventListener('resize', () => close());
  document.addEventListener('scroll', e => { if (open && !open.pop.contains(e.target)) close(); }, true);
  const scan = root => { if (root.tagName === 'SELECT') enhance(root); else if (root.querySelectorAll) root.querySelectorAll('select').forEach(enhance); };
  new MutationObserver(ms => { for (const m of ms) for (const n of m.addedNodes) if (n.nodeType === 1) scan(n); }).observe(document.documentElement, { childList: true, subtree: true });
  const go = () => scan(document.body); document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', go) : go();
})();

// شعارات طرق الدفع: تنقص الحواف البيضاء والشفافة عشان الشعار يملأ خانته ويبان كبير وواضح
(function () {
  const done = new Map();
  function tight(src) {
    if (done.has(src)) return done.get(src);
    const pr = new Promise(ok => {
      const i = new Image(); if (!/^data:|^img\//.test(src)) i.crossOrigin = 'anonymous';
      i.onload = () => { try {
        const W = i.naturalWidth, H = i.naturalHeight, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); g.drawImage(i, 0, 0);
        const d = g.getImageData(0, 0, W, H).data; let x0 = W, y0 = H, x1 = -1, y1 = -1;
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const k = (y * W + x) * 4; if (d[k + 3] > 24 && (d[k] < 236 || d[k + 1] < 236 || d[k + 2] < 236)) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } }
        if (x1 < 0) return ok(src); const w = x1 - x0 + 1, h = y1 - y0 + 1, p = Math.round(Math.max(w, h) * 0.04), o = document.createElement('canvas'); o.width = w + 2 * p; o.height = h + 2 * p;
        o.getContext('2d').drawImage(c, x0, y0, w, h, p, p, w, h); ok(o.toDataURL('image/png'));
      } catch (e) { ok(src); } };
      i.onerror = () => ok(src); i.src = src;
    });
    done.set(src, pr); return pr;
  }
  function fit(img) { const s = img.getAttribute('src'); if (!s || img.__fit === s) return; img.__fit = s; tight(s).then(u => { if (u !== s && img.getAttribute('src') === s) { img.__fit = u; img.src = u; } }); }
  const scan = r => (r.querySelectorAll ? r.querySelectorAll('img[data-fit]') : []).forEach(fit);
  new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(n => { if (n.nodeType === 1) { if (n.matches && n.matches('img[data-fit]')) fit(n); scan(n); } }))).observe(document.documentElement, { childList: true, subtree: true });
})();

// شريط الفترات (اليوم، أمس، 7 أيام…): إضاءة تنزلق من الفترة القديمة للجديدة
(function () {
  const last = {};
  function glide(box) {
    if (!box || !box.offsetParent) return; let g = box.querySelector(':scope > .pkglide'); const on = box.querySelector(':scope > .chip.on');
    if (!g) { g = document.createElement('i'); g.className = 'pkglide'; g.setAttribute('aria-hidden', 'true'); box.prepend(g); box.classList.add('pkg'); }
    if (!on) { g.style.opacity = 0; return; }
    const k = (location.hash || '#') + '|' + (box.closest('[data-pk-key]') ? box.closest('[data-pk-key]').dataset.pkKey : ''), nw = { x: on.offsetLeft, y: on.offsetTop, w: on.offsetWidth, h: on.offsetHeight }, ls = last[k];
    const put = (p, an) => { g.style.transition = an ? '' : 'none'; g.style.transform = 'translate(' + p.x + 'px,' + p.y + 'px)'; g.style.width = p.w + 'px'; g.style.height = p.h + 'px'; g.style.opacity = 1; };
    if (ls && (ls.x !== nw.x || ls.y !== nw.y)) { put(ls); requestAnimationFrame(() => requestAnimationFrame(() => put(nw, 1))); } else put(nw); last[k] = nw;
  }
  const scan = r => { if (!r.querySelectorAll) return; (r.matches && r.matches('.chips.pkr') ? [r] : []).concat([...r.querySelectorAll('.chips.pkr')]).forEach(b => requestAnimationFrame(() => glide(b))); };
  new MutationObserver(ms => { for (const m of ms) for (const n of m.addedNodes) if (n.nodeType === 1) scan(n); }).observe(document.documentElement, { childList: true, subtree: true });
  addEventListener('resize', () => document.querySelectorAll('.chips.pkr').forEach(b => { const k = (location.hash || '#') + '|'; delete last[k]; glide(b); }));
})();
