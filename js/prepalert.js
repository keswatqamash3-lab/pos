// تنبيه الموظف بطلبات المتجر المسندة له: رقم على «تجهيز الطلبات» في القائمة وعلى زر القائمة بالجوال،
// ونافذة بصوت أول ما ينسند له طلب جديد، فيها نوع الطلب (أطقم صلاة تنمسح بالباركود، أو أقمشة تتأكد منها بعينك) وزر «جهّزه الحين»
(function () {
  const SK = 'kiswa-prep-seen';
  let uid = null, busy = false, list = [], fresh = [], first = true;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const num = n => String(+(+n).toFixed(2));
  const seen = () => { try { const o = JSON.parse(localStorage.getItem(SK) || '{}'); return o[uid] || null; } catch (e) { return null; } };
  const keep = codes => { try { const o = JSON.parse(localStorage.getItem(SK) || '{}'); o[uid] = codes.slice(-200); localStorage.setItem(SK, JSON.stringify(o)); } catch (e) { /* */ } };
  const me = () => window.API && API.me && API.me();
  // اللي يشوف «تجهيز الطلبات»: موظفين الواتساب والمدراء والمستودع (الدالة ترجع فاضي لغير المسند لهم)
  const ok = () => { const m = me(); return !!(m && m.id && !m.partner && (m.wa_only || ['admin', 'branch_manager', 'warehouse'].includes(m.role))); };
  const call = (n, ...a) => window.API && API.live ? API.ask(n || 'prep_mine', ...a) : Promise.resolve().then(() => DemoEngine.call(n || 'prep_mine', ...a));
  let inbox = [], hoSeen = null;
  const KIND = { prayer: ['أطقم صلاة', 'امسح كل قطعة بالباركود', 'pr'], fabric: ['أقمشة', 'بدون باركود: طابقها بعينك وأكّد', 'fb'], mixed: ['أطقم صلاة + أقمشة', 'امسح الأطقم، والأقمشة أكّدها بعينك', 'mx'], none: ['طلب متجر', 'افتحه وشوف التفاصيل', 'fb'] };

  async function check() {
    if (busy || !ok()) return; busy = true;
    try {
      const m = me(); if (uid !== m.id) { uid = m.id; first = true; }
      const [r, ib] = await Promise.all([call(), call('prep_inbox').catch(() => null)]); list = Array.isArray(r) ? r : [];
      if (ib && Array.isArray(ib.rows)) hand(ib.rows);
      const old = seen(), codes = list.map(x => x.code);
      // أول مرة على هالجهاز: ما نزعجه بالقديم، بس نحط الرقم
      const nw = old ? list.filter(x => !old.includes(x.code)) : [];
      keep((old || []).filter(c => codes.includes(c)).concat(codes.filter(c => !(old || []).includes(c))));
      nw.forEach(x => { if (!fresh.some(f => f.code === x.code)) fresh.push(x); });
      fresh = fresh.filter(f => codes.includes(f.code));
      badge(); if (nw.length) pop(true); else if (fresh.length && !document.getElementById('prA')) pop(false); else if (!fresh.length) shut();
      first = false;
    } catch (e) { /* يحاول بالدورة الجاية */ } finally { busy = false; }
  }

  function badge() {
    const n = list.length + inbox.filter(h => h.role === 'in' || h.role === 'admin').length;
    document.querySelectorAll('[data-v=prep]').forEach(a => { let b = a.querySelector('.prbg'); if (!n) { if (b) b.remove(); return; } if (!b) { b = document.createElement('b'); b.className = 'prbg num'; a.appendChild(b); } b.textContent = n > 9 ? '9+' : n; });
    const mb = document.getElementById('menuBtn'); if (mb) { let d = mb.querySelector('.prbg'); if (!n) { if (d) d.remove(); } else { if (!d) { d = document.createElement('b'); d.className = 'prbg dot num'; mb.appendChild(d); } d.textContent = n > 9 ? '9+' : n; } }
    try { if (n && navigator.setAppBadge) navigator.setAppBadge(n).catch(() => { }); } catch (e) { /* */ }
    document.title = (n ? '(' + n + ') ' : '') + document.title.replace(/^\(\d+\+?\) /, '');
    if (window.K) K.prepMine = list;
    chip();
  }
  // شريط ثابت داخل البرنامج في كل الصفحات: «عندك X طلب متجر يحتاج تجهيز» لين يخلص
  function chip() {
    let c = document.getElementById('prChip'); const n = list.length, onPrep = location.hash === '#prep';
    if (!n || onPrep || !ok()) { if (c) c.remove(); return; }
    if (!c) { c = document.createElement('button'); c.id = 'prChip'; c.type = 'button'; c.className = 'prchip'; document.body.appendChild(c); c.onclick = () => { if (list.length === 1) go(list[0].code); else { shut(); location.hash = 'prep'; } }; }
    const k = list.map(x => x.kind), big = list.reduce((a, x) => a + (x.kind === 'fabric' ? 0 : 1), 0);
    c.innerHTML = '<span class="prchip-b" aria-hidden="true"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/></svg><b class="num">' + n + '</b></span><span><b>' + (n === 1 ? 'عندك طلب متجر يحتاج تجهيز' : 'عندك ' + n + ' طلبات متجر تحتاج تجهيز') + '</b><small>' + (big && k.includes('fabric') ? 'أطقم صلاة وأقمشة' : big ? 'أطقم صلاة: بالباركود' : 'أقمشة: تأكيد بعينك') + ' · اضغط وجهّزه</small></span>';
  }

  function beep() {
    try {
      const A = window.AudioContext || window.webkitAudioContext; if (!A) return; const c = new A();
      [[660, 0], [990, .16], [1320, .32], [660, .8], [990, .96], [1320, 1.12]].forEach(([f, t]) => {
        const o = c.createOscillator(), g = c.createGain(); o.type = 'triangle'; o.frequency.value = f; o.connect(g); g.connect(c.destination);
        g.gain.setValueAtTime(0, c.currentTime + t); g.gain.linearRampToValueAtTime(.4, c.currentTime + t + .02); g.gain.exponentialRampToValueAtTime(.001, c.currentTime + t + .28);
        o.start(c.currentTime + t); o.stop(c.currentTime + t + .3);
      });
      setTimeout(() => c.close(), 2000);
    } catch (e) { /* */ }
    try { if (navigator.vibrate) navigator.vibrate([400, 150, 400, 150, 600]); } catch (e) { /* */ }
  }
  function sysNote(x) {
    try {
      if (!('Notification' in window) || Notification.permission !== 'granted') return; const k = KIND[x.kind] || KIND.none;
      const n = new Notification('طلب متجر عليك يحتاج تجهيز #' + x.code, { body: k[0] + ' · ' + (x.items || []).map(i => i.name + ' ×' + num(i.qty)).join('، '), tag: 'prep-' + x.code, requireInteraction: true, icon: 'img/icon-192.png' });
      n.onclick = () => { window.focus(); go(x.code); n.close(); };
    } catch (e) { /* */ }
  }
  function go(code) {
    shut(true);
    const open = () => { if (window.K && K.prepOpen) K.prepOpen(code); };
    if (location.hash === '#prep') open(); else { if (window.K && K.App) K.App.ui.pqOpen = code; location.hash = 'prep'; }
  }
  function shut(all) { const b = document.getElementById('prA'); if (b) b.remove(); if (all !== false) fresh = []; }
  function card(x) {
    const k = KIND[x.kind] || KIND.none;
    return '<div class="pra-c"><div class="pra-h"><span class="pra-no num">#' + esc(x.code) + '</span><span class="pra-k ' + k[2] + '">' + k[0] + '</span></div>' +
      (x.customer ? '<p class="pra-cu">' + esc(x.customer) + (x.total != null ? ' · <span class="num">' + num(x.total) + '</span> ر.س' : '') + '</p>' : '') +
      '<ul>' + (x.items || []).map(i => '<li><span>' + esc(i.name) + '</span><b class="num">×' + num(i.qty) + '</b></li>').join('') + '</ul>' +
      '<p class="pra-how">' + k[1] + '</p><button class="btn pri" data-prgo="' + esc(x.code) + '">جهّزه الحين</button></div>';
  }
  function pop(isNew) {
    if (!fresh.length) return shut();
    let b = document.getElementById('prA');
    if (!b) { b = document.createElement('div'); b.id = 'prA'; b.className = 'pra'; b.setAttribute('role', 'alertdialog'); b.setAttribute('aria-live', 'assertive'); document.body.appendChild(b); }
    const n = fresh.length, perm = 'Notification' in window && Notification.permission === 'default';
    b.innerHTML = '<div class="pra-box"><div class="pra-top"><span class="pra-bell" aria-hidden="true"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/></svg></span><div><h3>' + (n === 1 ? 'طلب من المتجر الإلكتروني عليك' : n + ' طلبات من المتجر الإلكتروني عليك') + '</h3><p>انسند لك تلقائياً. جهّزه وأكّد عليه لما يخلص.</p></div></div>' +
      '<div class="pra-list">' + fresh.map(card).join('') + '</div>' +
      '<div class="pra-act"><button class="btn ghost" id="praLater">بعدين</button>' + (perm ? '<button class="btn ghost" id="praPerm">فعّل إشعارات الجهاز</button>' : '') + '</div></div>';
    b.querySelectorAll('[data-prgo]').forEach(x => { x.onclick = () => go(x.dataset.prgo); });
    b.querySelector('#praLater').onclick = () => shut();
    const pb = b.querySelector('#praPerm'); if (pb) pb.onclick = async () => { try { await Notification.requestPermission(); } catch (e) { /* */ } pop(false); };
    if (isNew) { beep(); fresh.slice(-3).forEach(sysNote); b.classList.remove('pra-in'); void b.offsetWidth; b.classList.add('pra-in'); }
  }

  // ---------- تحويل الطلب لزميل ----------
  const HK = 'kiswa-prep-ho';
  const hoGet = () => { try { const o = JSON.parse(localStorage.getItem(HK) || '{}'); return o[uid] || {}; } catch (e) { return {}; } };
  const hoPut = v => { try { const o = JSON.parse(localStorage.getItem(HK) || '{}'); o[uid] = v; localStorage.setItem(HK, JSON.stringify(o)); } catch (e) { /* */ } };
  const left = d => { const m = Math.max(0, Math.round((Date.parse(d) - Date.now()) / 60000)); return m ? 'باقي ' + m + ' دقيقة على الرد' : 'انتهى وقت الرد'; };
  const toast = (m, bad) => { if (window.K && K.toast) K.toast(m, bad); };
  function hand(rows) {
    inbox = rows; if (window.K) K.prepInbox = rows;
    const seen = hoGet(), act = rows.filter(h => h.role === 'in' || h.role === 'admin');
    let ring = false;
    act.forEach(h => { const k = h.id + ':' + h.status + ':' + (h.late ? 1 : 0); if (!seen[k]) { seen[k] = 1; ring = true; } });
    // نتيجة طلبي: انقبل / انرفض / الإدارة قررت
    rows.filter(h => h.role === 'out' && h.status !== 'pending').forEach(h => { const k = h.id + ':' + h.status; if (!seen[k]) { seen[k] = 1; toast(h.status === 'accepted' ? h.to + ' وافق: الطلب #' + h.code + ' صار عليه' : h.status === 'rejected' ? h.to + ' ما وافق على الطلب #' + h.code + '، وانرفع للإدارة تقرر' : h.status === 'admin_done' ? 'الإدارة قررت في الطلب #' + h.code : 'تحدث طلب التحويل #' + h.code, h.status === 'rejected'); } });
    rows.filter(h => h.role === 'out' && h.late).forEach(h => { const k = h.id + ':late'; if (!seen[k]) { seen[k] = 1; toast(h.to + ' ما رد على تحويل الطلب #' + h.code + '، وانرفع للإدارة', true); } });
    hoPut(seen);
    hoPop(act, ring);
  }
  function hoCard(h) {
    const k = KIND[h.kind] || KIND.none;
    if (h.role === 'in') return '<div class="pra-c"><div class="pra-h"><span class="pra-no num">#' + esc(h.code) + '</span><span class="pra-k ' + k[2] + '">' + k[0] + '</span></div>' +
      '<p class="pra-cu"><b>' + esc(h.from) + '</b> يبغى يحوّل لك هالطلب' + (h.customer ? ' (' + esc(h.customer) + ')' : '') + '</p>' + (h.reason ? '<p class="pra-rs">السبب: ' + esc(h.reason) + '</p>' : '') +
      '<p class="pra-how">' + left(h.deadline) + '، بعدها ينرفع للإدارة</p><div class="pra-2"><button class="btn pri" data-hok="' + esc(h.id) + '">أوافق، أجهزه</button><button class="btn" data-hno="' + esc(h.id) + '">ما أقدر</button></div></div>';
    return '<div class="pra-c adm"><div class="pra-h"><span class="pra-no num">#' + esc(h.code) + '</span><span class="pra-k ' + k[2] + '">' + k[0] + '</span></div>' +
      '<p class="pra-cu"><b>' + esc(h.from) + '</b> طلب يحوّله لـ<b>' + esc(h.to) + '</b>، و' + (h.status === 'rejected' ? esc(h.to) + ' <b>ما وافق</b>' + (h.note ? ' (' + esc(h.note) + ')' : '') : esc(h.to) + ' <b>ما رد</b> خلال الوقت') + '</p>' + (h.reason ? '<p class="pra-rs">سبب التحويل: ' + esc(h.reason) + '</p>' : '') +
      '<p class="pra-how">قرارك: مين يجهزه؟</p><div class="pra-2"><button class="btn pri" data-had="' + esc(h.id) + '" data-st="' + esc(h.to_id) + '">يجهزه ' + esc(h.to) + '</button><button class="btn" data-had="' + esc(h.id) + '" data-st="' + esc(h.from_id) + '">يبقى عند ' + esc(h.from) + '</button></div></div>';
  }
  function hoPop(act, ring) {
    let b = document.getElementById('prH');
    if (!act.length) { if (b) b.remove(); return; }
    if (b && !ring && b.dataset.k === act.map(h => h.id + h.status + h.late).join()) return;
    if (!b) { b = document.createElement('div'); b.id = 'prH'; b.className = 'pra'; b.setAttribute('role', 'alertdialog'); document.body.appendChild(b); }
    b.dataset.k = act.map(h => h.id + h.status + h.late).join();
    const adm = act.every(h => h.role === 'admin');
    b.innerHTML = '<div class="pra-box"><div class="pra-top' + (adm ? ' adm' : '') + '"><span class="pra-bell" aria-hidden="true"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 7h11l-3-3"/><path d="M17 17H6l3 3"/></svg></span><div><h3>' + (adm ? 'تحويل طلب يحتاج قرار الإدارة' : 'طلب تحويل لك') + '</h3><p>' + (adm ? 'الزميل ما وافق أو ما رد في الوقت' : 'زميلك ما يقدر يجهزه ويبغاه يصير عليك') + '</p></div></div>' +
      '<div class="pra-list">' + act.map(hoCard).join('') + '</div><div class="pra-act"><button class="btn ghost" id="prHL">بعدين</button></div></div>';
    const busyB = x => { x.disabled = true; x.textContent = '…'; };
    b.querySelectorAll('[data-hok]').forEach(x => x.onclick = async () => { busyB(x); try { await call('prep_handover_answer', x.dataset.hok, true); toast('صار الطلب عليك، جهّزه'); } catch (e) { toast(e.userMessage || e.message, true); } check(); });
    b.querySelectorAll('[data-hno]').forEach(x => x.onclick = async () => { const n = prompt('ليش ما تقدر؟ (اختياري، يوصل للإدارة)'); if (n === null) return; busyB(x); try { await call('prep_handover_answer', x.dataset.hno, false, n); toast('انرفع للإدارة تقرر'); } catch (e) { toast(e.userMessage || e.message, true); } check(); });
    b.querySelectorAll('[data-had]').forEach(x => x.onclick = async () => { busyB(x); try { await call('prep_handover_admin', x.dataset.had, x.dataset.st); toast('تم، الطلب انحسم'); } catch (e) { toast(e.userMessage || e.message, true); } check(); });
    b.querySelector('#prHL').onclick = () => b.remove();
    if (ring) { beep(); act.slice(-2).forEach(h => { try { if ('Notification' in window && Notification.permission === 'granted') new Notification(h.role === 'in' ? 'طلب تحويل لك #' + h.code : 'تحويل يحتاج قرارك #' + h.code, { body: h.role === 'in' ? h.from + ' يبغى يحوّل لك الطلب' : 'من ' + h.from + ' إلى ' + h.to, tag: 'ho-' + h.id, icon: 'img/icon-192.png' }); } catch (e) { /* */ } }); b.classList.remove('pra-in'); void b.offsetWidth; b.classList.add('pra-in'); }
  }
  if (window.K) { const reIb = async () => { try { const ib = await call('prep_inbox'); if (ib && ib.rows) hand(ib.rows); } catch (e) { /* */ } }; K.prepAsk = async (code, reason) => { const r = await call('prep_handover_ask', code, reason); await reIb(); return r; }; K.prepHoCancel = async id => { await call('prep_handover_cancel', id); await reIb(); }; }

  function boot() {
    document.addEventListener('kiswa:zid', () => setTimeout(check, 1500));
    document.addEventListener('kiswa:prep', () => setTimeout(check, 300));
    document.addEventListener('visibilitychange', () => { if (!document.hidden) check(); });
    window.addEventListener('hashchange', () => setTimeout(badge, 50));
    setInterval(() => { if (ok()) check(); else if (uid && !me()) { uid = null; list = []; fresh = []; shut(); badge(); } }, 45000);
    let was = false; setInterval(() => { const on = ok(); if (on && !was) check(); if (on && list.length && (!document.querySelector('[data-v=prep] .prbg') || (document.getElementById('menuBtn') && !document.querySelector('#menuBtn .prbg')))) badge(); was = on; }, 2000);
  }
  if (window.K) K.prepCheck = check;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(boot, 0)); else boot();
})();
