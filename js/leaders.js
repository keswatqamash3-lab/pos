// ترتيب البائعين الشهري: منافسة بين بائعي كل الفروع، وشهادة «بائع الشهر» جاهزة للطباعة والنشر
(function () {
  'use strict';
  const { $, $$, esc, r2, money, st, me, can, branchName, toast, modal, icon, localDay, App, Views } = K;
  const ui = App.ui;
  const big = n => Math.round(n).toLocaleString('en-US');
  const ymOf = d => localDay(d).slice(0, 7);
  const monthName = ym => new Date(ym + '-15T12:00:00Z').toLocaleDateString('ar-SA-u-ca-gregory-nu-latn', { month: 'long', year: 'numeric' });
  const range = ym => { const [y, m] = ym.split('-').map(Number), last = new Date(Date.UTC(y, m, 0)).getUTCDate(), cur = ym === ymOf(new Date()); return [ym + '-01', cur ? localDay(new Date()) : ym + '-' + String(last).padStart(2, '0'), cur, last]; };
  const months = () => { const out = [], d = new Date(); for (let i = 0; i < 12; i++) { const x = new Date(d.getFullYear(), d.getMonth() - i, 15); out.push(x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0')); } return out; };

  // البيانات: من القاعدة (كل الفروع)، ونسخة التجربة تحسبها من فواتيرها
  const cache = {};
  function load(ym) {
    const [f, t] = range(ym), c = cache[ym];
    if (!API.live) {
      const m = new Map(); st().sales.forEach(s => { const d = localDay(s.at); if (d < f || d > t || !s.salesperson_id) return; const x = m.get(s.salesperson_id) || { id: s.salesperson_id, net: 0, invoices: 0, returns: 0, branch_id: s.branch_id }; x.net = r2(x.net + (s.kind === 'invoice' ? 1 : -1) * s.total); if (s.kind === 'invoice') x.invoices++; else x.returns = r2(x.returns + +s.total); m.set(s.salesperson_id, x); });
      return [...m.values()].filter(x => x.invoices).map(x => { const s = st().staff.find(z => z.id === x.id) || {}; return Object.assign(x, { name: s.full_name || 'بائع', photo_url: s.photo_url, role: s.role, branch_id: s.branch_id || x.branch_id }); }).sort((a, b) => b.net - a.net);
    }
    if (!c || (!c.busy && Date.now() - c.at > 60000 && range(ym)[2])) {
      const o = cache[ym] = Object.assign(c || {}, { busy: true });
      API.ask('seller_ranking', f, t).then(d => { o.data = d; o.err = null; }, e => { o.err = e.userMessage || e.message; }).then(() => { o.busy = false; o.at = Date.now(); if (App.view === 'leaders') { App.keepScroll = true; K.render(); } });
    }
    return c && c.data;
  }

  const MED = ['#c9a043', '#9aa7b2', '#b67a4b'];
  const av = (x, cls) => x.photo_url ? '<img class="' + cls + '" src="' + esc(x.photo_url) + '" alt="">' : '<span class="' + cls + ' ini">' + esc((x.name || '؟').trim().charAt(0)) + '</span>';
  const short = n => K.shortName ? K.shortName(n || '') : n;

  K.ldData = () => { const ym = ui.ldM || ymOf(new Date()), [, , cur, last] = range(ym), a = load(ym); return a && { rows: ui.ldB ? a.filter(x => x.branch_id === ui.ldB) : a, cur, last }; };
  Views.leaders = () => {
    const ym = ui.ldM || ymOf(new Date()), [, , cur, last] = range(ym), all = load(ym), bf = ui.ldB || '';
    const head = K.head('ترتيب البائعين', 'منافسة كل الفروع على صافي المبيعات · ' + monthName(ym), '<button class="btn" id="ldAw">🎉 تكريم الشهر</button><select id="ldM" style="max-width:190px">' + months().map(m => '<option value="' + m + '"' + (m === ym ? ' selected' : '') + '>' + monthName(m) + (m === ymOf(new Date()) ? ' (الحالي)' : '') + '</option>').join('') + '</select>');
    if (!all) { const c = cache[ym]; return head + '<div class="card"><p class="' + (c && c.err ? 'bad' : 'mute') + '">' + (c && c.err ? esc(c.err) : 'جاري التحميل…') + '</p></div>'; }
    const L = bf ? all.filter(x => x.branch_id === bf) : all, top = L.slice(0, 3), mx = Math.max(1, ...L.map(x => x.net)), mine = L.findIndex(x => x.id === (me() || {}).id);
    const left = cur ? last - new Date().getDate() : 0;
    const chips = '<div class="chips ldb"><button class="chip' + (bf ? '' : ' on') + '" data-b="">كل الفروع</button>' + [...new Set(all.map(x => x.branch_id).filter(Boolean))].map(b => '<button class="chip' + (bf === b ? ' on' : '') + '" data-b="' + b + '">' + esc(branchName(b)) + '</button>').join('') + '</div>';
    const pod = top.length ? '<section class="ldp">' + [1, 0, 2].filter(i => top[i]).map(i => { const x = top[i]; return '<div class="ldc r' + (i + 1) + '"><div class="ldm" style="--m:' + MED[i] + '">' + (i + 1) + '</div>' + av(x, 'lda') + '<b>' + esc(short(x.name)) + '</b><small>' + esc(branchName(x.branch_id)) + '</small><span class="num ldn">' + big(x.net) + ' <small>ر.س</small></span><small class="mute">' + x.invoices + ' فاتورة</small>' + (can('admin', 'accountant', 'branch_manager') ? '<button class="btn sm ldcert" data-c="' + x.id + '">' + icon('spark') + 'شهادة<span class="lx"> ' + (i === 0 ? 'بائع الشهر' : 'تميّز') + '</span>' + '</button>' : '') + '<i class="ldbase"></i></div>'; }).join('') + '</section>' : '';
    const meBar = mine >= 0 ? '<div class="ldme">' + (mine === 0 ? '🏆 أنت الأول' + (cur ? '، حافظ على الصدارة' : ' هذا الشهر') : 'ترتيبك <b class="num">' + (mine + 1) + '</b>' + (cur ? '، باقي <b class="num">' + big(L[mine - 1].net - L[mine].net + 1) + '</b> ر.س وتسبق ' + esc(short(L[mine - 1].name)) : '')) + '</div>' : '';
    const rows = L.map((x, i) => '<div class="ldr' + (x.id === (me() || {}).id ? ' me' : '') + '"><span class="ldk num' + (i < 3 ? ' t' : '') + '" style="' + (i < 3 ? '--m:' + MED[i] : '') + '">' + (i + 1) + '</span>' + av(x, 'ldav') + '<span class="ldnm"><b>' + esc(x.name) + '</b><small>' + esc(branchName(x.branch_id)) + ' · ' + x.invoices + ' فاتورة · متوسط ' + big(x.invoices ? x.net / x.invoices : 0) + '</small></span><span class="ldbar"><i style="width:' + (Math.max(0, x.net) / mx * 100).toFixed(1) + '%"></i></span><b class="num ldv">' + money(x.net) + '</b></div>').join('');
    return head + '<div class="ld">' + (cur ? '<div class="ldt"><span class="lvdot"></span>المنافسة شغالة · باقي <b class="num">' + left + '</b> ' + (left === 1 ? 'يوم' : 'يوم') + ' على نهاية الشهر</div>' : '<div class="ldt done">انتهى الشهر · ' + (top[0] ? 'بائع الشهر: <b>' + esc(top[0].name) + '</b>' : '') + '</div>') + chips + meBar + pod +
      (L.length ? '<section class="card ldl">' + rows + '</section>' : '<div class="card empty">ما فيه مبيعات باسم بائع في هذا الشهر</div>') + '</div>';
  };
  Views.leaders_bind = m => {
    const aw = $('#ldAw', m); if (aw) aw.onclick = () => { const ym = ui.ldM || ymOf(new Date()); K.showAwards(range(ym)[2] ? null : ym, true); };
    const s = $('#ldM', m); if (s) s.onchange = () => { ui.ldM = s.value; K.render(); };
    $$('[data-b]', m).forEach(b => b.onclick = () => { ui.ldB = b.dataset.b; App.keepScroll = true; K.render(); });
    $$('[data-c]', m).forEach(b => b.onclick = () => { const ym = ui.ldM || ymOf(new Date()), L = (load(ym) || []).filter(x => !ui.ldB || x.branch_id === ui.ldB), i = L.findIndex(x => x.id === b.dataset.c); cert(L[i], i, ym, !!ui.ldB); });
  };

  // ---------- الشهادة ----------
  const RANK = ['بائع الشهر', 'المركز الثاني', 'المركز الثالث'];
  // «شهادة شكر وتقدير» مرسومة مسبقاً من خط الرقعة (أشكال الحروف نفسها)، والتاء المربوطة بشرطتها فوق الهاء بمسافة واضحة، فتطلع نفسها على كل الأجهزة
  const TITLE = '<svg class="ce-tsvg" width="325" height="89" viewBox="-40 -1281 5613 1545" aria-hidden="true"><g fill="#141414"><path d="M375 -139Q386 -145 387 -162Q388 -179 373 -181Q364 -182 356 -173V-174Q337 -153 310 -145Q238 -126 160 -113Q82 -100 14 -76Q0 -70 8 -63Q20 -53 86 -33Q119 -23 140 -17Q160 -11 168 -9Q232 4 268 -10Q304 -25 327 -69Q337 -89 348 -108Q359 -126 375 -139Z M583 59 643 -60Q595 -51 547 -42Q499 -33 451 -24L391 95Q439 86 487 77Q535 68 583 59Z M624 -334Q611 -322 591 -315Q571 -308 551 -305Q530 -301 510 -298Q489 -294 470 -291Q424 -284 394 -260Q365 -236 349 -196Q344 -188 340 -179Q335 -170 330 -160V-159Q307 -131 320 -112Q334 -93 350 -118Q365 -133 383 -142Q401 -151 418 -154Q436 -157 458 -162Q481 -167 507 -174Q564 -188 592 -228Q619 -269 624 -334Z M1013 -164Q1005 -164 999 -158Q978 -139 950 -134Q876 -122 798 -116Q719 -111 649 -94Q639 -91 639 -86Q639 -84 642 -81Q655 -70 717 -43Q749 -30 768 -22Q788 -14 796 -12Q834 0 866 0Q900 0 920 -14Q941 -28 960 -56Q971 -74 985 -92Q999 -110 1015 -122Q1029 -127 1029 -147Q1029 -154 1025 -159Q1021 -164 1013 -164Z M1424 -587 1484 -706Q1436 -697 1388 -688Q1340 -679 1292 -670L1232 -551Q1280 -560 1328 -569Q1376 -578 1424 -587Z M1218 -86Q1275 -102 1317 -138Q1359 -173 1389 -222Q1419 -270 1438 -323Q1450 -368 1442 -398Q1434 -428 1414 -439Q1393 -450 1366 -440Q1338 -431 1310 -398Q1272 -353 1240 -301Q1208 -249 1182 -190Q1152 -185 1122 -179Q1092 -173 1061 -180Q1042 -185 1032 -206Q1023 -226 1026 -248Q1026 -257 1020 -248Q1005 -227 993 -198Q981 -170 978 -142Q974 -113 982 -90Q990 -66 1015 -54Q1032 -46 1060 -48Q1087 -50 1118 -58Q1149 -66 1176 -74Q1203 -82 1218 -86ZM1316 -324Q1329 -319 1340 -300Q1352 -281 1354 -261Q1355 -241 1339 -233Q1305 -216 1268 -213Q1257 -219 1249 -234Q1241 -248 1251 -261Q1265 -279 1278 -298Q1292 -316 1316 -324Z M1710 -561 1770 -680Q1722 -671 1674 -662Q1626 -653 1578 -644L1518 -525Q1566 -534 1614 -543Q1662 -552 1710 -561Z M1630 -336Q1651 -279 1649 -244Q1623 -233 1583 -222Q1543 -210 1500 -202Q1457 -193 1420 -189Q1383 -185 1343 -186Q1303 -186 1274 -196Q1244 -206 1236 -232Q1216 -178 1197 -105Q1198 -83 1215 -72Q1232 -61 1253 -59Q1282 -56 1323 -58Q1364 -60 1416 -67Q1502 -79 1558 -103Q1615 -127 1658 -176Q1716 -245 1727 -342Q1730 -367 1720 -410Q1710 -454 1706 -449Z M1986 -8Q2040 -18 2090 -54Q2139 -91 2176 -142Q2214 -193 2232 -250Q2251 -307 2245 -360Q2239 -414 2200 -453Q2191 -462 2174 -468Q2156 -474 2145 -461Q2121 -434 2106 -400Q2092 -366 2075 -333Q2068 -318 2067 -302Q2066 -285 2077 -272Q2090 -258 2118 -256Q2145 -253 2169 -258Q2174 -251 2178 -238Q2181 -226 2176 -221Q2161 -204 2142 -190Q2123 -176 2100 -167Q2014 -132 1926 -99Q1838 -66 1760 -22Q1756 -20 1756 -14Q1756 -9 1761 -8Q1816 -3 1874 -0Q1931 2 1986 -8Z M2768 -139Q2779 -145 2780 -162Q2781 -179 2766 -181Q2757 -182 2749 -173V-174Q2730 -153 2703 -145Q2631 -126 2553 -113Q2475 -100 2407 -76Q2393 -70 2401 -63Q2413 -53 2479 -33Q2512 -23 2532 -17Q2553 -11 2561 -9Q2625 4 2661 -10Q2697 -25 2720 -69Q2730 -89 2741 -108Q2752 -126 2768 -139Z M2730 -108Q2737 -108 2748 -122Q2757 -131 2776 -139Q2794 -147 2822 -154V-155Q2854 -162 2883 -170Q2912 -179 2939 -189Q2985 -206 3011 -256L3031 -32L3102 -138L3064 -606Q3143 -652 3211 -690Q3279 -728 3358 -774L3391 -891Q3391 -892 3391 -892Q3391 -893 3391 -894Q3391 -900 3387 -900Q3383 -900 3380 -898Q3325 -866 3276 -838Q3227 -810 3178 -782Q3128 -754 3073 -722L3051 -641L2986 -533L3005 -320Q2941 -306 2898 -296Q2855 -286 2834 -279Q2814 -272 2791 -254Q2775 -241 2757 -216Q2739 -190 2728 -164V-163Q2713 -145 2713 -132Q2713 -125 2718 -116Q2723 -108 2730 -108Z M3490 -515Q3483 -529 3474 -541Q3466 -553 3455 -563Q3431 -586 3408 -582Q3384 -578 3362 -558Q3340 -537 3319 -509Q3288 -467 3262 -423Q3236 -379 3223 -354L3222 -353L3223 -309Q3229 -318 3240 -338Q3252 -358 3267 -382Q3282 -406 3300 -426Q3317 -446 3334 -455Q3352 -464 3370 -454Q3387 -444 3402 -407Q3407 -396 3410 -397Q3414 -398 3417 -402Q3437 -428 3456 -456Q3475 -484 3490 -515Z M3683 -336Q3684 -338 3682 -340Q3679 -342 3677 -340Q3667 -324 3650 -313Q3632 -302 3612 -294Q3581 -282 3540 -270Q3499 -258 3446 -247Q3343 -225 3250 -206Q3158 -186 3052 -167L3031 -32L3262 -82Q3315 -97 3374 -112Q3432 -126 3488 -142Q3545 -158 3592 -179Q3587 -165 3578 -150Q3576 -146 3570 -134Q3565 -122 3563 -110Q3561 -99 3567 -94Q3580 -84 3589 -101Q3615 -157 3639 -216Q3663 -275 3683 -336Z M4000 -411Q4005 -408 4013 -394Q4021 -380 4028 -363Q4035 -346 4037 -332Q4039 -317 4033 -313Q4011 -300 3980 -291Q3948 -282 3919 -295Q3915 -297 3910 -302Q3905 -307 3906 -310Q3908 -316 3916 -336Q3924 -357 3936 -378Q3949 -400 3966 -412Q3982 -423 4000 -411ZM4079 -313Q4094 -381 4090 -436Q4086 -492 4068 -525Q4050 -558 4022 -556Q3994 -555 3960 -510Q3927 -466 3893 -366Q3878 -323 3869 -280Q3860 -236 3862 -202Q3865 -169 3886 -153Q3907 -137 3952 -149Q3994 -160 4019 -184Q4044 -209 4058 -242Q4071 -276 4079 -313Z M4205 -311Q4216 -281 4226 -246Q4237 -210 4236 -190Q4211 -179 4176 -168Q4141 -157 4104 -148Q4067 -139 4037 -133L3963 0Q3991 -8 4031 -18Q4071 -27 4109 -38Q4147 -49 4170 -61Q4192 -72 4210 -88Q4229 -104 4245 -122Q4282 -165 4296 -208Q4311 -252 4311 -291Q4311 -330 4304 -360Q4297 -390 4290 -408Q4282 -425 4282 -425Z M4403 -570 4442 0 4504 -118 4466 -687Z M4659 273Q4670 273 4690 230Q4691 228 4692 227Q4692 226 4692 225L4708 88L4700 104L4741 -187V-189Q4741 -195 4737 -195Q4736 -195 4734 -194Q4733 -194 4731 -193Q4686 -175 4646 -164Q4606 -153 4562 -146Q4518 -139 4461 -131L4442 0Q4472 -8 4514 -18Q4555 -28 4596 -38Q4638 -48 4667 -55L4648 177Q4647 188 4646 198Q4646 209 4646 218Q4646 232 4648 252Q4650 273 4659 273Z M5397 -724Q5390 -738 5382 -750Q5373 -762 5362 -772Q5338 -795 5314 -791Q5291 -787 5269 -766Q5247 -746 5226 -718Q5195 -676 5169 -632Q5143 -588 5130 -563L5129 -562L5130 -518Q5136 -527 5148 -547Q5159 -567 5174 -591Q5189 -615 5206 -635Q5224 -655 5242 -664Q5259 -673 5276 -663Q5294 -653 5309 -616Q5314 -605 5318 -606Q5321 -607 5324 -611Q5344 -637 5363 -665Q5382 -693 5397 -724Z M5491 -435Q5491 -436 5488 -438Q5486 -440 5484 -438Q5474 -422 5457 -412Q5440 -401 5420 -393Q5326 -356 5249 -342Q5167 -328 5101 -309Q5035 -290 4974 -252Q4943 -232 4909 -200Q4875 -168 4840 -122Q4801 -72 4768 -14Q4736 44 4707 103L4706 105L4698 121L4702 91V90L4649 155V156L4646 194Q4641 258 4650 282Q4659 308 4688 248Q4710 204 4727 164Q4744 125 4755 98Q4778 44 4837 -26Q4850 -42 4864 -56Q4877 -71 4890 -85Q4924 -120 4958 -142Q4993 -165 5040 -180Q5087 -196 5156 -208Q5300 -234 5399 -278Q5396 -271 5393 -264Q5390 -256 5386 -249Q5384 -245 5378 -233Q5373 -221 5370 -208Q5368 -196 5374 -192Q5388 -181 5397 -200Q5426 -261 5450 -320Q5473 -378 5491 -435Z"/><path d="M3908 -729Q3976 -771 4045 -787l-18 80Q3976 -707 3918 -687Z"/></g></svg>';
  // ---------- شهادة فخمة (A4 بالعرض): خط رقعة للعنوان والاسم، أميري للنص، زخارف ذهبية ----------
  const ORD = ['الأول', 'الثاني', 'الثالث'], GOLD = ['#b8892f', '#8f98a3', '#a8693f'], GOLD2 = ['#e3c477', '#d6dce2', '#d9a17a'];
  // كلام بلهجتنا القصيمية، فخم ومن القلب
  const PRAISE = [
    (w, br) => 'يا زين ما سوّيت! تصدّرت مبيعات ' + w + ' هالشهر، ورفعت راسنا بسنعك وطيب تعاملك مع العميل؛ تعرف تاخذ وتعطي معه، وتخلّيه يطلع من عندك مبسوط ويرجع لنا. الله يعطيك العافية، وتراك ذيب.',
    (w, br) => 'ما شاء الله تبارك الله! جيت ثاني المبيعات في ' + w + ' هالشهر، وبيّنت ذربك وحلاة أسلوبك مع العميل. الصدارة قريبة منك، شد حيلك وحنا وراك.',
    (w, br) => 'عساك عالقوة! جيت ثالث المبيعات في ' + w + ' هالشهر، وعميلك يطلع من عندك راضي ومبسوط. تستاهل التقدير، والجاية أحلى بإذن الله.'];
  // زاوية فخمة: إطاران متوازيان، وردة ربعية ببتلات، وغصن ملتف على الضلعين، ونجمة ثمانية
  const cornerG = (x, y, r) => {
    const G = '#6e5848', L = '#e2cfbd'; // بني هادي متناسق مع البيج، بدل الذهبي اللامع
    const pet = [0, 18, 36, 54, 72, 90].map(a => '<ellipse cx="0" cy="-30" rx="7" ry="22" fill="' + L + '" stroke="' + G + '" stroke-width=".9" transform="rotate(' + (90 + a) + ')"/>').join('');
    const vine = d => '<path d="' + d + '" fill="none" stroke="' + G + '" stroke-width="1.2"/>';
    const leaf = (cx, cy, rot) => '<path d="M0 0c6-6 14-6 18 0c-6 6-14 6-18 0z" fill="' + L + '" stroke="' + G + '" stroke-width=".7" transform="translate(' + cx + ' ' + cy + ') rotate(' + rot + ')"/>';
    return '<g transform="translate(' + x + ' ' + y + ') rotate(' + r + ') scale(.6)" opacity=".85">' +
      '<path d="M0 150V0h150" fill="none" stroke="' + G + '" stroke-width="2.2"/><path d="M9 150V9h141" fill="none" stroke="' + G + '" stroke-width=".8"/>' +
      '<g transform="translate(9 9)">' + pet + '<circle r="13" fill="' + G + '"/><circle r="8" fill="' + L + '"/><circle r="3.5" fill="' + G + '"/></g>' +
      '<path d="M9 62a53 53 0 0 0 53-53" fill="none" stroke="' + G + '" stroke-width="1.4"/><path d="M9 70a61 61 0 0 0 61-61" fill="none" stroke="' + G + '" stroke-width=".7"/>' +
      vine('M70 12c14 10 26 10 40 0s26-10 40 0') + vine('M12 70c10 14 10 26 0 40s-10 26 0 40') +
      leaf(88, 9, -20) + leaf(122, 6, 20) + leaf(9, 88, 70) + leaf(6, 122, 110) +
      '<path d="M150 0l5 5-5 5-5-5z" fill="' + G + '"/><path d="M0 150l5 5-5 5-5-5z" fill="' + G + '"/>' +
      '<g transform="translate(40 40)"><path d="M0-9L2.6-2.6 9 0 2.6 2.6 0 9-2.6 2.6-9 0-2.6-2.6Z" fill="' + G + '"/><path d="M0-9L2.6-2.6 9 0 2.6 2.6 0 9-2.6 2.6-9 0-2.6-2.6Z" fill="' + G + '" transform="rotate(45)" opacity=".55"/></g></g>';
  };
  // زاوية بديلة: نجمة هندسية إسلامية (مربعين متداخلين) بخطوط رفيعة
  const cornerStar = (x, y, r) => {
    const C = '#6e5848', L = '#e2cfbd', sq = (cx, cy, h, f, w) => '<g transform="translate(' + cx + ' ' + cy + ')"><rect x="-' + h + '" y="-' + h + '" width="' + 2 * h + '" height="' + 2 * h + '" fill="' + f + '" stroke="' + C + '" stroke-width="' + w + '"/><rect x="-' + h + '" y="-' + h + '" width="' + 2 * h + '" height="' + 2 * h + '" fill="' + f + '" stroke="' + C + '" stroke-width="' + w + '" transform="rotate(45)"/></g>';
    const st8 = (cx, cy, R) => { let d = ''; for (let k = 0; k < 16; k++) { const a = Math.PI / 8 * k, q = k % 2 ? R * .62 : R; d += (k ? 'L' : 'M') + (cx + Math.cos(a) * q).toFixed(1) + ' ' + (cy + Math.sin(a) * q).toFixed(1); } return '<path d="' + d + 'Z" fill="none" stroke="' + C + '" stroke-width=".9"/>'; };
    return '<g transform="translate(' + x + ' ' + y + ') rotate(' + r + ')">' +
      '<path d="M0 150V0h150" fill="none" stroke="' + C + '" stroke-width="1.8"/><path d="M8 150V8h142" fill="none" stroke="' + C + '" stroke-width=".6"/>' +
      '<circle cx="52" cy="52" r="40" fill="none" stroke="' + C + '" stroke-width=".7" stroke-dasharray="1.5 3.5"/>' + sq(52, 52, 24, L, 1.1) + sq(52, 52, 14, 'none', .8) + '<circle cx="52" cy="52" r="4" fill="' + C + '"/>' +
      '<path d="M92 52H118M52 92V118" fill="none" stroke="' + C + '" stroke-width=".8"/>' + st8(100, 22, 8) + st8(22, 100, 8) + sq(126, 52, 3.5, C, .5) + sq(52, 126, 3.5, C, .5) +
      '<path d="M8 8L28 28" stroke="' + C + '" stroke-width=".8"/></g>';
  };
  // زخرفة وسط الضلعين الجانبيين
  const sideG = (x, y, r) => '<g transform="translate(' + x + ' ' + y + ') rotate(' + r + ')"><path d="M0-60C10-40 10-20 0 0S-10 40 0 60" fill="none" stroke="#6e5848" stroke-width="1"/><path d="M0-14l8 14-8 14-8-14z" fill="#e2cfbd" stroke="#6e5848"/><circle cy="-34" r="2.5" fill="#6e5848"/><circle cy="34" r="2.5" fill="#6e5848"/></g>';
  const W0 = 1119, H0 = 790, CORN = (...a) => (window.CERT_CORNER === 'star' ? cornerStar : cornerG)(...a);
  const bg = () => '<svg class="ce-bg" viewBox="0 0 ' + W0 + ' ' + H0 + '" preserveAspectRatio="none" aria-hidden="true"><defs><pattern id="cep" width="30" height="30" patternUnits="userSpaceOnUse"><path d="M15 4l3 8 8 3-8 3-3 8-3-8-8-3 8-3z" fill="none" stroke="#e6d4c3" stroke-width=".6"/></pattern></defs><rect width="' + W0 + '" height="' + H0 + '" fill="#efe2d5"/><rect width="' + W0 + '" height="' + H0 + '" fill="url(#cep)"/>' +
    CORN(10, 10, 0) + CORN(W0 - 10, 10, 90) + CORN(W0 - 10, H0 - 10, 180) + CORN(10, H0 - 10, 270) + sideG(26, H0 / 2, 0) + sideG(W0 - 26, H0 / 2, 0) + '</svg>';
  const medal = i => '<svg class="ce-md" viewBox="0 0 160 190" aria-hidden="true"><path d="M52 112l-22 70 26-14 16 22 14-66z" fill="#1f3346"/><path d="M108 112l22 70-26-14-16 22-14-66z" fill="#2c4a66"/><g transform="translate(80 78)">' +
    Array.from({ length: 24 }, (_, k) => '<path d="M0 -70L6 -54L-6 -54Z" fill="' + GOLD[i] + '" transform="rotate(' + k * 15 + ')"/>').join('') + '</g><circle cx="80" cy="78" r="56" fill="' + GOLD[i] + '"/><circle cx="80" cy="78" r="49" fill="' + GOLD2[i] + '"/><circle cx="80" cy="78" r="44" fill="none" stroke="' + GOLD[i] + '" stroke-width="2" stroke-dasharray="2 4"/></svg>';
  const swash = '<svg class="ce-swl" viewBox="0 0 150 22" aria-hidden="true"><path d="M146 8C110 20 60 18 30 10S4 6 10 14" fill="none" stroke="#22364d" stroke-width="1.4" stroke-linecap="round"/><path d="M120 15c-8 3-22 4-34 2" fill="none" stroke="#22364d" stroke-width=".8" stroke-linecap="round"/></svg>';
  const stamp = '<svg class="ce-stp" viewBox="0 0 140 140" aria-hidden="true"><circle cx="70" cy="70" r="64" fill="none" stroke="#b8892f" stroke-width="2.5"/><circle cx="70" cy="70" r="56" fill="none" stroke="#b8892f" stroke-width="1"/><circle cx="70" cy="70" r="40" fill="none" stroke="#b8892f" stroke-width="1" stroke-dasharray="3 3"/><path d="M70 44l7 19 19 7-19 7-7 19-7-19-19-7 19-7z" fill="#e3c477" stroke="#b8892f"/></svg>';
  function certHTML(x, i, ym, oneBranch) {
    const day = new Date().toLocaleDateString('ar-SA-u-nu-latn-ca-gregory', { timeZone: 'Asia/Riyadh', day: 'numeric', month: 'long', year: 'numeric' });
    const where = oneBranch ? esc(branchName(x.branch_id)) : 'كسوة قماش بكل فروعها';
    return '<div class="cert"><div class="ce-fr"><div class="ce-pp">' + bg() +
      '<div class="ce-in">' +
      '<div class="ce-hd"><div class="ce-org"><b>مؤسسة كسوة قماش التجارية</b><span>الإدارة العامة</span></div><img class="ce-logo" src="img/logo.png" alt=""><div class="ce-mdw">' + medal(i) + '<span class="ce-mdt"><b>' + (i + 1) + '</b><small>' + ORD[i] + '</small></span></div></div>' +
      '<div class="ce-t" aria-label="شهادة شكر وتقدير">' + TITLE + '</div>' +
      '<div class="ce-sub"><i></i><span>' + (i === 0 ? 'الأول في المبيعات' : ORD[i] + ' في المبيعات') + ' · ' + esc(monthName(ym)) + '</span><i></i></div>' +
      '<div class="ce-p">تتشرّف إدارة مؤسسة كسوة قماش التجارية بمنح هذه الشهادة للبائع المتميّز</div>' +
      '<div class="ce-nm">' + esc(x.name) + '</div>' +
      '<div class="ce-br">' + esc(branchName(x.branch_id)) + '</div>' +
      '<div class="ce-pr">' + PRAISE[Math.min(i, 2)](where) + '</div>' +
      '<div class="ce-st"><div><b>' + big(x.net) + '</b><span>صافي مبيعاته (ر.س)</span></div><div><b>' + x.invoices + '</b><span>فاتورة</span></div><div><b>' + big(x.invoices ? x.net / x.invoices : 0) + '</b><span>متوسط الفاتورة (ر.س)</span></div></div>' +
      '<div class="ce-sg"><div class="ce-sgn"><span class="ce-sgl">الإدارة</span><b>ريان</b><i></i></div><div class="ce-dt">' + stamp + '<span>حُررت في ' + esc(day) + '</span></div><div class="ce-sgn"><span class="ce-sgl">الإدارة</span><b>سليمان</b><i></i></div></div>' +
      '</div></div></div></div>';
  }
  K.certFor = (x, i, ym, one) => cert(x, i, ym, one);
  async function cert(x, i, ym, oneBranch) {
    if (!x) return;
    const name = (RANK[i] + ' ' + monthName(ym) + ' ' + x.name).replace(/[^\p{L}\p{N} _.-]/gu, '').replace(/\s+/g, ' ').trim();
    const d = modal('<div class="row between"><div><h2>' + RANK[i] + '</h2><span class="mute small">' + esc(x.name) + ' · ' + esc(monthName(ym)) + '</span></div><button class="btn sm ghost" data-close>إغلاق</button></div><div class="cpv" id="cpv"><p class="mute">جاري تجهيز الشهادة…</p></div><div class="row end" id="ca" hidden><button class="btn" id="cpr">' + icon('print') + 'طباعة</button><button class="btn" id="cpd">' + icon('down') + 'PDF</button><button class="btn pri" id="cim">' + icon('down') + 'صورة للنشر</button></div>', { wide: true, noFocus: true });
    let page;
    try { await Promise.all(['700 30px Readex', '400 40px Ruqaa', '700 40px Ruqaa', '400 20px Amiri', '700 20px Amiri'].map(f => document.fonts.load(f, 'شهادة شكر وتقدير 0123').catch(() => 0))); page = (await K.snap(certHTML(x, i, ym, oneBranch), 2))[0]; }
    catch (e) { $('#cpv', d.el).innerHTML = '<p class="bad">تعذر تجهيز الشهادة، جرّب مرة ثانية</p>'; return; }
    if (!d.el.isConnected) return;
    const url = page.cv.toDataURL('image/png'); $('#cpv', d.el).innerHTML = '<img src="' + url + '" alt="' + esc(RANK[i]) + '">'; $('#ca', d.el).hidden = false;
    $('#cim', d.el).onclick = () => page.cv.toBlob(b => { K.saveFile(new File([b], name + '.png', { type: 'image/png' })); toast('نزلت الشهادة كصورة'); }, 'image/png');
    $('#cpd', d.el).onclick = async () => { K.saveFile(await K.buildPDF([page], name)); toast('نزلت الشهادة PDF'); };
    $('#cpr', d.el).onclick = () => K.printHTML('<div class="rcp" style="padding:0;width:297mm"><img src="' + url + '" style="width:297mm;height:210mm;display:block" alt=""></div>', [297, 210]);
  }
})();
