// تجربة صفحة الدخول «المصباح»: صورة حقيقية (رندر فوتوغرافي) لغرفة معتمة ومصباح أرضي.
// تسحب سلسلة المصباح فينور فعلياً ويبان ضوءه على الجدار والأرض، وتطلع بطاقة الدخول.
// تشتغل بـ ?lamp في الرابط (وتنحفظ في الجهاز)، وتنطفي بـ ?lamp=0
(function () {
  'use strict';
  const KEY = 'kiswa-lamp', calm = matchMedia('(prefers-reduced-motion:reduce)');
  const IMG = 'img/lamp/', IW = 1920, IH = 1200;
  // مكان حبّة السلسلة ومحور المصباح في الصورة الأصلية (بالبكسل)
  const BEAD = { x: 1521, y: 524 }, AXIS = 1432;
  function want() {
    try { const q = new URLSearchParams(location.search); if (q.has('lamp')) localStorage.setItem(KEY, q.get('lamp') === '0' ? '0' : '1'); return localStorage.getItem(KEY) === '1'; } catch (e) { return false; }
  }
  function mount(root) {
    const card = root.querySelector('.lcard'); if (!card) return;
    const sc = document.createElement('div'); sc.className = 'lamp off wait';
    sc.innerHTML = '<div class="lpscene"><img class="lpimg lpoff" alt="" src="' + IMG + 'off.webp"><img class="lpimg lpon" alt="" src="' + IMG + 'on.webp">' +
      '<div class="lpchain"><img class="lpimg lpcoff" alt="" src="' + IMG + 'chain_off.webp"><img class="lpimg lpcon" alt="" src="' + IMG + 'chain_on.webp"></div>' +
      '<button type="button" class="lpbead" aria-label="شغّل النور"><span class="lphint" aria-hidden="true">اسحب السلسلة</span></button></div>' +
      '<div class="lpvig" aria-hidden="true"></div><div class="lpcard"></div>';
    sc.querySelector('.lpcard').append(card);
    const h = card.querySelector('.lhi'); if (h) h.innerHTML = 'حيّاك الله <em>والنور شغّال لك</em>';
    const logo = document.createElement('div'); logo.className = 'lplogo'; logo.innerHTML = '<img src="img/logo.png" alt="كسوة قماش">'; card.prepend(logo);
    root.innerHTML = ''; root.append(sc);
    card.setAttribute('inert', '');

    const scene = sc.querySelector('.lpscene'), chain = sc.querySelector('.lpchain'), bead = sc.querySelector('.lpbead');
    // نفس حسابات object-fit:cover عشان السلسلة والزر يركبون على الصورة بالضبط
    const place = () => {
      const vw = scene.clientWidth, vh = scene.clientHeight, mob = vw < 820;
      const s = Math.max(vw / IW, vh / IH), w = IW * s, hh = IH * s;
      const f = mob ? 0.5 : 0.72; // المصباح في النص بالجوال، وعلى اليمين بالكمبيوتر
      const p = w > vw + 1 ? Math.min(1, Math.max(0, (f * vw - AXIS * s) / (vw - w))) : 0.5;
      const ox = (vw - w) * p, oy = (vh - hh) / 2;
      sc.style.setProperty('--ox', (p * 100).toFixed(2) + '%');
      bead.style.left = (ox + BEAD.x * s) + 'px'; bead.style.top = (oy + BEAD.y * s) + 'px';
    };
    place(); addEventListener('resize', place);
    let loaded = 0;
    sc.querySelectorAll('.lpimg').forEach(im => { const d = () => { if (++loaded >= 4) sc.classList.remove('wait'); }; if (im.complete) d(); else { im.onload = d; im.onerror = d; } });
    setTimeout(() => sc.classList.remove('wait'), 4000);

    let on = false;
    const set = v => {
      on = v; sc.classList.toggle('on', on); sc.classList.toggle('off', !on);
      bead.setAttribute('aria-label', on ? 'طفّ النور' : 'شغّل النور');
      card.toggleAttribute('inert', !on);
      if (on) setTimeout(() => { const e = card.querySelector('#le'), pw = card.querySelector('#lp'); const t = e && e.value ? pw : e; if (t) t.focus({ preventScroll: true }); }, calm.matches ? 0 : 900);
    };
    const bounce = () => { chain.classList.remove('boing'); void chain.offsetWidth; chain.classList.add('boing'); };
    // السحب: السلسلة تنزل مع الإصبع وترجع بنطّة، وإذا انسحبت كفاية يشغّل أو يطفي
    let y0 = null, dy = 0, moved = false;
    bead.addEventListener('pointerdown', e => { y0 = e.clientY; dy = 0; moved = false; bead.setPointerCapture(e.pointerId); chain.classList.remove('boing'); chain.style.transition = 'none'; sc.classList.remove('nudge'); });
    bead.addEventListener('pointermove', e => { if (y0 == null) return; dy = Math.max(0, Math.min(46, e.clientY - y0)); if (dy > 3) moved = true; chain.style.transform = 'translateY(' + dy + 'px)'; });
    const up = () => { if (y0 == null) return; y0 = null; chain.style.transition = ''; chain.style.transform = ''; bounce(); if (!moved || dy > 16) set(!on); };
    bead.addEventListener('pointerup', up);
    bead.addEventListener('pointercancel', () => { y0 = null; chain.style.transition = ''; chain.style.transform = ''; });
    bead.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); bounce(); set(!on); } });
    const err = card.querySelector('#lerr'); if (err && !err.hidden) set(true);
    const f = card.querySelector('#lf'); if (f) f.addEventListener('submit', () => { if (!on) set(true); }, true);
    if (calm.matches) set(true);
    setTimeout(() => { if (!on) sc.classList.add('nudge'); }, 1800);
  }
  window.KLamp = { want, mount };
})();
