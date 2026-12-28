// بطاقات الكاشير وقت الفراغ: تطلع مكان «الفاتورة فاضية» وتختفي أول ما ينضاف صنف
(function () {
  'use strict';
  const { $, esc, money, st, icon, localDay, App } = K, M = window.KMotion;
  const HK = 'kiswa-pos-hide'; let hide = false; try { hide = localStorage.getItem(HK) === '1'; } catch (e) { /* */ }
  const sg = s => s.kind === 'invoice' ? +s.total : -s.total, big = n => Math.round(n).toLocaleString('en-US');
  const hOf = t => +new Date(t).toLocaleString('en-GB', { timeZone: 'Asia/Riyadh', hour: '2-digit', hour12: false }) % 24;
  const m$ = v => hide ? '<span class="msk">•••</span>' : v;
  const tile = (k, v, c, h, x) => { const t = x ? 'button type="button"' : 'div'; return '<' + t + ' class="wg ' + c + '" data-mo="' + k + '" data-mv="' + esc(v + hide) + '" ' + (x || '') + '>' + h + '</' + t.split(' ')[0] + '>'; };

  function html(bid) {
    const hint = '<div class="idh">' + icon('scan') + '<span><b>جاهز للفاتورة الجاية</b><small>امسح الباركود أو اختر صنف من القائمة</small></span><button type="button" class="ib" data-idh title="' + (hide ? 'إظهار الأرقام' : 'إخفاء الأرقام') + '" aria-label="' + (hide ? 'إظهار الأرقام' : 'إخفاء الأرقام') + '" aria-pressed="' + hide + '">' + icon(hide ? 'eyeoff' : 'eye') + '</button></div>';
    if (!K.openShiftOf(bid)) return '<div class="idl"><div class="wgs">' + tile('shut', bid, 'dk w2 ids', '<span class="wlo">' + M.LOCK + '</span><b>الكاشير مقفل</b><small>' + (K.can('admin') ? 'الفرع يفتحه من حسابه' : 'افتحه عشان تبدأ البيع') + '</small>' + ($('#openSh') ? '<span class="idb">فتح الكاشير</span>' : ''), $('#openSh') ? 'data-ido' : '') + '</div></div>';
    const now = new Date(), t = localDay(now), y = localDay(new Date(now - 864e5)), mine = st().sales.filter(s => s.branch_id === bid && s.status !== 'void'), D = mine.filter(s => localDay(s.at) === t), inv = D.filter(s => s.kind === 'invoice');
    const sum = l => l.reduce((a, s) => a + sg(s), 0), net = sum(D), yes = sum(mine.filter(s => localDay(s.at) === y));
    const H = D.map(s => hOf(s.at)), lo = Math.min(9, ...H), hi = Math.max(hOf(now), lo + 1, ...H), V = [0], C = []; let run = 0;
    for (let h = lo; h <= hi; h++) { const x = D.filter(s => hOf(s.at) === h); run += sum(x); V.push(run); C.push(x.filter(s => s.kind === 'invoice').length); }
    const cm = Math.max(1, ...C), br = st().branches.find(b => b.id === bid) || {}, tg = +br.monthly_target || 0, ym = t.slice(0, 7);
    const pct = tg ? sum(mine.filter(s => localDay(s.at).slice(0, 7) === ym)) / tg * 100 : yes > 0 ? net / yes * 100 : 0, lbl = tg ? 'هدف الشهر' : 'من مبيعات أمس';
    const team = new Map(); D.forEach(s => { if (s.salesperson_id) team.set(s.salesperson_id, (team.get(s.salesperson_id) || 0) + sg(s)); });
    const top = [...team].sort((a, b) => b[1] - a[1])[0], who = top && top[1] > 0 && st().staff.find(x => x.id === top[0]);
    const last = inv.reduce((a, s) => !a || s.at > a.at ? s : a, null), tm = d => new Date(d).toLocaleTimeString('en-GB', { timeZone: 'Asia/Riyadh', hour: '2-digit', minute: '2-digit' });
    return '<div class="idl">' + hint + '<div class="wgs">' +
      tile('net', bid + t + Math.round(net), 'dk w2', '<span class="wt">مبيعات الفرع اليوم</span><span class="wn">' + m$('<span class="num">' + big(net) + '</span> <small>ر.س</small>') + '</span>' + M.line(hide ? [0, 0] : V)) +
      tile('inv', bid + t + inv.length, '', '<span class="wt">فواتير اليوم</span><span class="wn num">' + inv.length + '</span><span class="wb" aria-hidden="true">' + C.slice(-12).map((c, i) => '<i class="' + (c === cm ? 'mx' : c ? '' : 'z') + '" style="--n:' + i + ';height:' + (c / cm * 100).toFixed(0) + '%"></i>').join('') + '</span>') +
      tile('ring', lbl + Math.round(pct), 'wrg', M.ring(hide ? 0 : pct, hide ? '•••' : Math.round(pct) + '%', lbl)) +
      (last ? tile('last', last.id, 'w2 idr', '<span class="idt"><small>آخر فاتورة ' + '<i class="num">' + tm(last.at) + '</i></small><b>' + esc(last.salesperson_id ? K.shortName(K.staffName(last.salesperson_id)) : 'بدون بائع') + '</b></span><span class="wpay"><span><span class="num">' + money(last.total) + '</span></span><i>' + M.CHECK + '</i></span>', 'data-idl="' + last.id + '"') : '') +
      (who ? tile('top', who.id, 'w2 idr idp', K.avatar(who) + '<span class="idt"><small>متصدر اليوم</small><b>' + esc(K.shortName(who.full_name)) + '</b></span><b class="num">' + m$(big(top[1])) + '</b>') : '') + '</div></div>';
  }
  // تتحرك إذا تغيّر رقمها، وبعد ما تتقفل نافذة الفاتورة مو وراها
  let wait = null;
  function bind(redraw) {
    const r = $('#lines .idl'); clearInterval(wait); if (!r) return;
    const go = () => M.tiles(r, 'posidle'); if ($('.modal')) wait = setInterval(() => { if (!r.isConnected) return clearInterval(wait); if ($('.modal')) return; clearInterval(wait); go(); }, 250); else go();
    const h = $('[data-idh]', r); if (h) h.onclick = () => { hide = !hide; try { localStorage.setItem(HK, hide ? '1' : '0'); } catch (e) { /* */ } redraw(); };
    const o = $('[data-ido]', r); if (o) o.onclick = () => $('#openSh').click();
    const l = $('[data-idl]', r); if (l) l.onclick = () => { const s = st().sales.find(x => x.id === l.dataset.idl); if (s) K.showReceipt(s); };
  }
  K.idle = { html, bind };
})();
