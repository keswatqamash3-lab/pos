// شريط التحفيز في الكاشير: كلام من صاحب المحل لمدير الفرع (لهجة قصيمية) عن فرعه وموظفيه
// الموظفين = اللي باعوا في نفس الفرع آخر 3 أيام. كل رسالة تظهر من أولها وتنساب ببطء ثم تختفي، فراغ، ثم رسالة ثانية بكلام مختلف.
// يطلع 4 دقايق ثم يختفي 10 إلى 15 دقيقة. بدون مبالغ.
(function () {
  'use strict';
  const { $, esc, st, me, App, localDay } = K;
  const SHOW = 4 * 60e3, GAP = () => (10 + Math.random() * 5) * 60e3, SPEED = 22, PAUSE = 5000;
  const P = { bid: '', at: 0, busy: false, data: null };
  const C = { phase: 'off', until: 0, bid: '', q: [], run: 0, recent: [] };

  // ===== الكلام: كل موقف له عبارات كثيرة بنفس المعنى، ويتغير كل مرة =====
  const W = {
    first: [
      'يا {m} يالذيب، ما شاء الله تبارك الله، فرعك اليوم الأول على الفروع كلها. عز الله إنكم كفو',
      'يا {m}، ما شاء الله عليكم، فرعكم متصدّر اليوم. شدّوا حيلكم ولا تفكّون الصدارة',
      'يا {m} يا بعد حيي، اليوم فرعك فوق الكل. الله يعطيكم العافية، كمّلوا على ذا',
      'يا {m}، الأول اليوم أنتم والحمد لله. أبيكم تقفلون اليوم وأنتم فوق',
      'يا {m}، تبارك الرحمن، فرعك سابق الفروع اليوم. قل للشباب إني فخور فيهم',
      'يا {m}، الصدارة لكم لين الحين. لا ترخّون، باقي اليوم طويل',
      'يا {m} يا كفو، فرعك اليوم هو اللي شايل الراية. الله يزيدكم من فضله'
    ],
    second: [
      'يا {m}، فرعك الثاني اليوم والأول ما هو بعيد. زبون ولا ثنين وتصيرون الأول',
      'يا {m}، قربتوا من الصدارة، شدّ على الشباب شوي وتسبقون',
      'يا {m}، أنتم الثاني الحين، وأبي أشوفكم الأول قبل نهاية اليوم',
      'يا {m}، الفرق بينكم وبين الأول بسيط، فاتورة زينة وتقلبونها',
      'يا {m}، ما بقي لكم إلا خطوة، حرّك الشباب على الزباين وخذوا الصدارة',
      'يا {m}، الثاني زين بس الأول أزين. أبيكم تلحقون'
    ],
    behind: [
      'يا {m}، ترى فرعك يقدر يتقدم اليوم. وزّع الشباب على الزباين ولا تخلّ أحد ينتظر',
      'يا {m}، الفروع الثانية سابقة شوي، وأنا أدري إنكم تقدرون تلحقون',
      'يا {m}، أبي فرعك يرجع ينافس اليوم. كل زبون يدخل عاملوه كأنه أهم زبون',
      'يا {m}، لا يهمك الترتيب الحين، اليوم لين آخره. شدّوا حيلكم',
      'يا {m}، فزعة يالربع، أبي فرعكم فوق قبل نهاية اليوم',
      'يا {m}، اجمع الشباب دقيقة وقل لهم أبي أشوف فرعهم فوق اليوم'
    ],
    start: [
      'يا {m}، بسم الله توكلنا على الله. أبي أول فاتورة اليوم تطلع من عندكم',
      'يا {m}، الله يجعله يوم رزق وبركة. افتحوها بفاتورة زينة',
      'يا {m}، اليوم بدايته بأيديكم، أول زبون يدخل لا يطلع إلا وهو مبسوط',
      'يا {m}، الله يرزقكم من واسع فضله، أبي فرعكم أول فرع يبيع اليوم',
      'يا {m}، شدّ حيلك أنت والشباب، اليوم يومكم إن شاء الله'
    ],
    mgrTop: [
      'يا {m} يا بعد حيي، ما شاء الله عليك أنت الأول بفرعك اليوم. خلّ الشباب يلحقونك',
      'يا {m}، ما شاء الله، أنت شايل الفرع اليوم. علّم الشباب سرّك',
      'يا {m}، كفو والله، بيعك اليوم فوق الكل بفرعك',
      'يا {m}، أنت القدوة اليوم ما شاء الله، والشباب يبيلهم يمشون وراك'
    ],
    top: [
      'يا {m}، {x} اليوم الأول بفرعك ما شاء الله. شكّره قدّام الربع، الكلمة الزينة تفرق',
      'يا {m}، سلّم لي على {x}، ما شاء الله عليه اليوم شايل البيع',
      'يا {m}، {x} متصدّر فرعك اليوم، قل له إني شاكره وأبيه يكمّل',
      'يا {m}، ما شاء الله على {x}، اليوم ما خلّى زبون يطلع فاضي',
      'يا {m}، {x} مبيّض الوجه اليوم، الله يعطيه العافية',
      'يا {m}، خلّ الشباب يتعلمون من {x}، اليوم هو الأول عندكم',
      'يا {m}، {x} اليوم ذيب ما شاء الله، لا تنسى تشكره'
    ],
    close: [
      'يا {m}، قل لـ{x} يمسك الزبون الجاي، تراه قريب يلحق {t}',
      'يا {m}، {x} على كعب {t}، فاتورة وحدة ويسبقه',
      'يا {m}، المنافسة حامية بين {x} و{t} اليوم، شجّعهم',
      'يا {m}، {x} قريب من الأول، قل له لا يرخّي',
      'يا {m}، قل لـ{x}: باقي لك شوي وتصير الأول بالفرع'
    ],
    far: [
      'يا {m}، قل لـ{x} يشدّ حيله شوي، يقدر يرفع بيعه اليوم',
      'يا {m}، {x} بدأ زين، أبيه يكمّل ويرفع بيعه',
      'يا {m}، خلّ {x} يعرض على الزبون أكثر من خيار، يرفع بيعه',
      'يا {m}، {x} يقدر أكثر من كذا، شجّعه بكلمة'
    ],
    zero: [
      'يا {m}، {x} لين الحين ما طلّع ولا فاتورة. قل له يقوم يستقبل الزبون الجاي بنفسه',
      'يا {m}، خلّ {x} يمسك الزبون الجاي من أوله لآخره',
      'يا {m}، {x} للحين ما بدأ، أعطه الزبون الجاي وشجّعه',
      'يا {m}، قل لـ{x}: أبي أشوف اسمك على فاتورة قريب',
      'يا {m}، {x} يبيله دفّة، خلّه يرحّب بالزبون الجاي ويعرض عليه الجديد',
      'يا {m}، لا تخلّ {x} واقف، الزبون الجاي له'
    ],
    yday: [
      'يا {m}، {x} أمس كان الأول بفرعك. قل له أبيه اليوم بنفس الحماس',
      'يا {m}، أمس {x} كفّى ووفّى، أبيه اليوم يعيدها',
      'يا {m}، سلّم على {x}، أمس كان نجم الفرع',
      'يا {m}، {x} كان الأول أمس، خلّه يحافظ على مكانه اليوم'
    ],
    tip: [
      'يا {m}، قل للربع يعرضون السجادة مع الطقم، ترى واجد من الزباين ياخذونها سوا',
      'يا {m}، خلّ الربع يسألون الزبون وش المناسبة، الهدية تحلى ببوكس وكرت إهداء',
      'يا {m}، لا تخلّون زبون يطلع إلا وقد شاف الجديد',
      'يا {m}، أبي كل واحد من الربع يرحّب بالزبون من أول ما يدخل، الوجه البشوش نص البيع',
      'يا {m}، الله يعطيكم العافية على تعبكم، وأبي اليوم يكون أحسن من أمس',
      'يا {m}، الزبون اللي يطلع مبسوط يرجع ويجيب معه غيره',
      'يا {m}، اعرضوا على الزبون لونين ثلاثة، يسهل عليه ويشتري',
      'يا {m}، خلّ الفرع مرتب والبضاعة قدّام العين، الترتيب يبيع',
      'يا {m}، اللي يسأل عن السعر بس، لا تخلونه يطلع قبل ما يمسك القطعة بيده',
      'يا {m}، الكبار بالسن قدّروهم وخدموهم، دعوتهم تسوى الدنيا'
    ]
  };

  const STAR = '<svg class="mqstar" viewBox="0 0 24 24" aria-hidden="true"><rect x="5.5" y="5.5" width="13" height="13" rx="1"/><rect x="5.5" y="5.5" width="13" height="13" rx="1" transform="rotate(45 12 12)"/><circle cx="12" cy="12" r="2.2"/></svg>';
  // يختفي بهدوء
  function hide(el) { if (el.hidden) return; el.classList.remove('in'); el.classList.add('out'); setTimeout(() => { if (el.classList.contains('out')) { el.hidden = true; el.innerHTML = ''; el.classList.remove('out'); } }, 750); }

  // ===== خلفية ساتان تتموّج ببطء (WebGL) بلون الثيم، ولو الجهاز ما يدعم تبقى خلفية CSS =====
  const SFS = `precision mediump float;uniform vec2 R;uniform float T;uniform vec3 CD,CM,CH,CG;
float h(vec2 p){float t=T*.16;
 float w=p.x*.9+.55*sin(p.y*1.7+p.x*.35+t*.9)+.18*sin(p.x*2.3-t*.7);
 float a=sin(w*2.2-t*1.1);float b=sin(w*4.6+p.y*.8+t*.6);float c=sin(p.x*7.5+p.y*2.+t*.4);
 float s=.5+.5*a;s=s*s*(3.-2.*s);return s*.30+b*.06+c*.012;}
void main(){vec2 p=gl_FragCoord.xy/R.y;float e=.01;float a=h(p),x=h(p+vec2(e,0.))-a,y=h(p+vec2(0.,e))-a;
 vec3 n=normalize(vec3(-x/e*.55,-y/e*.55,1.));vec3 l=normalize(vec3(-.45,.6,.75));
 float df=max(dot(n,l),0.);float sp=max(dot(n,normalize(l+vec3(0.,0.,1.))),0.);
 vec3 col=mix(CD,CM,smoothstep(.15,1.,df));col=mix(col,CH,pow(sp,16.)*.40);col+=CG*pow(sp,70.)*.30;col*=.92;
 float u=gl_FragCoord.x/R.x;col*=.78+.22*smoothstep(0.,.18,u)*smoothstep(1.,.82,u);
 col*=1.+.018*sin(gl_FragCoord.x*1.7+gl_FragCoord.y*.8)*sin(gl_FragCoord.y*2.3);
 gl_FragColor=vec4(col,1.);}`;
  const rgb = v => { const m = String(v).trim().match(/^#?([0-9a-f]{6})$/i); if (m) { const n = parseInt(m[1], 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; } const r = String(v).match(/rgba?\(([^)]+)\)/); return r ? r[1].split(',').slice(0, 3).map(x => +x / 255) : [.27, .4, .5]; };
  const mixc = (a, b, k) => a.map((x, i) => x + (b[i] - x) * k);
  function satin(el) {
    const c = $('.mqbg', el); if (!c || matchMedia('(prefers-reduced-motion:reduce)').matches) return;
    const g = c.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'low-power' }); if (!g) return;
    const sh = (t, src) => { const o = g.createShader(t); g.shaderSource(o, src); g.compileShader(o); return o; };
    const P = g.createProgram(); g.attachShader(P, sh(g.VERTEX_SHADER, 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}')); g.attachShader(P, sh(g.FRAGMENT_SHADER, SFS)); g.linkProgram(P);
    if (!g.getProgramParameter(P, g.LINK_STATUS)) return;
    g.useProgram(P); g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW);
    const loc = g.getAttribLocation(P, 'p'); g.enableVertexAttribArray(loc); g.vertexAttribPointer(loc, 2, g.FLOAT, false, 0, 0);
    const br = rgb(getComputedStyle(document.documentElement).getPropertyValue('--brand') || '#456580'), gold = [.90, .80, .57];
    const set = (n, v) => g.uniform3f(g.getUniformLocation(P, n), v[0], v[1], v[2]);
    set('CD', mixc(br, [0, 0, 0], .55)); set('CM', mixc(br, [1, 1, 1], .06)); set('CH', mixc(mixc(br, gold, .5), [1, 1, 1], .08)); set('CG', gold);
    const uR = g.getUniformLocation(P, 'R'), uT = g.getUniformLocation(P, 'T');
    let W = 0, H = 0, t = Math.random() * 40, last = 0, raf = 0;
    const size = () => { const d = Math.min(devicePixelRatio || 1, 1) * .8; W = Math.max(1, Math.round(c.clientWidth * d)); H = Math.max(1, Math.round(c.clientHeight * d)); c.width = W; c.height = H; g.viewport(0, 0, W, H); };
    const loop = now => { raf = 0; if (!document.body.contains(c)) return; if (!el.hidden && !document.hidden) { const dt = now - last; if (dt >= 33) { last = now; t += Math.min(dt, 80) / 1000; if (c.clientWidth && Math.abs(c.clientWidth * .8 - W) > 2) size(); g.uniform2f(uR, W, H); g.uniform1f(uT, t); g.drawArrays(g.TRIANGLES, 0, 3); } } raf = requestAnimationFrame(loop); };
    size(); el.classList.add('gl'); raf = requestAnimationFrame(loop);
  }

  const nm = n => String(n || '').trim().split(/\s+/).slice(0, 3).join(' ');
  const shuffle = l => l.slice().sort(() => Math.random() - 0.5);
  // عبارة من الموقف ما انقالت قريب
  function say(k, m, x, t) {
    const fresh = W[k].filter(s => !C.recent.includes(s)), l = fresh.length ? fresh : W[k], s = l[Math.floor(Math.random() * l.length)];
    C.recent.push(s); if (C.recent.length > 30) C.recent.shift();
    const b = v => '<b>' + esc(nm(v)) + '</b>';
    return s.replace('{m}', b(m)).replace(/\{x\}/g, b(x || '')).replace(/\{t\}/g, b(t || ''));
  }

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

  // المواضيع المتاحة الحين (كل واحد رسالة عن الفرع أو عن شخص)، بترتيب يتغير
  function topics(p) {
    const mg = nm(p.manager) || 'مدير الفرع', S = (p.sellers || []).filter(s => s.name), team = S.filter(s => s.role !== 'branch_manager'), sold = S.filter(s => +s.today > 0), top = sold[0];
    const mine = +p.mine || 0, r = +p.rank || 0, nb = +p.branches || 0, l = [];
    const br = mine > 0 ? (r === 1 ? 'first' : r === 2 ? 'second' : 'behind') : nb > 1 ? 'start' : '';
    if (top) l.push(top.role === 'branch_manager' ? () => say('mgrTop', mg) : () => say('top', mg, top.name));
    sold.slice(1, 3).filter(s => s.role !== 'branch_manager').forEach(s => l.push(+s.today >= +top.today * 0.7 ? () => say('close', mg, s.name, top.role === 'branch_manager' ? mg : top.name) : () => say('far', mg, s.name)));
    team.filter(s => !(+s.today > 0)).forEach(s => l.push(() => say('zero', mg, s.name)));
    const yb = team.filter(s => +s.yday > 0 && !(top && s.id === top.id)).sort((a, c) => c.yday - a.yday)[0];
    if (yb) l.push(() => say('yday', mg, yb.name));
    const out = shuffle(l); if (br) out.unshift(() => say(br, mg)); out.splice(1 + Math.floor(Math.random() * out.length), 0, () => say('tip', mg));
    return out;
  }

  // رسالة وحدة تمر من اليمين لليسار مرة وحدة، بعدها فراغ، ثم اللي بعدها
  function pass(el, run) {
    if (run !== C.run || !document.body.contains(el)) return;
    if (C.phase === 'ending') { C.phase = 'off'; C.until = Date.now() + GAP(); hide(el); return; }
    if (C.phase !== 'on') return;
    if (!C.q.length) { const p = pulse(C.bid); C.q = p ? topics(p) : []; if (!C.q.length) return; }
    const t = C.q.shift()();
    if (el.hidden || el.classList.contains('out')) { el.classList.remove('out'); el.hidden = false; el.classList.remove('in'); void el.offsetWidth; el.classList.add('in'); }
    if (!$('.mqv', el)) { el.innerHTML = '<canvas class="mqbg" aria-hidden="true"></canvas><span class="mql">' + STAR + '<span>رسالة اليوم</span></span><div class="mqv"></div>'; satin(el); }
    $('.mqv', el).innerHTML = '<div class="mqt"><span class="mqi">' + t + '</span></div>';
    el.setAttribute('aria-label', t.replace(/<[^>]+>/g, ''));
    // تبدأ الجملة من أولها (اليمين) وتظهر بهدوء، ثم تنساب لليسار ببطء لين يبان آخرها، وتختفي
    const v = $('.mqv', el), x = $('.mqt', el), Wd = v.clientWidth, w = x.scrollWidth, x0 = Wd - w - 22, x1 = w > Wd - 44 ? 22 : x0 - 70;
    const move = Math.abs(x0 - x1) / SPEED * 1000, read = Math.max(7000, t.replace(/<[^>]+>/g, '').length * 110), dur = 1400 + read * 0.35 + move + read * 0.4 + 1200;
    const k = (ms) => ms / dur;
    const a = x.animate([
      { transform: 'translateX(' + (x0 + 26) + 'px)', opacity: 0, filter: 'blur(4px)', offset: 0 },
      { transform: 'translateX(' + x0 + 'px)', opacity: 1, filter: 'blur(0)', offset: k(1400) },
      { transform: 'translateX(' + x0 + 'px)', opacity: 1, offset: k(1400 + read * 0.35) },
      { transform: 'translateX(' + x1 + 'px)', opacity: 1, offset: k(1400 + read * 0.35 + move) },
      { transform: 'translateX(' + x1 + 'px)', opacity: 1, filter: 'blur(0)', offset: k(dur - 1200) },
      { transform: 'translateX(' + (x1 - 20) + 'px)', opacity: 0, filter: 'blur(4px)', offset: 1 }
    ], { duration: dur, easing: 'cubic-bezier(.45,.05,.4,1)', fill: 'both' });
    el.onmouseenter = () => a.pause(); el.onmouseleave = () => a.play();
    a.onfinish = () => { x.style.visibility = 'hidden'; setTimeout(() => pass(el, run), PAUSE); };
  }

  function tick() {
    const el = $('#tkr'); if (!el) return;
    const bid = K.posBranch && K.posBranch();
    if (!bid || (K.opt && K.opt().ticker === false)) { el.hidden = true; return; }
    const p = pulse(bid), now = Date.now();
    if (C.bid !== bid) { C.bid = bid; C.phase = 'off'; C.until = 0; C.q = []; C.run++; }
    if (C.phase === 'on' && now >= C.until) { C.phase = 'ending'; return; } // نخلي الرسالة اللي ماشية تكمل
    if (C.phase === 'ending') { if (now >= C.until + 150e3) { C.phase = 'off'; C.until = now + GAP(); C.run++; hide(el); } return; }
    if (C.phase === 'off') {
      if (now < C.until || !p) { el.hidden = true; return; }
      C.phase = 'on'; C.until = now + SHOW; C.q = topics(p); pass(el, ++C.run); return;
    }
    if (!el.childElementCount) pass(el, ++C.run); // الصفحة انرسمت من جديد
  }
  K.ticker = () => { tick(); if (API.live && !P.data) setTimeout(tick, 2500); };
  K.tickerState = () => C;
  K.tickerWords = W;
  setInterval(() => { try { if (me() && App.view === 'pos' && !document.hidden) tick(); } catch (e) { /* قبل الدخول */ } }, 5e3);
})();
