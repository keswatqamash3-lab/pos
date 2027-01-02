// الهيكل العام: الدخول، القائمة، الأدوات المشتركة، النوافذ، الفاتورة
(function () {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const r2 = n => Math.round((+n + Number.EPSILON) * 100) / 100;
  const money = n => (+n || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const sar = n => '<span class="num">' + money(n) + '</span> <span class="small mute">ر.س</span>';
  const qtyf = n => (+n || 0).toLocaleString('en-US', { maximumFractionDigits: 3 });
  const LOC = 'ar-SA-u-ca-gregory-nu-latn';
  const dt = d => d ? new Date(d).toLocaleString(LOC, { timeZone: 'Asia/Riyadh', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }) : '';
  const dshort = d => d ? new Date(d).toLocaleDateString(LOC, { timeZone: 'Asia/Riyadh', month: 'short', day: 'numeric' }) : '';
  const localDay = d => { const x = new Date(d); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); };
  const today = () => localDay(new Date());

  const ROLE = { admin: 'المالك (أدمن)', accountant: 'محاسب', branch_manager: 'مدير فرع', cashier: 'كاشير', salesperson: 'بائع', warehouse: 'تجهيز طلبات المتجر الإلكتروني', inv_keeper: 'مدير المستودع' };
  const PAY = { cash: 'نقداً', mada: 'مدى', visa: 'فيزا', mastercard: 'ماستركارد', transfer: 'تحويل بنكي', bank: 'بنك', credit: 'آجل' };
  // أيقونات Lucide (ترخيص ISC)
  const I = {
    close: '<path d="M6 6l12 12M18 6L6 18"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    cats: '<path d="M4 20h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/>',
    folder: '<path d="M4 20h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/>',
    moves: '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M8 13h8M8 17h5"/>',
    count: '<rect x="8" y="2" width="8" height="4" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="m9 14 2 2 4-4"/>',
    sort: '<path d="M7 4v16M3 8l4-4 4 4M17 20V4M13 16l4 4 4-4"/>',
    pen: '<path d="M4 20h4L19.5 8.5a2.1 2.1 0 0 0-4-4L4 16v4z"/><path d="M14 6l4 4"/>',
  eye: '<path d="M2 12s3.600-7 10-7 10 7 10 7-3.600 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
    eyeoff: '<path d="M9.900 5.200A9.800 9.800 0 0 1 12 5c6.400 0 10 7 10 7a17 17 0 0 1-2.700 3.600"/><path d="M6.600 6.600A16.500 16.500 0 0 0 2 12s3.600 7 10 7a9.700 9.700 0 0 0 5.400-1.600"/><path d="M9.900 9.900a3 3 0 0 0 4.200 4.200"/><path d="m3 3 18 18"/>',
    minus: '<path d="M5 12h14"/>',
    filter: '<path d="M3 6h18"/><path d="M7 12h10"/><path d="M10 18h4"/>',
    all: '<circle cx="6" cy="6" r="2.5"/><circle cx="18" cy="6" r="2.5"/><circle cx="6" cy="18" r="2.5"/><circle cx="18" cy="18" r="2.5"/>',
    vl: '<rect x="4" y="3" width="16" height="18" rx="2.5"/><path d="M4 15h16"/>',
    vm: '<rect x="3" y="3" width="7.5" height="7.5" rx="1.5"/><rect x="13.5" y="3" width="7.5" height="7.5" rx="1.5"/><rect x="3" y="13.5" width="7.5" height="7.5" rx="1.5"/><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="1.5"/>',
    vw: '<rect x="3" y="4" width="6" height="6" rx="1.5"/><path d="M13 7h8"/><rect x="3" y="14" width="6" height="6" rx="1.5"/><path d="M13 17h8"/>',
    vs: '<path d="M4 5h4"/><path d="M4 12h4"/><path d="M4 19h4"/><path d="M12 5h8"/><path d="M12 12h8"/><path d="M12 19h8"/>',
    plus: '<path d="M5 12h14"/><path d="M12 5v14"/>',
    moon: '<path d="M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5a8.5 8.5 0 1 0 11 11Z"/>',
    cal: '<rect x="3" y="4.5" width="18" height="16.5" rx="3"/><path d="M3 9.5h18M8 2.5v4M16 2.5v4"/><path d="M7.5 14h3v3h-3z"/>',
    week: '<rect x="3" y="4.5" width="18" height="16.5" rx="3"/><path d="M3 9.5h18M8 2.5v4M16 2.5v4M7 14h.01M10.5 14h.01M14 14h.01M17.5 14h.01M7 17.5h.01M10.5 17.5h.01M14 17.5h.01"/>',
    hist: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/><path d="M12 7.5V12l3 2"/>',
    calprev: '<rect x="3" y="4.5" width="18" height="16.5" rx="3"/><path d="M3 9.5h18M8 2.5v4M16 2.5v4"/><path d="m13.5 13-2.5 2.5 2.5 2.5"/>',
    up: '<path d="M12 15V3"/><path d="m7 8 5-5 5 5"/><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>',
    grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
    list: '<path d="M8 6h13M8 12h13M8 18h13"/><circle cx="3.5" cy="6" r="1"/><circle cx="3.5" cy="12" r="1"/><circle cx="3.5" cy="18" r="1"/>',
    camera: '<path d="M13.997 4a2 2 0 0 1 1.76 1.05l.486.9A2 2 0 0 0 18.003 7H20a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2h1.997a2 2 0 0 0 1.759-1.048l.489-.904A2 2 0 0 1 10.004 4z"/><circle cx="12" cy="13" r="3"/>',
    spark: '<path d="M11.017 2.814a1 1 0 0 1 1.966 0l1.051 5.558a2 2 0 0 0 1.594 1.594l5.558 1.051a1 1 0 0 1 0 1.966l-5.558 1.051a2 2 0 0 0-1.594 1.594l-1.051 5.558a1 1 0 0 1-1.966 0l-1.051-5.558a2 2 0 0 0-1.594-1.594l-5.558-1.051a1 1 0 0 1 0-1.966l5.558-1.051a2 2 0 0 0 1.594-1.594z"/><path d="M20 2v4"/><path d="M22 4h-4"/><circle cx="4" cy="20" r="2"/>',
    handover: '<path d="M11 15h2a2 2 0 1 0 0-4h-3c-.6 0-1.1.2-1.4.6L3 17"/><path d="m7 21 1.6-1.4c.3-.4.8-.6 1.4-.6h4c1.1 0 2.1-.4 2.8-1.2l4.6-4.4a2 2 0 0 0-2.75-2.91l-4.2 3.9"/><path d="m2 16 6 6"/><circle cx="16" cy="9" r="2.9"/><circle cx="6" cy="5" r="3"/>',
    clip: '<path d="m16 6-8.414 8.586a2 2 0 0 0 2.829 2.829l8.414-8.586a4 4 0 1 0-5.657-5.657l-8.379 8.551a6 6 0 1 0 8.485 8.485l8.379-8.551"/>',
    dash: '<rect width="7" height="9" x="3" y="3" rx="1"/><rect width="7" height="5" x="14" y="3" rx="1"/><rect width="7" height="9" x="14" y="12" rx="1"/><rect width="7" height="5" x="3" y="16" rx="1"/>',
    pos: '<path d="M15 21v-5a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v5"/><path d="M17.774 10.31a1.12 1.12 0 0 0-1.549 0 2.5 2.5 0 0 1-3.451 0 1.12 1.12 0 0 0-1.548 0 2.5 2.5 0 0 1-3.452 0 1.12 1.12 0 0 0-1.549 0 2.5 2.5 0 0 1-3.77-3.248l2.889-4.184A2 2 0 0 1 7 2h10a2 2 0 0 1 1.653.873l2.895 4.192a2.5 2.5 0 0 1-3.774 3.244"/><path d="M4 10.95V19a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8.05"/>',
    shifts: '<path d="M3 11h3.75a2 2 0 0 1 1.6.8l.45.6a4 4 0 0 0 6.4 0l.45-.6a2 2 0 0 1 1.6-.8H21"/><path d="M3 7h18"/><rect x="3" y="3" width="18" height="18" rx="2"/>',
    invoices: '<path d="M13 16H8"/><path d="M14 8H8"/><path d="M16 12H8"/><path d="M4 3a1 1 0 0 1 1-1 1.3 1.3 0 0 1 .7.2l.933.6a1.3 1.3 0 0 0 1.4 0l.934-.6a1.3 1.3 0 0 1 1.4 0l.933.6a1.3 1.3 0 0 0 1.4 0l.933-.6a1.3 1.3 0 0 1 1.4 0l.934.6a1.3 1.3 0 0 0 1.4 0l.933-.6A1.3 1.3 0 0 1 19 2a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1 1.3 1.3 0 0 1-.7-.2l-.933-.6a1.3 1.3 0 0 0-1.4 0l-.934.6a1.3 1.3 0 0 1-1.4 0l-.933-.6a1.3 1.3 0 0 0-1.4 0l-.933.6a1.3 1.3 0 0 1-1.4 0l-.934-.6a1.3 1.3 0 0 0-1.4 0l-.933.6a1.3 1.3 0 0 1-.7.2 1 1 0 0 1-1-1z"/>',
    stock: '<path d="M11 21.73a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73z"/><path d="M12 22V12"/><polyline points="3.29 7 12 12 20.71 7"/><path d="m7.5 4.27 9 5.15"/>',
    transfers: '<path d="M8 3 4 7l4 4"/><path d="M4 7h16"/><path d="m16 21 4-4-4-4"/><path d="M20 17H4"/>',
    purchases: '<path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2"/><path d="M15 18H9"/><path d="M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.624l-3.48-4.35A1 1 0 0 0 17.52 8H14"/><circle cx="17" cy="18" r="2"/><circle cx="7" cy="18" r="2"/>',
    expenses: '<path d="M12 17V7"/><path d="M16 8h-6a2 2 0 0 0 0 4h4a2 2 0 0 1 0 4H8"/><path d="M4 3a1 1 0 0 1 1-1 1.3 1.3 0 0 1 .7.2l.933.6a1.3 1.3 0 0 0 1.4 0l.934-.6a1.3 1.3 0 0 1 1.4 0l.933.6a1.3 1.3 0 0 0 1.4 0l.933-.6a1.3 1.3 0 0 1 1.4 0l.934.6a1.3 1.3 0 0 0 1.4 0l.933-.6A1.3 1.3 0 0 1 19 2a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1 1.3 1.3 0 0 1-.7-.2l-.933-.6a1.3 1.3 0 0 0-1.4 0l-.934.6a1.3 1.3 0 0 1-1.4 0l-.933-.6a1.3 1.3 0 0 0-1.4 0l-.933.6a1.3 1.3 0 0 1-1.4 0l-.934-.6a1.3 1.3 0 0 0-1.4 0l-.933.6a1.3 1.3 0 0 1-.7.2 1 1 0 0 1-1-1z"/>',
    staff: '<path d="M18 21a8 8 0 0 0-16 0"/><circle cx="10" cy="8" r="5"/><path d="M22 20c0-3.37-2-6.5-4-8a5 5 0 0 0-.45-8.3"/>',
    accounting: '<path d="M12 5v16"/><path d="m16 12 2 2 4-4"/><path d="M22 6V5a2 2 0 0 0-1.999-2L16 3.002A5 5 0 0 0 12 5a5 5 0 0 0-4-2H4a2 2 0 0 0-2 2v12a2 2 0 0 0 1.999 2H8a5 5 0 0 1 4 2 5 5 0 0 1 4-2h4.001A2 2 0 0 0 22 17v-1.344"/>',
    reports: '<path d="M3 3v16a2 2 0 0 0 2 2h16"/><path d="M18 17V9"/><path d="M13 17V5"/><path d="M8 17v-3"/>',
    settings: '<path d="M9.671 4.136a2.34 2.34 0 0 1 4.659 0 2.34 2.34 0 0 0 3.319 1.915 2.34 2.34 0 0 1 2.33 4.033 2.34 2.34 0 0 0 0 3.831 2.34 2.34 0 0 1-2.33 4.033 2.34 2.34 0 0 0-3.319 1.915 2.34 2.34 0 0 1-4.659 0 2.34 2.34 0 0 0-3.32-1.915 2.34 2.34 0 0 1-2.33-4.033 2.34 2.34 0 0 0 0-3.831A2.34 2.34 0 0 1 6.35 6.051a2.34 2.34 0 0 0 3.319-1.915"/><circle cx="12" cy="12" r="3"/>',
    sync: '<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/>',
    menu: '<path d="M4 5h16"/><path d="M4 12h16"/><path d="M4 19h16"/>',
    scan: '<path d="M3 7V5a2 2 0 0 1 2-2h2"/><path d="M17 3h2a2 2 0 0 1 2 2v2"/><path d="M21 17v2a2 2 0 0 1-2 2h-2"/><path d="M7 21H5a2 2 0 0 1-2-2v-2"/><path d="M8 7v10"/><path d="M12 7v10"/><path d="M17 7v10"/>',
    quote: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M8 13h5"/><path d="M8 17h3"/><path d="M16 13.5v4"/><path d="M14.5 15.5h3"/>',
    leaders: '<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4z"/><path d="M17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3"/>',
    ai: '<path d="M12 3l1.9 4.6L18.5 9.5l-4.6 1.9L12 16l-1.9-4.6L5.5 9.5l4.6-1.9z"/><path d="M19 15l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z"/>',
    live: '<path d="M3 12h4l3-8 4 16 3-8h4"/>',
    boss: '<path d="M3 3v18h18"/><path d="m7 14 4-4 3 3 5-6"/><circle cx="19" cy="7" r="1.6"/>',
    quotes: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M8 13h5"/><path d="M8 17h3"/><path d="M16 13.5v4"/><path d="M14.5 15.5h3"/>',
    cart: '<circle cx="8" cy="21" r="1"/><circle cx="19" cy="21" r="1"/><path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12"/>',
    hold: '<rect x="14" y="3" width="5" height="18" rx="1"/><rect x="5" y="3" width="5" height="18" rx="1"/>',
    ret: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 5.5 5.5 5.5 5.5 0 0 1-5.5 5.5H11"/>',
    back: '<path d="m9 18 6-6-6-6"/>', lock: '<rect x="4.500" y="10.500" width="15" height="10" rx="2.500"/><path d="M8 10.500V7.500a4 4 0 0 1 8 0v3"/><path d="M12 14.500v2.500"/>', goback: '<path d="M4 12h15"/><path d="m13 6 6 6-6 6"/>', home: '<path d="m3.500 11 8.500-7 8.500 7"/><path d="M5.500 9.500V20h13V9.500"/><path d="M10 20v-5.500h4V20"/>',
    print: '<path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><path d="M6 9V3a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v6"/><rect x="6" y="14" width="12" height="8" rx="1"/>',
    wa: '<path d="M2.992 16.342a2 2 0 0 1 .094 1.167l-1.065 3.29a1 1 0 0 0 1.236 1.168l3.413-.998a2 2 0 0 1 1.099.092 10 10 0 1 0-4.777-4.719"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    truck: '<path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2"/><path d="M15 18H9"/><path d="M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.624l-3.48-4.35A1 1 0 0 0 17.52 8H14"/><circle cx="17" cy="18" r="2"/><circle cx="7" cy="18" r="2"/>',
    down: '<path d="M12 15V3"/><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/>',
    cash: '<rect width="20" height="12" x="2" y="6" rx="2"/><circle cx="12" cy="12" r="2"/><path d="M6 12h.01M18 12h.01"/>',
    card: '<rect width="20" height="14" x="2" y="5" rx="2"/><line x1="2" x2="22" y1="10" y2="10"/><path d="M6 14h2"/>',
    wallet: '<rect x="6" y="2" width="12" height="20" rx="2" ry="2"/><path d="M12 18h.01"/>',
    bank: '<path d="M10 18v-7"/><path d="M11.119 2.205a2 2 0 0 1 1.762 0l7.84 3.846A.5.5 0 0 1 20.5 7h-17a.5.5 0 0 1-.22-.949z"/><path d="M14 18v-7"/><path d="M18 18v-7"/><path d="M3 22h18"/><path d="M6 18v-7"/>',
    split: '<path d="M16 3h5v5"/><path d="M8 3H3v5"/><path d="M12 22v-8.3a4 4 0 0 0-1.172-2.872L3 3"/><path d="m15 9 6-6"/>',
    customers: '<circle cx="9" cy="8" r="4"/><path d="M2 20a7 7 0 0 1 14 0"/><path d="M19 8v6"/><path d="M22 11h-6"/>',
    mine: '<circle cx="12" cy="8" r="5"/><path d="M20 21a8 8 0 0 0-16 0"/>',
    out: '<path d="m16 17 5-5-5-5"/><path d="M21 12H9"/><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>',
    mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
    star: '<path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.5 9.7l5.9-.9z"/>',
    tasks: '<rect x="4" y="3" width="16" height="18" rx="2.5"/><path d="m8 9 1.6 1.6L12.5 7.8"/><path d="M14.5 9h2"/><path d="m8 15 1.6 1.6 2.9-2.8"/><path d="M14.5 15h2"/>',
    bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 0 0 4 0"/>',
    chat: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v8a2.5 2.5 0 0 1-2.5 2.5H10l-4.5 4v-4h0A1.5 1.5 0 0 1 4 14.5z"/><path d="M8.5 8.5h7M8.5 11.5h4.5"/>',
    send: '<path d="M21 3 10.5 13.5"/><path d="M21 3 14.5 21l-4-7.5L3 9.5z"/>',
    play: '<path d="M8 5.5v13l10-6.5z"/>',
    pause: '<path d="M8 5h3v14H8zM13 5h3v14h-3z"/>',
    file: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/>',
    users: '<circle cx="9" cy="8" r="3.2"/><path d="M3.5 19a5.5 5.5 0 0 1 11 0"/><circle cx="17" cy="9" r="2.4"/><path d="M15.5 14.2A4.5 4.5 0 0 1 21 18.5"/>',
    tag: '<path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8z"/><circle cx="7.5" cy="7.5" r="1.5"/>',
    price: '<path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8z"/><circle cx="7.5" cy="7.5" r="1.5"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    globe: '<circle cx="12" cy="12" r="10"/><path d="M2 12h20"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>',
    key: '<path d="M2.586 17.414A2 2 0 0 0 2 18.828V21a1 1 0 0 0 1 1h3a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h1a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h.172a2 2 0 0 0 1.414-.586l.814-.814a6.5 6.5 0 1 0-4-4z"/><circle cx="16.5" cy="7.5" r=".5" fill="currentColor"/>',
    trash: '<path d="M10 11v6"/><path d="M14 11v6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M3 6h18"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
    percent: '<line x1="19" x2="5" y1="5" y2="19"/><circle cx="6.5" cy="6.5" r="2.5"/><circle cx="17.5" cy="17.5" r="2.5"/>',
    note: '<path d="M2 6h4"/><path d="M2 10h4"/><path d="M2 14h4"/><path d="M2 18h4"/><rect width="16" height="20" x="4" y="2" rx="2"/><path d="M9.5 8h5"/><path d="M9.5 12H16"/><path d="M9.5 16H14"/>',
    fabric: '<path d="M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83z"/><path d="M2 12a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 12"/><path d="M2 17a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 17"/>',
    set: '<path d="M20.38 3.46 16 2a4 4 0 0 1-8 0L3.62 3.46a2 2 0 0 0-1.34 2.23l.58 3.47a1 1 0 0 0 .99.84H6v10c0 1.1.9 2 2 2h8a2 2 0 0 0 2-2V10h2.15a1 1 0 0 0 .99-.84l.58-3.47a2 2 0 0 0-1.34-2.23"/>',
    rug: '<path d="M19 17V5a2 2 0 0 0-2-2H4"/><path d="M8 21h12a2 2 0 0 0 2-2v-1a1 1 0 0 0-1-1H11a1 1 0 0 0-1 1v1a2 2 0 1 1-4 0V5a2 2 0 1 0-4 0v2a1 1 0 0 0 1 1h3"/>',
    gift: '<path d="M12 7v14"/><path d="M20 11v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-8"/><path d="M7.5 7a1 1 0 0 1 0-5A4.8 8 0 0 1 12 7a4.8 8 0 0 1 4.5-5 1 1 0 0 1 0 5"/><rect x="3" y="7" width="18" height="4" rx="1"/>',
    qr: '<rect x="3" y="3" width="7" height="7" rx="1.500"/><rect x="14" y="3" width="7" height="7" rx="1.500"/><rect x="3" y="14" width="7" height="7" rx="1.500"/><path d="M14 14h3v3M21 14v.01M14 21h.01M17.500 21H21v-3.500"/>',
    wait: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5.2l3.4 2"/>',
    rem: '<circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M20 4 8.120 15.880M14.470 14.480 20 20M8.120 8.120 12 12"/>',
    odd: '<path d="M12 3 4.500 6v5.500c0 4.600 3.100 8 7.500 9.500 4.400-1.500 7.500-4.900 7.500-9.500V6z"/><path d="M12 8.500v4.200"/><path d="M12 16h.01"/>',
    loyal: '<path d="M12 20.500S3.500 15.700 3.500 9.700A4.700 4.700 0 0 1 12 7a4.700 4.700 0 0 1 8.500 2.700c0 6-8.500 10.800-8.500 10.800z"/>',
    acc: '<path d="M16 10a4 4 0 0 1-8 0"/><path d="M3.103 6.034h17.794"/><path d="M3.4 5.467a2 2 0 0 0-.4 1.2V20a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6.667a2 2 0 0 0-.4-1.2l-2-2.667A2 2 0 0 0 17 2H7a2 2 0 0 0-1.6.8z"/>',
  };
  const IA = { prayer: 'stock', wa_today: 'bell', wa_cust: 'customers', wa_com: 'percent', wa_rep: 'reports', wa_store: 'globe', wa_follow: 'clip', wa_reply: 'quote', wa_goal: 'star', wa_calc: 'price', zmatch: 'check', prep: 'scan', stockwatch: 'bell' };
  const icon = k => k === 'zid' ? '<svg class="i i-zid" aria-hidden="true" viewBox="0 0 24 24"><image href="img/zid-mark.png" x="0" y="0" width="24" height="24" preserveAspectRatio="xMidYMid slice"/></svg>' : '<svg class="i i-' + k + '" aria-hidden="true" viewBox="0 0 24 24">' + (I[k] || I[IA[k]] || '') + '</svg>';
  // [الشاشة، الاسم، الصلاحيات، المجموعة]
  const NAV = [
    ['pos', 'نقطة البيع', ['admin', 'branch_manager', 'cashier'], ''],
    ['boss', 'اللوحة الرئيسية', ['admin', 'accountant', 'branch_manager'], ''],
    ['chat', 'المحادثات', ['admin', 'accountant', 'branch_manager', 'cashier', 'salesperson', 'warehouse'], ''],
    ['ai', 'المساعد الذكي', ['admin', 'accountant'], ''],
    ['mine', 'مبيعاتي وعمولتي', ['salesperson'], ''],
    ['invoices', 'الفواتير', ['admin', 'accountant', 'branch_manager', 'cashier', 'salesperson'], 'المبيعات'],
    ['quotes', 'عروض الأسعار', ['admin', 'accountant', 'branch_manager', 'cashier', 'salesperson'], 'المبيعات'],
    ['leaders', 'ترتيب البائعين', ['admin', 'accountant', 'branch_manager', 'cashier', 'salesperson', 'warehouse'], 'المبيعات'],
    ['customers', 'العملاء', ['admin', 'accountant', 'branch_manager', 'cashier'], 'المبيعات'],
    ['wa', 'مبيعات الواتساب', ['admin', 'accountant', 'branch_manager', 'salesperson'], 'المبيعات'],
    ['wa_follow', 'المتابعة', ['admin', 'accountant', 'branch_manager', 'salesperson'], 'المبيعات'], ['wa_reply', 'الردود الجاهزة', ['admin', 'accountant', 'branch_manager', 'salesperson'], 'المبيعات'], ['wa_calc', 'حاسبة الطلب', ['admin', 'accountant', 'branch_manager', 'salesperson'], 'المبيعات'], ['wa_goal', 'أهدافي', ['admin', 'accountant', 'branch_manager', 'salesperson'], 'المبيعات'],
    ['wa_today', 'متابعتي اليوم', ['admin', 'accountant', 'branch_manager', 'salesperson'], 'المبيعات'], ['wa_cust', 'العملاء', ['admin', 'accountant', 'branch_manager', 'salesperson'], 'المبيعات'], ['wa_rep', 'التقارير', ['admin', 'accountant', 'branch_manager', 'salesperson'], 'المبيعات'], ['wa_com', 'عمولتي', ['admin', 'accountant', 'branch_manager', 'salesperson'], 'المبيعات'],
    ['zmatch', 'مطابقة الواتساب وزد', ['admin', 'accountant'], 'المبيعات'],
    ['prep', 'تجهيز الطلبات', ['admin', 'warehouse'], 'المبيعات'],
    ['wait', 'قائمة الانتظار', ['admin', 'accountant', 'branch_manager', 'cashier', 'salesperson'], 'المبيعات'],
    ['loyal', 'الولاء والرصيد', ['admin', 'accountant'], 'المبيعات'],
    ['shifts', 'الكاشيرات', ['admin', 'accountant', 'branch_manager', 'cashier'], 'المبيعات'],
    ['reports', 'التقارير', ['admin', 'accountant', 'branch_manager', 'cashier'], 'المبيعات'],
    ['stock', 'المنتجات', ['admin', 'accountant', 'branch_manager', 'warehouse'], 'المخزون والمشتريات'],
    ['prayer', 'منتجات الصلاة', ['admin', 'accountant', 'warehouse', 'branch_manager'], 'المخزون والمشتريات'],
    ['stockwatch', 'تنبيهات المخزون', ['admin', 'accountant', 'branch_manager', 'warehouse'], 'المخزون والمشتريات'],
    ['cats', 'إدارة الفئات', ['admin'], 'المخزون والمشتريات'],
    ['moves', 'السندات المخزنية', ['admin', 'accountant', 'branch_manager', 'warehouse'], 'المخزون والمشتريات'],
    ['count', 'جرد مخزون', ['admin', 'branch_manager', 'warehouse'], 'المخزون والمشتريات'],
    ['transfers', 'تحويل مخزون', ['admin', 'branch_manager', 'warehouse'], 'المخزون والمشتريات'],
    ['rem', 'ركن البواقي', ['admin', 'accountant', 'branch_manager', 'cashier', 'salesperson'], 'المخزون والمشتريات'],
    ['purchases', 'المشتريات والموردون', ['admin', 'accountant', 'branch_manager', 'warehouse'], 'المخزون والمشتريات'],
    ['expenses', 'المصروفات', ['admin', 'accountant', 'branch_manager', 'cashier'], 'الإدارة'],
    ['accounting', 'المحاسبة', ['admin', 'accountant'], 'الإدارة'],
    ['odd', 'العمليات الغريبة', ['admin', 'accountant'], 'الإدارة'],
    ['tasks', 'المهام', ['admin', 'accountant', 'branch_manager', 'cashier', 'salesperson'], 'الإدارة'],
    ['mist', 'سجل الأخطاء', ['admin', 'accountant', 'branch_manager'], 'الإدارة'],
    ['staff', 'الموظفون والعمولات', ['admin', 'accountant', 'branch_manager'], 'الإدارة'],
    ['settings', 'الإعدادات', ['admin'], 'الإدارة'],
  ];

  // صفحات تتجمع تحت عنصر واحد في القائمة، وداخلها شريط تبويبات يتنقل بينها
  const HUBS = [
    { id: 'sales', name: 'الفواتير والكاشير', nm: hp => hp.includes('shifts') ? 'الفواتير والكاشير' : 'الفواتير', ic: 'invoices', pages: ['invoices', 'quotes', 'shifts', 'reports'],
      tabs: { invoices: 'الفواتير', quotes: 'عروض الأسعار', shifts: 'الكاشيرات', reports: 'التقارير' } },
    { id: 'cust', name: 'العملاء', ic: 'customers', pages: ['customers', 'loyal', 'wait'],
      tabs: { customers: 'العملاء', loyal: 'الولاء والرصيد', wait: 'قائمة الانتظار' } },
    { id: 'orders', name: 'طلبات المتجر', ic: 'prep', pages: ['prep', 'zmatch'],
      tabs: { prep: 'تجهيز الطلبات', zmatch: 'مطابقة الواتساب وزد' } },
    { id: 'inv', name: 'المخزون', ic: 'stock', pages: ['stock', 'prayer', 'cats', 'stockwatch', 'count', 'transfers', 'moves', 'rem'],
      tabs: { stock: 'المنتجات', prayer: 'منتجات الصلاة', cats: 'الفئات', stockwatch: 'التنبيهات', count: 'الجرد', transfers: 'التحويل', moves: 'السندات', rem: 'البواقي' } },
    { id: 'fin', name: 'المالية', ic: 'accounting', pages: ['accounting', 'expenses'],
      tabs: { accounting: 'المحاسبة', expenses: 'المصروفات' } },
    { id: 'team', name: 'الفريق والمتابعة', ic: 'staff', pages: ['staff', 'tasks', 'mist', 'odd'],
      tabs: { staff: 'الموظفون والعمولات', tasks: 'المهام', mist: 'سجل الأخطاء', odd: 'العمليات الغريبة' } }];
  const hubOf = v => HUBS.find(h => h.pages.includes(v));
  const hubPages = h => { const m = me() || {}; if (m.wa_only || m.partner) return []; const L = allowed().map(n => n[0]); return h.pages.filter(p => L.includes(p)); };
  const hubLast = {};
  // التبويب المختار: بطاقة مضيئة تنزلق من التبويب القديم للجديد
  const hubPos = {};
  function hubGlide(nav, on, id) {
    const g = nav && nav.querySelector('.hubglide'); if (!g || !on) return;
    const put = (p, an) => { g.style.transition = an ? '' : 'none'; g.style.transform = 'translate(' + p.x + 'px,' + p.y + 'px)'; g.style.width = p.w + 'px'; g.style.height = p.h + 'px'; g.style.opacity = 1; };
    requestAnimationFrame(() => { const nw = { x: on.offsetLeft, y: on.offsetTop, w: on.offsetWidth, h: on.offsetHeight }, ls = hubPos[id];
      if (ls && (ls.x !== nw.x || ls.y !== nw.y)) { put(ls); nav.classList.add('mv'); requestAnimationFrame(() => requestAnimationFrame(() => put(nw, 1))); setTimeout(() => nav.classList.remove('mv'), 520); } else { put(nw); nav.classList.add('first'); } hubPos[id] = nw; });
  }

  // ---------- الحالة والصلاحيات ----------
  const App = { view: null, ui: {} };
  const st = () => API.state();
  const me = () => API.me();
  const isGlobal = () => ['admin', 'accountant'].includes(me().role);
  const can = (...roles) => roles.includes(me().role);
  // المالك يشوف كل شيء، والتنفيذ (فتح وإقفال ومصروف وحركة درج) من حساب الفرع بس
  const viewOnly = what => can('admin') && (toast('حساب المالك للاطلاع فقط. ' + what + ' من حساب الفرع.', true), true);
  const branchName = id => (st().branches.find(b => b.id === id) || {}).name || 'الإدارة';
  const whName = id => (st().warehouses.find(w => w.id === id) || {}).name || '';
  const staffName = id => (st().staff.find(s => s.id === id) || {}).full_name || '—';
  // فهرس للأصناف: مع آلاف الأصناف البحث الخطي يبطّئ التقارير
  let pix = new Map(), pixA = null, pixN = -1;
  const prod = id => { const a = st().products; if (a !== pixA || a.length !== pixN) { pixA = a; pixN = a.length; pix = new Map(a.map((p, i) => [p.id, i])); } const p = a[pix.get(id)]; return p && p.id === id ? p : a.find(x => x.id === id) || {}; };
  // لوحة المفاتيح على العربي: قارئ الباركود يكتب حروف الكود (مثل RG-THR-BG) كأنها أزرار، فتطلع حروف عربية (لأ-لإأٌ…). نرجّعها للحروف الإنجليزية
  const KB = { 'ض': 'Q', 'ص': 'W', 'ث': 'E', 'ق': 'R', 'ف': 'T', 'غ': 'Y', 'ع': 'U', 'ه': 'I', 'خ': 'O', 'ح': 'P', 'ش': 'A', 'س': 'S', 'ي': 'D', 'ب': 'F', 'ل': 'G', 'ا': 'H', 'ت': 'J', 'ن': 'K', 'م': 'L', 'ئ': 'Z', 'ء': 'X', 'ؤ': 'C', 'ر': 'V', 'ى': 'N', 'ة': 'M',
    'َ': 'Q', 'ً': 'W', 'ُ': 'E', 'ٌ': 'R', 'إ': 'Y', '‘': 'U', '÷': 'I', '×': 'O', '؛': 'P', 'ِ': 'A', 'ٍ': 'S', ']': 'D', '[': 'F', 'أ': 'H', 'ـ': 'J', '،': 'K', '/': 'L', '~': 'Z', 'ْ': 'X', '}': 'C', '{': 'V', 'آ': 'N', '’': 'M' };
  const kbFix = v => { const s = String(v == null ? '' : v); if (!/[\u0600-\u06FF‘’÷×]/.test(s)) return s; return s.replace(/لإ/g, 'T').replace(/لأ/g, 'G').replace(/لآ/g, 'B').replace(/لا/g, 'B').replace(/[^\s]/g, c => KB[c] || c); };
  // البحث بالباركود: باركود الصنف أو رمزه أو باركوداته الإضافية، أو باركود «طقم + نقش سجادة» (يرجع الاختيار معه)
  const codeHit = (v, ok) => { const h = codeHit1(v, ok); if (h) return h; const f = kbFix(String(v || '').trim()); return f !== String(v || '').trim() ? codeHit1(f, ok) || codeHit1(f.toLowerCase(), ok) : null; };
  const codeHit1 = (v, ok) => { const s = String(v || '').trim(), sl = s.toLowerCase(); if (!s) return null; const L = st().products.filter(p => !ok || ok(p));
    let p = L.find(x => x.barcode === s || (x.sku || '').toLowerCase() === sl) || L.find(x => (x.alt_barcodes || []).includes(s)); if (p) return { p, ch: '' };
    for (const x of L) { const c = x.kit_choice && x.kit_choice.codes; if (c) for (const o in c) if (c[o] === s) return { p: x, ch: o }; } return null; };
  const visibleBranches = () => isGlobal() ? st().branches : st().branches.filter(b => b.id === me().branch_id);
  const seesBranch = bid => isGlobal() || bid === me().branch_id;
  const visibleWarehouses = () => {
    const r = me().role;
    if (r === 'admin' || r === 'accountant') return st().warehouses;
    if (r === 'warehouse') return st().warehouses.filter(w => !w.branch_id || w.branch_id === me().branch_id);
    return st().warehouses.filter(w => w.branch_id === me().branch_id);
  };
  const digits = v => String(v == null ? '' : v).replace(/[٠-٩]/g, c => '٠١٢٣٤٥٦٧٨٩'.indexOf(c)).replace(/[۰-۹]/g, c => '۰۱۲۳۴۵۶۷۸۹'.indexOf(c)).replace(/٫/g, '.');
  const OPT = { paper: '80', logo: true, legal: 'bottom', addr: true, tel: true, barcode: true, showSales: true, autoprint: false, requireRef: false, sound: true };
  const opt = () => Object.assign({}, OPT, (st().settings || {}).options);
  const payMethods = all => (st().payment_methods || []).filter(m => m.kind !== 'deposit' && (all || m.active)).slice().sort((a, b) => a.sort - b.sort);
  const payName = c => ((st() && st().payment_methods || []).find(m => m.code === c) || {}).name || PAY[c] || c;
  // عينة القماش: لون الصنف من اسمه، والنسيج حسب نوعه، أو صورته لو موجودة
  const PAL = [['أسود', '#1f1d1c'], ['أبيض', '#f7f5f0'], ['أوف وايت', '#efe8da'], ['سكري', '#eadfc4'], ['كريمي', '#f0e4c8'], ['بيج', '#d9c6a6'], ['بيج غامق', '#bfa680'], ['جملي', '#b98f62'], ['بني فاتح', '#a07b5b'], ['بني', '#6f4e37'], ['كحلي', '#27344f'], ['أزرق', '#3f6587'], ['سماوي', '#9cbccb'], ['تركواز', '#3f9a9a'], ['نعناعي', '#b9dccb'], ['فستقي', '#b9c48c'], ['أخضر فاتح', '#9db89a'], ['أخضر', '#3f6650'], ['زيتي', '#5d6140'], ['عنابي', '#6d2230'], ['خمري', '#5a1a2b'], ['أحمر', '#97312f'], ['فوشي', '#b8336a'], ['وردي', '#d8a5a4'], ['وردي فاتح', '#ecd0cd'], ['مشمشي', '#e8b08a'], ['برتقالي', '#cf7a3a'], ['خردلي', '#b98a2e'], ['أصفر', '#e3c34f'], ['ذهبي', '#b98d3e'], ['فضي', '#b9babb'], ['رمادي', '#9a958d'], ['رمادي غامق', '#5e5d5c'], ['ليلكي', '#c3b1d2'], ['موف', '#8a6f8f'], ['بنفسجي', '#6c4c82']];
  const COL = PAL.concat([['كريستال', '#c9d3d4'], ['خشب', '#8b6343']]).map(([n, h]) => [n.replace(/[أإآ]/g, 'ا'), h]).sort((a, b) => b[0].length - a[0].length);
  const CAT = { 'أقمشة': 'fabric', 'أطقم الصلاة والسجاد': 'set', 'أطقم صلاة': 'set', 'سجاد': 'rug', 'بوكسات هدايا': 'gift', 'إكسسوارات': 'acc' };
  // لون الصنف: المكتوب عليه، أو المفهوم من اسمه
  const hue = p => { const t = ' ' + (p.name || '').replace(/[أإآ]/g, 'ا').replace(/\s+/g, ' ').replace(/ ال/g, ' ') + ' '; return p.color ? [p.color, p.color_hex] : COL.find(x => t.includes(' ' + x[0] + ' ')) || null; };
  // لون ثابت لكل فئة (نفس اللون في إدارة الفئات والمنتجات): حسب نوعها، وإذا تكرر النوع ناخذ لون ثاني
  const TONE = { fabric: '#3f6f94', set: '#2e7d62', rug: '#a0522d', gift: '#b8862b', acc: '#7b55a8' }, TONE2 = ['#b0476b', '#2f7f8f', '#6b6f2a', '#8a5a3c', '#4c5fa8'];
  let toneKey = '', toneMap = new Map();
  const catTone = c => { const S = st() || {}, own = (((S.settings || {}).options || {}).cats || []), all = [...new Set(own.concat((S.products || []).map(p => p.category || 'بدون فئة').sort((a, b) => catRank(a) - catRank(b))))], key = all.join('|'); if (key !== toneKey) { toneKey = key; toneMap = new Map(); const used = new Set(); all.forEach(x => { let t = TONE[catIcon(x)]; if (!t || used.has(t)) t = TONE2.find(m => !used.has(m)) || '#5b6b78'; used.add(t); toneMap.set(x, t); }); } return toneMap.get(c) || '#5b6b78'; };
  const catIcon = c => CAT[c] || (/صلا|شراشف|شرشف/.test(c) ? 'set' : /سجاد/.test(c) ? 'rug' : /بوكس|هدا/.test(c) ? 'gift' : /إكسسوار|وسائد|خدمات|طلبات|أخرى/.test(c) ? 'acc' : 'fabric');
  function swatch(p, inner, style) {
    const n = p.name || ''; const c = p.color_hex || (!p.color && hue(p) || [])[1]; const src = p.image_url || (p.images || [])[0] || '';
    const photo = /^(https:|data:image\/)/.test(src) ? "--img:url('" + esc(src).replace(/[()'\\]/g, '') + "');" : '';
    const plain = !photo && !c;
    return '<span class="swatch ' + (photo ? 'photo' : plain ? 'plain' : /دانتيل|شيفون|تول/.test(n) ? 'sheer' : /مخمل|سجاد/.test(n) ? 'pile' : '') + '" style="' + (c ? '--c:' + c + ';' : '') + photo + (style || '') + '">' + (plain ? icon(catIcon(p.category)) : '') + (inner || '') + '</span>';
  }
  // الصور تتحمل لما تقرب من الشاشة بس، عشان الصفحات الكبيرة تفتح بسرعة
  const seenIO = 'IntersectionObserver' in window ? new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('seen'); seenIO.unobserve(e.target); } }), { rootMargin: '600px 300px' }) : null;
  const watchImgs = r => { if (!r || !r.querySelectorAll) return; const l = r.matches && r.matches('.swatch.photo') ? [r] : []; l.concat([...r.querySelectorAll('.swatch.photo:not(.seen)')]).forEach(x => seenIO ? seenIO.observe(x) : x.classList.add('seen')); };
  new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(n => { if (n.nodeType === 1) watchImgs(n); }))).observe(document.documentElement, { childList: true, subtree: true });
  let ac = null;
  function beep(ok) { if (!opt().sound) return; try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = ok ? 1250 : 240; g.gain.setValueAtTime(0.06, ac.currentTime); g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + (ok ? 0.09 : 0.3)); o.connect(g).connect(ac.destination); o.start(); o.stop(ac.currentTime + (ok ? 0.1 : 0.32)); } catch (e) { /* بدون صوت */ } }
  // تصدير يفتح في إكسل مباشرة
  function csv(name, rows) {
    const c = v => { v = String(v == null ? '' : v).replace(/\s+/g, ' ').trim(); if (/^[=+@\t]|^-(?![\d.])/.test(v)) v = "'" + v; return '"' + v.replace(/"/g, '""') + '"'; };
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + rows.map(r => r.map(c).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' })); a.download = name + ' ' + today() + '.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); toast('نزل ملف ' + name);
  }
  const plain = t => t.innerText.replace(/ر\.س/g, '').replace(/(\d),(?=\d{3})/g, '$1');
  const exportBtn = n => '<button class="btn sm" data-csv="' + esc(n) + '">' + icon('down') + 'تصدير إكسل</button>';

  // حسب الفترة
  function inPeriod(d, p) { const k = localDay(d); return k >= p.from && k <= p.to; }
  function periodOf(key) {
    const t = new Date(); const f = new Date(), m = /^(q[1-4]|y)-(\d{4})$/.exec(key);
    if (m) { const a = m[1] === 'y' ? 0 : (+m[1][1] - 1) * 3, n = m[1] === 'y' ? 12 : 3, P = x => String(x).padStart(2, '0'), end = m[2] + '-' + P(a + n) + '-' + P(new Date(+m[2], a + n, 0).getDate()); return { key, from: m[2] + '-' + P(a + 1) + '-01', to: end > today() ? today() : end }; }
    if (key === 'today') { } else if (key === 'yesterday') { f.setDate(f.getDate() - 1); t.setDate(t.getDate() - 1); }
    else if (key === '7d') f.setDate(f.getDate() - 6);
    else if (key === 'month') f.setDate(1);
    else if (key === '30d') f.setDate(f.getDate() - 29);
    else if (key === 'last') { f.setDate(1); f.setMonth(f.getMonth() - 1); t.setDate(0); }
    return { key, from: localDay(f), to: localDay(t) };
  }
  const PERIODS = [['today', 'اليوم'], ['yesterday', 'أمس'], ['7d', 'آخر 7 أيام'], ['month', 'هذا الشهر'], ['30d', 'آخر 30 يوم'], ['last', 'الشهر الماضي']];
  async function usePeriod(p, onPick) { if (API.ensure) { try { if (await API.ensure(p.from, () => toast('جاري تحميل الفترة…'))) toast('اكتمل التحميل'); } catch (e) { return toast(e.userMessage || e.message, true); } } onPick(p); }
  const PICON = { today: 'sun', yesterday: 'moon', '7d': 'week', month: 'cal', '30d': 'hist', last: 'calprev' };
  const QN = ['الأول', 'الثاني', 'الثالث', 'الرابع'], QM = ['يناير إلى مارس', 'أبريل إلى يونيو', 'يوليو إلى سبتمبر', 'أكتوبر إلى ديسمبر'];
  const periodName = p => { const m = /^(q[1-4]|y)-(\d{4})$/.exec(p.key); return m ? m[1] === 'y' ? 'سنة ' + m[2] : 'الربع ' + QN[m[1][1] - 1] + ' ' + m[2] : p.key === 'custom' ? 'فترة مخصصة' : (PERIODS.find(x => x[0] === p.key) || [0, ''])[1]; };
  // الأرباع: صف ثاني تحت الفترات، والسنة تتغير بالأسهم
  let qYear = 0;
  function quarterChips(cur, onPick) {
    const now = +today().slice(0, 4), id = 'q' + Math.random().toString(36).slice(2, 7), m = /-(\d{4})$/.exec(/^(q|y)/.test(cur.key) ? cur.key : ''); if (!qYear) qYear = m ? +m[1] : now;
    const draw = () => { const b = $('#' + id); if (!b) return; b.innerHTML = '<span class="yr"><button data-y="-1" aria-label="السنة اللي قبل">' + icon('back') + '</button><b class="num">' + qYear + '</b><button data-y="1" aria-label="السنة اللي بعد"' + (qYear >= now ? ' disabled' : '') + '><i>' + icon('back') + '</i></button></span>' + QN.map((n, i) => { const k = 'q' + (i + 1) + '-' + qYear, off = qYear + '-' + String(i * 3 + 1).padStart(2, '0') + '-01' > today(); return '<button class="chip' + (cur.key === k ? ' on' : '') + '" data-k="' + k + '"' + (off ? ' disabled' : '') + ' title="' + QM[i] + '"><b>الربع ' + n + '</b><small>' + QM[i] + '</small><span class="pkm">' + [0, 1, 2].map(j => { const ym = qYear + '-' + String(i * 3 + j + 1).padStart(2, '0'); return '<i class="' + (ym < today().slice(0, 7) ? 'f' : ym === today().slice(0, 7) ? 'h' : '') + '"></i>'; }).join('') + '</span></button>'; }).join('') + '<button class="chip' + (cur.key === 'y-' + qYear ? ' on' : '') + '" data-k="y-' + qYear + '"><b>السنة كاملة</b><small class="num">' + qYear + '</small><span class="pkm y"><i style="--p:' + (qYear < +today().slice(0, 4) ? 100 : Math.round(+today().slice(5, 7) / 12 * 100)) + '%"></i></span></button>';
      const on = $('.chip.on', b); if (on) { const r = on.getBoundingClientRect(), z = b.getBoundingClientRect(); if (r.left < z.left) b.scrollLeft += r.left - z.left - 12; }
      $$('[data-y]', b).forEach(x => x.onclick = () => { qYear += +x.dataset.y; draw(); }); $$('.chip', b).forEach(x => x.onclick = () => usePeriod(periodOf(x.dataset.k), onPick)); };
    setTimeout(draw); return '<div class="chips qchips pkq" id="' + id + '"></div>';
  }
  // اختيار فترة مخصصة: تقويم تضغط فيه يوم البداية ثم يوم النهاية، مع اختصارات سريعة
  function rangePicker(cur, done) {
    const MN = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'], WD = ['سبت', 'أحد', 'اثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة'], DN = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
    const T = today(), add = (d, n) => { const x = new Date(d + 'T12:00'); x.setDate(x.getDate() + n); return localDay(x); }, ym = d => d.slice(0, 7);
    let a = cur.key === 'custom' || cur.from ? cur.from : add(T, -6), b = cur.to || T, hov = null, pick = 0, view = ym(b);
    const two = () => innerWidth >= 760, nice = d => { const x = new Date(d + 'T12:00'); return DN[x.getDay()] + ' ' + x.getDate() + ' ' + MN[x.getMonth()] + (d.slice(0, 4) !== T.slice(0, 4) ? ' ' + d.slice(0, 4) : ''); };
    const days = () => Math.round((Date.parse(b + 'T12:00') - Date.parse(a + 'T12:00')) / 864e5) + 1;
    const mPrev = m => { const [y, mo] = m.split('-').map(Number); return mo === 1 ? (y - 1) + '-12' : y + '-' + String(mo - 1).padStart(2, '0'); }, mNext = m => { const [y, mo] = m.split('-').map(Number); return mo === 12 ? (y + 1) + '-01' : y + '-' + String(mo + 1).padStart(2, '0'); };
    const month = m => { const [y, mo] = m.split('-').map(Number), first = new Date(y, mo - 1, 1), pad = (first.getDay() + 1) % 7, n = new Date(y, mo, 0).getDate(), hi = pick === 1 && hov ? (hov < a ? [hov, a] : [a, hov]) : [a, b];
      let h = '<div class="rgm"><div class="rgmt">' + MN[mo - 1] + ' <span class="num">' + y + '</span></div><div class="rgw">' + WD.map(w => '<span>' + w + '</span>').join('') + '</div><div class="rgd">' + '<i></i>'.repeat(pad);
      for (let i = 1; i <= n; i++) { const d = m + '-' + String(i).padStart(2, '0'), fut = d > T, inR = d >= hi[0] && d <= hi[1], s = d === hi[0], e = d === hi[1];
        h += '<button type="button" data-d="' + d + '" class="' + [inR ? 'in' : '', s ? 's' : '', e ? 'e' : '', d === T ? 'tdy' : '', fut ? 'fut' : ''].filter(Boolean).join(' ') + '"' + (fut ? ' disabled' : '') + '><span class="num">' + i + '</span></button>'; }
      return h + '</div></div>'; };
    const Q = [['7', 'آخر 7 أيام', () => [add(T, -6), T]], ['14', 'آخر 14 يوم', () => [add(T, -13), T]], ['30', 'آخر 30 يوم', () => [add(T, -29), T]], ['tm', 'هذا الشهر', () => [T.slice(0, 8) + '01', T]], ['lm', 'الشهر الماضي', () => { const pm = mPrev(ym(T)), [y, mo] = pm.split('-').map(Number); return [pm + '-01', pm + '-' + String(new Date(y, mo, 0).getDate()).padStart(2, '0')]; }], ['90', 'آخر 3 أشهر', () => [add(T, -89), T]]];
    const d = modal('<div class="rg"><header><div><h2>' + icon('cal') + 'فترة مخصصة</h2><small>اضغط يوم البداية، وبعده يوم النهاية</small></div><button type="button" class="rgx" data-close aria-label="إغلاق">' + icon('close') + '</button></header><div class="rgq">' + Q.map(([k, l]) => '<button type="button" data-q="' + k + '">' + l + '</button>').join('') + '</div><div class="rgnav"><button type="button" class="rgn" data-n="-1" aria-label="الشهر اللي قبل">' + icon('back') + '</button><div class="rgms" id="rgM"></div><button type="button" class="rgn" data-n="1" aria-label="الشهر اللي بعد">' + icon('back') + '</button></div><footer><div class="rgsum" id="rgS"></div><div class="rgact"><button type="button" class="btn" data-close>إلغاء</button><button type="button" class="btn pri" id="rgOk">' + icon('check') + 'عرض الفترة</button></div></footer></div>', { wide: true, noFocus: true });
    d.el.classList.add('rgmod');
    const paint = (anim) => { const M = $('#rgM', d.el), ms = two() ? [mPrev(view), view] : [view]; M.innerHTML = ms.map(month).join(''); if (anim) { M.classList.remove('sl', 'sr'); void M.offsetWidth; M.classList.add(anim); }
      $('#rgS', d.el).innerHTML = pick === 1 ? '<span class="rgp">' + icon('cal') + 'من <b>' + nice(a) + '</b>، اختر يوم النهاية</span>' : '<span>' + icon('cal') + '<b>' + nice(a) + '</b>' + (a !== b ? '<i>←</i><b>' + nice(b) + '</b>' : '') + '</span><em class="num">' + days() + ' ' + (days() === 1 ? 'يوم' : days() <= 10 ? 'أيام' : 'يوم') + '</em>';
      $('#rgOk', d.el).disabled = pick === 1; $('[data-n="1"]', d.el).disabled = view >= ym(T);
      $$('[data-d]', d.el).forEach(x => { x.onclick = () => { const v = x.dataset.d; if (pick === 0) { a = v; b = v; pick = 1; } else { if (v < a) { b = a; a = v; } else b = v; pick = 0; hov = null; } $$('[data-q]', d.el).forEach(q => q.classList.remove('on')); try { navigator.vibrate && navigator.vibrate(6); } catch (e) { /* */ } paint(); };
        x.onpointerenter = () => { if (pick === 1) { hov = x.dataset.d; const hi = hov < a ? [hov, a] : [a, hov]; $$('[data-d]', d.el).forEach(y => { const v = y.dataset.d; y.classList.toggle('in', v >= hi[0] && v <= hi[1]); y.classList.toggle('s', v === hi[0]); y.classList.toggle('e', v === hi[1]); }); } }; }); };
    $$('[data-n]', d.el).forEach(x => x.onclick = () => { const n = +x.dataset.n; view = n > 0 ? mNext(view) : mPrev(view); if (view > ym(T)) view = ym(T); paint(n > 0 ? 'sr' : 'sl'); });
    $$('[data-q]', d.el).forEach(x => x.onclick = () => { const r = Q.find(q => q[0] === x.dataset.q)[2](); a = r[0]; b = r[1]; pick = 0; view = ym(b); $$('[data-q]', d.el).forEach(q => q.classList.toggle('on', q === x)); paint('sr'); });
    $('#rgOk', d.el).onclick = () => { d.close(); done(a, b); };
    paint();
  }

  // اختيار يوم واحد بتقويم عربي واضح بدل حقل التاريخ حق المتصفح
  function datePicker(cur, done, o) {
    o = o || {}; const MN = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'], WD = ['سبت', 'أحد', 'اثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة'], DN = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
    const T = today(), add = (d, n) => { const x = new Date(d + 'T12:00'); x.setDate(x.getDate() + n); return localDay(x); }, ym = d => d.slice(0, 7);
    let v = cur || T, view = ym(v);
    const nice = d => { const x = new Date(d + 'T12:00'); return DN[x.getDay()] + ' ' + x.getDate() + ' ' + MN[x.getMonth()] + ' ' + d.slice(0, 4); };
    const sat = (() => { let d = add(T, 1); while (new Date(d + 'T12:00').getDay() !== 6) d = add(d, 1); return d; })();
    const Q = (o.quick || [['today', 'اليوم', T], ['y', 'أمس', add(T, -1)], ['sat', 'السبت الجاي', sat], ['m1', 'أول الشهر', T.slice(0, 8) + '01']]);
    const mv = (m, n) => { let [y, mo] = m.split('-').map(Number); mo += n; if (mo < 1) { mo = 12; y--; } if (mo > 12) { mo = 1; y++; } return y + '-' + String(mo).padStart(2, '0'); };
    const month = m => { const [y, mo] = m.split('-').map(Number), pad = (new Date(y, mo - 1, 1).getDay() + 1) % 7, n = new Date(y, mo, 0).getDate();
      let h = '<div class="rgm"><div class="rgmt">' + MN[mo - 1] + ' <span class="num">' + y + '</span></div><div class="rgw">' + WD.map(w => '<span>' + w + '</span>').join('') + '</div><div class="rgd">' + '<i></i>'.repeat(pad);
      for (let i = 1; i <= n; i++) { const d = m + '-' + String(i).padStart(2, '0'), off = (o.max && d > o.max) || (o.min && d < o.min);
        h += '<button type="button" data-d="' + d + '" class="' + [d === v ? 's e' : '', d === T ? 'tdy' : '', off ? 'fut' : ''].filter(Boolean).join(' ') + '"' + (off ? ' disabled' : '') + '><span class="num">' + i + '</span></button>'; }
      return h + '</div></div>'; };
    const d = modal('<div class="rg dp"><header><div><h2>' + icon('cal') + esc(o.title || 'اختر التاريخ') + '</h2><small>اضغط على اليوم</small></div><button type="button" class="rgx" data-close aria-label="إغلاق">' + icon('close') + '</button></header>' +
      '<div class="rgq">' + Q.map(([k, l, dd]) => '<button type="button" data-q="' + dd + '"' + (dd === v ? ' class="on"' : '') + '>' + l + '</button>').join('') + '</div>' +
      '<div class="rgnav"><button type="button" class="rgn" data-n="-1" aria-label="الشهر اللي قبل">' + icon('back') + '</button><div class="rgms" id="dpM"></div><button type="button" class="rgn" data-n="1" aria-label="الشهر اللي بعد">' + icon('back') + '</button></div>' +
      '<footer><div class="rgsum" id="dpS"></div><div class="rgact">' + (o.clear ? '<button type="button" class="btn ghost" id="dpC">بدون تاريخ</button>' : '') + '<button type="button" class="btn pri" id="dpOk">' + icon('check') + 'اعتماد</button></div></footer></div>', { noFocus: true });
    d.el.classList.add('rgmod', 'dpmod');
    const paint = anim => { const M = $('#dpM', d.el); M.innerHTML = month(view); if (anim) { M.classList.remove('sl', 'sr'); void M.offsetWidth; M.classList.add(anim); }
      $('#dpS', d.el).innerHTML = '<span>' + icon('cal') + '<b>' + nice(v) + '</b></span>';
      $$('[data-q]', d.el).forEach(q => q.classList.toggle('on', q.dataset.q === v));
      $$('[data-d]', d.el).forEach(x => { x.onclick = () => { v = x.dataset.d; paint(); }; x.ondblclick = () => { d.close(); done(v); }; }); };
    $$('[data-n]', d.el).forEach(x => x.onclick = () => { const n = +x.dataset.n; view = mv(view, n); paint(n > 0 ? 'sr' : 'sl'); });
    $$('[data-q]', d.el).forEach(x => x.onclick = () => { v = x.dataset.q; view = ym(v); paint('sr'); });
    $('#dpOk', d.el).onclick = () => { d.close(); done(v); };
    const c = $('#dpC', d.el); if (c) c.onclick = () => { d.close(); done(''); };
    paint();
  }
  // خانة تاريخ: زر يعرض التاريخ مكتوب بالعربي ويفتح التقويم، وقيمته في حقل مخفي بنفس الـ id
  function dateField(id, val, o) {
    o = o || {}; const MN = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'], DN = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
    const txt = d => { if (!d) return '<span class="dfe">' + esc(o.empty || 'اختر التاريخ') + '</span>'; const x = new Date(d + 'T12:00'); return '<b>' + x.getDate() + ' ' + MN[x.getMonth()] + ' <span class="num">' + d.slice(0, 4) + '</span></b><small>' + DN[x.getDay()] + (d === today() ? '، اليوم' : '') + '</small>'; };
    setTimeout(() => { const b = document.getElementById(id + 'B'), h = document.getElementById(id); if (!b || !h) return;
      b.onclick = () => datePicker(h.value, nv => { h.value = nv; b.querySelector('.dft').innerHTML = txt(nv); b.classList.toggle('on', !!nv); h.dispatchEvent(new Event('change')); }, o); });
    return '<input type="hidden" id="' + id + '" value="' + esc(val || '') + '"><button type="button" class="dfb' + (val ? ' on' : '') + '" id="' + id + 'B"><span class="dfi">' + icon('cal') + '</span><span class="dft">' + txt(val) + '</span><span class="dfc">' + '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>' + '</span></button>';
  }
  function periodChips(cur, onPick, q) {
    const id = 'p' + Math.random().toString(36).slice(2, 7);
    setTimeout(() => $$('#' + id + ' .chip').forEach(b => b.onclick = () => {
      if (b.dataset.k !== 'custom') return usePeriod(periodOf(b.dataset.k), onPick);
      rangePicker(cur, (f, t) => usePeriod({ key: 'custom', from: f, to: t }, onPick));
    }));
    // الجوال: قائمة وحدة بدل صفين أزرار
    const yr = +today().slice(0, 4), opts = PERIODS.map(([k, l]) => [k, l]).concat(q ? QN.map((n, i) => ['q' + (i + 1) + '-' + yr, 'الربع ' + n + ' ' + yr]).filter((x, i) => yr + '-' + String(i * 3 + 1).padStart(2, '0') + '-01' <= today()).concat([['y-' + yr, 'السنة كاملة ' + yr]]) : []), has = opts.some(o => o[0] === cur.key);
    setTimeout(() => { const s = $('#' + id + 's'); if (s) s.onchange = () => { if (s.value === 'custom') { const c = $('#' + id + ' [data-k=custom]'); if (c) c.click(); } else usePeriod(periodOf(s.value), onPick); }; });
    return '<div class="pk">' + '<select class="psel" id="' + id + 's" aria-label="الفترة">' + opts.map(([k, l]) => '<option value="' + k + '"' + (cur.key === k ? ' selected' : '') + '>' + l + '</option>').join('') + (has ? '' : '<option selected value="' + esc(cur.key) + '">' + (cur.key === 'custom' ? cur.from + ' إلى ' + cur.to : esc(periodName(cur))) + '</option>') + '<option value="custom">فترة مخصصة…</option></select><div class="chips pkr" id="' + id + '">' + PERIODS.map(([k, l]) => '<button class="chip' + (cur.key === k ? ' on' : '') + '" data-k="' + k + '"><i class="pki">' + icon(PICON[k]) + '</i><span>' + l + '</span></button>').join('') + '<button class="chip' + (cur.key === 'custom' ? ' on' : '') + '" data-k="custom"><i class="pki">' + icon('filter') + '</i>' + (cur.key === 'custom' ? '<span class="num">' + cur.from + '</span> إلى <span class="num">' + cur.to + '</span>' : 'فترة مخصصة') + '</button></div>' + (q ? quarterChips(cur, onPick) : '') + '</div>';
  }
  function branchSelect(id, cur, withAll) {
    const bs = visibleBranches();
    return '<select id="' + id + '">' + (withAll && bs.length > 1 ? '<option value="">كل الفروع</option>' : '') + bs.map(b => '<option value="' + b.id + '"' + (b.id === cur ? ' selected' : '') + '>' + esc(b.name) + '</option>').join('') + '</select>';
  }

  // ---------- رسائل ونوافذ ----------
  function toast(msg, bad) {
    // الحذف له حركة خاصة: ورقة تطيح في السلة
    if (!bad && window.KFx && KFx.trash && /^(انحذف|انحذفت|انشال|انشالت)( |$)/.test(String(msg))) return KFx.trash(msg);
    $$('.toast').forEach(x => x.remove());
    const t = document.createElement('div'); t.className = 'toast' + (bad ? ' bad' : ''); t.setAttribute('role', 'status'); t.textContent = msg; if (!bad && window.KMotion) t.insertAdjacentHTML('afterbegin', KMotion.badge(String(msg)));
    document.body.appendChild(t); setTimeout(() => t.remove(), bad ? 4500 : 3200); return t;
  }
  function modal(html, opts = {}) {
    const m = document.createElement('div'); m.className = 'modal';
    m.innerHTML = '<div class="dlg' + (opts.wide ? ' wide' : '') + '" role="dialog" aria-modal="true">' + html + '</div>';
    document.body.appendChild(m);
    const close = () => { m.remove(); document.removeEventListener('keydown', onKey); };
    const onKey = e => { if (e.key === 'Escape' && $$('.modal').pop() === m) close(); };
    document.addEventListener('keydown', onKey);
    let down = null; m.addEventListener('pointerdown', e => { down = e.target; }); m.addEventListener('click', e => { if (e.target === m && down === m && !opts.sticky) close(); });
    $$('[data-close]', m).forEach(b => b.onclick = close);
    const f = $('input,select,textarea', m); if (f && !opts.noFocus) setTimeout(() => f.focus(), 30);
    return { el: m, close };
  }
  const busy = {};
  // نسيت كلمة المرور: إيميل ← رمز على الإيميل ← كلمة جديدة ← يدخل على طول
  function forgotDialog(em0) {
    if (!API.resetSend) return toast('استرجاع كلمة المرور يشتغل في النظام الحقيقي', true);
    const clean = v => String(v || '').normalize('NFKC').replace(/[\s\u00a0\u061c\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufeff]/g, '').toLowerCase();
    let email = clean(em0), wait = 0, tm = 0;
    const d = modal('<div class="fgd"><h2>نسيت كلمة المرور</h2><div id="fg1" class="stack"><p class="mute" style="margin:0">اكتب إيميلك المسجل في البرنامج، ويوصلك رمز من 6 أرقام.</p><label class="f">الإيميل<input id="fge" type="email" dir="ltr" autocomplete="username" inputmode="email" value="' + esc(email) + '"></label><p class="bad small" id="fgx1" hidden></p><div class="row end"><button class="btn" data-close>إلغاء</button><button class="btn pri" id="fgs">أرسل الرمز</button></div></div>' +
      '<div id="fg2" class="stack" hidden><p class="mute" style="margin:0">أرسلنا رمز إلى <b dir="ltr" id="fgm"></b>. شيك البريد الوارد، وإذا ما لقيته شيك «غير المرغوب فيه» (Spam).</p><label class="f">الرمز<input id="fgc" inputmode="numeric" dir="ltr" autocomplete="one-time-code" maxlength="10" style="font-size:24px;letter-spacing:6px;text-align:center"></label><label class="f">كلمة المرور الجديدة (8 خانات أو أكثر)<input id="fgp" type="password" dir="ltr" autocomplete="new-password"></label><label class="f">أعد كتابتها<input id="fgp2" type="password" dir="ltr" autocomplete="new-password"></label><p class="bad small" id="fgx2" hidden></p><div class="row between"><button class="btn ghost" id="fgr">أرسل رمز جديد</button><button class="btn pri" id="fgv">تغيير كلمة المرور والدخول</button></div></div></div>', { noFocus: true });
    const $d = q => d.el.querySelector(q), err = (n, t) => { const e = $d('#fgx' + n); e.textContent = t || ''; e.hidden = !t; };
    const tick = () => { const r = $d('#fgr'); if (!r) return; const s = Math.max(0, Math.ceil((wait - Date.now()) / 1000)); r.disabled = s > 0; r.textContent = s > 0 ? 'رمز جديد بعد ' + s + ' ثانية' : 'أرسل رمز جديد'; if (s > 0) tm = setTimeout(tick, 1000); };
    const send = async btn => { email = clean($d('#fge').value); $d('#fge').value = email; if (!/^[^@]+@[^@]+\.[^@]+$/.test(email)) return err(1, 'اكتب الإيميل كامل، مثل name@gmail.com'); err(1); err(2); btn.disabled = true; const t0 = btn.textContent; btn.textContent = 'جاري الإرسال…';
      try { await API.resetSend(email); $d('#fgm').textContent = email; $d('#fg1').hidden = true; $d('#fg2').hidden = false; wait = Date.now() + 60000; clearTimeout(tm); tick(); setTimeout(() => $d('#fgc').focus(), 50); } catch (x) { err($d('#fg2').hidden ? 1 : 2, x.message); }
      btn.disabled = false; if (btn.id === 'fgs') btn.textContent = t0; else tick(); };
    $d('#fgs').onclick = e => send(e.currentTarget); $d('#fge').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); send($d('#fgs')); } };
    $d('#fgr').onclick = e => send(e.currentTarget);
    $d('#fgv').onclick = async e => { const b = e.currentTarget, c = digits($d('#fgc').value).replace(/\D/g, ''), p = $d('#fgp').value, p2 = $d('#fgp2').value;
      if (c.length < 6) return err(2, 'اكتب الرمز اللي وصلك على الإيميل'); if (p.length < 8) return err(2, 'كلمة المرور لازم 8 خانات أو أكثر'); if (p !== p2) return err(2, 'كلمتين المرور مو متطابقة'); err(2);
      b.disabled = true; b.textContent = 'جاري التغيير…';
      try { await API.resetVerify(email, c, p); clearTimeout(tm); d.close(); toast('تغيّرت كلمة المرور ودخلت'); lastMail(email); start(); } catch (x) { err(2, x.message); b.disabled = false; b.textContent = 'تغيير كلمة المرور والدخول'; } };
    if (email) $d('#fge').select && setTimeout(() => $d('#fge').focus(), 50);
  }
  async function run(name, ...args) {
    // ضغطة مزدوجة على الحفظ ما تسجل العملية مرتين
    if (busy[name]) throw new Error('busy');
    busy[name] = true; document.body.classList.add('busy'); const fin = window.KMotion ? KMotion.begin() : () => { };
    try { const r = await API.call(name, ...args); fin(true); return r; }
    catch (e) { fin(false); toast(e.userMessage || e.message || 'صار خطأ', true); throw e; }
    finally { busy[name] = false; document.body.classList.toggle('busy', Object.values(busy).some(Boolean)); }
  }
  // رجوع والرئيسية: في كل صفحة ما عدا الصفحة الأولى. «رجوع» داخل صنف أو فاتورة يطلع للقائمة، وبعدها للصفحة اللي قبل
  const trail = [];
  const homeView = () => { const l = allowed(); return (l.find(n => n[0] === (me().role === 'cashier' ? 'pos' : 'boss')) || l[0])[0]; };
  const navBtns = (sub, cls) => App.view === homeView() && !sub ? '' : '<button class="' + (cls || 'btn bkb') + '" data-nav="back" title="رجوع"' + (cls ? ' aria-label="رجوع"' : '') + '>' + icon('goback') + (cls ? '' : '<span>رجوع</span>') + '</button><button class="' + (cls || 'btn icon hmb') + '" data-nav="home" title="الصفحة الرئيسية" aria-label="الصفحة الرئيسية">' + icon('home') + '</button>';
  function navBack() { const up = $('#main #bk') || $('#main #pc'); if (up) return up.click(); const l = allowed(); while (trail.length) { const v = trail[trail.length - 1]; if (v !== App.view && l.some(n => n[0] === v)) { location.hash = v; return; } trail.pop(); } navHome(); }
  function navHome() { trail.length = 0; App.fromHome = true; const h = homeView(); if (App.view === h) go(); else location.hash = h; }
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-nav]'); if (b) b.dataset.nav === 'back' ? navBack() : navHome(); });
  const head = (title, sub, actions) => '<div class="top"><div class="row tl"><button class="btn menu-btn" id="menuBtn" aria-label="القائمة">' + icon('menu') + '</button>' + navBtns(/id="bk"/.test(title) || /id="pc"/.test(actions || '')) + '<div class="tt"><h1>' + title + '</h1>' + (sub ? '<div class="mute small">' + sub + '</div>' : '') + '</div></div><div class="row hact">' + syncBtn() + (actions || '') + '<button class="btn hmore" id="hMore" hidden>' + icon('menu') + 'المزيد</button></div></div>';
  // شعار طريقة الدفع (من شعارات الكاشير) بالرمز أو بالاسم، وإذا ما له شعار يرجع فاضي
  const PAL_ = { applepay: /apple|أبل|ابل/i, stc: /stc/i, stcpay: /stc/i, cash: /نقد/, transfer: /تحويل/, bank: /تحويل|بنك/ };
  function payLogo(k, cls) {
    if (k == null || k === '') return ''; const L = (st() && st().payment_methods) || [], key = String(k).trim();
    const m = L.find(x => x.logo_url && (x.code === key || x.name === key)) || L.find(x => x.logo_url && PAL_[key] && PAL_[key].test(x.code + ' ' + x.name)) || L.find(x => x.logo_url && key.length > 2 && (x.name.includes(key) || key.includes(x.name)));
    return m ? '<b class="pyl ' + (cls || '') + '"><img data-fit src="' + esc(m.logo_url) + '" alt="' + esc(m.name) + '" decoding="async"></b>' : '';
  }
  const bars = (rows, cls) => { const max = Math.max(1, ...rows.map(r => r[1])); return rows.length ? '<div class="bars">' + rows.map(r => '<div class="bar ' + (cls || '') + '"><span>' + payLogo(r[0], 'sm') + esc(r[0]) + '</span><span class="t"><i style="width:' + (r[1] / max * 100).toFixed(1) + '%"></i></span><b class="num">' + (r[2] != null ? r[2] : money(r[1])) + '</b></div>').join('') + '</div>' : '<div class="empty">ما فيه بيانات في هذي الفترة</div>'; };
  const table = (headers, rows, opts = {}) => rows.length ? '<div class="scroll"><table class="' + (opts.stack ? 'stk' : '') + '"><thead><tr>' + headers.map(h => '<th>' + h + '</th>').join('') + '</tr></thead><tbody>' + rows.join('') + '</tbody>' + (opts.foot || '') + '</table></div>' : '<div class="empty">' + (opts.empty || 'لا توجد بيانات') + '</div>';
  const tr = (cells, attrs, heads) => '<tr ' + (attrs || '') + '>' + cells.map((c, i) => '<td' + (heads ? ' data-l="' + esc(heads[i]) + '"' : '') + '>' + c + '</td>').join('') + '</tr>';

  // ---------- الدخول ----------
  const EYE = () => '<button type="button" class="eye" aria-label="إظهار كلمة المرور" aria-pressed="false" title="إظهار كلمة المرور">' + icon('eye') + '</button>';
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('.eye'); if (!b) return; e.preventDefault(); const i = b.parentElement.querySelector('input'), mk = i.classList.contains('pwmask'), on = mk ? !i.classList.contains('show') : i.type === 'password'; if (mk) i.classList.toggle('show', on); else i.type = on ? 'text' : 'password'; b.innerHTML = icon(on ? 'eyeoff' : 'eye'); b.setAttribute('aria-pressed', on); b.title = on ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'; b.setAttribute('aria-label', b.title); i.focus();
  });
  // ---------- تثبيت البرنامج على الجهاز ----------
  let askInstall = null; window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); askInstall = e; }); window.addEventListener('appinstalled', () => { askInstall = null; $$('.inst').forEach(b => b.remove()); toast('انضاف البرنامج على الجهاز'); });
  const installed = () => window.matchMedia('(display-mode:standalone)').matches || navigator.standalone === true;
  const instBtn = () => installed() ? '' : '<button type="button" class="inst">' + icon('down') + 'تثبيت البرنامج على الجهاز</button>';
  function device() {
    const u = navigator.userAgent, ios = /iPhone|iPad|iPod/.test(u) || (/Macintosh/.test(u) && navigator.maxTouchPoints > 1), and = /Android/.test(u);
    if (/FBAN|FBAV|Instagram|Snapchat|musical_ly|TikTok|Line\//i.test(u) || (and && /; wv\)/.test(u)) || (ios && !/Safari\//.test(u))) return ios ? 'inapp-ios' : 'inapp';
    return ios ? (/CriOS|FxiOS|EdgiOS/.test(u) ? 'ios-other' : 'ios') : and ? 'android' : 'pc';
  }
  function installHelp() {
    const k = device(), url = location.origin + location.pathname; const share = '<b>مشاركة</b> (مربع وسهم لفوق)', add = '<b>إضافة إلى الشاشة الرئيسية</b>';
    const S = { ios: ['اضغط زر ' + share + '. إذا ما شفته اضغط النقاط الثلاث جنب العنوان وتلقاه داخلها.', 'انزل في القائمة واضغط ' + add + '. إذا ما ظهرت اضغط «عرض المزيد».', 'اضغط <b>إضافة</b>.'], 'ios-other': ['اضغط زر ' + share + ' جنب العنوان فوق، مو النقاط الثلاث.', 'انزل في القائمة واضغط ' + add + '.', 'اضغط <b>إضافة</b>.'], android: ['اضغط النقاط الثلاث ⋮ في متصفح كروم.', 'اضغط ' + add + ' أو <b>تثبيت التطبيق</b>.', 'اضغط <b>تثبيت</b>.'], pc: ['افتح البرنامج في متصفح كروم.', 'اضغط رمز التثبيت في آخر خانة العنوان، أو النقاط الثلاث ثم <b>تثبيت</b>.'] };
    const inapp = k.startsWith('inapp'), l = inapp ? ['انسخ الرابط من الزر تحت.', 'افتح ' + (k === 'inapp-ios' ? '<b>سفاري</b>' : '<b>كروم</b>') + ' والصق الرابط.', 'اضغط «تثبيت البرنامج على الجهاز» من صفحة الدخول هناك.'] : S[k];
    const d = modal('<div class="row between"><h2>تثبيت البرنامج على الجهاز</h2><button class="btn sm ghost" data-close>إغلاق</button></div>' + (inapp ? '<p style="margin:0">الرابط مفتوح داخل تطبيق ثاني، والتثبيت ما يشتغل من هنا.</p>' : '') + '<ol class="steps">' + l.map(x => '<li><span>' + x + '</span></li>').join('') + '</ol><p class="small mute" style="margin:0">بعدها تفتحه من أيقونته، وتسجل الدخول مرة وحدة.</p><button class="btn' + (inapp ? ' pri' : '') + '" id="cpU">نسخ رابط البرنامج</button>', { noFocus: true });
    $('#cpU', d.el).onclick = async () => { try { await navigator.clipboard.writeText(url); toast('انتسخ الرابط'); } catch (e) { prompt('انسخ الرابط', url); } };
  }
  // زر اللغة: يطلع لفرع النرجس والمالك، ولأي جهاز لغته مو عربي
  const langBtn = () => { const LG = window.KISWA_LANG; if (!LG) return ''; const u = me() || {}, br = (st().branches || []).find(b => b.id === u.branch_id); if (LG.lang === 'ar' && u.role !== 'admin' && !(br && br.code === 'NRJ')) return ''; return LG.btn(); };
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-lang-pick]'); if (b && window.KISWA_LANG) window.KISWA_LANG.pick(b); });
  document.addEventListener('click', async e => { if (!(e.target.closest && e.target.closest('.inst'))) return; if (!askInstall) return installHelp(); const p = askInstall; askInstall = null; p.prompt(); await p.userChoice; });
  const LASTM = 'kiswa-pos-last-email', lastMail = v => { try { if (v) localStorage.setItem(LASTM, v); return localStorage.getItem(LASTM) || ''; } catch (e) { return ''; } };
  let bootErr = '';
  // الجهاز الخاص: المالك والمحاسب يبقون مسجلين فيه بس. في باقي الأجهزة كلمة المرور مع كل دخول، وما تنحفظ في المتصفح
  const TRUST = 'kiswa-trusted', SENS = r => r === 'admin' || r === 'accountant';
  const trustL = () => { try { return JSON.parse(localStorage.getItem(TRUST) || '[]'); } catch (e) { return []; } };
  const trusted = k => !!k && trustL().includes(String(k).toLowerCase());
  const setTrust = (keys, on) => { try { const L = trustL().filter(x => !keys.includes(x)); if (on) L.push(...keys); localStorage.setItem(TRUST, JSON.stringify(L)); } catch (e) { /* */ } };
  const shared = () => !!me() && SENS(me().role) && !trusted(me().id);
  // لوحة الدخول: قماش حرير يتموّج (نفس صفحة روابط كسوة قماش) والشعار ينكتب عليه
  function artHTML() {
    return '<div class="art lart"><canvas class="silkc" aria-hidden="true"></canvas><div class="lhead"><div class="lh1"><img src="img/logo.png" width="596" height="136" alt="كسوة قماش"><canvas class="ink" aria-hidden="true"></canvas></div><div class="lmw" role="img" aria-label="كسوة قماش"><div class="lmark lmx" aria-hidden="true"></div><div class="lmark" aria-hidden="true"></div></div><p class="ltag">الخامة أساس الفخامة</p></div><div class="lorn" aria-hidden="true"></div><div class="ldust" aria-hidden="true"><i style="--x:8%;--s:19.0s;--w:3px;--dl:-2.0s"></i><i style="--x:19%;--s:24.0s;--w:2px;--dl:-9.0s"></i><i style="--x:31%;--s:21.0s;--w:3px;--dl:-15.0s"></i><i style="--x:44%;--s:27.0s;--w:2px;--dl:-4.0s"></i><i style="--x:57%;--s:22.0s;--w:3px;--dl:-12.0s"></i><i style="--x:68%;--s:26.0s;--w:2px;--dl:-7.0s"></i><i style="--x:79%;--s:20.0s;--w:3px;--dl:-17.0s"></i><i style="--x:91%;--s:25.0s;--w:2px;--dl:-11.0s"></i><i style="--x:13%;--s:29.0s;--w:2px;--dl:-20.0s"></i><i style="--x:73%;--s:31.0s;--w:2px;--dl:-24.0s"></i></div><div class="lvig" aria-hidden="true"></div></div>';
  }
  function artBind() { const a = document.querySelector('.lart'); if (a && window.KSilk && !matchMedia('(max-width:760px)').matches) try { window.KSilk(a); } catch (e) { } }
  // كروم: يحفظ كلمة المرور بشكل مضمون بعد الدخول، ويدخل تلقائي لو انتهت الجلسة (إلا إذا ضغط «خروج» بنفسه)
  function keepPw(id, password) { try { if (window.PasswordCredential && navigator.credentials) navigator.credentials.store(new PasswordCredential({ id, password, name: id })).catch(() => { }); } catch (e) { /* */ } }
  let silentTried = false, silentAuto = false;
  async function silentIn() {
    if (silentTried || !window.PasswordCredential || !navigator.credentials) return; silentTried = true;
    try { const c = await navigator.credentials.get({ password: true, mediation: 'silent' }); if (!c || !c.password || !$('#lf')) return; $('#le').value = c.id; $('#lp').value = c.password; silentAuto = true; $('#lf').requestSubmit(); } catch (e) { /* */ }
  }
  // عبارات الترحيب بلهجتنا (القصيمية الشعبية): للصبح وللمسا ولكل وقت، وما تتكرر نفس العبارة مرتين ورا بعض
  const SAY_AM = ['صبّحك الله بالخير والعافية، والرزق جايك يمشي', 'يا هلا بك من صبح، قل بسم الله وتوكّل', 'الله يجعل يومك أوله خير وتاليه فرج', 'صباحك عسل يالغالي، شدّ حيلك والله يعينك', 'الرزق للي يبكّر، والله يبارك في بكورك', 'الصبح فاتحة خير، والله يكتب لك البركة بكل بيعة', 'عساك صحيت على خير، اليوم يومك إن شاء الله', 'يا مرحبا ترحيبة المطر، الله يجعل يومك زين', 'بكّرت والله يبكّر لك بالخير، ويالله على بركة الله'];
  const SAY_PM = ['عساك ما تعبت اليوم، الله يعطيك العافية', 'يا هلا بك يالغالي، الله يقويك على تعبك', 'المسا يحلى بشوفتك، قل بسم الله ويالله', 'عساك مرتاح البال، والله يتمم يومك على خير', 'الله يقويك، باقي شوي ونسكّر على خير', 'هلا والله وغلا، الله يرزقك من حيث ما تحتسب', 'مساك ورد وريحان، والله يجعل بيعاتك مبروكة', 'تعبك ما يروح، الله يكتب لك أجره ورزقه'];
  const SAY_ALL = ['حيّ الله هالطلّة، شدّ حيلك والله يكتب لك الخير', 'أبشر بالخير، والزبون الزين جايك', 'الله يحييك، ترى الرزق على الله وعليك السعي', 'يا زين هالطلّة، الله يوفقك ويسهّل أمرك', 'يا مرحبا، عساك بخير وصحة وعافية', 'توكّل على الله، والخير جايّك إن شاء الله', 'قل يا رزّاق، وافتح بابك للخير', 'الله يجعلها بيعة مباركة وزبون راضي', 'ترى البشاشة نص البيعة، الله يوفقك', 'سمّ بالله وتوكّل، والله ما يضيّع تعبك', 'عساك على القوة، والرزق مقسوم ومكتوب', 'الله يبارك لك بالحلال ويزيدك من فضله', 'يا هلا والله، نوّرت المكان', 'الله يحفظك ويجعل خطاك كلها خير'];
  function pickSay(am) {
    const fri = new Date().getDay() === 5, L = (am ? SAY_AM : SAY_PM).concat(SAY_ALL, fri ? ['جمعتك مباركة، الله يجعلها جمعة خير ورزق', 'جمعة مباركة يالغالي، لا تنسى الكهف والصلاة على النبي ﷺ'] : []);
    let last = ''; try { last = localStorage.getItem('kiswa-lsay') || ''; } catch (e) { /* */ }
    const P = L.filter(x => x !== last), v = P[Math.floor(Math.random() * P.length)];
    try { localStorage.setItem('kiswa-lsay', v); } catch (e) { /* */ } return v;
  }
  function loginView() {
    queueMicrotask(artBind);
    const root = $('#root');
document.body.className = ''; const art = artHTML();
    if (API.live) {
      const hr = new Date().getHours(), am = hr >= 4 && hr < 12, hi = am ? 'صبّحك <b>الله بالخير</b>' : 'مساك <b>الله بالخير</b>', say = pickSay(am);
      root.innerHTML = '<div class="login lux">' + art + '<div class="pick lpick"><div class="lcard"><h1 class="lhi">' + hi + '</h1><p class="lsub">' + say + '</p><form id="lf" class="lform" novalidate><label class="lfld"><span>الإيميل</span><input id="le" name="kq-user" type="email" dir="ltr" autocomplete="off" data-lpignore="true" data-1p-ignore placeholder="name@gmail.com" required value="' + esc(lastMail()) + '"></label><label class="lfld"><span>كلمة المرور</span><span class="pwf"><input id="lp" name="kq-secret" type="text" class="pwmask" dir="ltr" autocomplete="off" autocapitalize="off" spellcheck="false" data-lpignore="true" data-1p-ignore required>' + EYE() + '</span></label><label class="lkeep"><input type="checkbox" id="lk"' + (trusted(lastMail()) ? ' checked' : '') + '><span><b>جهازي الخاص، خلّني مسجّل دخول</b><small>لا تختارها في جهاز المحل أو جهاز أحد ثاني</small></span></label><div id="lerr" class="lerr" role="alert"' + (bootErr ? '' : ' hidden') + '>' + esc(bootErr) + '</div><button class="lbtn" id="lb">دخول</button></form><div class="lrule" aria-hidden="true"></div><p class="lforgot"><button type="button" class="lnk" id="lfg">نسيت كلمة المرور؟</button> يوصلك رمز على إيميلك. وإذا ما عندك إيميل في البرنامج، المالك يعطيك كلمة جديدة من شاشة الموظفين.</p></div></div></div>';
      if ($('#le').value) $('#lp').focus(); if (!bootErr) silentIn();
      { const fg = $('#lfg'); if (fg) fg.onclick = () => forgotDialog(($('#le') || {}).value || ''); }
      $('#lf').onsubmit = async e => { e.preventDefault(); const b = $('#lb'), le0 = $('#lerr'), em = $('#le').value.normalize('NFKC').replace(/[\s\u00a0\u061c\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufeff]/g, '').toLowerCase(), no = t => { le0.textContent = t; le0.hidden = false; };
        // الآيفون أحياناً يعبّي الإيميل ومعه مسافة أو حرف مخفي
        if (!/^[^@]+@[^@]+\.[^@]+$/.test(em)) return no('اكتب الإيميل كامل، مثل name@gmail.com'); if (!$('#lp').value) return no('اكتب كلمة المرور'); $('#le').value = em; le0.hidden = true; b.disabled = true; b.textContent = 'جاري الدخول…'; const pw = $('#lp').value, auto = silentAuto; silentAuto = false; try { await API.signIn(em, pw); lastMail(em); const kp = !!($('#lk') || {}).checked, sens = SENS(me().role);
          if (auto && sens && !trusted(me().id)) { await API.signOut(); $('#lp').value = ''; b.disabled = false; b.textContent = 'دخول'; return no('هذا الجهاز مو جهازك الخاص، اكتب كلمة المرور بنفسك'); }
          if (!auto) setTrust([em, me().id], kp); API.keepSession(!sens || trusted(me().id)); if (!sens || trusted(me().id)) keepPw(em, pw); lastAct = Date.now(); start(); } catch (x) { const le = $('#lerr'); if (le) { le.textContent = x.message; le.hidden = false; } else toast(x.message, true); b.disabled = false; b.textContent = 'دخول'; } };
      return;
    }
    const groups = ['admin', 'accountant', 'warehouse', 'branch_manager', 'cashier', 'salesperson'];
    root.innerHTML = '<div class="login demo">' + art + '<div class="pick"><div class="demo-bar">نسخة معاينة: البيانات والأسماء تجريبية ومحفوظة في متصفحك فقط. في النسخة الحقيقية كل موظف يدخل بإيميله وكلمة مروره.</div><h2>اختر حساب للتجربة</h2><p class="mute small" style="margin:0">كل حساب يشوف الشاشات المسموحة له فقط حسب صلاحيته وفرعه.</p>' +
      groups.map(g => '<div><h3 style="margin-bottom:8px">' + ROLE[g] + '</h3><div class="ulist">' + API.users().filter(u => u.role === g).map(u => '<button class="ubtn" data-u="' + esc(u.id) + '"><b>' + esc(u.full_name) + '</b><span>' + esc(u.branch_id ? branchName(u.branch_id) : 'كل الفروع') + '</span></button>').join('') + '</div></div>').join('') + '</div></div>';
    $$('.ubtn').forEach(b => b.onclick = async () => { await API.signIn(b.dataset.u); start(); });
  }

  function passwordDialog() {
    const d = modal('<h2>تغيير كلمة المرور</h2><label class="f">كلمة المرور الجديدة (8 خانات أو أكثر)<span class="pwf"><input id="np" type="password" dir="ltr" autocomplete="new-password">' + EYE() + '</span></label><label class="f">أعد كتابتها<span class="pwf"><input id="np2" type="password" dir="ltr" autocomplete="new-password">' + EYE() + '</span></label><div class="row end"><button class="btn" data-close>إلغاء</button><button class="btn pri" id="ok">حفظ</button></div>');
    $('#ok', d.el).onclick = async () => {
      const a = $('#np', d.el).value; if (a.length < 8) return toast('كلمة المرور لازم 8 خانات على الأقل', true); if (a !== $('#np2', d.el).value) return toast('كلمتا المرور غير متطابقتين', true);
      try { await API.changePassword(a); d.close(); toast('تغيرت كلمة المرور'); } catch (x) { toast(x.userMessage || x.message, true); }
    };
  }

  // ---------- الإطار والتنقل ----------
  function allowed() {
    const m = me(), wa = k => k === 'wa' || k.startsWith('wa_');
    // موظف «واتساب فقط»: برنامج خاص فيه، صفحاته في القائمة: متابعتي اليوم، الطلبات، العملاء، التقارير، عمولتي
    if (m.partner) return [['boss', 'اللوحة الرئيسية', [m.role], ''], ['chat', 'المحادثات', [m.role], ''], ['ai', 'المساعد الذكي', [m.role], '']];
    if (m.wa_only) { const GR = { wa_today: 'مبيعات الواتساب', prep: 'مبيعات الواتساب', wa: 'مبيعات الواتساب', wa_follow: 'مبيعات الواتساب', wa_cust: 'مبيعات الواتساب', wa_reply: 'أدوات البيع', wa_calc: 'أدوات البيع', wa_rep: 'أدائي', wa_goal: 'أدائي', wa_com: 'أدائي', zmatch: 'أدوات البيع', mist: 'أدوات البيع' }; return [['chat', 'المحادثات', [m.role], '']].concat(Object.keys(GR).map(k => NAV.find(n => n[0] === k)).filter(Boolean).map(n => [n[0], n[0] === 'wa' ? 'الطلبات' : n[0] === 'prep' ? 'تجهيز طلبات المتجر' : n[1], n[2], GR[n[0]]])); }
    // مدير الفرع ما يشوف مبيعات الواتساب إلا إذا كان يبيع بالواتساب (wa_seller)
    return NAV.filter(n => n[2].includes(m.role) && (n[0] === 'wa' || !wa(n[0])) && !(m.role === 'branch_manager' && !m.wa_seller && wa(n[0])) && !(n[0] === 'ai' && m.role !== 'admin' && !m.partner));
  }
  function shell() {
    const root = $('#root');
let g = null;
    document.body.classList.toggle('waonly', !!me().wa_only);
    const hubDone = {};
    root.innerHTML = '<div class="app"><aside class="side" id="side"><a href="#' + allowed()[0][0] + '" aria-label="الرئيسية"><span class="wordmark"></span></a><nav class="nav" id="nav" aria-label="القائمة الرئيسية"><i class="glide" aria-hidden="true"></i>' +
      allowed().map(n => { const h = hubOf(n[0]), hp = h ? hubPages(h) : []; if (hp.length > 1) { if (hubDone[h.id]) return ''; hubDone[h.id] = 1; }
        const t = n[3] && n[3] !== g ? '<span class="gt">' + n[3] + '</span>' : ''; g = n[3];
        if (hp.length > 1) return t + '<a href="#' + (hubLast[h.id] || hp[0]) + '" data-v="' + hp[0] + '" data-hub="' + h.id + '">' + icon(h.ic) + '<span>' + (h.nm ? h.nm(hp) : h.name) + '</span></a>';
        return t + '<a href="#' + n[0] + '" data-v="' + n[0] + '"' + (n[0] === 'pos' ? ' class="sell"' : '') + '>' + icon(n[0]) + '<span>' + n[1] + '</span></a>'; }).join('') + '</nav>' + instBtn() + '<div class="who">' + '<span class="wav">' + (me().photo_url && K.avatar ? K.avatar(me()) : '<span class="av">' + icon('mine') + '</span>') + '<i class="wdot" title="متصل"></i></span>' + '<div class="wn"><b>' + esc(me().full_name) + '</b><span class="wrot" aria-label="' + esc(ROLE[me().role] + '، ' + (me().branch_id ? branchName(me().branch_id) : 'كل الفروع')) + '"><span>' + ROLE[me().role] + '</span><span>' + esc(me().branch_id ? branchName(me().branch_id) : 'كل الفروع') + '</span><span>متصل الحين</span></span></div>' + langBtn() + (API.live ? '<button class="ib" id="chp" title="تغيير كلمة المرور" aria-label="تغيير كلمة المرور">' + icon('key') + '</button>' : '') + '<button class="ib" id="out" title="' + (API.live ? 'تسجيل الخروج' : 'تبديل المستخدم') + '" aria-label="' + (API.live ? 'تسجيل الخروج' : 'تبديل المستخدم') + '">' + icon('out') + '</button></div></aside><main class="main" id="main"></main></div>';
    if (K.navTiles) K.navTiles($('#nav')); const nv = $('#nav'); nv.onpointerover = e => { const a = e.target.closest('a'); if (a && e.pointerType === 'mouse') glide(a); }; nv.onpointerleave = () => glide();
    $('#out').onclick = async () => { const f = document.getElementById('invFrame'); if (f) f.remove(); document.documentElement.classList.remove('invon'); try { if (navigator.credentials && navigator.credentials.preventSilentAccess) await navigator.credentials.preventSilentAccess(); } catch (e) { /* */ } silentTried = true; await API.signOut(); location.hash = ''; loginView(); };
    const cp = $('#chp'); if (cp) cp.onclick = passwordDialog;
  }
  const drawer = on => { $('#side').classList.toggle('open', on); glide(null, true); };
  // الإضاءة تنزلق من عنصر لعنصر مع الماوس، وترجع للصفحة المفتوحة
  function glide(a, snap) {
    const n = $('#nav'); if (!n) return; a = a || $('a.on', n); const g = $('.glide', n); if (!a || !a.offsetHeight) { g.style.opacity = 0; return; }
    if (snap || g.style.opacity !== '1') { g.style.transition = 'none'; requestAnimationFrame(() => requestAnimationFrame(() => { g.style.transition = ''; })); }
    g.style.transform = 'translate(' + a.offsetLeft + 'px,' + a.offsetTop + 'px)'; g.style.width = a.offsetWidth + 'px'; g.style.height = a.offsetHeight + 'px'; g.style.opacity = 1; $$('a', n).forEach(x => x.classList.toggle('hov', x === a));
  }
  window.addEventListener('resize', () => glide(null, true));
  document.addEventListener('keydown', e => { const sd = $('#side'); if (e.key === 'Escape' && sd && sd.classList.contains('open')) sd.classList.remove('open'); });
  document.addEventListener('click', e => { const sd = $('#side'); if (sd && sd.classList.contains('open') && !e.target.closest('#side,#menuBtn,#posMenu')) sd.classList.remove('open'); });
  function go() {
    const list = allowed(); let w0 = (location.hash || '').slice(1); if (/^chat\/./.test(w0)) { App.chatRoom = w0.slice(5); w0 = 'chat'; try { history.replaceState(null, '', '#chat'); } catch (e) { /* */ } } const want = w0 === 'dash' || w0 === 'live' ? 'boss' : w0; // النظرة العامة واللوحة المباشرة صارت كلها في اللوحة الرئيسية
    if (want !== w0) try { history.replaceState(null, '', '#boss'); } catch (e) { /* */ }
    const v = list.find(n => n[0] === want) ? want : homeView();
    if (App.view && App.view !== v && !App.fromHome) { if (trail[trail.length - 1] === v) trail.pop(); else { trail.push(App.view); if (trail.length > 30) trail.shift(); } } App.fromHome = false;
    App.view = v; document.body.classList.toggle('posmode', v === 'pos'); document.body.classList.toggle('wxpage', /^wa(_|$)/.test(v)); const tc = $('meta[name=theme-color]'); if (tc) tc.content = '#4b6d87';
    const hv = hubOf(v); if (hv) hubLast[hv.id] = v;
    $$('#nav a').forEach(a => { const on = a.dataset.hub ? !!hv && hv.id === a.dataset.hub : a.dataset.v === v; a.classList.toggle('on', on); if (a.dataset.hub && hubLast[a.dataset.hub]) a.setAttribute('href', '#' + hubLast[a.dataset.hub]); }); const na = $('#nav a.on'); if (na) na.scrollIntoView({ block: 'nearest' }); glide();
    $('#side').classList.remove('open');
    render();
  }
  // شكل البرنامج من الإعدادات ← المظهر
  const THEMES = { blue: '#4b6d87', glass: '#eceef1', silk: '#3d2c24', graphite: '#1d1d1f', night: '#0e1114', ivory: '#22304a', sage: '#45523f' };
  function applyTheme(t) { t = THEMES[t] ? t : THEMES[(opt() || {}).theme] ? opt().theme : 'blue'; const h = document.documentElement; if (h.getAttribute('data-theme') !== t) h.setAttribute('data-theme', t); try { localStorage.setItem('kiswa-theme', t); } catch (e) { /* */ } const m = document.querySelector('meta[name=theme-color]'); if (m) m.content = THEMES[t]; }
  async function render() {
    const main = $('#main'); try { applyTheme(); } catch (e) { /* */ } if (!main) return;
    const sy = window.scrollY;
    try { main.innerHTML = (API.live || App.view === 'pos' ? '' : '<div class="demo-bar">نسخة تجربة ببيانات وهمية. ' + (window.KISWA_CONFIG.supabaseUrl ? '<a href="./">الدخول للنظام الحقيقي</a> ' : '') + '<button class="btn sm" id="rst">إرجاع البيانات للبداية</button></div>') + Views[App.view](); }
    catch (e) { console.error(e); main.innerHTML = '<div class="card bad">صار خطأ في عرض الصفحة: ' + esc(e.message) + '</div>'; }
    try { const hb = hubOf(App.view), hp = hb ? hubPages(hb) : []; if (hp.length > 1) { const L = allowed(), tb = '<nav class="hubt" data-hub="' + hb.id + '" aria-label="' + hb.name + '"><i class="hubglide" aria-hidden="true"></i>' + hp.map((p, i) => '<a href="#' + p + '" style="--i:' + i + '"' + (p === App.view ? ' class="on" aria-current="page"' : '') + '><i class="hubi">' + icon(p) + '</i><span>' + (hb.tabs[p] || (L.find(n => n[0] === p) || [])[1] || p) + '</span></a>').join('') + '</nav>', tp = main.querySelector('.top'); if (tp) tp.insertAdjacentHTML('afterend', tb); else main.insertAdjacentHTML('afterbegin', tb); const on = main.querySelector('.hubt a.on'); if (on) { on.scrollIntoView({ block: 'nearest', inline: 'nearest' }); hubGlide(main.querySelector('.hubt'), on, hb.id); } } } catch (e) { console.error(e); }
    if (K.bento) K.bento(main, App.view);
    fresh = false; paintSync(); const mb = $('#menuBtn'); if (mb) mb.onclick = () => drawer();
    const hm = $('#hMore', main); if (hm) { const xs = () => $$('.hact > .btn:not(.pri):not(.hmore):not([hidden])', main); hm.hidden = !xs().length; hm.onclick = () => { const d = modal('<h2>المزيد</h2><div class="hsheet">' + xs().map((b, i) => '<button class="btn" data-hx="' + i + '">' + b.innerHTML + '</button>').join('') + '</div>', { noFocus: true }); $$('[data-hx]', d.el).forEach(x => x.onclick = () => { const b = xs()[+x.dataset.hx]; d.close(); b.click(); }); }; }
    const rb = $('#rst'); if (rb) rb.onclick = async () => { await API.reset(); toast('رجعت البيانات التجريبية للبداية'); const id = me().id; await API.signIn(id); render(); };
    $$('[data-csv]', main).forEach(b => b.onclick = () => { const t = $$('table', main); if (!t.length) return toast('ما فيه بيانات للتصدير', true); csv(b.dataset.csv, t.flatMap(x => $$('tr', x).map(r => $$('th,td', r).map(plain)).concat([[]]))); });
    if (Views[App.view + '_bind']) Views[App.view + '_bind'](main);
    if (K.invEmbed) K.invEmbed(App.view === 'prayer');
    if (App.keepScroll) { window.scrollTo(0, sy); App.keepScroll = false; }
    if (window.KMotion) try { KMotion.enter(main, App.view); } catch (e) { console.error(e); }
  }
  // ================= تنبيهات الإدارة: بطاقة باسم مدير الفرع لين يضغط «فهمت» =================
  let ntcAt = 0, ntcBusy = false;
  async function notices(force) {
    if (!me() || !API.notices || ntcBusy || $('.ntc') || (!force && Date.now() - ntcAt < 300000)) return; ntcAt = Date.now(); ntcBusy = true;
    let L = []; try { L = await API.notices(); } catch (e) { /* نحاول بعدين */ } ntcBusy = false;
    if (L.length) showNotice(L, 0);
  }
  function showNotice(L, i) {
    const n = L[i]; if (!n) return; const m = n.manager || (me().role === 'branch_manager' ? me() : null), who = m ? K.shortName(m.full_name) : K.shortName(me().full_name);
    const w = document.createElement('div'); w.className = 'ntc'; w.setAttribute('role', 'alertdialog'); w.setAttribute('aria-modal', 'true'); w.setAttribute('aria-labelledby', 'ntcT');
    const dt0 = new Date(n.at || Date.now()).toLocaleDateString('ar-SA-u-nu-latn-ca-gregory', { day: 'numeric', month: 'long' }), bn = branchName((m && m.branch_id) || me().branch_id);
    w.innerHTML = '<div class="ntcd"><header class="ntch"><div class="ntct"><span class="ntcb" aria-hidden="true">' + icon('bell') + '</span><span>تنبيه من الإدارة</span><time>' + esc(dt0) + '</time></div>' +
      '<div class="ntcm">' + K.avatar(m || me()) + '<div><small>عزيزنا</small><b>' + esc(who) + '</b><span>' + (m ? 'مدير ' + esc(bn) + '، ولكل فريق الفرع' : me().role === 'admin' ? 'المالك، معاينة التنبيه' : esc(bn)) + '</span></div></div></header>' +
      '<div class="ntcbody"><h2 id="ntcT">' + esc(n.title) + '</h2>' + (n.body ? '<p>' + esc(n.body) + '</p>' : '') +
      ((n.items || []).length ? '<section class="ntcl"><h3>الأسعار الجديدة</h3>' + n.items.map(x => '<div class="ntcr"><span>' + esc(x.n) + (x.x ? '<em>' + esc(x.x) + '</em>' : '') + '</span><i class="ntcdots" aria-hidden="true"></i><b><i class="num">' + money(x.p).replace(/\.00$/, '') + '</i> ر.س</b></div>').join('') + '</section>' : '') +
      (n.promo ? '<div class="ntcp"><div class="ntcpb"><b class="num">' + n.promo.pct + '<small>%</small></b><span>خصم</span></div><div class="ntcpt"><b>' + esc(n.promo.t) + '</b><ol>' + (n.promo.s || []).map(x => '<li>' + esc(x) + '</li>').join('') + '</ol></div></div>' : '') +
      '<button class="ntck" type="button">' + icon('check') + 'فهمت</button><small class="ntcf">كسوة قماش · الإدارة' + (L.length > 1 ? ' · ' + (i + 1) + ' من ' + L.length : '') + '</small></div></div>';
    document.body.appendChild(w); const b = $('.ntck', w); setTimeout(() => b.focus({ preventScroll: true }), 300);
    w.addEventListener('keydown', e => { if (e.key === 'Escape') e.stopPropagation(); }, true);
    b.onclick = async () => { b.disabled = true; try { await API.ackNotice(n.id); } catch (e) { b.disabled = false; return toast('ما انحفظ، تأكد من الإنترنت وجرب مرة ثانية', true); } if (n.promo) { try { localStorage.setItem('kiswa-dchint', String(n.promo.pct)); localStorage.setItem('kiswa-dctour', String(n.promo.pct)); } catch (e) { /* */ } } w.classList.add('out'); setTimeout(() => { w.remove(); if (L[i + 1]) return showNotice(L, i + 1); if (n.promo) { if (App.view === 'pos') { render(); setTimeout(() => K.discTour && K.discTour(), 350); } } }, 260); };
  }
  let lastAct = Date.now();
  ['pointerdown', 'keydown', 'wheel', 'touchstart'].forEach(ev => addEventListener(ev, () => { lastAct = Date.now(); }, { passive: true, capture: true }));
  setInterval(async () => { if (!API.live || !shared() || Date.now() - lastAct < 20 * 60e3) return; lastAct = Date.now(); silentTried = true; $$('.modal').forEach(m => m.remove()); try { await API.signOut(); } catch (e) { /* */ } location.hash = ''; loginView(); toast('انقفل حسابك بعد 20 دقيقة بدون استخدام، لأن هذا الجهاز مو جهازك الخاص'); }, 30e3);
  async function start() {
    if (!me()) return loginView();
    App.ui = Object.assign(App.ui, { posBranch: null, posQ: '', posCat: '' });
    if (window.K.resetCart) K.resetCart(); trail.length = 0; App.view = null;
    shell(); go(); setTimeout(() => notices(true), 400);
  }
  // المزامنة: التغيير من أي جهاز يوصل خلال ثواني. لو المستخدم يكتب، ينتظر لين يخلص أو يضغط زر التحديث فوق
  let fresh = false, spinning = false, newVer = null, doneAt = 0, beatAt = 0;
  // زر التحديث: حلقة تعبّي والأسهم تدور، وبعدها علامة صح. وإذا وصل بيع جديد تلف الحلقة لفة وحدة
  const SYH = '<i class="syb" aria-hidden="true"></i><i class="syo" aria-hidden="true"></i><svg class="syr" viewBox="0 0 48 48" aria-hidden="true"><circle class="t" cx="24" cy="24" r="21"/><circle class="v" cx="24" cy="24" r="21" pathLength="100"/></svg><svg class="syi" viewBox="0 0 24 24" aria-hidden="true"><path d="M4.500 10.500a7.800 7.800 0 0 1 13.600-3.700L20 8.800"/><path d="M20 4.200v4.600h-4.600"/><path d="M19.500 13.500a7.800 7.800 0 0 1-13.600 3.700L4 15.200"/><path d="M4 19.800v-4.600h4.600"/></svg><svg class="syc" viewBox="0 0 24 24" aria-hidden="true"><path pathLength="1" d="m6 12.500 4.200 4.200L18.500 8"/></svg><i class="syd" aria-hidden="true"></i>';
  const syncBtn = () => API.live ? '<button type="button" class="sy" id="syncB"></button>' : '';
  // ملمس الضغطة: ينغرز أول ما يلمسه الإصبع، ويرجع بنابض مع موجة واهتزاز خفيف
  const still = () => window.matchMedia('(prefers-reduced-motion:reduce)').matches;
  let hap = null;
  function buzz(p) {
    try { if (navigator.vibrate) return navigator.vibrate(p); if (!/iPhone|iPad/.test(navigator.userAgent)) return;
      if (!hap) { hap = document.createElement('label'); hap.setAttribute('aria-hidden', 'true'); hap.style.cssText = 'position:fixed;left:-99px;top:0;opacity:0;pointer-events:none'; hap.innerHTML = '<input type="checkbox" switch tabindex="-1">'; document.body.appendChild(hap); } hap.click(); } catch (e) { /* الجهاز ما يدعم الاهتزاز */ }
  }
  const wave = (b, c, n) => { if (still()) return; for (let i = 0; i < n; i++) { const w = document.createElement('i'); w.className = 'syw'; w.style.borderColor = c; b.appendChild(w); w.animate([{ transform: 'scale(.86)', opacity: .75 }, { transform: 'scale(1.75)', opacity: 0 }], { duration: 700, delay: i * 130, easing: 'cubic-bezier(.2,.7,.3,1)', fill: 'both' }).onfinish = () => w.remove(); } };
  const burst = b => { if (still()) return; for (let i = 0; i < 10; i++) { const d = document.createElement('i'), a = i / 10 * Math.PI * 2 - 1.57, R = i % 2 ? 40 : 33; d.className = 'syp' + (i % 2 ? ' g' : ''); b.appendChild(d); d.animate([{ transform: 'translate(' + Math.cos(a) * 17 + 'px,' + Math.sin(a) * 17 + 'px) scale(1)', opacity: 1 }, { transform: 'translate(' + Math.cos(a) * R + 'px,' + Math.sin(a) * R + 'px) scale(.2)', opacity: 0 }], { duration: 720, delay: 160, easing: 'cubic-bezier(.15,.75,.3,1)', fill: 'both' }).onfinish = () => d.remove(); } };
  document.addEventListener('pointerdown', e => { const b = e.target.closest && e.target.closest('#syncB'); if (!b) return; b.classList.add('dn'); buzz(10); const at = Date.now(), up = () => { ['pointerup', 'pointercancel'].forEach(x => window.removeEventListener(x, up)); setTimeout(() => b.classList.remove('dn'), Math.max(0, 120 - (Date.now() - at))); }; ['pointerup', 'pointercancel'].forEach(x => window.addEventListener(x, up)); }, { passive: true });
  let burstAt = 0;
  function paintSync() {
    const b = $('#syncB'); if (!b) return; const l = API.link ? API.link() : {}; const off = !navigator.onLine; const k = spinning ? 'spin' : Date.now() - doneAt < 1700 ? 'done' : newVer || fresh ? 'new' : off ? 'off' : l.live ? 'ok' : 'slow';
    const t = { spin: 'جاري التحديث', done: 'تم التحديث', new: newVer ? 'تحديث جديد، اضغط' : 'بيانات جديدة، اضغط', off: 'بدون إنترنت', ok: 'متزامن', slow: 'تحديث' }[k];
    if (b.dataset.k !== k + t) { b.dataset.k = k + t; if (!b.firstChild) b.innerHTML = SYH + '<span class="syl"></span>'; b.className = 'sy ' + k + (b.classList.contains('dn') ? ' dn' : ''); if (k === 'done' && burstAt !== doneAt) { burstAt = doneAt; setTimeout(() => { const z = $('#syncB'); if (z) { wave(z, 'var(--ok)', 1); burst(z); buzz([12, 60, 18]); } }, 60); } $('.syl', b).textContent = t; b.title = t + '. اضغط لتحديث البيانات والبرنامج'; b.setAttribute('aria-label', b.title); }
    if (Date.now() - beatAt < 1200 && k === 'ok' && !b.classList.contains('beat')) { b.classList.add('beat'); setTimeout(() => b.classList.remove('beat'), 1300); } b.onclick = syncNow;
  }
  async function syncNow() {
    if (spinning) return; const sb = $('#syncB'); if (sb) wave(sb, '#d9b76c', 2); if (newVer) return applyVersion(); const t0 = Date.now(); spinning = true; paintSync(); let ok = true;
    try { await API.refresh(true); } catch (e) { ok = false; }
    await new Promise(r => setTimeout(r, Math.max(0, 750 - (Date.now() - t0)))); spinning = false; fresh = false; if (ok) { doneAt = Date.now(); setTimeout(paintSync, 1750); } if (!await settled()) return; if (ok && App.view !== 'settings' && !dirtyForm()) { App.keepScroll = true; render(); } paintSync(); toast(ok ? 'كل شيء محدّث' : 'ما فيه اتصال، حاول مرة ثانية', !ok); newVersion();
  }
  // الموقوف يطلع مباشرة من كل الأجهزة
  async function settled() { if (me() && me().active) return true; if (!me()) return false; await API.signOut(); loginView(); toast('تم إيقاف حسابك، راجع المالك', true); return false; }
  function show() {
    if (!me() || !$('#main')) return; if (App.view === 'pos') { fresh = false; K.posSync(); } else if (!inUse()) { fresh = false; App.keepScroll = true; render(); } else fresh = true; paintSync();
  }
  async function autoRefresh(p) {
    if (!API.live || !me() || !$('#main') || (document.hidden && !p)) return; let ch = false; try { ch = await (p || API.refresh()); } catch (e) { return paintSync(); } if (!await settled()) return; if (ch) { beatAt = Date.now(); show(); } else paintSync();
  }
  setInterval(() => { if (fresh && me() && !inUse()) show(); }, 400);
  // المستخدم يكتب أو فاتح نافذة أو عنده إدخال ما انحفظ
  const dirtyForm = () => (App.view === 'purchases' && !!App.ui.po) || (App.view === 'count') || (App.view === 'stock' && (!!App.ui.ed || !!App.ui.itMx));
  function inUse() {
    const a = document.activeElement; const typing = a && /^(INPUT|SELECT|TEXTAREA)$/.test(a.tagName) && (a.id !== 'posQ' || !!a.value);
    return typing || !!$('.modal') || App.view === 'settings' || dirtyForm();
  }
  // نسخة جديدة من البرنامج: تنزل لحالها إذا الشاشة فاضية، وإلا يظهر شريط والمستخدم يختار الوقت
  const VER = (/[?&]v=([\w-]+)/.exec((document.currentScript || {}).src || '') || [])[1];
  async function newVersion() {
    if (!VER || Object.values(busy).some(Boolean) || document.hidden || !navigator.onLine) return;
    let v; try { v = (await (await fetch('version.json?t=' + Date.now(), { cache: 'no-store' })).json()).v; } catch (e) { return; }
    if (!v || v === VER) return;
    newVer = v; let tried = null; try { tried = sessionStorage.getItem('kiswa-upd'); } catch (e) { tried = v; }
    const cartOpen = App.view === 'pos' && K.cartBusy && K.cartBusy(), form = !me() && $$('input').some(i => i.value);
    if (tried !== v && !inUse() && !cartOpen && !form) return applyVersion();
    paintSync(); if ($('#upd')) return;
    const b = document.createElement('div'); b.id = 'upd'; b.className = 'upd'; b.setAttribute('role', 'status'); b.innerHTML = '<span>نزل تحديث جديد للبرنامج</span><button class="btn sm pri">تحديث الآن</button>'; document.body.appendChild(b); $('button', b).onclick = applyVersion;
  }
  async function applyVersion() { try { sessionStorage.setItem('kiswa-upd', newVer); } catch (e) { /* */ } // رابط جديد برقم النسخة: يتجاوز كاش المتصفح وكاش GitHub، فتنزل النسخة الجديدة على طول
    location.replace(location.pathname + '?v=' + encodeURIComponent(newVer) + location.hash); }
  // الاتصال الفوري شغال: فحص احتياطي كل دقيقة. مقطوع: كل 10 ثواني
  let lastPoll = Date.now(); setInterval(() => { if (Date.now() - lastPoll < (API.live && API.link().live ? 300000 : 10000)) return; lastPoll = Date.now(); autoRefresh(); }, 2000);
  setInterval(newVersion, 15000); setTimeout(newVersion, 2000);
  API.onRemote = p => autoRefresh(p); API.onLink = paintSync; window.addEventListener('online', () => { paintSync(); autoRefresh(); }); window.addEventListener('offline', paintSync);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { autoRefresh(); newVersion(); notices(); } });
  setInterval(() => { if (!document.hidden) notices(); }, 300000);
  window.addEventListener('hashchange', () => { if (me() && $('#main')) go(); });

  const Views = {};
  // أرقام الفواتير صارت أرقام بس (رقم الفرع + رقم الفاتورة). الفواتير المطبوعة قبل فيها الشكل القديم مثل NSM-000019، فنحوّله
  const normNo = raw => { const v = String(raw || '').trim().toUpperCase(), m = v.match(/^([A-Z][A-Z0-9]*)-0*(\d+)$/); if (!m) return v; const b = (st().branches || []).find(x => x.code === m[1]); return b && b.num ? String(b.num) + String(m[2]).padStart(4, '0') : v; };
  // ترتيب الفئات اللي يحدده المالك (الإعدادات)، والباقي بعدها
  const catRank = c => { const l = (opt().cats || []), i = l.indexOf(c); return i < 0 ? 1e6 : i; };
  window.K = { codeHit, kbFix, rangePicker, datePicker, dateField, payLogo, catTone, catRank, normNo, applyTheme, navBtns, $, $$, esc, r2, money, sar, qtyf, dt, dshort, localDay, today, ROLE, PAY, App, st, me, isGlobal, can, branchName, whName, staffName, prod, visibleBranches, seesBranch, visibleWarehouses, viewOnly, inPeriod, periodOf, periodName, periodChips, branchSelect, toast, modal, run, head, syncBtn, bars, table, tr, icon, digits, opt, payMethods, payName, swatch, hue, catIcon, PAL, beep, csv, exportBtn, drawer, render, Views, langBtn };

  document.addEventListener('DOMContentLoaded', async () => {
    API.onSignedOut = () => { $$('.modal').forEach(m => m.remove()); loginView(); };
    try { await API.init(); } catch (e) { bootErr = /ساعة الجهاز/.test(e.message) ? e.message : 'تعذر الاتصال: ' + e.message; }
    if (API.live && shared() && !API.tabSession()) { silentTried = true; try { await API.signOut(); } catch (e) { /* */ } }
    start();
  });
})();
