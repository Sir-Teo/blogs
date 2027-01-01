// Figures for "Replaying a village raid".
//
// Every battle, route and result here was produced by Crown & Clan's own
// simulation (web-coc's GameModel, stepped at 20 Hz in Node; see
// _tools/web-coc-demo) on the project's own authored villages, and saved to
// /assets/data/web-coc-demo.json as positions, footprints and hit-point
// fractions. This page only plays them back; it draws no game art.
(function () {
  'use strict';

  var NS = 'http://www.w3.org/2000/svg';
  var DEF = { cannon: 1, archertower: 1, mortar: 1, airdefense: 1, wizardtower: 1, tesla: 1, bombtower: 1, airsweeper: 1 };
  var GOLD = { goldstorage: 1, goldmine: 1 };
  var ELIXIR = { elixirstorage: 1, collector: 1 };
  var TRAPS = { bomb: 1, airbomb: 1, springtrap: 1, giantbomb: 1, skeletontrap: 1, seekingairmine: 1 };
  var NAMES = {
    townhall: 'Town Hall', cannon: 'Cannon', archertower: 'Archer Tower', mortar: 'Mortar', airdefense: 'Air Defense',
    wizardtower: 'Wizard Tower', tesla: 'Hidden Tesla', bombtower: 'Bomb Tower', airsweeper: 'Air Sweeper',
    goldstorage: 'Gold Storage', goldmine: 'Gold Mine', elixirstorage: 'Elixir Storage', collector: 'Elixir Collector',
    barracks: 'Barracks', camp: 'Army Camp', builder: 'Builder’s Hut', laboratory: 'Laboratory', wall: 'Wall',
  };
  // Troops by their index in the game's troop list.
  var TROOP_STYLE = [
    { c: 'var(--t-barb)', r: 0.3 }, { c: 'var(--t-archer)', r: 0.27 }, { c: 'var(--t-giant)', r: 0.5 },
    { c: '#8b5cf6', r: 0.34 }, { c: 'var(--t-air)', r: 0.42 }, { c: '#65a30d', r: 0.28 }, { c: 'var(--t-wb)', r: 0.32 },
    { c: '#f472b6', r: 0.4 }, { c: 'var(--t-air)', r: 0.6 }, { c: '#334155', r: 0.55 },
  ];

  // ---- DOM helpers ---------------------------------------------------------
  function svg(tag, attrs, parent) {
    var n = document.createElementNS(NS, tag);
    for (var k in attrs) if (attrs[k] !== undefined && attrs[k] !== null) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  }
  function h(tag, attrs, children) {
    var n = document.createElement(tag);
    for (var k in attrs || {}) {
      var v = attrs[k];
      if (v === undefined || v === null) continue;
      if (k === 'class') n.className = v;
      else if (k === 'text') n.textContent = v;
      else if (k.slice(0, 2) === 'on') n.addEventListener(k.slice(2), v);
      else n.setAttribute(k, v);
    }
    (children || []).forEach(function (c) {
      if (c !== null && c !== undefined) n.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
    });
    return n;
  }
  function clear(n) { while (n.firstChild) n.removeChild(n.firstChild); }
  function tabs(label, options, value, onChange) {
    var wrap = h('div', { class: 'tabs', role: 'group', 'aria-label': label });
    var buttons = options.map(function (o) {
      var b = h('button', { type: 'button', 'aria-pressed': String(o[0] === value), text: o[1] });
      b.addEventListener('click', function () { select(o[0]); });
      wrap.appendChild(b);
      return b;
    });
    function select(v) {
      buttons.forEach(function (b, i) { b.setAttribute('aria-pressed', String(options[i][0] === v)); });
      onChange(v);
    }
    return { el: wrap, set: select };
  }
  var REDUCE = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var ICONS = { play: 'M5 3.5v9l7-4.5z', pause: 'M5 3.5v9M11 3.5v9', first: 'M11.5 4 7.5 8l4 4M4.5 4v8' };
  function iconButton(icon, label, onClick) {
    var b = h('button', { class: 'btn icon', type: 'button', 'aria-label': label, title: label, onclick: onClick });
    var s = svg('svg', { viewBox: '0 0 16 16', 'aria-hidden': 'true' }, b);
    var p = svg('path', { d: ICONS[icon] }, s);
    b.setIcon = function (name) { p.setAttribute('d', ICONS[name]); };
    return b;
  }
  function mount(fig) {
    var body = h('div', { class: 'fig-body' });
    fig.insertBefore(body, fig.querySelector('figcaption'));
    fig.classList.add('ready');
    return body;
  }
  function local(el, e, w, hgt) {
    var r = el.getBoundingClientRect();
    return [(e.clientX - r.left) / r.width * w, (e.clientY - r.top) / r.height * hgt];
  }
  function vlocal(v, e) {
    var r = v.el.getBoundingClientRect();
    return [v.bb.x + (e.clientX - r.left) / r.width * v.bb.w, v.bb.y + (e.clientY - r.top) / r.height * v.bb.h];
  }
  function onView(el, fn, leave) {
    if (!('IntersectionObserver' in window)) return;
    new IntersectionObserver(function (es) { if (es[0].isIntersecting) fn(); else if (leave) leave(); }, { threshold: 0.5 }).observe(el);
  }
  // Stops a clock while its figure is off screen, and carries on afterwards.
  function pauseOffscreen(fig, clock) {
    if (!('IntersectionObserver' in window)) return;
    new IntersectionObserver(function (es) {
      if (es[es.length - 1].isIntersecting) clock.resume(); else clock.suspend();
    }).observe(fig);
  }
  // A labelled 1..n slider: the keyboard's way to what the pointer picks on a drawing.
  function picker(label, n, onPick) {
    var input = h('input', { type: 'range', min: '1', max: String(n), step: '1', 'aria-label': label });
    var num = h('span', { class: 'fig-num' });
    input.addEventListener('input', function () { onPick(Number(input.value) - 1); });
    return {
      el: h('div', { class: 'transport' }, [h('span', { class: 'pick-label', text: label, 'aria-hidden': 'true' }), input, num]),
      show: function (i, text) {
        input.value = String(i + 1);
        input.setAttribute('aria-valuetext', (i + 1) + ' of ' + n + ', ' + text);
        num.textContent = (i + 1) + ' of ' + n;
      },
    };
  }
  // The deploy red zone: 1.5 tiles around every building except walls and traps.
  function drawZone(v, layout) {
    var g = svg('g', { class: 'zone' }, v.L.under);
    layout.forEach(function (b) {
      var f = family(b[0]);
      if (!f || f === 'wall') return;
      svg('rect', { x: b[1] - 1.5, y: b[2] - 1.5, width: b[3] + 3, height: b[3] + 3 }, g);
    });
  }
  function stars(n) {
    var s = h('span', { class: 'stars', 'aria-label': n + (n === 1 ? ' star' : ' stars') });
    for (var i = 0; i < 3; i++) s.appendChild(h('span', { class: i < n ? '' : 'off', text: '★' }));
    return s;
  }

  // ---- Village -------------------------------------------------------------
  function family(kind) {
    if (TRAPS[kind]) return null;
    if (kind === 'wall') return 'wall';
    if (kind === 'townhall') return 'th';
    if (DEF[kind]) return 'def';
    if (GOLD[kind]) return 'gold';
    if (ELIXIR[kind]) return 'elixir';
    return 'other';
  }
  function bounds(layout, pad) {
    var x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    layout.forEach(function (b) { x0 = Math.min(x0, b[1]); y0 = Math.min(y0, b[2]); x1 = Math.max(x1, b[1] + b[3]); y1 = Math.max(y1, b[2] + b[3]); });
    return { x: Math.max(0, x0 - pad), y: Math.max(0, y0 - pad), w: Math.min(48, x1 + pad) - Math.max(0, x0 - pad), h: Math.min(48, y1 + pad) - Math.max(0, y0 - pad) };
  }
  function makeVillage(layout, label, pad) {
    var bb = bounds(layout, pad === undefined ? 3.2 : pad);
    var el = svg('svg', { class: 'vil', viewBox: [bb.x, bb.y, bb.w, bb.h].join(' '), role: 'img', 'aria-label': label });
    svg('rect', { class: 'ground', x: bb.x, y: bb.y, width: bb.w, height: bb.h }, el);
    var g = svg('g', { class: 'gridl' }, el);
    var d = '';
    for (var x = Math.ceil(bb.x); x <= bb.x + bb.w; x++) d += 'M' + x + ' ' + bb.y + 'V' + (bb.y + bb.h);
    for (var y = Math.ceil(bb.y); y <= bb.y + bb.h; y++) d += 'M' + bb.x + ' ' + y + 'H' + (bb.x + bb.w);
    svg('path', { d: d }, g);
    var L = {};
    ['under', 'b', 'over', 'units', 'shots', 'pts', 'hits'].forEach(function (k) { L[k] = svg('g', {}, el); });
    var rects = layout.map(function (b) {
      var f = family(b[0]);
      if (!f) return null;
      var inset = f === 'wall' ? 0.12 : 0.14;
      var r = svg('rect', { class: 'b ' + f, x: b[1] + inset, y: b[2] + inset, width: b[3] - 2 * inset, height: b[3] - 2 * inset, rx: f === 'wall' ? 0.08 : 0.22 }, L.b);
      var t = svg('title', {}, r);
      t.textContent = NAMES[b[0]] || b[0];
      return { r: r, f: f, b: b };
    });
    return { el: el, L: L, rects: rects, bb: bb };
  }
  function setBuildingHp(v, i, hp) {
    var o = v.rects[i];
    if (!o) return;
    if (hp <= 0) o.r.setAttribute('class', 'b ' + o.f + ' dead');
    else {
      o.r.setAttribute('class', 'b ' + o.f);
      o.r.setAttribute('fill-opacity', String(0.35 + 0.65 * hp / 100));
    }
  }

  // A recorded battle, decoded for playback.
  function decodeRun(run, frameSeconds) {
    var units = run.units.map(function (u) {
      var xs = [], ys = [], x = 0, y = 0;
      for (var i = 0; i < u.xy.length; i += 2) {
        x += u.xy[i]; y += u.xy[i + 1];
        xs.push(x / 10); ys.push(y / 10);
      }
      return { id: u.id, k: u.k, f0: u.f0, xs: xs, ys: ys, hp: u.hp };
    });
    var byId = {};
    units.forEach(function (u) { byId[u.id] = u; });
    return { run: run, units: units, byId: byId, dt: frameSeconds, frames: run.frames, seconds: (run.frames - 1) * frameSeconds };
  }
  function hpAt(list, f) {
    var hp = 100;
    for (var i = 0; i < list.length; i += 2) { if (list[i] <= f) hp = list[i + 1]; else break; }
    return hp;
  }
  function unitAt(u, f) {
    var i = f - u.f0;
    if (i < 0 || i > u.xs.length - 1) return null;
    var a = Math.floor(i), b = Math.min(u.xs.length - 1, a + 1), t = i - a;
    return { x: u.xs[a] + (u.xs[b] - u.xs[a]) * t, y: u.ys[a] + (u.ys[b] - u.ys[a]) * t, hp: u.hp[a] };
  }
  function drawBattle(v, D, seconds, opts) {
    opts = opts || {};
    var f = Math.min(D.frames - 1, seconds / D.dt), fi = Math.floor(f);
    D.run.bhp.forEach(function (list, i) { setBuildingHp(v, i, hpAt(list, fi)); });
    clear(v.L.units);
    D.units.forEach(function (u) {
      var p = unitAt(u, f);
      if (!p) return;
      var st = TROOP_STYLE[u.k] || TROOP_STYLE[0];
      if (p.hp <= 0) return;
      svg('circle', { class: 'u', cx: p.x, cy: p.y, r: st.r, fill: st.c }, v.L.units);
    });
    clear(v.L.shots);
    var s = D.run.shots || [];
    for (var i = 0; i < s.length; i += 3) {
      if (Math.abs(s[i] - f) > 0.6) continue;
      var u = D.byId[s[i + 2]], b = v.rects[s[i + 1]];
      if (!u || !b) continue;
      var p = unitAt(u, f);
      if (!p) continue;
      svg('line', { class: 'shot', x1: b.b[1] + b.b[3] / 2, y1: b.b[2] + b.b[3] / 2, x2: p.x, y2: p.y }, v.L.shots);
    }
    if (opts.trails) {
      clear(v.L.under);
      D.units.forEach(function (u) {
        var n = Math.min(u.xs.length, Math.floor(f - u.f0) + 1);
        if (n < 2) return;
        var d = '';
        for (var j = 0; j < n; j++) d += (j ? 'L' : 'M') + u.xs[j].toFixed(2) + ' ' + u.ys[j].toFixed(2);
        svg('path', { class: 'trail ' + opts.trails + (opts.follow === u.id ? ' on' : opts.follow ? ' off' : ''), d: d }, v.L.under);
        var p = opts.follow === u.id && unitAt(u, f);
        if (p) svg('circle', { class: 'ring', cx: p.x, cy: p.y, r: 1 }, v.L.units);
      });
    }
    var sc = D.run.score;
    return { destruction: sc[fi * 2], stars: sc[fi * 2 + 1] };
  }
  function legend(items) {
    return h('div', { class: 'legend' }, items.map(function (it) {
      return h('span', {}, [h('i', { class: it[2] ? 'round' : '', style: 'background:' + it[1] }), it[0]]);
    }));
  }
  var BUILDING_LEGEND = [['Defense', 'var(--v-def)'], ['Town Hall', 'var(--v-th)'], ['Gold', 'var(--v-gold)'], ['Elixir', 'var(--v-elixir)'], ['Other', 'var(--v-other)'], ['Wall', 'var(--v-wall)']];
  var TROOP_LEGEND = [['Giant', 'var(--t-giant)', 1], ['Wall Breaker', 'var(--t-wb)', 1], ['Barbarian', 'var(--t-barb)', 1], ['Archer', 'var(--t-archer)', 1]];

  // A playback clock driven by requestAnimationFrame.
  // before(): called on a press of play; returns true when it has dealt with the press itself.
  function player(onTime, getEnd, before) {
    var state = { t: 0, playing: false, suspended: false, speed: 4, last: 0 };
    var raf = 0;
    function tick(now) {
      if (!state.playing) return;
      var dt = Math.max(0, Math.min(0.1, (now - state.last) / 1000));
      state.last = now;
      state.t = Math.min(getEnd(), state.t + dt * state.speed);
      onTime(state.t);
      if (state.t >= getEnd()) { stop(); return; }
      raf = requestAnimationFrame(tick);
    }
    function play() {
      if (state.t >= getEnd()) state.t = 0;
      state.playing = true;
      state.suspended = false;
      state.last = performance.now();
      if (btn) btn.setIcon('pause');
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(tick);
    }
    function stop() { state.playing = state.suspended = false; if (btn) btn.setIcon('play'); }
    function suspend() { if (state.playing) { stop(); state.suspended = true; } }
    function resume() { if (state.suspended) play(); }
    var btn = iconButton('play', 'Play or pause', function () { if (state.playing) stop(); else if (!before || !before()) play(); });
    return { state: state, play: play, stop: stop, suspend: suspend, resume: resume, button: btn, seek: function (t) { state.t = Math.max(0, Math.min(getEnd(), t)); onTime(state.t); } };
  }

  // =========================================================================
  // Where you attack from
  // =========================================================================
  function raid(fig, data) {
    var body = mount(fig);
    var R = data.raids[0];
    var layout = data.villages[R.index].layout;
    var v = makeVillage(layout, data.villages[R.index].name + ': twelve landing points around the village');
    var runs = R.runs.map(function (r) { return decodeRun(r, 0.4); });
    var best = R.runs.filter(function (r) { return r.stars === 3; }).length;
    // i: the raid on show, or -1 before the first landing. known: raids watched to the end.
    var state = { i: -1, known: {} };
    var say = h('p', { class: 'coc-say', 'aria-live': 'polite' });
    var score = h('div', { class: 'score' });
    var pick = picker('Landing point', R.runs.length, function (i) { select(i, true); });
    var counter = h('span', { class: 'fig-num' });
    var slider = h('input', { type: 'range', min: '0', max: '100', step: '0.1', 'aria-label': 'Battle time' });
    var W = 360, H = 120, P = { l: 38, r: 6, t: 8, b: 18 };
    var maxT = Math.max.apply(null, runs.map(function (r) { return r.seconds; }));
    var chart = svg('svg', { class: 'dchart', viewBox: '0 0 ' + W + ' ' + H, role: 'img', 'aria-label': 'Destruction over time for each landing point' });
    var gx = function (t) { return P.l + (W - P.l - P.r) * t / maxT; };
    var gy = function (d) { return P.t + (H - P.t - P.b) * (1 - d / 100); };
    [50, 100].forEach(function (d) {
      svg('line', { class: 'mark', x1: P.l, x2: W - P.r, y1: gy(d), y2: gy(d) }, chart);
      svg('text', { x: P.l - 5, y: gy(d) + 3.5, 'text-anchor': 'end' }, chart).textContent = d + '%';
    });
    svg('text', { x: W - P.r, y: H - 3, 'text-anchor': 'end' }, chart).textContent = Math.round(maxT) + ' s';
    svg('text', { x: P.l, y: H - 3 }, chart).textContent = '0';
    var lines = [];
    var curves = runs.map(function (D) {
      var pts = [];
      for (var f = 0; f < D.frames; f++) pts.push(gx(f * D.dt).toFixed(1) + ',' + gy(D.run.score[f * 2]).toFixed(1));
      lines.push(pts);
      return svg('polyline', { class: 'other', points: pts.join(' ') }, chart);
    });
    var cursor = svg('line', { class: 'cursor', y1: P.t, y2: H - P.b }, chart);

    var clock = player(function (t) { show(t); }, function () { return state.i < 0 ? 0 : runs[state.i].seconds; }, function () {
      if (state.i >= 0) return false;
      select(0, true);
      return true;
    });
    function scrubTo(t) { if (state.i < 0) select(0, false); clock.stop(); clock.seek(t); }
    slider.addEventListener('input', function () { var part = Number(slider.value) / 100; scrubTo(part * runs[Math.max(0, state.i)].seconds); });
    var scrub = function (e) { var p = local(chart, e, W, H); scrubTo((p[0] - P.l) / (W - P.l - P.r) * maxT); };
    chart.addEventListener('pointerdown', function (e) { chart.setPointerCapture(e.pointerId); scrub(e); });
    chart.addEventListener('pointermove', function (e) { if (e.buttons) scrub(e); });

    drawZone(v, layout);
    // Landing points. Each shows a question mark until its raid has been watched,
    // then its stars. Hovering over a known one previews its curve.
    R.runs.forEach(function (r, i) {
      var dot = svg('circle', { class: 'pt', cx: r.at[0], cy: r.at[1], r: 0.85 }, v.L.pts);
      var mark = svg('text', { class: 'ptl', x: r.at[0] }, v.L.pts);
      var hit = svg('circle', { class: 'hit', cx: r.at[0], cy: r.at[1], r: 2.1 }, v.L.hits);
      runs[i].title = svg('title', {}, hit);
      hit.addEventListener('click', function () { select(i, true); });
      hit.addEventListener('pointerenter', function () { if (i !== state.i && state.known[i]) curves[i].setAttribute('class', 'pre'); });
      hit.addEventListener('pointerleave', function () { if (i !== state.i && state.known[i]) curves[i].setAttribute('class', 'other'); });
      runs[i].dot = dot;
      runs[i].mark = mark;
      runs[i].below = r.at[1] + 2 <= v.bb.y + v.bb.h;
    });

    function result(r) { return r.stars + (r.stars === 1 ? ' star, ' : ' stars, ') + r.destruction + '% in ' + r.seconds.toFixed(0) + ' s'; }
    function found() { return R.runs.filter(function (r, i) { return r.stars === 3 && state.known[i]; }).length; }
    function paintPoints() {
      R.runs.forEach(function (r, j) {
        var D = runs[j], known = state.known[j];
        D.dot.setAttribute('class', 'pt' + (known ? ' s' + r.stars : '') + (j === state.i ? ' on' : ''));
        D.mark.textContent = known ? r.stars + '★' : '?';
        D.mark.setAttribute('y', r.at[1] + (known ? D.below ? 1.55 : -1.4 : 0.05));
        D.title.textContent = known ? r.stars + (r.stars === 1 ? ' star, ' : ' stars, ') + r.destruction + '%' : 'Land here';
        curves[j].setAttribute('class', j === state.i ? 'this' : 'other');
        curves[j].style.display = known || j === state.i ? '' : 'none';
      });
      var all = R.runs.every(function (r, j) { return state.known[j]; });
      reveal.textContent = all ? 'Hide the results' : 'Show all twelve results';
      reveal.all = all;
    }
    function tell(ended) {
      var n = found();
      if (state.i < 0 || (!ended && reveal.all)) say.textContent = reveal.all ? best + ' of the twelve places win all three stars. Tap one to watch its raid.' : 'Tap a question mark to land the army there. Can you find a place that wins all three stars?';
      else if (!ended) say.textContent = 'The black dots are the Giants. Which building do they reach first?';
      else say.textContent = result(R.runs[state.i]) + '. ' + (reveal.all ? best + ' of the twelve places win all three.' : 'You have found ' + n + ' of the ' + best + ' places that win all three stars.');
    }
    function show(t) {
      var D = runs[state.i], s = { destruction: 0, stars: 0 }, end = 0;
      if (D) { s = drawBattle(v, D, t); end = D.seconds; }
      else { clear(v.L.units); clear(v.L.shots); layout.forEach(function (b, j) { setBuildingHp(v, j, 100); }); }
      var ended = !!D && t >= end - 1e-6;
      slider.value = String(end ? 100 * t / end : 0);
      counter.textContent = t.toFixed(1) + ' s';
      cursor.setAttribute('x1', gx(Math.min(t, end))); cursor.setAttribute('x2', gx(Math.min(t, end)));
      clear(score);
      score.appendChild(h('span', { class: 'pct', text: s.destruction + '%' }));
      score.appendChild(stars(s.stars));
      score.appendChild(h('span', { class: 'time', text: ended ? 'final, ' + end.toFixed(0) + ' s' + (D.run.ended ? ', ended by hand' : '') : 'at ' + t.toFixed(0) + ' s' }));
      // A raid that hasn't been watched to the end draws its curve as it goes.
      if (D) curves[state.i].setAttribute('points', (state.known[state.i] || ended ? lines[state.i] : lines[state.i].slice(0, Math.floor(t / D.dt) + 1)).join(' '));
      if (ended && !state.known[state.i]) { state.known[state.i] = true; paintPoints(); }
      if (ended !== state.ended) { state.ended = ended; tell(ended); if (D) pick.show(state.i, state.known[state.i] ? result(D.run) : 'not tried yet'); }
    }
    function select(i, autoplay) {
      state.i = i;
      state.ended = null;
      chart.appendChild(curves[i]);
      chart.appendChild(cursor);
      paintPoints();
      clock.stop();
      if (autoplay && !REDUCE) { clock.seek(0); clock.play(); } else clock.seek(autoplay ? runs[i].seconds : 0);
    }

    var reveal = h('button', { class: 'btn', type: 'button', onclick: function () {
      var on = !reveal.all;
      state.known = {};
      if (on) R.runs.forEach(function (r, i) { state.known[i] = true; });
      else { clock.stop(); state.i = -1; }
      paintPoints();
      state.ended = null;
      if (on && state.i < 0) tell(false); else clock.seek(on ? clock.state.t : 0);
      if (!on) pick.show(0, 'not tried yet');
    } });
    var speedTabs = tabs('Speed', [['2', '2×'], ['4', '4×'], ['8', '8×']], '4', function (s) { clock.state.speed = Number(s); });
    body.appendChild(say);
    body.appendChild(h('div', { class: 'two' }, [
      h('div', { class: 'col' }, [v.el, h('div', { class: 'transport' }, [clock.button, slider, counter])]),
      h('div', { class: 'col' }, [
        score, pick.el, chart,
        h('div', { class: 'fig-controls', style: 'margin:0' }, [reveal, h('span', { class: 'fig-num', text: 'Speed' }), speedTabs.el]),
        legend(TROOP_LEGEND), legend(BUILDING_LEGEND),
      ]),
    ]));
    paintPoints();
    show(0);
    pick.show(0, 'not tried yet');
    pauseOffscreen(fig, clock);

    fig.coc = {
      set: function (o) {
        if (o.point !== undefined) select(Number(o.point), true);
        if (o.reveal && !reveal.all) reveal.click();
      },
    };
  }

  // =========================================================================
  // Routes through walls
  // =========================================================================
  function paths(fig, data) {
    var body = mount(fig);
    var P = data.paths;
    var layout = data.villages[P.index].layout;
    var v = makeVillage(layout, data.villages[P.index].name + ': routes from the edge');
    var walls = {};
    layout.forEach(function (b) { if (b[0] === 'wall') walls[b[1] + ',' + b[2]] = 1; });
    // Open on a Giant route that breaks a wall: the thing the figure is about.
    var firstBreach = Math.max(0, P.routes.giant.findIndex(function (r) { return r.walls > 0; }));
    var state = { troop: 'giant', i: firstBreach, t: 0, visible: false, last: null, raf: 0 };
    var read = h('div', { class: 'ring-sum' });
    var pick = picker('Starting point', P.routes.giant.length, function (i) { state.i = i; drawOne(); });
    var faint = svg('g', {}, v.L.under), live = svg('g', {}, v.L.over), dots = svg('g', {}, v.L.pts);
    var walker = svg('circle', { class: 'walker', r: 0.5 }, v.L.units);
    var pts = [];

    function drawAll() {
      var routes = P.routes[state.troop];
      clear(faint); clear(dots);
      routes.forEach(function (r, i) {
        svg('polyline', { class: 'route faint', points: [r.s].concat(r.p).map(function (p) { return p[0] + ',' + p[1]; }).join(' ') }, faint);
        svg('circle', { class: 'start', cx: r.s[0], cy: r.s[1], r: 0.2, opacity: 0.5 }, dots);
      });
      drawOne();
    }
    function drawOne() {
      var routes = P.routes[state.troop];
      var r = routes[state.i];
      var t = layout[r.t];
      clear(live);
      svg('rect', { class: 'tgt', x: t[1] - 0.1, y: t[2] - 0.1, width: t[3] + 0.2, height: t[3] + 0.2, rx: 0.3 }, live);
      pts = [r.s].concat(r.p);
      svg('polyline', { class: 'route', points: pts.map(function (p) { return p[0] + ',' + p[1]; }).join(' ') }, live);
      svg('circle', { class: 'start', cx: r.s[0], cy: r.s[1], r: 0.45 }, live);
      var crossed = 0;
      r.p.forEach(function (p) {
        if (walls[Math.floor(p[0]) + ',' + Math.floor(p[1])]) { crossed++; svg('rect', { class: 'breach', x: Math.floor(p[0]) + 0.05, y: Math.floor(p[1]) + 0.05, width: 0.9, height: 0.9 }, live); }
      });
      var through = routes.filter(function (x) { return x.walls > 0; }).length;
      var way = (NAMES[t[0]] || t[0]) + (crossed ? ', through ' + crossed + (crossed === 1 ? ' wall' : ' walls') : ', around the walls');
      pick.show(state.i, way);
      read.textContent = way + ' · ' + through + ' of ' + routes.length + ' routes break a wall';
      state.t = 0;
    }
    // A troop walking the route, at a steady pace, again and again.
    function walk(now) {
      if (!state.visible) { state.last = null; return; }
      var dt = state.last === null ? 0 : Math.max(0, Math.min(0.1, (now - state.last) / 1000));
      state.last = now;
      var len = 0, seg = [];
      for (var i = 1; i < pts.length; i++) { var d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(d); len += d; }
      state.t = (state.t + dt * 3) % (len + 2);
      var at = Math.min(state.t, len), k = 0;
      while (k < seg.length && at > seg[k]) { at -= seg[k]; k++; }
      var p = k >= seg.length ? pts[pts.length - 1] : [pts[k][0] + (pts[k + 1][0] - pts[k][0]) * at / (seg[k] || 1), pts[k][1] + (pts[k + 1][1] - pts[k][1]) * at / (seg[k] || 1)];
      walker.setAttribute('cx', p[0]); walker.setAttribute('cy', p[1]);
      walker.setAttribute('fill', state.troop === 'giant' ? 'var(--t-giant)' : state.troop === 'goblin' ? '#65a30d' : 'var(--t-barb)');
      state.raf = requestAnimationFrame(walk);
    }
    function nearest(e) {
      var q = vlocal(v, e), routes = P.routes[state.troop], best = state.i, bd = Infinity;
      routes.forEach(function (r, i) { var d = Math.hypot(r.s[0] - q[0], r.s[1] - q[1]); if (d < bd) { bd = d; best = i; } });
      if (best !== state.i) { state.i = best; drawOne(); }
    }
    v.el.addEventListener('pointermove', nearest);
    v.el.addEventListener('pointerdown', nearest);
    v.el.style.cursor = 'crosshair';
    onView(v.el, function () { if (!state.visible && !REDUCE) { state.visible = true; cancelAnimationFrame(state.raf); state.raf = requestAnimationFrame(walk); } }, function () { state.visible = false; });
    var troopTabs = tabs('Troop', [['barbarian', 'Barbarian'], ['giant', 'Giant'], ['goblin', 'Goblin']], state.troop, function (t) { state.troop = t; drawAll(); });
    body.appendChild(h('div', { class: 'fig-controls' }, [troopTabs.el, h('span', { class: 'grow' }), read]));
    body.appendChild(v.el);
    body.appendChild(h('div', { style: 'margin-top:10px' }, [pick.el]));
    body.appendChild(h('div', { style: 'margin-top:10px' }, [legend(BUILDING_LEGEND)]));
    drawAll();
    fig.coc = { set: function (o) { if (o.troop) troopTabs.set(o.troop); if (o.start !== undefined) { state.i = Number(o.start); drawOne(); } } };
  }

  // =========================================================================
  // One army against twelve villages
  // =========================================================================
  function sweep(fig, data) {
    var body = mount(fig);
    var S = data.sweep;
    var n = data.villages.length;
    var chart = svg('svg', { class: 'sweep', role: 'img', 'aria-label': 'Destruction by village for three armies' });
    var bars = [], picked = 5;
    // A narrow screen shrinks the drawing to half, so its words are twice as large there and need more room.
    var narrow = window.matchMedia('(max-width: 560px)');
    function drawChart() {
      var small = narrow.matches, W = 640, H = small ? 300 : 228, P = small ? { l: 66, r: 8, t: 14, b: 76 } : { l: 36, r: 8, t: 12, b: 38 };
      clear(chart);
      bars = [];
      chart.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
      var cw = (W - P.l - P.r) / n;
      var gx = function (i) { return P.l + cw * (i + 0.5); };
      var gy = function (d) { return P.t + (H - P.t - P.b) * (1 - d / 100); };
      [0, 50, 100].forEach(function (d) {
        svg('line', { class: 'gl', x1: P.l, x2: W - P.r, y1: gy(d), y2: gy(d) }, chart);
        svg('text', { x: P.l - 6, y: gy(d) + (small ? 8 : 3.5), 'text-anchor': 'end' }, chart).textContent = d + '%';
      });
      for (var i = 0; i < n; i++) {
        bars.push(svg('rect', { class: 'bar', x: P.l + cw * i + 2, y: P.t, width: cw - 4, height: H - P.t - P.b, rx: 3, opacity: 0 }, chart));
        svg('text', { x: gx(i), y: H - (small ? 42 : 20), 'text-anchor': 'middle' }, chart).textContent = String(i + 1);
      }
      svg('text', { class: 'axis', x: W - P.r, y: H - (small ? 10 : 4), 'text-anchor': 'end' }, chart).textContent = 'village, easiest to hardest';
      S.forEach(function (a, ai) {
        var pts = a.results.map(function (r, i) { return gx(i).toFixed(1) + ',' + gy(r.destruction).toFixed(1); });
        svg('polyline', { class: 'ln a' + ai, points: pts.join(' ') }, chart);
        a.results.forEach(function (r, i) { svg('circle', { class: 'dt a' + ai, cx: gx(i), cy: gy(r.destruction), r: small ? 5 : 3 }, chart); });
      });
      for (var j = 0; j < n; j++) (function (j) {
        var hit = svg('rect', { class: 'hit', x: P.l + cw * j, y: 0, width: cw, height: H }, chart);
        hit.addEventListener('pointerenter', function () { select(j); });
        hit.addEventListener('click', function () { select(j); });
      })(j);
      markBar(picked);
    }
    function markBar(i) {
      bars.forEach(function (b, j) { b.setAttribute('opacity', j === i ? '1' : '0'); b.setAttribute('class', j === i ? 'bar on' : 'bar'); });
    }
    var side = h('div', { class: 'sweep-side' });
    var thumb = h('div');
    var info = h('div');
    side.appendChild(thumb);
    side.appendChild(info);
    var pick = picker('Village', n, function (i) { select(i); });
    function select(i) {
      pick.show(i, data.villages[i].name + ': ' + S.map(function (a) {
        var r = a.results[i];
        return a.name + ' ' + r.stars + (r.stars === 1 ? ' star, ' : ' stars, ') + r.destruction + '%';
      }).join('; '));
      picked = i;
      markBar(i);
      clear(thumb);
      var vv = makeVillage(data.villages[i].layout, data.villages[i].name, 1.2);
      thumb.appendChild(vv.el);
      clear(info);
      info.appendChild(h('div', { class: 'sweep-name' }, [(i + 1) + '. ' + data.villages[i].name, h('small', { text: data.villages[i].difficulty + ' · ' + data.villages[i].layout.filter(function (b) { return DEF[b[0]]; }).length + ' defenses, ' + data.villages[i].layout.filter(function (b) { return b[0] === 'wall'; }).length + ' walls' })]));
      var tb = h('tbody');
      S.forEach(function (a, ai) {
        var r = a.results[i];
        tb.appendChild(h('tr', {}, [
          h('td', {}, [h('span', { class: 'swatch', style: 'background:' + ['var(--fg-3)', 'var(--fg)', 'var(--accent)'][ai] }), a.name]),
          h('td', { class: 'r' }, [stars(r.stars)]),
          h('td', { class: 'r', text: r.destruction + '%' }),
          h('td', { class: 'r', text: r.seconds.toFixed(0) + ' s' + (r.ended ? '*' : '') }),
        ]));
      });
      info.appendChild(h('table', {}, [tb]));
    }
    drawChart();
    if (narrow.addEventListener) narrow.addEventListener('change', drawChart);
    body.appendChild(chart);
    body.appendChild(h('div', { style: 'margin:10px 0' }, [pick.el]));
    body.appendChild(legend(S.map(function (a, ai) { return [a.name + ': ' + Object.keys(a.army).map(function (k) { return a.army[k] + ' ' + troopName(data, k); }).join(', ') + ', level ' + a.level, ['var(--fg-3)', 'var(--fg)', 'var(--accent)'][ai]]; })));
    body.appendChild(side);
    select(5);
    fig.coc = { set: function (o) { if (o.village !== undefined) select(Number(o.village)); } };
  }
  function troopName(data, key) {
    var map = { swordsman: 'Barbarians', archer: 'Archers', giant: 'Giants', wizard: 'Wizards', balloon: 'Balloons', dragon: 'Dragons', wallbreaker: 'Wall Breakers' };
    return map[key] || key;
  }

  // =========================================================================
  // The same raid at two step sizes
  // =========================================================================
  function determinism(fig, data) {
    var body = mount(fig);
    var T = data.determinism;
    var layout = data.villages[T.index].layout;
    var fine = decodeRun(T.fine, 0.4), coarse = decodeRun(T.coarse, 0.8);
    var a = makeVillage(layout, 'The raid stepped every 0.05 s');
    var b = makeVillage(layout, 'The same raid stepped every 0.1 s');
    var capA = h('p', { class: 'cap' }), capB = h('p', { class: 'cap' });
    var say = h('p', { class: 'coc-say', 'aria-live': 'polite' });
    var follow = null;
    var end = Math.max(fine.seconds, coarse.seconds);
    var counter = h('span', { class: 'fig-num' });
    var slider = h('input', { type: 'range', min: '0', max: String(end), step: '0.05', 'aria-label': 'Battle time' });
    var clock = player(function (t) { show(t); }, function () { return end; });
    slider.addEventListener('input', function () { clock.stop(); clock.seek(Number(slider.value)); });
    function show(t) {
      var sa = drawBattle(a, fine, Math.min(t, fine.seconds), { trails: 'a', follow: follow });
      var sb = drawBattle(b, coarse, Math.min(t, coarse.seconds), { trails: 'b', follow: follow });
      slider.value = String(t);
      drawTape(t);
      tell(t);
      counter.textContent = t.toFixed(1) + ' s';
      capA.innerHTML = '';
      capA.appendChild(h('b', { text: 'Every 0.05 s' }));
      capA.appendChild(document.createTextNode((window.zhT ? '：' : ': ') + sa.destruction + '%' + (t >= fine.seconds ? ', done at ' + T.fine.seconds + ' s' : '')));
      capB.innerHTML = '';
      capB.appendChild(h('b', { text: 'Every 0.1 s' }));
      capB.appendChild(document.createTextNode((window.zhT ? '：' : ': ') + sb.destruction + '%' + (t >= coarse.seconds ? ', done at ' + T.coarse.seconds + ' s' : '')));
    }
    // Where the followed troop is on each board, and how far apart the two are.
    function tell(t) {
      var text = 'Tap a troop on either board to follow it on both.';
      if (follow) {
        var p = unitAt(fine.byId[follow], Math.min(t, fine.seconds) / fine.dt), q = unitAt(coarse.byId[follow], Math.min(t, coarse.seconds) / coarse.dt);
        var name = ['Barbarian', 'Archer', 'Giant'][fine.byId[follow].k];
        if (!p || !q) text = 'This ' + name + ' has not landed yet. Press play.';
        else if (p.hp <= 0 && q.hp <= 0) text = 'This ' + name + ' has fallen on both boards.';
        else if (p.hp <= 0 || q.hp <= 0) text = 'This ' + name + ' has fallen on one board and is still fighting on the other.';
        else text = 'This ' + name + ' is ' + Math.hypot(p.x - q.x, p.y - q.y).toFixed(1) + ' tiles from where it stands on the other board.';
      }
      if (say.textContent !== text) say.textContent = text;
    }
    [[a, fine], [b, coarse]].forEach(function (pair) {
      var v = pair[0], D = pair[1];
      v.el.style.cursor = 'crosshair';
      v.el.addEventListener('click', function (e) {
        var q = vlocal(v, e), f = Math.min(D.frames - 1, clock.state.t / D.dt), near = null, far = 2.5;
        D.units.forEach(function (u) {
          var p = unitAt(u, f), d = p && p.hp > 0 ? Math.hypot(p.x - q[0], p.y - q[1]) : Infinity;
          if (d < far) { far = d; near = u.id; }
        });
        follow = near;
        show(clock.state.t);
      });
    });
    // The recording itself: a mark for every action and a line for every step.
    var TW = 640, TH = 80, tape = svg('svg', { class: 'tape', viewBox: '0 0 ' + TW + ' ' + TH, role: 'img', 'aria-label': 'The whole recording: every action and every step, in order' });
    var tx = function (t) { return 4 + (TW - 8) * t / end; }, KIND = { swordsman: 0, archer: 1, giant: 2 };
    svg('text', { x: 4, y: 17 }, tape).textContent = T.replay.actions + ' actions';
    svg('text', { x: 4, y: 76 }, tape).textContent = T.replay.steps + ' step sizes';
    var d = '';
    for (var k = 0; k < T.replay.steps; k++) d += 'M' + tx(k * 0.05).toFixed(1) + ' 46v9';
    svg('path', { class: 'steps', d: d }, tape);
    T.replay.at.forEach(function (at, i) {
      var st = TROOP_STYLE[KIND[T.replay.kinds[i]]], x = tx(at * 0.05);
      if (st) svg('rect', { x: x - 1.2, y: 26, width: 2.4, height: 12, fill: st.c }, tape);
      else svg('rect', { class: 'end', x: x - 2, y: 22, width: 4, height: 16 }, tape);
    });
    var head = svg('line', { class: 'head', y1: 23, y2: 57 }, tape);
    function drawTape(t) { head.setAttribute('x1', tx(Math.min(t, end))); head.setAttribute('x2', tx(Math.min(t, end))); }
    function scrub(e) { clock.stop(); clock.seek((local(tape, e, TW, TH)[0] - 4) / (TW - 8) * end); }
    tape.addEventListener('pointerdown', function (e) { tape.setPointerCapture(e.pointerId); scrub(e); });
    tape.addEventListener('pointermove', function (e) { if (e.buttons) scrub(e); });
    var facts = h('dl', { class: 'facts' });
    [
      ['Steps', T.fine.ticks + ' against ' + T.coarse.ticks],
      ['Battle length', T.fine.seconds + ' s against ' + T.coarse.seconds + ' s'],
      ['Final state hash', h('code', { text: T.fine.hash + ' / ' + T.coarse.hash })],
      ['Same input, run again', T.rerunHash === T.fine.hash ? 'identical' : 'differs'],
      ['Replayed from the recording', T.replayHash === T.fine.hash ? 'identical' : 'differs'],
      ['Recording', T.replay.actions + ' actions, ' + T.replay.steps + ' step sizes, ' + (T.replay.bytes / 1024).toFixed(1) + ' KB'],
    ].forEach(function (r) { facts.appendChild(h('div', {}, [h('dt', { text: r[0] }), h('dd', {}, [r[1]])])); });
    body.appendChild(say);
    body.appendChild(h('div', { class: 'pair' }, [h('div', {}, [a.el, capA]), h('div', {}, [b.el, capB])]));
    body.appendChild(h('div', { class: 'transport', style: 'margin-top:12px' }, [clock.button, slider, counter]));
    body.appendChild(tape);
    body.appendChild(legend([TROOP_LEGEND[0], TROOP_LEGEND[2], TROOP_LEGEND[3]]));
    body.appendChild(facts);
    show(0);
    var played = false;
    onView(a.el, function () { if (!played && !REDUCE) { played = true; clock.play(); } });
    pauseOffscreen(fig, clock);
    fig.coc = { set: function (o) { if (o.unit !== undefined) follow = Number(o.unit); if (o.time !== undefined) { played = true; clock.stop(); clock.seek(Number(o.time)); } } };
  }

  // ---- Boot ------------------------------------------------------------------
  var waiting = {}; // what a link asked of a figure that has no data yet
  function boot() {
    var ids = ['coc-raid', 'coc-paths', 'coc-sweep', 'coc-det'];
    var figs = ids.map(function (id) { return document.getElementById(id); }).filter(Boolean);
    if (!figs.length) return;
    fetch(figs[0].getAttribute('data-src')).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    }).then(function (data) {
      var builders = { 'coc-raid': raid, 'coc-paths': paths, 'coc-sweep': sweep, 'coc-det': determinism };
      figs.forEach(function (fig) { builders[fig.id](fig, data); if (waiting[fig.id]) fig.coc.set(waiting[fig.id]); });
    }).catch(function (err) {
      console.error(err);
      figs.forEach(function (fig) { if (!fig.coc) window.figureFailed(fig); });
    });
  }

  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a.act');
    if (!a) return;
    var fig = document.querySelector(a.getAttribute('href'));
    if (!fig) return;
    if (!fig.coc) { waiting[fig.id] = Object.assign({}, a.dataset); return; }
    e.preventDefault();
    fig.coc.set(Object.assign({}, a.dataset));
    var r = fig.getBoundingClientRect();
    if (r.top < 0 || r.bottom > window.innerHeight) fig.scrollIntoView({ behavior: REDUCE ? 'auto' : 'smooth', block: 'start' });
  });

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
