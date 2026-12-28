// شريط متحرك تحت أصناف الكاشير: رسائل تحفيز للفرع والبائعين حسب مبيعات اليوم (بدون مبالغ)
(function () {
  'use strict';
  const { $, esc, st, me, App, localDay, branchName, icon } = K;
  const T = { at: 0, busy: false, rows: null, day: '' };
  const first = n => String(n || '').trim().split(/\s+/)[0] || '';
  const pick = (l, n) => l.slice().sort(() => Math.random() - 0.5).slice(0, n);
  const TIPS = [
    'اعرض السجادة مع الطقم، كثير من الزبائن ياخذونها مع بعض',
    'اسأل الزبون عن المناسبة، الهدية تحلى ببوكس وكرت إهداء',
    'رحّب بالزبون من أول ما يدخل، الابتسامة نص البيع',
    'لا تخلي زبون يطلع بدون ما يشوف الجديد',
    'اعرض على الزبون لونين أو ثلاثة، يسهل عليه الاختيار',
    'الزبون الراضي يرجع ويجيب معه غيره، خلّ تعاملك يفرق'
  ];

  // مبيعات اليوم لكل بائع: من القاعدة لكل الفروع، والتجربة من فواتيرها
  function rows() {
    const day = localDay(new Date());
    if (!API.live) {
      const m = new Map(); st().sales.forEach(s => { if (localDay(s.at) !== day || !s.salesperson_id) return; const x = m.get(s.salesperson_id) || { id: s.salesperson_id, net: 0, invoices: 0, branch_id: s.branch_id }; x.net += (s.kind === 'invoice' ? 1 : -1) * s.total; if (s.kind === 'invoice') x.invoices++; m.set(s.salesperson_id, x); });
      return [...m.values()].map(x => { const s = st().staff.find(z => z.id === x.id) || {}; return Object.assign(x, { name: s.full_name || '', branch_id: s.branch_id || x.branch_id }); }).sort((a, b) => b.net - a.net);
    }
    if (T.day !== day) { T.rows = null; T.day = day; T.at = 0; }
    if (!T.busy && Date.now() - T.at > 180e3) {
      T.busy = true;
      API.ask('seller_ranking', day, day).then(d => { T.rows = d || []; }, () => { /* نكمل بالقديم */ }).then(() => { T.busy = false; T.at = Date.now(); if (App.view === 'pos') paint(); });
    }
    return T.rows;
  }

  function messages(bid) {
    const out = [], R = rows(), bn = String(branchName(bid) || 'الفرع').split(' - ')[0], staff = st().staff.filter(s => s.active !== false && s.branch_id === bid);
    const mgr = staff.find(s => s.role === 'branch_manager'), mg = mgr ? first(mgr.full_name) : '';
    if (!R) return pick(TIPS, 3).map(t => ({ t }));
    // ترتيب الفروع بصافي مبيعات اليوم
    const bt = new Map(); st().branches.forEach(b => bt.set(b.id, 0)); R.forEach(x => { if (x.branch_id) bt.set(x.branch_id, (bt.get(x.branch_id) || 0) + +x.net); });
    const rank = [...bt].sort((a, b) => b[1] - a[1]), mine = bt.get(bid) || 0, r = rank.findIndex(x => x[0] === bid) + 1, nb = rank.length;
    const hi = s => '<b>' + esc(s) + '</b>';
    if (mine > 0 && r === 1) {
      out.push({ t: 'ما شاء الله تبارك الله، ' + hi(bn) + ' أحسن فرع اليوم لحد الآن. حافظوا على الصدارة', k: 'win' });
      if (mg) out.push({ t: 'يا ' + hi(mg) + '، فرعك الأول اليوم. الله يعطيك العافية أنت وفريقك', k: 'win' });
    } else if (mine > 0 && r === 2) {
      out.push({ t: hi(bn) + ' الثاني اليوم والصدارة قريبة. زبون أو زبونين وتصيرون الأول', k: 'up' });
      if (mg) out.push({ t: 'يا ' + hi(mg) + '، باقي خطوة وتسبق الكل. شد حيل الفريق', k: 'up' });
    } else if (mine > 0) {
      out.push({ t: 'يا فريق ' + hi(bn) + '، نبغاكم اليوم أحسن من الفروع الثانية. كل زبون يدخل فرصة', k: 'up' });
      if (mg) out.push({ t: 'يا ' + hi(mg) + '، فرعك يقدر يتقدم. وزّع البائعين على الزبائن ولا تخلي أحد ينتظر', k: 'up' });
    } else {
      out.push({ t: 'بسم الله نبدأ. أول فاتورة اليوم وراها خير يا ' + hi(bn), k: 'up' });
      if (mg && nb > 1) out.push({ t: 'يا ' + hi(mg) + '، الفروع الثانية بدأت. نبغى فرعك ينافس على الأول', k: 'up' });
    }
    // البائعين في الفرع
    const sel = R.filter(x => x.branch_id === bid && +x.net > 0), top = R.find(x => +x.net > 0);
    if (sel[0]) {
      const a = first(sel[0].name);
      if (top && top.id === sel[0].id && nb > 1) out.push({ t: 'ما شاء الله على ' + hi(a) + '، أحسن بائع في كل الفروع اليوم', k: 'win' });
      else out.push({ t: 'ما شاء الله على ' + hi(a) + '، الأول في الفرع اليوم', k: 'win' });
      if (sel[1]) { const b = first(sel[1].name); out.push(+sel[1].net >= +sel[0].net * 0.7 ? { t: hi(b) + ' قريب من ' + hi(a) + '، فاتورة وحدة وتتغير النتيجة', k: 'up' } : { t: 'يا ' + hi(b) + '، ' + hi(a) + ' سابقك اليوم. امسك الزبون الجاي ورحّب فيه', k: 'up' }); }
    }
    const zero = staff.filter(s => s.role === 'salesperson' && !sel.some(x => x.id === s.id));
    pick(zero, 2).forEach(s => out.push({ t: 'يا ' + hi(first(s.full_name)) + '، أول فاتورة لك اليوم تنتظرك. استقبل الزبون الجاي بنفسك', k: 'up' }));
    return out.concat(pick(TIPS, 2).map(t => ({ t })));
  }

  let sig = '';
  function paint() {
    const el = $('#tkr'); if (!el) return;
    if (K.opt && K.opt().ticker === false) { el.hidden = true; return; }
    const bid = K.posBranch && K.posBranch(); if (!bid) { el.hidden = true; return; }
    rows(); const key = bid + '|' + (API.live ? T.at : st().sales.length); if (key === sig && el.childElementCount) return; sig = key;
    const ms = messages(bid);
    const one = ms.map(m => '<span class="mqi' + (m.k ? ' ' + m.k : '') + '">' + m.t + '</span><i class="mqs" aria-hidden="true">✦</i>').join('');
    el.hidden = false;
    el.innerHTML = '<span class="mql">' + icon('spark') + 'اليوم</span><div class="mqv"><div class="mqt">' + one + '<span aria-hidden="true" style="display:contents">' + one + '</span></div></div>';
    el.setAttribute('aria-label', ms.map(m => m.t.replace(/<[^>]+>/g, '')).join('. '));
    requestAnimationFrame(() => { const t = $('.mqt', el); if (t) t.style.setProperty('--mqd', Math.max(25, Math.round(t.scrollWidth / 2 / 55)) + 's'); });
  }
  K.ticker = () => { sig = ''; paint(); };
  setInterval(() => { try { if (me() && App.view === 'pos' && !document.hidden) paint(); } catch (e) { /* قبل الدخول */ } }, 60e3);
})();
