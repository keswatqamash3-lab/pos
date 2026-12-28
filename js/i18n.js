// لغة الواجهة: العربي (الأصل) والإنجليزي والبنغالي. الفواتير والتقارير المطبوعة تبقى بالعربي
(function () {
  'use strict';
  const LANGS = [['ar', 'العربية', 'sa', 'العربية', 'Arabic'], ['en', 'English', 'gb', 'الإنجليزية', 'English'], ['bn', 'বাংলা', 'bd', 'البنغالية', 'Bengali']];
  let L = 'ar'; try { L = localStorage.getItem('kiswa-lang') || 'ar'; } catch (e) { /* */ }
  if (!LANGS.some(x => x[0] === L)) L = 'ar';
  const D = window.KISWA_I18N;
  if (L !== 'ar' && !D) L = 'ar';
  const setLang = l => { try { localStorage.setItem('kiswa-lang', l); localStorage.setItem('inv-lang', l); } catch (e) { /* */ } location.reload(); };
  const api = { lang: L, LANGS, setLang };
  window.KISWA_LANG = api;
  // زر اللغة وقائمته المنسدلة: علم الدولة واسم اللغة (الأعلام صور لأن ويندوز ما يعرض أعلام الإيموجي)
  const flag = c => '<img class="lgf" src="img/flags/' + c + '.svg" width="24" height="18" alt="">';
  const cur = LANGS.find(x => x[0] === L);
  api.btn = () => '<button type="button" class="lgb" data-lang-pick translate="no" aria-haspopup="menu" aria-expanded="false" title="اللغة · Language · ভাষা" aria-label="Language: ' + cur[1] + '">' + flag(cur[2]) + '<span lang="' + L + '">' + cur[1] + '</span><svg class="lgc" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></button>';
  let shut = null;
  api.pick = b => {
    if (shut) { const same = shut.b === b; shut(); if (same) return; }
    const w = document.createElement('div'); w.className = 'lgm'; w.setAttribute('translate', 'no'); w.setAttribute('role', 'menu'); w.setAttribute('aria-label', 'Language');
    w.innerHTML = LANGS.map(x => { const sub = x[L === 'ar' ? 3 : 4]; return '<button type="button" role="menuitemradio" aria-checked="' + (x[0] === L) + '" data-l="' + x[0] + '">' + flag(x[2]) + '<span><b lang="' + x[0] + '">' + x[1] + '</b>' + (sub !== x[1] ? '<small>' + sub + '</small>' : '') + '</span><svg class="lgk" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg></button>'; }).join('');
    document.body.appendChild(w);
    // تحت الزر، وإذا ما يكفي المكان تفتح فوقه، وما تطلع برا الشاشة
    const r = b.getBoundingClientRect(), G = 8, W = Math.max(w.offsetWidth, Math.round(r.width)), up = r.bottom + G + w.offsetHeight > innerHeight - G && r.top > w.offsetHeight + G;
    const x = document.documentElement.dir === 'rtl' ? r.right - W : r.left;
    w.style.width = W + 'px'; w.style.left = Math.max(G, Math.min(x, innerWidth - W - G)) + 'px'; w.style.top = (up ? r.top - G - w.offsetHeight : r.bottom + G) + 'px'; w.classList.add(up ? 'up' : 'dn');
    b.setAttribute('aria-expanded', 'true');
    const items = [...w.querySelectorAll('[data-l]')], out = e => { if (!w.contains(e.target) && !b.contains(e.target)) shut(); }, gone = () => shut && shut();
    const key = e => {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); shut(); b.focus(); return; }
      if (e.key === 'Tab') return shut();
      const i = items.indexOf(document.activeElement), n = { ArrowDown: i + 1, ArrowUp: i - 1, Home: 0, End: items.length - 1 }[e.key];
      if (n !== undefined) { e.preventDefault(); e.stopPropagation(); items[(n + items.length) % items.length].focus(); }
    };
    shut = () => { w.remove(); b.setAttribute('aria-expanded', 'false'); document.removeEventListener('pointerdown', out, true); document.removeEventListener('keydown', key, true); window.removeEventListener('resize', gone); window.removeEventListener('hashchange', gone); shut = null; };
    shut.b = b;
    document.addEventListener('pointerdown', out, true); document.addEventListener('keydown', key, true); window.addEventListener('resize', gone); window.addEventListener('hashchange', gone);
    w.addEventListener('click', e => { const t = e.target.closest('[data-l]'); if (!t) return; if (t.dataset.l !== L) setLang(t.dataset.l); else { shut(); b.focus(); } });
    items.find(i => i.dataset.l === L).focus({ preventScroll: true });
  };
  if (L === 'ar') return;

  const I = L === 'en' ? 0 : 1, AR = /[\u0600-\u06FF]/;
  const h = document.documentElement; h.lang = L; h.dir = 'ltr'; h.classList.add('i18n');
  const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const keys = Object.keys(D).filter(k => k.length > 1).sort((a, b) => b.length - a.length);
  const RE = new RegExp('(?<![\\u0600-\\u06FF])(?:' + keys.map(esc).join('|') + ')(?![\\u0600-\\u06FF])', 'g');
  const cache = new Map();
  let NRe = null, NKey = '';
  function names() {
    const S = window.K && K.st && K.st(); if (!S) return null;
    const P = S.products || [], F = S.staff || [], k = P.length + ':' + F.length + ':' + (P[0] && P[0].name) + ':' + (P[P.length - 1] && P[P.length - 1].name);
    if (k === NKey) return NRe; NKey = k; cache.clear();
    const list = [...new Set(P.map(p => (p.name || '').trim()).concat(F.map(f => (f.full_name || '').trim())).filter(x => x.length > 2 && AR.test(x) && !D[x]))].sort((a, b) => b.length - a.length);
    NRe = list.length ? new RegExp('(?<![\\u0600-\\u06FF])(?:' + list.map(esc).join('|') + ')(?![\\u0600-\\u06FF])', 'g') : null; return NRe;
  }

  function tr(s) {
    if (!s || !AR.test(s)) return s;
    const c = cache.get(s); if (c !== undefined) return c;
    const m = s.match(/^(\s*)([\s\S]*?)(\s*)$/), core = m[2];
    let r = D[core] ? D[core][I] : null;
    if (r == null) {
      // جملة فيها رقم: "12 صنف" تنترجم بالقالب
      const n = []; const t = core.replace(/\d[\d,.]*/g, x => { n.push(x); return '{' + (n.length - 1) + '}'; });
      if (n.length && D[t]) r = D[t][I].replace(/\{(\d+)\}/g, (_, j) => n[+j]);
    }
    if (r == null) {
      // أسماء الأصناف والموظفين تبقى كما هي: ما نترجم جزء منها
      const NR = names(), keep = [];
      const masked = NR ? core.replace(NR, x => { keep.push(x); return '\u0001' + (keep.length - 1) + '\u0002'; }) : core;
      r = masked === core && D[core] ? D[core][I] : masked.replace(RE, x => D[x] ? D[x][I] : x).replace(/\u0001(\d+)\u0002/g, (_, j) => keep[+j]);
    }
    r = r.replace(/[\u200e\u200f]/g, '').replace(/(\d{1,2}:\d{2})\s?ص(?![\u0600-\u06FF])/g, '$1 AM').replace(/(\d{1,2}:\d{2})\s?م(?![\u0600-\u06FF])/g, '$1 PM');
    r = r.replace(/،/g, ',').replace(/؟/g, '?').replace(/«/g, '“').replace(/»/g, '”');
    const out = m[1] + r + m[3];
    if (cache.size > 5000) cache.clear(); cache.set(s, out); return out;
  }
  api.tr = tr;
  const SKIP = 'script,style,[translate=no],[contenteditable],.rcp,#rcpt,[aria-hidden=true]';
  const ATTR = ['placeholder', 'title', 'aria-label', 'alt'];
  function run(root) {
    if (!root) return;
    if (root.nodeType === 3) { const p = root.parentElement; if (p && p.tagName !== 'TEXTAREA' && !p.closest(SKIP)) { const v = root.nodeValue, t = tr(v); if (t !== v) root.nodeValue = t; } return; }
    if (root.nodeType !== 1 || root.closest(SKIP)) return;
    const els = [root, ...root.querySelectorAll('*')];
    for (const el of els) {
      if (el.closest(SKIP)) continue;
      for (const a of ATTR) { const v = el.getAttribute(a); if (v && AR.test(v)) { const t = tr(v); if (t !== v) el.setAttribute(a, t); } }
      if (el.tagName === 'INPUT' && (el.type === 'button' || el.type === 'submit') && AR.test(el.value)) el.value = tr(el.value);
    }
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); let n;
    while ((n = w.nextNode())) { const v = n.nodeValue; if (!AR.test(v)) continue; const p = n.parentElement; if (!p || p.tagName === 'TEXTAREA' || p.closest(SKIP)) continue; const t = tr(v); if (t !== v) n.nodeValue = t; }
  }
  api.run = run;
  const tt = document.title; document.title = tr(tt);
  // رسائل المتصفح (تأكيد) تنترجم كذلك
  const oc = window.confirm.bind(window), op = window.prompt.bind(window), oa = window.alert.bind(window);
  window.confirm = m => oc(tr(String(m))); window.prompt = (m, v) => op(tr(String(m)), v); window.alert = m => oa(tr(String(m)));
  const start = () => {
    run(document.body);
    new MutationObserver(ms => { for (const m of ms) { if (m.type === 'characterData') run(m.target); else if (m.type === 'attributes') run(m.target); else m.addedNodes.forEach(run); } })
      .observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTR });
  };
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
})();
