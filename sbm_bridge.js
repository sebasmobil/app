/*!
 * sbm-bridge.js — Ortak Tema Köprüsü (SBM-BRIDGE v1) & Ortak Öğrenci Havuzu (SBM-POOL v1)
 * Tüm uygulamalarla index.html aynı klasörde (ör. https://sebasmobil.github.io/app/) çalışır.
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

  var ACCENTS = {
    indigo:  { p: '#4f46e5', d: '#4338ca', l: '#eef2ff' },
    blue:    { p: '#2563eb', d: '#1d4ed8', l: '#eff6ff' },
    teal:    { p: '#0d9488', d: '#0f766e', l: '#f0fdfa' },
    emerald: { p: '#059669', d: '#047857', l: '#ecfdf5' },
    crimson: { p: '#e11d48', d: '#be123c', l: '#fff1f2' },
    amber:   { p: '#d97706', d: '#b45309', l: '#fffbeb' },
    violet:  { p: '#7c3aed', d: '#6d28d9', l: '#f5f3ff' },
    slate:   { p: '#475569', d: '#334155', l: '#f1f5f9' }
  };

  /* -------------------- Yardımcı Fonksiyonlar -------------------- */
  function safeGet(k, fallback) {
    try {
      var v = global.localStorage.getItem(k);
      return v === null ? fallback : v;
    } catch (e) {
      return fallback;
    }
  }

  function safeSet(k, v) {
    try {
      global.localStorage.setItem(k, v);
      return true;
    } catch (e) {
      return false;
    }
  }

  function trNorm(str) {
    if (str == null) return '';
    return String(str)
      .replace(/İ/g, 'i')
      .replace(/I/g, 'i')
      .replace(/ı/g, 'i')
      .replace(/Ş/g, 's').replace(/ş/g, 's')
      .replace(/Ğ/g, 'g').replace(/ğ/g, 'g')
      .replace(/Ü/g, 'u').replace(/ü/g, 'u')
      .replace(/Ö/g, 'o').replace(/ö/g, 'o')
      .replace(/Ç/g, 'c').replace(/ç/g, 'c')
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function normClass(str) {
    return trNorm(str).replace(/\s+/g, '').toUpperCase();
  }

  function normNo(val) {
    if (val == null) return '';
    return String(val).trim().replace(/^0+(?=\d)/, '');
  }

  function levenshtein(a, b) {
    if (a === b) return 0;
    if (!a.length) return b.length;
    if (!b.length) return a.length;
    var matrix = [];
    var i, j;
    for (i = 0; i <= b.length; i++) matrix[i] = [i];
    for (j = 0; j <= a.length; j++) matrix[0][j] = j;
    for (i = 1; i <= b.length; i++) {
      for (j = 1; j <= a.length; j++) {
        if (b.charAt(i - 1) === a.charAt(j - 1)) {
          matrix[i][j] = matrix[i - 1][j - 1];
        } else {
          matrix[i][j] = Math.min(
            matrix[i - 1][j - 1] + 1,
            matrix[i][j - 1] + 1,
            matrix[i - 1][j] + 1
          );
        }
      }
    }
    return matrix[b.length][a.length];
  }

  function similarity(a, b) {
    var na = trNorm(a);
    var nb = trNorm(b);
    if (!na && !nb) return 1;
    if (!na || !nb) return 0;
    if (na === nb) return 1;
    // Kelime sırası ters girildiyse (Soyad Ad <-> Ad Soyad) kontrol et
    var sa = na.split(' ').sort().join(' ');
    var sb = nb.split(' ').sort().join(' ');
    if (sa === sb) return 0.96;
    var maxLen = Math.max(na.length, nb.length);
    var simRaw = (maxLen - levenshtein(na, nb)) / maxLen;
    var simSorted = (maxLen - levenshtein(sa, sb)) / maxLen;
    return Math.max(simRaw, simSorted);
  }

  function escHtml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function genId() {
    return 'st_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 7);
  }

  function normalizeStudent(raw) {
    if (!raw || typeof raw !== 'object') return null;
    var no = raw.no != null ? raw.no :
      raw.numara != null ? raw.numara :
      raw.okulNo != null ? raw.okulNo :
      raw.number != null ? raw.number : '';
    var full = raw.adSoyad != null ? raw.adSoyad :
      raw.fullName != null ? raw.fullName :
      raw.name != null ? raw.name :
      raw.isim != null ? raw.isim : '';
    if (!full && (raw.ad || raw.soyad || raw.firstName || raw.lastName)) {
      full = [raw.ad || raw.firstName || '', raw.soyad || raw.lastName || ''].join(' ').trim();
    }
    var sinif = raw.sinif != null ? raw.sinif :
      raw.className != null ? raw.className :
      raw.class != null ? raw.class :
      raw.sube != null ? raw.sube :
      raw.grup != null ? raw.grup : '';
    var cinsiyet = raw.cinsiyet != null ? raw.cinsiyet :
      raw.gender != null ? raw.gender : '';

    var cleanedName = String(full || '').replace(/\s+/g, ' ').trim();
    var cleanedNo = String(no || '').trim();
    if (!cleanedName && !cleanedNo) return null;

    return {
      id: raw.id || genId(),
      no: cleanedNo,
      name: cleanedName,
      className: String(sinif || '').trim().toUpperCase(),
      gender: String(cinsiyet || '').trim().toUpperCase().slice(0, 1),
      notes: raw.notes || raw.not || '',
      _raw: raw
    };
  }

  /* -------------------- SBM-BRIDGE (Tema Köprüsü) -------------------- */
  function resolveThemeMode(mode) {
    if (mode === 'dark' || mode === 'light') return mode;
    try {
      return global.matchMedia && global.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    } catch (e) {
      return 'light';
    }
  }

  function hexToDarker(hex, amt) {
    var c = String(hex || '#4f46e5').replace('#', '');
    if (c.length === 3) c = c[0]+c[0]+c[1]+c[1]+c[2]+c[2];
    var num = parseInt(c, 16);
    if (isNaN(num)) return '#4338ca';
    var r = Math.max(0, ((num >> 16) & 255) - amt);
    var g = Math.max(0, ((num >> 8) & 255) - amt);
    var b = Math.max(0, (num & 255) - amt);
    return '#' + [r, g, b].map(function (x) { return x.toString(16).padStart(2, '0'); }).join('');
  }

  function getTheme() {
    return {
      theme: safeGet(KEYS.theme, 'auto'),
      color: safeGet(KEYS.color, 'indigo'),
      colorCustom: safeGet(KEYS.colorCustom, '#4f46e5'),
      font: safeGet(KEYS.font, 'md')
    };
  }

  function applyTheme(cfg) {
    var cur = cfg || getTheme();
    var mode = resolveThemeMode(cur.theme);
    var root = document.documentElement;
    root.setAttribute('data-sbm-theme', mode);
    root.setAttribute('data-theme', mode);

    var acc = ACCENTS[cur.color] || ACCENTS.indigo;
    var primary = cur.color === 'custom' && /^#[0-9a-f]{3,6}$/i.test(cur.colorCustom)
      ? cur.colorCustom
      : acc.p;
    var dark = cur.color === 'custom' ? hexToDarker(primary, 24) : acc.d;

    root.style.setProperty('--sbm-accent', primary);
    root.style.setProperty('--sbm-accent-dark', dark);
    root.style.setProperty('--sbm-accent-soft', acc.l);

    var scale = cur.font === 'sm' ? '0.92' : cur.font === 'lg' ? '1.08' : '1';
    root.style.setProperty('--sbm-font-scale', scale);

    if (typeof global.onSBMThemeChange === 'function') {
      try { global.onSBMThemeChange({ theme: cur.theme, resolved: mode, color: cur.color, primary: primary, font: cur.font }); } catch (e) {}
    }
    return { theme: cur.theme, resolved: mode, color: cur.color, primary: primary, font: cur.font };
  }

  function setTheme(partial) {
    var next = Object.assign(getTheme(), partial || {});
    safeSet(KEYS.theme, next.theme);
    safeSet(KEYS.color, next.color);
    safeSet(KEYS.colorCustom, next.colorCustom);
    safeSet(KEYS.font, next.font);
    return applyTheme(next);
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
    if (e.key === KEYS.theme || e.key === KEYS.color || e.key === KEYS.colorCustom || e.key === KEYS.font) {
      applyTheme();
    }
    if (e.key === KEYS.pool && typeof global.onSBMPoolChange === 'function') {
      try { global.onSBMPoolChange(readPool()); } catch (err) {}
    }
  });

  global.addEventListener('message', function (e) {
    if (e.origin && global.location && e.origin !== global.location.origin && global.location.origin !== 'null') return;
    var data = e.data;
    if (!data || typeof data !== 'object') return;
    if (data.type === 'SBM_BRIDGE_UPDATE') {
      applyTheme(data.payload || undefined);
    } else if (data.type === 'SBM_POOL_UPDATE' && typeof global.onSBMPoolChange === 'function') {
      try { global.onSBMPoolChange(readPool()); } catch (err) {}
    }
  });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { applyTheme(); });
  } else {
    applyTheme();
  }

  global.SBMBridge = {
    KEYS: KEYS,
    applyTheme: applyTheme,
    getTheme: getTheme,
    setTheme: setTheme
  };

  global.SBMPoolBridge = {
    KEYS: KEYS,
    trNorm: trNorm,
    similarity: similarity,
    normalizeStudent: normalizeStudent,
    readPool: readPool,
    writePool: writePool,
    reconcile: reconcile,
    openSyncModal: openSyncModal
  };
})(window);