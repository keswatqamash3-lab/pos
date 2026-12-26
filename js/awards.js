// تكريم الشهر: أول أيام الشهر الجديد تطلع لكل موظف تلقائياً بطاقتين: الفرع الأكثر مبيعاً وبائع الشهر
(function () {
  'use strict';
  const { $, $$, esc, r2, st, me, can, branchName, toast, modal, icon, localDay, App } = K;
  const big = n => Math.round(n).toLocaleString('en-US');
  const monthName = ym => new Date(ym + '-15T12:00:00Z').toLocaleDateString('ar-SA-u-ca-gregory-nu-latn', { month: 'long', year: 'numeric' });
  const prevYM = () => { const d = new Date(); const x = new Date(d.getFullYear(), d.getMonth() - 1, 15); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0'); };
  const KEY = 'kiswa-awards-seen';
  const seen = () => { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { return {}; } };
  const short = n => (K.shortName ? K.shortName(n || '') : n || '');
  const first = n => String(n || '').trim().split(/\s+/)[0] || '';

  // نسخة التجربة: تُحسب من فواتيرها
  function local(ym) {
    const sales = st().sales, inM = s => localDay(s.at).slice(0, 7) === ym, [y, m] = ym.split('-').map(Number), p = new Date(y, m - 2, 15), pym = p.getFullYear() + '-' + String(p.getMonth() + 1).padStart(2, '0');
    const sg = s => s.kind === 'invoice' ? 1 : -1, B = new Map(), S = new Map(); let total = 0;
    sales.forEach(s => {
      const d = localDay(s.at).slice(0, 7); if (d !== ym && d !== pym) return; const b = B.get(s.branch_id) || { branch_id: s.branch_id, name: branchName(s.branch_id), net: 0, invoices: 0, prev: 0 };
      if (d === pym) { b.prev = r2(b.prev + sg(s) * s.total); B.set(s.branch_id, b); return; }
      b.net = r2(b.net + sg(s) * s.total); if (s.kind === 'invoice') b.invoices++; B.set(s.branch_id, b); total = r2(total + sg(s) * s.total);
      if (s.salesperson_id) { const x = S.get(s.salesperson_id) || { id: s.salesperson_id, net: 0, invoices: 0, branch_id: s.branch_id }; x.net = r2(x.net + sg(s) * s.total); if (s.kind === 'invoice') x.invoices++; S.set(s.salesperson_id, x); }
    });
    const sellers = [...S.values()].filter(x => x.invoices).map(x => { const s = st().staff.find(z => z.id === x.id) || {}; return Object.assign(x, { name: s.full_name || 'بائع', photo_url: s.photo_url, branch_id: s.branch_id || x.branch_id }); }).sort((a, b) => b.net - a.net);
    return { total, branches: [...B.values()].filter(b => b.net > 0).sort((a, b) => b.net - a.net), sellers };
  }

  // صورة البائع دائرية (اللوحة ما تقص الصور)، وبدونها أول حرف من اسمه
  function roundPhoto(url) {
    return new Promise(ok => {
      if (!url) return ok(null); const im = new Image(); im.crossOrigin = 'anonymous';
      im.onload = () => { try { const n = 360, c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'); x.beginPath(); x.arc(n / 2, n / 2, n / 2, 0, Math.PI * 2); x.clip(); const s = Math.min(im.width, im.height); x.drawImage(im, (im.width - s) / 2, (im.height - s) / 2, s, s, 0, 0, n, n); ok(c.toDataURL('image/png')); } catch (e) { ok(null); } };
      im.onerror = () => ok(null); im.src = url; setTimeout(() => ok(null), 6000);
    });
  }

  function initial(name) {
    try { const n = 360, c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'); x.beginPath(); x.arc(n / 2, n / 2, n / 2 - 10, 0, Math.PI * 2); x.fillStyle = '#3d5d76'; x.fill(); x.lineWidth = 18; x.strokeStyle = '#c9a043'; x.stroke(); x.fillStyle = '#fff'; x.font = '700 150px Readex, system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.direction = 'rtl'; x.fillText(first(name).charAt(0) || '؟', n / 2, n / 2 + 8); return c.toDataURL('image/png'); } catch (e) { return null; }
  }
  const pct = (a, b) => b > 0 ? a / b * 100 : 0;
  function branchCard(b, D, ym) {
    const share = pct(b.net, D.total), grow = b.prev > 0 ? (b.net - b.prev) / b.prev * 100 : null;
    return '<div class="aw aw-b"><img class="aw-logo" src="img/logo-white.png" alt=""><div class="aw-tag">الفرع الأكثر مبيعاً</div><div class="aw-mon">' + esc(monthName(ym)) + '</div>' +
      '<div class="aw-cup">🏆</div><div class="aw-name">' + esc(b.name) + '</div>' +
      '<div class="aw-big"><b>' + big(b.net) + '</b><span>ريال صافي المبيعات</span></div>' +
      '<div class="aw-st"><div><b>' + share.toFixed(0) + '%</b><span>من مبيعات كل الفروع</span></div><div><b>' + big(b.invoices) + '</b><span>فاتورة</span></div>' + (grow != null ? '<div><b>' + (grow >= 0 ? '+' : '') + grow.toFixed(0) + '%</b><span>عن الشهر اللي قبله</span></div>' : '') + '</div>' +
      '<div class="aw-msg">مبروك لفريق ' + esc(b.name) + '، تعبكم وابتسامتكم مع كل عميل صنعت هذا الإنجاز. شكراً لكل واحد فيكم 🤍</div></div>';
  }
  function sellerCard(x, D, ym, photo) {
    const share = pct(x.net, D.total);
    return '<div class="aw aw-s"><img class="aw-logo" src="img/logo.png" alt=""><div class="aw-tag">بائع الشهر</div><div class="aw-mon">' + esc(monthName(ym)) + '</div>' +
      (photo ? '<img class="aw-ph" src="' + photo + '" alt="">' : '<div class="aw-ini">' + esc(first(x.name).charAt(0) || '؟') + '</div>') + '<div class="aw-medal">1</div>' +
      '<div class="aw-name">' + esc(x.name) + '</div><div class="aw-br">' + esc(branchName(x.branch_id)) + '</div>' +
      '<div class="aw-big"><b>' + big(x.net) + '</b><span>ريال صافي المبيعات</span></div>' +
      '<div class="aw-st"><div><b>' + big(x.invoices) + '</b><span>فاتورة</span></div><div><b>' + big(x.invoices ? x.net / x.invoices : 0) + '</b><span>متوسط الفاتورة</span></div><div><b>' + share.toFixed(0) + '%</b><span>من مبيعات كل الفروع</span></div></div>' +
      '<div class="aw-msg">مبروك يا ' + esc(first(x.name)) + '! أنت الأول بين بائعي كسوة قماش في كل الفروع. فخورين فيك، وننتظر منك أكثر 🌟</div></div>';
  }

  async function exportCard(html, name, share) {
    try {
      const page = (await K.snap('<div class="awx">' + html + '</div>', 1080 / (window.innerWidth <= 820 ? 300 : 360)))[0];
      const blob = await new Promise(r => page.cv.toBlob(r, 'image/png')), f = new File([blob], name + '.png', { type: 'image/png' });
      if (share && navigator.canShare && navigator.canShare({ files: [f] })) { try { await navigator.share({ files: [f] }); return; } catch (e) { if (e.name === 'AbortError') return; } }
      K.saveFile(f); toast('نزلت الصورة');
    } catch (e) { toast('تعذر تجهيز الصورة، جرّب مرة ثانية', true); }
  }

  K.showAwards = async (ym, manual) => {
    ym = ym || prevYM();
    let D; try { D = API.live ? await API.ask('month_awards', ym + '-01') : local(ym); } catch (e) { if (manual) toast(e.userMessage || e.message, true); return; }
    const b = (D.branches || [])[0], x = (D.sellers || [])[0];
    if (!b && !x) { if (manual) toast('ما فيه مبيعات في ' + monthName(ym)); return; }
    const photo = x ? (await roundPhoto(x.photo_url)) || initial(x.name) : null;
    const bH = b ? branchCard(b, D, ym) : '', sH = x ? sellerCard(x, D, ym, photo) : '', boss = can('admin', 'accountant', 'branch_manager');
    const conf = '<div class="awconf" aria-hidden="true">' + Array.from({ length: 28 }, (_, i) => '<i style="--x:' + (i * 37 % 100) + '%;--d:' + (i % 7) * 0.18 + 's;--c:' + ['#c9a043', '#3d5d76', '#2b7459', '#b04540', '#708da7'][i % 5] + '"></i>').join('') + '</div>';
    const d = modal(conf + '<div class="row between"><div><h2>🎉 تكريم ' + esc(monthName(ym)) + '</h2><span class="mute small">نتائج الشهر في كل فروع كسوة قماش</span></div><button class="btn sm ghost" data-close>إغلاق</button></div>' +
      (can('admin', 'accountant') ? '<div class="awrep"><span>📘 تقرير ' + esc(monthName(ym)) + ' الكامل جاهز: الفروع والأصناف والأرباح</span><button class="btn sm pri" id="awR">' + icon('reports') + 'افتح التقرير الشهري</button></div>' : '') + '<div class="awg">' + (b ? '<div class="awc">' + bH + '<div class="row awa"><button class="btn sm" data-dl="b">' + icon('down') + 'حفظ صورة</button><button class="btn sm pri" data-sh="b">' + icon('wa') + 'مشاركة</button></div></div>' : '') +
      (x ? '<div class="awc">' + sH + '<div class="row awa"><button class="btn sm" data-dl="s">' + icon('down') + 'حفظ صورة</button><button class="btn sm pri" data-sh="s">' + icon('wa') + 'مشاركة</button>' + (boss ? '<button class="btn sm" id="awC">' + icon('spark') + 'الشهادة</button>' : '') + '</div></div>' : '') + '</div>', { wide: true, noFocus: true });
    d.el.classList.add('awmod');
    const H = { b: [bH, 'الفرع الأكثر مبيعا ' + monthName(ym)], s: [sH, 'بائع الشهر ' + monthName(ym)] };
    $$('[data-dl]', d.el).forEach(z => z.onclick = () => exportCard(H[z.dataset.dl][0], H[z.dataset.dl][1], false));
    $$('[data-sh]', d.el).forEach(z => z.onclick = () => exportCard(H[z.dataset.sh][0], H[z.dataset.sh][1], true));
    const c = $('#awC', d.el); if (c) c.onclick = () => K.certFor(x, 0, ym, false); const rr = $('#awR', d.el); if (rr) rr.onclick = () => { d.close(); K.monthlyReport(ym); };
  };

  // يطلع لحاله أول 7 أيام من الشهر، مرة وحدة لكل موظف على الجهاز
  function check() {
    if (!me() || !st() || $('.modal') || !$('#main') || (App.view === 'pos' && K.cartBusy && K.cartBusy())) return; const now = new Date();
    if (now.getDate() > 7) return; const ym = prevYM(), s = seen(), k = me().id + ':' + ym; if (s[k]) return;
    s[k] = 1; try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { /* */ }
    K.showAwards(ym);
  }
  setTimeout(() => setInterval(() => { try { check(); } catch (e) { /* */ } }, 6000), 4000);
})();
