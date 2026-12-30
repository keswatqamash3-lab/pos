// حركة الكاشير بنفس روح لوحة الشركاء: الأرقام تدور لين توقف، البطاقات تدخل بالتتابع،
// إضافة صنف تطلع «+1» ونبضة، والنوافذ (الإقفال، الورديات، الفواتير، المرتجع…) تدخل صفوفها بالتتابع.
// القاعدة: الحركة قصيرة (أقل من ثلث ثانية في اللي يتكرر)، ما توقف الكاشير، وتختفي مع «تقليل الحركة».
(function () {
  'use strict';
  const calm = () => (window.matchMedia && matchMedia('(prefers-reduced-motion:reduce)').matches);
  const OUT = 'cubic-bezier(.16,1,.3,1)', SPR = 'cubic-bezier(.22,1.35,.36,1)';
  const onPos = () => K.App && K.App.view === 'pos';
  const live = el => el && el.isConnected && !el.querySelector('.odo');

  // ---------- 1) الأرقام: تدور مثل عداد لوحة الشركاء ----------
  // الإجمالي في زر الدفع، أرقام البطاقات، عدّاد الفواتير، أعداد التصنيفات، وعدد أصناف السلة في الجوال
  const NUMS = ['.wg .wn .num', '.wg .wn', '.cat .num', '.cart .sum .num']; // إجمالي زر الدفع يدور من الكاشير نفسه
  const last = new Map(); let session = 0, seenSession = -1;
  function scanNums() {
    if (!onPos() || document.hidden) return;
    const fresh = seenSession !== session; seenSession = session;
    NUMS.forEach(sel => document.querySelectorAll('#main ' + sel).forEach((el, i) => {
      if (!live(el) || el.querySelector('.num')) return; // العنصر الأب نتركه لابنه
      const k = sel + '#' + i, t = el.textContent.trim(), was = last.get(k);
      last.set(k, t);
      if (!/\d/.test(t) || calm() || !window.KMotion) return;
      if (was === undefined) { if (fresh && /\.wg/.test(sel) && !/^0(\.00)?$/.test(t)) KMotion.roll(el, '', 900); return; }
      if (was !== t) {
        KMotion.roll(el, was, 520);
        const card = el.closest('.wg,.key,.cat,#pay,.cart'); if (card && card.animate) card.animate([{ boxShadow: '0 0 0 0 #1f9d6866' }, { boxShadow: '0 0 0 12px #1f9d6800' }], { duration: 900, easing: 'ease-out' });
      }
    }));
  }
  setInterval(scanNums, 220);

  // ---------- 2) بطاقات الأصناف: دخول بالتتابع لما يتغير التصنيف أو البحث ----------
  let gridSig = '';
  function gridEnter() {
    const g = document.getElementById('pg'); if (!g || !onPos()) return;
    const cards = [...g.querySelectorAll('.prod')], sig = cards.slice(0, 40).map(c => c.dataset.p).join('|');
    if (sig === gridSig) return; const first = !gridSig; gridSig = sig;
    if (calm() || document.hidden) return;
    const vh = innerHeight; let n = 0;
    cards.forEach(c => { if (n >= 20 || c.getBoundingClientRect().top > vh) return;
      c.animate([{ opacity: 0, transform: 'translateY(14px) scale(.96)', filter: 'blur(5px)' }, { opacity: 1, transform: 'none', filter: 'blur(0)' }], { duration: first ? 460 : 300, delay: n++ * (first ? 32 : 16), easing: OUT, fill: 'backwards' }); });
  }
  // التصنيفات وأزرار الشريط: تدخل مرة وحدة أول ما تنفتح الكاشير
  function chromeEnter() {
    if (calm()) return;
    [...document.querySelectorAll('#main .phead .tray .key')].forEach((b, i) => b.animate([{ opacity: 0, transform: 'translateY(-10px) scale(.9)', filter: 'blur(4px)' }, { opacity: 1, transform: 'none', filter: 'blur(0)' }], { duration: 420, delay: 60 + i * 28, easing: SPR, fill: 'backwards' }));
    [...document.querySelectorAll('#main .cats .cat')].forEach((b, i) => b.animate([{ opacity: 0, transform: 'translateX(12px)' }, { opacity: 1, transform: 'none' }], { duration: 360, delay: 120 + i * 30, easing: OUT, fill: 'backwards' }));
    [...document.querySelectorAll('#main .cart .wg')].forEach((b, i) => b.animate([{ opacity: 0, transform: 'translateY(12px) scale(.97)', filter: 'blur(4px)' }, { opacity: 1, transform: 'none', filter: 'blur(0)' }], { duration: 480, delay: 160 + i * 60, easing: OUT, fill: 'backwards' }));
  }
  // تغيير التصنيف: الزر المختار ينط نطة خفيفة
  document.addEventListener('click', e => {
    if (!onPos() || calm()) return;
    const c = e.target.closest && e.target.closest('#main .cat'); if (c) requestAnimationFrame(() => { const on = document.querySelector('#main .cat.on'); if (on && on.animate) on.animate([{ transform: 'scale(.94)' }, { transform: 'scale(1.05)' }, { transform: 'scale(1)' }], { duration: 340, easing: SPR }); });
    // إضافة صنف للسلة: «+1» يطلع من البطاقة ونبضة حولها
    const h = e.target.closest && e.target.closest('#pg .prod .hit'); if (h) { tapCard = h.closest('.prod'); tapAt = Date.now(); }
  }, true);
  // «+1» يطلع بس لما ينضاف الصنف فعلاً للسلة (مو لما تنفتح نافذة اختيار النقش)
  let tapCard = null, tapAt = 0;
  new MutationObserver(ms => { if (!tapCard || Date.now() - tapAt > 20000) return; for (const m of ms) for (const n of m.addedNodes) if (n.nodeType === 1 && (n.matches('.line.fresh,.line.bump') || (n.querySelector && n.querySelector('.line.fresh,.line.bump')))) { const c = document.querySelector('#pg .prod[data-p="' + tapCard.dataset.p + '"]') || tapCard; tapCard = null; plusOne(c); return; } })
    .observe(document.body, { childList: true, subtree: true });
  function plusOne(card) {
    if (!card || calm()) return;
    const s = document.createElement('span'); s.className = 'pm-plus'; s.dir = 'ltr'; s.textContent = '+1'; s.setAttribute('aria-hidden', 'true'); card.appendChild(s); setTimeout(() => s.remove(), 900);
    card.animate([{ boxShadow: '0 0 0 0 #1f9d6880' }, { boxShadow: '0 0 0 10px #1f9d6800' }], { duration: 650, easing: 'ease-out' });
  }

  // ---------- 3) لمعة تتبع الماوس على بطاقات الأصناف ----------
  document.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse' || !onPos()) return; const c = e.target.closest && e.target.closest('#pg .prod'); if (!c) return;
    const r = c.getBoundingClientRect(); c.style.setProperty('--mx', ((e.clientX - r.left) / r.width * 100).toFixed(1) + '%'); c.style.setProperty('--my', ((e.clientY - r.top) / r.height * 100).toFixed(1) + '%');
  }, { passive: true });

  // ---------- 4) النوافذ: الدفع، الإقفال، الورديات، الفواتير، المرتجع، البواقي، الانتظار، الحجوزات، العروض، المعلقة، المصروف، استلام النقد ----------
  const ROWS = '.row,.card,.mini,tr,li,.qsr,.prow,.rw,.chips>*,.meth button,.l,.ib,.lyn,.wg,.chg,.sum,.zt,.paybtn';
  function dialogIn(modal) {
    if (calm()) return;
    const d = modal.querySelector('.dlg') || modal; if (d.dataset.pm) return; d.dataset.pm = '1';
    // الصفوف تدخل بالتتابع (أول ١٦ صف ظاهر فقط عشان ما تتأخر)
    const R = [...d.querySelectorAll(ROWS)].filter(x => !x.parentElement.closest(ROWS) && x.offsetParent !== null).slice(0, 16);
    R.forEach((x, i) => x.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 300, delay: 40 + i * 22, easing: OUT, fill: 'backwards' }));
    // الأرقام الكبيرة في النافذة تدور مرة وحدة
    if (window.KMotion) [...d.querySelectorAll('.big .num,.tot .num,b.num,.zt b,.chg b')].filter(x => /\d/.test(x.textContent) && !x.closest('input,select,textarea,button')).slice(0, 8).forEach(x => KMotion.roll(x, '', 760));
    // بعد الدفع: علامة الصح ترسم نفسها، ودوائر تنتشر، ونثار خفيف
    const tk = d.querySelector('.done .tick'); if (tk) burst(tk);
  }
  function burst(tk) {
    tk.animate([{ transform: 'scale(.3)', opacity: 0 }, { transform: 'scale(1.12)', opacity: 1, offset: .6 }, { transform: 'scale(1)' }], { duration: 520, easing: SPR });
    const host = tk.parentElement; if (getComputedStyle(host).position === 'static') host.style.position = 'relative';
    const r = tk.getBoundingClientRect(), hr = host.getBoundingClientRect(), cx = r.left - hr.left + r.width / 2, cy = r.top - hr.top + r.height / 2;
    for (let k = 0; k < 2; k++) { const ring = document.createElement('i'); ring.className = 'pm-ring'; ring.style.cssText = 'left:' + cx + 'px;top:' + cy + 'px'; host.appendChild(ring);
      ring.animate([{ transform: 'translate(-50%,-50%) scale(.6)', opacity: .55 }, { transform: 'translate(-50%,-50%) scale(2.6)', opacity: 0 }], { duration: 900, delay: 120 + k * 180, easing: 'cubic-bezier(.2,.7,.3,1)', fill: 'backwards' }).onfinish = () => ring.remove(); }
    const C = ['#1f9d68', '#e6cf9a', '#4a6b87', '#7fc8a9', '#d9a441'];
    for (let k = 0; k < 14; k++) { const p = document.createElement('i'); p.className = 'pm-dot'; p.style.cssText = 'left:' + cx + 'px;top:' + cy + 'px;background:' + C[k % C.length]; host.appendChild(p);
      const a = k / 14 * Math.PI * 2 + Math.random() * .3, dist = 38 + Math.random() * 34, x = Math.cos(a) * dist, y = Math.sin(a) * dist;
      p.animate([{ transform: 'translate(-50%,-50%) scale(1)', opacity: 1 }, { transform: 'translate(calc(-50% + ' + x + 'px),calc(-50% + ' + (y + 14) + 'px)) scale(.4)', opacity: 0 }], { duration: 760 + Math.random() * 260, delay: 140, easing: 'cubic-bezier(.15,.8,.3,1)', fill: 'backwards' }).onfinish = () => p.remove(); }
  }
  new MutationObserver(ms => { for (const m of ms) for (const n of m.addedNodes) { if (n.nodeType !== 1) continue; const md = n.classList && n.classList.contains('modal') ? n : n.querySelector && n.querySelector('.modal'); if (md) requestAnimationFrame(() => dialogIn(md)); } })
    .observe(document.body, { childList: true });

  // ---------- 5) بعد كل رسم للكاشير ----------
  let wasPos = false;
  setInterval(() => {
    const p = onPos(); if (p && !wasPos) { session++; gridSig = ''; last.clear(); requestAnimationFrame(() => { chromeEnter(); gridEnter(); }); }
    wasPos = p; if (p) gridEnter();
  }, 160);
})();
