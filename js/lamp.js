// تجربة صفحة الدخول «المصباح»: غرفة معتمة ومصباح أرضي بغطاء قماش مكسّر. تسحب الحبل فينور،
// والضوء يكشف بطاقة الدخول الزجاجية. كل سحبة تطفي أو تشغّل، ومع كل تشغيل يتغير لون النور.
// تشتغل بـ ?lamp في الرابط (وتنحفظ في الجهاز)، وتنطفي بـ ?lamp=0
(function () {
  'use strict';
  const KEY = 'kiswa-lamp', calm = matchMedia('(prefers-reduced-motion:reduce)');
  const TONES = [['#ffd9a6', '#f2b35e'], ['#f3e6cf', '#cdb48a'], ['#e6ecf2', '#aebccb']];
  function want() {
    try { const q = new URLSearchParams(location.search); if (q.has('lamp')) localStorage.setItem(KEY, q.get('lamp') === '0' ? '0' : '1'); return localStorage.getItem(KEY) === '1'; } catch (e) { return false; }
  }
  // المصباح: قاعدة ثلاثية، عمود نحاسي، وغطاء قماش بطيّات
  const pleats = Array.from({ length: 11 }, (_, i) => { const t = i / 10, x1 = 52 + t * 96, x2 = 22 + t * 156; return '<path d="M' + x1.toFixed(1) + ' 20 L' + x2.toFixed(1) + ' 118"/>'; }).join('');
  const SVG = '<svg class="lpsvg" viewBox="0 0 200 560" aria-hidden="true">' +
    '<defs><linearGradient id="lpShade" x1="0" x2="1"><stop offset="0" stop-color="var(--ls1)"/><stop offset=".5" stop-color="var(--ls2)"/><stop offset="1" stop-color="var(--ls1)"/></linearGradient>' +
    '<linearGradient id="lpBrass" x1="0" x2="1"><stop offset="0" stop-color="#6d5327"/><stop offset=".5" stop-color="#c9a45e"/><stop offset="1" stop-color="#6d5327"/></linearGradient>' +
    '<radialGradient id="lpBulb"><stop offset="0" stop-color="#fff"/><stop offset=".45" stop-color="var(--lc)"/><stop offset="1" stop-color="var(--lc)" stop-opacity="0"/></radialGradient></defs>' +
    '<ellipse class="lpbulb" cx="100" cy="112" rx="46" ry="22" fill="url(#lpBulb)"/>' +
    '<rect x="97" y="112" width="6" height="330" rx="3" fill="url(#lpBrass)"/><circle cx="100" cy="300" r="7" fill="url(#lpBrass)"/>' +
    '<path d="M100 440 L38 548 M100 440 L162 548 M100 440 L100 552" stroke="url(#lpBrass)" stroke-width="5" stroke-linecap="round" fill="none"/>' +
    '<path class="lpshade" d="M52 20 H148 L178 118 H22 Z" fill="url(#lpShade)"/><g class="lppl">' + pleats + '</g>' +
    '<path d="M22 118 H178" class="lprim"/><path d="M52 20 H148" class="lprim"/></svg>';

  function mount(root) {
    const card = root.querySelector('.lcard'); if (!card) return;
    const sc = document.createElement('div'); sc.className = 'lamp off'; sc.setAttribute('data-tone', '0');
    sc.innerHTML = '<div class="lpglow" aria-hidden="true"></div><div class="lpfloor" aria-hidden="true"></div>' +
      '<div class="lpdust" aria-hidden="true">' + Array.from({ length: 18 }, (_, i) => '<i style="--x:' + (8 + (i * 37) % 84) + '%;--y:' + (10 + (i * 53) % 80) + '%;--d:' + (6 + (i % 5) * 1.7) + 's;--s:' + (2 + i % 3) + 'px;--o:' + (.25 + (i % 4) * .15).toFixed(2) + '"></i>').join('') + '</div>' +
      '<div class="lpstage"><div class="lplamp"><div class="lpbeam" aria-hidden="true"></div>' + SVG +
      '<div class="lpcord"><span class="lpline"></span><button type="button" class="lpbead" aria-label="شغّل النور"></button>' +
      '<p class="lphint" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M12 4v14M6.5 12.5 12 18l5.5-5.5"/></svg><span>اسحب الحبل</span></p></div></div>' +
      '<div class="lpcard"></div></div>';
    sc.querySelector('.lpcard').append(card);
    const h = card.querySelector('.lhi'); if (h) h.innerHTML = 'حيّاك الله <em>والنور شغّال لك</em>';
    const logo = document.createElement('div'); logo.className = 'lplogo'; logo.innerHTML = '<img src="img/logo.png" alt="كسوة قماش">'; card.prepend(logo);
    root.innerHTML = ''; root.append(sc);

    let on = false, tone = -1;
    card.setAttribute('inert', '');
    const bead = sc.querySelector('.lpbead'), cord = sc.querySelector('.lpcord');
    const set = v => {
      on = v; if (on) { tone = (tone + 1) % TONES.length; sc.style.setProperty('--lc', TONES[tone][0]); sc.style.setProperty('--lg', TONES[tone][1]); }
      sc.classList.toggle('on', on); sc.classList.toggle('off', !on); bead.setAttribute('aria-label', on ? 'طفّ النور' : 'شغّل النور');
      card.toggleAttribute('inert', !on);
      if (on) setTimeout(() => { const e = card.querySelector('#le'), p = card.querySelector('#lp'); (e && e.value ? p : e) && (e && e.value ? p : e).focus({ preventScroll: true }); }, calm.matches ? 0 : 650);
    };
    // سحب الحبل: ينزل مع الإصبع ويرجع بنطّة، وإذا انسحب كفاية يشغّل أو يطفي
    let y0 = null, dy = 0, moved = false;
    bead.addEventListener('pointerdown', e => { y0 = e.clientY; dy = 0; moved = false; bead.setPointerCapture(e.pointerId); cord.style.transition = 'none'; });
    bead.addEventListener('pointermove', e => { if (y0 == null) return; dy = Math.max(0, Math.min(70, e.clientY - y0)); if (dy > 3) moved = true; cord.style.transform = 'translateY(' + dy + 'px)'; });
    const up = () => { if (y0 == null) return; y0 = null; cord.style.transition = ''; cord.style.transform = ''; cord.classList.remove('boing'); void cord.offsetWidth; cord.classList.add('boing'); if (!moved || dy > 24) set(!on); };
    bead.addEventListener('pointerup', up); bead.addEventListener('pointercancel', () => { y0 = null; cord.style.transform = ''; });
    bead.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); cord.classList.remove('boing'); void cord.offsetWidth; cord.classList.add('boing'); set(!on); } });
    // لو فيه خطأ بالدخول، أو المتصفح عبّى الدخول تلقائياً، النور يشتغل
    const err = card.querySelector('#lerr'); if (err && !err.hidden) set(true);
    card.querySelector('#lf') && card.querySelector('#lf').addEventListener('submit', () => { if (!on) set(true); }, true);
    if (calm.matches) set(true);
    // بعد لحظة يهتز الحبل شوي عشان ينتبه له
    setTimeout(() => { if (!on) cord.classList.add('lpnudge'); }, 1400);
  }
  window.KLamp = { want, mount };
})();
