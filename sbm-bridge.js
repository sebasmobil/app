/*!
 * sbm-bridge.js — Ortak Tema, Renk, Metin Boyutu Köprüsü (SBM-BRIDGE v3.11) & Ortak Öğrenci Havuzu (SBM-POOL v1)
 * Temel aydınlık/karanlık zemin paleti: Nöbet Çizelgesi standardı
 * Metin boyutu ölçeği: Ölçekler 6 kademeli standardı (xs..xxl: 0.85..1.32)
 * © sebasmobil — AGPL-3.0
 */
(function (global) {
  'use strict';

  var KEYS = {
    pool: 'sbm_pool_v1',
    theme: 'sbm_theme',
    color: 'sbm_color',
    colorCustom: 'sbm_color_custom',
    font: 'sbm_font'
  };

  var PALETTE = {
    light: {
      bg: '#f4f6fa', bg2: '#f8fafc', surface: '#ffffff', surface2: '#f8fafc', cell: '#f1f5f9',
      text: '#0f172a', text2: '#334155', muted: '#64748b',
      border: '#e2e8f0', border2: '#cbd5e1',
      header: 'rgba(244,246,250,0.92)'
    },
    dark: {
      bg: '#0b1120', bg2: '#162033', surface: '#111827', surface2: '#162033', cell: '#1e293b',
      text: '#f1f5f9', text2: '#cbd5e1', muted: '#94a3b8',
      border: '#1e293b', border2: '#334155',
      header: 'rgba(11,17,32,0.92)'
    }
  };

  var ACCENTS = {
    blue:    { light: '#3a6ef5', dark: '#5b8eff' },
    rose:    { light: '#e11d78', dark: '#ff6b9d' },
    amber:   { light: '#d97706', dark: '#f59e0b' },
    green:   { light: '#059669', dark: '#10b981' },
    purple:  { light: '#9333ea', dark: '#a855f7' },
    cyan:    { light: '#0891b2', dark: '#22d3ee' },
    orange:  { light: '#ea580c', dark: '#fb923c' },
    mono:    { light: '#334155', dark: '#e2e8f0' },
    indigo:  { light: '#4f46e5', dark: '#818cf8' },
    teal:    { light: '#0d9488', dark: '#2dd4bf' },
    emerald: { light: '#059669', dark: '#34d399' },
    crimson: { light: '#e11d48', dark: '#fb7185' },
    violet:  { light: '#7c3aed', dark: '#a78bfa' },
    slate:   { light: '#475569', dark: '#94a3b8' }
  };

  var FONT_SCALES = [
    { id: 'xs',  label: 'Daha Küçük', scale: 0.85,  aaPx: 14 },
    { id: 'sm',  label: 'Küçük',      scale: 0.925, aaPx: 16 },
    { id: 'md',  label: 'Varsayılan', scale: 1.00,  aaPx: 18 },
    { id: 'lg',  label: 'Büyük',      scale: 1.10,  aaPx: 20 },
    { id: 'xl',  label: 'Daha Büyük', scale: 1.20,  aaPx: 23 },
    { id: 'xxl', label: 'Çok Büyük',  scale: 1.32,  aaPx: 26 }
  ];

  function safeGet(k, fallback) {
    try { var v = global.localStorage.getItem(k); return v === null ? fallback : v; } catch (e) { return fallback; }
  }
  function safeSet(k, v) {
    try { global.localStorage.setItem(k, v); return true; } catch (e) { return false; }
  }
  function trNorm(str) {
    if (str == null) return '';
    return String(str)
      .replace(/İ/g, 'i').replace(/I/g, 'i').replace(/ı/g, 'i')
      .replace(/Ş/g, 's').replace(/ş/g, 's').replace(/Ğ/g, 'g').replace(/ğ/g, 'g')
      .replace(/Ü/g, 'u').replace(/ü/g, 'u').replace(/Ö/g, 'o').replace(/ö/g, 'o')
      .replace(/Ç/g, 'c').replace(/ç/g, 'c')
      .toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
  }
  function normClass(str) { return trNorm(str).replace(/\s+/g, '').toUpperCase(); }
  function normNo(val) { return val == null ? '' : String(val).trim().replace(/^0+(?=\d)/, ''); }
  function levenshtein(a, b) {
    if (a === b) return 0;
    if (!a.length) return b.length;
    if (!b.length) return a.length;
    var matrix = [], i, j;
    for (i = 0; i <= b.length; i++) matrix[i] = [i];
    for (j = 0; j <= a.length; j++) matrix[0][j] = j;
    for (i = 1; i <= b.length; i++) {
      for (j = 1; j <= a.length; j++) {
        matrix[i][j] = b.charAt(i - 1) === a.charAt(j - 1)
          ? matrix[i - 1][j - 1]
          : Math.min(matrix[i - 1][j - 1] + 1, matrix[i][j - 1] + 1, matrix[i - 1][j] + 1);
      }
    }
    return matrix[b.length][a.length];
  }
  function similarity(a, b) {
    var na = trNorm(a), nb = trNorm(b);
    if (!na && !nb) return 1;
    if (!na || !nb) return 0;
    if (na === nb) return 1;
    var sa = na.split(' ').sort().join(' '), sb = nb.split(' ').sort().join(' ');
    if (sa === sb) return 0.98;
    return 1 - levenshtein(na, nb) / Math.max(na.length, nb.length);
  }
  function hexToRgb(hex) {
    var h = String(hex || '').replace('#', '');
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    if (!/^[0-9a-f]{6}$/i.test(h)) return [58, 110, 245];
    var n = parseInt(h, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function hexToDarker(hex, amt) {
    var rgb = hexToRgb(hex);
    return '#' + rgb.map(function (c) {
      return Math.max(0, Math.min(255, c - (amt || 22))).toString(16).padStart(2, '0');
    }).join('');
  }
  function textOnHex(hex) {
    var rgb = hexToRgb(hex);
    return (0.299 * rgb[0] + 0.587 * rgb[1] + 0.114 * rgb[2]) / 255 > 0.62 ? '#0f172a' : '#ffffff';
  }
  function resolveThemeMode(mode) {
    if (mode === 'dark' || mode === 'light') return mode;
    try { return global.matchMedia && global.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'; } catch (e) { return 'light'; }
  }
  function getFontItem(id) {
    for (var i = 0; i < FONT_SCALES.length; i++) if (FONT_SCALES[i].id === id) return FONT_SCALES[i];
    return FONT_SCALES[2];
  }
  function getTheme() {
    return {
      theme: safeGet(KEYS.theme, 'auto') || 'auto',
      color: safeGet(KEYS.color, 'blue') || 'blue',
      colorCustom: safeGet(KEYS.colorCustom, '#3a6ef5') || '#3a6ef5',
      font: safeGet(KEYS.font, 'md') || 'md'
    };
  }

  function buildTailwindRules(hue) {
    if (!hue) return '';
    return [
      '/* Tailwind ana marka rengi eşlemesi: ' + hue + ' -> --sbm-accent */',
      'html[data-sbm-theme] .bg-' + hue + '-500,',
      'html[data-sbm-theme] .bg-' + hue + '-600,',
      'html[data-sbm-theme] .bg-' + hue + '-700 {',
      '  background-color: var(--sbm-accent) !important;',
      '  color: var(--sbm-on-accent) !important;',
      '}',
      'html[data-sbm-theme] .hover\\:bg-' + hue + '-600:hover,',
      'html[data-sbm-theme] .hover\\:bg-' + hue + '-700:hover {',
      '  background-color: var(--sbm-accent-dark) !important;',
      '}',
      'html[data-sbm-theme] .text-' + hue + '-500,',
      'html[data-sbm-theme] .text-' + hue + '-600,',
      'html[data-sbm-theme] .text-' + hue + '-700 {',
      '  color: var(--sbm-accent) !important;',
      '}',
      'html[data-sbm-theme] .border-' + hue + '-500,',
      'html[data-sbm-theme] .border-' + hue + '-600 {',
      '  border-color: var(--sbm-accent) !important;',
      '}',
      'html[data-sbm-theme] .bg-' + hue + '-50,',
      'html[data-sbm-theme] .bg-' + hue + '-100 {',
      '  background-color: var(--sbm-accent-soft) !important;',
      '}',
      '/* Tailwind ortak açık/koyu zeminler (Nöbet Çizelgesi paleti) */',
      'html[data-sbm-theme] .bg-slate-50, html[data-sbm-theme] .bg-gray-50 { background-color: var(--sbm-bg) !important; }',
      'html[data-sbm-theme] .bg-white { background-color: var(--sbm-surface) !important; }',
      'html[data-sbm-theme] .bg-slate-100, html[data-sbm-theme] .bg-gray-100 { background-color: var(--sbm-cell) !important; }',
      'html[data-sbm-theme="dark"] .dark\\:bg-slate-950, html[data-sbm-theme="dark"] .dark\\:bg-slate-900, html[data-sbm-theme="dark"] .dark\\:bg-gray-900 { background-color: var(--sbm-bg) !important; }',
      'html[data-sbm-theme="dark"] .dark\\:bg-slate-800, html[data-sbm-theme="dark"] .dark\\:bg-gray-800 { background-color: var(--sbm-surface) !important; }',
      'html[data-sbm-theme="dark"] .dark\\:bg-slate-700, html[data-sbm-theme="dark"] .dark\\:bg-gray-700 { background-color: var(--sbm-cell) !important; }',
      'html[data-sbm-theme="dark"] .text-slate-900, html[data-sbm-theme="dark"] .text-slate-800, html[data-sbm-theme="dark"] .text-gray-900, html[data-sbm-theme="dark"] .text-gray-800 { color: var(--sbm-text) !important; }',
      'html[data-sbm-theme="dark"] .border-slate-200, html[data-sbm-theme="dark"] .border-slate-300, html[data-sbm-theme="dark"] .dark\\:border-slate-700, html[data-sbm-theme="dark"] .dark\\:border-slate-800 { border-color: var(--sbm-border) !important; }'
    ].join('\n');
  }

  function ensureUnifiedStyle() {
    var existing = document.getElementById('sbm-unified-style');
    if (existing) {
      if (document.head && existing.parentNode === document.head && document.head.lastElementChild !== existing) {
        document.head.appendChild(existing);
      }
      return;
    }
    var twHue = global.__SBM_TW_PRIMARY || '';
    var st = document.createElement('style');
    st.id = 'sbm-unified-style';
    st.textContent = [
      '/* Sebas Mobil Ortak Görünüm Katmanı v3 (Nöbet Çizelgesi paleti + Ölçekler metin boyutu) */',
      ':root, html[data-sbm-theme] {',
      '  --font-scale: var(--sbm-font-scale, 1) !important;',
      '  --fs-scale: var(--sbm-font-scale, 1) !important;',
      '  --ui-scale: var(--sbm-font-scale, 1) !important;',
      '  --base-font-size: calc(16px * var(--sbm-font-scale, 1)) !important;',
      '  --base-font: calc(15px * var(--sbm-font-scale, 1)) !important;',
      '  --plan-font-size: calc(15px * var(--sbm-font-scale, 1)) !important;',
      '  --bg: var(--sbm-bg) !important;',
      '  --bg-app: var(--sbm-bg) !important;',
      '  --bg-2: var(--sbm-bg2) !important;',
      '  --bg2: var(--sbm-bg2) !important;',
      '  --bg-elev: var(--sbm-surface2) !important;',
      '  --bg-subtle: var(--sbm-cell) !important;',
      '  --bg-muted: var(--sbm-cell) !important;',
      '  --bg-hover: var(--sbm-cell) !important;',
      '  --bg-card: var(--sbm-surface) !important;',
      '  --bg-surface: var(--sbm-surface) !important;',
      '  --surface: var(--sbm-surface) !important;',
      '  --surface2: var(--sbm-surface2) !important;',
      '  --surface-2: var(--sbm-surface2) !important;',
      '  --surface-3: var(--sbm-cell) !important;',
      '  --card: var(--sbm-surface) !important;',
      '  --card-2: var(--sbm-surface2) !important;',
      '  --card-hover: var(--sbm-surface2) !important;',
      '  --cd: var(--sbm-surface) !important;',
      '  --paper: var(--sbm-surface) !important;',
      '  --paper2: var(--sbm-surface2) !important;',
      '  --cell: var(--sbm-cell) !important;',
      '  --text: var(--sbm-text) !important;',
      '  --text-main: var(--sbm-text) !important;',
      '  --text-primary: var(--sbm-text) !important;',
      '  --text-strong: var(--sbm-text) !important;',
      '  --tx: var(--sbm-text) !important;',
      '  --ink: var(--sbm-text) !important;',
      '  --text2: var(--sbm-text2) !important;',
      '  --tx-2: var(--sbm-text2) !important;',
      '  --ink-2: var(--sbm-text2) !important;',
      '  --text-secondary: var(--sbm-text2) !important;',
      '  --text-muted: var(--sbm-muted) !important;',
      '  --text3: var(--sbm-muted) !important;',
      '  --muted: var(--sbm-muted) !important;',
      '  --mu: var(--sbm-muted) !important;',
      '  --ink-3: var(--sbm-muted) !important;',
      '  --border: var(--sbm-border) !important;',
      '  --border-col: var(--sbm-border) !important;',
      '  --border-color: var(--sbm-border) !important;',
      '  --bd: var(--sbm-border) !important;',
      '  --line: var(--sbm-border) !important;',
      '  --ln: var(--sbm-border) !important;',
      '  --border2: var(--sbm-border2) !important;',
      '  --border-strong: var(--sbm-border2) !important;',
      '  --bd-strong: var(--sbm-border2) !important;',
      '  --bd-2: var(--sbm-border2) !important;',
      '  --accent: var(--sbm-accent) !important;',
      '  --accent2: var(--sbm-accent) !important;',
      '  --accent3: var(--sbm-accent) !important;',
      '  --accent-hover: var(--sbm-accent-dark) !important;',
      '  --accent-soft: var(--sbm-accent-soft) !important;',
      '  --accent-border: var(--sbm-accent-soft) !important;',
      '  --on-accent: var(--sbm-on-accent) !important;',
      '  --accent-fg: var(--sbm-on-accent) !important;',
      '  --accent-ink: var(--sbm-on-accent) !important;',
      '  --accent-soft-text: var(--sbm-accent) !important;',
      '  --primary: var(--sbm-accent) !important;',
      '  --primary-d: var(--sbm-accent-dark) !important;',
      '  --primary-soft: var(--sbm-accent-soft) !important;',
      '  --primary-border: var(--sbm-accent-soft) !important;',
      '  --on-primary: var(--sbm-on-accent) !important;',
      '  --pri: var(--sbm-accent) !important;',
      '  --pri-hover: var(--sbm-accent-dark) !important;',
      '  --pri-soft: var(--sbm-accent-soft) !important;',
      '  --pri-tx: var(--sbm-on-accent) !important;',
      '  --pri-ink: var(--sbm-accent) !important;',
      '  --ac: var(--sbm-accent) !important;',
      '  --ac-h: var(--sbm-accent-dark) !important;',
      '  --ac-soft: var(--sbm-accent-soft) !important;',
      '  --ac-on: var(--sbm-on-accent) !important;',
      '  --pr: var(--sbm-accent) !important;',
      '}',
      'html[data-sbm-font] { font-size: calc(16px * var(--sbm-font-scale, 1)) !important; }',
      'html[data-sbm-theme="dark"] body, html[data-sbm-theme="light"] body {',
      '  background-color: var(--sbm-bg) !important;',
      '  color: var(--sbm-text) !important;',
      '}',
      buildTailwindRules(twHue),
      '@media (max-width: 768px) {',
      '  html[data-sbm-font] input[type="text"], html[data-sbm-font] input[type="number"], html[data-sbm-font] input[type="search"], html[data-sbm-font] textarea, html[data-sbm-font] select {',
      '    font-size: max(16px, calc(15px * var(--sbm-font-scale, 1)));',
      '  }',
      '}',
      '@media print { html[data-sbm-font] { font-size: 16px !important; } }'
    ].join('\n');
    (document.head || document.documentElement).appendChild(st);
  }

  var _applying = false;
  var _lsHookLock = false;
  function applyTheme(cfg) {
    if (_applying) return;
    _applying = true;
    try {
    ensureUnifiedStyle();
    var cur = cfg || getTheme();
    var mode = resolveThemeMode(cur.theme);
    var p = PALETTE[mode];
    var root = document.documentElement;

    root.setAttribute('data-sbm-theme', mode);
    root.setAttribute('data-theme', mode);
    root.setAttribute('data-mode', mode);
    root.setAttribute('data-mode-pref', cur.theme || 'auto');
    root.setAttribute('data-color', cur.color || 'blue');
    if (global.__SBM_DISABLE_HUE) root.setAttribute('data-hue', 'off');
    if (mode === 'dark') {
      root.classList.add('dark');
      if (document.body) document.body.classList.add('dark');
    } else {
      root.classList.remove('dark');
      if (document.body) document.body.classList.remove('dark');
    }

    var acc = ACCENTS[cur.color] || ACCENTS.blue;
    var primary = (cur.color === 'custom' && /^#[0-9a-f]{3,6}$/i.test(cur.colorCustom))
      ? cur.colorCustom
      : (mode === 'dark' ? acc.dark : acc.light);
    var rgb = hexToRgb(primary);
    var darker = hexToDarker(primary, mode === 'dark' ? -18 : 24);
    var soft = 'rgba(' + rgb[0] + ',' + rgb[1] + ',' + rgb[2] + ',' + (mode === 'dark' ? '0.18' : '0.12') + ')';
    var onAcc = textOnHex(primary);

    var setP = function (k, v) { root.style.setProperty(k, v, 'important'); };
    setP('--sbm-bg', p.bg); setP('--sbm-bg2', p.bg2);
    setP('--sbm-surface', p.surface); setP('--sbm-surface2', p.surface2); setP('--sbm-cell', p.cell);
    setP('--sbm-text', p.text); setP('--sbm-text2', p.text2); setP('--sbm-muted', p.muted);
    setP('--sbm-border', p.border); setP('--sbm-border2', p.border2); setP('--sbm-header', p.header);
    setP('--header-bg', p.surface);
    setP('--header-bg2', p.surface2);
    setP('--on-header', p.text);
    setP('--header-muted', p.muted);
    setP('--header-pill-bg', p.cell);
    setP('--header-pill-border', p.border2);
    setP('--ink-soft', p.text2);
    setP('--surface-1', p.surface);
    setP('--sbm-accent', primary); setP('--sbm-accent-dark', darker);
    setP('--sbm-accent-soft', soft); setP('--sbm-on-accent', onAcc);

    /* Tüm uygulama değişken takma adlarını doğrudan inline !important olarak yaz (kutuphane vb. ezmesin) */
    setP('--bg', p.bg); setP('--bg-elevated', p.surface); setP('--bg-app', p.bg);
    setP('--bg-2', p.bg2); setP('--bg2', p.bg2); setP('--bg-elev', p.surface2);
    setP('--bg-subtle', p.cell); setP('--bg-muted', p.cell); setP('--bg-hover', p.cell);
    setP('--bg-card', p.surface); setP('--bg-surface', p.surface);
    setP('--surface', p.surface); setP('--surface2', p.surface2); setP('--surface-2', p.surface2);
    setP('--surface-3', p.cell); setP('--surface-hover', p.cell);
    setP('--card', p.surface); setP('--card-2', p.surface2); setP('--card-hover', p.surface2);
    setP('--cd', p.surface); setP('--paper', p.surface); setP('--paper2', p.surface2); setP('--cell', p.cell);
    setP('--board', p.bg); setP('--board-2', p.surface);
    setP('--text', p.text); setP('--text-main', p.text); setP('--text-primary', p.text); setP('--text-strong', p.text);
    setP('--tx', p.text); setP('--ink', p.text); setP('--board-text', p.text);
    setP('--text2', p.text2); setP('--tx-2', p.text2); setP('--ink-2', p.text2); setP('--text-secondary', p.text2);
    setP('--text-muted', p.muted); setP('--text3', p.muted); setP('--muted', p.muted); setP('--mu', p.muted);
    setP('--ink-3', p.muted); setP('--board-muted', p.muted);
    setP('--border', p.border); setP('--border-col', p.border); setP('--border-color', p.border);
    setP('--bd', p.border); setP('--line', p.border); setP('--ln', p.border); setP('--edge', p.border); setP('--card-line', p.border);
    setP('--border2', p.border2); setP('--border-strong', p.border2); setP('--bd-strong', p.border2); setP('--bd-2', p.border2);

    setP('--accent', primary); setP('--accent2', primary); setP('--accent3', primary);
    setP('--accent-hover', darker); setP('--accent-soft', soft); setP('--accent-border', soft);
    setP('--accent-ink', onAcc); setP('--accent-fg', onAcc);
    setP('--accent-text', global.__SBM_ACCENT_TEXT_IS_ON ? onAcc : primary);
    setP('--accent-soft-text', primary);
    setP('--on-accent', onAcc); setP('--stamp', primary); setP('--stamp-ink', onAcc); setP('--gold', primary);
    setP('--primary', primary); setP('--primary-d', darker); setP('--primary-soft', soft);
    setP('--primary-border', soft); setP('--on-primary', onAcc);
    setP('--pri', primary); setP('--pri-hover', darker); setP('--pri-soft', soft);
    setP('--pri-tx', onAcc); setP('--pri-ink', primary);
    setP('--ac', primary); setP('--ac-h', darker); setP('--ac-soft', soft); setP('--ac-on', onAcc);
    setP('--pr', primary);

    var fi = getFontItem(cur.font);
    root.setAttribute('data-sbm-font', fi.id);
    setP('--sbm-font-scale', String(fi.scale));
    setP('--font-scale', String(fi.scale));
    setP('--fs-scale', String(fi.scale));
    setP('--ui-scale', String(fi.scale));
    setP('--base-font-size', (16 * fi.scale).toFixed(2) + 'px');
    setP('--base-font', (15 * fi.scale).toFixed(2) + 'px');
    setP('--plan-font-size', (15 * fi.scale).toFixed(2) + 'px');
    setP('--app-font-size', (16 * fi.scale).toFixed(2) + 'px');

    var out = {
      theme: cur.theme, resolved: mode, color: cur.color, colorCustom: cur.colorCustom,
      primary: primary, font: fi.id, fontScale: fi.scale
    };
    if (typeof global.onSBMThemeChange === 'function') {
      try { global.onSBMThemeChange(out); } catch (e) {}
    }
    return out;
    } finally { _applying = false; }
  }


  function broadcast(next) {
    try {
      var msg1 = { type: 'SBM_BRIDGE_UPDATE', payload: next };
      var msg2 = { type: 'sbm-theme-changed', theme: next.theme === 'auto' ? null : next.theme, color: next.color, custom: next.colorCustom, font: next.font };
      if (global.parent && global.parent !== global) {
        try { global.parent.postMessage(msg1, '*'); } catch (e) {}
        try { global.parent.postMessage(msg2, '*'); } catch (e) {}
      }
      var iframes = document.querySelectorAll('iframe');
      for (var i = 0; i < iframes.length; i++) {
        try { iframes[i].contentWindow.postMessage(msg1, '*'); } catch (e) {}
        try { iframes[i].contentWindow.postMessage(msg2, '*'); } catch (e) {}
      }
    } catch (e) {}
  }

  function setTheme(partial) {
    var next = Object.assign(getTheme(), partial || {});
    _lsHookLock = true;
    try {
      if (next.theme === 'auto' || !next.theme) { try { global.localStorage.removeItem(KEYS.theme); } catch (e) {} }
      else safeSet(KEYS.theme, next.theme);
      safeSet(KEYS.color, next.color);
      safeSet(KEYS.colorCustom, next.colorCustom);
      safeSet(KEYS.font, next.font);
    } finally {
      _lsHookLock = false;
    }
    var applied = applyTheme(next);
    broadcast(next);
    return applied;
  }

  /* -------------------- SBM-POOL (Ortak Öğrenci Havuzu) -------------------- */
  function readPoolEnvelope() {
    var raw = safeGet(KEYS.pool, '');
    if (!raw) return { shape: 'object', meta: { version: 1, updatedAt: null }, students: [] };
    try {
      var parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return {
          shape: 'array',
          meta: { version: 1, updatedAt: null },
          students: parsed.map(normalizeStudent).filter(Boolean)
        };
      }
      if (parsed && typeof parsed === 'object') {
        var key = Array.isArray(parsed.students) ? 'students' :
          Array.isArray(parsed.list) ? 'list' :
          Array.isArray(parsed.items) ? 'items' :
          Array.isArray(parsed.data) ? 'data' : 'students';
        var arr = Array.isArray(parsed[key]) ? parsed[key] : [];
        return {
          shape: 'object',
          listKey: key,
          meta: Object.assign({}, parsed, { version: parsed.version || 1 }),
          students: arr.map(normalizeStudent).filter(Boolean)
        };
      }
    } catch (e) {}
    return { shape: 'object', listKey: 'students', meta: { version: 1, updatedAt: null }, students: [] };
  }

  function readPool() {
    return readPoolEnvelope().students;
  }

  function writePool(students) {
    var env = readPoolEnvelope();
    var clean = (students || []).map(function (s) {
      var n = normalizeStudent(s);
      if (!n) return null;
      return {
        id: n.id,
        no: n.no,
        name: n.name,
        adSoyad: n.name,
        className: n.className,
        sinif: n.className,
        gender: n.gender,
        cinsiyet: n.gender,
        notes: n.notes || ''
      };
    }).filter(Boolean);

    var now = new Date().toISOString();
    var payload;
    if (env.shape === 'array') {
      payload = clean;
    } else {
      var listKey = env.listKey || 'students';
      payload = Object.assign({}, env.meta, { version: 1, updatedAt: now });
      payload[listKey] = clean;
    }
    return safeSet(KEYS.pool, JSON.stringify(payload));
  }

  /* -------------------- 4 Yönlü Akıllı Eşleştirme Motoru -------------------- */
  function reconcile(incomingList, localList) {
    var incoming = (incomingList || []).map(normalizeStudent).filter(Boolean);
    var local = (localList || []).map(normalizeStudent).filter(Boolean);

    var matched = [];
    var suspicious = [];
    var added = [];
    var usedLocalIdx = {};

    incoming.forEach(function (inc) {
      var incNo = normNo(inc.no);
      var incCls = normClass(inc.className);
      var bestIdx = -1;
      var bestScore = 0;
      var bestReason = '';
      var bestType = '';

      for (var i = 0; i < local.length; i++) {
        if (usedLocalIdx[i]) continue;
        var loc = local[i];
        var locNo = normNo(loc.no);
        var locCls = normClass(loc.className);
        var sim = similarity(inc.name, loc.name);

        // 1) Aynı okul numarası
        if (incNo && locNo && incNo === locNo) {
          if (sim >= 0.88) {
            bestIdx = i; bestScore = 1.0 + sim;
            bestType = 'matched';
            bestReason = (incCls && locCls && incCls !== locCls)
              ? 'Numara ve ad eşleşti (sınıf güncellenecek)'
              : 'Numara ve ad tam eşleşti';
            if (incCls && locCls && incCls !== locCls) {
              bestType = 'suspicious';
              bestReason = 'Numara ve ad aynı ama sınıf farklı (' + (loc.className || '—') + ' → ' + (inc.className || '—') + ')';
            }
            break;
          } else {
            if (0.95 > bestScore) {
              bestIdx = i; bestScore = 0.95;
              bestType = 'suspicious';
              bestReason = 'Okul no aynı (' + inc.no + '), ad farklı (%' + Math.round(sim * 100) + ' benzer)';
            }
          }
          continue;
        }

        // 2) Ad-soyad tam veya çok yakın
        if (sim >= 0.96) {
          if (!incNo || !locNo) {
            if (!incCls || !locCls || incCls === locCls) {
              if (0.92 > bestScore) {
                bestIdx = i; bestScore = 0.92;
                bestType = 'matched';
                bestReason = 'Ad soyad ve sınıf eşleşti';
              }
            } else if (0.85 > bestScore) {
              bestIdx = i; bestScore = 0.85;
              bestType = 'suspicious';
              bestReason = 'Ad aynı ama sınıf farklı (' + (loc.className || '—') + ' → ' + (inc.className || '—') + ')';
            }
          } else if (0.84 > bestScore) {
            bestIdx = i; bestScore = 0.84;
            bestType = 'suspicious';
            bestReason = 'Ad aynı ama okul no farklı (' + loc.no + ' → ' + inc.no + ')';
          }
        } else if (sim >= 0.76 && (!incCls || !locCls || incCls === locCls)) {
          var s = sim * 0.8;
          if (s > bestScore) {
            bestIdx = i; bestScore = s;
            bestType = 'suspicious';
            bestReason = 'Ad benzer (%' + Math.round(sim * 100) + ') — yazım farkı olabilir';
          }
        }
      }

      if (bestIdx >= 0) {
        usedLocalIdx[bestIdx] = true;
        var item = {
          incoming: inc,
          local: local[bestIdx],
          reason: bestReason,
          similarity: Math.round(similarity(inc.name, local[bestIdx].name) * 100)
        };
        if (bestType === 'matched') matched.push(item);
        else suspicious.push(item);
      } else {
        added.push({ incoming: inc, reason: 'Uygulamada bulunmayan yeni kayıt' });
      }
    });

    var localOnly = [];
    for (var j = 0; j < local.length; j++) {
      if (!usedLocalIdx[j]) {
        localOnly.push({ local: local[j], reason: 'Havuzda bulunamadı (yerelde korunur)' });
      }
    }

    return { matched: matched, suspicious: suspicious, added: added, localOnly: localOnly };
  }

  /* -------------------- Hazır Eşleştirme Modalı (Alt Uygulamalar İçin) -------------------- */
  function ensureModalStyles() {
    if (document.getElementById('sbm-pool-modal-css')) return;
    var css = document.createElement('style');
    css.id = 'sbm-pool-modal-css';
    css.textContent =
      '.sbm-ov{position:fixed;inset:0;background:rgba(15,23,42,.58);backdrop-filter:blur(3px);z-index:99999;display:flex;align-items:center;justify-content:center;padding:16px;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif}' +
      '.sbm-md{background:#fff;color:#0f172a;width:min(820px,100%);max-height:88vh;border-radius:16px;box-shadow:0 24px 60px rgba(0,0,0,.28);display:flex;flex-direction:column;overflow:hidden;border:1px solid #e2e8f0}' +
      '.sbm-hd{padding:16px 20px;border-bottom:1px solid #e2e8f0;display:flex;align-items:center;justify-content:space-between;gap:12px}' +
      '.sbm-hd h3{margin:0;font-size:17px;font-weight:700}' +
      '.sbm-bd{padding:16px 20px;overflow:auto;display:flex;flex-direction:column;gap:14px}' +
      '.sbm-ft{padding:14px 20px;border-top:1px solid #e2e8f0;display:flex;justify-content:flex-end;gap:10px;background:#f8fafc}' +
      '.sbm-kpis{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}' +
      '.sbm-kpi{padding:10px 12px;border-radius:10px;border:1px solid #e2e8f0;background:#f8fafc;text-align:center}' +
      '.sbm-kpi b{display:block;font-size:20px;line-height:1.1}' +
      '.sbm-kpi span{font-size:12px;color:#475569}' +
      '.sbm-sec{border:1px solid #e2e8f0;border-radius:12px;overflow:hidden}' +
      '.sbm-sec-h{padding:9px 12px;font-size:13px;font-weight:700;display:flex;justify-content:space-between;align-items:center;background:#f1f5f9}' +
      '.sbm-row{padding:8px 12px;border-top:1px solid #f1f5f9;display:flex;align-items:center;gap:10px;font-size:13px}' +
      '.sbm-row input[type=checkbox]{width:16px;height:16px;accent-color:var(--sbm-accent,#4f46e5)}' +
      '.sbm-meta{flex:1;min-width:0}.sbm-sub{font-size:12px;color:#64748b}' +
      '.sbm-btn{border:1px solid #cbd5e1;background:#fff;color:#0f172a;padding:8px 14px;border-radius:9px;font-size:13px;font-weight:600;cursor:pointer}' +
      '.sbm-btn-p{background:var(--sbm-accent,#4f46e5);border-color:var(--sbm-accent,#4f46e5);color:#fff}' +
      '.sbm-badge-g{color:#047857}.sbm-badge-w{color:#b45309}.sbm-badge-b{color:#1d4ed8}.sbm-badge-m{color:#475569}' +
      '@media(max-width:600px){.sbm-kpis{grid-template-columns:repeat(2,1fr)}}';
    document.head.appendChild(css);
  }

  function openSyncModal(options) {
    ensureModalStyles();
    var opts = options || {};
    var poolStudents = opts.incomingStudents ? opts.incomingStudents.map(normalizeStudent).filter(Boolean) : readPool();
    var localStudents = (opts.currentStudents || []).map(normalizeStudent).filter(Boolean);
    var res = reconcile(poolStudents, localStudents);

    var overlay = document.createElement('div');
    overlay.className = 'sbm-ov';
    overlay.innerHTML =
      '<div class="sbm-md" role="dialog" aria-modal="true">' +
        '<div class="sbm-hd">' +
          '<h3>' + escHtml(opts.title || 'Ortak Havuzdan Güncelle') + '</h3>' +
          '<button type="button" class="sbm-btn" data-sbm-close>Kapat</button>' +
        '</div>' +
        '<div class="sbm-bd">' +
          '<div class="sbm-kpis">' +
            '<div class="sbm-kpi"><b class="sbm-badge-g">' + res.matched.length + '</b><span>Eşleşti</span></div>' +
            '<div class="sbm-kpi"><b class="sbm-badge-w">' + res.suspicious.length + '</b><span>Şüpheli</span></div>' +
            '<div class="sbm-kpi"><b class="sbm-badge-b">' + res.added.length + '</b><span>Yeni</span></div>' +
            '<div class="sbm-kpi"><b class="sbm-badge-m">' + res.localOnly.length + '</b><span>Yalnızca Yerel</span></div>' +
          '</div>' +
          (poolStudents.length === 0 ? '<div class="sbm-row">Ortak öğrenci havuzu şu an boş. Önce ana uygulamadan (index.html) öğrenci yükleyin.</div>' : '') +
          renderSection('suspicious', 'Şüpheli / Çakışan Kayıtlar (Kontrol Edip Seçin)', res.suspicious, false, function (x) {
            return '<b>' + escHtml(x.local.no || '—') + ' · ' + escHtml(x.local.name) + '</b> → <b class="sbm-badge-w">' + escHtml(x.incoming.no || '—') + ' · ' + escHtml(x.incoming.name) + '</b> (' + escHtml(x.incoming.className || '—') + ')<div class="sbm-sub">' + escHtml(x.reason) + '</div>';
          }) +
          renderSection('added', 'Yeni Öğrenciler (Havuzda Var, Uygulamada Yok)', res.added, true, function (x) {
            return '<b>' + escHtml(x.incoming.no || '—') + ' · ' + escHtml(x.incoming.name) + '</b> (' + escHtml(x.incoming.className || '—') + ')<div class="sbm-sub">' + escHtml(x.reason) + '</div>';
          }) +
          renderSection('matched', 'Otomatik Eşleşenler (Güncellenecek)', res.matched, true, function (x) {
            return '<b>' + escHtml(x.incoming.no || '—') + ' · ' + escHtml(x.incoming.name) + '</b> (' + escHtml(x.incoming.className || '—') + ')<div class="sbm-sub">' + escHtml(x.reason) + '</div>';
          }) +
          renderSection('localOnly', 'Yalnızca Uygulamada Olanlar (İşaretlenirse Silinir)', res.localOnly, false, function (x) {
            return '<b>' + escHtml(x.local.no || '—') + ' · ' + escHtml(x.local.name) + '</b> (' + escHtml(x.local.className || '—') + ')<div class="sbm-sub">Varsayılan olarak korunur</div>';
          }) +
        '</div>' +
        '<div class="sbm-ft">' +
          '<button type="button" class="sbm-btn" data-sbm-close>Vazgeç</button>' +
          '<button type="button" class="sbm-btn sbm-btn-p" data-sbm-apply>Seçili İşlemleri Uygula</button>' +
        '</div>' +
      '</div>';

    function renderSection(key, title, list, defaultChecked, fmt) {
      if (!list.length) return '';
      var rows = list.map(function (item, idx) {
        return '<label class="sbm-row">' +
          '<input type="checkbox" data-grp="' + key + '" data-idx="' + idx + '"' + (defaultChecked ? ' checked' : '') + '>' +
          '<div class="sbm-meta">' + fmt(item) + '</div>' +
        '</label>';
      }).join('');
      return '<div class="sbm-sec"><div class="sbm-sec-h"><span>' + escHtml(title) + '</span><span>' + list.length + '</span></div>' + rows + '</div>';
    }

    function close() {
      if (overlay.parentNode) overlay.parentNode.removeChild(overlay);
    }

    overlay.addEventListener('click', function (e) {
      if (e.target === overlay || e.target.hasAttribute('data-sbm-close')) close();
    });

    overlay.querySelector('[data-sbm-apply]').addEventListener('click', function () {
      var removeIds = {};
      var updates = [];
      var additions = [];

      overlay.querySelectorAll('input[data-grp]').forEach(function (cb) {
        var grp = cb.getAttribute('data-grp');
        var idx = parseInt(cb.getAttribute('data-idx'), 10);
        if (!cb.checked) return;
        if (grp === 'matched') updates.push(res.matched[idx]);
        if (grp === 'suspicious') updates.push(res.suspicious[idx]);
        if (grp === 'added') additions.push(res.added[idx].incoming);
        if (grp === 'localOnly') removeIds[res.localOnly[idx].local.id] = true;
      });

      var updMap = {};
      updates.forEach(function (u) {
        updMap[u.local.id] = Object.assign({}, u.local._raw || {}, u.local, {
          no: u.incoming.no || u.local.no,
          name: u.incoming.name || u.local.name,
          adSoyad: u.incoming.name || u.local.name,
          className: u.incoming.className || u.local.className,
          sinif: u.incoming.className || u.local.className,
          gender: u.incoming.gender || u.local.gender,
          cinsiyet: u.incoming.gender || u.local.gender
        });
      });

      var next = localStudents
        .filter(function (s) { return !removeIds[s.id]; })
        .map(function (s) { return updMap[s.id] || s; })
        .concat(additions);

      if (typeof opts.onApply === 'function') {
        opts.onApply(next, {
          updatedCount: updates.length,
          addedCount: additions.length,
          removedCount: Object.keys(removeIds).length
        });
      }
      close();
    });

    document.body.appendChild(overlay);
  }

  /* -------------------- Dinleyiciler -------------------- */
  global.addEventListener('storage', function (e) {
    if (!e || !e.key) return;
    if (e.key === KEYS.theme || e.key === KEYS.color || e.key === KEYS.colorCustom || e.key === KEYS.font) applyTheme();
    if (e.key === KEYS.pool && typeof global.onSBMPoolChange === 'function') {
      try { global.onSBMPoolChange(readPool()); } catch (err) {}
    }
  });

  global.addEventListener('message', function (e) {
    var data = e.data;
    if (!data || typeof data !== 'object') return;
    if (data.type === 'SBM_BRIDGE_UPDATE') {
      applyTheme(data.payload || undefined);
    } else if (data.type === 'sbm:theme' || data.type === 'sbm-theme-changed') {
      applyTheme({
        theme: data.theme || 'auto',
        color: data.color || safeGet(KEYS.color, 'blue'),
        colorCustom: data.custom || safeGet(KEYS.colorCustom, '#3a6ef5'),
        font: data.font || safeGet(KEYS.font, 'md')
      });
    } else if (data.type === 'SBM_POOL_UPDATE' && typeof global.onSBMPoolChange === 'function') {
      try { global.onSBMPoolChange(readPool()); } catch (err) {}
    }
  });

  // Aynı sekme/pencere içinde doğrudan localStorage'a yazılan tema/renk/font değişikliklerini anında uygula
  try {
    if (global.Storage && global.Storage.prototype && !global.__SBM_LS_HOOKED) {
      global.__SBM_LS_HOOKED = true;
      var _origSet = global.Storage.prototype.setItem;
      var _origRem = global.Storage.prototype.removeItem;
      var _syncTimer = null;
      var _scheduleSync = function () {
        if (_lsHookLock || _applying) return;
        clearTimeout(_syncTimer);
        _syncTimer = setTimeout(function () {
          var cur = getTheme();
          applyTheme(cur);
          broadcast(cur);
        }, 10);
      };
      global.Storage.prototype.setItem = function (k, v) {
        var r = _origSet.apply(this, arguments);
        if (this === global.localStorage && (k === KEYS.theme || k === KEYS.color || k === KEYS.colorCustom || k === KEYS.font)) {
          _scheduleSync();
        }
        return r;
      };
      global.Storage.prototype.removeItem = function (k) {
        var r = _origRem.apply(this, arguments);
        if (this === global.localStorage && (k === KEYS.theme || k === KEYS.color || k === KEYS.colorCustom || k === KEYS.font)) {
          _scheduleSync();
        }
        return r;
      };
    }
  } catch (e) {}

  // Alt uygulamanın kendi tema düğmesi <html data-theme> veya class="dark" değiştirdiğinde anında yakala ve eşitle
  try {
    if (global.MutationObserver && document.documentElement) {
      var _lastObsMode = null;
      var _obsTimer = null;
      var _obs = new global.MutationObserver(function (muts) {
        if (_applying || _lsHookLock) return;
        var root = document.documentElement;
        var detected = null;
        for (var i = 0; i < muts.length; i++) {
          var m = muts[i];
          if (m.attributeName === 'data-theme' || m.attributeName === 'data-mode') {
            var val = (root.getAttribute(m.attributeName) || '').toLowerCase();
            if (val === 'dark' || val === 'light') detected = val;
          } else if (m.attributeName === 'class') {
            detected = root.classList.contains('dark') ? 'dark' : 'light';
          }
        }
        if (!detected) return;
        var curSbm = root.getAttribute('data-sbm-theme');
        if (detected === curSbm && detected === _lastObsMode) return;
        clearTimeout(_obsTimer);
        _obsTimer = setTimeout(function () {
          if (_applying || _lsHookLock) return;
          var nowMode = root.getAttribute('data-sbm-theme');
          if (detected === nowMode) return;
          _lastObsMode = detected;
          setTheme({ theme: detected });
        }, 15);
      });
      _obs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'data-mode', 'class'] });
    }
  } catch (e) {}

  try {
    var mq = global.matchMedia && global.matchMedia('(prefers-color-scheme: dark)');
    if (mq && mq.addEventListener) {
      mq.addEventListener('change', function () { if (!safeGet(KEYS.theme, '')) applyTheme(); });
    }
  } catch (e) {}

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { applyTheme(); });
  } else {
    applyTheme();
  }
  global.addEventListener('load', function () {
    applyTheme();
    setTimeout(applyTheme, 120);
    setTimeout(applyTheme, 400);
  });


  /* === SBM-PC-GUARD-V1: Ebeveyn Kontrolü Doğrudan Erişim Koruması === */
  var PC_KEY = 'sbm_pc_v1';
  var PC_USAGE_KEY = 'sbm_pc_usage_v1';

  function pcToday() {
    var d = new Date();
    var m = String(d.getMonth() + 1).padStart(2, '0');
    var day = String(d.getDate()).padStart(2, '0');
    return d.getFullYear() + '-' + m + '-' + day;
  }

  function pcNorm(s) {
    return String(s || '')
      .trim()
      .toLocaleLowerCase('tr-TR')
      .replace(/ç/g, 'c').replace(/ğ/g, 'g').replace(/ı/g, 'i')
      .replace(/ö/g, 'o').replace(/ş/g, 's').replace(/ü/g, 'u')
      .replace(/\s+/g, ' ');
  }

  function pcHash(str) {
    var s = 'sbm_pc_salt_v1:' + String(str || '');
    var h1 = 0x811c9dc5, h2 = 0x9e3779b9;
    for (var i = 0; i < s.length; i++) {
      var c = s.charCodeAt(i);
      h1 ^= c;
      h1 = Math.imul(h1, 0x01000193);
      h2 ^= c + (i << 1);
      h2 = Math.imul(h2, 0x85ebca6b);
    }
    return ((h1 >>> 0).toString(16).padStart(8, '0')) + ((h2 >>> 0).toString(16).padStart(8, '0'));
  }

  function pcRead() {
    try {
      var raw = localStorage.getItem(PC_KEY);
      if (!raw) return null;
      var p = JSON.parse(raw);
      return (p && typeof p === 'object') ? p : null;
    } catch (e) { return null; }
  }

  function pcWrite(obj) {
    try { localStorage.setItem(PC_KEY, JSON.stringify(obj)); } catch (e) {}
  }

  function pcReadUsage() {
    var today = pcToday();
    try {
      var raw = localStorage.getItem(PC_USAGE_KEY);
      if (raw) {
        var u = JSON.parse(raw);
        if (u && u.date === today && typeof u.seconds === 'number') return u;
      }
    } catch (e) {}
    return { date: today, seconds: 0 };
  }

  function pcWriteUsage(u) {
    try { localStorage.setItem(PC_USAGE_KEY, JSON.stringify(u)); } catch (e) {}
  }

  function pcCurFile() {
    try {
      var p = (global.location.pathname || '').split('/').pop() || '';
      return decodeURIComponent(p).toLowerCase();
    } catch (e) { return ''; }
  }

  function pcIsTempUnlocked(pc, file) {
    if (!pc || !pc.unlockedUntil || !file) return false;
    var map = pc.unlockedUntil;
    var until = map[file] || 0;
    return until > Date.now();
  }

  function pcGrantTemp(file, mins) {
    var pc = pcRead();
    if (!pc) return;
    if (!pc.unlockedUntil || typeof pc.unlockedUntil !== 'object') pc.unlockedUntil = {};
    pc.unlockedUntil[file] = Date.now() + (mins * 60000);
    pcWrite(pc);
  }

  function pcShouldBlock(pc, file) {
    if (!pc || !pc.enabled || !file || file === 'index.html') return null;
    if (pcIsTempUnlocked(pc, file)) return null;
    var lockedUrls = Array.isArray(pc.lockedUrls) ? pc.lockedUrls : [];
    var gameUrls = Array.isArray(pc.gameUrls) ? pc.gameUrls : [];
    if (lockedUrls.indexOf(file) !== -1) return 'locked';
    if (pc.childMode && gameUrls.indexOf(file) === -1) return 'child';
    return null;
  }

  function pcInjectStyle() {
    if (document.getElementById('sbmPcGuardStyle')) return;
    var st = document.createElement('style');
    st.id = 'sbmPcGuardStyle';
    st.textContent = ''
      + '#sbmPcGuard{position:fixed;inset:0;z-index:2147483640;display:flex;align-items:center;justify-content:center;padding:18px;background:rgba(15,23,42,.88);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;box-sizing:border-box;}'
      + '#sbmPcGuard *{box-sizing:border-box;}'
      + '#sbmPcGuard .pcg-card{width:100%;max-width:360px;background:#ffffff;color:#0f172a;border-radius:20px;padding:24px 20px;box-shadow:0 24px 60px rgba(0,0,0,.4);text-align:center;}'
      + 'html[data-theme="dark"] #sbmPcGuard .pcg-card{background:#111827;color:#f1f5f9;border:1px solid #334155;}'
      + '#sbmPcGuard .pcg-ico{font-size:44px;line-height:1;margin-bottom:10px;}'
      + '#sbmPcGuard .pcg-title{font-size:20px;font-weight:800;margin:0 0 6px;}'
      + '#sbmPcGuard .pcg-sub{font-size:15px;color:#475569;margin:0 0 16px;line-height:1.45;}'
      + 'html[data-theme="dark"] #sbmPcGuard .pcg-sub{color:#94a3b8;}'
      + '#sbmPcGuard .pcg-in{width:100%;height:48px;border:2px solid #cbd5e1;border-radius:12px;padding:0 14px;font-size:16px !important;text-align:center;letter-spacing:4px;font-weight:700;background:#f8fafc;color:#0f172a;outline:none;margin-bottom:10px;}'
      + 'html[data-theme="dark"] #sbmPcGuard .pcg-in{background:#1e293b;border-color:#475569;color:#f1f5f9;}'
      + '#sbmPcGuard .pcg-in-txt{letter-spacing:0;font-weight:600;text-align:left;}'
      + '#sbmPcGuard .pcg-err{min-height:20px;font-size:14px;color:#dc2626;font-weight:600;margin-bottom:8px;}'
      + '#sbmPcGuard .pcg-btn{width:100%;height:46px;border:none;border-radius:12px;font-size:16px;font-weight:700;cursor:pointer;margin-bottom:8px;}'
      + '#sbmPcGuard .pcg-primary{background:#2563eb;color:#fff;}'
      + '#sbmPcGuard .pcg-sec{background:#e2e8f0;color:#0f172a;}'
      + 'html[data-theme="dark"] #sbmPcGuard .pcg-sec{background:#1e293b;color:#f1f5f9;}'
      + '#sbmPcGuard .pcg-link{background:none;border:none;color:#2563eb;font-size:14px;font-weight:600;cursor:pointer;padding:6px 4px;text-decoration:underline;}'
      + 'html[data-theme="dark"] #sbmPcGuard .pcg-link{color:#60a5fa;}';
    (document.head || document.documentElement).appendChild(st);
  }

  function pcShowGuard(reason, file) {
    if (document.getElementById('sbmPcGuard')) return;
    pcInjectStyle();
    var ov = document.createElement('div');
    ov.id = 'sbmPcGuard';
    var isTime = (reason === 'time');
    var title = isTime ? 'Günlük Süre Doldu' : (reason === 'child' ? 'Çocuk Modu Aktif' : 'Uygulama Kilitli');
    var sub = isTime
      ? 'Bugünkü oyun süren doldu. Devam etmek için ebeveyn PIN kodunu girin.'
      : (reason === 'child'
        ? 'Çocuk Modu açık olduğu için bu araç ebeveyn PIN kodu gerektirir.'
        : 'Bu oyun ebeveyn kontrolü ile kilitlenmiştir.');
    var ico = isTime ? '⏱️' : '🔒';

    function renderPin() {
      ov.innerHTML = ''
        + '<div class="pcg-card">'
        + '<div class="pcg-ico">' + ico + '</div>'
        + '<h2 class="pcg-title">' + title + '</h2>'
        + '<p class="pcg-sub">' + sub + '</p>'
        + '<input id="pcgPinIn" class="pcg-in" type="password" inputmode="numeric" maxlength="4" placeholder="••••" autocomplete="off">'
        + '<div id="pcgErr" class="pcg-err"></div>'
        + '<button id="pcgUnlockBtn" class="pcg-btn pcg-primary" type="button">' + (isTime ? '+15 dk Süre Ekle' : 'Kilidi Aç (15 dk)') + '</button>'
        + '<button id="pcgHomeBtn" class="pcg-btn pcg-sec" type="button">Ana Sayfaya Dön</button>'
        + '<button id="pcgForgotBtn" class="pcg-link" type="button">PIN\'imi Unuttum</button>'
        + '</div>';
      var inp = ov.querySelector('#pcgPinIn');
      var err = ov.querySelector('#pcgErr');
      function tryUnlock() {
        var pc = pcRead();
        if (!pc) { ov.remove(); return; }
        var val = (inp.value || '').trim();
        if (val.length !== 4 || pcHash(val) !== pc.pinHash) {
          err.textContent = 'PIN hatalı. Tekrar deneyin.';
          inp.value = '';
          inp.focus();
          return;
        }
        if (isTime) {
          var u = pcReadUsage();
          u.seconds = Math.max(0, u.seconds - 15 * 60);
          pcWriteUsage(u);
          ov.remove();
        } else {
          pcGrantTemp(file, 15);
          ov.remove();
        }
      }
      ov.querySelector('#pcgUnlockBtn').addEventListener('click', tryUnlock);
      inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') tryUnlock(); });
      ov.querySelector('#pcgHomeBtn').addEventListener('click', function () {
        global.location.href = './index.html';
      });
      ov.querySelector('#pcgForgotBtn').addEventListener('click', renderRecover);
      setTimeout(function () { try { inp.focus(); } catch (e) {} }, 60);
    }

    function renderRecover() {
      var pc = pcRead() || {};
      var q = pc.recoveryQ || 'Kurtarma sorusu tanımlı değil';
      ov.innerHTML = ''
        + '<div class="pcg-card">'
        + '<div class="pcg-ico">🔑</div>'
        + '<h2 class="pcg-title">PIN Kurtarma</h2>'
        + '<p class="pcg-sub">Kurtarma sorusunu cevaplayın veya 6 karakterli kurtarma kodunu girin. Verileriniz silinmez.<br><b>' + q.replace(/</g, '&lt;') + '</b></p>'
        + '<input id="pcgRecIn" class="pcg-in pcg-in-txt" type="text" placeholder="Cevap veya kurtarma kodu" autocomplete="off">'
        + '<input id="pcgNewPin" class="pcg-in" type="password" inputmode="numeric" maxlength="4" placeholder="Yeni 4 haneli PIN" autocomplete="off">'
        + '<div id="pcgErr" class="pcg-err"></div>'
        + '<button id="pcgResetBtn" class="pcg-btn pcg-primary" type="button">PIN\'i Yenile</button>'
        + '<button id="pcgBackBtn" class="pcg-btn pcg-sec" type="button">Geri Dön</button>'
        + '</div>';
      var recIn = ov.querySelector('#pcgRecIn');
      var newPin = ov.querySelector('#pcgNewPin');
      var err = ov.querySelector('#pcgErr');
      ov.querySelector('#pcgResetBtn').addEventListener('click', function () {
        var cur = pcRead();
        if (!cur) { ov.remove(); return; }
        var ans = (recIn.value || '').trim();
        var okQ = cur.recoveryHash && pcHash('q:' + pcNorm(ans)) === cur.recoveryHash;
        var okC = cur.recoveryCodeHash && pcHash('c:' + ans.toUpperCase().replace(/\s+/g, '')) === cur.recoveryCodeHash;
        if (!okQ && !okC) {
          err.textContent = 'Cevap veya kurtarma kodu eşleşmedi.';
          return;
        }
        var np = (newPin.value || '').trim();
        if (!/^\d{4}$/.test(np)) {
          err.textContent = 'Yeni PIN 4 rakamdan oluşmalıdır.';
          return;
        }
        cur.pinHash = pcHash(np);
        pcWrite(cur);
        if (isTime) {
          var u = pcReadUsage();
          u.seconds = Math.max(0, u.seconds - 15 * 60);
          pcWriteUsage(u);
        } else {
          pcGrantTemp(file, 15);
        }
        ov.remove();
      });
      ov.querySelector('#pcgBackBtn').addEventListener('click', renderPin);
    }

    // SBM-PC-KEYGUARD: Kilit ekranı açıkken oyun tuşlarını (Enter/Space/Ok) alttaki oyuna sızdırma
    ['keydown','keyup','keypress'].forEach(function (ev) {
      ov.addEventListener(ev, function (e) { e.stopPropagation(); });
    });
    renderPin();
    (document.body || document.documentElement).appendChild(ov);
  }

  function pcBootGuard() {
    // Ana uygulama iframe içindeyken kontrolü index.html yürütür.
    var isTop = true;
    try { isTop = (global.self === global.top); } catch (e) { isTop = false; }
    if (!isTop) return;
    var file = pcCurFile();
    if (!file || file === 'index.html') return;
    var pc = pcRead();
    if (!pc || !pc.enabled) return;
    var reason = pcShouldBlock(pc, file);
    if (reason) {
      pcShowGuard(reason, file);
      return;
    }
    var gameUrls = Array.isArray(pc.gameUrls) ? pc.gameUrls : [];
    if (pc.dailyLimitMin > 0 && gameUrls.indexOf(file) !== -1) {
      var u0 = pcReadUsage();
      if (u0.seconds >= pc.dailyLimitMin * 60) {
        pcShowGuard('time', file);
      }
      setInterval(function () {
        if (document.hidden) return;
        var cur = pcRead();
        if (!cur || !cur.enabled || !(cur.dailyLimitMin > 0)) return;
        if (document.getElementById('sbmPcGuard')) return;
        var u = pcReadUsage();
        u.seconds += 5;
        pcWriteUsage(u);
        if (u.seconds >= cur.dailyLimitMin * 60) {
          pcShowGuard('time', file);
        }
      }, 5000);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', pcBootGuard);
  } else {
    pcBootGuard();
  }
  /* === /SBM-PC-GUARD-V1 === */


  /* === SBM-MAIL-HELPER-V1: Evrensel E-posta / İletişim Çözücüsü === */
  function sbmParseMailto(url) {
    var out = { to: '', subject: '', body: '', raw: String(url || '') };
    var s = out.raw.replace(/^mailto:/i, '');
    var qIdx = s.indexOf('?');
    var addr = qIdx === -1 ? s : s.slice(0, qIdx);
    var qs = qIdx === -1 ? '' : s.slice(qIdx + 1);
    try { out.to = decodeURIComponent(addr).trim(); } catch (e) { out.to = addr.trim(); }
    if (qs) {
      qs.split('&').forEach(function (pair) {
        var eq = pair.indexOf('=');
        if (eq === -1) return;
        var k = pair.slice(0, eq).toLowerCase();
        var v = pair.slice(eq + 1);
        try { v = decodeURIComponent(v.replace(/\+/g, ' ')); } catch (e) {}
        if (k === 'subject') out.subject = v;
        else if (k === 'body') out.body = v;
      });
    }
    return out;
  }

  function sbmCopyText(text) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        return navigator.clipboard.writeText(text).then(function () { return true; }).catch(function () {
          return sbmFallbackCopy(text);
        });
      }
    } catch (e) {}
    return Promise.resolve(sbmFallbackCopy(text));
  }

  function sbmFallbackCopy(text) {
    try {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      ta.style.left = '-9999px';
      document.body.appendChild(ta);
      ta.select();
      var ok = document.execCommand('copy');
      ta.remove();
      return !!ok;
    } catch (e) { return false; }
  }

  function sbmOpenMail(url) {
    if (!url || !/^mailto:/i.test(url)) return;
    var info = sbmParseMailto(url);
    var prev = document.getElementById('sbmMailOv');
    if (prev) prev.remove();

    if (!document.getElementById('sbmMailStyle')) {
      var st = document.createElement('style');
      st.id = 'sbmMailStyle';
      st.textContent = ''
        + '#sbmMailOv{position:fixed;inset:0;z-index:2147483645;display:flex;align-items:center;justify-content:center;padding:16px;background:rgba(15,23,42,.68);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;overscroll-behavior:contain;touch-action:none;}'
        + '#sbmMailOv *{box-sizing:border-box;}'
        + '#sbmMailOv .sm-card{width:100%;max-width:390px;background:#ffffff;color:#0f172a;border-radius:18px;padding:20px 18px;box-shadow:0 24px 60px rgba(0,0,0,.38);border:1px solid #e2e8f0;}'
        + 'html[data-theme="dark"] #sbmMailOv .sm-card{background:#111827;color:#f1f5f9;border-color:#334155;}'
        + '#sbmMailOv .sm-hd{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:10px;}'
        + '#sbmMailOv .sm-hd h3{margin:0;font-size:18px;font-weight:800;}'
        + '#sbmMailOv .sm-x{width:34px;height:34px;border-radius:10px;border:1px solid #cbd5e1;background:transparent;color:inherit;font-size:16px;cursor:pointer;}'
        + 'html[data-theme="dark"] #sbmMailOv .sm-x{border-color:#475569;}'
        + '#sbmMailOv .sm-info{background:#f1f5f9;border-radius:12px;padding:10px 12px;margin-bottom:12px;font-size:14px;line-height:1.45;word-break:break-word;}'
        + 'html[data-theme="dark"] #sbmMailOv .sm-info{background:#1e293b;}'
        + '#sbmMailOv .sm-lbl{font-size:11.5px;font-weight:800;text-transform:uppercase;letter-spacing:.04em;color:#64748b;}'
        + 'html[data-theme="dark"] #sbmMailOv .sm-lbl{color:#94a3b8;}'
        + '#sbmMailOv .sm-addr{font-size:15.5px;font-weight:800;margin-top:2px;user-select:all;-webkit-user-select:all;}'
        + '#sbmMailOv .sm-btn{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;min-height:46px;border-radius:12px;border:none;font-size:15px;font-weight:800;cursor:pointer;text-decoration:none;margin-bottom:8px;font-family:inherit;}'
        + '#sbmMailOv .sm-pri{background:#2563eb;color:#fff;}'
        + '#sbmMailOv .sm-gm{background:#ea4335;color:#fff;}'
        + '#sbmMailOv .sm-sec{background:#e2e8f0;color:#0f172a;}'
        + 'html[data-theme="dark"] #sbmMailOv .sm-sec{background:#1e293b;color:#f1f5f9;}'
        + '#sbmMailOv .sm-ok{min-height:18px;font-size:13px;font-weight:700;color:#059669;text-align:center;margin-top:2px;}'
        + 'html[data-theme="dark"] #sbmMailOv .sm-ok{color:#34d399;}';
      (document.head || document.documentElement).appendChild(st);
    }

    var gmailUrl = 'https://mail.google.com/mail/?view=cm&fs=1'
      + (info.to ? '&to=' + encodeURIComponent(info.to) : '')
      + (info.subject ? '&su=' + encodeURIComponent(info.subject) : '')
      + (info.body ? '&body=' + encodeURIComponent(info.body) : '');

    var esc = function (s) { return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); };

    var ov = document.createElement('div');
    ov.id = 'sbmMailOv';
    ov.innerHTML = ''
      + '<div class="sm-card" role="dialog" aria-modal="true" aria-label="E-posta ile iletişim">'
      + '<div class="sm-hd"><h3>✉️ E-posta ile İletişim</h3><button type="button" class="sm-x" aria-label="Kapat">✕</button></div>'
      + '<div class="sm-info">'
      + '<div class="sm-lbl">Alıcı</div>'
      + '<div class="sm-addr">' + esc(info.to || 'sebasmobil@proton.me') + '</div>'
      + (info.subject ? '<div class="sm-lbl" style="margin-top:6px;">Konu</div><div style="font-weight:600;margin-top:2px;">' + esc(info.subject) + '</div>' : '')
      + '</div>'
      + '<a class="sm-btn sm-pri" href="' + esc(info.raw) + '" target="_top" rel="noopener">📱 E-posta Uygulamasını Aç</a>'
      + '<a class="sm-btn sm-gm" href="' + esc(gmailUrl) + '" target="_blank" rel="noopener">🌐 Gmail Web\'de Yaz</a>'
      + '<button type="button" class="sm-btn sm-sec" id="smCopyBtn">📋 Adresi Kopyala</button>'
      + '<div class="sm-ok" id="smCopyMsg"></div>'
      + '</div>';

    function close() { ov.remove(); }
    ov.addEventListener('click', function (e) { if (e.target === ov) close(); });
    ov.querySelector('.sm-x').addEventListener('click', close);
    ov.querySelector('#smCopyBtn').addEventListener('click', function () {
      sbmCopyText(info.to || 'sebasmobil@proton.me').then(function (ok) {
        var msg = ov.querySelector('#smCopyMsg');
        if (msg) msg.textContent = ok ? '✅ E-posta adresi kopyalandı!' : 'Kopyalanamadı, yukarıdaki adrese uzun basın.';
      });
    });
    (document.body || document.documentElement).appendChild(ov);
  }

  // Tüm uygulamalardaki <a href="mailto:..."> tıklamalarını yakala (modal içindekiler hariç!)
  document.addEventListener('click', function (e) {
    var a = e.target && e.target.closest ? e.target.closest('a[href^="mailto:"], a[href^="MAILTO:"]') : null;
    if (!a) return;
    if (a.closest && a.closest('#sbmMailOv')) return; // Modalın kendi gerçek _top linki doğrudan çalışsın
    e.preventDefault();
    e.stopPropagation();
    sbmOpenMail(a.getAttribute('href'));
  }, true);
  /* === /SBM-MAIL-HELPER-V1 === */

  /* === SBM-SCROLLBAR-FIX-V1 === */
  (function () {
    if (document.getElementById('sbmScrollFixCss')) return;
    var st = document.createElement('style');
    st.id = 'sbmScrollFixCss';
    st.textContent =
      'html,body{overscroll-behavior:none!important;}' +
      'html,body,*{scrollbar-width:none!important;-ms-overflow-style:none!important;}' +
      'html::-webkit-scrollbar,body::-webkit-scrollbar,*::-webkit-scrollbar{width:0!important;height:0!important;display:none!important;background:transparent!important;}';
    (document.head || document.documentElement).appendChild(st);
  })();
  /* === /SBM-SCROLLBAR-FIX-V1 === */

  /* === SBM-AUDIO-UNLOCK-V1 === */
  (function () {
    if (global.__sbmAudioUnlockInstalled) return;
    global.__sbmAudioUnlockInstalled = true;
    var ctxList = [];
    function track(ctx) {
      if (ctx && ctxList.indexOf(ctx) === -1) ctxList.push(ctx);
      return ctx;
    }
    ['AudioContext', 'webkitAudioContext'].forEach(function (name) {
      var Orig = global[name];
      if (!Orig || Orig.__sbmWrapped) return;
      function Wrapped() {
        var args = Array.prototype.slice.call(arguments);
        var inst = args.length ? new (Function.prototype.bind.apply(Orig, [null].concat(args)))() : new Orig();
        return track(inst);
      }
      Wrapped.prototype = Orig.prototype;
      try { Object.setPrototypeOf(Wrapped, Orig); } catch (e) {}
      Wrapped.__sbmWrapped = true;
      global[name] = Wrapped;
    });
    function resumeAll() {
      for (var i = ctxList.length - 1; i >= 0; i--) {
        var c = ctxList[i];
        if (!c || c.state === 'closed') { ctxList.splice(i, 1); continue; }
        if (c.state === 'suspended' || c.state === 'interrupted') {
          try {
            var p = c.resume();
            if (p && p.catch) p.catch(function () {});
          } catch (e) {}
        }
      }
    }
    document.addEventListener('visibilitychange', function () {
      if (!document.hidden) resumeAll();
    });
    ['pageshow', 'focus', 'pointerdown', 'touchstart', 'click'].forEach(function (ev) {
      global.addEventListener(ev, resumeAll, { passive: true, capture: true });
    });
  })();
  /* === /SBM-AUDIO-UNLOCK-V1 === */

  /* === SBM-UI-GUARD-V1 === */
  (function () {
    if (global.__sbmUiGuard) return;
    global.__sbmUiGuard = true;
    function isEditable(el) {
      if (!el || !el.tagName) return false;
      var t = el.tagName.toLowerCase();
      return t === 'input' || t === 'textarea' || t === 'select' || !!el.isContentEditable;
    }
    document.addEventListener('contextmenu', function (e) {
      if (isEditable(e.target)) return;
      e.preventDefault();
    });
    document.addEventListener('keydown', function (e) {
      var k = (e.key || '').toLowerCase();
      var mod = e.ctrlKey || e.metaKey;
      var dev = (e.key === 'F12' || e.keyCode === 123) ||
                (mod && e.shiftKey && (k === 'i' || k === 'j' || k === 'c')) ||
                (e.metaKey && e.altKey && (k === 'i' || k === 'j' || k === 'c')) ||
                (mod && (k === 'u' || k === 's'));
      if (dev) {
        e.preventDefault();
        e.stopPropagation();
      }
    }, true);
  })();
  /* === /SBM-UI-GUARD-V1 === */

  global.SBMBridge = {
    KEYS: KEYS, PALETTE: PALETTE, ACCENTS: ACCENTS, FONT_SCALES: FONT_SCALES,
    applyTheme: applyTheme, getTheme: getTheme, setTheme: setTheme, getFontItem: getFontItem,
    pcHash: pcHash, pcNorm: pcNorm, pcRead: pcRead, pcWrite: pcWrite, pcReadUsage: pcReadUsage, pcWriteUsage: pcWriteUsage,
    openMail: sbmOpenMail
  };
  global.SBMPoolBridge = {
    KEYS: KEYS, trNorm: trNorm, similarity: similarity, normalizeStudent: normalizeStudent,
    readPool: readPool, writePool: writePool, reconcile: reconcile, openSyncModal: openSyncModal
  };
})(window);
