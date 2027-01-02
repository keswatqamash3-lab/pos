// شات الموظفين: خاص بين أي اثنين، قروب لكل فرع، وقروب للكل.
// نص وصور وملفات ورسائل صوتية، وإشعار على الجوال مع كل رسالة. المالك يشوف كل المحادثات.
(function () {
  'use strict';
  const { $, $$, esc, me, toast, modal, icon, App, Views } = K;
  const C = { list: null, people: [], admin: false, room: null, msgs: [], busy: false, err: '', q: '', n: 0, urls: {}, older: true };
  const GROUP_IC = '<span class="chav grp">' + icon('users') + '</span>';
  const ini = n => esc(String(n || '؟').trim().charAt(0));
  const av = (name, photo, cls) => photo ? '<span class="chav' + (cls ? ' ' + cls : '') + '"><img src="' + esc(photo) + '" alt="" loading="lazy"></span>' : '<span class="chav' + (cls ? ' ' + cls : '') + '">' + ini(name) + '</span>';
  const hm = d => { const t = new Date(d); return t.toLocaleTimeString('ar-SA-u-nu-latn', { hour: 'numeric', minute: '2-digit' }); };
  const dayKey = d => new Date(d).toDateString();
  const dayName = d => { const t = new Date(d), n = new Date(), y = new Date(); y.setDate(n.getDate() - 1); return t.toDateString() === n.toDateString() ? 'اليوم' : t.toDateString() === y.toDateString() ? 'أمس' : t.toLocaleDateString('ar-SA-u-nu-latn-ca-gregory', { weekday: 'long', day: 'numeric', month: 'long' }); };
  const when = d => { if (!d) return ''; const t = new Date(d); return t.toDateString() === new Date().toDateString() ? hm(d) : dayName(d); };
  const kb = b => b > 1048576 ? (b / 1048576).toFixed(1) + ' ميجا' : Math.max(1, Math.round(b / 1024)) + ' كيلو';
  const mmss = s => { s = Math.max(0, Math.round(s || 0)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  const room = () => (C.list || []).find(r => r.id === C.room);
  const title = r => r ? (r.kind === 'dm' && r.pair ? r.pair : r.title || '') : '';

  // ---------- التحميل ----------
  async function loadList(quiet) {
    try { const d = await API.chat.list(); C.list = d.rooms || []; C.people = d.people || []; C.admin = !!d.admin; C.err = ''; }
    catch (e) { C.err = e.userMessage || e.message; C.list = C.list || []; }
    paintBadge(); if (!quiet && App.view === 'chat') paintList();
  }
  async function loadMsgs(newOnly) {
    const id = C.room; if (!id) return;
    try {
      const L = await API.chat.msgs(id);
      if (C.room !== id) return;
      const had = new Set(C.msgs.map(m => m.id)), add = L.filter(m => !had.has(m.id));
      if (!newOnly || !C.msgs.length) { C.msgs = L; C.older = L.length >= 60; }
      else { C.msgs = C.msgs.map(m => L.find(x => x.id === m.id) || m).concat(add); }
      paintMsgs(!newOnly || add.length > 0);
      const last = C.msgs.length ? C.msgs[C.msgs.length - 1].id : 0; const r = room();
      if (last && r && r.member && !document.hidden) { API.chat.read(id, last).catch(() => { }); if (r.unread) { r.unread = 0; paintList(); paintBadge(); } }
    } catch (e) { toast(e.userMessage || e.message, true); }
  }
  async function loadOlder() {
    const id = C.room; if (!id || !C.msgs.length || !C.older) return;
    const box = $('#chMsgs'); const h = box ? box.scrollHeight : 0;
    try {
      const L = await API.chat.msgs(id, C.msgs[0].id); if (C.room !== id) return;
      C.older = L.length >= 60; C.msgs = L.concat(C.msgs); paintMsgs(false);
      if (box) box.scrollTop = box.scrollHeight - h;
    } catch (e) { /* */ }
  }

  // ---------- الرقم على الأيقونة ----------
  function paintBadge() {
    const n = C.list ? C.list.filter(r => r.member).reduce((a, r) => a + (+r.unread || 0), 0) : C.n; C.n = n; K.chatN = n;
    $$('[data-v=chat]').forEach(a => { let b = a.querySelector('.chbg'); if (!n) { if (b) b.remove(); return; } if (!b) { b = document.createElement('b'); b.className = 'chbg num'; a.appendChild(b); } b.textContent = n > 99 ? '99+' : n; });
    const mb = document.getElementById('menuBtn'); if (mb) { let d = mb.querySelector('.chdot'); if (!n) { if (d) d.remove(); } else if (!d) { d = document.createElement('b'); d.className = 'chdot'; mb.appendChild(d); } }
    try { const t = n + (K.prepBadge || 0); if (t && navigator.setAppBadge) navigator.setAppBadge(t).catch(() => { }); else if (!t && navigator.clearAppBadge) navigator.clearAppBadge().catch(() => { }); } catch (e) { /* */ }
  }
  async function pollUnread() {
    try { if (!me() || document.hidden) return; if (App.view === 'chat') return loadList(); const n = await API.chat.unread(); if (n > C.n && C.polled) chime(); C.polled = true; C.n = n; C.list = null; paintBadge(); } catch (e) { /* قبل الدخول أو بدون نت */ }
  }

  // صوت خفيف لرسالة جديدة
  let AC = null;
  function chime() {
    try { if (K.opt && K.opt().sound === false) return; const A = window.AudioContext || window.webkitAudioContext; if (!A) return; AC = AC || new A(); if (AC.state === 'suspended') AC.resume();
      [[880, 0], [1320, .12]].forEach(([f, t]) => { const o = AC.createOscillator(), g = AC.createGain(); o.type = 'sine'; o.frequency.value = f; o.connect(g); g.connect(AC.destination); const s = AC.currentTime + t; g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(.12, s + .02); g.gain.exponentialRampToValueAtTime(.001, s + .35); o.start(s); o.stop(s + .4); });
    } catch (e) { /* */ }
  }

  // ---------- الرسم ----------
  function rowHTML(r) {
    const last = r.last_text ? (r.kind !== 'dm' && r.last_by_name ? esc(r.last_by_name.split(' ')[0]) + ': ' : '') + esc(r.last_text) : r.kind === 'dm' ? 'ابدأ المحادثة' : 'ما فيه رسائل بعد';
    return '<button type="button" class="chrow' + (r.id === C.room ? ' on' : '') + (r.unread ? ' unr' : '') + '" data-room="' + r.id + '">' +
      (r.kind === 'dm' && !r.pair ? av(r.title, r.photo) : r.kind === 'dm' ? '<span class="chav grp">' + icon('eye') + '</span>' : GROUP_IC) +
      '<span class="chrm"><span class="chrt"><b>' + esc(title(r)) + '</b><time>' + esc(when(r.last_at)) + '</time></span><span class="chrl"><span>' + last + '</span>' + (r.unread ? '<i class="num">' + r.unread + '</i>' : '') + '</span></span></button>';
  }
  function listHTML() {
    if (!C.list) return '<div class="chempty">جاري التحميل…</div>';
    const q = C.q.trim(), f = r => !q || title(r).includes(q);
    const groups = C.list.filter(r => r.kind !== 'dm' && f(r)), mine = C.list.filter(r => r.kind === 'dm' && r.member && f(r)), watch = C.list.filter(r => r.kind === 'dm' && !r.member && f(r));
    const ppl = q ? C.people.filter(p => p.name.includes(q) && !mine.some(r => r.other === p.id)) : [];
    return (C.err ? '<div class="card bad">' + esc(C.err) + '</div>' : '') +
      (groups.length ? '<h4 class="chsec">القروبات</h4>' + groups.map(rowHTML).join('') : '') +
      (mine.length ? '<h4 class="chsec">الرسائل الخاصة</h4>' + mine.map(rowHTML).join('') : '') +
      (ppl.length ? '<h4 class="chsec">موظفين</h4>' + ppl.map(p => '<button type="button" class="chrow" data-dm="' + p.id + '">' + av(p.name, p.photo) + '<span class="chrm"><span class="chrt"><b>' + esc(p.name) + '</b></span><span class="chrl"><span>' + esc(p.branch || '') + '</span></span></span></button>').join('') : '') +
      (watch.length ? '<h4 class="chsec">محادثات الموظفين <small>للإشراف</small></h4>' + watch.map(rowHTML).join('') : '') +
      (!groups.length && !mine.length && !ppl.length && !watch.length ? '<div class="chempty">ما لقيت أحد بهالاسم</div>' : '');
  }
  function msgHTML(m, i) {
    const prev = C.msgs[i - 1], mine = m.sender_id === me().id, r = room(), grp = r && (r.kind !== 'dm' || r.pair);
    const newDay = !prev || dayKey(prev.created_at) !== dayKey(m.created_at), chain = !newDay && prev && prev.sender_id === m.sender_id && (Date.parse(m.created_at) - Date.parse(prev.created_at)) < 5 * 60e3;
    let body = '';
    if (m.deleted) body = '<span class="chdel">انحذفت هالرسالة</span>';
    else if (m.kind === 'image') body = '<button type="button" class="chimg" data-img="' + esc(m.path) + '"><span class="chimgph"></span></button>' + (m.body ? '<p>' + esc(m.body) + '</p>' : '');
    else if (m.kind === 'voice') body = '<div class="chvoice" data-voice="' + esc(m.path) + '"><button type="button" class="chplay" aria-label="تشغيل">' + icon('play') + '</button><span class="chwave"><i></i></span><span class="chdur">' + mmss(m.dur) + '</span></div>';
    else if (m.kind === 'file') body = '<button type="button" class="chfile" data-file="' + esc(m.path) + '">' + icon('file') + '<span><b>' + esc(m.name || 'ملف') + '</b><small>' + (m.size ? kb(m.size) : '') + '</small></span></button>' + (m.body ? '<p>' + esc(m.body) + '</p>' : '');
    else body = '<p>' + esc(m.body || '') + '</p>';
    return (newDay ? '<div class="chday"><span>' + esc(dayName(m.created_at)) + '</span></div>' : '') +
      '<div class="chm' + (mine ? ' mine' : '') + (chain ? ' chain' : '') + '" data-id="' + m.id + '">' +
      (!mine && grp ? (chain ? '<span class="chav sp"></span>' : av(m.sender, m.photo, 'sm')) : '') +
      '<div class="chb">' + (!mine && grp && !chain ? '<b class="chwho">' + esc(m.sender) + '</b>' : '') + body +
      '<span class="chmeta">' + esc(hm(m.created_at)) + (mine && !m.deleted ? '<button type="button" class="chx" data-del="' + m.id + '" aria-label="حذف الرسالة">' + icon('trash') + '</button>' : '') + '</span></div></div>';
  }
  function paneHTML() {
    const r = room();
    if (!r) return '<div class="chnone">' + icon('chat') + '<b>اختر محادثة</b><span>أو ابحث عن موظف وابدأ معه</span></div>';
    const sub = r.kind === 'all' ? 'قروب كل الموظفين' : r.kind === 'branch' ? 'قروب الفرع' : r.pair ? 'محادثة خاصة بين موظفين' : (C.people.find(p => p.id === r.other) || {}).branch || '';
    return '<header class="chhd"><button type="button" class="btn ib chback" id="chBack" aria-label="رجوع">' + icon('back') + '</button>' +
      (r.kind === 'dm' && !r.pair ? av(r.title, r.photo) : GROUP_IC) + '<div class="chht"><b>' + esc(title(r)) + '</b><small>' + esc(sub) + (C.admin ? '' : ' · المحادثات تحت إشراف الإدارة') + '</small></div></header>' +
      '<div class="chmsgs" id="chMsgs" role="log" aria-live="polite"></div>' +
      (r.member ? '<form class="chin" id="chForm" autocomplete="off"><label class="btn ib chatt" aria-label="إرفاق صورة أو ملف">' + icon('clip') + '<input type="file" id="chFile" hidden accept="image/*,application/pdf,.doc,.docx,.xls,.xlsx,.txt,.csv"></label>' +
        '<textarea id="chTxt" rows="1" maxlength="4000" placeholder="اكتب رسالة…" dir="auto"></textarea>' +
        '<button type="button" class="btn ib chmic" id="chMic" aria-label="رسالة صوتية">' + icon('mic') + '</button><button type="submit" class="btn pri ib chsend" id="chSend" aria-label="إرسال" hidden>' + icon('send') + '</button>' +
        '<div class="chrec" id="chRec" hidden><span class="chrdot"></span><span id="chRecT">0:00</span><span class="mute">جاري التسجيل</span><button type="button" class="btn sm ghost" id="chRecX">إلغاء</button><button type="button" class="btn sm pri" id="chRecS">' + icon('send') + 'إرسال</button></div></form>'
        : '<div class="chro">' + icon('eye') + 'تشوف هالمحادثة للإشراف فقط</div>');
  }
  function paintList() { const l = $('#chList'); if (l) l.innerHTML = listHTML(); bindList(); }
  function paintMsgs(stick) {
    const box = $('#chMsgs'); if (!box) return; const near = box.scrollHeight - box.scrollTop - box.clientHeight < 140;
    box.innerHTML = (C.older && C.msgs.length >= 60 ? '<button type="button" class="btn sm ghost chmore" id="chMore">رسائل أقدم</button>' : '') +
      (C.msgs.length ? C.msgs.map(msgHTML).join('') : '<div class="chempty">' + (room() && room().member ? 'ما فيه رسائل بعد. اكتب أول رسالة 👋' : 'ما فيه رسائل') + '</div>');
    if (stick || near) box.scrollTop = box.scrollHeight;
    bindMsgs(box);
  }

  Views.chat = () => {
    if (!C.list && !C.busy) { C.busy = true; setTimeout(async () => { await loadList(true); C.busy = false; if (!C.room && App.chatRoom) C.room = App.chatRoom; if (App.view === 'chat') { paintList(); openRoom(C.room); } }); }
    if (App.chatRoom) { C.room = App.chatRoom; }
    return '<div class="ch' + (C.room ? ' open' : '') + '" id="chWrap"><aside class="chside"><div class="chsh"><h1>المحادثات</h1><button type="button" class="btn ib" id="chNew" aria-label="محادثة جديدة" title="محادثة جديدة">' + icon('plus') + '</button></div>' +
      '<label class="chq">' + icon('search') + '<input id="chQ" placeholder="ابحث عن محادثة أو موظف" value="' + esc(C.q) + '" autocomplete="off"></label><div class="chlist" id="chList">' + listHTML() + '</div></aside>' +
      '<section class="chpane" id="chPane">' + paneHTML() + '</section></div>';
  };
  Views.chat_bind = m => {
    App.chatRoom = null;
    const q = $('#chQ', m); q.oninput = () => { C.q = q.value; paintList(); };
    $('#chNew', m).onclick = pickPerson;
    bindList(); bindPane();
    if (C.room && C.list) openRoom(C.room);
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
    const d = modal('<h2>محادثة جديدة</h2><input id="pq" placeholder="اسم الموظف" autocomplete="off" style="margin-bottom:10px"><div class="chpick" id="pl">' +
      P.map(p => '<button type="button" class="chrow" data-p="' + p.id + '" data-n="' + esc(p.name) + '">' + av(p.name, p.photo) + '<span class="chrm"><span class="chrt"><b>' + esc(p.name) + '</b></span><span class="chrl"><span>' + esc(p.branch || '') + '</span></span></span></button>').join('') +
      (P.length ? '' : '<div class="chempty">ما فيه موظفين لهم حساب دخول غيرك</div>') + '</div><div class="row end"><button class="btn" data-close>إغلاق</button></div>');
    const pq = $('#pq', d.el); pq.oninput = () => $$('[data-p]', d.el).forEach(b => { b.hidden = !!pq.value.trim() && !b.dataset.n.includes(pq.value.trim()); });
    $$('[data-p]', d.el).forEach(b => b.onclick = () => { d.close(); startDm(b.dataset.p); });
  }
  function openRoom(id) {
    if (!id) return; const changed = C.room !== id; C.room = id;
    const w = $('#chWrap'); if (!w) return; w.classList.add('open');
    $$('#chList .chrow').forEach(b => b.classList.toggle('on', b.dataset.room === id));
    if (changed || !$('#chMsgs')) { C.msgs = []; C.older = true; $('#chPane').innerHTML = paneHTML(); bindPane(); }
    if (!room() && C.list) { C.room = null; $('#chPane').innerHTML = paneHTML(); return; }
    paintMsgs(true); loadMsgs(false);
  }
  function closeRoom() { C.room = null; C.msgs = []; const w = $('#chWrap'); if (w) w.classList.remove('open'); const p = $('#chPane'); if (p) p.innerHTML = paneHTML(); $$('#chList .chrow').forEach(b => b.classList.remove('on')); }

  // ---------- الكتابة والإرسال ----------
  function bindPane() {
    const bk = $('#chBack'); if (bk) bk.onclick = closeRoom;
    const f = $('#chForm'); if (!f) return;
    const t = $('#chTxt'), send = $('#chSend'), mic = $('#chMic');
    const sync = () => { t.style.height = 'auto'; t.style.height = Math.min(t.scrollHeight, 140) + 'px'; const has = !!t.value.trim(); send.hidden = !has; mic.hidden = has || !canRec(); };
    t.oninput = sync; sync();
    t.onkeydown = e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && matchMedia('(hover:hover)').matches) { e.preventDefault(); f.requestSubmit(); } };
    f.onsubmit = async e => {
      e.preventDefault(); const body = t.value.trim(); if (!body) return; t.value = ''; sync(); t.focus();
      await post({ kind: 'text', body });
    };
    $('#chFile').onchange = async e => { const x = e.target.files[0]; e.target.value = ''; if (x) await sendFile(x); };
    mic.onclick = startRec;
  }
  async function post(p) {
    const id = C.room; if (!id) return;
    const tmp = { id: 'tmp' + Date.now(), sender_id: me().id, sender: me().full_name, kind: p.kind, body: p.body || null, path: p.path || null, name: p.name || null, size: p.size || null, dur: p.dur || null, created_at: new Date().toISOString(), sending: true };
    C.msgs.push(tmp); paintMsgs(true);
    try { await API.chat.send(Object.assign({ room: id }, p)); }
    catch (e) { C.msgs = C.msgs.filter(m => m !== tmp); paintMsgs(false); toast(e.userMessage || e.message, true); if (p.kind === 'text') { const t = $('#chTxt'); if (t && !t.value) { t.value = p.body; t.dispatchEvent(new Event('input')); } } return; }
    C.msgs = C.msgs.filter(m => m !== tmp); await loadMsgs(true); loadList();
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

  // ---------- الرسائل الصوتية ----------
  const canRec = () => !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.MediaRecorder);
  let rec = null;
  async function startRec() {
    if (!canRec()) return toast('جهازك ما يدعم التسجيل الصوتي', true);
    let stream; try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch (e) { return toast('اسمح للبرنامج يستخدم المايك من إعدادات المتصفح', true); }
    const mt = ['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm', 'audio/ogg;codecs=opus'].find(t => MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(t)) || '';
    const mr = new MediaRecorder(stream, mt ? { mimeType: mt } : undefined), parts = [], t0 = Date.now();
    rec = { mr, stream, parts, t0, cancel: false, tick: null };
    mr.ondataavailable = e => { if (e.data && e.data.size) parts.push(e.data); };
    mr.onstop = async () => {
      stream.getTracks().forEach(x => x.stop()); clearInterval(rec.tick); const r = rec; rec = null; showRec(false);
      if (r.cancel) return; const dur = (Date.now() - r.t0) / 1000; if (dur < 1) return toast('التسجيل قصير مرة', true);
      const type = (mr.mimeType || mt || 'audio/webm').split(';')[0], blob = new Blob(parts, { type }), ext = /mp4|aac|m4a/.test(type) ? 'm4a' : /ogg/.test(type) ? 'ogg' : 'webm';
      try { const path = await API.chat.upload(C.room, blob, ext, type); await post({ kind: 'voice', path, size: blob.size, dur: Math.round(dur * 10) / 10 }); } catch (e) { toast(e.userMessage || e.message, true); }
    };
    mr.start(250); showRec(true);
    rec.tick = setInterval(() => { const x = $('#chRecT'); if (x) x.textContent = mmss((Date.now() - t0) / 1000); if (Date.now() - t0 > 5 * 60e3) stopRec(false); }, 250);
  }
  function stopRec(cancel) { if (!rec) return; rec.cancel = cancel; try { rec.mr.stop(); } catch (e) { /* */ } }
  function showRec(on) {
    const r = $('#chRec'), t = $('#chTxt'); if (!r) return; r.hidden = !on; if (t) t.disabled = on;
    if (on) { $('#chRecX').onclick = () => stopRec(true); $('#chRecS').onclick = () => stopRec(false); $('#chRecT').textContent = '0:00'; }
  }

  // ---------- عرض الصور والملفات والصوت ----------
  async function url(p) { if (C.urls[p] && C.urls[p].at > Date.now() - 50 * 60e3) return C.urls[p].u; const u = await API.chat.url(p); C.urls[p] = { u, at: Date.now() }; return u; }
  function bindMsgs(box) {
    const more = $('#chMore', box); if (more) more.onclick = loadOlder;
    $$('[data-img]', box).forEach(async b => {
      try { const u = await url(b.dataset.img); const im = new Image(); im.alt = 'صورة'; im.decoding = 'async'; im.onload = () => { const stick = box.scrollHeight - box.scrollTop - box.clientHeight < 160; b.innerHTML = ''; b.appendChild(im); if (stick) box.scrollTop = box.scrollHeight; }; im.src = u;
        b.onclick = () => { const d = modal('<div class="chfull"><img src="' + esc(u) + '" alt="صورة"></div><div class="row end"><a class="btn" href="' + esc(u) + '" target="_blank" rel="noopener" download>تحميل</a><button class="btn pri" data-close>إغلاق</button></div>'); d.el.classList.add('chfullm'); };
      } catch (e) { b.innerHTML = '<span class="chdel">ما قدرت أفتح الصورة</span>'; }
    });
    $$('[data-file]', box).forEach(b => b.onclick = async () => { try { window.open(await url(b.dataset.file), '_blank', 'noopener'); } catch (e) { toast(e.userMessage || e.message, true); } });
    $$('[data-voice]', box).forEach(v => {
      const btn = $('.chplay', v), bar = $('.chwave i', v), dl = $('.chdur', v); let a = null;
      btn.onclick = async () => {
        try {
          if (!a) { a = new Audio(await url(v.dataset.voice)); a.ontimeupdate = () => { if (a.duration && isFinite(a.duration)) bar.style.width = (a.currentTime / a.duration * 100) + '%'; dl.textContent = mmss(a.currentTime); }; a.onended = () => { btn.innerHTML = icon('play'); bar.style.width = '0'; dl.textContent = mmss(+(C.msgs.find(m => String(m.id) === v.closest('.chm').dataset.id) || {}).dur); }; }
          if (a.paused) { $$('audio').forEach(x => x.pause()); await a.play(); btn.innerHTML = icon('pause'); } else { a.pause(); btn.innerHTML = icon('play'); }
        } catch (e) { toast('ما قدرت أشغّل الرسالة الصوتية', true); }
      };
    });
    $$('[data-del]', box).forEach(b => b.onclick = () => {
      const d = modal('<h2>حذف الرسالة؟</h2><p class="mute" style="margin:0">تنشال عند الكل ويبقى مكانها «انحذفت هالرسالة».</p><div class="row end"><button class="btn" data-close>إلغاء</button><button class="btn danger" id="y">حذف</button></div>', { noFocus: true });
      $('#y', d.el).onclick = async () => { try { await API.chat.del(+b.dataset.del); d.close(); toast('انحذفت الرسالة'); loadMsgs(true); } catch (e) { toast(e.userMessage || e.message, true); } };
    });
  }

  // ---------- التحديث الفوري ----------
  let lt = null;
  document.addEventListener('kiswa:chat', e => {
    const id = e.detail;
    if (App.view === 'chat') { if (id && id === C.room) loadMsgs(true); clearTimeout(lt); lt = setTimeout(() => loadList(), 300); }
    else { clearTimeout(lt); lt = setTimeout(pollUnread, 300 + Math.random() * 400); }
  });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { if (App.view === 'chat' && C.room) loadMsgs(true); pollUnread(); } });
  setInterval(() => { if (App.view === 'chat' && C.room && !document.hidden) loadMsgs(true); pollUnread(); }, 45e3);
  setTimeout(pollUnread, 4000);
  K.chatBadge = paintBadge;
  const mode = () => document.body.classList.toggle('chatmode', App.view === 'chat');
  window.addEventListener('hashchange', () => setTimeout(() => { paintBadge(); mode(); }, 80));
  const _cv = Views.chat; Views.chat = () => { setTimeout(mode); return _cv(); };
})();
