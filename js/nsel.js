// قوائم الاختيار: بدل القائمة السوداء حقت الجهاز، لوحة أنيقة بنفس ألوان البرنامج.
// تشتغل على أي <select> في الصفحة لحالها؛ القائمة الأصلية تبقى مخفية وتتحدث، فكل الأكواد اللي تسمع لـ change تشتغل مثل ما هي.
// لاستثناء قائمة: data-native
(function () {
  if (window.__nsel) return; window.__nsel = true;
  const CHEV = '<svg class="nsc" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';
  const TICK = '<svg class="nst" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  let open = null; // { sel, btn, pop }  (btn هي القائمة نفسها: تبقى مكانها وبتصميمها، بس الضغط عليها يفتح لوحتنا)
  function enhance(sel) {
    if (sel.__ns || sel.multiple || sel.hasAttribute('data-native') || +sel.size > 1) return;
    sel.__ns = true; sel.classList.add('nsx');
    sel.addEventListener('keydown', e => { if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key) && !e.altKey) { e.preventDefault(); show(sel); } });
    sel.addEventListener('mousedown', e => { e.preventDefault(); });
  }
  // القائمة ما تستقبل الضغط (pointer-events:none عشان ما تفتح قائمة الجهاز)، فنلقط الضغطة من اللي تحتها ونشوف هل هي فوق قائمة
  function hit(e) {
    const x = e.clientX, y = e.clientY; let n = e.target;
    for (let d = 0; n && d < 6; d++, n = n.parentElement) {
      if (!n.querySelectorAll) continue;
      for (const s of n.querySelectorAll('select.nsx')) { if (s.disabled) continue; const r = s.getBoundingClientRect(); if (r.width && x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) return s; }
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
    const r = btn.getBoundingClientRect(), vh = innerHeight, vw = innerWidth, gap = 6;
    pop.style.minWidth = Math.max(r.width, 200) + 'px'; pop.style.maxWidth = Math.min(420, vw - 16) + 'px';
    const h = Math.min(pop.scrollHeight, 360), below = vh - r.bottom - gap - 8, up = below < Math.min(h, 220) && r.top > below;
    pop.style.maxHeight = Math.max(160, Math.min(360, up ? r.top - gap - 8 : below)) + 'px';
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
    function opt(o, k) { const on = o.selected; return o.hidden ? '' : '<button type="button" role="option" class="nso' + (on ? ' on' : '') + '" aria-selected="' + on + '" data-i="' + k + '"' + (o.disabled ? ' disabled' : '') + '><span>' + esc(o.textContent) + '</span>' + (on ? TICK : '') + '</button>'; }
    pop.innerHTML = h || '<div class="nsg">ما فيه خيارات</div>';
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
