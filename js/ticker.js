// شريط التحفيز في الكاشير: رسائل لمدير الفرع عن فرعه وموظفيه (اللي اشتغلوا فيه آخر 3 أيام)
// كل رسالة عن شخص واحد تقريباً دقيقة وربع، يطلع 4 دقايق ثم يختفي 10 إلى 15 دقيقة. بدون مبالغ.
(function () {
  'use strict';
  const { $, esc, st, me, App, localDay, icon } = K;
  const SHOW = 4 * 60e3, EACH = 75e3, GAP = () => (10 + Math.random() * 5) * 60e3, SPEED = 32;
  const P = { bid: '', at: 0, busy: false, data: null };
  const C = { list: [], i: 0, phase: 'off', until: 0, next: 0, bid: '' };

  const nm = n => String(n || '').trim().split(/\s+/).slice(0, 3).join(' ');
  const shuffle = l => l.slice().sort(() => Math.random() - 0.5);

  // نسخة التجربة: نفس الحساب من فواتيرها
  function demoPulse(bid) {
    const d0 = localDay(new Date()), y = new Date(); y.setDate(y.getDate() - 1); const d1 = localDay(y), lim = new Date(); lim.setDate(lim.getDate() - 2); const d2 = localDay(lim);
    const bt = new Map(); st().branches.forEach(b => bt.set(b.id, 0)); const m = new Map();
    st().sales.forEach(s => { const d = localDay(s.at), v = (s.kind === 'invoice' ? 1 : -1) * s.total; if (d === d0) bt.set(s.branch_id, (bt.get(s.branch_id) || 0) + v); if (s.branch_id !== bid || d < d2 || !s.salesperson_id) return; const x = m.get(s.salesperson_id) || { id: s.salesperson_id, today: 0, yday: 0, inv: 0 }; if (d === d0) { x.today += v; if (s.kind === 'invoice') x.inv++; } if (d === d1) x.yday += v; m.set(s.salesperson_id, x); });
    const mine = bt.get(bid) || 0, rank = 1 + [...bt.values()].filter(t => t > mine).length, mgr = st().staff.find(s => s.branch_id === bid && s.role === 'branch_manager' && s.active !== false);
    return { rank, branches: bt.size, mine, manager: mgr && mgr.full_name, sellers: [...m.values()].map(x => { const s = st().staff.find(z => z.id === x.id) || {}; return Object.assign(x, { name: s.full_name || '', role: s.role }); }).sort((a, b) => b.today - a.today || b.yday - a.yday) };
  }
  function pulse(bid) {
    if (!API.live) return demoPulse(bid);
    if (P.bid !== bid) { P.bid = bid; P.data = null; P.at = 0; }
    if (!P.busy && Date.now() - P.at > 180e3) { P.busy = true; API.ask('branch_pulse', bid).then(d => { P.data = d; }, () => { /* نكمل بالقديم */ }).then(() => { P.busy = false; P.at = Date.now(); }); }
    return P.data;
  }

  function messages(p) {
    const mg = nm(p.manager) || 'مدير الفرع', ya = 'يا <b>' + esc(mg) + '</b>، ', b = x => '<b>' + esc(nm(x)) + '</b>', out = [];
    const S = (p.sellers || []).filter(s => s.name), team = S.filter(s => s.role !== 'branch_manager'), sold = S.filter(s => +s.today > 0);
    const mine = +p.mine || 0, r = +p.rank || 0, nb = +p.branches || 0;
    if (mine > 0 && r === 1) out.push('يا <b>' + esc(mg) + '</b> يالذيب، ما شاء الله تبارك الله، فرعك اليوم الأول على الفروع كلها. عز الله إنكم كفو، شدّوا حيلكم ولا تفكّون الصدارة');
    else if (mine > 0 && r === 2) out.push(ya + 'فرعك الثاني اليوم والأول ما هو بعيد. شدّ على الشباب، زبون ولا ثنين وتصيرون الأول');
    else if (mine > 0) out.push(ya + 'ترى فرعك يقدر يتقدم اليوم. وزّع الشباب على الزباين ولا تخلّ أحد يوقف ينتظر');
    else if (nb > 1) out.push(ya + 'بسم الله توكلنا على الله. أبي أول فاتورة اليوم تطلع من عندكم قبل الفروع الثانية');
    const ppl = [], top = sold[0];
    if (top) ppl.push(top.role === 'branch_manager' ? 'يا <b>' + esc(mg) + '</b> يا بعد حيي، ما شاء الله عليك أنت الأول بفرعك اليوم. خلّ الشباب يلحقونك' : ya + b(top.name) + ' اليوم الأول بفرعك ما شاء الله. شكّره قدّام الربع، الكلمة الزينة تفرق');
    sold.slice(1, 3).filter(s => s.role !== 'branch_manager').forEach(s => ppl.push(+s.today >= +top.today * 0.7 ? ya + 'قل لـ' + b(s.name) + ' يمسك الزبون الجاي، تراه قريب ' + (top.role === 'branch_manager' ? 'يلحقك' : 'يلحق ' + b(top.name)) : ya + 'قل لـ' + b(s.name) + ' يشدّ حيله شوي، يقدر يرفع بيعه اليوم'));
    team.filter(s => !(+s.today > 0)).forEach(s => ppl.push(ya + b(s.name) + ' لين الحين ما طلّع ولا فاتورة. قل له يقوم يستقبل الزبون الجاي بنفسه'));
    const yb = team.filter(s => +s.yday > 0 && !(top && s.id === top.id)).sort((a, c) => c.yday - a.yday)[0];
    if (yb) ppl.push(ya + b(yb.name) + ' أمس كان الأول بفرعك. قل له أبيه اليوم بنفس الحماس');
    const tips = ['قل للربع يعرضون السجادة مع الطقم، ترى واجد من الزباين ياخذونها سوا', 'خلّ الربع يسألون الزبون وش المناسبة، الهدية تحلى ببوكس وكرت إهداء', 'لا تخلّون زبون يطلع إلا وقد شاف الجديد', 'أبي كل واحد من الربع يرحّب بالزبون من أول ما يدخل، الوجه البشوش نص البيع', 'الله يعطيكم العافية على تعبكم، وأبي اليوم يكون أحسن من أمس'];
    return out.concat(shuffle(ppl), [ya + tips[Math.floor(Math.random() * tips.length)]]);
  }

  function show(el, t) {
    const one = ('<span class="mqi">' + t + '</span><i class="mqs" aria-hidden="true">✦</i>').repeat(3);
    el.innerHTML = '<span class="mql">' + icon('spark') + 'اليوم</span><div class="mqv"><div class="mqt">' + one + '<span aria-hidden="true" style="display:contents">' + one + '</span></div></div>';
    el.setAttribute('aria-label', t.replace(/<[^>]+>/g, '')); el.hidden = false;
    requestAnimationFrame(() => { const x = $('.mqt', el); if (x) x.style.setProperty('--mqd', Math.max(20, Math.round(x.scrollWidth / 2 / SPEED)) + 's'); });
  }

  function tick() {
    const el = $('#tkr'); if (!el) return;
    const bid = K.posBranch && K.posBranch();
    if (!bid || (K.opt && K.opt().ticker === false)) { el.hidden = true; return; }
    const p = pulse(bid), now = Date.now();
    if (C.bid !== bid) { C.bid = bid; C.phase = 'off'; C.until = 0; C.list = []; }
    if (C.phase === 'on' && now >= C.until) { C.phase = 'off'; C.until = now + GAP(); el.hidden = true; el.innerHTML = ''; return; }
    if (C.phase === 'off') {
      if (now < C.until || !p) { el.hidden = true; return; }
      C.list = messages(p); C.i = 0; C.phase = 'on'; C.until = now + SHOW; C.next = now + EACH; show(el, C.list[0]); return;
    }
    if (now >= C.next && C.list.length > 1) { C.i = (C.i + 1) % C.list.length; C.next = now + EACH; show(el, C.list[C.i]); }
    else if (el.hidden || !el.childElementCount) show(el, C.list[C.i]);
  }
  K.ticker = () => { tick(); if (API.live && !P.data) setTimeout(tick, 2500); };
  K.tickerState = () => C;
  setInterval(() => { try { if (me() && App.view === 'pos' && !document.hidden) tick(); } catch (e) { /* قبل الدخول */ } }, 5e3);
})();
