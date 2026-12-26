// تنبيه طلبات المتجر الإلكتروني (زد) لمنتجات الصلاة فقط (الجلال والسجاد والشراشف)؛ طلبات الأقمشة ما تنبّه: أول ما يوصل طلب جديد يطلع تنبيه واضح بصوت، فيه وش انطلب ووش انخصم من المخزون
(function () {
  const KEY = 'kiswa-zid-seen', ROLES = ['admin', 'accountant', 'warehouse'];
  let since = null, uid = null, busy = false, queue = [], timer = null;
  const get = () => { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { return {}; } };
  const put = v => { try { const o = get(); o[uid] = v; localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) { /* */ } };
  const QK = 'kiswa-zid-q', saveQ = () => { try { localStorage.setItem(QK, JSON.stringify({ u: uid, q: queue })); } catch (e) { /* */ } };
  const loadQ = () => { try { const o = JSON.parse(localStorage.getItem(QK) || 'null'); return o && o.u === uid ? o.q || [] : []; } catch (e) { return []; } };
  // رقم على أيقونة البرنامج (المثبّت على الجهاز) وعلى أيقونة التبويب في المتصفح
  const ICONS = [...document.querySelectorAll('link[rel=icon]')].map(l => [l, l.href]); let favImg = null;
  function badge(n) {
    try { if (n && navigator.setAppBadge) navigator.setAppBadge(n).catch(() => { }); else if (!n && navigator.clearAppBadge) navigator.clearAppBadge().catch(() => { }); } catch (e) { /* */ }
    if (!n) { ICONS.forEach(([l, h]) => { l.href = h; }); return; }
    const draw = () => {
      const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); x.drawImage(favImg, 0, 0, 64, 64);
      const t = n > 9 ? '9+' : String(n); x.beginPath(); x.arc(44, 20, 19, 0, Math.PI * 2); x.fillStyle = '#d93025'; x.fill(); x.lineWidth = 3; x.strokeStyle = '#fff'; x.stroke();
      x.fillStyle = '#fff'; x.font = 'bold ' + (t.length > 1 ? 20 : 26) + 'px system-ui,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, 44, 21);
      const u = c.toDataURL('image/png'); ICONS.forEach(([l]) => { l.href = u; });
    };
    if (favImg && favImg.complete) return draw(); favImg = new Image(); favImg.onload = draw; favImg.src = 'img/app-192.png';
  }
  const ok = () => window.API && API.live && API.me && API.me() && ROLES.includes(API.me().role);
  const nameOf = sku => { const s = API.state && API.state(); const p = s && s.products.find(x => x.sku === sku); return p ? p.name : sku; };

  async function check() {
    if (busy || !ok()) return; busy = true;
    try {
      const me = API.me(); if (uid !== me.id) { uid = me.id; queue = loadQ(); if (queue.length) paint(false); since = get()[uid] || null; if (!since) { since = (await API.zidLast()) || new Date().toISOString(); put(since); } }
      const rows = await API.zidNew(since);
      if (rows.length) { since = rows[rows.length - 1].created_at; put(since); const mine = rows.filter(r => !r.cancelled && (r.lines || []).some(l => (l.parts || []).length)); mine.forEach(r => { if (!queue.some(q => q.code === r.code)) queue.push(r); }); if (mine.length) paint(true); }
    } catch (e) { /* يحاول بالدورة الجاية */ } finally { busy = false; }
  }

  function beep() {
    try {
      const A = window.AudioContext || window.webkitAudioContext; if (!A) return; const c = new A();
      [[880, 0], [1175, .18], [1568, .36], [880, .9], [1175, 1.08], [1568, 1.26]].forEach(([f, t]) => {
        const o = c.createOscillator(), g = c.createGain(); o.type = 'sine'; o.frequency.value = f; o.connect(g); g.connect(c.destination);
        g.gain.setValueAtTime(0, c.currentTime + t); g.gain.linearRampToValueAtTime(.35, c.currentTime + t + .02); g.gain.exponentialRampToValueAtTime(.001, c.currentTime + t + .3);
        o.start(c.currentTime + t); o.stop(c.currentTime + t + .32);
      });
      setTimeout(() => c.close(), 2200);
    } catch (e) { /* */ }
    try { if (navigator.vibrate) navigator.vibrate([300, 150, 300, 150, 500]); } catch (e) { /* */ }
  }
  function sysNote(o) {
    try {
      if (!('Notification' in window) || Notification.permission !== 'granted') return;
      const items = (o.lines || []).map(l => l.name + ' ×' + l.qty).join('، ');
      const n = new Notification('طلب جديد من المتجر #' + o.code, { body: items || 'افتح البرنامج للتفاصيل', tag: 'zid-' + o.code, requireInteraction: true, icon: 'img/icon-192.png' });
      n.onclick = () => { window.focus(); openList(); n.close(); };
    } catch (e) { /* */ }
  }

  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const num = n => String(+(+n).toFixed(2));
  const when = t => { try { return new Date(t).toLocaleString('en-GB', { hour: 'numeric', minute: '2-digit', hour12: true, day: 'numeric', month: 'numeric', timeZone: 'Asia/Riyadh' }).replace(',', ''); } catch (e) { return ''; } };

  function card(o) {
    const lines = (o.lines || []).map(l => '<li><div class="za-ln"><b>' + esc(l.name) + '</b><span class="za-q">×' + num(l.qty) + '</span></div>' +
      ((l.parts || []).length ? '<div class="za-pt">' + l.parts.map(x => '<span>' + esc(nameOf(x.sku)) + ' <b>−' + num(x.q) + '</b></span>').join('') + '</div>' : '') + '</li>').join('');
    const un = '';
    return '<div class="za-c"><div class="za-h"><span class="za-no">طلب #' + esc(o.code) + '</span><span class="za-t">' + esc(when(o.at)) + (o.status ? ' · ' + esc(o.status) : '') + '</span></div>' +
      (lines ? '<ul class="za-ls">' + lines + '</ul>' : '<p class="za-e">ما وصلت تفاصيل الأصناف</p>') + un + '</div>';
  }
  function openList() {
    const ui = (window.K && K.App && K.App.ui) || {}; ui.stTab = 'mv'; ui.stLg = 'z'; ui.ed = null; ui.it = null;
    if (location.hash === '#stock') window.dispatchEvent(new HashChangeEvent('hashchange')); else location.hash = 'stock';
  }
  function close() { queue = []; saveQ(); badge(0); const b = document.getElementById('zidA'); if (b) b.remove(); document.title = document.title.replace(/^\(\d+\) /, ''); }
  function paint(fresh) {
    let b = document.getElementById('zidA'); if (!queue.length) return close();
    if (!b) { b = document.createElement('div'); b.id = 'zidA'; b.className = 'za'; b.setAttribute('role', 'alertdialog'); b.setAttribute('aria-live', 'assertive'); document.body.appendChild(b); }
    const n = queue.length, perm = 'Notification' in window && Notification.permission === 'default';
    b.innerHTML = '<div class="za-box"><div class="za-top"><span class="za-bell" aria-hidden="true"><svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/></svg></span><div><h3>' + (n === 1 ? 'طلب جديد من المتجر الإلكتروني' : n + ' طلبات جديدة من المتجر الإلكتروني') + '</h3><p>انخصم تلقائياً من المستودع الرئيسي. تأكد إن الأصناف صحيحة قبل التجهيز.</p></div></div>' +
      '<div class="za-list">' + queue.map(card).join('') + '</div>' +
      '<div class="za-act"><button class="btn pri" id="zaOk">تم، شفته</button><button class="btn" id="zaGo">طلبات زد</button>' + (perm ? '<button class="btn ghost" id="zaPerm">فعّل إشعارات الجهاز</button>' : '') + '</div></div>';
    b.querySelector('#zaOk').onclick = close;
    b.querySelector('#zaGo').onclick = () => { close(); openList(); };
    const pb = b.querySelector('#zaPerm'); if (pb) pb.onclick = async () => { try { await Notification.requestPermission(); } catch (e) { /* */ } paint(false); };
    saveQ(); badge(n);
    document.title = '(' + n + ') ' + document.title.replace(/^\(\d+\) /, '');
    if (fresh) { beep(); queue.slice(-3).forEach(sysNote); b.classList.remove('za-in'); void b.offsetWidth; b.classList.add('za-in'); }
  }

  function boot() {
    if (!window.API || !API.live) return;
    API.onZid = check;
    setInterval(() => { if (ok()) check(); else if (uid && !(API.me && API.me())) { uid = null; close(); } }, 120000);
    let was = false; setInterval(() => { const on = ok(); if (on && !was) check(); was = on; }, 2000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) check(); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(boot, 0)); else boot();
})();
