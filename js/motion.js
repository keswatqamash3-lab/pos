// حركة البطاقات والأزرار: الأرقام تدور لين توصل، والخط ينرسم، والأيقونات تتفاعل مع الماوس والضغط
// القاعدة: تتحرك البطاقة أول ما تنفتح أو إذا تغيّر رقمها فقط. التحديث الصامت ما يحرك شيء
(function () {
  'use strict';
  const calm = window.matchMedia ? window.matchMedia('(prefers-reduced-motion:reduce)') : { matches: false };
  const SPR = 'cubic-bezier(.22,1.3,.36,1)', OUT = 'cubic-bezier(.23,1,.32,1)';
  const NUM = '.kpi .v,.wgk .wg>b,.wgh .rpbig b,.wgh .cmbig b,.wgh .rpv b,.rpw .rpv b,.wg .wn,.lvbig,.lvbn,.lvrc b,.ar .an';
  const seen = new Map(); let lastView = null;

  // ---------- عدّاد الأرقام ----------
  function roll(el, from, ms) {
    const base = ms || 700, step = ms ? 0 : 70;
    const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), T = []; let n; while ((n = w.nextNode())) if (/\d/.test(n.nodeValue)) T.push(n);
    const old = (from || '').replace(/\D/g, ''); const all = T.map(t => t.nodeValue).join('').replace(/\D/g, ''); let left = all.length;
    T.forEach(t => {
      const box = document.createElement('span'); box.className = 'odo'; box.setAttribute('translate', 'no');
      t.nodeValue.split(/(\d[\d,.:]*)/).forEach(part => {
        if (!/\d/.test(part)) { if (part) box.append(part); return; }
        const s = document.createElement('span'); s.className = 'odn';
        for (const c of part) {
          if (!/\d/.test(c)) { s.append(c); continue; }
          left--; const o = old[old.length - 1 - left], a = o === undefined ? 0 : +o;
          const i = document.createElement('i'); i.innerHTML = '<u>' + c + '</u><b>0<br>1<br>2<br>3<br>4<br>5<br>6<br>7<br>8<br>9</b>'; s.append(i);
          const b = i.lastChild; b.style.transform = 'translateY(' + -c * 10 + '%)';
          if (a !== +c) b.animate([{ transform: 'translateY(' + -a * 10 + '%)' }, { transform: 'translateY(' + -c * 10 + '%)' }], { duration: base + step * Math.min(6, all.length - left), easing: OUT, fill: 'backwards' });
        }
        box.append(s);
      });
      // بعد الحركة يرجع النص الأصلي نفسه بالضبط
      t.replaceWith(box); setTimeout(() => { if (box.isConnected) box.replaceWith(t); }, base + 550);
    });
  }

  // ---------- الخط اللي ينرسم وتمشي عليه النقطة ----------
  const rtl = () => document.documentElement.dir !== 'ltr';
  function line(vals) {
    const mx = Math.max(1, ...vals), n = Math.max(1, vals.length - 1), P = [], K0 = 10, Y = v => 92 - Math.max(0, v) / mx * 80, X = x => rtl() ? 100 - x : x;
    for (let i = 0; i < vals.length - 1; i++) for (let k = 0; k < K0; k++) { const t = k / K0, e = t * t * (3 - 2 * t); P.push([X((i + t) / n * 100), Y(vals[i]) + (Y(vals[i + 1]) - Y(vals[i])) * e]); }
    P.push([X(vals.length > 1 ? 100 : 0), Y(vals[vals.length - 1] || 0)]);
    const d = 'M' + P.map(p => p[0].toFixed(2) + ' ' + p[1].toFixed(2)).join('L'), z = P[P.length - 1];
    return '<div class="wln" dir="ltr" data-p="' + P.map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' ') + '" aria-hidden="true"><div class="wlc"><svg viewBox="0 0 100 100" preserveAspectRatio="none"><path class="wa" d="' + d + 'L' + z[0].toFixed(2) + ' 100L' + P[0][0].toFixed(2) + ' 100Z"/><path class="wl" d="' + d + '"/></svg></div><i class="wd" style="left:' + z[0].toFixed(1) + '%;top:' + z[1].toFixed(1) + '%"></i></div>';
  }
  function draw(l) {
    const P = l.dataset.p.split(' ').map(x => x.split(',')), o = { duration: 1300, easing: 'cubic-bezier(.45,0,.2,1)' }, c = l.querySelector('.wlc');
    c.animate([{ clipPath: rtl() ? 'inset(-10px 0 -10px 100%)' : 'inset(-10px 100% -10px 0)' }, { clipPath: 'inset(-10px 0 -10px 0)' }], o);
    l.querySelector('.wd').animate(P.map(p => ({ left: p[0] + '%', top: p[1] + '%' })), o);
  }
  const ring = (pct, txt, sub) => { const p = Math.max(0, Math.min(100, pct)); return '<div class="wr"><svg viewBox="0 0 100 100" aria-hidden="true"><circle class="t" cx="50" cy="50" r="42"/><circle class="v" cx="50" cy="50" r="42" pathLength="100" stroke-dasharray="' + p.toFixed(1) + ' 100"' + (p < .5 ? ' style="opacity:0"' : '') + '/></svg><div><b class="wn num">' + txt + '</b><small>' + sub + '</small></div></div>'; };
  const LOCK = '<svg class="wlk" viewBox="0 0 24 24" aria-hidden="true"><path class="sh" d="M8 11V7.500a4 4 0 0 1 8 0V11"/><rect x="4.500" y="10.500" width="15" height="10.500" rx="3"/><circle cx="12" cy="15.700" r="1.500"/></svg>';
  const CHECK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path pathLength="1" d="M5.500 12.500 10 17l8.500-9.500"/></svg>';

  // ---------- بعد رسم كل شاشة ----------
  function enter(main, view) {
    const fresh = view !== lastView; lastView = view; if (calm.matches || document.hidden) { remember(main, view); return; }
    if (fresh && view !== 'pos') {
      [...main.querySelectorAll('.wg,.card,.icard,.lvh,.lvb,.lvp')].filter(e => !e.parentElement.closest('.card,.lvh,.lvb,.lvp') && e.getBoundingClientRect().top < innerHeight).slice(0, 14)
        .forEach((e, i) => e.animate([{ opacity: 0, transform: 'translateY(16px) scale(.97)' }, { opacity: 1, transform: 'none' }], { duration: 460, delay: i * 38, easing: OUT, fill: 'backwards' }));
    }
    if (view !== 'pos') main.querySelectorAll('[data-mo]').forEach(e => { const k = view + '/' + e.dataset.mo, v = e.dataset.mv; if (fresh || seen.get(k) !== v) { e.classList.add('go'); e.querySelectorAll('.wln').forEach(draw); } seen.set(k, v); });
    if (view !== 'pos') [...main.querySelectorAll(NUM)].slice(0, 30).forEach((e, i) => { const k = view + '#' + i, v = e.textContent; if (fresh) roll(e, ''); else if (seen.get(k) !== v) roll(e, seen.get(k)); seen.set(k, v); });
    if (fresh) main.classList.add('mo-in'), setTimeout(() => main.classList.remove('mo-in'), 1500);
  }
  // مجموعة بطاقات داخل شاشة: تتحرك اللي تغيّر رقمها فقط
  function tiles(root, key) {
    root.querySelectorAll('[data-mo]').forEach(e => { const k = key + '/' + e.dataset.mo, v = e.dataset.mv, n = e.querySelector('.wn'), o = seen.get(k + '#'), now = n && n.textContent; if (!calm.matches && !document.hidden && seen.get(k) !== v) { e.classList.add('go'); e.querySelectorAll('.wln').forEach(draw); if (n) roll(n, o); } seen.set(k, v); if (n) seen.set(k + '#', now); });
  }
  function remember(main, view) { main.querySelectorAll('[data-mo]').forEach(e => seen.set(view + '/' + e.dataset.mo, e.dataset.mv)); [...main.querySelectorAll(NUM)].slice(0, 30).forEach((e, i) => seen.set(view + '#' + i, e.textContent)); }

  // ---------- الأيقونات والأزرار ----------
  const HIT = 'button,a[href],.wg,.icard,.card.click,summary,[role=button]';
  const play = b => { if (calm.matches || b.classList.contains('mo') || b.disabled) return; b.classList.add('mo'); setTimeout(() => b.classList.remove('mo'), 820); };
  document.addEventListener('pointerover', e => { if (e.pointerType !== 'mouse') return; const b = e.target.closest && e.target.closest(HIT); if (b && !(e.relatedTarget && b.contains(e.relatedTarget))) play(b); });
  let hot = null, hotAt = 0;
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest(HIT); if (!b) return; play(b); if (b.matches('.btn,.paybtn')) { hot = b; hotAt = Date.now(); } }, true);
  // زر الحفظ: حلقة تدور، ثم علامة صح
  function begin() {
    const b = hot; if (!b || Date.now() - hotAt > 1500 || !b.isConnected || b.classList.contains('mo-wait')) return () => { };
    const on = () => { if (getComputedStyle(b).position === 'static') b.style.position = 'relative'; b.classList.add('mo-wait'); }; let up = false; const t = setTimeout(() => { up = true; on(); }, 140);
    return ok => { clearTimeout(t); b.classList.remove('mo-wait'); if (!ok || !up || !b.isConnected) return; b.classList.add('mo-ok'); setTimeout(() => b.classList.remove('mo-ok'), 700); };
  }
  // الرسالة السفلية: صح للنجاح، وحلقة لو فيه شيء يتحمل
  const badge = msg => /…$/.test(msg) ? '<i class="tsp"></i>' : /^(ما|لا|مافي|اختر|اكتب|بدون)\s/.test(msg) ? '' : '<i class="tok">' + CHECK + '</i>';
  window.KMotion = { enter, tiles, roll: (e, f, ms) => { if (e && !calm.matches) roll(e, f, ms); }, line, ring, LOCK, CHECK, begin, badge, SPR };
})();
