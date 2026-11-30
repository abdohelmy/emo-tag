/* main.js — interactions for the EMO-TAG project page. No dependencies. */
(function () {
  'use strict';

  // legacy single-page anchors (index.html#results, #exp=...) -> the page that now holds that section
  (function () {
    var page = document.body.getAttribute('data-page'), h = location.hash;
    if (page !== 'index' || !h) return;
    var map = { '#method': 'method.html#method', '#data': 'method.html#data', '#results': 'results.html', '#experiments': 'experiments.html' };
    if (map[h]) location.replace(map[h]);
    else if (/^#exp=/.test(h)) location.replace('experiments.html' + h);
  })();

  var P = window.PAPER || {};
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = function (s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };
  var el = function (tag, cls, html) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (html != null) n.innerHTML = html;
    return n;
  };

  /* ---------------- toast ---------------- */
  var toastTimer;
  function toast(msg) {
    var t = $('#toast');
    t.textContent = msg;
    t.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove('is-on'); }, 1800);
  }
  function copyText(text, okMsg) {
    var done = function () { toast(okMsg || 'Copied'); };
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(done, fallback);
    } else { fallback(); }
    function fallback() {
      var ta = el('textarea');
      ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); done(); } catch (e) { toast('Copy failed — select the text manually'); }
      document.body.removeChild(ta);
    }
  }

  /* ---------------- theme ---------------- */
  $('#themeToggle').addEventListener('click', function () {
    var root = document.documentElement;
    var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    root.setAttribute('data-theme', next);
    try { localStorage.setItem('theme', next); } catch (e) {}
  });

  /* ---------------- nav: mobile toggle, progress, scrollspy ---------------- */
  var navToggle = $('#navToggle'), navLinks = $('#navLinks');
  function closeNav() { navLinks.classList.remove('is-open'); navToggle.setAttribute('aria-expanded', 'false'); }
  navToggle.addEventListener('click', function () {
    var open = navLinks.classList.toggle('is-open');
    navToggle.setAttribute('aria-expanded', String(open));
  });
  navLinks.addEventListener('click', function (e) { if (e.target.tagName === 'A') closeNav(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeNav(); });

  var bar = $('#progressBar');
  var spyLinks = $$('[data-spy]');
  var spySections = spyLinks.map(function (a) { return document.getElementById(a.getAttribute('data-spy')); });
  var ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () {
      var h = document.documentElement;
      var max = h.scrollHeight - h.clientHeight;
      bar.style.width = (max > 0 ? (h.scrollTop / max) * 100 : 0) + '%';
      var probe = h.scrollTop + 120, current = -1;
      for (var i = 0; i < spySections.length; i++) {
        if (spySections[i] && spySections[i].offsetTop <= probe) current = i;
      }
      if (max > 0 && h.scrollTop >= max - 2) current = spySections.length - 1;
      spyLinks.forEach(function (a, i) {
        a.classList.toggle('is-active', i === current);
        if (i === current) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
      });
      ticking = false;
    });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  onScroll();

  /* ---------------- generic table renderer ---------------- */
  function num(cell) {
    var m = /^-?\d[\d.]*/.exec(String(cell).split('|')[0].trim());
    return m ? parseFloat(m[0]) : NaN;
  }
  function renderTable(t) {
    var rows = t.rows.map(function (r) { return Array.isArray(r) ? { cells: r } : r; });
    var best = {}; // key "r,c" -> true
    if (!t.noBest) {
      var data = rows.map(function (r) { return r.cells ? r.cells.map(num) : null; });
      if (t.bestAxis === 'row') {
        data.forEach(function (vals, ri) {
          if (!vals) return;
          var m = Math.max.apply(null, vals.slice(1).filter(function (v) { return !isNaN(v); }));
          vals.forEach(function (v, ci) { if (ci > 0 && v === m) best[ri + ',' + ci] = true; });
        });
      } else {
        var nCols = Math.max.apply(null, rows.map(function (r) { return r.cells ? r.cells.length : 0; }));
        for (var c = 1; c < nCols; c++) {
          var m = -Infinity;
          data.forEach(function (vals) { if (vals && !isNaN(vals[c]) && vals[c] > m) m = vals[c]; });
          data.forEach(function (vals, ri) { if (vals && vals[c] === m) best[ri + ',' + c] = true; });
        }
      }
    }
    var rowBest = {};   // 'rowparts': best value of each slash-separated metric within a row
    if (t.bestAxis === 'rowparts') {
      best = {};
      rows.forEach(function (r, ri) {
        if (!r.cells) return;
        var mx = [];
        r.cells.slice(1).forEach(function (cell) {
          String(cell).split('|')[0].split('/').forEach(function (v, k) { var x = parseFloat(v); if (!isNaN(x) && (mx[k] === undefined || x > mx[k])) mx[k] = x; });
        });
        rowBest[ri] = mx;
      });
    }
    var colCount = 0;
    t.head[t.head.length - 1 === 0 ? 0 : 0].forEach(function (h) { colCount += (typeof h === 'object' && h.colspan) ? h.colspan : 1; });

    var html = '<table class="tbl"><thead>';
    t.head.forEach(function (hr) {
      html += '<tr>';
      hr.forEach(function (h) {
        var o = typeof h === 'object' ? h : { t: h };
        html += '<th scope="col"' + (o.colspan ? ' colspan="' + o.colspan + '"' : '') + (o.rowspan ? ' rowspan="' + o.rowspan + '"' : '') + '>' + esc(o.t) + '</th>';
      });
      html += '</tr>';
    });
    html += '</thead><tbody>';
    rows.forEach(function (r, ri) {
      if (r.section) { html += '<tr class="is-section"><td colspan="' + colCount + '">' + esc(r.section) + '</td></tr>'; return; }
      html += '<tr class="' + (r.ours ? 'is-ours ' : '') + (r.total ? 'is-total' : '') + '">';
      r.cells.forEach(function (cell, ci) {
        var parts = String(cell).split('|');
        var indent = ci === 0 && /^\s+/.test(parts[0]);
        var cls = (best[ri + ',' + ci] ? 'is-best ' : '') + (indent ? 'indent' : '');
        var main = esc(parts[0].trim()).replace(/‡/g, '<sup>‡</sup>').replace(/\*/g, '<sup>*</sup>');
        if (t.bestAxis === 'rowparts' && ci > 0 && rowBest[ri]) {
          main = parts[0].split('/').map(function (v, k) {
            var x = parseFloat(v);
            return x === rowBest[ri][k] ? '<b class="is-bestpart">' + esc(v.trim()) + '</b>' : esc(v.trim());
          }).join(' / ');
        }
        html += '<td' + (cls.trim() ? ' class="' + cls.trim() + '"' : '') + '>' + main + (parts[1] ? '<span class="sub">' + esc(parts[1]) + '</span>' : '') + '</td>';
      });
      html += '</tr>';
    });
    return html + '</tbody></table>';
  }

  /* ---------------- data tables (Table 7) ---------------- */
  (function () {
    var host = $('#tblData');
    if (!host || !P.dataTables) return;
    host.innerHTML = P.dataTables.map(function (t) {
      return '<p class="table-caption">' + esc(t.caption) + '</p>' + renderTable(t);
    }).join('');
  })();

  /* ---------------- result tabs ---------------- */
  (function () {
    var tabs = $('#resultTabs'), host = $('#resultTable'), cap = $('#resultCaption');
    if (!tabs || !P.tables) return;
    function select(i, focus) {
      $$('.tab', tabs).forEach(function (b, j) {
        b.setAttribute('aria-selected', String(i === j));
        b.tabIndex = i === j ? 0 : -1;
        if (i === j && focus) b.focus();
      });
      var t = P.tables[i];
      cap.innerHTML = '<strong>' + esc(t.ref) + '.</strong> ' + esc(t.caption);
      host.innerHTML = renderTable(t);
      host.scrollLeft = 0;
    }
    P.tables.forEach(function (t, i) {
      var b = el('button', 'tab', '<small>' + esc(t.ref) + '</small>' + esc(t.tab));
      b.type = 'button'; b.setAttribute('role', 'tab');
      b.addEventListener('click', function () { select(i); });
      b.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
          e.preventDefault(); e.stopPropagation();
          select((i + (e.key === 'ArrowRight' ? 1 : -1) + P.tables.length) % P.tables.length, true);
        }
      });
      tabs.appendChild(b);
    });
    select(0);
  })();

  /* ---------------- at-a-glance bars ---------------- */
  (function () {
    var seg = $('#glanceSeg'), bars = $('#glanceBars'), note = $('#glanceNote');
    if (!seg || !P.glance) return;
    var short = { meld: 'MELD multi-span', iemocap: 'IEMOCAP multi-span', mme: 'MME-Emotion' };
    function select(i) {
      $$('button', seg).forEach(function (b, j) { b.setAttribute('aria-selected', String(i === j)); });
      var g = P.glance[i];
      var sorted = g.values.slice().sort(function (a, b) { return (b[1] == null ? -1 : b[1]) - (a[1] == null ? -1 : a[1]); });
      bars.innerHTML = '<p class="muted small" style="margin:0 0 .2rem">' + esc(g.label) + '</p>' + sorted.map(function (v) {
        var ours = /ours/.test(v[0]);
        return '<div class="bar-row' + (ours ? ' bar-row--ours' : '') + (v[1] == null ? ' bar-row--na' : '') + '">' +
          '<div class="bar-row__name">' + esc(v[0]) + '</div>' +
          '<div class="bar-row__track"><div class="bar-row__fill" data-w="' + (v[1] == null ? 0 : v[1]) + '"></div></div>' +
          '<div class="bar-row__val">' + (v[1] == null ? 'n/a' : v[1].toFixed(2)) + '</div></div>';
      }).join('');
      note.textContent = g.note;
      requestAnimationFrame(function () { requestAnimationFrame(function () {
        $$('.bar-row__fill', bars).forEach(function (f) { f.style.width = f.getAttribute('data-w') + '%'; });
      }); });
    }
    P.glance.forEach(function (g, i) {
      var b = el('button', '', esc(short[g.id] || g.label));
      b.type = 'button'; b.setAttribute('role', 'tab');
      b.addEventListener('click', function () { select(i); });
      seg.appendChild(b);
    });
    select(0);
  })();

  /* ---------------- span explorer ---------------- */
  (function () {
    var chips = $('#exampleChips'), tl = $('#timeline'), desc = $('#exampleDesc'), meta = $('#exampleMeta'), legend = $('#emoLegend');
    if (!chips || !P.examples) return;
    Object.keys(P.emotions).forEach(function (k) {
      legend.appendChild(el('span', '', '<i style="background:' + P.emotions[k] + '"></i>' + esc(k)));
    });
    function fmt(x) { return x.toFixed(2); }
    function select(i, focus) {
      $$('.chip', chips).forEach(function (b, j) {
        b.setAttribute('aria-selected', String(i === j));
        b.tabIndex = i === j ? 0 : -1;
        if (i === j && focus) { b.focus(); b.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }
      });
      var ex = P.examples[i];
      var max = 0;
      ex.rows.forEach(function (r) { r[1].forEach(function (s) { if (s[2] > max) max = s[2]; }); });
      max = Math.ceil(max);
      var step = max <= 8 ? 1 : (max <= 16 ? 2 : 5);
      desc.innerHTML = '<span class="badge badge--' + ex.outcome + '">' + esc(ex.outcome) + '</span>' + esc(ex.desc);
      var html = '';
      ex.rows.forEach(function (r) {
        var cls = r[0] === 'Reference' ? ' tl-row--ref' : (r[0] === 'EMO-TAG' ? ' tl-row--ours' : '');
        var text = r[1].map(function (s) { return s[0] + ' ' + fmt(s[1]) + '–' + fmt(s[2]) + ' s'; }).join('; ');
        html += '<div class="tl-row' + cls + '"><div class="tl-label">' + esc(r[0]) + '</div>' +
          '<div class="tl-track" style="--tick:' + (100 * step / max) + '%" role="img" aria-label="' + esc(r[0] + ': ' + text) + '">';
        r[1].forEach(function (s) {
          var w = Math.max((s[2] - s[1]) / max * 100, 0.4);
          html += '<div class="tl-span" style="left:' + (s[1] / max * 100) + '%;width:' + w + '%;background:' + (P.emotions[s[0]] || '#888') + '" title="' +
            esc(s[0] + ' · ' + fmt(s[1]) + '–' + fmt(s[2]) + ' s') + '">' + esc(s[0]) + '</div>';
        });
        html += '</div></div>';
      });
      html += '<div class="tl-axis">';
      for (var t = 0; t <= max; t += step) html += '<span style="left:' + (t / max * 100) + '%">' + t + 's</span>';
      html += '</div>';
      tl.innerHTML = html;
      meta.textContent = 'Hover a span for its exact boundaries.';
    }
    P.examples.forEach(function (ex, i) {
      var b = el('button', 'chip', '<span class="dot dot--' + ex.outcome + '" aria-hidden="true"></span>' + esc(ex.title));
      b.type = 'button'; b.setAttribute('role', 'tab'); b.title = ex.outcome + ' case';
      b.addEventListener('click', function () { select(i); });
      b.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
          e.preventDefault(); e.stopPropagation();
          select((i + (e.key === 'ArrowRight' ? 1 : -1) + P.examples.length) % P.examples.length, true);
        }
      });
      chips.appendChild(b);
    });
    select(0);
  })();

  /* ---------------- figure lightbox ---------------- */
  (function () {
    var dlg = $('#lightbox'), img = $('#lightboxImg'), cap = $('#lightboxCap');
    if (!dlg || typeof dlg.showModal !== 'function') return;
    $$('[data-zoom] img').forEach(function (i) {
      i.tabIndex = 0; i.setAttribute('role', 'button'); i.setAttribute('aria-label', 'Enlarge figure: ' + i.alt);
      function open() {
        img.src = i.currentSrc || i.src; img.alt = i.alt;
        var fc = i.parentNode.querySelector('figcaption');
        cap.textContent = fc ? fc.textContent : '';
        dlg.showModal();
      }
      i.addEventListener('click', open);
      i.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } });
    });
    $('#lightboxClose').addEventListener('click', function () { dlg.close(); });
    dlg.addEventListener('click', function (e) { if (e.target === dlg || e.target === img) dlg.close(); });
  })();

  /* ---------------- BibTeX copy ---------------- */
  if ($('#bibCopy')) $('#bibCopy').addEventListener('click', function () { copyText($('#bibText').textContent, 'BibTeX copied'); });

  /* ---------------- code link ---------------- */
  (function () {
    var url = (window.CODE_URL || '').trim();
    if (!/^https:\/\//i.test(url)) return;
    var btn = $('#codeBtn'), card = $('#codeCard');
    if (btn) {
      var a = el('a', 'btn', btn.innerHTML.replace(/<em>.*<\/em>/, ''));
      a.href = url; a.target = '_blank'; a.rel = 'noopener';
      btn.parentNode.replaceChild(a, btn);
    }
    if (card) {
      var c = el('a', 'linkcard', '<strong>Code &amp; checkpoints</strong><span>' + esc(url.replace(/^https:\/\//, '')) + '</span>');
      c.href = url; c.target = '_blank'; c.rel = 'noopener';
      card.parentNode.replaceChild(c, card);
    }
  })();
})();
