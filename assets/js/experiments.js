/* experiments.js — renders the static W&B report snapshot (assets/data/wandb-report.js) as native SVG charts.
 * No network access, no dependencies. */
(function () {
  'use strict';
  var R = window.WB_REPORT;
  var root = document.getElementById('xp');
  if (!R || !root) return;

  var LABELS = window.WB_RUN_LABELS || {};
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = function (s) {
    return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
  };
  var runName = function (r) { return LABELS[r.id] || r.name; };
  var STYLE = window.WB_RUN_STYLE || {};
  R.runs.forEach(function (r) { var s = STYLE[r.id] || {}; if (s.color) r.color = s.color; r.dash = !!s.dashed; });
  // legend swatch: solid or dashed line in the run colour
  var swatch = function (r, cls) {
    return '<i class="' + (cls || '') + (r.dash ? ' is-dashed' : '') + '" style="--c:' + r.color + '"></i>';
  };

  /* ---------------- state ---------------- */
  var state = {
    section: 0,
    hidden: {},                                  // runId -> true
    view: 'charts',                              // 'charts' | 'table'
    query: '',
    per: R.sections.map(function (s) { return { x: s.xAxis, smooth: s.smoothing || 0 }; })
  };

  /* ---------------- data helpers ---------------- */
  function getSeries(metric, run, xMode) {
    var s = R.series[metric] && R.series[metric][run.id];
    if (!s) return null;
    var ax = R.axes[s[0]];
    return { run: run, x: xMode === 'time' ? ax[1] : ax[0], step: ax[0], hours: ax[1], y: s[1] };
  }
  // W&B "time weighted EMA" (exponentialTimeWeighted), as documented by W&B; rangeOfX is the chart's x-range.
  function smoothTWEMA(xs, ys, param, rangeOfX) {
    if (!param || ys.length < 2 || !(rangeOfX > 0)) return ys;
    var w = Math.min(Math.sqrt(param), 0.999), lastY = 0, debias = 0, out = new Array(ys.length);
    for (var i = 0; i < ys.length; i++) {
      var prev = i > 0 ? i - 1 : 0;
      var dx = ((xs[i] - xs[prev]) / rangeOfX) * 1000;
      var wa = Math.pow(w, dx);
      lastY = lastY * wa + ys[i];
      debias = debias * wa + 1;
      out[i] = lastY / debias;
    }
    return out;
  }
  function niceTicks(lo, hi, n) {
    if (lo === hi) { return [lo]; }
    var span = hi - lo, step = Math.pow(10, Math.floor(Math.log(span / n) / Math.LN10)), err = (span / n) / step;
    if (err >= 7.5) step *= 10; else if (err >= 3.5) step *= 5; else if (err >= 1.5) step *= 2;
    var t = [], v = Math.ceil(lo / step - 1e-9) * step;
    for (; v <= hi + step * 1e-9; v += step) t.push(Math.abs(v) < step * 1e-9 ? 0 : v);
    return t;
  }
  function fmtTick(v, step) {
    var a = Math.abs(v);
    if (a >= 1000 && (!step || step >= 100)) return String(+(v / 1000).toFixed(2)) + 'k';
    if (a !== 0 && a < 0.001) return v.toExponential(1).replace('e-', 'e−');
    return String(+v.toPrecision(4));
  }
  function fmtVal(v) {
    if (v === 0) return '0';
    var a = Math.abs(v);
    if (a < 0.0001) return v.toExponential(3);
    return String(+v.toPrecision(5));
  }

  var dlg = document.getElementById('xpDialog');

  /* ---------------- chart ---------------- */
  var chartSeq = 0;
  function buildChart(metric, opts) {
    var W = Math.max(220, Math.round(opts.width || 380)), H = opts.big ? Math.round(Math.min(460, Math.max(260, W * 0.5))) : Math.round(Math.min(260, Math.max(170, W * 0.62)));
    var m = { l: 46, r: 12, t: 10, b: 26 };
    var runs = R.runs.filter(function (r) { return !state.hidden[r.id]; });
    var series = [];
    runs.forEach(function (r) { var s = getSeries(metric, r, opts.x); if (s && s.y.length) series.push(s); });
    if (!series.length) {
      return { svg: '<div class="xp-empty">No visible run logged this metric.</div>', series: [] };
    }
    var x0 = Infinity, x1 = -Infinity;
    series.forEach(function (s) { x0 = Math.min(x0, s.x[0]); x1 = Math.max(x1, s.x[s.x.length - 1]); });
    series.forEach(function (s) { s.ys = smoothTWEMA(s.x, s.y, opts.smooth, x1 - x0); });
    var s0 = Infinity, s1 = -Infinity;
    series.forEach(function (s) { s0 = Math.min(s0, s.step[0]); s1 = Math.max(s1, s.step[s.step.length - 1]); });
    var y0 = Infinity, y1 = -Infinity;
    series.forEach(function (s) { s.ys.forEach(function (v) { if (v < y0) y0 = v; if (v > y1) y1 = v; }); });
    if (y0 === y1) { var d = Math.abs(y0) > 0 ? Math.abs(y0) * 0.1 : 1; y0 -= d; y1 += d; }
    else { var pad = (y1 - y0) * 0.07; y0 -= pad; y1 += pad; }
    if (x0 === x1) { x0 -= 1; x1 += 1; }
    var iw = W - m.l - m.r, ih = H - m.t - m.b;
    var sx = function (v) { return m.l + (v - x0) / (x1 - x0) * iw; };
    var sy = function (v) { return m.t + (1 - (v - y0) / (y1 - y0)) * ih; };
    var yt = niceTicks(y0, y1, opts.big ? 6 : 4), xt = niceTicks(x0, x1, W > 600 ? 8 : (W > 300 ? 5 : 4));
    var ystep = yt.length > 1 ? yt[1] - yt[0] : 0, xstep = xt.length > 1 ? xt[1] - xt[0] : 0;
    var id = 'xpc' + (++chartSeq);
    var g = '<svg class="xp-svg" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(metric + ' versus ' + (opts.x === 'time' ? 'time in hours' : 'training step')) + '" data-chart="' + id + '">';
    yt.forEach(function (v) {
      var y = sy(v).toFixed(1);
      g += '<line class="xp-grid" x1="' + m.l + '" x2="' + (W - m.r) + '" y1="' + y + '" y2="' + y + '"/>' +
           '<text class="xp-tick" x="' + (m.l - 6) + '" y="' + y + '" dy=".32em" text-anchor="end">' + esc(fmtTick(v, ystep)) + '</text>';
    });
    xt.forEach(function (v) {
      var x = sx(v).toFixed(1);
      g += '<line class="xp-axis" x1="' + x + '" x2="' + x + '" y1="' + (H - m.b) + '" y2="' + (H - m.b + 4) + '"/>' +
           '<text class="xp-tick" x="' + x + '" y="' + (H - m.b + 15) + '" text-anchor="middle">' + esc(fmtTick(v, xstep)) + '</text>';
    });
    g += '<line class="xp-axis" x1="' + m.l + '" x2="' + (W - m.r) + '" y1="' + (H - m.b) + '" y2="' + (H - m.b) + '"/>';
    series.forEach(function (s) {
      var d = '';
      for (var i = 0; i < s.ys.length; i++) d += (i ? 'L' : 'M') + sx(s.x[i]).toFixed(1) + ' ' + sy(s.ys[i]).toFixed(1);
      g += '<path d="' + d + '" fill="none" stroke="' + s.run.color + '" stroke-width="' + (opts.big ? 2 : 1.6) + '" stroke-linejoin="round" stroke-linecap="round"' + (s.run.dash ? ' stroke-dasharray="' + (opts.big ? '7 4' : '5 3') + '"' : '') + '/>';
      if (s.ys.length <= 12) {
        for (var j = 0; j < s.ys.length; j++) g += '<circle cx="' + sx(s.x[j]).toFixed(1) + '" cy="' + sy(s.ys[j]).toFixed(1) + '" r="' + (opts.big ? 3.2 : 2.4) + '" fill="' + s.run.color + '"/>';
      }
    });
    g += '<line class="xp-cursor" x1="0" x2="0" y1="' + m.t + '" y2="' + (H - m.b) + '" visibility="hidden"/>';
    g += '<g class="xp-dots"></g>';
    g += '<rect class="xp-hit" x="' + m.l + '" y="' + m.t + '" width="' + iw + '" height="' + ih + '" fill="transparent"/>';
    g += '</svg>';
    return { svg: g, series: series, W: W, H: H, m: m, x0: x0, x1: x1, s0: s0, s1: s1, sx: sx, sy: sy, xMode: opts.x, smooth: opts.smooth };
  }

  function nearestIdx(xs, v) {
    var lo = 0, hi = xs.length - 1;
    while (hi - lo > 1) { var mid = (lo + hi) >> 1; if (xs[mid] < v) lo = mid; else hi = mid; }
    return Math.abs(xs[lo] - v) <= Math.abs(xs[hi] - v) ? lo : hi;
  }
  /* ---- hover: floating tooltip + a per-panel value readout, synchronised across the charts of a section ---- */
  var tip = document.createElement('div');
  tip.className = 'xp-tip'; tip.hidden = true; tip.setAttribute('role', 'status');
  document.body.appendChild(tip);

  // values of every visible run at the training step closest to stepV; i = -1 when a run logged nothing near that step
  function pick(c, stepV) {
    var tol = Math.max(1, (c.s1 - c.s0) * 0.04);
    return c.series.map(function (s) {
      var i = nearestIdx(s.step, stepV);
      return Math.abs(s.step[i] - stepV) > tol ? { s: s, i: -1 } : { s: s, i: i };
    });
  }
  function readoutHTML(c, picks, head) {
    var h = '<div class="xp-read__head">' + esc(head) + '</div><div class="xp-read__rows">';
    picks.forEach(function (p) {
      h += '<div class="xp-read__row">' + swatch(p.s.run) + '<span>' + esc(runName(p.s.run)) + '</span><b>' +
           (p.i < 0 ? '—' : fmtVal(p.s.ys[p.i])) + '</b></div>';
    });
    return h + '</div>';
  }
  function lastPicks(c) { return c.series.map(function (s) { return { s: s, i: s.y.length - 1 }; }); }
  function showLast(panel) {
    var c = panel.__c, read = $('.xp-read', panel);
    if (!c || !read) return;
    if (!c.series.length) { read.innerHTML = ''; return; }
    var steps = c.series.map(function (s) { return s.step[s.step.length - 1]; });
    var same = steps.every(function (v) { return v === steps[0]; });
    read.innerHTML = readoutHTML(c, lastPicks(c), 'Last value' + (same ? ' · step ' + steps[0] : ''));
    var cur = $('.xp-cursor', panel), dots = $('.xp-dots', panel);
    if (cur) cur.setAttribute('visibility', 'hidden');
    if (dots) dots.innerHTML = '';
  }
  function showAt(panel, stepV, cursorX) {
    var c = panel.__c;
    if (!c || !c.series.length) return null;
    var picks = pick(c, stepV), cur = $('.xp-cursor', panel), dots = $('.xp-dots', panel), d = '', xs = [];
    picks.forEach(function (p) {
      if (p.i < 0) return;
      xs.push(c.sx(p.s.x[p.i]));
      d += '<circle cx="' + c.sx(p.s.x[p.i]).toFixed(1) + '" cy="' + c.sy(p.s.ys[p.i]).toFixed(1) + '" r="4" fill="' + p.s.run.color + '" stroke="var(--surface)" stroke-width="1.5"/>';
    });
    dots.innerHTML = d;
    // step axis: one shared cursor line; time axis: runs reach the same step at different times, so only mark the points
    var cx = cursorX != null ? cursorX : (c.xMode === 'step' && xs.length ? xs[0] : null);
    if (cx == null) cur.setAttribute('visibility', 'hidden');
    else { cx = Math.max(c.m.l, Math.min(c.W - c.m.r, cx)); cur.setAttribute('x1', cx); cur.setAttribute('x2', cx); cur.setAttribute('visibility', 'visible'); }
    $('.xp-read', panel).innerHTML = readoutHTML(c, picks, 'At step ' + stepV);
    return picks;
  }
  function tipHTML(panel, c, picks, stepV) {
    var rows = picks.filter(function (p) { return p.i >= 0; }).sort(function (a, b) { return b.s.ys[b.i] - a.s.ys[a.i]; });
    var h = '<div class="xp-tip__head"><b>' + esc(panel.getAttribute('data-metric')) + '</b><span>step ' + stepV + (c.smooth ? ' · EMA ' + (+c.smooth).toFixed(2) : '') + '</span></div>';
    rows.forEach(function (p) {
      var sub = (p.s.step[p.i] !== stepV ? 'step ' + p.s.step[p.i] + ' · ' : '') + p.s.hours[p.i].toFixed(2) + ' h';
      h += '<div class="xp-tip__row">' + swatch(p.s.run) + '<span>' + esc(runName(p.s.run)) + '</span><b>' + fmtVal(p.s.ys[p.i]) + '</b></div>' +
           '<div class="xp-tip__sub">' + sub + (c.smooth ? ' · raw ' + fmtVal(p.s.y[p.i]) : '') + '</div>';
    });
    picks.forEach(function (p) {
      if (p.i < 0) h += '<div class="xp-tip__row xp-tip__row--na">' + swatch(p.s.run) + '<span>' + esc(runName(p.s.run)) + '</span><b>—</b></div><div class="xp-tip__sub">nothing logged near this step</div>';
    });
    if (rows.length > 1) {
      var hi = rows[0], lo = rows[rows.length - 1];
      h += '<div class="xp-tip__foot">spread (max − min): <b>' + fmtVal(hi.s.ys[hi.i] - lo.s.ys[lo.i]) + '</b></div>';
    }
    return h;
  }
  function placeTip(e) {
    var host = (dlg && dlg.open) ? dlg : document.body;
    if (tip.parentNode !== host) host.appendChild(tip);
    tip.hidden = false;
    var w = tip.offsetWidth, h = tip.offsetHeight, x = e.clientX + 16, y = e.clientY + 16;
    if (x + w > window.innerWidth - 8) x = e.clientX - w - 16;
    if (x < 8) x = 8;
    if (y + h > window.innerHeight - 8) y = Math.max(8, e.clientY - h - 16);
    tip.style.left = x + 'px'; tip.style.top = y + 'px';
  }
  function attachHover(panel, c) {
    panel.__c = c;
    showLast(panel);
    if (!c.series.length) return;
    var svg = $('svg', panel), hit = $('.xp-hit', panel);
    function siblings() {
      var g = panel.parentNode;
      return g && g.classList.contains('xp-grid') ? $$('.xp-panel', g) : [panel];
    }
    function move(e) {
      var rect = svg.getBoundingClientRect();
      var px = (e.clientX - rect.left) / rect.width * c.W;
      var xv = c.x0 + (px - c.m.l) / (c.W - c.m.l - c.m.r) * (c.x1 - c.x0);
      // snap to the closest logged point of any visible run in this chart, then compare all runs at that training step
      var bestS = null, bestI = 0, bestD = Infinity;
      c.series.forEach(function (s) { var i = nearestIdx(s.x, xv), d = Math.abs(s.x[i] - xv); if (d < bestD) { bestD = d; bestS = s; bestI = i; } });
      var stepV = bestS.step[bestI], picks = null;
      siblings().forEach(function (p) {
        if (!p.__c) return;
        var r = showAt(p, stepV, p === panel ? c.sx(bestS.x[bestI]) : null);
        if (p === panel) picks = r;
      });
      tip.innerHTML = tipHTML(panel, c, picks, stepV);
      placeTip(e);
    }
    function leave() { tip.hidden = true; siblings().forEach(showLast); }
    hit.addEventListener('pointermove', move);
    hit.addEventListener('pointerdown', move);
    hit.addEventListener('pointerleave', leave);
    hit.addEventListener('pointercancel', leave);
  }

  function metricLabel(metric, sec) {
    var parts = metric.split('/');
    return parts.length > 1 && sec && sec.kind === 'eval' ? parts.slice(1).join('/') : (metric.indexOf('train/train/') === 0 ? metric.slice(12) : (metric.indexOf('train/') === 0 ? metric.slice(6) : metric));
  }
  function panelHTML(metric, sec) {
    return '<article class="xp-panel" data-metric="' + esc(metric) + '">' +
      '<header><h4 title="' + esc(metric) + '">' + esc(metricLabel(metric, sec)) + '</h4>' +
      '<button class="xp-zoom" type="button" aria-label="Enlarge ' + esc(metric) + '" title="Enlarge">' +
      '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 3H3v5M16 3h5v5M8 21H3v-5M16 21h5v-5"/></svg></button></header>' +
      '<p class="xp-key">' + esc(metric) + '</p>' +
      '<div class="xp-chart"></div><div class="xp-read" aria-live="off"></div></article>';
  }
  function renderPanel(panel, secIdx, big) {
    var metric = panel.getAttribute('data-metric');
    var per = state.per[secIdx];
    var host = $('.xp-chart', panel);
    var c = buildChart(metric, { x: per.x, smooth: per.smooth, big: big, width: host.clientWidth });
    host.innerHTML = c.svg;
    attachHover(panel, c);
    return c;
  }

  /* ---------------- summary table ---------------- */
  function tableHTML(sec, metrics) {
    var runs = R.runs.filter(function (r) { return !state.hidden[r.id]; });
    var h = '<div class="table-wrap"><table class="tbl xp-tbl"><thead><tr><th scope="col">Metric</th>';
    runs.forEach(function (r) { h += '<th scope="col">' + swatch(r, 'xp-sw') + esc(runName(r)) + '</th>'; });
    h += '</tr></thead><tbody>';
    metrics.forEach(function (metric) {
      h += '<tr><td title="' + esc(metric) + '">' + esc(metricLabel(metric, sec)) + '</td>';
      runs.forEach(function (r) {
        var s = getSeries(metric, r, 'step');
        if (!s) { h += '<td class="muted">—</td>'; return; }
        var n = s.y.length - 1, mx = 0, mn = 0;
        for (var i = 1; i <= n; i++) { if (s.y[i] > s.y[mx]) mx = i; if (s.y[i] < s.y[mn]) mn = i; }
        h += '<td>' + fmtVal(s.y[n]) + '<span class="sub">last · step ' + s.step[n] + '</span>' +
             '<span class="sub">max ' + fmtVal(s.y[mx]) + ' @ ' + s.step[mx] + '</span>' +
             '<span class="sub">min ' + fmtVal(s.y[mn]) + ' @ ' + s.step[mn] + '</span></td>';
      });
      h += '</tr>';
    });
    return h + '</tbody></table></div><p class="muted small">Each cell: last logged value, then the maximum and minimum over the run and the step at which they occurred.</p>';
  }

  /* ---------------- rendering ---------------- */
  var list = $('#xpList'), grid = $('#xpGrid'), titleEl = $('#xpTitle'), countEl = $('#xpCount'), subEl = $('#xpSub');
  var prev = $('#xpPrev'), next = $('#xpNext'), xSeg = $('#xpX'), vSeg = $('#xpView'), smooth = $('#xpSmooth'), smoothVal = $('#xpSmoothVal');
  var filter = $('#xpFilter'), controls = $('#xpControls');

  function matches(metric) { return !state.query || metric.toLowerCase().indexOf(state.query) >= 0; }

  function renderList() {
    list.innerHTML = '';
    R.sections.forEach(function (s, i) {
      var n = s.panels.filter(matches).length;
      var li = document.createElement('li');
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'wb__item xp__item'; b.setAttribute('role', 'tab');
      b.setAttribute('aria-selected', String(!state.query && i === state.section));
      if (state.query && !n) b.classList.add('is-dim');
      b.title = s.panels.length + ' charts · ' + (s.kind === 'eval' ? 'evaluation' : 'training') + ' metrics';
      b.innerHTML = '<span class="wb__idx">' + (i + 1 < 10 ? '0' : '') + (i + 1) + '</span><strong>' + esc(s.title) + '</strong>' +
        '<span class="tag">' + (state.query ? n + '/' + s.panels.length : s.panels.length) + '</span>';
      b.addEventListener('click', function () { filter.value = ''; state.query = ''; select(i, true); });
      li.appendChild(b); list.appendChild(li);
    });
  }

  function renderMain() {
    var searching = !!state.query;
    var sec = R.sections[state.section], per = state.per[state.section];
    controls.hidden = searching;
    prev.disabled = searching || state.section === 0;
    next.disabled = searching || state.section === R.sections.length - 1;
    if (searching) {
      var total = 0, html = '';
      R.sections.forEach(function (s, i) {
        var ms = s.panels.filter(matches);
        if (!ms.length) return;
        total += ms.length;
        html += '<h4 class="xp-group">' + esc(s.title) + '</h4><div class="xp-grid" data-sec="' + i + '">' + ms.map(function (m) { return panelHTML(m, s); }).join('') + '</div>';
      });
      countEl.textContent = 'Search';
      titleEl.textContent = total + ' panel' + (total === 1 ? '' : 's') + ' matching “' + state.query + '”';
      subEl.textContent = '';
      grid.innerHTML = html || '<div class="xp-empty">No metric matches this filter.</div>';
    } else {
      countEl.textContent = 'Section ' + (state.section + 1) + ' of ' + R.sections.length;
      titleEl.textContent = sec.title;
      subEl.textContent = sec.panels.length + ' charts';
      $$('button', xSeg).forEach(function (b) { b.setAttribute('aria-selected', String(b.getAttribute('data-x') === per.x)); });
      $$('button', vSeg).forEach(function (b) { b.setAttribute('aria-selected', String(b.getAttribute('data-view') === state.view)); });
      smooth.value = per.smooth; smoothVal.textContent = (+per.smooth).toFixed(2);
      grid.innerHTML = state.view === 'table'
        ? tableHTML(sec, sec.panels)
        : '<div class="xp-grid" data-sec="' + state.section + '">' + sec.panels.map(function (m) { return panelHTML(m, sec); }).join('') + '</div>';
    }
    $$('.xp-grid', grid).forEach(function (g) {
      var si = +g.getAttribute('data-sec');
      $$('.xp-panel', g).forEach(function (p) {
        renderPanel(p, si, false);
        $('.xp-zoom', p).addEventListener('click', function () { openZoom(p.getAttribute('data-metric'), si); });
      });
    });
  }

  function select(i, updateHash) {
    state.section = Math.max(0, Math.min(R.sections.length - 1, i));
    renderList(); renderMain();
    if (updateHash && history.replaceState) history.replaceState(null, '', '#exp=' + R.sections[state.section].id);
  }

  /* ---------------- runs legend + table ---------------- */
  function renderRuns() {
    var host = $('#xpRuns');
    host.innerHTML = '';
    R.runs.forEach(function (r) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'xp-run'; b.setAttribute('aria-pressed', String(!state.hidden[r.id]));
      b.title = 'Show / hide this run in every chart';
      b.innerHTML = swatch(r) + esc(runName(r));
      b.addEventListener('click', function () {
        var visible = R.runs.filter(function (x) { return !state.hidden[x.id]; }).length;
        if (!state.hidden[r.id] && visible === 1) return;         // keep at least one run visible
        state.hidden[r.id] = !state.hidden[r.id];
        renderRuns(); renderMain();
      });
      host.appendChild(b);
    });
    var t = '<table class="tbl"><thead><tr><th scope="col">Run</th><th scope="col">State</th><th scope="col">Duration</th><th scope="col">Last logged step</th></tr></thead><tbody>';
    R.runs.forEach(function (r) {
      t += '<tr><td>' + swatch(r, 'xp-sw') + esc(runName(r)) + '</td><td>' + esc(r.state) + '</td><td>' + r.hours.toFixed(1) + ' h</td><td>' + r.lastStep + '</td></tr>';
    });
    $('#xpRunTable').innerHTML = t + '</tbody></table>';
  }

  /* ---------------- zoom dialog ---------------- */
  function openZoom(metric, secIdx) {
    if (!dlg || typeof dlg.showModal !== 'function') return;
    var sec = R.sections[secIdx], per = state.per[secIdx];
    $('#xpDlgTitle').textContent = metric;
    $('#xpDlgSub').textContent = sec.title + ' · x: ' + (per.x === 'time' ? 'time (hours)' : 'train/global_step') + (per.smooth ? ' · time-weighted EMA ' + (+per.smooth).toFixed(2) : ' · no smoothing');
    var body = $('#xpDlgBody');
    body.innerHTML = '<article class="xp-panel xp-panel--big" data-metric="' + esc(metric) + '"><div class="xp-chart"></div><div class="xp-read"></div></article>';
    dlg.showModal();
    var c = renderPanel($('.xp-panel', body), secIdx, true);
    var small = c.series.length && c.series.every(function (s) { return s.y.length <= 12; });
    if (small) {
      var t = '<div class="table-wrap"><table class="tbl"><thead><tr><th scope="col">Run</th><th scope="col">Step</th><th scope="col">Time (h)</th><th scope="col">Value</th></tr></thead><tbody>';
      c.series.forEach(function (s) {
        for (var i = 0; i < s.y.length; i++) {
          t += '<tr><td>' + (i === 0 ? swatch(s.run, 'xp-sw') + esc(runName(s.run)) : '') + '</td><td>' + s.step[i] + '</td><td>' + s.hours[i].toFixed(2) + '</td><td>' + fmtVal(s.y[i]) + '</td></tr>';
        }
      });
      body.insertAdjacentHTML('beforeend', t + '</tbody></table></div>');
    }
  }
  if (dlg) {
    $('#xpDlgClose').addEventListener('click', function () { dlg.close(); });
    dlg.addEventListener('close', function () { tip.hidden = true; document.body.appendChild(tip); });
    dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
  }

  /* ---------------- CSV export ---------------- */
  function csvFor(metrics) {
    var q = function (s) { return '"' + String(s).replace(/"/g, '""') + '"'; };
    var lines = ['metric,run,global_step,runtime_hours,value'];
    metrics.forEach(function (metric) {
      R.runs.forEach(function (r) {
        var s = getSeries(metric, r, 'step');
        if (!s) return;
        for (var i = 0; i < s.y.length; i++) lines.push([q(metric), q(runName(r)), s.step[i], s.hours[i], s.y[i]].join(','));
      });
    });
    return lines.join('\n') + '\n';
  }
  function download(name, text) {
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type: 'text/csv' }));
    a.download = name;
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
  }
  $('#xpCsv').addEventListener('click', function () {
    if (state.query) {
      var ms = [];
      R.sections.forEach(function (s) { s.panels.filter(matches).forEach(function (m) { ms.push(m); }); });
      download('emo-tag-wandb-filtered.csv', csvFor(ms));
    } else {
      var sec = R.sections[state.section];
      download('emo-tag-wandb-' + sec.id + '.csv', csvFor(sec.panels));
    }
  });
  $('#xpCsvAll').addEventListener('click', function () {
    var ms = [];
    R.sections.forEach(function (s) { s.panels.forEach(function (m) { ms.push(m); }); });
    download('emo-tag-wandb-all.csv', csvFor(ms));
  });

  /* ---------------- controls ---------------- */
  $$('button', xSeg).forEach(function (b) {
    b.addEventListener('click', function () { state.per[state.section].x = b.getAttribute('data-x'); renderMain(); });
  });
  $$('button', vSeg).forEach(function (b) {
    b.addEventListener('click', function () { state.view = b.getAttribute('data-view'); renderMain(); });
  });
  smooth.addEventListener('input', function () {
    state.per[state.section].smooth = +smooth.value;
    smoothVal.textContent = (+smooth.value).toFixed(2);
    $$('.xp-grid .xp-panel', grid).forEach(function (p) { renderPanel(p, state.section, false); });
  });
  $('#xpReset').addEventListener('click', function () {
    var s = R.sections[state.section];
    state.per[state.section] = { x: s.xAxis, smooth: s.smoothing || 0 };
    state.view = 'charts';
    renderMain();
  });
  filter.addEventListener('input', function () { state.query = filter.value.trim().toLowerCase(); renderList(); renderMain(); });
  prev.addEventListener('click', function () { if (state.section > 0) select(state.section - 1, true); });
  next.addEventListener('click', function () { if (state.section < R.sections.length - 1) select(state.section + 1, true); });
  $('#xpCopy').addEventListener('click', function () {
    var url = location.href.split('#')[0] + '#exp=' + R.sections[state.section].id;
    var ok = function () { var t = $('#toast'); if (t) { t.textContent = 'Link to this section copied'; t.classList.add('is-on'); setTimeout(function () { t.classList.remove('is-on'); }, 1800); } };
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(url).then(ok, function () {}); else window.prompt('Copy this link', url);
  });

  document.addEventListener('keydown', function (e) {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    var tag = (document.activeElement && document.activeElement.tagName) || '';
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(tag)) return;
    if (document.activeElement && document.activeElement.getAttribute('role') === 'tab' && !root.contains(document.activeElement)) return;
    if ($$('dialog').some(function (d) { return d.open; })) return;
    var rect = root.getBoundingClientRect();
    if (!(rect.top < window.innerHeight * 0.85 && rect.bottom > window.innerHeight * 0.15)) return;
    if (e.key === 'ArrowLeft') prev.click(); else next.click();
  });

  function fromHash() {
    var m = /^#exp=(.+)$/.exec(location.hash);
    if (!m) return false;
    var id = decodeURIComponent(m[1]);
    for (var i = 0; i < R.sections.length; i++) {
      if (R.sections[i].id === id) { select(i, false); var t = document.getElementById('xp'); if (t) t.scrollIntoView(); return true; }
    }
    return false;
  }
  window.addEventListener('hashchange', fromHash);

  // Charts are drawn at their real pixel size, so redraw when the layout width changes.
  var lastW = window.innerWidth, rz;
  window.addEventListener('resize', function () {
    if (window.innerWidth === lastW) return;
    lastW = window.innerWidth;
    clearTimeout(rz); rz = setTimeout(renderMain, 150);
  });

  /* ---------------- boot ---------------- */
  renderRuns();
  if (!fromHash()) select(0, false);
})();
