// حركات فاخرة عامة: زر التحميل (دائرة تمتلي ونسبة وعلامة صح)، وعجلة الأرقام (الرقم يدور مثل البكرة)
(function () {
  'use strict';
  const calm = window.matchMedia ? window.matchMedia('(prefers-reduced-motion:reduce)') : { matches: false };
  const DL = /تحميل|تنزيل|نزّل|نزل\b|PDF|Excel|إكسل|CSV|تصدير/i;
  const ARW = '<svg class="fxa" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v12M6.5 11.5 12 17l5.5-5.5"/></svg>';
  const OK = '<svg class="fxk" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12.5l4 4 8-9"/></svg>';
  const RING = '<svg class="fxr" viewBox="0 0 36 36" aria-hidden="true"><circle cx="18" cy="18" r="15.5" class="t"/><circle cx="18" cy="18" r="15.5" class="p" pathLength="100"/></svg>';
  let last = null; const live = [];
  const pend = () => { for (let i = live.length - 1; i >= 0; i--) if (!live[i].done && !live[i].gone) return live[i]; return null; };

  // ---------- زر التحميل ----------
  function start(btn) {
    if (!btn || !btn.isConnected || btn._fx) return btn && btn._fx;
    const r = btn.getBoundingClientRect(); if (r.width < 24 || r.height < 20) return null;
    const mini = r.width < 118, o = document.createElement('span');
    o.className = 'fxdl' + (mini ? ' mini' : ''); o.setAttribute('aria-hidden', 'true');
    o.innerHTML = '<span class="fxc">' + RING + ARW + OK + '</span>' + (mini ? '' : '<span class="fxt"><b>جاري التحميل</b><small class="num">0%</small></span>');
    const cs = getComputedStyle(btn); btn._fxPos = btn.style.position; if (cs.position === 'static') btn.style.position = 'relative';
    btn.classList.add('fxon'); btn.append(o); btn.setAttribute('aria-busy', 'true');
    const s = { btn, o, p: 0, done: false, t0: performance.now(), raf: 0 };
    const P = o.querySelector('.p'), N = o.querySelector('small');
    const tick = () => { if (!s.done) s.p += (92 - s.p) * 0.035; P.style.strokeDashoffset = 100 - s.p; if (N) N.textContent = Math.round(s.p) + '%'; if (s.p < 99.6) s.raf = requestAnimationFrame(tick); };
    s.paint = tick; s.raf = requestAnimationFrame(tick);
    s.kill = setTimeout(() => end(s, false), 25000);
    btn._fx = s; live.push(s); return s;
  }
  function finish(s) {
    if (!s || s.done) return; s.done = true; clearTimeout(s.kill); cancelAnimationFrame(s.raf);
    const P = s.o.querySelector('.p'), N = s.o.querySelector('small'), B = s.o.querySelector('b'), from = s.p, t0 = performance.now();
    const go = t => { const k = Math.min(1, (t - t0) / 380), e = 1 - Math.pow(1 - k, 3); s.p = from + (100 - from) * e; P.style.strokeDashoffset = 100 - s.p; if (N) N.textContent = Math.round(s.p) + '%'; if (k < 1) requestAnimationFrame(go); else { s.o.classList.add('ok'); if (B) B.textContent = 'تم التحميل'; setTimeout(() => end(s, true), 1300); } };
    requestAnimationFrame(go);
  }
  function end(s, ok) {
    if (!s || s.gone) return; s.gone = true; clearTimeout(s.kill); cancelAnimationFrame(s.raf); const j = live.indexOf(s); if (j >= 0) live.splice(j, 1);
    s.o.classList.add('out'); setTimeout(() => { s.o.remove(); s.btn.classList.remove('fxon'); s.btn.removeAttribute('aria-busy'); s.btn.style.position = s.btn._fxPos || ''; s.btn._fx = null; }, ok ? 260 : 160);
  }
  // يبدأ من الزر اللي انضغط، ويكتمل أول ما ينزل الملف فعلاً
  const label = b => (b.textContent + ' ' + (b.title || '') + ' ' + (b.getAttribute('aria-label') || '')).replace(/\s+/g, ' ');
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('button,a.btn,[role=button]'); if (!b || b.closest('.fxdl') || b.closest('#nav')) return;
    last = { b, t: Date.now(), m: document.querySelectorAll('.modal').length };
    if (calm.matches || b.disabled || b.dataset.nodl != null || !(b.dataset.dl != null || DL.test(label(b)))) return;
    const s = start(b); if (!s) return;
    // لو الزر فتح نافذة اختيار بدل التحميل، الحركة تنلغي
    setTimeout(() => { if (!s.done && document.querySelectorAll('.modal').length > last.m) end(s, false); }, 450);
  }, true);
  function fired() {
    const c = pend(); if (c) return finish(c);
    if (!calm.matches && last && Date.now() - last.t < 20000 && last.b.isConnected && !last.b.closest('.modal.out')) { const s = start(last.b); if (s) { s.p = 60; finish(s); } }
  }
  const A = HTMLAnchorElement.prototype, ac = A.click;
  A.click = function () { try { if (this.hasAttribute('download') || /^blob:|^data:/.test(this.href || '')) fired(); } catch (e) { /* */ } return ac.apply(this, arguments); };
  window.KFx = { dlStart: b => start(b), dlDone: fired, dlCancel: () => { const c = pend(); if (c) end(c, false); } };

  // ---------- عجلة الأرقام ----------
  // الرقم القديم يدور ويطلع، والجديد يجي من تحت (أو فوق إذا نقص)، والأرقام اللي جنبه تبان خفيفة مثل البكرة
  function drum(el, from, to) {
    if (calm.matches || !el || !el.isConnected || from === to) return;
    const host = el.parentElement, r = el.getBoundingClientRect(), hr = host.getBoundingClientRect(); if (!r.width) return;
    const up = +to > +from, f = +from, t = +to, whole = Number.isInteger(f) && Number.isInteger(t) && Math.abs(t - f) <= 12;
    const seq = whole ? Array.from({ length: Math.abs(t - f) + 1 }, (_, i) => f + (up ? i : -i)) : [f, t];
    const fmt = v => String(Math.round(v * 100) / 100);
    const d = document.createElement('span'); d.className = 'fxdrum'; d.setAttribute('aria-hidden', 'true');
    const H = r.height, top = r.top - hr.top; d.style.cssText = 'left:' + (r.left - hr.left) + 'px;top:' + top + 'px;width:' + r.width + 'px;height:' + H + 'px;font:' + getComputedStyle(el).font + ';color:' + getComputedStyle(el).color;
    const list = [seq[0] + (up ? -1 : 1)].concat(seq, [seq[seq.length - 1] + (up ? 1 : -1)]).filter(v => v >= 0);
    const strip = document.createElement('span'); strip.className = 'fxds'; strip.innerHTML = (up ? list : list.slice().reverse()).map(v => '<i class="num">' + fmt(v) + '</i>').join('');
    d.append(strip); if (getComputedStyle(host).position === 'static') host.style.position = 'relative'; host.append(d); el.classList.add('fxhide');
    const idx = v => (up ? list : list.slice().reverse()).indexOf(v), a = idx(seq[0]), b = idx(seq[seq.length - 1]), step = r.height * 0.7;
    const y = i => (H - step) / 2 - i * step, ms = Math.min(620, 300 + seq.length * 45);
    strip.style.setProperty('--h', step + 'px');
    const an = strip.animate([{ transform: 'translateY(' + y(a) + 'px)' }, { transform: 'translateY(' + y(b) + 'px)' }], { duration: ms, easing: 'cubic-bezier(.22,1.25,.36,1)', fill: 'forwards' });
    strip.querySelectorAll('i').forEach((x, i) => { if (i === b) x.animate([{ opacity: .35, transform: 'scale(.86)' }, { opacity: 1, transform: 'scale(1)' }], { duration: ms, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'forwards' }); });
    an.onfinish = () => setTimeout(() => { d.classList.add('out'); el.classList.remove('fxhide'); setTimeout(() => d.remove(), 180); }, 160);
  }
  window.KFx.drum = drum;

  // ---------- حركة الحذف: ورقة تطيح في السلة، الغطا ينقفل، وتصير علامة صح ----------
  const BIN = '<svg class="tbin" viewBox="0 0 40 40" aria-hidden="true">' +
    '<g class="tbs"><rect x="14" y="3" width="12" height="15" rx="2.2"/><path d="M17 8h6M17 11.5h6M17 15h3.5"/></g>' +
    '<g class="tbl"><path d="M10 14.5h20"/><path d="M17 14.5v-2a1.5 1.5 0 0 1 1.5-1.5h3a1.5 1.5 0 0 1 1.5 1.5v2"/></g>' +
    '<path class="tbb" d="M12.5 17.5l1.6 15.2a2.5 2.5 0 0 0 2.5 2.3h6.8a2.5 2.5 0 0 0 2.5-2.3l1.6-15.2"/><path class="tbb tbr" d="M17.5 21.5v9M22.5 21.5v9"/>' +
    '<i></i></svg>';
  function trash(msg) {
    document.querySelectorAll('.tfx,.toast').forEach(x => x.remove());
    const t = document.createElement('div'); t.className = 'tfx' + (calm.matches ? ' calm' : ''); t.setAttribute('role', 'status');
    const m = String(msg || 'انحذف'), i = m.indexOf(' · '), head = i > 0 ? m.slice(0, i) : m, sub = i > 0 ? m.slice(i + 3) : 'تم الحذف';
    t.innerHTML = '<span class="tfc">' + BIN + '<svg class="tck" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12.5l4 4 8-9"/></svg><em></em><em></em><em></em></span><span class="tft"><b></b><small></small></span>';
    t.querySelector('b').textContent = head; t.querySelector('small').textContent = sub;
    document.body.appendChild(t); setTimeout(() => t.classList.add('out'), 3000); setTimeout(() => t.remove(), 3400); return t;
  }
  window.KFx.trash = trash;
})();
