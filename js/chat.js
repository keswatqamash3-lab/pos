// شات الموظفين: خاص بين أي اثنين، قروب لكل فرع، وقروب للكل.
// نص وصور وملفات ورسائل صوتية، رد على رسالة، تفاعل بإيموجي، علامات القراءة، و«يكتب الحين…».
// إشعار على الجوال مع كل رسالة، والمالك يشوف كل المحادثات للإشراف.
(function () {
  'use strict';
  const { $, $$, esc, me, toast, modal, icon, App, Views } = K;
  const C = { list: null, people: [], admin: false, room: null, msgs: [], busy: false, err: '', q: '', n: 0, urls: {}, older: true, shown: new Set(), seen: [], typing: {}, reply: null, newBelow: 0, polled: false, animate: false };
  const EMO = ['❤️', '👍', '😂', '😮', '🙏', '🔥'];
  const TONES = [['#e8eef4', '#4a6b87'], ['#efe9f5', '#6b5587'], ['#e9f3ee', '#3f7558'], ['#f6ece6', '#8a5a3c'], ['#f3eef0', '#8a4a62'], ['#eef1e6', '#5e6a38'], ['#e8f1f3', '#3d6f7a'], ['#f4efe4', '#7a6330']];
  const tone = k => { let h = 0; for (const c of String(k || '')) h = (h * 31 + c.charCodeAt(0)) >>> 0; return TONES[h % TONES.length]; };
  const GROUP_IC = k => { const t = tone(k); return '<span class="chav grp" style="--a:' + t[0] + ';--b:' + t[1] + '">' + icon('users') + '</span>'; };
  const ini = n => esc(String(n || '؟').trim().charAt(0));
  const av = (name, photo, cls, key) => { const t = tone(key || name); return '<span class="chav' + (cls ? ' ' + cls : '') + '" style="--a:' + t[0] + ';--b:' + t[1] + '">' + (photo ? '<img src="' + esc(photo) + '" alt="" loading="lazy">' : ini(name)) + '</span>'; };
  const hm = d => new Date(d).toLocaleTimeString('ar-SA-u-nu-latn', { hour: 'numeric', minute: '2-digit' });
  const dayKey = d => new Date(d).toDateString();
  const dayName = d => { const t = new Date(d), n = new Date(), y = new Date(); y.setDate(n.getDate() - 1); return t.toDateString() === n.toDateString() ? 'اليوم' : t.toDateString() === y.toDateString() ? 'أمس' : t.toLocaleDateString('ar-SA-u-nu-latn-ca-gregory', { weekday: 'long', day: 'numeric', month: 'long' }); };
  const when = d => { if (!d) return ''; return new Date(d).toDateString() === new Date().toDateString() ? hm(d) : dayName(d); };
  const kb = b => b > 1048576 ? (b / 1048576).toFixed(1) + ' ميجا' : Math.max(1, Math.round(b / 1024)) + ' كيلو';
  const mmss = s => { s = Math.max(0, Math.round(s || 0)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  const room = () => (C.list || []).find(r => r.id === C.room);
  const title = r => r ? (r.kind === 'dm' && r.pair ? r.pair : r.title || '') : '';
  const first = n => String(n || '').split(' ')[0];
  const emojiOnly = t => !!t && t.length <= 12 && /^(\p{Extended_Pictographic}|\p{Emoji_Component}|\u200d|\ufe0f|\s)+$/u.test(t) && /\p{Extended_Pictographic}/u.test(t);
  const linkify = t => esc(t).replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" target="_blank" rel="noopener">$1</a>');
  const quoteText = q => q.deleted ? 'انحذفت هالرسالة' : q.kind === 'image' ? '📷 صورة' : q.kind === 'voice' ? '🎤 رسالة صوتية' : q.kind === 'file' ? '📎 ' + (q.name || 'ملف') : (q.body || '');
  const reduce = matchMedia('(prefers-reduced-motion:reduce)');

  // ---------- أصوات خفيفة ----------
  let AC = null;
  function tone2(notes, vol) {
    try { if (K.opt && K.opt().sound === false) return; const A = window.AudioContext || window.webkitAudioContext; if (!A) return; AC = AC || new A(); if (AC.state === 'suspended') AC.resume();
      notes.forEach(([f, t, d]) => { const o = AC.createOscillator(), g = AC.createGain(); o.type = 'sine'; o.frequency.value = f; o.connect(g); g.connect(AC.destination); const s = AC.currentTime + t; g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(vol, s + .015); g.gain.exponentialRampToValueAtTime(.001, s + (d || .3)); o.start(s); o.stop(s + (d || .3) + .05); });
    } catch (e) { /* */ }
  }
  const chime = () => tone2([[880, 0], [1320, .12]], .12);
  const pop = () => tone2([[660, 0, .12], [990, .05, .14]], .06);

  // ---------- التحميل ----------
  async function loadList(quiet) {
    try { const d = await API.chat.list(); C.list = d.rooms || []; C.people = d.people || []; C.admin = !!d.admin; C.err = ''; }
    catch (e) { C.err = e.userMessage || e.message; C.list = C.list || []; }
    paintBadge(); if (!quiet && App.view === 'chat') paintList();
  }
  async function loadSeen() { const id = C.room; if (!id) return; try { const s = await API.chat.seen(id); if (C.room === id) { C.seen = s || []; paintTicks(); } } catch (e) { /* */ } }
  async function loadMsgs(newOnly) {
    const id = C.room; if (!id) return;
    try {
      const L = await API.chat.msgs(id);
      if (C.room !== id) return;
      const had = new Set(C.msgs.filter(m => !m.sending).map(m => m.id)), add = L.filter(m => !had.has(m.id));
      if (C.msgs.some(m => m.sending)) add.filter(m => m.sender_id === me().id).forEach(m => C.shown.add(m.id));
      const box = $('#chMsgs'), near = !box || box.scrollHeight - box.scrollTop - box.clientHeight < 160;
      if (!newOnly || !C.msgs.length) { C.msgs = L; C.older = L.length >= 60; }
      else { C.msgs = C.msgs.filter(m => !m.sending).map(m => L.find(x => x.id === m.id) || m).concat(add); }
      const theirs = add.filter(m => m.sender_id !== me().id);
      if (newOnly && theirs.length) { if (near) chime(); else C.newBelow += theirs.length; }
      paintMsgs(!newOnly || (near && add.length > 0));
      const last = C.msgs.length ? C.msgs[C.msgs.length - 1].id : 0; const r = room();
      if (last && r && r.member && !document.hidden && near) { API.chat.read(id, last).catch(() => { }); if (r.unread) { r.unread = 0; paintList(); paintBadge(); } }
      loadSeen();
    } catch (e) { toast(e.userMessage || e.message, true); }
  }
  async function loadOlder() {
    const id = C.room; if (!id || !C.msgs.length || !C.older) return;
    const box = $('#chMsgs'); const h = box ? box.scrollHeight : 0;
    try {
      const L = await API.chat.msgs(id, C.msgs[0].id); if (C.room !== id) return;
      L.forEach(m => C.shown.add(m.id)); C.older = L.length >= 60; C.msgs = L.concat(C.msgs); paintMsgs(false);
      if (box) box.scrollTop = box.scrollHeight - h;
    } catch (e) { /* */ }
  }

  // ---------- الرقم على الأيقونة ----------
  function paintBadge() {
    const n = C.list ? C.list.filter(r => r.member).reduce((a, r) => a + (+r.unread || 0), 0) : C.n; C.n = n; K.chatN = n;
    $$('[data-v=chat]').forEach(a => { let b = a.querySelector('.chbg'); if (!n) { if (b) b.remove(); return; } if (!b) { b = document.createElement('b'); b.className = 'chbg num'; a.appendChild(b); } const s = String(n > 99 ? '99+' : n); if (b.textContent !== s) { b.textContent = s; b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump'); } });
    const mb = document.getElementById('menuBtn'); if (mb) { let d = mb.querySelector('.chdot'); if (!n) { if (d) d.remove(); } else if (!d) { d = document.createElement('b'); d.className = 'chdot'; mb.appendChild(d); } }
    try { const t = n + (K.prepBadge || 0); if (t && navigator.setAppBadge) navigator.setAppBadge(t).catch(() => { }); else if (!t && navigator.clearAppBadge) navigator.clearAppBadge().catch(() => { }); } catch (e) { /* */ }
  }
  async function pollUnread() {
    try { if (!me() || document.hidden) return; if (App.view === 'chat') return loadList(); const n = await API.chat.unread(); if (n > C.n && C.polled) chime(); C.polled = true; C.n = n; C.list = null; paintBadge(); } catch (e) { /* قبل الدخول أو بدون نت */ }
  }

  // ---------- القائمة ----------
  function typingIn(rid) { const t = C.typing[rid]; if (!t) return null; const names = Object.keys(t).filter(k => k.charAt(0) !== '_' && t[k].until > Date.now()).map(k => t[k].n); return names.length ? names : null; }
  const dots = '<i></i><i></i><i></i>';
  function rowHTML(r, i) {
    const ty = typingIn(r.id);
    const last = ty ? '<em class="chtyl">' + esc(ty.join('، ')) + ' يكتب' + dots + '</em>' : r.last_text ? (r.kind !== 'dm' && r.last_by_name ? esc(first(r.last_by_name)) + ': ' : '') + esc(r.last_text) : r.kind === 'dm' ? 'ابدأ المحادثة' : 'ما فيه رسائل بعد';
    return '<button type="button" class="chrow' + (r.id === C.room ? ' on' : '') + (r.unread ? ' unr' : '') + '" data-room="' + r.id + '" style="--i:' + (i || 0) + '">' +
      (r.kind === 'dm' && !r.pair ? av(r.title, r.photo, '', r.other) : r.kind === 'dm' ? '<span class="chav grp watch">' + icon('eye') + '</span>' : GROUP_IC(r.id)) +
      '<span class="chrm"><span class="chrt"><b>' + esc(title(r)) + '</b><time>' + esc(when(r.last_at)) + '</time></span><span class="chrl"><span>' + last + '</span>' + (r.unread ? '<i class="num">' + r.unread + '</i>' : '') + '</span></span></button>';
  }
  function listHTML() {
    if (!C.list) return '<div class="chskel">' + '<span></span>'.repeat(6) + '</div>';
    const q = C.q.trim(), f = r => !q || title(r).includes(q); let i = 0;
    const groups = C.list.filter(r => r.kind !== 'dm' && f(r)), mine = C.list.filter(r => r.kind === 'dm' && r.member && f(r)), watch = C.list.filter(r => r.kind === 'dm' && !r.member && f(r));
    const ppl = q ? C.people.filter(p => p.name.includes(q) && !mine.some(r => r.other === p.id)) : [];
    return (C.err ? '<div class="card bad">' + esc(C.err) + '</div>' : '') +
      (groups.length ? '<h4 class="chsec">القروبات</h4>' + groups.map(r => rowHTML(r, i++)).join('') : '') +
      (mine.length ? '<h4 class="chsec">الرسائل الخاصة</h4>' + mine.map(r => rowHTML(r, i++)).join('') : '') +
      (ppl.length ? '<h4 class="chsec">موظفين</h4>' + ppl.map(p => '<button type="button" class="chrow" data-dm="' + p.id + '" style="--i:' + (i++) + '">' + av(p.name, p.photo, '', p.id) + '<span class="chrm"><span class="chrt"><b>' + esc(p.name) + '</b></span><span class="chrl"><span>' + esc(p.branch || '') + '</span></span></span></button>').join('') : '') +
      (watch.length ? '<h4 class="chsec">محادثات الموظفين <small>للإشراف</small></h4>' + watch.map(r => rowHTML(r, i++)).join('') : '') +
      (!groups.length && !mine.length && !ppl.length && !watch.length ? '<div class="chempty">ما لقيت أحد بهالاسم</div>' : '');
  }
  function paintList() { const l = $('#chList'); if (!l) return; const intro = l.classList.contains('intro') && !!C.list; l.innerHTML = listHTML(); if (intro) { l.classList.add('go'); setTimeout(() => l.classList.remove('intro', 'go'), 900); } bindList(); }

  // ---------- الرسائل ----------
  const WAVE = id => { let h = ((+id || 7) * 2654435761) >>> 0; return Array.from({ length: 30 }, (_, i) => { h = (h * 1103515245 + 12345) >>> 0; const b = .25 + (h % 1000) / 1000 * .75; return Math.round(b * (0.55 + 0.45 * Math.abs(Math.sin(i / 3.1))) * 100) / 100; }); };
  function ticks(m) {
    if (m.sending) return '<span class="chtk wait" title="جاري الإرسال"><svg viewBox="0 0 16 16"><circle cx="8" cy="8" r="6"/><path d="M8 5v3.2l2 1.3"/></svg></span>';
    const others = C.seen || [], read = others.filter(o => o.last >= m.id).length, all = others.length > 0 && read === others.length;
    const t = all ? (others.length > 1 ? 'قرأها الكل' : 'انقرت') : read ? 'قرأها ' + read + ' من ' + others.length : 'انرسلت';
    return '<span class="chtk' + (all ? ' read' : read ? ' part' : '') + '" title="' + t + '"><svg viewBox="0 0 20 16"><path d="M1.5 8.5 5.5 12.5 13 4"/>' + (read ? '<path class="t2" d="M7.5 12.2 8 12.5 15.5 4"/>' : '') + '</svg></span>';
  }
  function bodyHTML(m) {
    if (m.deleted) return '<span class="chdel">' + icon('trash') + 'انحذفت هالرسالة</span>';
    const rep = m.reply ? '<button type="button" class="chq2" data-jump="' + m.reply.id + '" style="--qa:' + tone(m.reply.sender_id)[1] + '"><b>' + esc(m.reply.sender_id === me().id ? 'أنت' : first(m.reply.sender)) + '</b><span>' + esc(quoteText(m.reply)) + '</span></button>' : '';
    if (m.kind === 'image') return rep + '<button type="button" class="chimg" data-img="' + esc(m.path) + '"><span class="chimgph"></span></button>' + (m.body ? '<p>' + linkify(m.body) + '</p>' : '');
    if (m.kind === 'voice') return rep + '<div class="chvoice" data-voice="' + esc(m.path) + '" data-dur="' + (+m.dur || 0) + '"><button type="button" class="chplay" aria-label="تشغيل">' + icon('play') + '</button><span class="chwave">' + WAVE(m.id).map(v => '<i style="--h:' + v + '"></i>').join('') + '</span><button type="button" class="chspd" title="السرعة">1×</button><span class="chdur">' + mmss(m.dur) + '</span></div>';
    if (m.kind === 'file') return rep + '<button type="button" class="chfile" data-file="' + esc(m.path) + '"><span class="chfic">' + icon('file') + '<small>' + esc(((m.name || '').split('.').pop() || '').slice(0, 4).toUpperCase()) + '</small></span><span><b>' + esc(m.name || 'ملف') + '</b><small>' + (m.size ? kb(m.size) : '') + '</small></span>' + icon('down') + '</button>' + (m.body ? '<p>' + linkify(m.body) + '</p>' : '');
    return rep + (emojiOnly(m.body) ? '<p class="chemo">' + esc(m.body) + '</p>' : '<p>' + linkify(m.body || '') + '</p>');
  }
  function msgHTML(m, i) {
    const prev = C.msgs[i - 1], next = C.msgs[i + 1], mine = m.sender_id === me().id, r = room(), grp = r && (r.kind !== 'dm' || r.pair);
    const near = (a, b) => Math.abs(Date.parse(a.created_at) - Date.parse(b.created_at)) < 5 * 60e3;
    const newDay = !prev || dayKey(prev.created_at) !== dayKey(m.created_at);
    const chain = !newDay && prev && prev.sender_id === m.sender_id && near(m, prev);
    const tail = !next || next.sender_id !== m.sender_id || !near(m, next) || dayKey(next.created_at) !== dayKey(m.created_at);
    const fresh = !C.shown.has(m.id); C.shown.add(m.id);
    const emo = !m.deleted && m.kind === 'text' && emojiOnly(m.body);
    const reacts = m.reacts && m.reacts.length ? '<div class="chrx">' + m.reacts.map(x => '<button type="button" class="' + (x.mine ? 'on' : '') + '" data-rx="' + esc(x.e) + '" title="' + esc(x.who || '') + '">' + esc(x.e) + (x.n > 1 ? '<b>' + x.n + '</b>' : '') + '</button>').join('') + '</div>' : '';
    return (newDay ? '<div class="chday"><span>' + esc(dayName(m.created_at)) + '</span></div>' : '') +
      '<div class="chm' + (mine ? ' mine' : '') + (chain ? ' chain' : '') + (tail ? ' tail' : '') + (fresh && C.animate ? ' new' : '') + (emo ? ' emo' : '') + (m.sending ? ' sending' : '') + (reacts ? ' hasrx' : '') + '" data-id="' + m.id + '">' +
      (!mine && grp ? (tail ? av(m.sender, m.photo, 'sm', m.sender_id) : '<span class="chav sp"></span>') : '') +
      '<div class="chb">' + (!mine && grp && !chain ? '<b class="chwho" style="color:' + tone(m.sender_id)[1] + '">' + esc(m.sender) + '</b>' : '') + bodyHTML(m) +
      '<span class="chmeta">' + esc(hm(m.created_at)) + (mine && !m.deleted ? ticks(m) : '') + '</span>' + reacts + '</div>' +
      (!m.deleted && !m.sending && r && r.member ? '<div class="chact"><button type="button" data-act="react" aria-label="تفاعل">🙂</button><button type="button" data-act="reply" aria-label="رد">' + icon('back') + '</button></div>' : '') +
      '</div>';
  }
  function paneHTML() {
    const r = room();
    if (!r) return '<div class="chnone"><div class="chnart"><span></span><span></span><span></span>' + icon('chat') + '</div><b>اختر محادثة</b><span>أو ابحث عن موظف وابدأ معه</span></div>';
    const sub = (r.kind === 'all' ? 'قروب كل الموظفين' : r.kind === 'branch' ? 'قروب الفرع' : r.pair ? 'محادثة خاصة بين موظفين' : (C.people.find(p => p.id === r.other) || {}).branch || '') + (C.admin ? '' : ' · المحادثات تحت إشراف الإدارة');
    return '<header class="chhd"><button type="button" class="btn ib chback" id="chBack" aria-label="رجوع">' + icon('back') + '</button>' +
      (r.kind === 'dm' && !r.pair ? av(r.title, r.photo, '', r.other) : GROUP_IC(r.id)) + '<div class="chht"><b>' + esc(title(r)) + '</b><small id="chSub" data-sub="' + esc(sub) + '">' + esc(sub) + '</small></div></header>' +
      '<div class="chmsgs" id="chMsgs" role="log" aria-live="polite"></div>' +
      '<button type="button" class="chdown" id="chDown" hidden aria-label="آخر الرسائل"><svg viewBox="0 0 24 24"><path d="m6 9 6 6 6-6"/></svg><b id="chDownN" hidden></b></button>' +
      (r.member ? '<form class="chin" id="chForm" autocomplete="off"><div class="chrep" id="chRep" hidden></div>' +
        '<div class="chemopad" id="chEmoPad" hidden>' + ['😀', '😂', '😍', '🥰', '😎', '🤝', '👏', '🙏', '👍', '👌', '💪', '❤️', '🔥', '🎉', '✅', '⭐', '☕', '🌙', '🕌', '📦', '🧾', '💰', '📷', '⏰'].map(e => '<button type="button">' + e + '</button>').join('') + '</div>' +
        '<div class="chrow2"><label class="btn ib chatt" aria-label="إرفاق صورة أو ملف">' + icon('clip') + '<input type="file" id="chFile" hidden accept="image/*,application/pdf,.doc,.docx,.xls,.xlsx,.txt,.csv"></label>' +
        '<div class="chtxtw"><textarea id="chTxt" rows="1" maxlength="4000" placeholder="اكتب رسالة…" dir="auto"></textarea><button type="button" class="chemob" id="chEmo" aria-label="إيموجي">🙂</button></div>' +
        '<span class="chsm"><button type="button" class="btn ib chmic" id="chMic" aria-label="رسالة صوتية">' + icon('mic') + '</button><button type="submit" class="btn pri ib chsend" id="chSend" aria-label="إرسال">' + icon('send') + '</button></span>' +
        '<div class="chrec" id="chRec" hidden><button type="button" class="btn ib ghost" id="chRecX" aria-label="إلغاء التسجيل">' + icon('trash') + '</button><span class="chrdot"></span><span id="chRecT" class="num">0:00</span><canvas id="chViz" width="240" height="36"></canvas><button type="button" class="btn pri ib" id="chRecS" aria-label="إرسال التسجيل">' + icon('send') + '</button></div></div></form>'
        : '<div class="chro">' + icon('eye') + 'تشوف هالمحادثة للإشراف فقط</div>');
  }
  function paintMsgs(stick) {
    const box = $('#chMsgs'); if (!box) return; const near = box.scrollHeight - box.scrollTop - box.clientHeight < 140;
    const ty = typingIn(C.room), r = room();
    box.innerHTML = (C.older && C.msgs.length >= 60 ? '<button type="button" class="btn sm ghost chmore" id="chMore">رسائل أقدم</button>' : '') +
      (C.msgs.length ? C.msgs.map(msgHTML).join('') : '<div class="chhello"><span>👋</span><b>' + (r && r.member ? 'ابدأ السالفة' : 'ما فيه رسائل') + '</b>' + (r && r.member ? '<small>اكتب أول رسالة، أو أرسل صورة أو رسالة صوتية</small>' : '') + '</div>') +
      (ty ? '<div class="chm chtyping"><div class="chb">' + dots + '</div><small>' + esc(ty.join('، ')) + '</small></div>' : '');
    if (stick || near) { box.scrollTop = box.scrollHeight; C.newBelow = 0; }
    bindMsgs(box); paintDown(); paintSub();
  }
  function paintTicks() {
    C.msgs.forEach(m => {
      if (m.sender_id !== me().id || m.deleted || m.sending) return;
      const el = $('#chMsgs .chm[data-id="' + m.id + '"] .chtk'); if (!el) return;
      const w = document.createElement('span'); w.innerHTML = ticks(m); const n = w.firstChild;
      if (n.className !== el.className) { n.classList.add('flip'); el.replaceWith(n); }
    });
  }
  function paintDown() {
    const box = $('#chMsgs'), b = $('#chDown'), n = $('#chDownN'); if (!box || !b) return;
    const far = box.scrollHeight - box.scrollTop - box.clientHeight > 220; b.hidden = !far;
    if (n) { n.hidden = !C.newBelow; n.textContent = C.newBelow; }
  }
  function paintSub() {
    const s = $('#chSub'); if (!s) return; const ty = typingIn(C.room);
    if (ty) { s.innerHTML = '<em class="chtyl">' + esc(ty.join('، ')) + ' يكتب' + dots + '</em>'; s.classList.add('ty'); }
    else if (s.classList.contains('ty')) { s.textContent = s.dataset.sub; s.classList.remove('ty'); }
  }

  Views.chat = () => {
    setTimeout(mode);
    if (!C.list && !C.busy) { C.busy = true; setTimeout(async () => { await loadList(true); C.busy = false; if (!C.room && App.chatRoom) C.room = App.chatRoom; if (App.view === 'chat') { paintList(); openRoom(C.room, true); } }); }
    if (App.chatRoom) { C.room = App.chatRoom; }
    return '<div class="ch' + (C.room ? ' open' : '') + '" id="chWrap"><aside class="chside"><div class="chsh"><h1>المحادثات</h1><button type="button" class="btn ib chnew" id="chNew" aria-label="محادثة جديدة" title="محادثة جديدة">' + icon('plus') + '</button></div>' +
      '<label class="chq">' + icon('search') + '<input id="chQ" placeholder="ابحث عن محادثة أو موظف" value="' + esc(C.q) + '" autocomplete="off"></label><div class="chlist intro" id="chList">' + listHTML() + '</div></aside>' +
      '<section class="chpane" id="chPane">' + paneHTML() + '</section></div>';
  };
  Views.chat_bind = m => {
    App.chatRoom = null;
    const q = $('#chQ', m); q.oninput = () => { C.q = q.value; paintList(); };
    $('#chNew', m).onclick = pickPerson;
    bindList(); bindPane();
    if (C.list) { const l = $('#chList'); if (l) { l.classList.add('go'); setTimeout(() => l.classList.remove('intro', 'go'), 900); } }
    if (C.room && C.list) openRoom(C.room, true);
    if (C.list) loadList();
  };

  function bindList() {
    $$('#chList [data-room]').forEach(b => b.onclick = () => openRoom(b.dataset.room));
    $$('#chList [data-dm]').forEach(b => b.onclick = () => startDm(b.dataset.dm));
  }
  async function startDm(id) {
    try { const rid = await API.chat.dm(id); await loadList(true); C.q = ''; const q = $('#chQ'); if (q) q.value = ''; paintList(); openRoom(rid); } catch (e) { toast(e.userMessage || e.message, true); }
  }
  function pickPerson() {
    const P = C.people;
    const d = modal('<h2>محادثة جديدة</h2><input id="pq" placeholder="اسم الموظف" autocomplete="off" style="margin-bottom:10px"><div class="chpick chlist intro go" id="pl">' +
      P.map((p, i) => '<button type="button" class="chrow" data-p="' + p.id + '" data-n="' + esc(p.name) + '" style="--i:' + i + '">' + av(p.name, p.photo, '', p.id) + '<span class="chrm"><span class="chrt"><b>' + esc(p.name) + '</b></span><span class="chrl"><span>' + esc(p.branch || '') + '</span></span></span></button>').join('') +
      (P.length ? '' : '<div class="chempty">ما فيه موظفين لهم حساب دخول غيرك</div>') + '</div><div class="row end"><button class="btn" data-close>إغلاق</button></div>');
    const pq = $('#pq', d.el); pq.oninput = () => $$('[data-p]', d.el).forEach(b => { b.hidden = !!pq.value.trim() && !b.dataset.n.includes(pq.value.trim()); });
    $$('[data-p]', d.el).forEach(b => b.onclick = () => { d.close(); startDm(b.dataset.p); });
  }
  function openRoom(id, force) {
    if (!id) return; const changed = C.room !== id; C.room = id;
    const w = $('#chWrap'); if (!w) return; w.classList.add('open');
    $$('#chList .chrow').forEach(b => b.classList.toggle('on', b.dataset.room === id));
    if (changed || force || !$('#chMsgs')) {
      C.msgs = []; C.older = true; C.seen = []; C.reply = null; C.newBelow = 0; C.animate = false;
      const p = $('#chPane'); p.innerHTML = paneHTML(); p.classList.remove('swap'); void p.offsetWidth; p.classList.add('swap'); bindPane();
    }
    if (!room() && C.list) { C.room = null; $('#chPane').innerHTML = paneHTML(); return; }
    paintMsgs(true); loadMsgs(false).then(() => { C.animate = true; });
  }
  function closeRoom() { C.room = null; C.msgs = []; C.reply = null; const w = $('#chWrap'); if (w) w.classList.remove('open'); const p = $('#chPane'); if (p) p.innerHTML = paneHTML(); $$('#chList .chrow').forEach(b => b.classList.remove('on')); }

  // ---------- الكتابة والإرسال ----------
  let lastTyping = 0;
  const sayTyping = () => { if (C.room && Date.now() - lastTyping > 2500) { lastTyping = Date.now(); API.chat.typing(C.room).catch(() => { }); } };
  function bindPane() {
    const bk = $('#chBack'); if (bk) bk.onclick = closeRoom;
    const box = $('#chMsgs');
    if (box) box.onscroll = () => {
      if (box.scrollHeight - box.scrollTop - box.clientHeight < 60 && C.newBelow) { C.newBelow = 0; const r = room(), last = C.msgs.length ? C.msgs[C.msgs.length - 1].id : 0; if (r && r.member && last && typeof last === 'number') API.chat.read(C.room, last).catch(() => { }); }
      paintDown();
    };
    const dn = $('#chDown'); if (dn) dn.onclick = () => { const b = $('#chMsgs'); if (b) b.scrollTo({ top: b.scrollHeight, behavior: reduce.matches ? 'auto' : 'smooth' }); };
    const f = $('#chForm'); if (!f) return;
    const t = $('#chTxt'), sm = $('.chsm', f);
    const sync = () => { t.style.height = 'auto'; t.style.height = Math.min(t.scrollHeight, 140) + 'px'; sm.classList.toggle('has', !!t.value.trim() || !canRec()); };
    t.oninput = () => { sync(); if (t.value.trim()) sayTyping(); };
    sync();
    t.onkeydown = e => {
      if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && matchMedia('(hover:hover)').matches) { e.preventDefault(); f.requestSubmit(); }
      if (e.key === 'Escape' && C.reply) setReply(null);
    };
    f.onsubmit = async e => {
      e.preventDefault(); const body = t.value.trim(); if (!body) return; t.value = ''; sync(); t.focus(); $('#chEmoPad').hidden = true;
      const sb = $('#chSend'); sb.classList.remove('fly'); void sb.offsetWidth; sb.classList.add('fly');
      await post({ kind: 'text', body });
    };
    $('#chFile').onchange = async e => { const x = e.target.files[0]; e.target.value = ''; if (x) await sendFile(x); };
    $('#chMic').onclick = startRec;
    const ep = $('#chEmoPad'); $('#chEmo').onclick = () => { ep.hidden = !ep.hidden; };
    $$('button', ep).forEach(b => b.onclick = () => { const s = t.selectionStart ?? t.value.length, e2 = t.selectionEnd ?? s; t.value = t.value.slice(0, s) + b.textContent + t.value.slice(e2); t.focus(); t.selectionStart = t.selectionEnd = s + b.textContent.length; sync(); });
    paintReply();
  }
  function setReply(m) { C.reply = m ? { id: m.id, sender: m.sender, sender_id: m.sender_id, kind: m.kind, body: m.body, name: m.name, deleted: m.deleted } : null; paintReply(); const t = $('#chTxt'); if (m && t) t.focus(); }
  function paintReply() {
    const r = $('#chRep'); if (!r) return; const q = C.reply; r.hidden = !q; if (!q) return;
    r.innerHTML = '<span class="chrepb" style="--qa:' + tone(q.sender_id)[1] + '"><b>الرد على ' + esc(q.sender_id === me().id ? 'نفسك' : first(q.sender)) + '</b><span>' + esc(quoteText(q)) + '</span></span><button type="button" class="btn ib ghost" id="chRepX" aria-label="إلغاء الرد">' + icon('close') + '</button>';
    r.classList.remove('in'); void r.offsetWidth; r.classList.add('in');
    $('#chRepX').onclick = () => setReply(null);
  }
  async function post(p) {
    const id = C.room; if (!id) return;
    const rq = C.reply; if (rq) p.reply = rq.id; setReply(null);
    const tmp = { id: 'tmp' + Date.now(), sender_id: me().id, sender: me().full_name, kind: p.kind, body: p.body || null, path: p.path || null, name: p.name || null, size: p.size || null, dur: p.dur || null, created_at: new Date().toISOString(), sending: true, reply: rq };
    C.animate = true; C.msgs.push(tmp); paintMsgs(true); pop();
    try { await API.chat.send(Object.assign({ room: id }, p)); }
    catch (e) { C.msgs = C.msgs.filter(m => m !== tmp); paintMsgs(false); toast(e.userMessage || e.message, true); if (p.kind === 'text') { const t = $('#chTxt'); if (t && !t.value) { t.value = p.body; t.dispatchEvent(new Event('input')); } } return; }
    await loadMsgs(true); loadList();
  }
  // الصور تتصغّر قبل الرفع عشان توصل بسرعة
  function shrink(file) {
    return new Promise(ok => {
      if (!/^image\/(jpeg|png|webp|heic|heif)/i.test(file.type)) return ok(null);
      const img = new Image(), u = URL.createObjectURL(file);
      img.onload = () => { const s = Math.min(1, 1600 / Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(u); c.toBlob(b => ok(b), 'image/jpeg', .84); };
      img.onerror = () => { URL.revokeObjectURL(u); ok(null); }; img.src = u;
    });
  }
  async function sendFile(file) {
    const id = C.room; if (!id) return;
    if (file.size > 25 * 1048576) return toast('الملف كبير، الحد 25 ميجا', true);
    const isImg = /^image\//.test(file.type);
    try {
      toast(isImg ? 'جاري إرسال الصورة…' : 'جاري إرسال الملف…');
      let blob = file, ext = (file.name.split('.').pop() || 'bin').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 5) || 'bin', type = file.type;
      if (isImg) { const s = await shrink(file); if (s) { blob = s; ext = 'jpg'; type = 'image/jpeg'; } }
      const path = await API.chat.upload(id, blob, ext, type);
      await post({ kind: isImg ? 'image' : 'file', path, name: file.name, size: blob.size });
    } catch (e) { toast(e.userMessage || e.message, true); }
  }

  // ---------- الرسائل الصوتية مع موجة حيّة ----------
  const canRec = () => !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.MediaRecorder);
  let rec = null;
  async function startRec() {
    if (!canRec()) return toast('جهازك ما يدعم التسجيل الصوتي', true);
    let stream; try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch (e) { return toast('اسمح للبرنامج يستخدم المايك من إعدادات المتصفح', true); }
    const mt = ['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm', 'audio/ogg;codecs=opus'].find(x => MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(x)) || '';
    const mr = new MediaRecorder(stream, mt ? { mimeType: mt } : undefined), parts = [], t0 = Date.now();
    rec = { mr, stream, parts, t0, cancel: false, tick: null, raf: 0 };
    mr.ondataavailable = e => { if (e.data && e.data.size) parts.push(e.data); };
    mr.onstop = async () => {
      stream.getTracks().forEach(x => x.stop()); clearInterval(rec.tick); cancelAnimationFrame(rec.raf); const r = rec; rec = null; showRec(false);
      if (r.cancel) return; const dur = (Date.now() - r.t0) / 1000; if (dur < 1) return toast('التسجيل قصير مرة', true);
      const type = (mr.mimeType || mt || 'audio/webm').split(';')[0], blob = new Blob(parts, { type }), ext = /mp4|aac|m4a/.test(type) ? 'm4a' : /ogg/.test(type) ? 'ogg' : 'webm';
      try { const path = await API.chat.upload(C.room, blob, ext, type); await post({ kind: 'voice', path, size: blob.size, dur: Math.round(dur * 10) / 10 }); } catch (e) { toast(e.userMessage || e.message, true); }
    };
    mr.start(250); showRec(true);
    rec.tick = setInterval(() => { const x = $('#chRecT'); if (x) x.textContent = mmss((Date.now() - t0) / 1000); if (Date.now() - t0 > 5 * 60e3) stopRec(false); sayTyping(); }, 250);
    try { // موجة الصوت وأنت تسجّل
      const A = window.AudioContext || window.webkitAudioContext; AC = AC || new A(); const an = AC.createAnalyser(); an.fftSize = 256; AC.createMediaStreamSource(stream).connect(an);
      const data = new Uint8Array(an.frequencyBinCount), cv = $('#chViz'), cx = cv.getContext('2d'), hist = [], col = getComputedStyle(cv).color || '#4a6b87';
      const draw = () => {
        if (!rec) return; an.getByteTimeDomainData(data); let pk = 0; for (const v of data) pk = Math.max(pk, Math.abs(v - 128)); hist.push(Math.min(1, pk / 50)); if (hist.length > 48) hist.shift();
        cx.clearRect(0, 0, cv.width, cv.height); cx.fillStyle = col; const w = cv.width / 48;
        hist.forEach((v, i) => { const h = Math.max(3, v * cv.height), x = cv.width - (hist.length - i) * w; cx.beginPath(); if (cx.roundRect) cx.roundRect(x + 1, (cv.height - h) / 2, w - 2, h, 2); else cx.rect(x + 1, (cv.height - h) / 2, w - 2, h); cx.fill(); });
        rec.raf = requestAnimationFrame(draw);
      };
      draw();
    } catch (e) { /* بدون موجة */ }
  }
  function stopRec(cancel) { if (!rec) return; rec.cancel = cancel; try { rec.mr.stop(); } catch (e) { /* */ } }
  function showRec(on) {
    const r = $('#chRec'); if (!r) return; r.hidden = !on; const row = $('.chrow2'); if (row) row.classList.toggle('rec', on);
    if (on) { $('#chRecX').onclick = () => stopRec(true); $('#chRecS').onclick = () => stopRec(false); $('#chRecT').textContent = '0:00'; }
  }

  // ---------- قائمة الرسالة: تفاعل، رد، نسخ، حذف ----------
  function msgOf(el) { const c = el.closest('.chm'); return c && C.msgs.find(m => String(m.id) === c.dataset.id); }
  async function react(m, e, el) {
    if (!m || m.sending) return;
    if (el && !reduce.matches) burst(el, e);
    try { await API.chat.react(m.id, e); await loadMsgs(true); } catch (x) { toast(x.userMessage || x.message, true); }
  }
  function burst(el, e) {
    const r = el.getBoundingClientRect(), b = document.createElement('div'); b.className = 'chburst'; b.style.left = (r.left + r.width / 2) + 'px'; b.style.top = (r.top + r.height / 2) + 'px';
    b.innerHTML = '<b>' + esc(e) + '</b>' + Array.from({ length: 8 }, (_, i) => '<i style="--a:' + (i * 45) + 'deg"></i>').join(''); document.body.appendChild(b); setTimeout(() => b.remove(), 900);
  }
  function menu(m, anchor) {
    if (!m || m.deleted || m.sending) return; const mine = m.sender_id === me().id, r = room(), can = r && r.member;
    closeMenu(); const w = document.createElement('div'); w.className = 'chmenu'; w.id = 'chMenu';
    w.innerHTML = (can ? '<div class="chmemo">' + EMO.map((e, i) => '<button type="button" data-e="' + e + '" style="--i:' + i + '">' + e + '</button>').join('') + '</div>' : '') +
      '<div class="chmlist">' + (can ? '<button type="button" data-m="reply">' + icon('back') + 'رد</button>' : '') +
      (m.kind === 'text' ? '<button type="button" data-m="copy">' + icon('clip') + 'نسخ النص</button>' : '') +
      (mine ? '<button type="button" data-m="del" class="bad">' + icon('trash') + 'حذف</button>' : '') + '</div>';
    document.body.appendChild(w);
    const a = anchor.getBoundingClientRect(), mw = w.offsetWidth, mh = w.offsetHeight;
    let top = a.top - mh - 8; if (top < 10) top = Math.min(innerHeight - mh - 10, a.bottom + 8);
    let left = mine ? a.left : a.right - mw; left = Math.max(10, Math.min(innerWidth - mw - 10, left));
    w.style.top = top + 'px'; w.style.left = left + 'px'; w.style.transformOrigin = (a.left + a.width / 2 - left) + 'px ' + (top < a.top ? mh : 0) + 'px';
    requestAnimationFrame(() => w.classList.add('in'));
    $$('[data-e]', w).forEach(b => b.onclick = () => { closeMenu(); react(m, b.dataset.e, anchor); });
    $$('[data-m]', w).forEach(b => b.onclick = async () => {
      closeMenu(); const k = b.dataset.m;
      if (k === 'reply') setReply(m);
      if (k === 'copy') { try { await navigator.clipboard.writeText(m.body || ''); toast('انتسخ النص'); } catch (e) { toast('ما قدر ينسخ', true); } }
      if (k === 'del') {
        const d = modal('<h2>حذف الرسالة؟</h2><p class="mute" style="margin:0">تنشال عند الكل ويبقى مكانها «انحذفت هالرسالة».</p><div class="row end"><button class="btn" data-close>إلغاء</button><button class="btn danger" id="y">حذف</button></div>', { noFocus: true });
        $('#y', d.el).onclick = async () => {
          try { d.close(); const el = $('#chMsgs .chm[data-id="' + m.id + '"]'); if (el && !reduce.matches) { el.classList.add('gone'); await new Promise(x => setTimeout(x, 300)); } await API.chat.del(m.id); toast('انحذفت الرسالة'); loadMsgs(true); }
          catch (e) { toast(e.userMessage || e.message, true); loadMsgs(true); }
        };
      }
    });
    setTimeout(() => { document.addEventListener('pointerdown', outMenu, true); document.addEventListener('keydown', escMenu, true); });
  }
  const outMenu = e => { if (!e.target.closest('#chMenu')) closeMenu(); }, escMenu = e => { if (e.key === 'Escape') closeMenu(); };
  function closeMenu() { const w = document.getElementById('chMenu'); if (w) w.remove(); document.removeEventListener('pointerdown', outMenu, true); document.removeEventListener('keydown', escMenu, true); }

  // ---------- عرض الصور والملفات والصوت + اللمس ----------
  async function url(p) { if (C.urls[p] && C.urls[p].at > Date.now() - 50 * 60e3) return C.urls[p].u; const u = await API.chat.url(p); C.urls[p] = { u, at: Date.now() }; return u; }
  let playing = null;
  function bindMsgs(box) {
    const more = $('#chMore', box); if (more) more.onclick = loadOlder;
    $$('[data-img]', box).forEach(async b => {
      try {
        const u = await url(b.dataset.img); const im = new Image(); im.alt = 'صورة'; im.decoding = 'async';
        im.onload = () => { const stick = box.scrollHeight - box.scrollTop - box.clientHeight < 160; b.innerHTML = ''; b.appendChild(im); b.classList.add('ok'); if (stick) box.scrollTop = box.scrollHeight; }; im.src = u;
        b.onclick = () => lightbox(u, b);
      } catch (e) { b.innerHTML = '<span class="chdel">ما قدرت أفتح الصورة</span>'; }
    });
    $$('[data-file]', box).forEach(b => b.onclick = async () => { try { window.open(await url(b.dataset.file), '_blank', 'noopener'); } catch (e) { toast(e.userMessage || e.message, true); } });
    $$('[data-voice]', box).forEach(v => {
      const btn = $('.chplay', v), bars = $$('.chwave i', v), dl = $('.chdur', v), sp = $('.chspd', v), wave = $('.chwave', v); let a = null, rate = 1;
      const paint = p => { const k = Math.round(p * bars.length); bars.forEach((x, i) => x.classList.toggle('on', i < k)); };
      const stop = () => { if (a) a.pause(); btn.innerHTML = icon('play'); v.classList.remove('playing'); };
      const ensure = async () => {
        if (a) return a; a = new Audio(await url(v.dataset.voice)); a.playbackRate = rate;
        a.ontimeupdate = () => { if (a.duration && isFinite(a.duration)) paint(a.currentTime / a.duration); dl.textContent = mmss(a.currentTime); };
        a.onended = () => { stop(); paint(0); dl.textContent = mmss(+v.dataset.dur); if (playing && playing.v === v) playing = null; };
        return a;
      };
      btn.onclick = async () => {
        try {
          await ensure();
          if (a.paused) { if (playing && playing.v !== v) playing.stop(); playing = { v, stop }; await a.play(); btn.innerHTML = icon('pause'); v.classList.add('playing'); }
          else stop();
        } catch (e) { toast('ما قدرت أشغّل الرسالة الصوتية', true); }
      };
      sp.onclick = () => { rate = rate === 1 ? 1.5 : rate === 1.5 ? 2 : 1; sp.textContent = rate + '×'; if (a) a.playbackRate = rate; };
      wave.onclick = async e => {
        try { await ensure(); const r = wave.getBoundingClientRect(), p = Math.min(1, Math.max(0, (r.right - e.clientX) / r.width));
          const go = () => { if (a.duration && isFinite(a.duration)) { a.currentTime = p * a.duration; paint(p); } }; if (a.readyState < 1) a.addEventListener('loadedmetadata', go, { once: true }); else go();
        } catch (x) { /* */ }
      };
    });
    $$('[data-jump]', box).forEach(b => b.onclick = e => {
      e.stopPropagation(); const el = $('.chm[data-id="' + b.dataset.jump + '"]', box); if (!el) return toast('الرسالة قديمة، افتح «رسائل أقدم»');
      el.scrollIntoView({ behavior: reduce.matches ? 'auto' : 'smooth', block: 'center' }); el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash');
    });
    $$('.chrx button', box).forEach(b => b.onclick = e => { e.stopPropagation(); const r = room(); if (r && r.member) react(msgOf(b), b.dataset.rx, b); });
    $$('.chact [data-act]', box).forEach(b => b.onclick = e => { e.stopPropagation(); const m = msgOf(b); if (b.dataset.act === 'reply') setReply(m); else menu(m, b.closest('.chm').querySelector('.chb')); });
    // دبل كلك = ❤️ ، ضغطة مطوّلة = القائمة ، سحب لليسار = رد
    $$('.chm:not(.chtyping):not(.sending) .chb', box).forEach(bb => {
      const el = bb.closest('.chm');
      bb.ondblclick = e => { if (e.target.closest('button,a')) return; const m = msgOf(bb), r = room(); if (m && !m.deleted && r && r.member) react(m, '❤️', bb); };
      bb.addEventListener('contextmenu', e => { e.preventDefault(); menu(msgOf(bb), bb); });
      let t = null, x0 = 0, y0 = 0, dx = 0, sw = false;
      bb.addEventListener('pointerdown', e => {
        if (e.pointerType === 'mouse' || e.target.closest('button,a')) return; x0 = e.clientX; y0 = e.clientY; dx = 0; sw = false;
        t = setTimeout(() => { t = null; if (!sw) { if (navigator.vibrate) navigator.vibrate(12); menu(msgOf(bb), bb); } }, 480);
      });
      bb.addEventListener('pointermove', e => {
        if (e.pointerType === 'mouse' || (t === null && !sw)) return; const dir = el.classList.contains('mine') ? -1 : 1, mx = (e.clientX - x0) * dir, my = e.clientY - y0;
        if (!sw && Math.abs(my) > 12) { clearTimeout(t); t = null; return; }
        if (mx > 10 && Math.abs(mx) > Math.abs(my)) { sw = true; clearTimeout(t); t = null; dx = Math.min(84, mx); el.style.transform = 'translateX(' + (dx * dir) + 'px)'; el.classList.toggle('swipeok', dx > 56); }
      });
      const end = () => {
        clearTimeout(t); t = null; if (!sw) return;
        el.style.transition = 'transform .38s cubic-bezier(.34,1.56,.64,1)'; el.style.transform = ''; setTimeout(() => { el.style.transition = ''; }, 400);
        if (dx > 56) { if (navigator.vibrate) navigator.vibrate(10); setReply(msgOf(bb)); }
        el.classList.remove('swipeok'); sw = false; dx = 0;
      };
      bb.addEventListener('pointerup', end); bb.addEventListener('pointercancel', end);
    });
  }
  function lightbox(u, from) {
    const r = from.getBoundingClientRect(), w = document.createElement('div'); w.className = 'chlb';
    w.innerHTML = '<img src="' + esc(u) + '" alt="صورة"><div class="chlbb"><a class="btn" href="' + esc(u) + '" target="_blank" rel="noopener" download>' + icon('down') + 'تحميل</a><button type="button" class="btn pri" data-x>إغلاق</button></div>';
    document.body.appendChild(w); const im = $('img', w);
    const sx = r.width / Math.max(1, Math.min(innerWidth * .92, r.width * 6)), cx = r.left + r.width / 2 - innerWidth / 2, cy = r.top + r.height / 2 - innerHeight / 2;
    im.style.setProperty('--from', 'translate(' + cx + 'px,' + cy + 'px) scale(' + Math.max(.2, sx) + ')');
    requestAnimationFrame(() => requestAnimationFrame(() => w.classList.add('in')));
    const close = () => { w.classList.remove('in'); w.classList.add('out'); setTimeout(() => w.remove(), 280); document.removeEventListener('keydown', k); }, k = e => { if (e.key === 'Escape') close(); };
    w.onclick = e => { if (e.target === w || e.target.closest('[data-x]')) close(); }; document.addEventListener('keydown', k);
  }

  // ---------- التحديث الفوري ----------
  let lt = null;
  document.addEventListener('kiswa:chat', e => {
    const id = e.detail;
    if (id && C.typing[id]) Object.keys(C.typing[id]).forEach(k => { if (k.charAt(0) !== '_') C.typing[id][k].until = 0; });
    if (App.view === 'chat') { if (id && id === C.room) loadMsgs(true); clearTimeout(lt); lt = setTimeout(() => loadList(), 300); }
    else { clearTimeout(lt); lt = setTimeout(pollUnread, 300 + Math.random() * 400); }
  });
  document.addEventListener('kiswa:chatx', e => {
    const p = e.detail || {}; if (!p.r || (me() && p.s === me().id)) return;
    if (p.t === 'chat_seen') { if (p.r === C.room) loadSeen(); return; }
    if (p.t !== 'chat_typing') return;
    const t = C.typing[p.r] = C.typing[p.r] || {}; t[p.s] = { n: p.n || 'أحد', until: Date.now() + 4500 };
    const redraw = () => { if (App.view !== 'chat') return; if (p.r === C.room) { const box = $('#chMsgs'); const has = box && $('.chtyping', box); if (!!typingIn(p.r) !== !!has) paintMsgs(false); else paintSub(); } paintList(); };
    redraw(); clearTimeout(t['_' + p.s]); t['_' + p.s] = setTimeout(redraw, 4600);
  });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { if (App.view === 'chat' && C.room) loadMsgs(true); pollUnread(); } });
  setInterval(() => { if (App.view === 'chat' && C.room && !document.hidden) loadMsgs(true); pollUnread(); }, 45e3);
  setTimeout(pollUnread, 4000);
  K.chatBadge = paintBadge;
  function mode() { document.body.classList.toggle('chatmode', App.view === 'chat'); }
  window.addEventListener('hashchange', () => setTimeout(() => { paintBadge(); mode(); closeMenu(); }, 80));
})();
