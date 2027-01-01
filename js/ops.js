// أدوات التشغيل: مطابقة الواتساب مع زد، تجهيز الطلب بالباركود، تنبيهات المخزون (قرب النفاد والراكد)
(function () {
  'use strict';
  const { $, $$, esc, money, st, me, can, toast, modal, icon, App, Views } = K;
  const ui = App.ui;
  const ask = (name, ...a) => API.live ? API.ask(name, ...a) : Promise.resolve().then(() => DemoEngine.call(name, ...a)).catch(e => { throw { userMessage: e.userMessage || e.message }; });
  const n = x => String(x == null ? '' : x);
  const big = v => K.money(v);
  const shortDay = d => { if (!d) return ''; const x = new Date(String(d).slice(0, 10) + 'T12:00:00'); return x.toLocaleDateString('ar-SA-u-nu-latn-ca-gregory', { weekday: 'short', day: 'numeric', month: 'short' }); };
  const hm = t => t ? new Date(t).toLocaleTimeString('ar-SA-u-nu-latn', { hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Riyadh' }) : '';
  const PM = { transfer: 'تحويل', tamara: 'تمارا', tabby: 'تابي', applepay: 'أبل باي', mada: 'مدى', visa: 'فيزا', link: 'رابط دفع', cash: 'نقد', cod: 'عند الاستلام' };
  const redraw = v => { if (App.view === v) { App.keepScroll = true; K.render(); } };
  // صورة المنتج نفسه مثل ما هو في متجر زد (البوكس الكبير، الطقم، السجادة)، عشان اللي يجهز يعرف وش يطلع
  const ZIMG = {"طقمثلاثشراشفصلاهمفصلهملونمعسجاد": "p00.jpg", "طقمثلاثشراشفصلاهمفصلهزيتيمعسجاد": "p01.jpg", "طقمثلاثشراشفصلاهمفصلهبيجمعسجاد": "p02.jpg", "طقمثلاثشراشفصلاهمفصلهعنابيمعسجاد": "p03.jpg", "طقمشرشفصلاهمفصلزيتيمعسجاده": "p04.jpg", "طقمشرشفصلاهمفصلبيجمعسجاده": "p05.jpg", "طقمشرشفصلاهمفصلعنابيمعسجاده": "p06.jpg", "طقمثلاثشراشفصلاهمربعهملونمعسجاد": "p07.jpg", "طقمثلاثشراشفصلاهمربعهزيتيمعسجاد": "p08.jpg", "طقمثلاثشراشفصلاهمربعهبيجمعسجاد": "p09.jpg", "طقمثلاثشراشفصلاهمربعهعنابيمعسجاد": "p10.jpg", "طقمشرشفصلاهمربععنابيمعسجاده": "p11.jpg", "طقمشرشفصلاهمربعبيجمعسجاده": "p12.jpg", "طقمشرشفصلاهمربعزيتيمعسجاده": "p13.jpg", "سجادهكسوهقماشالورود": "p14.jpg", "سجادهكسوهقماشالمحراب": "p15.jpg", "سجادهالمحراب": "p15.jpg", "سجادهكسوهقماشالسعف": "p16.jpg", "سجادهكسوهقماشالثرياءزيتي": "p17.jpg", "سجادهكسوهقماشالثرياءعنابي": "p18.jpg", "سجادهكسوهقماشالثرياءبيج": "p19.jpg"};
  const zNorm = t => String(t || '').split(' - ')[0].replace(/[^\u0621-\u064A]/g, '').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/[أإآ]/g, 'ا');
  const zImg = t => { const f = ZIMG[zNorm(t)]; return f ? 'img/zid/' + f : ''; };
  // صورة المنتج من فاتورة الطلب في زد (نفس المنتج والخيار بالضبط، أقمشة أو أطقم)
  const zFull = t => String(t || '').replace(/[^\u0621-\u064A]/g, '').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/[أإآ]/g, 'ا');
  const pImg = (o, t) => { const L = (o && o.pimgs) || []; if (!L.length) return ''; const f = zFull(t), b = zNorm(t); const x = L.find(p => zFull(p.name) === f) || L.find(p => zNorm(p.name) === b) || L.find(p => zFull(p.name).startsWith(b) && b); return x && x.img || ''; };
  const zInv = o => { if (!o || !API.live || (o.pimgs || []).length) return; const c = o.code; ask('zid_inv', c).then(r => { if (PR.o && PR.o.code === c && r && (r.items || []).length) { PR.o.pimgs = r.items; redraw('prep'); } }).catch(() => { /* الصور مو ضرورية */ }); };
  let LASTDONE = null; // آخر طلب خلص تجهيزه: نذكّر بطباعة بوليصته
  const ZURL = c => 'https://dashboard.zid.sa/ar-sa/stores/3296935/orders/' + encodeURIComponent(c);
  // جوال عميل زد (من ملف الفاتورة) + زر واتساب يفتح محادثته
  const zPhone = (ph, code) => { const d = String(ph || '').replace(/\D/g, ''), loc = d.length >= 9 ? '0' + d.slice(-9) : '';
    // البوليصة تنطبع من صفحة الطلب في زد (زد ما يرسلها بالإيميل)
    const wb = code ? '<a class="ppwb" href="' + ZURL(code) + '" target="_blank" rel="noopener" title="افتح الطلب في زد واطبع بوليصة الشحن">' + icon('truck') + 'بوليصة الشحن</a>' : '';
    if (!loc && !wb) return '';
    return '<div class="ppph">' + (loc ? '<span class="num" dir="ltr">' + loc.slice(0, 3) + ' ' + loc.slice(3, 6) + ' ' + loc.slice(6) + '</span><a class="ppwa" href="https://wa.me/966' + d.slice(-9) + '" target="_blank" rel="noopener" title="كلّم العميل واتساب" aria-label="كلّم العميل واتساب">' + icon('wa') + 'واتساب</a>' : '') + wb + '</div>'; };
  // عنوان الشحن وشركة الشحن والملاحظات وملخص المبالغ (من رسالة زد)
  const zShip = o => {
    const L = (o.lines || []).filter(l => l && l.name), S = (o.summary || []).filter(Boolean);
    if (!o.address && !o.carrier && !o.note && !L.length && !S.length) return '';
    const row = s => { const m = String(s).match(/^(.*?)\s+(-?[\d,]+(?:\.\d+)?)\s*SAR$/); return m ? '<li><span>' + esc(m[1]) + '</span><b class="num">' + money(+m[2].replace(/,/g, '')) + '</b></li>' : '<li><span>' + esc(s) + '</span></li>'; };
    return '<div class="ppsh">' + (o.address || o.carrier ? '<div class="ppad">' + icon('truck') + '<div>' + (o.address ? '<b>' + esc(o.address) + '</b>' : '') + (o.carrier ? '<small>الشحن مع ' + esc(o.carrier) + '</small>' : '') + '</div></div>' : '') +
      (o.note ? '<div class="ppnote">' + icon('note') + '<div><small>ملاحظة العميل</small><b>' + esc(o.note) + '</b></div></div>' : '') +
      (L.length || S.length ? '<details class="ppdt"><summary>تفاصيل الطلب والمبالغ</summary>' + (L.length ? '<ul class="ppli">' + L.map(l => '<li><span>' + esc(l.name) + ' <em class="num">×' + (+l.qty || 1) + '</em></span>' + (l.price != null ? '<b class="num">' + money(l.price) + '</b>' : '') + '</li>').join('') + '</ul>' : '') + (S.length ? '<ul class="ppsum">' + S.map(row).join('') + '</ul>' : '') + '</details>' : '') + '</div>';
  };
  // بطاقة الطلب: المصدر، الدفع بشعاره وحالته، المبلغ، وقت الطلب
  const zPaid = o => { const l = (o.summary || []).find(x => /حالة الدفع/.test(x)) || ''; return /غير مدفوع/.test(l) ? false : /مدفوع/.test(l) ? true : null; };
  const zWhen = t => { if (!t) return ''; const d = new Date(t), o = { timeZone: 'Asia/Riyadh' }; return d.toLocaleDateString('ar-SA-u-nu-latn-ca-gregory', Object.assign({ weekday: 'long', day: 'numeric', month: 'long' }, o)) + ' · ' + d.toLocaleTimeString('ar-SA-u-nu-latn', Object.assign({ hour: 'numeric', minute: '2-digit' }, o)); };
  const zMeta = o => { const pd = zPaid(o), wa = o.channel === 'wa';
    return '<div class="ppmeta">' +
      '<span class="ppchip src ' + (wa ? 'wa' : 'st') + '">' + (wa ? icon('wa') : '<img class="zidimg" src="img/zid-mark.png" alt="" draggable="false">') + '<span><small>المصدر</small><b>' + (wa ? 'طلب واتساب' : 'المتجر الإلكتروني') + '</b></span></span>' +
      (o.method ? '<span class="ppchip pay">' + ((K.payLogo && K.payLogo(String(o.method).split(/[ (]/)[0], 'md')) || icon('card')) + '<span><small>الدفع</small><b>' + esc(o.method) + '</b></span>' + (pd != null ? '<i class="ppst ' + (pd ? 'ok' : 'no') + '">' + (pd ? 'مدفوع' : 'غير مدفوع') + '</i>' : '') + '</span>' : '') +
      (o.total != null ? '<span class="ppchip amt"><span><small>المبلغ</small><b class="num">' + money(o.total) + ' <em>ر.س</em></b></span></span>' : '') +
      (o.at ? '<span class="ppchip when">' + icon('hist') + '<span><small>وقت الطلب</small><b>' + esc(zWhen(o.at)) + '</b></span></span>' : '') + '</div>'; };
  const zCust = o => '<div class="ppcu">' + (K.avatar ? K.avatar({ full_name: o.customer || '؟' }) : '') + '<div class="ppcn"><small>العميل</small><b>' + esc(o.customer || 'بدون اسم') + '</b></div>' + zPhone(o.phone, o.code) + '</div>';
  const zLink = (c, cls) => '<a class="zlk' + (cls ? ' ' + cls : '') + '" href="' + ZURL(c) + '" target="_blank" rel="noopener" data-zl title="افتح الطلب في زد" aria-label="افتح الطلب ' + esc(c) + ' في زد">' + icon('zid') + '<span>زد</span></a>';

  // =====================================================================
  // 1) مطابقة طلبات الواتساب مع زد
  // كل طلب زد مدفوع برابط دفع أو تحويل = طلب واتساب، لازم يكون مسجل في الواتساب بنفس المبلغ
  // =====================================================================
  const MT = { key: '', list: null, busy: false, err: '' };
  const mP = () => ui.zmP || (ui.zmP = K.periodOf('7d'));
  async function loadMT(force) {
    const p = mP(), k = p.from + '|' + p.to; if (MT.busy || (!force && MT.key === k && MT.list)) return;
    MT.busy = true; try { MT.list = await ask('wa_zid_match', p.from, p.to); MT.key = k; MT.err = ''; } catch (e) { MT.err = e.userMessage || e.message; MT.list = MT.list || []; }
    MT.busy = false; redraw('zmatch');
  }
  document.addEventListener('kiswa:zid', () => { MT.key = ''; if (App.view === 'zmatch') loadMT(true); });
  const ST = { ok: ['مسجل صح', 'ok', 'check'], diff: ['المبلغ مختلف', 'df', 'bell'], missing: ['ما انسجل في الواتساب', 'ms', 'close'], dup: ['طلب زد مكرر', 'dp', 'odd'], wa_only: ['بالواتساب بدون طلب زد', 'wo', 'wa'] };

  Views.zmatch = () => {
    const p = mP(), head = K.head('مطابقة الواتساب وزد', 'كل طلب في زد برابط دفع أو تحويل لازم يكون مسجل في الواتساب بنفس المبلغ', '<button class="btn" id="zmR">' + icon('sync') + 'تحديث</button>');
    const per = '<div class="opper">' + K.periodChips(p, np => { ui.zmP = np; MT.key = ''; K.render(); }) + '</div>';
    if (MT.key !== p.from + '|' + p.to) MT.list = null;
    if (!MT.list) { loadMT(); return head + per + (MT.err ? '<div class="card bad">' + esc(MT.err) + '</div>' : '<div class="card"><div class="empty">جاري المطابقة…</div></div>'); }
    const L = MT.list, by = k => L.filter(x => x.st === k), sum = a => a.reduce((s, x) => s + (+x.total || 0), 0);
    const ok = by('ok'), df = by('diff'), ms = by('missing'), dp = by('dup'), wo = by('wa_only');
    const gap = df.reduce((s, x) => s + ((+x.total || 0) - (x.wa || []).reduce((a, w) => a + +w.full, 0)), 0);
    const tiles = '<section class="opk">' +
      '<div class="opkc ms' + (ms.length ? ' on' : '') + '"><span>' + icon('close') + '</span><small>ما انسجل في الواتساب</small><b class="num">' + ms.length + '</b><em><span class="num">' + big(sum(ms)) + '</span> ر.س</em></div>' +
      '<div class="opkc df' + (df.length ? ' on' : '') + '"><span>' + icon('bell') + '</span><small>المبلغ مختلف</small><b class="num">' + df.length + '</b><em>' + (df.length ? 'الفرق <span class="num">' + big(Math.abs(gap)) + '</span> ر.س' : 'ما فيه فروق') + '</em></div>' +
      '<div class="opkc ok"><span>' + icon('check') + '</span><small>مسجل صح</small><b class="num">' + ok.length + '</b><em><span class="num">' + big(sum(ok)) + '</span> ر.س</em></div>' +
      '<div class="opkc dp"><span>' + icon('odd') + '</span><small>مكرر في زد</small><b class="num">' + dp.length + '</b><em>' + (dp.length ? 'ما ينحسب مرتين' : 'ما فيه تكرار') + '</em></div></section>';
    const f = ui.zmF || 'bad', FL = [['bad', 'اللي يحتاج تصحيح', ms.length + df.length], ['all', 'كل طلبات زد', L.length - wo.length], ['ok', 'مسجل صح', ok.length], ['wo', 'بالواتساب بدون زد', wo.length]];
    const list = f === 'bad' ? ms.concat(df) : f === 'ok' ? ok : f === 'wo' ? wo : L.filter(x => x.st !== 'wa_only');
    list.sort((a, b) => String(b.at || b.day).localeCompare(String(a.at || a.day)));
    const waSide = x => { const W = x.wa || []; if (!W.length) return '<div class="opws none">' + icon('close') + '<b>ما له طلب في الواتساب</b><small>لازم يتسجل عشان ينحسب للبائع وفي التقارير</small></div>';
      const t = W.reduce((a, w) => a + +w.full, 0);
      return '<div class="opws">' + W.map(w => '<div class="opwr"><b>' + esc(w.customer || '—') + '</b><span class="num">' + esc(w.no || '') + '</span><small>' + esc(w.seller || 'بدون بائع') + ' · ' + esc(shortDay(w.day)) + ' · ' + esc(PM[w.pay] || w.pay || '') + '</small><i class="num">' + money(w.full) + '</i></div>').join('') +
        (W.length > 1 ? '<div class="opwt">مسجل على ' + W.length + ' طلبات مجموعها <b class="num">' + money(t) + '</b></div>' : '') + '</div>'; };
    const card = x => {
      if (x.st === 'wa_only') return '<article class="opm wo"><div class="opmh"><span class="opst wo">' + icon('wa') + ST.wa_only[0] + '</span><span class="mute small">' + esc(shortDay(x.day)) + '</span></div>' + waSide(x) + '<p class="small mute">للعلم: ممكن يكون مدفوع بتمارا أو تابي مباشرة، أو ما انعمل له طلب في زد ولا بوليصة.</p></article>';
      const s = ST[x.st] || ST.missing, d = (+x.total || 0) - (x.wa || []).reduce((a, w) => a + +w.full, 0);
      return '<article class="opm ' + s[1] + '"><div class="opmh"><span class="opst ' + s[1] + '">' + icon(s[2]) + s[0] + '</span>' + (x.st === 'diff' ? '<span class="opdf">' + (d > 0 ? 'ناقص' : 'زايد') + ' <b class="num">' + money(Math.abs(d)) + '</b> ر.س</span>' : '') + '<span class="mute small">' + esc(shortDay(x.day)) + ' · ' + esc(hm(x.at)) + '</span></div>' +
        '<div class="opmb"><div class="opzs"><span class="opz">' + icon('zid') + 'زد</span><b>' + esc(x.customer || 'بدون اسم') + '</b><span class="num mute">#' + esc(x.code) + '</span><small>' + esc(x.method || '') + (x.paid === false ? ' · غير مدفوع' : '') + '</small><i class="num">' + (x.total != null ? money(x.total) : '—') + '</i></div>' +
        '<span class="oparr">' + icon('back') + '</span>' + (x.st === 'dup' ? '<div class="opws none">' + icon('odd') + '<b>نفس العميل ونفس المبلغ خلال يومين</b><small>غالباً طلب مكرر في زد، تأكد وألغه من زد</small></div>' : waSide(x)) + '</div>' +
        '<div class="opma">' + (x.st === 'missing' ? '<button class="btn sm pri" data-zmn="' + esc(x.code) + '">' + icon('plus') + 'سجّله في الواتساب</button>' : '') +
        ((x.st === 'ok' || x.st === 'diff') && (x.wa || []).length === 1 && !x.linked ? '<button class="btn sm" data-zml="' + esc(x.wa[0].id) + '|' + esc(x.code) + '">' + icon('check') + 'تأكيد إنه نفس الطلب</button>' : '') +
        (x.linked ? '<span class="oplk">' + icon('check') + 'مربوط برقم الطلب</span>' : '') + '<button class="btn sm ghost" data-zmc="' + esc(x.code) + '">نسخ رقم الطلب</button></div></article>';
    };
    const tabs = '<div class="opf">' + FL.map(([k, l, c]) => '<button data-zmf="' + k + '"' + (f === k ? ' class="on"' : '') + '>' + l + ' <span class="num">' + c + '</span></button>').join('') + '</div>';
    const empty = f === 'bad' ? '<div class="card opdone">' + icon('check') + '<b>كل طلبات زد مسجلة في الواتساب بنفس المبلغ</b><span>ما فيه شي يحتاج تصحيح في هالفترة</span></div>' : '<div class="card"><div class="empty">ما فيه طلبات</div></div>';
    const rule = '<p class="small mute opnote">المطابقة: نفس رقم الطلب إذا كان مربوط، وإلا نفس المبلغ والاسم خلال 3 أيام، أو نفس العميل مسجل على أكثر من طلب مجموعها نفس المبلغ. الطلبات الملغية في زد ما تدخل.</p>';
    return head + per + tiles + tabs + (list.length ? '<div class="opml">' + list.map(card).join('') + '</div>' : empty) + rule;
  };
  Views.zmatch_bind = m => {
    const r = $('#zmR', m); if (r) r.onclick = () => { MT.key = ''; loadMT(true); toast('جاري التحديث…'); };
    $$('[data-zmf]', m).forEach(b => b.onclick = () => { ui.zmF = b.dataset.zmf; redraw('zmatch'); });
    $$('[data-zmc]', m).forEach(b => b.onclick = () => { try { navigator.clipboard.writeText(b.dataset.zmc); toast('انسخ ' + b.dataset.zmc); } catch (e) { toast(b.dataset.zmc); } });
    $$('[data-zml]', m).forEach(b => b.onclick = async () => { const [id, code] = b.dataset.zml.split('|'); b.disabled = true; try { await ask('wa_link_zid', id, code); toast('انربط طلب الواتساب برقم ' + code); MT.key = ''; loadMT(true); } catch (e) { b.disabled = false; toast(e.userMessage || e.message, true); } });
    $$('[data-zmn]', m).forEach(b => b.onclick = () => {
      const x = (MT.list || []).find(z => z.code === b.dataset.zmn); if (!x) return;
      if (!K.waNew) return toast('افتح مبيعات الواتساب وسجّله من هناك', true);
      K.waNew({ customer_name: x.customer || '', amount: x.total || '', items: 'طلب زد #' + x.code });
    });
  };

  // =====================================================================
  // 2) تجهيز الطلب بالباركود
  // يفتح طلب زد بأصنافه، والموظف يمسح كل قطعة قبل التغليف: الغلط ينمسك قبل ما يطلع للعميل
  // =====================================================================
  const PQ = { list: null, busy: false, at: 0, err: '' };
  // قبل ما نعرض القائمة نسحب حالات الطلبات من زد (لو مربوط): اللي صار «جاهز» أو أبعد في زد ينحسب متجهز، والملغي يختفي
  async function zSync(force) {
    if (!force && PQ.syncAt && Date.now() - PQ.syncAt < 90000) return;
    const c = await zConf(); PQ.zc = !!(c && c.connected); if (!PQ.zc) return;
    PQ.syncAt = Date.now();
    try { const r = await ask('zid_api', { action: 'sync' }); PQ.zerr = ''; PQ.zsync = r; return true; } catch (e) { PQ.zerr = e.userMessage || e.message; }
  }
  const ZBM = 'javascript:(()=>{const S=[\'جديد\',\'جاري التجهيز\',\'جاهز\',\'جاري التوصيل\',\'تم التوصيل\',\'ملغي\',\'تم الإلغاء\'];const o=[];document.querySelectorAll(\'tr\').forEach(t=>{const a=t.querySelector(\'a[href*="/orders/"]\');const m=a&&(a.getAttribute(\'href\')||\'\').match(/\\/orders\\/(\\d+)/);if(!m)return;const c=[...t.querySelectorAll(\'td\')].map(d=>d.innerText.trim()).find(x=>S.includes(x));if(c)o.push(m[1]+\':\'+c)});if(!/zid\\.sa/.test(location.host)||!o.length){alert(\'افتح صفحة «الطلبات» في لوحة زد وبعدين اضغط الزر\');return}window.open(\'https://keswatqamash3-lab.github.io/pos/#zs=\'+encodeURIComponent(o.join(\';\')),\'kiswapos\')})()';
  // رجوع من زر «حدّث من زد»: ‎#zs=code:status;…
  (() => { const h = location.hash || ''; if (!/^#zs=/.test(h)) return; try { sessionStorage.setItem('kiswa-zs', decodeURIComponent(h.slice(4))); } catch (e) { /* */ } history.replaceState(null, '', location.pathname + location.search + '#prep'); })();
  async function zsPending() { let raw = ''; try { raw = sessionStorage.getItem('kiswa-zs') || ''; } catch (e) { return; } if (!raw || !me()) return; try { sessionStorage.removeItem('kiswa-zs'); } catch (e) { /* */ }
    const rows = raw.split(';').map(x => { const i = x.indexOf(':'); return i > 0 ? { code: x.slice(0, i).trim(), status: x.slice(i + 1).trim() } : null; }).filter(Boolean).slice(0, 200); if (!rows.length) return;
    try { const r = await ask('zid_status_sync', rows), n = (r.changed || []).length, ms = (r.missing || []).length, cn = (r.cancel || []).length;
      const cnt = (k, one, two, few, many) => k === 1 ? one : k === 2 ? two : k + (k <= 10 ? few : many); toast((n ? 'تحدّثت ' + cnt(n, 'حالة واحدة', 'حالتين', ' حالات', ' حالة') + ' من زد ✓' : 'كل الحالات مطابقة لزد ✓') + ' · قرأت ' + cnt(r.seen, 'طلب واحد', 'طلبين', ' طلبات', ' طلب') + (ms ? ' · ' + ms + ' ما وصل إيميله' : '') + (cn ? ' · ' + cn + ' ملغي في زد' : ''));
    } catch (e) { toast('التحديث من زد: ' + (e.userMessage || e.message), true); } }
  K.zidBM = () => ZBM;
  // القائمة تطلع فوراً من آخر نسخة محفوظة على الجهاز، وتتحدث من السيرفر في الخلفية
  const PQK = () => 'kiswa-pq:' + ((API.me() || {}).id || '') + ':' + (ui.pqD || 3);
  async function loadPQ(force) {
    if (!PQ.list) { try { const c = JSON.parse(localStorage.getItem(PQK()) || 'null'); if (c && Array.isArray(c.list)) { PQ.list = c.list; if (c.team) PQ.team = c.team; PQ.at = 0; } } catch (e) { /* */ } }
    if (PQ.busy || (!force && PQ.list && Date.now() - PQ.at < 60000)) return; PQ.busy = true;
    try {
      await zsPending(); const zs = zSync(force);
      const [l, t] = await Promise.all([ask('prep_queue', ui.pqD || 3), ask('prep_team').catch(() => null)]);
      PQ.list = l; if (t) PQ.team = t; PQ.at = Date.now(); PQ.err = '';
      if (await zs) PQ.list = await ask('prep_queue', ui.pqD || 3);
      try { localStorage.setItem(PQK(), JSON.stringify({ list: PQ.list, team: PQ.team })); } catch (e) { /* */ }
    } catch (e) { PQ.err = e.userMessage || e.message; PQ.list = PQ.list || []; }
    PQ.busy = false; redraw('prep'); }
  document.addEventListener('kiswa:prep', () => { PQ.at = 0; setTimeout(() => { if (App.view === 'prep' && !document.querySelector('.modal')) { if (PR.o) { App.keepScroll = true; redraw('prep'); } else loadPQ(true); } }, 900); });
  document.addEventListener('kiswa:zid', () => { PQ.at = 0; if (App.view === 'prep' && !PR.o) loadPQ(true); });
  const PR = { o: null, busy: false, err: '', got: {}, manual: {}, wrong: [], flash: null, start: null, done: false, list: null, lkey: '', saving: false };
  const camOK = !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
  const norm = s => (K.kbFix ? K.kbFix(String(s || '')) : String(s || '')).trim().toUpperCase().replace(/\s+/g, '');
  const lineKey = (it, i) => i + ':' + (it.sku || '');
  function prepReset() { Object.assign(PR, { o: null, err: '', got: {}, manual: {}, wrong: [], flash: null, start: null, done: false, saving: false }); }
  // ربط زد المباشر (لو المالك ربطه من الإعدادات)
  const ZC = { d: null, at: 0 };
  async function zConf(force) { if (!force && ZC.d && Date.now() - ZC.at < 300000) return ZC.d; try { ZC.d = await ask('zid_conf_status'); ZC.at = Date.now(); } catch (e) { ZC.d = { connected: false }; } return ZC.d; }
  async function zLive(code) {
    const c = await zConf(); if (!c || !c.connected || !PR.o || PR.o.code !== code) return;
    try { const r = await ask('zid_api', { action: 'status', code }); if (!PR.o || PR.o.code !== code || !r || !r.connected) return; PR.o.live = r; if (r.status === 'cancelled') { PR.o.cancelled = true; K.beep && K.beep(false); } redraw('prep'); focusScan(); }
    catch (e) { if (PR.o && PR.o.code === code) { PR.o.live = { err: e.userMessage || e.message }; redraw('prep'); } }
  }
  async function prepOpen(code) {
    code = String(code || '').replace(/\D/g, ''); if (code.length < 3) return toast('اكتب أو امسح رقم طلب زد', true);
    PR.busy = true; redraw('prep');
    try {
      const o = await ask('prep_get', code);
      if (!o || !o.found) { PR.busy = false; PR.err = 'ما لقيت طلب زد برقم ' + code + '. البرنامج يسجّل طلبات زد من مساء الخميس 24 ديسمبر، فالطلب الأقدم من كذا ما يكون موجود هنا. تأكد من الرقم، أو جهّزه من زد مباشرة'; K.beep && K.beep(false); return redraw('prep'); }
      const me = API.me() || {}; if (o.owner_id && o.owner && o.owner_id !== me.id && me.role !== 'admin' && !(o.preps || []).length && !confirm('هذا الطلب على ' + o.owner + '. تجهزه بداله؟ بينكتب إنك جهّزته بداله')) { PR.busy = false; return redraw('prep'); }
      prepReset(); PR.o = o; PR.start = new Date().toISOString(); zInv(o);
      if (o.cancelled) K.beep && K.beep(false);
      zLive(o.code);
    } catch (e) { PR.err = e.userMessage || e.message; }
    PR.busy = false; redraw('prep');
    // الطلب ينفتح فوق الصفحة: نطلع له عشان ما يبان كأنه ما انفتح
    focusScan();
    if (PR.o) setTimeout(() => { [document.scrollingElement, document.querySelector('#main'), document.querySelector('.main')].forEach(x => { if (x && x.scrollTop > 0) x.scrollTo({ top: 0, behavior: 'smooth' }); }); }, 60);
  }
  const need = () => { const L = (PR.o && PR.o.items) || []; return L.map((it, i) => ({ it, i, k: lineKey(it, i), q: +it.qty || 1, g: (PR.got[lineKey(it, i)] || 0) + (PR.manual[lineKey(it, i)] || 0) })); };
  const unm = () => ((PR.o && PR.o.unmatched) || []).map((u, i) => ({ u, k: 'u' + i }));
  const allDone = () => { if (!PR.o) return false; const N = need(); return N.every(x => x.g >= x.q) && unm().every(x => PR.manual[x.k]); };
  function codesOf(p) { if (!p) return []; return [p.barcode, p.sku].concat(p.alt || []).filter(Boolean).map(norm); }
  // يفصل باركودين ملزوقين (مثل 20000000003362000000000282 = مسحتين EAN-13)
  function splitScans(raw) {
    const v = String(raw || '').trim(); if (!v) return [];
    const parts = v.split(/[\s,;]+/).filter(Boolean), out = [];
    for (const x of parts) {
      if (/^\d+$/.test(x) && x.length > 13 && x.length % 13 === 0) { for (let j = 0; j < x.length; j += 13) out.push(x.slice(j, j + 13)); }
      else out.push(x);
    }
    return out;
  }
  function knownCode(c) {
    c = norm(c); if (!c || c.length < 6) return false;
    if (need().some(x => codesOf(x.it.product).includes(c))) return true;
    return (st().products || []).some(x => [x.barcode, x.sku].concat(x.alt_barcodes || []).filter(Boolean).map(norm).includes(c));
  }
  function scan(raw) {
    const c = norm(raw); if (!c || !PR.o) return;
    if (/^\d{9}$/.test(c) && c !== norm((PR.o || {}).code) && !need().some(x => codesOf(x.it.product).includes(c))) { if (allDone() || confirm('هذا رقم طلب زد. تفتح الطلب ' + c + ' بدل الحالي؟')) return prepOpen(c); return; }
    const N = need(), hit = N.filter(x => codesOf(x.it.product).includes(c));
    if (!hit.length) {
      const p = (st().products || []).find(x => [x.barcode, x.sku].concat(x.alt_barcodes || []).filter(Boolean).map(norm).includes(c));
      PR.wrong.push({ code: c, name: p ? p.name : null, at: new Date().toISOString(), why: 'wrong' });
      PR.flash = { bad: true, t: 'قطعة غلط! هذي مو في الطلب', s: p ? p.name + (p.color ? ' · ' + p.color : '') + (p.size ? ' · مقاس ' + p.size : '') : 'باركود ' + c + ' (غير معروف)' };
      K.beep && K.beep(false); if (navigator.vibrate) navigator.vibrate([120, 60, 120]);
    } else {
      const x = hit.find(h => h.g < h.q);
      if (!x) { const h = hit[0]; PR.wrong.push({ code: c, name: h.it.product.name, at: new Date().toISOString(), why: 'extra' }); PR.flash = { bad: true, t: 'زيادة! المطلوب ' + h.q + ' بس', s: h.it.product.name + (h.it.product.color ? ' · ' + h.it.product.color : '') }; K.beep && K.beep(false); if (navigator.vibrate) navigator.vibrate([120, 60, 120]); }
      else { PR.got[x.k] = (PR.got[x.k] || 0) + 1; PR.flash = { bad: false, t: '✓ ' + x.it.product.name, s: (x.g + 1) + ' من ' + x.q }; K.beep && K.beep(true); }
    }
    PR.done = allDone(); redraw('prep'); focusScan();
    clearTimeout(PR._ft); PR._ft = setTimeout(() => { if (PR.flash && !PR.flash.bad) { PR.flash = null; redraw('prep'); focusScan(); } }, 1600);
  }
  function focusScan() { setTimeout(() => { const i = $('#ppS'); if (i && document.activeElement !== i && !document.querySelector('.modal')) i.focus({ preventScroll: true }); }, 30); }
  async function loadPL(force) {
    const t = K.today(); if (!force && PR.lkey === t && PR.list) return; PR.lkey = t;
    try { PR.list = await ask('prep_list', t, t); } catch (e) { PR.list = []; }
    redraw('prep');
  }
  const thumb = p => p && p.image ? '<img src="' + esc(p.image) + '" alt="" loading="lazy">' : '<span class="ppni">' + icon('stock') + '</span>';
  // طلبات المتجر (زد) اللي تنتظر التجهيز: زر «تجهيز» يفتح الطلب على طول بدون كتابة الرقم
  // مراحل الطلب في زد: جديد ← تجهيز ← جاهز ← توصيل ← وصل
  const STG = { 'جديد': [1, 'new'], 'جاري التجهيز': [2, 'prep'], 'جاهز': [3, 'ready'], 'جاري التوصيل': [4, 'ship'], 'تم التوصيل': [5, 'done'] };
  const track = n => '<span class="pqtr">' + [1, 2, 3, 4, 5].map(i => '<i' + (i <= n ? ' class="on"' : '') + '></i>').join('') + '</span>';
  K.pqTrack = track; K.pqStage = st => STG[st] || null;
  // توزيع طلبات المتجر: لوحة اليوم لكل واحد من فريق التجهيز
  function teamBoard(meId, inTeam) {
    const T = PQ.team || []; if (!T.length) return '';
    return '<div class="pqtm"><span class="pqtml">' + icon('staff') + 'طلبات المتجر اليوم</span>' + T.map(t => '<span class="pqtmc' + (t.id === meId ? ' me' : '') + '"><b>' + esc(t.name) + '</b><span><i class="num">' + (+t.assigned || 0) + '</i> عليه</span><span><i class="num">' + (+t.done || 0) + '</i> تجهزت</span>' + (+t.covered ? '<span class="cv"><i class="num">' + t.covered + '</i> بدال غيره</span>' : '') + (t.big != null ? '<span class="pqbal" title="الرصيد من بداية التوزيع: الطلب الجاي من كل نوع يروح للي رصيده أقل"><i class="num">' + (+t.big || 0) + '</i> بوكس كبير<em>·</em><i class="num">' + (+t.small || 0) + '</i> صغير<em>·</em><i class="num">' + (+t.fab || 0) + '</i> أقمشة</span>' : '') + '</span>').join('') +
      (inTeam ? '<button class="pqmine' + ((ui.pqMine != null ? ui.pqMine : (API.me() || {}).role !== 'admin') ? ' on' : '') + '" id="pqMine">' + icon('check') + 'طلباتي بس</button>' : '') + '</div>';
  }
  function queue() {
    if (!PQ.list) { loadPQ(); if (!PQ.list) return '<section class="card pq"><div class="empty">جاري تحميل طلبات المتجر…</div></section>'; }
    const meId = (API.me() || {}).id, inTeam = (PQ.team || []).some(t => t.id === meId), mine = inTeam && (ui.pqMine != null ? ui.pqMine : (API.me() || {}).role !== 'admin'), f = ui.pqF || 'all', ch = ui.pqC || 'store', A = mine ? PQ.list.filter(x => x.owner_id === meId) : PQ.list, L = ch === 'all' ? A : A.filter(x => x.channel === ch || (x.channel !== 'store' && x.channel !== 'wa')), W = L.filter(x => !x.prepped), D = L.filter(x => x.prepped), S = f === 'all' ? L.slice().sort((a, b) => (a.prepped - b.prepped) || (a.at < b.at ? 1 : -1)) : f === 'done' ? D : W;
    const DY = [[1, 'اليوم وأمس'], [3, '3 أيام'], [7, 'أسبوع']];
    // حالة كل طلب في عمود مستقل: كلمة الحالة وتحتها مسار مراحل الطلب (جديد ← تجهيز ← جاهز ← توصيل ← وصل)
    // طلب متجر جديد ما تجهّز: بطاقته «تتنفس» بهدوء لين أحد يجهزه
    const isFresh = x => x.channel === 'store' && !x.prepped && !x.by && (x.status || 'جديد') === 'جديد';
    const waitFor = at => { const m = Math.max(0, Math.round((Date.now() - Date.parse(at)) / 60000)); if (m < 1) return 'من الحين'; if (m < 60) return m + ' د'; const h = Math.floor(m / 60); return h < 24 ? h + ' س' + (m % 60 >= 10 && h < 3 ? ' و' + (m % 60) + ' د' : '') : Math.floor(h / 24) + ' يوم'; };
    const pill = x => {
      const z = STG[x.status || 'جديد'] || [1, 'new'];
      if (x.by) { const n = Math.max(3, z[0]); return '<span class="pqs s-ok"><b>تم التجهيز</b>' + track(n) + '<small>' + esc(x.by) + ' · ' + esc(hm(x.pat)) + '</small></span>'; }
      if (isFresh(x)) return '<span class="pqs s-new"><b><i class="pqdot" aria-hidden="true"></i>' + esc(x.status || 'جديد') + '</b>' + track(z[0]) + '<small>ينتظر ' + esc(waitFor(x.at)) + '</small></span>';
      return '<span class="pqs s-' + z[1] + '"><b>' + esc(x.status || 'جديد') + '</b>' + track(z[0]) + (x.zid_done ? '<small>حسب زد</small>' : '') + '</span>';
    };
    const src = x => x.channel === 'wa' ? '<span class="pqsrc wa" title="طلب واتساب مسجّل يدوي في زد">' + icon('wa') + '</span>' : '<span class="pqsrc st zfill" title="طلب من متجر زد مباشرة">' + '<img class="zidimg" src="img/zid-mark.png" alt="زد" draggable="false">' + '</span>';
    const row = (x, i) => '<div class="pqr' + (x.prepped ? ' ok' : '') + (isFresh(x) ? ' fresh' + (Date.now() - Date.parse(x.at) > 2 * 3600000 ? ' late' : '') : '') + (x.customer ? '' : ' nn') + '" role="button" tabindex="0" data-pq="' + esc(x.code) + '" style="--d:' + Math.min(i, 14) * 40 + 'ms">' + (isFresh(x) ? '<i class="pqaura" aria-hidden="true"></i><i class="pqtrace" aria-hidden="true"></i><i class="pqsweep" aria-hidden="true"></i>' : '') + src(x) +
      '<span class="pqc"><b class="num">#' + esc(x.code) + zLink(x.code) + '</b><small>' + esc(shortDay(x.at)) + ' · ' + esc(hm(x.at)) + '</small></span>' +
      '<span class="pqn"><b>' + esc(x.customer || 'الاسم ما وصل — افتحه في زد') + '</b><small>' + (x.channel === 'wa' ? 'واتساب' + (x.wa_seller ? ' · <b class="pqsel">' + icon('staff') + 'سجّله ' + esc(x.wa_seller) + '</b>' + (x.wa_st === 'diff' ? ' <span class="pqsdf">المبلغ مختلف عن الواتساب</span>' : '') : x.wa_st === 'missing' ? ' · <span class="pqsmis">ما انسجل بالواتساب</span>' : '') : x.channel === 'store' ? 'متجر زد' : '<span class="bad">المصدر ما وصل، تأكد من طريقة الدفع في زد</span>') + (x.method ? ' · ' + esc(x.method) : '') + '</small>' + (x.kind === 'fabric' || x.kind === 'mixed' ? '<i class="pqkd ' + x.kind + '">' + (x.kind === 'fabric' ? 'أقمشة · بدون باركود' : 'أطقم + أقمشة') + '</i>' : '') + (x.owner ? '<i class="pqow' + (x.owner_id === meId ? ' me' : '') + '">' + icon('staff') + (x.owner_id === meId ? 'عليك' : 'على ' + esc(x.owner)) + (x.by_id && x.by_id !== x.owner_id && x.by ? ' · جهّزه ' + esc(x.by) + ' بداله' : '') + '</i>' : '') + '</span>' +
      pill(x) +
      '<span class="pqp"><b class="num">' + (+x.pcs || 0) + '</b><small>قطعة</small></span><span class="pqm"><b class="num">' + (x.total != null ? money(x.total) : '') + '</b></span>' +
      (x.prepped ? '<span class="pqgo ghost">فتح' + icon('back') + '</span>' : '<span class="pqgo">' + icon('scan') + 'جهّزه</span>') + '</div>';
    const ak = f + ch + (ui.pqD || 3) + PQ.at, anim = PQ.ak !== ak; PQ.ak = ak;
    return (K.pushBar ? K.pushBar() : '') + '<section class="card pq"><div class="pqh"><h3>طلبات المتجر</h3><div class="opf">' + [['all', 'الكل', L.length], ['wait', 'بانتظار التجهيز', W.length], ['done', 'تجهزت', D.length]].map(([k, l, c]) => '<button data-pqf="' + k + '"' + (f === k ? ' class="on"' : '') + '>' + l + ' <span class="num">' + c + '</span></button>').join('') + '</div>' +
      '<div class="opf pqch">' + [['all', 'كل المصادر', A.length, ''], ['store', 'متجر زد', A.filter(x => x.channel === 'store').length, 'zid'], ['wa', 'واتساب', A.filter(x => x.channel === 'wa').length, 'wa']].map(([k, l, c, ic]) => '<button data-pqc="' + k + '" class="' + (ch === k ? 'on ' : '') + 'c-' + k + '">' + (ic ? icon(ic) : '') + l + ' <span class="num">' + c + '</span></button>').join('') + '</div>' +
      '<div class="opf pqdays">' + DY.map(([d, l]) => '<button data-pqd="' + d + '"' + ((ui.pqD || 3) === d ? ' class="on"' : '') + '>' + l + '</button>').join('') + '</div><button class="btn sm ghost" id="pqR" title="تحديث">' + icon('sync') + '</button><a class="btn sm ghost pqzs" href="https://dashboard.zid.sa/ar-sa/stores/3296935/orders" target="_blank" rel="noopener" title="افتح طلبات زد واضغط زر «حدّث من زد» من المفضلة"><img class="zidimg" src="img/zid-mark.png" alt="">حدّث من زد</a></div>' +
      (PQ.err ? '<p class="ppbad">' + esc(PQ.err) + '</p>' : '') + teamBoard(meId, inTeam) +
      (PQ.zc === false ? '<p class="pqzn">' + icon('zid') + '<span>الحالات هنا من إيميلات زد بس. عشان أي طلب يصير «جاهز» في زد ينتقل هنا لـ«تجهزت» تلقائياً، اربط زد من <b>الإعدادات ← ربط زد</b>' + ((API.me() || {}).role === 'admin' ? '' : ' (عند المالك)') + '.</span></p>' : PQ.zerr ? '<p class="ppbad">ما قدرت أحدّث الحالات من زد: ' + esc(PQ.zerr) + '</p>' : '') +
      (S.length ? '<div class="pql' + (anim ? ' anim' : '') + '">' + S.map(row).join('') + '</div>' : '<div class="opdone">' + icon('check') + '<b>' + (f === 'all' ? 'ما فيه طلبات في هالفترة' : f !== 'done' ? (ch === 'all' ? 'كل الطلبات تجهزت' : 'كل ' + (ch === 'wa' ? 'طلبات الواتساب' : 'طلبات المتجر') + ' تجهزت') : 'ما تجهز شي في هالفترة') + '</b></div>') + '</section>';
  }
  Views.prep = () => {
    const head = K.head('تجهيز الطلبات', 'امسح كل قطعة قبل التغليف، والبرنامج يوقفك لو فيه غلط', PR.o ? '<button class="btn" id="ppX">' + icon('close') + 'طلب ثاني</button><button id="bk" hidden aria-hidden="true"></button>' : '');
    if (!PR.o) {
      if (!PR.list) loadPL();
      const L = PR.list || [], pcs = L.reduce((a, x) => a + (+x.n || 0), 0), wr = L.reduce((a, x) => a + (x.wrong || []).length, 0);
      const lastB = LASTDONE && Date.now() - LASTDONE.at < 30 * 60e3 ? '<div class="pplast">' + icon('check') + '<span>الطلب <b class="num">#' + esc(LASTDONE.code) + '</b> تجهز. اطبع بوليصته من زد: «إدارة الشحنة» ← «طباعة البوليصة»</span><a class="btn pri sm" href="' + ZURL(LASTDONE.code) + '" target="_blank" rel="noopener">' + icon('print') + 'افتح البوليصة في زد</a><button class="btn ghost sm" id="ppLx" aria-label="إخفاء">' + icon('close') + '</button></div>' : '';
      return head + lastB + '<section class="ppstart"><div class="ppbig">' + icon('scan') + '<h2>امسح رقم الطلب</h2><p>رقم طلب زد من البوليصة أو من الفاتورة</p>' +
        '<form id="ppF" class="ppin"><input id="ppC" inputmode="numeric" autocomplete="off" placeholder="مثال: 504086809" dir="ltr" autofocus><button class="btn pri" type="submit">' + (PR.busy ? 'جاري الفتح…' : 'افتح الطلب') + '</button></form>' +
        (camOK ? '<button class="btn ghost" id="ppCam" type="button">' + icon('camera') + 'امسح بالكاميرا</button>' : '') + (PR.err ? '<p class="ppbad">' + esc(PR.err) + '</p>' : '') + '</div>' +
        '<div class="ppday"><h3>اليوم</h3><div class="ppdk"><div><b class="num">' + L.length + '</b><small>طلب تجهز</small></div><div><b class="num">' + pcs + '</b><small>قطعة انمسحت</small></div><div class="' + (wr ? 'w' : '') + '"><b class="num">' + wr + '</b><small>غلط انمسك قبل التغليف</small></div></div>' +
        (L.length ? '<div class="ppdl">' + L.slice(0, 12).map(x => '<div class="ppdr"><span class="num">#' + esc(x.code) + '</span><span>' + esc(x.by || '') + '</span><span class="num mute">' + esc(hm(x.at)) + '</span>' + ((x.wrong || []).length ? '<span class="ppw">' + (x.wrong || []).length + ' غلط انمسك</span>' : x.complete ? '<span class="ppok">' + icon('check') + '</span>' : '') + (x.complete ? '' : L.some(y => y.code === x.code && y.complete && Date.parse(y.at) > Date.parse(x.at)) ? '<span class="ppw old" title="انحفظ ناقص وبعدين اكتمل">ناقص ← اكتمل بعدين</span>' : '<span class="ppw">ناقص</span>') + '</div>').join('') + '</div>' : '<p class="mute small">ما تجهز شي اليوم للحين</p>') + '</div></section>' + queue();
    }
    const o = PR.o, N = need(), U = unm(), fab = !N.length && U.length > 0, tq = fab ? U.length : N.reduce((a, x) => a + x.q, 0), tg = fab ? U.filter(x => PR.manual[x.k]).length : N.reduce((a, x) => a + Math.min(x.g, x.q), 0), done = allDone(), pc = tq ? Math.round(tg / tq * 100) : 0;
    const warn = (o.cancelled ? '<div class="ppal bad">' + icon('close') + '<b>الطلب ملغي في زد! لا تجهزه ولا تشحنه</b></div>' : '') +
      ((o.preps || []).length ? '<div class="ppal">' + icon('bell') + '<b>هذا الطلب تجهز قبل</b><span>' + esc(o.preps[0].by || '') + ' · ' + esc(shortDay(o.preps[0].at)) + ' ' + esc(hm(o.preps[0].at)) + '. تأكد إنه مو مكرر</span></div>' : '') +
      ((o.swaps || []).length ? '<div class="ppsws">' + icon('sync') + '<div><b>' + (o.swaps.length > 1 ? 'انبدلت أصناف في هذا الطلب' : 'انبدل صنف في هذا الطلب') + '</b>' + o.swaps.map(s => '<p>من <s>' + esc(s.from_name || s.from) + '</s> إلى <b>' + esc(s.to_name || s.to) + '</b><em>·</em><span class="num">' + (+s.q || 0) + '</span> قطعة<em>·</em>' + esc(s.by_name || '') + '<em>·</em>' + esc(shortDay(s.at)) + ' ' + esc(hm(s.at)) + (s.note ? '<small>' + esc(s.note) + '</small>' : '') + '</p>').join('') + (o.swaps.some(s => s.after_prep) ? '<p class="w">الاستبدال صار بعد ما تجهز الطلب: طلّع القديم من البوكس وحط الجديد، ورجّع القديم للمستودع</p>' : '') + '</div></div>' : '') +
      (N.some(x => !x.it.product) ? '<div class="ppal">' + icon('bell') + '<b>فيه صنف ما له باركود في البرنامج</b><span>تأكد منه بعينك واضغط «تأكدت»</span></div>' : '');
    const fl = PR.flash ? '<div class="ppfl ' + (PR.flash.bad ? 'bad' : 'ok') + '" role="alert"><b>' + esc(PR.flash.t) + '</b><span>' + esc(PR.flash.s) + '</span>' + (PR.flash.bad ? '<button class="btn sm" id="ppFX">فهمت، شلتها</button>' : '') + '</div>' : '';
    // القطع: شرايح أفقية، كل شريحة قطعة (ولو كثرت تصير شريط واحد)
    const pcsBar = x => x.q <= 12 ? '<span class="ppsg">' + Array.from({ length: x.q }, (_, i) => '<i' + (i < x.g ? ' class="on"' : '') + '></i>').join('') + '</span>' : '<span class="ppbar"><i style="width:' + Math.min(100, Math.round(x.g / x.q * 100)) + '%"></i></span>';
    const sw = it => !!it.was && it.was !== it.sku; // «بدل» بس إذا الصنف تغيّر فعلاً
    const part = x => { const p = x.it.product, ok = x.g >= x.q;
      return '<div class="pppt' + (ok ? ' ok' : x.g ? ' part' : '') + (sw(x.it) ? ' ppswr' : '') + '">' + thumb(p) + '<div class="ppt"><b>' + esc(p ? p.name : x.it.sku || 'صنف') + '</b>' + (sw(x.it) ? '<span class="ppwas">' + icon('sync') + '<span>بدل <s>' + esc(x.it.was_name || x.it.was) + '</s></span></span>' : '') + '<small>' + [p && p.color ? esc(p.color) : '', p && p.size ? 'مقاس ' + esc(p.size) : '', p && p.barcode ? '<span class="num" dir="ltr">' + esc(p.barcode) + '</span>' : ''].filter(Boolean).join('<em>·</em>') + '</small>' + pcsBar(x) + '</div>' +
        '<div class="ppq">' + (ok ? '<span class="ppck">' + icon('check') + '</span>' : '<b class="num">' + x.g + '</b><span>من ' + x.q + '</span>') + '</div>' +
        (x.g < x.q ? (p && p.barcode && (API.me() || {}).role !== 'admin' ? '<span class="ppneed">' + icon('scan') + 'لازم تنمسح</span>' : p ? '<button class="btn sm ghost ppman" data-ppm="' + esc(x.k) + '" title="بدون مسح">+ يدوي</button>' : '<button class="btn sm" data-ppm="' + esc(x.k) + '">تأكدت</button>') : '') +
        (PR.manual[x.k] ? '<span class="ppmn">' + PR.manual[x.k] + ' يدوي</span>' : '') + (canSwap() && p && p.sku && !o.cancelled ? '<button class="btn sm ppsw" data-ppsw="' + x.i + '" title="العميل غيّر هذا الصنف بصنف ثاني">' + icon('sync') + 'تغيير الصنف</button>' : '') + '</div>'; };
    // نفس سطور الطلب في زد بالضبط (اسم المنتج والكمية والسعر)، وتحت كل سطر القطع اللي تنمسح
    const LN = (o.lines && o.lines.length ? o.lines : [...new Set(N.map(x => x.it.line))].map(l => ({ line: l, name: (N.find(x => x.it.line === l) || {}).it.title, qty: 1 })));
    const rows = LN.map((ln, li) => { const P = N.filter(x => +x.it.line === +ln.line); if (!P.length) return '';
      const lq = P.reduce((a, x) => a + x.q, 0), lg = P.reduce((a, x) => a + Math.min(x.g, x.q), 0), ok = lg >= lq, img = (P.find(x => x.it.product && x.it.product.image) || {}).it;
      const zi = pImg(o, ln.name) || zImg(ln.name);
      return '<article class="ppln' + (ok ? ' ok' : lg ? ' part' : '') + '" style="--d:' + li * 60 + 'ms"><header>' + (zi ? '<img class="ppzi" src="' + esc(zi) + '" alt="" loading="lazy">' : img ? '<img src="' + esc(img.product.image) + '" alt="" loading="lazy">' : '<span class="ppni">' + icon('stock') + '</span>') +
        '<div><small>المنتج في زد</small><b>' + esc(ln.name || 'منتج') + '</b><span><span class="num">' + (+ln.qty || 1) + '</span> × ' + (ln.price != null ? '<span class="num">' + money(ln.price) + '</span>' : '') + '<em>·</em><span class="num">' + lq + '</span> قطعة</span></div>' +
        '<span class="pplc' + (ok ? ' ok' : '') + '">' + (ok ? icon('check') + 'اكتمل' : '<b class="num">' + lg + '</b> من <span class="num">' + lq + '</span>') + '</span></header>' +
        '<div class="ppps">' + P.map(part).join('') + '</div></article>'; }).join('') +
      (U.length ? '<article class="ppln un"><header>' + ((u1 => u1 ? '<img class="ppzi" src="' + esc(u1) + '" alt="" loading="lazy">' : '<span class="ppni">' + icon('stock') + '</span>')(U.length === 1 ? pImg(o, U[0].u.name) : '')) + '<div><small>' + (N.length ? 'بدون باركود' : 'طلب أقمشة') + '</small><b>' + (N.length ? 'أصناف ما لها باركود (أقمشة)' : 'الأقمشة ما لها باركود') + '</b><span>طابق كل صنف بعينك (النوع واللون والكمية) واضغط «جهزته»</span></div></header><div class="ppps">' +
        U.map(x => '<div class="pppt' + (PR.manual[x.k] ? ' ok' : '') + '">' + ((ui_ => ui_ ? '<img class="ppui" src="' + esc(ui_) + '" alt="" loading="lazy">' : '<span class="ppni">' + icon('stock') + '</span>')(pImg(o, x.u.name) || zImg(x.u.name))) + '<div class="ppt"><b>' + esc(x.u.name || 'صنف') + '</b><small>' + (x.u.qty ? 'الكمية ' + esc(x.u.qty) : '') + '</small></div><button class="btn sm' + (PR.manual[x.k] ? ' pri' : '') + '" data-ppu="' + x.k + '">' + (PR.manual[x.k] ? icon('check') + 'جهزته' : 'جهزته') + '</button></div>').join('') + '</div></article>' : '');
    const zs = o.live && o.live.label ? o.live : null, stg = K.pqStage ? K.pqStage(zs ? zs.label : o.status) : null;
    const prog = '<div class="pphd' + (done ? ' ok' : '') + '"><div class="pphi"><span class="pqsrc ' + (o.channel === 'wa' ? 'wa' : 'st zfill') + '">' + (o.channel === 'wa' ? icon('wa') : '<img class="zidimg" src="img/zid-mark.png" alt="زد" draggable="false">') + '</span><div><small>' + (o.channel === 'wa' ? 'طلب واتساب في زد' : 'طلب من متجر زد') + '</small><h2 class="num">#' + esc(o.code) + zLink(o.code, 'big') + '</h2>' + zMeta(o) + zCust(o) + zShip(o) + '</div>' +
      '<div class="ppzst">' + (zs ? '<small>حالته في زد الحين</small><b class="' + (zs.status === 'cancelled' ? 'bad' : '') + '">' + esc(zs.label) + '</b>' : '<small>حالته</small><b>' + esc(o.status || 'جديد') + '</b>') + (stg && K.pqTrack ? K.pqTrack(stg[0]) : '') + (o.live && o.live.err ? '<small class="bad">ما قدرت أقرا حالته من زد</small>' : '') + '</div></div>' +
      (o.owner || o.channel === 'store' ? '<div class="ppown">' + icon('staff') + '<span>' + (o.owner ? 'المسؤول عن تجهيزه: <b>' + esc(o.owner) + '</b>' : 'ما انوزع على أحد') + '</span>' + hoBox(o) + ((API.me() || {}).role === 'admin' && (PQ.team || []).length ? '<label class="ppre">تحويل لـ<select id="ppRe"><option value="">—</option>' + PQ.team.filter(t => t.id !== o.owner_id).map(t => '<option value="' + esc(t.id) + '">' + esc(t.name) + '</option>').join('') + '</select></label>' : '') + '</div>' : '') +
      '<div class="pppg"><div class="pppn"><b class="num">' + tg + '</b><span>من <span class="num">' + tq + '</span> ' + (fab ? 'صنف تأكد' : 'قطعة انمسحت') + '</span><i class="num">' + pc + '%</i></div><div class="pppb"><i style="width:' + pc + '%"></i></div></div></div>';
    const scanBox = fab ? '' : '<form id="ppSF" class="ppscan' + (done ? ' dn' : '') + '"><span class="ppsi">' + icon('scan') + '</span><input id="ppS" autocomplete="off" placeholder="' + (done ? 'كل القطع انمسحت ✓' : 'امسح باركود القطعة هنا') + '" dir="ltr" enterkeyhint="done">' + (camOK ? '<button class="btn pri" type="button" id="ppCam2" aria-label="امسح بالكاميرا">' + icon('camera') + '<span>كاميرا</span></button>' : '') + '</form>';
    const foot = done ? '<div class="ppdone">' + icon('check') + '<div><b>' + (fab ? 'تأكدت من كل الأقمشة' : 'الطلب كامل ومطابق') + '</b><span>جاهز للتغليف' + (PR.wrong.length ? '، وانمسك ' + PR.wrong.length + ' غلط قبل التغليف' : '') + '</span></div><a class="btn ppwb" href="' + ZURL(o.code) + '" target="_blank" rel="noopener">' + icon('print') + 'البوليصة في زد</a><button class="btn pri" id="ppOK"' + (PR.saving ? ' disabled' : '') + '>' + icon('check') + 'تم التجهيز</button></div>'
      : '<div class="ppfoot"><span>باقي <b class="num">' + (tq - tg) + '</b> ' + (fab ? 'صنف' : 'قطعة') + (!fab && U.filter(x => !PR.manual[x.k]).length ? ' و' + U.filter(x => !PR.manual[x.k]).length + ' صنف يحتاج تأكيد' : '') + '</span><button class="btn ghost sm" id="ppPart">إنهاء وهو ناقص</button></div>';
    const pa = PR.ak !== o.code; PR.ak = o.code;
    return head + '<div class="ppwrap' + (pa ? ' anim' : '') + (PR.flash && PR.flash.bad && !PR.flash.sh && (PR.flash.sh = 1) ? ' shake' : '') + '">' + warn + prog + fl + scanBox + '<div class="ppl">' + rows + '</div>' + foot + '</div>';
  };
  async function prepSave(complete, note) {
    if (PR.saving) return; PR.saving = true; redraw('prep');
    const N = need(), items = N.map(x => ({ sku: x.it.sku, name: x.it.product ? x.it.product.name : x.it.title, qty: x.q, scanned: PR.got[x.k] || 0, manual: PR.manual[x.k] || 0 }));
    const code = PR.o.code;
    try { const pid = await ask('prep_save', { code, started_at: PR.start, complete, items, wrong: PR.wrong, note: note || '' }); toast(complete ? 'انحفظ: الطلب #' + code + ' تجهز ✓' : 'انحفظ الطلب ناقص'); if (complete) LASTDONE = { code, at: Date.now() };
      if (complete) zConf().then(c => c && c.connected && c.after_prep !== 'none' ? ask('zid_api', { action: 'prepared', code, prep_id: pid }) : null).then(r => { if (r && r.result) toast('زد: ' + r.result, /ما تغيرت الحالة/.test(r.result)); }).catch(e => toast('زد: ' + (e.userMessage || e.message), true)); prepReset(); PR.lkey = ''; PR.list = null; PQ.at = 0; PQ.list = null; document.dispatchEvent(new Event('kiswa:prep')); redraw('prep'); setTimeout(() => { const c = $('#ppC'); if (c) c.focus(); }, 60); }
    catch (e) { PR.saving = false; toast(e.userMessage || e.message, true); redraw('prep'); }
  }
  // مسح بالكاميرا على كل الأجهزة: قارئ المتصفح، وإلا المكتبة المشتركة (K.detector) للآيفون وسفاري
  async function camScan(onCode) {
    let stream = null, stop = false;
    const d = modal('<div class="row between"><h2>امسح بالكاميرا</h2><button class="btn sm ghost" data-close>إغلاق</button></div><video id="ppV" playsinline muted style="width:100%;border-radius:14px;background:#000;max-height:60vh"></video><p class="mute small" id="ppVm">وجّه الكاميرا على الباركود</p>');
    const end = () => { stop = true; if (stream) stream.getTracks().forEach(t => t.stop()); };
    const say = (h, bad) => { const v = $('#ppV', d.el); if (v && bad) v.style.display = 'none'; const m = $('#ppVm', d.el); if (m) { m.className = bad ? 'ppcamerr' : 'mute small'; m.innerHTML = h; } };
    const ob = new MutationObserver(() => { if (!document.body.contains(d.el)) { end(); ob.disconnect(); } }); ob.observe(document.body, { childList: true, subtree: true });
    const detP = K.detector(); detP.catch(() => { });
    const ask1 = c => navigator.mediaDevices.getUserMedia({ video: c, audio: false });
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw { name: 'NoMedia' };
      try { stream = await ask1({ facingMode: { ideal: 'environment' }, width: { ideal: 1280 } }); } catch (e) { if (e && (e.name === 'OverconstrainedError' || e.name === 'NotFoundError')) stream = await ask1(true); else throw e; }
      if (stop) return end();
      const v = $('#ppV', d.el); v.srcObject = stream; await v.play();
      let det; try { det = await detP; } catch (e) { throw { name: 'NoReader' }; }
      const tick = async () => { if (stop) return; try { const r = await det.detect(v); if (r && r[0]) { const c = r[0].rawValue; if (stop) return; d.close(); end(); onCode(c); return; } } catch (e) { /* */ } setTimeout(tick, 120); };
      tick();
    } catch (e) {
      end(); const n = e && e.name;
      say(n === 'NotAllowedError' || n === 'SecurityError' ? '<b>الكاميرا ممنوعة على البرنامج.</b><br>' + (/iP(hone|ad)/.test(navigator.userAgent) ? 'من الآيفون: الإعدادات ← التطبيقات ← سفاري ← الكاميرا ← «سماح» أو «اسأل»، وارجع أعد المحاولة.' : 'اضغط القفل جنب رابط الموقع فوق ← «الكاميرا» ← «سماح»، وأعد المحاولة. وعلى الماك تأكد كمان من: إعدادات النظام ← الخصوصية والأمان ← الكاميرا ← فعّل المتصفح.')
        : n === 'NoReader' ? '<b>قارئ الباركود ما تحمّل.</b><br>تأكد من الإنترنت وأعد المحاولة.'
        : n === 'NotFoundError' ? '<b>ما لقيت كاميرا في هذا الجهاز.</b><br>استخدم قارئ الباركود أو اكتب الرقم.'
        : n === 'NotReadableError' ? '<b>الكاميرا مفتوحة في برنامج ثاني.</b><br>سكّر البرنامج الثاني (زوم، فيس تايم…) وأعد المحاولة.'
        : n === 'NoMedia' ? '<b>الكاميرا ما تشتغل هنا.</b><br>افتح البرنامج من المتصفح على رابطه، أو استخدم قارئ الباركود.'
        : '<b>ما قدرت أفتح الكاميرا</b> (' + esc(n || 'خطأ') + ').<br>استخدم قارئ الباركود أو اكتب الرقم.', true);
    }
  }
  // تحويل الطلب لزميل (صاحب الطلب بس): يطلب، والزميل يوافق، ولو رفض أو ما رد خلال الوقت تقرر الإدارة
  function hoBox(o) {
    const m = API.me() || {}, H = (K.prepInbox || []).filter(h => h.code === o.code && h.role === 'out'), p = H.find(h => h.status === 'pending');
    if (p) return '<span class="ppho wait">' + icon('wait') + (p.late ? '<span>' + esc(p.to) + ' ما رد، الطلب عند الإدارة تقرر</span>' : '<span>طلبت تحويله لـ<b>' + esc(p.to) + '</b>، ينتظر موافقته</span><button class="btn sm ghost" data-hoc="' + esc(p.id) + '">إلغاء الطلب</button>') + '</span>';
    const r = H.find(h => h.status === 'rejected');
    if (r) return '<span class="ppho bad">' + icon('close') + '<span>' + esc(r.to) + ' ما وافق' + (r.note ? ' (' + esc(r.note) + ')' : '') + '، والإدارة بتقرر</span></span>';
    if (!o.owner_id || o.owner_id !== m.id || m.role === 'admin' || (o.preps || []).some(x => x.complete) || o.cancelled) return '';
    return '<button class="btn sm ghost ppho-ask" id="ppHo">' + icon('handover') + 'ما أقدر أجهزه؟ حوّله لزميلي</button>';
  }
  K.prepOpen = c => { PR.err = ''; prepOpen(c); };
  // استبدال صنف في الطلب (العميل غيّر رأيه): يرجّع القديم للمخزون ويخصم الجديد، وينحفظ سجل الاستبدال على الطلب
  function canSwap() { const r = API.me() || {}; return r.role === 'admin' || r.role === 'warehouse' || !!r.wa_only; }
  function swapDlg(i) {
    const o = PR.o, it = o && (o.items || [])[i], p = it && it.product; if (!p) return;
    const P = st().products || [], max = +it.qty || 1, pre = String(p.sku || '').slice(0, 2), ok = x => x && x.active !== false && x.sku && x.id !== p.id && !x.is_service;
    const L = P.filter(ok).sort((a, b) => (String(b.sku).slice(0, 2) === pre) - (String(a.sku).slice(0, 2) === pre) || String(a.name).localeCompare(String(b.name), 'ar'));
    // البدائل مثل الكاشير: نفس خيارات البوكس اللي فيه هذا الصنف (السجاد أو الشراشف)، وإذا ما فيه، نفس نوعه
    // إذا كان شرشف في بوكس: كل الشراشف بأنواعها وألوانها (مربع ومفصل…). وإذا سجادة: كل نقشات السجاد
    const grp = new Set(), has = (l, id) => Array.isArray(l) && l.map(String).includes(String(id));
    ['robes', 'options'].forEach(f => { if (P.some(b => b.kit_choice && has(b.kit_choice[f], p.id))) P.forEach(b => { const l = b.kit_choice && b.kit_choice[f]; if (Array.isArray(l)) l.forEach(x => grp.add(String(x))); }); });
    // نفس الصنف بألوان ثانية (الاسم نفسه والفرق اللون بين القوسين)، وبعدها خيارات البوكس
    const stem = n => String(n || '').replace(/\([^)]*\)/g, ' ').replace(/\s+لون\s+\S+\s*$/, ' ').replace(/\s+/g, ' ').trim(), st0 = stem(p.name);
    const sib = P.filter(x => ok(x) && stem(x.name) === st0 && x.name !== p.name);
    const kitA = [...grp].map(id => P.find(x => String(x.id) === id)).filter(x => ok(x) && !(Array.isArray(x.kit) && x.kit.length));
    let A = [...new Map(sib.concat(kitA).map(x => [x.id, x])).values()];
    if (!A.length) A = L.filter(x => String(x.sku).slice(0, 2) === pre && (!p.category_id || x.category_id === p.category_id)).slice(0, 12);
    const tag = x => { const m = String(x.name).match(/\(([^)]+)\)/) || String(x.name).match(/لون\s+(\S+)\s*$/); return m ? m[1].trim() : ''; };
    // المتوفر في المستودع الرئيسي (منه تنخصم طلبات المتجر) يجي من القاعدة، لأن فريق الواتساب ما يشوفونه في بياناتهم
    // البدائل مقسمة حسب النوع، وكل نوع بألوانه، ونوع الصنف الحالي أول
    const secs = () => { const M = new Map(); A.forEach(x => { const k = tag(x) ? stem(x.name) : ''; if (!M.has(k)) M.set(k, []); M.get(k).push(x); }); const E = [...M].sort((a, b) => (b[0] === st0) - (a[0] === st0) || (!a[0]) - (!b[0])); return E.length === 1 && !E[0][0] ? [['', E[0][1]]] : E; };
    let S = null; const left = x => S ? Math.max(0, Math.floor(+S[x.id] || 0)) : null;
    const stTxt = x => { const n = left(x); return n == null ? '<span class="small mute">…</span>' : '<span class="small ' + (n ? 'mute' : 'bad') + '">' + (n ? 'متوفر ' + n : 'غير متوفر') + '</span>'; };
    const img = (x, c) => x.image_url ? '<img src="' + esc(x.image_url) + '" alt="" loading="lazy"' + (c ? ' class="' + c + '"' : '') + '>' : K.swatch ? K.swatch(x, '', c ? 'width:100%;height:100%;border-radius:14px' : 'width:40px;height:40px;border-radius:10px') : '<span class="ppni">' + icon('stock') + '</span>';
    let sel = null, man = !A.length;
    const d = modal('<div class="sw2h"><div><h2>تغيير الصنف في الطلب <span class="num">#' + esc(o.code) + '</span></h2><p class="mute small">العميل طلب يغيّر. اختر البديل، والقديم يرجع للمخزون وينخصم الجديد بداله.</p></div><button class="btn sm ghost" data-close>إغلاق</button></div>' +
      '<div class="sw2now">' + '<span class="sw2im">' + img(p, 'sw2i') + '</span><div><small>الصنف الحالي</small><b>' + esc(p.name) + '</b></div>' + icon('sync') + '<div class="sw2to" id="swTo"><small>البديل</small><b>اختر من تحت</b></div></div>' +
      '<div class="sw2tabs" role="tablist"><button type="button" data-tab="a" class="' + (man ? '' : 'on') + '"' + (A.length ? '' : ' hidden') + '>' + icon('stock') + 'البدائل <span class="num">' + A.length + '</span></button><button type="button" data-tab="m" class="' + (man ? 'on' : '') + '">' + icon('search') + 'تغيير يدوي</button></div>' +
      '<div id="swA" class="sw2g"' + (man ? ' hidden' : '') + '>' + secs().map(([h, l]) => (h ? '<h4 class="sw2sh">' + esc(h) + '</h4>' : '') + '<div class="chg">' + l.map(x => '<button type="button" class="chc" data-sw="' + esc(x.id) + '"><span class="sw2ph">' + img(x, 'sw2i') + (tag(x) && !h ? '<em class="sw2tag">' + esc(tag(x)) + '</em>' : '') + '</span><b>' + esc(tag(x) && h ? tag(x) : x.name) + '</b><span class="sw2st">' + stTxt(x) + '</span></button>').join('') + '</div>').join('') + '</div>' +
      '<div id="swM"' + (man ? '' : ' hidden') + '><label class="fld"><span>ابحث عن أي صنف</span><input id="swQ" placeholder="ابحث بالاسم أو الباركود" autocomplete="off"></label><div class="swl" id="swL"></div></div>' +
      '<div class="two"><label class="fld"><span>الكمية (من ' + max + ')</span><input id="swN" inputmode="numeric" dir="ltr" value="' + max + '"></label><label class="fld"><span>السبب</span><input id="swR" placeholder="مثال: العميلة غيّرت السجادة" value="العميل طلب يغيّر"></label></div>' +
      '<div class="row end"><button class="btn" data-close>إلغاء</button><button class="btn pri" id="swOK" disabled>' + icon('sync') + 'تغيير الصنف</button></div>', { wide: true, noFocus: true });
    const pick = x => { sel = x; $('#swOK', d.el).disabled = !x; $('#swTo', d.el).innerHTML = x ? '<small>البديل</small><b>' + esc(x.name) + '</b>' : '<small>البديل</small><b>اختر من تحت</b>'; $('#swTo', d.el).classList.toggle('on', !!x); $$('[data-sw]', d.el).forEach(b => b.classList.toggle('on', !!x && b.dataset.sw === String(x.id))); };
    const list = () => { const q = $('#swQ', d.el).value.trim().toLowerCase(), R = L.filter(x => !q || String(x.name).toLowerCase().includes(q) || [x.barcode, x.sku].concat(x.alt_barcodes || []).filter(Boolean).some(c => String(c).toLowerCase().includes(q))).slice(0, 40);
      $('#swL', d.el).innerHTML = R.length ? R.map(x => '<button type="button" class="swi' + (sel && sel.id === x.id ? ' on' : '') + '" data-sw="' + esc(x.id) + '">' + img(x) + '<span><b>' + esc(x.name) + '</b><small class="num" dir="ltr">' + esc(x.barcode || x.sku) + '</small></span><em class="sw2st">' + stTxt(x) + '</em></button>').join('') : '<p class="mute small">ما فيه صنف بهالاسم</p>';
      bindSel(); };
    const bindSel = () => $$('[data-sw]', d.el).forEach(b => b.onclick = () => pick(P.find(x => String(x.id) === b.dataset.sw)));
    $$('[data-tab]', d.el).forEach(b => b.onclick = () => { man = b.dataset.tab === 'm'; $$('[data-tab]', d.el).forEach(x => x.classList.toggle('on', x === b)); $('#swA', d.el).hidden = man; $('#swM', d.el).hidden = !man; if (man) { list(); setTimeout(() => $('#swQ', d.el).focus(), 30); } });
    $('#swQ', d.el).oninput = list; bindSel(); if (man) { list(); setTimeout(() => $('#swQ', d.el).focus(), 30); }
    const paint = () => $$('[data-sw]', d.el).forEach(b => { const x = P.find(y => String(y.id) === b.dataset.sw), e = x && $('.sw2st', b); if (e) e.innerHTML = stTxt(x); if (x && b.classList.contains('chc')) b.classList.toggle('out', left(x) === 0); });
    ask('swap_stock', [...new Set(A.concat(L).map(x => x.id))]).then(r => { S = r || {}; if (d.el.isConnected) paint(); }).catch(() => { S = {}; if (d.el.isConnected) paint(); });
    $('#swOK', d.el).onclick = async () => {
      const n = +K.digits($('#swN', d.el).value.trim() || '0'); if (!sel) return toast('اختر الصنف الجديد', true); if (!(n >= 1 && n <= max && n === Math.floor(n))) return toast('الكمية من 1 إلى ' + max, true);
      const b = $('#swOK', d.el); b.disabled = true;
      try {
        await ask('zid_swap', o.code, p.sku, sel.sku, n, $('#swR', d.el).value.trim());
        const nw = await ask('prep_get', o.code), gs = {}, ms = {};
        (o.items || []).forEach((x, j) => { const k = lineKey(x, j); gs[x.sku] = (gs[x.sku] || 0) + (PR.got[k] || 0); ms[x.sku] = (ms[x.sku] || 0) + (PR.manual[k] || 0); delete PR.manual[k]; });
        PR.got = {}; (nw.items || []).forEach((x, j) => { const k = lineKey(x, j), q = +x.qty || 1, g = Math.min(q, gs[x.sku] || 0); if (g) { PR.got[k] = g; gs[x.sku] -= g; } const mm = Math.min(q - g, ms[x.sku] || 0); if (mm) { PR.manual[k] = mm; ms[x.sku] -= mm; } });
        PR.o = nw; PQ.at = 0; d.close(); toast('انبدل ' + p.name + ' بـ' + sel.name + ' ورجع القديم للمخزون'); redraw('prep');
      } catch (e) { b.disabled = false; toast(e.userMessage || e.message, true); }
    };
  }
  Views.prep_bind = m => {
    if (ui.pqOpen) { const c = ui.pqOpen; ui.pqOpen = null; setTimeout(() => prepOpen(c), 0); }
    const f = $('#ppF', m); if (f) { f.onsubmit = e => { e.preventDefault(); PR.err = ''; prepOpen($('#ppC', m).value); }; setTimeout(() => { const c = $('#ppC'); if (c && !document.querySelector('.modal')) c.focus(); }, 40); }
    const cam = $('#ppCam', m); if (cam) cam.onclick = () => camScan(c => prepOpen(c));
    const lx = $('#ppLx', m); if (lx) lx.onclick = () => { LASTDONE = null; redraw('prep'); };
    $$('[data-zl]', m).forEach(a => { a.onclick = e => e.stopPropagation(); a.onkeydown = e => e.stopPropagation(); });
    $$('[data-pq]', m).forEach(b => { b.onclick = () => { PR.err = ''; prepOpen(b.dataset.pq); }; b.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); b.click(); } }; });
    const pl = $('.pql', m); if (pl && matchMedia('(hover:hover)').matches) pl.onpointermove = e => { const r = e.target.closest && e.target.closest('.pqr'); if (!r) return; const b = r.getBoundingClientRect(); r.style.setProperty('--mx', (e.clientX - b.left) + 'px'); r.style.setProperty('--my', (e.clientY - b.top) + 'px'); };
    $$('[data-pqf]', m).forEach(b => b.onclick = () => { ui.pqF = b.dataset.pqf; redraw('prep'); });
    $$('[data-pqc]', m).forEach(b => b.onclick = () => { ui.pqC = b.dataset.pqc; redraw('prep'); });
    $$('[data-ppsw]', m).forEach(b => b.onclick = () => swapDlg(+b.dataset.ppsw));
    const re = $('#ppRe', m); if (re) re.onchange = async () => { const id = re.value; if (!id || !PR.o) return; try { await ask('prep_reassign', PR.o.code, id); const t = (PQ.team || []).find(x => x.id === id); PR.o.owner_id = id; PR.o.owner = t ? t.name : ''; PQ.at = 0; PQ.list = null; toast('تحوّل الطلب على ' + (t ? t.name : '')); redraw('prep'); } catch (e) { toast(e.userMessage || e.message, true); re.value = ''; } };
    const ho = $('#ppHo', m); if (ho) ho.onclick = async () => { const r = prompt('ليش تبغى تحوّله؟ (مثلاً: إجازة، مريض، ظرف)'); if (r === null) return; ho.disabled = true; try { await K.prepAsk(PR.o.code, r); toast('انرسل لزميلك، أول ما يوافق يصير عليه'); } catch (e) { toast(e.userMessage || e.message, true); } redraw('prep'); };
    $$('[data-hoc]', m).forEach(b => b.onclick = async () => { try { await K.prepHoCancel(b.dataset.hoc); toast('انلغى طلب التحويل'); } catch (e) { toast(e.userMessage || e.message, true); } redraw('prep'); });
    const pm = $('#pqMine', m); if (pm) pm.onclick = () => { ui.pqMine = !pm.classList.contains('on'); redraw('prep'); };
    $$('[data-pqd]', m).forEach(b => b.onclick = () => { ui.pqD = +b.dataset.pqd; PQ.at = 0; loadPQ(true); });
    const pr = $('#pqR', m); if (pr) pr.onclick = () => { PQ.at = 0; loadPQ(true); };
    // جهاز الباركود: بعض الأجهزة ما ترسل Enter بعد المسح، فنلقط «الدفعة السريعة» لحالها. ولو لزقت مسحتين ورا بعض نفصلهم
    const sf = $('#ppSF', m); if (sf) {
      const i = $('#ppS', m); let ts = [], tmr = 0;
      const go = () => { clearTimeout(tmr); ts = []; const v = i.value; i.value = ''; splitScans(v).forEach(c => scan(c)); };
      sf.onsubmit = e => { e.preventDefault(); go(); };
      i.onkeydown = e => { if (e.key === 'Tab' && i.value.trim()) { e.preventDefault(); go(); } };
      i.oninput = () => { const now = performance.now(); ts.push(now); if (ts.length > 40) ts.shift(); clearTimeout(tmr);
        const v = i.value.trim(); if (v.length < 5) return; // أكواد السجاد قصيرة (RG-MHR = 6 حروف) والقارئ ما يضغط Enter
        // 1) الرقم كامل ومعروف (قطعة في الطلب أو أي منتج): نحسبه على طول، مهما كانت سرعة الجهاز
        const parts = splitScans(v); if (parts.length && parts.every(c => knownCode(c))) { tmr = setTimeout(go, 60); return; }
        // 2) دفعة سريعة (جهاز) أو رقم 13 خانة وقف عنده: نحسبه بعد لحظة حتى لو مو معروف (عشان ينبّه إنه غلط)
        const k = Math.min(ts.length, v.length), fast = k >= 5 && (ts[ts.length - 1] - ts[ts.length - k]) / (k - 1) < 60;
        if (fast) tmr = setTimeout(go, 160); else if (/^\d+$/.test(v) && v.length % 13 === 0) tmr = setTimeout(go, 700); };
      focusScan();
    }
    const cam2 = $('#ppCam2', m); if (cam2) cam2.onclick = () => camScan(c => scan(c));
    const x = $('#ppX', m); if (x) x.onclick = () => { if (PR.o && !allDone() && need().some(z => z.g > 0) && !confirm('الطلب ما خلص تجهيزه. تتركه؟')) return; const c0 = PR.o && PR.o.code; prepReset(); redraw('prep'); setTimeout(() => { const r = c0 && document.querySelector('.pqr[data-pq="' + c0 + '"]'); if (r) { r.scrollIntoView({ block: 'center' }); r.classList.add('back'); } }, 60); };
    // زر «رجوع» فوق: لو فيه طلب مفتوح يرجعك لقائمة الطلبات بدل الصفحة اللي قبل
    const bk = $('#bk', m); if (bk) bk.onclick = () => { const x2 = $('#ppX', m); if (x2) x2.click(); };
    const fx = $('#ppFX', m); if (fx) fx.onclick = () => { PR.flash = null; redraw('prep'); focusScan(); };
    $$('[data-ppm]', m).forEach(b => b.onclick = () => { const k = b.dataset.ppm, it = need().find(z => z.k === k); if (!it) return; if (it.it.product && !confirm('تضيفها بدون مسح؟ المسح أضمن لأنه يكشف اللون والمقاس الغلط')) return; PR.manual[k] = (PR.manual[k] || 0) + 1; PR.done = allDone(); redraw('prep'); focusScan(); });
    $$('[data-ppu]', m).forEach(b => b.onclick = () => { const k = b.dataset.ppu; PR.manual[k] = PR.manual[k] ? 0 : 1; PR.done = allDone(); redraw('prep'); focusScan(); });
    const ok = $('#ppOK', m); if (ok) ok.onclick = () => prepSave(true);
    const pt = $('#ppPart', m); if (pt) pt.onclick = e => { if (!e.detail) { const i = $('#ppS'); if (i) i.focus(); return; } /* ضغطة Enter من قارئ الباركود ما تنهي الطلب */ const why = prompt('ليش بتنهيه وهو ناقص؟ (مثال: صنف خالص)'); if (why == null) return; if (!why.trim()) return toast('اكتب السبب عشان ينحفظ ناقص', true); prepSave(false, why.trim()); };
  };

  // =====================================================================
  // 3) تنبيهات المخزون: قرب يخلص (من سرعة البيع الفعلية) والراكد (ما انباع)
  // =====================================================================
  const SW = { d: null, busy: false, err: '', at: 0 };
  async function loadSW(force) {
    if (SW.busy || (!force && SW.d && Date.now() - SW.at < 120000)) return; SW.busy = true;
    try { SW.d = await ask('stock_watch'); SW.at = Date.now(); SW.err = ''; } catch (e) { SW.err = e.userMessage || e.message; }
    SW.busy = false; redraw('stockwatch');
  }
  const whs = () => (K.visibleWarehouses ? K.visibleWarehouses() : st().warehouses || []);
  function swRows() {
    const D = SW.d, w = ui.swW || '', days = +D.days || 1, W = whs().map(x => x.id);
    return (D.items || []).map(p => {
      const qty = w ? +(p.wh[w] || 0) : W.reduce((a, id) => a + +(p.wh[id] || 0), 0);
      const sold = w ? +((p.sold_wh || {})[w] || 0) : (can('admin', 'accountant') ? +p.sold : W.reduce((a, id) => a + +((p.sold_wh || {})[id] || 0), 0));
      const daily = sold > 0 ? sold / days : 0, left = daily > 0 ? qty / daily : Infinity;
      return Object.assign({}, p, { q: qty, s: sold, daily, left, need30: daily > 0 ? Math.max(0, Math.ceil(daily * 30 - qty)) : 0 });
    });
  }
  const pName = p => esc(p.name) + (p.color && !String(p.name).includes(p.color) ? ' <span class="mute">· ' + esc(p.color) + '</span>' : '') + (p.size ? ' <span class="mute">· ' + esc(p.size) + '</span>' : '');
  const qf = v => (Math.round(v * 10) / 10).toLocaleString('en');
  Views.stockwatch = () => {
    const head = K.head('تنبيهات المخزون', 'وش قرب يخلص ووش راكد، من المبيعات الفعلية', '<button class="btn" id="swR">' + icon('sync') + 'تحديث</button><button class="btn" id="swX">' + icon('down') + 'تصدير</button>');
    if (!SW.d) { loadSW(); return head + (SW.err ? '<div class="card bad">' + esc(SW.err) + '</div>' : '<div class="card"><div class="empty">جاري الحساب…</div></div>'); }
    const D = SW.d, R = swRows(), t = ui.swT || 'low';
    const out = R.filter(p => p.q <= 0 && p.s > 0).sort((a, b) => b.daily - a.daily);
    const low = R.filter(p => p.q > 0 && p.left <= 14).sort((a, b) => a.left - b.left);
    const minHit = R.filter(p => p.q > 0 && +p.min > 0 && p.q <= +p.min && !(p.left <= 14));
    const slow = R.filter(p => p.q > 0 && p.s <= 0).sort((a, b) => (b.q * (+b.cost || 0)) - (a.q * (+a.cost || 0)) || b.q - a.q);
    const slowVal = slow.reduce((a, p) => a + p.q * (+p.cost || 0), 0);
    const wsel = '<label class="swws">' + icon('stock') + '<select id="swW"><option value="">كل المستودعات</option>' + whs().map(w => '<option value="' + w.id + '"' + (ui.swW === w.id ? ' selected' : '') + '>' + esc(w.name) + '</option>').join('') + '</select></label>';
    const tiles = '<section class="opk">' +
      '<button class="opkc ms' + (t === 'low' ? ' sel' : '') + '" data-swt="low"><span>' + icon('bell') + '</span><small>خلص أو يخلص خلال أسبوعين</small><b class="num">' + (out.length + low.length) + '</b><em>' + out.length + ' خلص فعلاً</em></button>' +
      '<button class="opkc df' + (t === 'min' ? ' sel' : '') + '" data-swt="min"><span>' + icon('minus') + '</span><small>تحت الحد الأدنى</small><b class="num">' + minHit.length + '</b><em>الحد محطوط في بطاقة الصنف</em></button>' +
      '<button class="opkc dp' + (t === 'slow' ? ' sel' : '') + '" data-swt="slow"><span>' + icon('hist') + '</span><small>راكد ما انباع</small><b class="num">' + slow.length + '</b><em>قيمته <span class="num">' + big(slowVal) + '</span> ر.س بالتكلفة</em></button></section>';
    const note = '<p class="small mute opnote">' + icon('cal') + ' سرعة البيع محسوبة من مبيعات آخر <b class="num">' + D.days + '</b> يوم (الفروع والمتجر)، من ' + esc(shortDay(D.since)) + '.' + (+D.days < 30 ? ' البرنامج بدأ يسجل المبيعات من ' + esc(shortDay(D.since)) + '، فالأرقام تصير أدق كل ما مرت الأيام.' : '') + '</p>';
    const lowRow = p => '<article class="swr' + (p.q <= 0 ? ' out' : p.left <= 7 ? ' hot' : '') + '">' + (p.image ? '<img src="' + esc(p.image) + '" alt="" loading="lazy">' : '<span class="ppni">' + icon('stock') + '</span>') +
      '<div class="swt"><b>' + pName(p) + '</b><small>' + esc(p.cat || '') + (p.sku ? ' · <span class="num">' + esc(p.sku) + '</span>' : '') + '</small></div>' +
      '<div class="swn"><span><small>الموجود</small><b class="num">' + qf(p.q) + '</b></span><span><small>يبيع يومياً</small><b class="num">' + qf(p.daily) + '</b></span><span class="swl"><small>' + (p.q <= 0 ? 'الحالة' : 'يكفي') + '</small><b>' + (p.q <= 0 ? 'خلص' : '<span class="num">' + Math.max(0, Math.floor(p.left)) + '</span> يوم') + '</b></span><span class="swo"><small>اطلب عشان يكفي شهر</small><b class="num">' + p.need30 + '</b></span></div></article>';
    const slowRow = p => '<article class="swr">' + (p.image ? '<img src="' + esc(p.image) + '" alt="" loading="lazy">' : '<span class="ppni">' + icon('stock') + '</span>') +
      '<div class="swt"><b>' + pName(p) + '</b><small>' + esc(p.cat || '') + (p.sku ? ' · <span class="num">' + esc(p.sku) + '</span>' : '') + '</small></div>' +
      '<div class="swn"><span><small>الموجود</small><b class="num">' + qf(p.q) + '</b></span><span><small>قيمته بالتكلفة</small><b class="num">' + big(p.q * (+p.cost || 0)) + '</b></span><span class="swl"><small>آخر بيع</small><b>' + (p.last_sale ? esc(shortDay(p.last_sale)) : 'ما انباع') + '</b></span>' +
      '<span class="swo"><small>وين موجود</small><b class="small">' + Object.keys(p.wh || {}).filter(w => +p.wh[w] > 0 && (!ui.swW || w === ui.swW)).map(w => esc(K.whName ? K.whName(w) : '') + ' <span class="num">' + qf(+p.wh[w]) + '</span>').join('، ') + '</b></span></div></article>';
    const L = t === 'slow' ? slow : t === 'min' ? minHit : out.concat(low), lim = ui.swN || 60;
    const body = L.length ? '<div class="swl0">' + L.slice(0, lim).map(t === 'slow' ? slowRow : lowRow).join('') + '</div>' + (L.length > lim ? '<button class="btn wide" id="swM">عرض ' + Math.min(60, L.length - lim) + ' زيادة من ' + (L.length - lim) + '</button>' : '')
      : '<div class="card opdone">' + icon('check') + '<b>' + (t === 'slow' ? 'كل الأصناف الموجودة انباع منها' : 'ما فيه صنف قرب يخلص') + '</b><span>' + (t === 'slow' ? 'في آخر ' + D.days + ' يوم' : 'كل الأصناف تكفي أكثر من أسبوعين') + '</span></div>';
    const exp = t === 'slow' ? '<p class="small mute opnote">الأصناف الراكدة تقدر تسوي عليها عرض، أو تنقلها لفرع يبيعها، أو توقف طلبها من المورد.</p>' : '';
    return head + '<div class="swtop">' + wsel + '</div>' + tiles + note + body + exp;
  };
  Views.stockwatch_bind = m => {
    const r = $('#swR', m); if (r) r.onclick = () => { loadSW(true); toast('جاري التحديث…'); };
    const w = $('#swW', m); if (w) w.onchange = () => { ui.swW = w.value; ui.swN = 60; redraw('stockwatch'); };
    $$('[data-swt]', m).forEach(b => b.onclick = () => { ui.swT = b.dataset.swt; ui.swN = 60; redraw('stockwatch'); });
    const mo = $('#swM', m); if (mo) mo.onclick = () => { ui.swN = (ui.swN || 60) + 60; redraw('stockwatch'); };
    const x = $('#swX', m); if (x) x.onclick = () => {
      if (!SW.d) return; const R = swRows(), t = ui.swT || 'low';
      const L = t === 'slow' ? R.filter(p => p.q > 0 && p.s <= 0) : t === 'min' ? R.filter(p => p.q > 0 && +p.min > 0 && p.q <= +p.min) : R.filter(p => (p.q <= 0 && p.s > 0) || (p.q > 0 && p.left <= 14));
      const H = ['الصنف', 'اللون', 'المقاس', 'الرمز', 'الموجود', 'انباع آخر ' + SW.d.days + ' يوم', 'يبيع يومياً', 'يكفي (يوم)', 'اطلب لشهر', 'قيمته بالتكلفة'];
      const rows = L.map(p => [p.name, p.color || '', p.size || '', p.sku || '', qf(p.q), qf(p.s), qf(p.daily), p.left === Infinity ? '' : Math.floor(p.left), p.need30, Math.round(p.q * (+p.cost || 0) * 100) / 100]);
      K.csv('تنبيهات المخزون - ' + (t === 'slow' ? 'راكد' : t === 'min' ? 'تحت الحد' : 'قرب يخلص'), [H].concat(rows));
    };
  };
  // ---------- الإعدادات: ربط زد المباشر ----------
  const ZS = { d: null, busy: false, test: null };
  async function zsLoad() { ZS.busy = true; ZS.d = await zConf(true); ZS.busy = false; if (App.view === 'settings') { App.keepScroll = true; K.render(); } }
  const dtt = t => t ? new Date(t).toLocaleString('ar-SA-u-nu-latn-ca-gregory', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Riyadh' }) : '';
  K.zidSettings = () => {
    if (!ZS.d) { if (!ZS.busy) zsLoad(); return '<div class="empty">جاري التحميل…</div>'; }
    const d = ZS.d, on = d.connected;
    const state = on ? '<div class="zsst on">' + icon('check') + '<div><b>زد مربوط</b><span>الرمز ينتهي بـ <span class="num" dir="ltr">…' + esc(d.tail || '') + '</span> · انحفظ ' + esc(dtt(d.set_at)) + (d.last_ok_at ? ' · آخر اتصال ناجح ' + esc(dtt(d.last_ok_at)) : ' · ما انجرب للحين') + '</span></div></div>' + (d.last_err ? '<div class="zsst bad">' + icon('bell') + '<div><b>آخر محاولة فشلت</b><span>' + esc(d.last_err) + '</span></div></div>' : '')
      : '<div class="zsst">' + icon('zid') + '<div><b>زد غير مربوط</b><span>البرنامج للحين يعرف طلبات زد من الإيميلات بس</span></div></div>';
    return '<h2 style="margin-top:0">ربط زد المباشر</h2><p class="mute" style="margin-top:-4px">لما يربط، شاشة تجهيز الطلبات تقرا حالة الطلب الحين من زد، وبعد ما يخلص الموظف التجهيز تتحول حالته في زد لـ«جاري التجهيز» بنفسها.</p>' + state +
      '<section class="zsbox"><h3>' + (on ? 'إعادة الربط' : 'اربط عن طريق تطبيق زد الخاص') + '</h3>' +
      '<ol class="zsol"><li>من <b>partners.zid.sa ← التطبيقات ← مخزون كسوة قماش ← الإعدادات العامة</b>: انسخ <b>Client Secret</b>.</li><li>الصقه هنا واحفظه. ما يطلع لأحد بعد الحفظ، ولا ينقرا من المتصفح.</li><li>اضغط <b>«اربط بزد»</b> ووافق في صفحة زد. الرمزين يوصلون للبرنامج بنفسهم.</li></ol>' +
      '<form id="zsS" class="stack" autocomplete="off"><label class="f">Client Secret ' + (d.has_secret ? '<small class="zsok">' + icon('check') + 'محفوظ</small>' : '') + '<input id="zsSec" type="password" dir="ltr" autocomplete="off" spellcheck="false" placeholder="' + (d.has_secret ? 'محفوظ، الصق جديد لو تبي تغيره' : '') + '"></label>' +
      '<div class="row"><button class="btn" type="submit">' + icon('check') + 'حفظ</button><button class="btn pri" type="button" id="zsGo"' + (d.has_secret ? '' : ' disabled') + '>' + icon('zid') + 'اربط بزد</button>' + (on ? '<button class="btn" type="button" id="zsT">' + icon('sync') + 'جرّب الاتصال</button><button class="btn ghost" type="button" id="zsX">فك الربط</button>' : '') + '</div></form>' +
      '<details class="zsman"><summary class="small mute">عندي الرمزين جاهزين وأبي ألصقهم بيدي</summary>' +
      '<form id="zsF" class="stack" autocomplete="off"><label class="f">رمز المدير (X-Manager-Token)<input id="zsM" type="password" dir="ltr" autocomplete="off" spellcheck="false"></label>' +
      '<label class="f">رمز التفويض (Authorization)<input id="zsA" type="password" dir="ltr" autocomplete="off" spellcheck="false"></label>' +
      '<div class="row"><button class="btn" type="submit">' + icon('check') + 'حفظ وتجربة</button></div></form></details>' +
      (ZS.test ? '<p class="zst ' + (ZS.test.ok ? 'ok' : 'bad') + '">' + esc(ZS.test.msg) + '</p>' : '') + '</section>' +
      '<section class="zsbox zsbm"><h3>زر «حدّث من زد» (مجاني)</h3><p class="mute">يقرأ حالات الطلبات من صفحة الطلبات في زد ويحدّثها هنا. ما يغيّر شي في زد، وما يلمس المخزون ولا المبالغ.</p>' +
      '<ol class="zsol"><li>اسحب هذا الزر بالماوس وحطه في <b>شريط المفضلة</b> فوق في كروم (إذا مخفي: ‎⌘+Shift+B).</li><li>افتح <b>الطلبات</b> في لوحة زد واضغط الزر من المفضلة.</li><li>يفتح لك البرنامج ويقول كم حالة تحدّثت.</li></ol>' +
      '<p><a class="btn pri zsdrag" draggable="true" href="' + esc(ZBM) + '">' + '<img class="zidimg" src="img/zid-mark.png" alt="">حدّث من زد</a> <button type="button" class="btn ghost" id="zsCopy">' + icon('clip') + 'انسخ الزر</button></p>' +
      '<p class="small mute">إذا البرنامج مفتوح كتطبيق (نافذة بدون شريط المفضلة): افتح الرابط في كروم العادي واسحب الزر هناك. أو اضغط «انسخ الزر»، وبعدين في كروم: كليك يمين على شريط المفضلة ← «إضافة صفحة» ← سمّه «حدّث من زد» والصق في خانة الرابط.</p></section>' +
      '<section class="zsbox"><h3>بعد ما يخلص الموظف تجهيز الطلب</h3><label class="zsr"><input type="radio" name="zsAP" value="preparing"' + (d.after_prep !== 'none' ? ' checked' : '') + '><span><b>حوّل حالته في زد لـ«جاري التجهيز»</b><small>بس إذا كانت حالته «جديد». إذا انغيرت قبل (جاهز، جاري التوصيل…) ما يلمسها</small></span></label>' +
      '<label class="zsr"><input type="radio" name="zsAP" value="none"' + (d.after_prep === 'none' ? ' checked' : '') + '><span><b>لا تغير شي في زد</b><small>يقرا الحالة بس</small></span></label></section>';
  };
  K.zidSettingsBind = m => {
    const f = $('#zsF', m); if (!f) return;
    const test = async () => { ZS.test = { ok: true, msg: 'جاري التجربة…' }; K.render(); try { const r = await ask('zid_api', { action: 'test' }); ZS.test = r && r.ok ? { ok: true, msg: 'الاتصال ناجح ✓' + (r.store ? ' · ' + r.store : '') } : { ok: false, msg: 'الرمز ما انحفظ' }; } catch (e) { ZS.test = { ok: false, msg: e.userMessage || e.message }; } await zsLoad(); };
    f.onsubmit = async e => { e.preventDefault(); const mv = $('#zsM', m).value.trim(), av = ($('#zsA', m) || {}).value || ''; if (mv.length < 20) return toast('الصق رمز المدير كامل', true);
      try { await ask('zid_conf_set', mv, av.trim()); $('#zsM', m).value = ''; if ($('#zsA', m)) $('#zsA', m).value = ''; toast('انحفظ الرمز'); ZC.d = null; await zsLoad(); await test(); } catch (err) { toast(err.userMessage || err.message, true); } };
    const sf = $('#zsS', m); if (sf) sf.onsubmit = async e => { e.preventDefault(); const v = $('#zsSec', m).value.trim(); if (v.length < 10) return toast('الصق Client Secret كامل', true);
      try { await ask('zid_conf_secret', v); $('#zsSec', m).value = ''; toast('انحفظ Client Secret'); await zsLoad(); } catch (err) { toast(err.userMessage || err.message, true); } };
    const bm = $('.zsdrag', m); if (bm) bm.onclick = e => { e.preventDefault(); toast('اسحب الزر لشريط المفضلة في كروم، وبعدين اضغطه وأنت في صفحة طلبات زد'); };
    const cp = $('#zsCopy', m); if (cp) cp.onclick = async () => { try { await navigator.clipboard.writeText(ZBM); toast('انتسخ الزر ✓ الصقه كرابط في المفضلة'); } catch (e) { toast('ما قدرت أنسخ. اسحب الزر بدالها', true); } };
    const go = $('#zsGo', m); if (go) go.onclick = async () => { try { const st = await ask('zid_oauth_begin'); location.href = 'https://qwtnibntzxvhwmssyljx.supabase.co/functions/v1/zid-oauth/connect?state=' + encodeURIComponent(st); } catch (err) { toast(err.userMessage || err.message, true); } };
    const t = $('#zsT', m); if (t) t.onclick = test;
    const x = $('#zsX', m); if (x) x.onclick = async () => { if (!confirm('فك ربط زد؟ شاشة التجهيز ترجع تشتغل بدون قراءة الحالة من زد')) return; try { await ask('zid_conf_clear'); ZS.test = null; ZC.d = null; toast('انفك الربط'); await zsLoad(); } catch (e) { toast(e.userMessage || e.message, true); } };
    $$('[name=zsAP]', m).forEach(r => r.onchange = async () => { try { await ask('zid_conf_after', r.value); toast('انحفظ'); ZC.d = null; await zsLoad(); } catch (e) { toast(e.userMessage || e.message, true); } });
  };
  // رجوع من زد بعد الربط: ?zid=ok|err&zt=..&zm=..
  (() => { const q = new URLSearchParams(location.search), r = q.get('zid'); if (!r) return;
    const t = q.get('zt') || '', mm = q.get('zm') || ''; ['zid', 'zt', 'zm'].forEach(k => q.delete(k));
    history.replaceState(null, '', location.pathname + (q.toString() ? '?' + q : '') + '#settings');
    ui.seTab = 'zid'; ZS.d = null; ZC.d = null;
    setTimeout(async () => { toast(t + (mm ? ' · ' + mm : ''), r !== 'ok'); if (r === 'ok' && API.live && (me() || {}).role === 'admin') { try { const x = await ask('zid_api', { action: 'test' }); ZS.test = x && x.ok ? { ok: true, msg: 'الاتصال ناجح ✓' + (x.store ? ' · ' + x.store : '') } : { ok: false, msg: 'ما انحفظ الربط' }; } catch (e) { ZS.test = { ok: false, msg: e.userMessage || e.message }; } zsLoad(); } }, 1500); })();
  K.stockWatchCount = () => { if (!SW.d) return null; const R = swRows(); return R.filter(p => (p.q <= 0 && p.s > 0) || (p.q > 0 && p.left <= 7)).length; };
})();
