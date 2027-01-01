// قارئ الباركود في كل البرنامج: نفس القراءة مهما كانت لغة الكيبورد، ومهما كان المؤشر فين
// 1) القارئ يكتب بسرعة جهاز (أسرع من أي إنسان). لو الكيبورد على عربي تطلع حروف عربية (ٌلأ-’أٌ بدل RG-MHR)،
//    فنكتب الحرف الإنجليزي الصحيح من الزر نفسه (e.code) قبل ما يوصل للخانة، ونصلح أول حرف بعد ما يتأكد إنه قارئ.
// 2) في شاشات المسح (التجهيز والجرد والتحويل…) لو المؤشر طلع من خانة المسح، نرجعه لها أول ما يبدأ القارئ.
(function () {
  'use strict';
  const FAST = 45; // أقصى فرق بين حرفين من القارئ (ملي ثانية)
  const ch = (code, shift) => {
    let m = /^Key([A-Z])$/.exec(code); if (m) return shift ? m[1] : m[1].toLowerCase();
    m = /^(?:Digit|Numpad)(\d)$/.exec(code); if (m && !shift) return m[1];
    return { Minus: '-', NumpadSubtract: '-', Period: '.', NumpadDecimal: '.', Slash: '/', NumpadDivide: '/', Space: ' ', Equal: '=', NumpadAdd: '+' }[code] || null;
  };
  let lastT = 0, run = 0, pend = [], key = null, buf = '', t1 = 0, idle = 0;
  const editable = el => el && ((el.tagName === 'INPUT' && !/^(password|checkbox|radio|file|range|color|date|time|number)$/i.test(el.type)) || el.tagName === 'TEXTAREA');
  const SCAN_VIEWS = new Set(['prep', 'count', 'transfers', 'wa', 'zmatch', 'purchases', 'moves', 'quotes', 'rem', 'wait', 'prayer']);
  const scanBox = () => document.querySelector('#ppS') || document.querySelector('#main input[placeholder*="امسح"]:not([disabled]),#main input[placeholder*="باركود"]:not([disabled])');

  document.addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return;
    const now = performance.now(), gap = now - lastT; lastT = now;
    clearTimeout(idle); if (!e.isTrusted) return;
    if (e.key === 'Enter' || e.key === 'Tab') { run = 0; pend = []; key = null; buf = ''; return; }
    const c = ch(e.code, e.shiftKey); if (!c && !(e.key && e.key.length <= 3)) return;
    run = gap < FAST ? run + 1 : 1; key = { c, t: now }; if (run === 1) { buf = ''; t1 = now; } buf += c || '\u0000';
    // القارئ ما أرسل Enter في الآخر: نضغطه نحن، بس إذا الكود لسا في الخانة (يعني ما أحد تعامل معه)
    if (run >= 4) { const n = run, t0 = t1, b = buf; idle = setTimeout(() => {
      const el = document.activeElement; if (!editable(el) || (lastT - t0) / (n - 1) > FAST || b.includes('\u0000')) return;
      if (!el.value.toUpperCase().trimEnd().endsWith(b.toUpperCase().trim())) return;
      const ev = new KeyboardEvent('keydown', { key: 'Enter', code: 'Enter', bubbles: true, cancelable: true }); Object.defineProperty(ev, 'keyCode', { get: () => 13 }); Object.defineProperty(ev, 'which', { get: () => 13 });
      const ok = el.dispatchEvent(ev); el.dispatchEvent(new KeyboardEvent('keyup', { key: 'Enter', code: 'Enter', bubbles: true }));
      if (ok && el.isConnected && el.form && el.value.toUpperCase().trimEnd().endsWith(b.toUpperCase().trim())) el.form.requestSubmit();
    }, 140); }
    // المؤشر برا خانة المسح في شاشة مسح: نرجعه لها قبل ما ينكتب الحرف
    const v = window.K && K.App && K.App.view;
    if (run === 1 && v && SCAN_VIEWS.has(v) && !editable(e.target) && !document.querySelector('.modal')) { const b = scanBox(); if (b && b.offsetParent) b.focus({ preventScroll: true }); }
  }, true);

  document.addEventListener('beforeinput', e => {
    const el = e.target; if (!editable(el) || e.inputType !== 'insertText' || !key || performance.now() - key.t > 30) return;
    const c = key.c; key = null;
    // أول حرفين ننتظر فيهم (ممكن إنسان)، من الثالث وهو سريع يصير أكيد قارئ
    if (run < 3) { if (run === 1) pend = []; if (c && el.selectionStart != null) pend.push({ el, at: el.selectionStart, d: e.data, c }); return; }
    // نصلح الحروف الأولى لو انكتبت عربي (من الآخر للأول عشان ما تتحرك المواقع)
    let cur = el.selectionStart; pend.slice().reverse().forEach(f => { if (f.el === el && f.d !== f.c && el.value.substr(f.at, f.d.length) === f.d) { el.setRangeText(f.c, f.at, f.at + f.d.length, 'preserve'); if (f.at < cur) cur += f.c.length - f.d.length; } }); el.setSelectionRange(cur, cur);
    pend = [];
    if (!c || e.data === c) return;
    e.preventDefault(); el.setRangeText(c, el.selectionStart, el.selectionEnd, 'end');
    el.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText', data: c }));
  }, true);
})();
