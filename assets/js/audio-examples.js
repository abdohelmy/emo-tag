/* audio-examples.js — playable listening examples (hero player + "Listen" section). No dependencies. */
(function () {
  'use strict';
  var EX = window.AUDIO_EXAMPLES, P = window.PAPER || {};
  if (!EX || !EX.length) return;
  var COLORS = P.emotions || {};
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var f2 = function (v) { return (+v).toFixed(2); };
  var col = function (e) { return COLORS[e] || '#888'; };
  var PLAY = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M7 4.5v15l12-7.5z" fill="currentColor"/></svg>';
  var PAUSE = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M6.5 4.5h4v15h-4zM13.5 4.5h4v15h-4z" fill="currentColor"/></svg>';

  /* one shared rule: only one clip plays at a time */
  var players = [];
  function Player(ex) {
    var self = this, audio = null, raf = 0, finish = null;
    this.ex = ex; this.listeners = []; this.buttons = [];
    function ensure() {
      if (audio) return audio;
      audio = new Audio(ex.audio); audio.preload = 'auto';
      audio.addEventListener('ended', function () { self.emit(0, false); });
      audio.addEventListener('pause', function () { cancelAnimationFrame(raf); self.emit(audio.currentTime, false); });
      audio.addEventListener('play', function () { tick(); });
      return audio;
    }
    function tick() {
      if (audio.paused) return;
      if (finish != null && audio.currentTime >= finish) {
        audio.pause();
        audio.currentTime = finish;
        return;
      }
      self.emit(audio.currentTime, true);
      raf = requestAnimationFrame(tick);
    }
    this.emit = function (t, playing) {
      self.buttons.forEach(function (b) { b.innerHTML = playing ? PAUSE : PLAY; b.setAttribute('aria-label', playing ? 'Pause' : 'Play clip'); });
      self.listeners.forEach(function (fn) { fn(t, playing); });
    };
    this.toggle = function () { var a = ensure(); if (a.paused) self.play(); else a.pause(); };
    this.play = function (from, end) {
      finish = end > from ? Math.min(end, ex.duration) : null;
      var a = ensure();
      players.forEach(function (p) { if (p !== self) p.pause(); });
      if (from != null) a.currentTime = Math.max(0, Math.min(ex.duration - 0.05, from));
      var pr = a.play(); if (pr && pr.catch) pr.catch(function () {});
    };
    this.pause = function () { if (audio && !audio.paused) audio.pause(); };
    this.bindButton = function (b) { self.buttons.push(b); b.innerHTML = PLAY; b.setAttribute('aria-label', 'Play clip'); b.addEventListener('click', self.toggle); };
    players.push(this);
  }

  /* waveform SVG from the clip's real peak envelope; colourAt(t) may return an emotion colour */
  function waveSVG(ex, W, H, colourAt) {
    var n = ex.peaks.length, mid = H / 2, s = '<svg class="ax-wave" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" aria-hidden="true">';
    for (var i = 0; i < n; i++) {
      var a = Math.max(1, ex.peaks[i] * (H / 2 - 2)), t = (i + 0.5) / n * ex.duration, c = colourAt ? colourAt(t) : null;
      s += '<rect x="' + (i * W / n + 0.6).toFixed(1) + '" y="' + (mid - a).toFixed(1) + '" width="' + Math.max(1, W / n - 1.2).toFixed(1) + '" height="' + (2 * a).toFixed(1) + '" rx="1"' +
           (c ? ' fill="' + c + '"' : ' class="ax-bar"') + '/>';
    }
    return s + '</svg>';
  }
  function ticksHTML(dur) {
    var h = '<div class="ax-ticks" aria-hidden="true">';
    for (var t = 0; t <= dur; t += 1) h += '<span style="left:' + (t / dur * 100) + '%">' + t + 's</span>';
    return h + '</div>';
  }
  function seekFrom(el, ex, player) {
    el.addEventListener('click', function (e) {
      var sp = e.target.closest ? e.target.closest('[data-start]') : null;
      if (sp) { player.play(+sp.getAttribute('data-start'), +sp.getAttribute('data-end')); return; }
      var r = el.getBoundingClientRect();
      player.play((e.clientX - r.left) / r.width * ex.duration);
    });
  }
  function timing(s) {
    return f2(s.start) + (s.end == null ? '' : '–' + f2(s.end)) + ' s' + (s.timingSource ? ' (' + s.timingSource + ' timing)' : '');
  }
  function timelineSpans(model) {
    if (model.name !== 'Audio-Flamingo-Next-Think') return model.spans;
    var spans = [];
    model.spans.forEach(function (span) {
      var last = spans[spans.length - 1];
      if (last && last.emotion === span.emotion && last.end === span.start && last.timingSource === span.timingSource) {
        last.end = span.end;
      } else {
        spans.push(Object.assign({}, span));
      }
    });
    return spans;
  }
  function spanLine(s, k) {
    var long = s.tone.length > 230;
    var tone = long ? '<span class="ax-tone" data-full="' + esc(s.tone) + '">' + esc(s.tone.slice(0, 200).replace(/\s+\S*$/, '')) + '… </span><button type="button" class="ax-more">more</button>' : esc(s.tone);
    return '<div class="ax-line" data-start="' + s.start + '" data-end="' + s.end + '" data-k="' + k + '">&lt;' + esc(s.speaker) + '&gt;: <span class="tok tok--sp">[speech]</span> "' + esc(s.text) + '" from <span class="tok tok--ts">&lt;|' + f2(s.start) + '|&gt;</span>s to <span class="tok tok--ts">&lt;|' + f2(s.end) + '|&gt;</span>s, ' +
      '<span class="tok tok--tone">[tone]</span> ' + tone + ' <span class="tok tok--emo">[emotion]</span> <span class="hv-emo" style="background:' + col(s.emotion) + '">' + esc(s.emotion) + '</span></div>';
  }
  function markActive(root, t, playing) {
    $$('[data-start]', root).forEach(function (n) {
      n.classList.toggle('is-active', playing && t >= +n.getAttribute('data-start') && t <= +n.getAttribute('data-end'));
    });
  }
  function wireMore(root) {
    $$('.ax-more', root).forEach(function (b) {
      b.addEventListener('click', function (e) {
        e.stopPropagation();
        var t = b.previousElementSibling; t.textContent = t.getAttribute('data-full') + ' '; b.remove();
      });
    });
  }

  /* ---------------- hero: one clip, EMO-TAG output ---------------- */
  (function () {
    var host = $('#heroViz');
    if (!host) return;
    var ex = EX[1] || EX[0];
    var model = ex.models.filter(function (m) { return m.kind === 'spans'; })[0];
    if (!model) return;
    var player = new Player(ex);
    var colourAt = function (t) { var c = null; model.spans.forEach(function (s) { if (t >= s.start && t <= s.end) c = col(s.emotion); }); return c; };
    var brackets = '<div class="hv-brackets">';
    model.spans.forEach(function (s) {
      brackets += '<div class="hv-br" data-start="' + s.start + '" data-end="' + s.end + '" style="left:' + (s.start / ex.duration * 100) + '%;width:' + ((Math.min(s.end, ex.duration) - s.start) / ex.duration * 100) + '%;--c:' + col(s.emotion) + '">' +
        '<b>' + esc(s.emotion) + '</b><span>&lt;|' + f2(s.start) + '|&gt; – &lt;|' + f2(s.end) + '|&gt;</span></div>';
    });
    brackets += '</div>';
    host.innerHTML = '<div class="hv-head"><span><button type="button" class="ax-play"></button> <span class="ax-time">0.00 / ' + f2(ex.duration) + ' s</span></span><span>one recording → who, what, when, how, which emotion</span></div>' +
      '<div class="hv-scroll"><div class="hv-stage">' + ticksHTML(ex.duration) + '<div class="ax-wavewrap">' + waveSVG(ex, 900, 96, colourAt) + '<i class="ax-head"></i></div>' + brackets + '</div></div>' +
      '<div class="hv-out">' + model.spans.map(spanLine).join('') + '</div>' +
      '<figcaption>EMO-TAG output for a clip from the MELD test set. Press play, or click a span to hear it.</figcaption>';
    player.bindButton($('.ax-play', host));
    seekFrom($('.hv-stage', host), ex, player);
    $$('.ax-line', host).forEach(function (l) { l.addEventListener('click', function () { player.play(+l.getAttribute('data-start'), +l.getAttribute('data-end')); }); });
    wireMore(host);
    var head = $('.ax-head', host), time = $('.ax-time', host);
    player.listeners.push(function (t, playing) {
      head.style.left = (t / ex.duration * 100) + '%'; head.classList.toggle('is-on', playing || t > 0);
      time.textContent = f2(t) + ' / ' + f2(ex.duration) + ' s';
      markActive(host, t, playing);
    });
  })();

  /* ---------------- "Listen" section: all clips, all models ---------------- */
  (function () {
    var host = $('#listen-body'), chips = $('#listenChips');
    if (!host || !chips) return;
    var built = {};
    function build(i) {
      var ex = EX[i], player = new Player(ex);
      var box = document.createElement('div'); box.className = 'ax';
      var rows = '';
      ex.models.forEach(function (m) {
        var track = '';
        if (m.kind === 'label') {
          track = '<div class="ax-span ax-span--whole" style="left:0;width:100%;background:' + col(m.answer) + '" title="One label for the whole recording">' + esc(m.answer) + ' · whole recording</div>';
        } else {
          var spans = timelineSpans(m);
          var overlap = spans.some(function (a, x) { return spans.some(function (b, y) { return x < y && a.start < b.end && b.start < a.end; }); });
          spans.forEach(function (s, k) {
            if (s.start >= ex.duration) return;
            var point = s.end == null;
            var width = point ? '4px' : ((Math.min(s.end, ex.duration) - s.start) / ex.duration * 100) + '%';
            var lane = overlap ? (k % 2 === 0 ? ' ax-span--top' : ' ax-span--bottom') : '';
            var caption = point ? '' : esc(s.emotion);
            track += '<div class="ax-span' + lane + '" data-start="' + s.start + '" data-end="' + (point ? s.start : s.end) + '" style="left:' + (s.start / ex.duration * 100) + '%;width:' + width + ';background:' + col(s.emotion) + (point ? ';padding:0' : '') + '" title="' +
              esc(s.emotion + ' · ' + timing(s) + ' — click to play') + '">' + caption + '</div>';
          });
        }
        var hit = typeof m.hit === 'boolean' ? '<span class="ax-hit ax-hit--' + (m.hit ? 'yes' : 'no') + '">' + (m.hit ? '✓ finds “' + esc(ex.gold) + '”' : '✗ misses “' + esc(ex.gold) + '”') + '</span>' : '';
        rows += '<div class="ax-row"><div class="ax-lab">' + esc(m.name) + hit + '</div><div class="ax-track">' + track + '</div></div>';
      });
      var outs = '';
      ex.models.forEach(function (m) {
        outs += '<article class="ax-out" id="' + ex.id + '-output-' + ex.models.indexOf(m) + '"><header><h4>' + esc(m.name) + '</h4><span class="ax-pred">' + m.predicted.map(function (e) { return '<span class="hv-emo" style="background:' + col(e) + '">' + esc(e) + '</span>'; }).join(' ') + '</span></header>';
        if (m.kind === 'output') {
          outs += '<div class="ax-lines">' + m.spans.map(function (s) {
            var playable = s.start < ex.duration;
            var times = m.name === 'Audio-Reasoner' ? 'Start ' + f2(s.start) + ' s · Finish ' + f2(s.end) + ' s' : timing(s);
            var label = '<span class="tok tok--ts">' + times + '</span> ' + esc(s.text) + ' <span class="hv-emo" style="background:' + col(s.emotion) + '">' + esc(s.emotion) + '</span>';
            if (m.name === 'Audio-Flamingo-Next-Think') {
              label = '<span class="tok tok--sp">[speech]</span> ' + esc(s.text) +
                ' from <span class="tok tok--ts">&lt;|' + f2(s.start) + '|&gt;</span>s to <span class="tok tok--ts">&lt;|' + f2(s.end) + '|&gt;</span>s, ' +
                '<span class="tok tok--emo">[emotion]</span> <span class="hv-emo" style="background:' + col(s.emotion) + '">' + esc(s.emotion) + '</span>';
            }
            if (!playable) return '<div class="ax-line">' + label + ' · beyond clip</div>';
            return '<button type="button" class="ax-line" data-start="' + s.start + '" data-end="' + (s.end == null ? s.start : s.end) + '">' + label + '</button>';
          }).join('') + '</div>';
          if (m.spans.some(function (s) { return s.timingSource; })) {
            outs += '<p class="muted small">The two anger utterances use Audio-Reasoner timing.</p>';
          }
          outs += '<details><summary>Original model output</summary><div class="ax-raw">' + esc(m.output) + '</div></details>';
        } else if (m.kind === 'label') {
          outs += '<details><summary>Model reasoning</summary>' + m.reasoning.split(/\n\s*\n/).map(function (p) { return '<p>' + esc(p) + '</p>'; }).join('') + '</details>';
        } else {
          outs += '<div class="ax-lines">' + m.spans.map(spanLine).join('') + '</div>';
        }
        outs += '</article>';
      });
      box.innerHTML =
        '<div class="ax-grid">' +
          '<div class="ax-row ax-row--wave"><div class="ax-lab ax-lab--ctl"><button type="button" class="ax-play"></button><span class="ax-time">0.00 / ' + f2(ex.duration) + ' s</span></div>' +
          '<div class="ax-stage">' + ticksHTML(ex.duration) + '<div class="ax-wavewrap">' + waveSVG(ex, 900, 72, null) + '</div></div></div>' +
          '<div class="ax-row"><div class="ax-lab">Benchmark label<span class="ax-hit">one label per clip</span></div><div class="ax-track"><div class="ax-span ax-span--gold" style="left:0;width:100%;--c:' + col(ex.gold) + '">' + esc(ex.gold) + '</div></div></div>' +
          rows + '<i class="ax-head"></i>' +
        '</div>' +
        '<div class="ax-outs">' + outs + '</div>';
      player.bindButton($('.ax-play', box));
      $$('.ax-stage, .ax-track', box).forEach(function (el) { seekFrom(el, ex, player); });
      $$('.ax-line[data-start]', box).forEach(function (l) { l.addEventListener('click', function () { player.play(+l.getAttribute('data-start'), +l.getAttribute('data-end')); }); });
      wireMore(box);
      var head = $('.ax-head', box), time = $('.ax-time', box), bars = $$('.ax-bar', box);
      player.listeners.push(function (t, playing) {
        var f = t / ex.duration;
        head.style.setProperty('--p', f); head.classList.toggle('is-on', playing || t > 0);
        time.textContent = f2(t) + ' / ' + f2(ex.duration) + ' s';
        var cut = Math.floor(f * bars.length);
        bars.forEach(function (b, k) { b.classList.toggle('is-played', k < cut); });
        markActive(box, t, playing);
      });
      return { box: box, player: player };
    }
    function select(i, focus) {
      $$('.chip', chips).forEach(function (b, j) { b.setAttribute('aria-selected', String(i === j)); b.tabIndex = i === j ? 0 : -1; if (i === j && focus) b.focus(); });
      Object.keys(built).forEach(function (k) { built[k].player.pause(); built[k].box.hidden = true; });
      if (!built[i]) { built[i] = build(i); host.appendChild(built[i].box); }
      built[i].box.hidden = false;
    }
    EX.forEach(function (ex, i) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'chip'; b.setAttribute('role', 'tab');
      b.innerHTML = '<span class="dot" style="background:' + col(ex.gold) + '" aria-hidden="true"></span>Clip ' + (i + 1) + ' · ' + esc(ex.gold) + ' · ' + ex.duration.toFixed(1) + ' s';
      b.addEventListener('click', function () { select(i); });
      b.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); e.stopPropagation(); select((i + (e.key === 'ArrowRight' ? 1 : -1) + EX.length) % EX.length, true); }
      });
      chips.appendChild(b);
    });
    var initialClip = EX.findIndex(function (ex) { return location.hash === '#' + ex.id; });
    select(Math.max(0, initialClip));
    if (initialClip >= 0) chips.scrollIntoView({ block: 'center' });
  })();
})();
