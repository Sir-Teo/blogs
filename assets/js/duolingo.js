/* Seven interactive SVG figures for the Duolingo export post. Zero dependencies. */
(function () {
  'use strict';
  const first = document.getElementById('duo-run');
  if (!first) return;

  // ----------------------------------------------------------------- helpers
  const $ = (s, e = document) => e.querySelector(s);
  const all = (s, e = document) => [...e.querySelectorAll(s)];
  const num = (n, d = 0) => Number(n).toLocaleString('en-US', { maximumFractionDigits: d, minimumFractionDigits: d });
  const isZh = document.documentElement.lang.startsWith('zh'), L = (en, zh) => isZh ? zh : en;
  const pct = (n, d = 0) => num(n * 100, d) + '%';
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const DAY = 864e5;
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const WD = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const ms = s => Date.parse(s.slice(0, 10) + 'T00:00:00Z');
  const iso = t => new Date(t).toISOString().slice(0, 10);
  const fmt = (s, yr = true) => {
    const d = new Date(ms(s));
    return `${MON[d.getUTCMonth()]} ${d.getUTCDate()}${yr ? ', ' + d.getUTCFullYear() : ''}`;
  };
  const hourLabel = h => h === 0 ? '12 am' : h < 12 ? h + ' am' : h === 12 ? 'noon' : (h - 12) + ' pm';
  const f = v => (Math.round(v * 10) / 10).toString();
  const text = (x, y, s, cls = '', anchor = 'start') => `<text x="${f(x)}" y="${f(y)}" class="${cls}" text-anchor="${anchor}">${s}</text>`;
  const line = (x1, y1, x2, y2, cls = 'grid') => `<line x1="${f(x1)}" y1="${f(y1)}" x2="${f(x2)}" y2="${f(y2)}" class="${cls}"/>`;
  const rect = (x, y, w, h, cls = '', extra = '') => `<rect x="${f(x)}" y="${f(y)}" width="${f(Math.max(0, w))}" height="${f(Math.max(0, h))}" class="${cls}" ${extra}/>`;
  const circle = (x, y, r, cls = '', extra = '') => `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" class="${cls}" ${extra}/>`;
  const svg = (w, h, label, body) => `<svg class="duo-chart" viewBox="0 0 ${Math.round(w)} ${Math.round(h)}" role="img" aria-label="${label}">${body}</svg>`;
  const tabs = (name, items, cur) => `<div class="tabs" role="group" aria-label="${name}">${items.map(([id, l]) => `<button type="button" data-choice="${id}" aria-pressed="${id === cur}">${l}</button>`).join('')}</div>`;
  const legend = items => `<div class="duo-legend">${items.map(([c, l]) => `<span class="${c}"><i aria-hidden="true"></i>${l}</span>`).join('')}</div>`;

  function shell(fig, controlsHtml = '') {
    const el = document.createElement('div');
    el.className = 'duo-body';
    el.innerHTML = `<div class="fig-controls">${controlsHtml}<span class="fig-num"></span></div><div class="duo-view"></div><p class="duo-readout" aria-live="polite"></p>`;
    fig.insertBefore(el, $('figcaption', fig));
    fig.classList.add('ready');
    return { el, bar: $('.fig-controls', el), summary: $('.fig-num', el), view: $('.duo-view', el), out: $('.duo-readout', el) };
  }
  function bindTabs(el, fn) {
    all('[data-choice]', el).forEach(b => b.addEventListener('click', () => fn(b.dataset.choice)));
  }
  function press(el, v) {
    all('[data-choice]', el).forEach(b => b.setAttribute('aria-pressed', String(b.dataset.choice === v)));
  }
  function observe(el, draw) {
    let old = 0;
    new ResizeObserver(es => {
      const w = Math.round(es[0].contentRect.width);
      if (w > 0 && w !== old) { old = w; draw(); }
    }).observe(el);
  }
  const width = el => Math.max(280, Math.round(el.getBoundingClientRect().width));
  function local(view, ev) {
    const s = $('svg', view), r = s.getBoundingClientRect(), vb = s.viewBox.baseVal;
    return [(ev.clientX - r.left) * vb.width / r.width, (ev.clientY - r.top) * vb.height / r.height];
  }
  // When the page scrolls under a resting mouse, browsers send pointer events at the
  // same spot. Ignoring them keeps the selection a prose link has just made.
  let lastX = null, lastY = null;
  const resting = ev => ev.clientX === lastX && ev.clientY === lastY;
  for (const type of ['pointermove', 'pointerdown']) {
    document.addEventListener(type, ev => { lastX = ev.clientX; lastY = ev.clientY; });
  }
  function hover(view, pick) {
    view.addEventListener('pointermove', ev => {
      if (!resting(ev) && $('svg', view)) pick(...local(view, ev), ev);
    });
    view.addEventListener('click', ev => { if ($('svg', view)) pick(...local(view, ev), ev); });
  }
  function keys(view, name, step) {
    view.tabIndex = 0;
    view.setAttribute('role', 'group');
    view.setAttribute('aria-label', `${name}. Use left and right arrow keys to step through the data.`);
    view.addEventListener('keydown', ev => {
      if (ev.altKey || ev.ctrlKey || ev.metaKey || ev.shiftKey) return;
      const d = { ArrowLeft: -1, ArrowRight: 1, ArrowDown: -1, ArrowUp: 1 }[ev.key];
      if (d) { ev.preventDefault(); step(d); }
    });
  }

  // ------------------------------------------------ Figure 1: the whole run
  function run(fig, D) {
    const weeks = D.weeks, total = weeks.reduce((a, w) => a + w.xp, 0);
    const y2024 = weeks.filter(w => w.week.startsWith('2024')).reduce((a, w) => a + w.xp, 0);
    const peakIdx = weeks.reduce((best, w, i) => w.xp > weeks[best].xp ? i : best, 0);
    let mode = 'weeks', sel = peakIdx, range = null, dragStart = null;

    const ui = shell(fig, tabs('Time axis', [['weeks', 'Weeks played (151)'], ['calendar', 'Calendar time (2020–26)']], mode));
    const t0 = ms('2020-04-20'), t1 = ms('2026-11-23');
    const tierVal = w => w.kind === 'tournament' ? 9 + (w.tier + 1) * 0.32 : w.tier;
    let geo = null;

    function draw() {
      const w = width(ui.view), x0 = 56, pw = w - x0 - 12, top = 12, th = 68, gap = 26, bh = w < 500 ? 142 : 168, by = top + th + gap;
      const n = weeks.length;
      const X = mode === 'calendar' ? (i => x0 + (ms(weeks[i].week) - t0) / (t1 - t0) * pw) : (i => x0 + (i + 0.5) / n * pw);
      const stepW = mode === 'calendar' ? pw * 7 / ((t1 - t0) / DAY) : pw / n;
      const bw = Math.max(1.2, stepW * (mode === 'calendar' ? 0.82 : 0.74));
      const ty = v => top + th - v / 10 * th, yy = v => by + bh - v / 6000 * bh;
      let s = '';

      // Grid & axes
      s += line(x0, ty(0), x0 + pw, ty(0)) + line(x0, ty(9), x0 + pw, ty(9), 'bench');
      s += text(x0 - 8, ty(0) + 4, 'Bronze', '', 'end') + text(x0 - 8, ty(9) + 4, 'Diamond', 'ink', 'end');
      for (const v of [0, 2000, 4000, 6000]) {
        s += line(x0, yy(v), x0 + pw, yy(v), v === 0 ? 'axis' : 'grid');
        s += text(x0 - 8, yy(v) + 4, v ? (v / 1000) + 'k' : '0', '', 'end');
      }
      if (mode === 'calendar') {
        const a = x0 + (ms('2020-06-20') - t0) / (t1 - t0) * pw, b = x0 + (ms('2024-01-02') - t0) / (t1 - t0) * pw;
        s += rect(a, top, b - a, by + bh - top, 'gap-band') ;
        s += text((a + b) / 2, by + bh * 0.44, '3½ years without a lesson', 'ink', 'middle');
        s += text((a + b) / 2, by + bh * 0.44 + 15, 'Jun 2020 – Jan 2024', '', 'middle');
        for (let y = 2021; y <= 2026; y++) {
          const xx = x0 + (Date.UTC(y, 0, 1) - t0) / (t1 - t0) * pw;
          s += line(xx, by + bh, xx, by + bh + 5, 'axis') + text(xx, by + bh + 18, y, '', 'middle');
        }
      } else {
        // Mark the 2020 -> 2024 break after week index 1
        const gx = (X(1) + X(2)) / 2;
        s += line(gx, top, gx, by + bh, 'bench');
        let last = '';
        weeks.forEach((wk, i) => {
          const y = wk.week.slice(0, 4);
          if (y !== last) {
            last = y;
            const xx = X(i) - stepW / 2;
            s += line(xx, by + bh, xx, by + bh + 5, 'axis');
            if (y === '2024') {
              s += text(xx + 4, by + bh + 18, w >= 460 ? '2024 (after 3½-yr gap from ’20)' : '2024');
            } else if (y !== '2020') {
              s += text(xx + 3, by + bh + 18, y);
            }
          }
        });
      }

      // Highlighted range band if active
      let rIdx = null;
      if (range) {
        const i0 = weeks.findIndex(wk => wk.week >= range[0]);
        let i1 = -1;
        weeks.forEach((wk, i) => { if (wk.week <= range[1]) i1 = i; });
        if (i0 >= 0 && i1 >= i0) {
          rIdx = [i0, i1];
          const rx0 = X(i0) - stepW / 2, rx1 = X(i1) + stepW / 2;
          s += rect(rx0, top, rx1 - rx0, by + bh - top, 'brush-band');
        }
      }

      // League step line & soft area fill
      let dLine = '', dArea = '', segStart = null, prevX = 0;
      weeks.forEach((wk, i) => {
        const brk = i === 0 || (mode === 'calendar' && ms(wk.week) - ms(weeks[i - 1].week) > 21 * DAY) || (mode === 'weeks' && i === 2);
        const xa = X(i) - stepW / 2, xb = xa + stepW, y = ty(tierVal(wk));
        if (brk) {
          if (segStart !== null) dArea += `L${f(prevX)},${f(ty(0))}L${f(segStart)},${f(ty(0))}Z`;
          segStart = xa;
          dLine += `M${f(xa)},${f(y)}H${f(xb)}`;
          dArea += `M${f(xa)},${f(y)}H${f(xb)}`;
        } else {
          dLine += `L${f(xa)},${f(y)}H${f(xb)}`;
          dArea += `L${f(xa)},${f(y)}H${f(xb)}`;
        }
        prevX = xb;
      });
      if (segStart !== null) dArea += `L${f(prevX)},${f(ty(0))}L${f(segStart)},${f(ty(0))}Z`;
      s += `<path d="${dArea}" class="area"/><path d="${dLine}" class="step blue"/>`;

      // XP bars
      weeks.forEach((wk, i) => {
        const inR = rIdx && i >= rIdx[0] && i <= rIdx[1];
        const cls = i === sel ? 'bar amber' : inR ? 'bar on' : wk.week.startsWith('2024') ? 'bar mid' : 'bar';
        s += rect(X(i) - bw / 2, yy(wk.xp), bw, by + bh - yy(wk.xp), cls);
      });

      // Direct annotations on canvas
      if (w >= 480) {
        const px = X(peakIdx), py = yy(weeks[peakIdx].xp);
        s += text(px + (mode === 'calendar' ? 8 : 6), py + 9, 'Peak · 5,833 XP (Jul 1, 2024)', 'ink halo');
      }

      // Active week cursor & dot on step line
      const sx = X(sel), sy = ty(tierVal(weeks[sel]));
      s += line(sx, top, sx, by + bh, 'cursor');
      s += circle(sx, sy, 3.8, 'dot amber');
      s += text(x0, by - 7, 'Weekly XP', 'ink halo');
      s += rect(x0, top, pw, by + bh - top, 'hit');

      geo = { X, n, x0, pw };
      ui.view.innerHTML = legend([
        ['line', 'League tier (Bronze → Diamond + Tournament)'],
        ['mid', '2024 sprint (99.0k XP)'],
        ['', '2025–26 tail (29.8k XP)'],
        ['amber', 'Selected week']
      ]) + svg(w, by + bh + 26, `Weekly XP bars and league tier step-line across ${n} weeks.`, s);

      // Summary & readout
      if (rIdx) {
        const slice = weeks.slice(rIdx[0], rIdx[1] + 1), sum = slice.reduce((a, w) => a + w.xp, 0);
        ui.summary.innerHTML = `<span class="blue">${num(sum)} XP</span> across <b>${slice.length}</b> weeks · avg <b>${num(sum / slice.length)}</b>/wk`;
      } else {
        ui.summary.innerHTML = `<b>${num(total)}</b> XP total · <span class="blue">${num(y2024)} in 2024</span> (77%) · <b>${n}</b> weeks`;
      }
      say();
    }

    const RES = { up: '<span class="blue">promoted ↑</span>', down: '<span class="amber">demoted ↓</span>', stay: 'stayed in league' };
    function say() {
      const wk = weeks[sel];
      const where = wk.kind === 'tournament' ? `Diamond Tournament · round ${wk.tier + 1} of 3` : `${D.tiers[wk.tier]} League (tier ${wk.tier + 1}/10)`;
      ui.out.innerHTML = `<span><strong>Week of ${fmt(wk.week)}</strong></span><span class="ink">${where}</span><span><strong>${num(wk.xp)} XP</strong></span>${wk.result ? `<span>${RES[wk.result]}</span>` : '<span class="blue">tournament round</span>'}`;
    }

    function nearest(x) {
      let best = 0, bd = 1e9;
      for (let i = 0; i < geo.n; i++) {
        const dd = Math.abs(geo.X(i) - x);
        if (dd < bd) { bd = dd; best = i; }
      }
      return best;
    }

    bindTabs(ui.el, v => { mode = v; press(ui.el, v); draw(); });
    ui.view.addEventListener('pointerdown', ev => {
      if (!$('svg', ui.view)) return;
      const [x] = local(ui.view, ev);
      dragStart = nearest(x);
      sel = dragStart;
      range = null;
      draw();
    });
    ui.view.addEventListener('pointermove', ev => {
      if (!$('svg', ui.view) || !geo || resting(ev)) return;
      const [x] = local(ui.view, ev);
      const idx = nearest(x);
      if (ev.buttons === 1 && dragStart !== null && Math.abs(idx - dragStart) >= 1) {
        const a = Math.min(dragStart, idx), b = Math.max(dragStart, idx);
        range = [weeks[a].week, weeks[b].week];
        sel = idx;
        draw();
      } else if (idx !== sel) {
        sel = idx;
        draw();
      }
    });
    for (const type of ['pointerup', 'pointercancel']) window.addEventListener(type, () => { dragStart = null; });
    keys(ui.view, 'Weekly XP and league tier', d => { sel = clamp(sel + d, 0, weeks.length - 1); draw(); });

    fig.duoAction = a => {
      if (a.view) { mode = a.view; press(ui.el, mode); }
      range = a.range ? a.range.split(',') : null;
      if (a.week) {
        const i = weeks.findIndex(w => w.week >= a.week);
        if (i >= 0) sel = i;
      } else if (range && (weeks[sel].week < range[0] || weeks[sel].week > range[1])) {
        sel = weeks.reduce((best, w, i) =>
          w.week >= range[0] && w.week <= range[1] && (best < 0 || w.xp > weeks[best].xp) ? i : best, -1);
      }
      draw();
    };
    observe(ui.view, draw);
    draw();
  }

  // ---------------------------------------------- Figure 2: the league ladder
  function ladder(fig, D) {
    const weeks = D.weeks.filter(w => w.week >= '2024');
    const lw = weeks.filter(w => w.kind === 'league');
    const ups = lw.filter(w => w.result === 'up').length, downs = lw.filter(w => w.result === 'down').length;
    const rows = [...D.tiers, 'Tournament'];
    const rowOf = wk => wk.kind === 'tournament' ? 10 : wk.tier;
    const counts = rows.map((_, r) => weeks.filter(w => rowOf(w) === r).length);

    let preset = 'all', sel = weeks.findIndex(w => w.tier === 9), focusTier = null;
    const SPANS = {
      all: null,
      first: ['2024-01-09', '2024-03-11'],
      second: ['2026-08-02', '2026-11-09'],
    };

    const ui = shell(fig, tabs('Climb window', [
      ['all', 'All 149 weeks'],
      ['first', '2024 climb'],
      ['second', '2026 climb'],
      ['cost', L('What a promotion cost', '升一级要多少 XP')],
    ], preset));
    const ups2 = weeks.map((w, i) => [w, i]).filter(([w]) => w.result === 'up');
    const topUps = ups2.filter(([w]) => w.tier === 8), ordinal = ['first', 'second', 'third', 'fourth'];
    let geo = null;

    // Every week that ended in a promotion: how much XP it took, league by league.
    function drawCost() {
      const w = width(ui.view), x0 = w < 480 ? 74 : 84, pw = w - x0 - 16, top = 30, rh = w < 480 ? 26 : 27, ph = rh * 9;
      const lo = Math.log10(100), hi = Math.log10(7000), X = v => x0 + (Math.log10(v) - lo) / (hi - lo) * pw, Y = r => top + ph - (r + 0.5) * rh;
      if (weeks[sel].result !== 'up') sel = topUps[topUps.length - 1][1];
      const cur = weeks[sel];
      let s = text(x0, 12, L('XP in the week I was promoted (log scale)', '晋级那一周的 XP（对数刻度）'), 'ink');
      for (const v of [100, 200, 500, 1000, 2000, 5000]) s += line(X(v), top, X(v), top + ph, 'grid') + text(X(v), top + ph + 16, v >= 1000 ? v / 1000 + 'k' : v, '', 'middle');
      for (let r = 0; r < 9; r++) s += line(x0, Y(r), x0 + pw, Y(r)) + text(x0 - 8, Y(r) + 4, D.tiers[r], r === cur.tier ? 'strong' : '', 'end');
      const pos = [];
      const cls = { 2024: 'dot amber', 2025: 'dot mid', 2026: 'dot blue' };
      [...ups2].sort((a, b) => (a[1] === sel) - (b[1] === sel)).forEach(([wk, i]) => {
        const x = X(wk.xp), y = Y(wk.tier); pos.push([x, y, i]);
        s += circle(x, y, i === sel ? 6.5 : 4.2, cls[wk.week.slice(0, 4)] + (i === sel ? ' picked' : ''));
      });
      s += text(X(cur.xp) + (X(cur.xp) > x0 + pw * 0.75 ? -11 : 11), Y(cur.tier) - 8, num(cur.xp), 'strong halo', X(cur.xp) > x0 + pw * 0.75 ? 'end' : 'start');
      s += rect(x0 - 8, top, pw + 20, ph, 'hit');
      geo = { pos };
      ui.summary.innerHTML = L(`From Obsidian to Diamond: `, `黑曜石升钻石：`) + topUps.map(([wk]) => `<b>${num(wk.xp)}</b>`).join(L(', ', '、')) + ' XP';
      ui.view.innerHTML = legend([['amber round', '2024'], ['mid round', '2025'], ['blue round', '2026']]) +
        svg(w, top + ph + 24, L('XP earned in each of the 53 weeks that ended in a promotion, by league and year.', '53 次晋级各自那一周的 XP，按段位和年份画出。'), s);
      const k = topUps.findIndex(([, i]) => i === sel), to = D.tiers[cur.tier + 1];
      ui.out.innerHTML = `<span><strong>${L(`Week of ${fmt(cur.week)}`, `${cur.week.slice(0, 4)}年${+cur.week.slice(5, 7)}月${+cur.week.slice(8)}日那一周`)}</strong></span><span class="ink">${k >= 0
        ? L(`my ${ordinal[k]} time into Diamond`, `第${'一二三四'[k]}次升上钻石`) : L(`${D.tiers[cur.tier]} to ${to}`, `${ZH[cur.tier]}升${ZH[cur.tier + 1]}`)}</span><span><strong>${num(cur.xp)} XP</strong></span>`;
    }
    const ZH = ['青铜', '白银', '黄金', '蓝宝石', '红宝石', '绿宝石', '紫水晶', '珍珠', '黑曜石', '钻石'];

    function draw() {
      if (preset === 'cost') { drawCost(); return; }
      const w = width(ui.view), side = w >= 540;
      const x0 = w < 480 ? 74 : 84, histW = side ? Math.min(138, Math.round(w * 0.22)) : 0;
      const gapX = side ? 20 : 0, pw = w - x0 - histW - gapX - 8, hx = x0 + pw + gapX;
      const top = 14, rh = w < 480 ? 18 : 21, ph = rh * rows.length;
      const n = weeks.length, X = i => x0 + (i + 0.5) / n * pw, Y = r => top + ph - (r + 0.5) * rh;
      let s = '';

      // Column headers
      s += text(x0, top - 4, w < 480 ? 'League path (dot size = XP)' : 'Weekly league path (dot size = weekly XP)', 'ink');
      if (side) s += text(hx, top - 4, 'Weeks at tier', 'ink');

      // Rows + right-hand marginal histogram
      const maxC = Math.max(...counts);
      rows.forEach((name, r) => {
        const y = Y(r), activeRow = focusTier === null ? rowOf(weeks[sel]) === r : focusTier === r;
        s += line(x0, y, x0 + pw, y, r === 9 ? 'bench' : 'grid');
        s += text(x0 - 8, y + 4, name, activeRow ? 'strong' : (r >= 9 ? 'ink' : ''), 'end');
        if (side && counts[r] > 0) {
          const bw = (counts[r] / maxC) * (histW - 32);
          const barCls = focusTier === r ? 'bar amber' : r === 6 ? 'bar on' : r >= 9 ? 'bar mid' : 'bar';
          s += `<g data-tier="${r}">` +
            rect(hx, y - rh * 0.36, histW, rh * 0.72, 'hit') +
            rect(hx, y - rh * 0.32, Math.max(2, bw), rh * 0.64, barCls, 'rx="1.5"') +
            text(hx + Math.max(2, bw) + 5, y + 4, counts[r], activeRow ? 'strong' : '') +
            '</g>';
        }
      });

      // Highlighted climb span
      const span = SPANS[preset];
      if (span) {
        const a = weeks.findIndex(wk => wk.week >= span[0]);
        let b = -1;
        weeks.forEach((wk, i) => { if (wk.week <= span[1]) b = i; });
        if (a >= 0 && b >= a) {
          s += rect(X(a) - pw / n / 2, top, (b - a + 1) * pw / n, ph, 'brush-band');
        }
      }

      // Path polyline
      let d = '';
      weeks.forEach((wk, i) => { d += (i ? 'L' : 'M') + f(X(i)) + ',' + f(Y(rowOf(wk))); });
      s += `<path d="${d}" class="step"/>`;

      // Week dots (a minimum radius keeps low-XP weeks visible, so area is not proportional)
      weeks.forEach((wk, i) => {
        const r = rowOf(wk), rad = i === sel && focusTier === null ? 5.2 : 1.9 + Math.sqrt(wk.xp / 5833) * 3.1;
        const dim = focusTier !== null && focusTier !== r ? ' style="opacity:0.22"' : '';
        const cls = wk.kind === 'tournament' ? 'dot blue'
          : wk.result === 'up' ? 'dot blue'
          : wk.result === 'down' ? 'dot amber'
          : 'dot hollow';
        s += circle(X(i), Y(r), rad, cls, dim);
      });

      // Direct callouts comparing the two climbs into Diamond
      if (w >= 520) {
        const iMar = weeks.findIndex(wk => wk.week === '2024-03-04');
        const iSep = weeks.findIndex(wk => wk.week === '2026-09-27');
        if (iMar >= 0) {
          s += line(X(iMar), Y(8) + 6, X(iMar), Y(4) + 2, 'axis');
          s += text(X(iMar) + 5, Y(4) + 4, 'Mar ’24 · 5,272 XP ↑', 'blue halo');
        }
        if (iSep >= 0) s += text(X(iSep) - 8, Y(8) + 4, 'Sep ’26 · 266 XP ↑', 'blue halo', 'end');
      }

      // Year ticks
      let last = '';
      weeks.forEach((wk, i) => {
        const y = wk.week.slice(0, 4);
        if (y !== last) {
          last = y;
          s += line(X(i), top + ph, X(i), top + ph + 5, 'axis') + text(X(i) + 3, top + ph + 18, y);
        }
      });

      if (focusTier === null) s += line(X(sel), top, X(sel), top + ph, 'cursor');
      s += rect(x0, top, pw, ph, 'hit');
      geo = { X, n, x0, pw };

      ui.summary.innerHTML = `<span class="blue">${ups} promotions</span> · <span class="amber">${downs} demotions</span> · <b>${counts[6]} wks</b> in Amethyst`;
      ui.view.innerHTML = legend([
        ['blue round', 'Promoted ↑'],
        ['amber round', 'Demoted ↓'],
        ['hollow', 'Stayed · bigger dots mean more weekly XP'],
      ]) + svg(w, top + ph + 24, 'Weekly league path from Bronze to Diamond Tournament alongside weeks spent in each tier.', s);

      all('[data-tier]', ui.view).forEach(g => {
        const t = +g.dataset.tier;
        g.addEventListener('pointerenter', ev => { if (!resting(ev)) { focusTier = t; draw(); } });
        g.addEventListener('click', () => { focusTier = focusTier === t ? null : t; draw(); });
      });
      say();
    }

    function say() {
      if (focusTier !== null) {
        const tierWeeks = weeks.filter(w => rowOf(w) === focusTier);
        const avg = Math.round(tierWeeks.reduce((a, w) => a + w.xp, 0) / Math.max(1, tierWeeks.length));
        ui.out.innerHTML = `<span><strong>${rows[focusTier]}</strong></span><span class="ink"><strong>${counts[focusTier]}</strong> weeks (${pct(counts[focusTier] / weeks.length, 1)})</span><span>avg <strong>${num(avg)} XP</strong>/week</span>`;
        return;
      }
      const wk = weeks[sel], r = rowOf(wk);
      const where = wk.kind === 'tournament' ? `Diamond Tournament · round ${wk.tier + 1}` : `${D.tiers[wk.tier]} League`;
      const res = { up: '<span class="blue">promoted ↑</span>', down: '<span class="amber">demoted ↓</span>', stay: 'stayed' }[wk.result] || '<span class="blue">tournament</span>';
      ui.out.innerHTML = `<span><strong>Week of ${fmt(wk.week)}</strong></span><span class="ink">${where} (${counts[r]} wks total)</span><span><strong>${num(wk.xp)} XP</strong></span><span>${res}</span>`;
    }

    bindTabs(ui.el, v => {
      preset = v;
      focusTier = null;
      if (v === 'first') sel = weeks.findIndex(w => w.week === '2024-03-11');
      if (v === 'second') sel = weeks.findIndex(w => w.week === '2026-10-05');
      press(ui.el, v);
      draw();
    });
    hover(ui.view, (x, y) => {
      if (preset === 'cost') {
        let b = -1, bd = 22;
        geo.pos.forEach(([px, py, i]) => { const d = Math.hypot(px - x, py - y); if (d < bd) { bd = d; b = i; } });
        if (b >= 0 && b !== sel) { sel = b; draw(); }
        return;
      }
      if (!geo || x < geo.x0 || x > geo.x0 + geo.pw) return;
      focusTier = null;
      let b = 0, bd = 1e9;
      for (let i = 0; i < geo.n; i++) {
        const d = Math.abs(geo.X(i) - x);
        if (d < bd) { bd = d; b = i; }
      }
      if (b !== sel) { sel = b; draw(); }
    });
    keys(ui.view, 'Weekly league path', d => {
      if (preset === 'cost') { const k = ups2.findIndex(([, i]) => i === sel); sel = ups2[clamp(k + d, 0, ups2.length - 1)][1]; draw(); return; }
      focusTier = null; sel = clamp(sel + d, 0, weeks.length - 1); draw(); });

    fig.duoAction = a => {
      focusTier = a.view === 'time' ? 6 : null;
      if (a.view === 'cost') {
        preset = 'cost';
      } else if (a.span) {
        preset = a.span.startsWith('2024') ? 'first' : 'second';
      } else {
        preset = 'all';
      }
      press(ui.el, preset);
      if (a.week) {
        const i = weeks.findIndex(w => w.week >= a.week);
        if (i >= 0) sel = i;
      }
      draw();
    };
    observe(ui.view, draw);
    draw();
  }

  // ------------------------------------------------ Figure 3: the calendar
  function calendar(fig, D) {
    const days = D.days, keysAll = Object.keys(days).sort();
    const byYear = y => keysAll.filter(k => k.startsWith(y)).length;
    const kinds = {};
    D.events.forEach(e => {
      if (e.kind === 'subscription') return;
      (kinds[e.t] = kinds[e.t] || []).push(e);
    });

    const busiest = y => keysAll.filter(k => k.startsWith(y)).reduce((a, k) => days[k] > days[a] ? k : a);
    let focus = 'all', sel = busiest('');
    const ui = shell(fig, tabs('Year filter', [
      ['all', `All (${keysAll.length}d)`],
      ['2024', `2024 (${byYear('2024')}d)`],
      ['2025', `2025 (${byYear('2025')}d)`],
      ['2026', `2026 (${byYear('2026')}d)`],
    ], focus));

    const years = ['2024', '2025', '2026'], last = D.generated;
    // The longest unbroken run that ends in a year, or in any of them.
    function longest(y) {
      let n = 0, best = [0, ''];
      keysAll.forEach((k, i) => {
        n = i && ms(k) - ms(keysAll[i - 1]) === DAY ? n + 1 : 1;
        if (n > best[0] && (y === 'all' || k.startsWith(y))) best = [n, k];
      });
      const day = t => { const d = new Date(t); return L(`${MON[d.getUTCMonth()]} ${d.getUTCDate()}`, `${d.getUTCMonth() + 1}月${d.getUTCDate()}日`); };
      const a = day(ms(best[1]) - (best[0] - 1) * DAY), b = day(ms(best[1])), yr = best[1].slice(0, 4);
      return [best[0], L(`${a} – ${b}, ${yr}`, `${yr}年${a} – ${b}`), days[busiest(y === 'all' ? '' : y)]];
    }
    const shade = c => c >= 7 ? 1 : c >= 4 ? 0.78 : c >= 2 ? 0.54 : 0.32;
    let cells = [];

    function draw() {
      const w = width(ui.view), x0 = 36, cs = (w - x0 - 4) / 53, gapY = 24, yh = cs * 7;
      let s = '';
      cells = [];

      years.forEach((y, yi) => {
        const top = 16 + yi * (yh + gapY), jan1 = Date.UTC(+y, 0, 1), off = (new Date(jan1).getUTCDay() + 6) % 7;
        const dim = focus !== 'all' && focus !== y ? ' style="opacity:0.25"' : '';
        s += `<g${dim}>` + text(0, top + yh / 2 + 4, y, 'strong');
        for (let m = 0; m < 12; m++) {
          const t = Date.UTC(+y, m, 1), c = Math.floor(((t - jan1) / DAY + off) / 7);
          if (w > 460 || m % 2 === 0) s += text(x0 + c * cs, top - 5, MON[m]);
        }
        for (let t = jan1; new Date(t).getUTCFullYear() === +y; t += DAY) {
          const k = iso(t);
          if (k > last) break;
          const i = (t - jan1) / DAY + off, c = Math.floor(i / 7), r = i % 7, x = x0 + c * cs, yy = top + r * cs, v = days[k] || 0;
          const extra = v ? `style="fill:var(--duo-blue);fill-opacity:${shade(v)}"` : '';
          s += rect(x + 0.65, yy + 0.65, cs - 1.3, cs - 1.3, k === sel ? 'cell sel' : 'cell', `rx="${Math.min(2, cs / 5)}" ${extra}`);
          cells.push([x, yy, cs, k]);
        }
        s += '</g>';
      });

      const [run, when, most] = longest(focus);
      ui.summary.innerHTML = L(`Longest run: <span class="blue">${run} days</span> (${when}) · busiest: <b>${most} items</b>`, `最长连续 <span class="blue">${run} 天</span>（${when}） · 最多一天 <b>${most} 件道具</b>`);
      ui.view.innerHTML = `<div class="duo-legend"><span>Fewer</span><span class="ramp"><i aria-hidden="true"></i>More items</span></div>` +
        svg(w, 16 + 3 * (yh + gapY) - gapY + 4, `Calendar heat map of ${keysAll.length} active days.`, s);
      say(kinds[sel] || []);
    }

    const KIND = { boost: 'XP boost', day: 'day item', pass: 'week pass', gems: 'gem item', streak: 'streak item', wager: 'gem wager', other: 'other item' };
    function say(list) {
      const c = {};
      list.forEach(e => { c[e.kind] = (c[e.kind] || 0) + 1; });
      const parts = Object.entries(c).sort((a, b) => b[1] - a[1]).map(([k, v]) => `<strong>${v}</strong> ${KIND[k]}${v > 1 ? 's' : ''}`);
      const d = new Date(ms(sel));
      ui.out.innerHTML = `<span><strong>${WD[(d.getUTCDay() + 6) % 7]}, ${fmt(sel)}</strong></span>` +
        (list.length
          ? `<span class="ink">${parts.join(' · ')}</span>`
          : '<span>No store items activated on this date</span>');
    }

    function setYear(y) {
      focus = y;
      press(ui.el, y);
      if (y !== 'all' && !sel.startsWith(y)) sel = busiest(y);
    }
    bindTabs(ui.el, v => { setYear(v); draw(); });
    hover(ui.view, (x, y) => {
      const c = cells.find(([cx, cy, cs]) => x >= cx && x < cx + cs && y >= cy && y < cy + cs);
      if (c && c[3] !== sel) { sel = c[3]; draw(); }
    });
    keys(ui.view, 'Calendar of active days', d => {
      const t = ms(sel) + d * DAY;
      if (iso(t) >= '2024-01-01' && iso(t) <= last) { sel = iso(t); draw(); }
    });
    fig.duoAction = a => {
      if (a.day) sel = a.day;
      setYear(a.year || 'all');
      draw();
    };
    observe(ui.view, draw);
    draw();
  }

  // --------------------------------------------------- Figure 4: the clock
  function clock(fig, D) {
    const list = D.path.credits;
    let mode = 'steps', selHour = 23, selWd = null, logHour = 3;
    const ui = shell(fig, tabs('Source', [
      ['steps', `Path steps (${list.length})`],
      ['log', `Shop log (${num(D.events.length)})`],
    ], mode));
    let geo = null;

    const h = Array(24).fill(0), wd = Array(7).fill(0);
    const grid = Array.from({ length: 7 }, () => Array(24).fill(0));
    list.forEach(c => {
      const hr = +c.t.slice(11, 13), d = (new Date(ms(c.t)).getUTCDay() + 6) % 7;
      h[hr]++;
      wd[d]++;
      grid[d][hr]++;
    });

    function draw() {
      if (mode === 'log') { drawLog(); return; }
      const w = width(ui.view), side = w >= 600;
      const R = side ? Math.min(136, Math.round(w * 0.25)) : Math.min(132, w / 2 - 42);
      const cx = R + 36, cy = R + 26, r0 = R * 0.36, maxH = Math.max(1, ...h);
      const nightCount = h.reduce((a, v, i) => a + (i >= 20 || i < 5 ? v : 0), 0);
      const nightShare = nightCount / Math.max(1, list.length);
      let s = '';

      // Radial clock rings & outer night-window arc (8 pm -> 5 am)
      s += circle(cx, cy, R, 'ring') + circle(cx, cy, (r0 + R) / 2, 'ring');
      const arcR = R + 5;
      const a8pm = (20 / 24) * 2 * Math.PI - Math.PI / 2, a5am = (5 / 24) * 2 * Math.PI - Math.PI / 2;
      s += `<path d="M${f(cx + arcR * Math.cos(a8pm))},${f(cy + arcR * Math.sin(a8pm))}A${f(arcR)},${f(arcR)} 0 0 1 ${f(cx + arcR * Math.cos(a5am))},${f(cy + arcR * Math.sin(a5am))}" class="ring-arc"/>`;

      for (let i = 0; i < 24; i++) {
        const a0 = (i / 24) * 2 * Math.PI - Math.PI / 2 + 0.014, a1 = ((i + 1) / 24) * 2 * Math.PI - Math.PI / 2 - 0.014;
        const rr = Math.sqrt(r0 * r0 + (R * R - r0 * r0) * h[i] / maxH);
        const p = (a, r) => f(cx + r * Math.cos(a)) + ',' + f(cy + r * Math.sin(a));
        const lit = i >= 20 || i < 5;
        const active = i === selHour ? 'style="stroke:var(--fg);stroke-width:1.6"' : '';
        s += `<path d="M${p(a0, r0)}L${p(a0, rr)}A${f(rr)},${f(rr)} 0 0 1 ${p(a1, rr)}L${p(a1, r0)}A${f(r0)},${f(r0)} 0 0 0 ${p(a0, r0)}Z" class="wedge${lit ? ' on' : ''}" data-i="${i}" ${active}/>`;
      }

      [[0, '12 am'], [6, '6 am'], [12, 'noon'], [18, '6 pm']].forEach(([i, l]) => {
        const a = (i / 24) * 2 * Math.PI - Math.PI / 2, rr = R + 17;
        s += text(cx + rr * Math.cos(a), cy + rr * Math.sin(a) + 4, l, i === 0 ? 'ink' : '', 'middle');
      });
      s += text(cx, cy - 2, pct(nightShare), 'strong big', 'middle') + text(cx, cy + 12, '8 pm–5 am', '', 'middle');

      // Right-hand (or stacked) 7 × 24 Hour × Weekday matrix + weekday marginal totals
      const gx = side ? cx + R + 74 : 38, gy = side ? 28 : cy + R + 54;
      const availW = w - gx - 38, cw = availW / 24, rh = side ? 28 : 22;
      const maxCell = Math.max(1, ...grid.flat());

      s += text(gx, gy - 10, 'Hour × weekday (Eastern time)', 'ink') + text(w - 4, gy - 10, 'Total', '', 'end');

      // Highlight selected hour column
      s += rect(gx + selHour * cw - 0.5, gy - 2, cw + 1, 7 * rh + 4, 'brush-band', 'rx="1.5"');

      WD.forEach((dayName, d) => {
        const y = gy + d * rh;
        s += text(gx - 8, y + rh * 0.66, dayName, selWd === d ? 'strong' : '', 'end');
        for (let hr = 0; hr < 24; hr++) {
          const v = grid[d][hr];
          const op = v ? (0.22 + 0.78 * Math.sqrt(v / maxCell)).toFixed(2) : 0;
          const extra = v ? `style="fill:var(--duo-blue);fill-opacity:${op}"` : '';
          const isSel = selHour === hr && selWd === d;
          s += rect(gx + hr * cw + 0.6, y + 1.5, Math.max(1, cw - 1.2), rh - 3, isSel ? 'cell sel' : 'cell', `rx="1.5" ${extra}`);
        }
        s += text(w - 4, y + rh * 0.66, wd[d], selWd === d ? 'strong' : 'ink', 'end');
      });

      [[0, '12a'], [6, '6a'], [12, '12p'], [18, '6p'], [23, '11p']].forEach(([hr, lbl]) => {
        s += text(gx + (hr + 0.5) * cw, gy + 7 * rh + 15, lbl, hr === selHour ? 'strong' : '', 'middle');
      });

      const H = Math.max(cy + R + 28, gy + 7 * rh + 24);
      geo = { cx, cy, r0, R, gx, gy, cw, rh };

      ui.summary.innerHTML = `<span class="blue">${pct(nightShare)}</span> between 8 pm & 5 am · 11 pm hour: <b>${num(h[23])}</b> (${pct(h[23] / Math.max(1, list.length))})`;
      ui.view.innerHTML = legend([
        ['blue', 'Night window (8 pm – 5 am)'],
        ['', 'Daytime (5 am – 8 pm)'],
        ['ramp', 'Steps per (weekday × hour)'],
      ]) + svg(w, H, `24-hour radial clock and weekday-by-hour matrix of ${list.length} Spanish path steps; ${pct(nightShare)} fall between 8 pm and 5 am.`, s);
      say(h, grid, list.length);
    }

    function say(h, grid, n) {
      const span = `${hourLabel(selHour)} – ${hourLabel((selHour + 1) % 24)}`;
      if (selWd !== null) {
        const cellV = grid[selWd][selHour];
        ui.out.innerHTML = `<span><strong>${WD[selWd]} · ${span}</strong></span><span class="ink"><strong>${cellV}</strong> step${cellV === 1 ? '' : 's'} in this slot</span><span>Hour total across all weekdays: <strong>${num(h[selHour])}</strong> (${pct(h[selHour] / Math.max(1, n), 1)})</span>`;
      } else {
        ui.out.innerHTML = `<span><strong>${span}</strong></span><span class="ink"><strong>${num(h[selHour])}</strong> steps (${pct(h[selHour] / Math.max(1, n), 1)})</span>`;
      }
    }

    // The shop log as its file wrote it, in UTC: hours 1 to 12 only.
    function drawLog() {
      const w = width(ui.view), H = 236, top = 30, base = H - 36, x0 = 34, cw = (w - x0 - 4) / 24;
      const total = D.clockHours.reduce((a, v) => a + v, 0), Y = v => base - v / 250 * (base - top);
      const at = hr => D.clockHours[hr - 1] || 0;
      let s = text(x0, 12, 'Items by the hour written in the file', 'ink');
      for (const v of [0, 100, 200]) s += line(x0, Y(v), w - 4, Y(v), v ? 'grid' : 'axis') + text(x0 - 7, Y(v) + 4, v, '', 'end');
      s += rect(x0 + 13 * cw, top, 11 * cw, base - top, 'gap-band');
      s += text(x0 + 18.5 * cw, (top + base) / 2, w < 480 ? 'No 13 to 23' : 'Nothing stamped 13 to 23', 'ink', 'middle');
      for (let hr = 0; hr < 24; hr++) {
        const v = at(hr);
        s += rect(x0 + hr * cw + 1, Y(v), cw - 2, base - Y(v), hr === logHour ? 'bar amber' : 'bar on');
        if (hr % (w < 480 ? 3 : 1) === 0) s += text(x0 + (hr + 0.5) * cw, base + 16, hr, hr === logHour ? 'strong' : '', 'middle');
      }
      s += text(x0 + 12 * cw, base + 32, 'Hour of the timestamp (UTC)', '', 'middle');
      geo = { log: true, x0, cw };
      ui.summary.innerHTML = `<b>${num(total)}</b> items · <span class="amber">no AM or PM</span>`;
      ui.view.innerHTML = svg(w, H, `Shop items by the hour in their timestamp. All ${num(total)} fall in hours 1 to 12.`, s);
      ui.out.innerHTML = `<span><strong>Hour ${logHour}</strong></span><span class="ink"><strong>${at(logHour)}</strong> items</span>` +
        (at(logHour) ? `<span>could mean ${logHour === 12 ? '0:00 or 12:00' : `${logHour}:00 or ${logHour + 12}:00`} UTC</span>` : '');
    }

    bindTabs(ui.el, v => { mode = v; press(ui.el, v); draw(); });
    hover(ui.view, (x, y) => {
      if (!geo) return;
      if (geo.log) {
        const hr = clamp(Math.floor((x - geo.x0) / geo.cw), 0, 23);
        if (hr !== logHour) { logHour = hr; draw(); }
        return;
      }
      const dx = x - geo.cx, dy = y - geo.cy, r = Math.hypot(dx, dy);
      if (r >= geo.r0 * 0.5 && r <= geo.R + 10) {
        const i = Math.floor(((Math.atan2(dy, dx) + Math.PI / 2 + 2 * Math.PI) % (2 * Math.PI)) / (2 * Math.PI) * 24);
        if (i !== selHour || selWd !== null) { selHour = i; selWd = null; draw(); }
        return;
      }
      if (x >= geo.gx && x < geo.gx + 24 * geo.cw && y >= geo.gy && y < geo.gy + 7 * geo.rh) {
        const hr = clamp(Math.floor((x - geo.gx) / geo.cw), 0, 23);
        const wd = clamp(Math.floor((y - geo.gy) / geo.rh), 0, 6);
        if (hr !== selHour || wd !== selWd) { selHour = hr; selWd = wd; draw(); }
      }
    });
    keys(ui.view, 'Activity by hour', d => {
      if (mode === 'log') logHour = (logHour + d + 24) % 24;
      else { selWd = null; selHour = (selHour + d + 24) % 24; }
      draw();
    });

    fig.duoAction = a => {
      if (a.view) { mode = a.view; press(ui.el, mode); }
      if (a.hour !== undefined) { selHour = +a.hour; selWd = null; }
      draw();
    };
    observe(ui.view, draw);
    draw();
  }

  // ------------------------------------------------ Figure 5: the receipts
  function receipts(fig, D) {
    const ev = D.events, months = [];
    for (let y = 2024, m = 0; y < 2026 || (y === 2026 && m <= 10); m++) {
      if (m === 12) { m = 0; y++; }
      months.push(`${y}-${String(m + 1).padStart(2, '0')}`);
    }
    const count = (k, mo) => ev.filter(e => e.kind === k && e.t.startsWith(mo)).length;
    const boosts = months.map(mo => count('boost', mo));
    const dayItems = months.map(mo => count('day', mo));
    const passes = months.map(mo => count('pass', mo));
    const nb = ev.filter(e => e.kind === 'boost').length, nd = ev.filter(e => e.kind === 'day').length, np = ev.filter(e => e.kind === 'pass').length;

    const ONCE = isZh ? { 'Streak repair': '连胜修复', 'Streak freeze': '连胜激冻', 'Gem wager (7 days)': '7 天宝石赌注' } : {};
    let filter = 'all', sel = months.indexOf('2024-02');
    const ui = shell(fig, tabs('Item type', [
      ['all', `All items (${num(ev.length)})`],
      ['boost', `XP boosts (${num(nb)})`],
      ['day', `Day & week passes (${nd + np})`],
      ['special', 'Streak & wagers (3)'],
    ], filter));
    let geo = null;

    function draw() {
      const w = width(ui.view), x0 = w < 480 ? 74 : 96, pw = w - x0 - 10, n = months.length;
      const X = i => x0 + i / n * pw, cw = pw / n;
      const t0 = ms('2024-01-01'), t1 = ms('2026-12-01'), T = s => x0 + (ms(s) - t0) / (t1 - t0) * pw;
      let s = '', y = 10;

      // Year vertical reference lines first (behind everything)
      const totalH = w < 480 ? 228 : 248;
      for (let yr = 2024; yr <= 2026; yr++) {
        const xx = T(`${yr}-01-01`);
        s += line(xx, 4, xx, totalH, 'grid') + text(xx + 4, totalH + 15, yr, 'ink');
      }

      // Lane 1: Super subscriptions
      s += text(x0 - 8, y + 14, 'Super plan', 'ink', 'end');
      D.subscriptions.forEach(sub => {
        if (sub.plan === 'Free trial') return; // 3-day trial before Family plan
        const a = T(sub.start), b = Math.min(T(sub.end), x0 + pw);
        s += rect(a, y + 2, Math.max(4, b - a), 18, 'span', 'rx="3"');
        const label = sub.plan === 'Monthly' ? '1 mo' : sub.plan + (sub.end > D.generated ? (w < 480 ? ' →' : ' (to Jun ’27) →') : '');
        if (sub.plan === 'Monthly') { if (b - a > 26) s += text((a + b) / 2, y + 15, label, 'blue', 'middle'); }
        else if (b - a > 34) s += text(a + 6, y + 15, label, 'blue');
      });
      y += 34;

      // Lane 2: XP boosts per month
      const bh = w < 480 ? 86 : 104, max = 172;
      const dimBoost = filter !== 'all' && filter !== 'boost' ? ' style="opacity:0.22"' : '';
      s += `<g${dimBoost}>`;
      s += text(x0 - 8, y + 12, 'XP boosts', 'ink', 'end') + text(x0 - 8, y + 25, 'up to 60 min', '', 'end');
      for (const v of [0, 75, 150]) {
        const yy = y + bh - (v / max) * bh;
        s += line(x0, yy, x0 + pw, yy, v === 0 ? 'axis' : 'grid');
      }
      boosts.forEach((v, i) => {
        const h = (v / max) * bh;
        s += rect(X(i) + cw * 0.14, y + bh - h, cw * 0.72, h, i === sel ? 'bar amber' : 'bar on', 'rx="1"');
      });
      if (w >= 480) {
        [1, 2, 33].forEach(idx => {
          const lbl = boosts[idx], h = (lbl / max) * bh;
          s += text(X(idx) + cw / 2, y + bh - h - 4, lbl, idx === sel ? 'amber halo' : 'ink halo', 'middle');
        });
      }
      s += '</g>';
      y += bh + 16;

      // Lane 3: Day-long items + week passes
      const dh = 30, dmax = Math.max(1, ...months.map((_, i) => dayItems[i] + passes[i]));
      const dimDay = filter !== 'all' && filter !== 'day' ? ' style="opacity:0.22"' : '';
      s += `<g${dimDay}>`;
      s += text(x0 - 8, y + 14, 'Day & week', 'ink', 'end') + text(x0 - 8, y + 27, 'passes', '', 'end');
      s += line(x0, y + dh, x0 + pw, y + dh, 'axis');
      months.forEach((_, i) => {
        const hDay = (dayItems[i] / dmax) * dh, hPass = (passes[i] / dmax) * dh;
        s += rect(X(i) + cw * 0.14, y + dh - hDay, cw * 0.72, hDay, 'bar mid');
        if (hPass > 0) s += rect(X(i) + cw * 0.14, y + dh - hDay - hPass, cw * 0.72, hPass, 'bar on');
      });
      s += '</g>';
      y += dh + 18;

      // Lane 4: One-off decisions (Gem wager & Streak repair/freeze) with leader callouts
      const dimSpec = filter !== 'all' && filter !== 'special' ? ' style="opacity:0.25"' : '';
      s += `<g${dimSpec}>`;
      s += text(x0 - 8, y + 14, 'One-offs', 'ink', 'end');
      s += line(x0, y + 10, x0 + pw, y + 10, 'grid');
      const xWager = T('2024-12-22'), xStreak = T('2026-11-09');
      s += circle(xWager, y + 10, 4.2, 'dot amber');
      s += text(xWager, y + 25, w < 520 ? '7-day wager' : '7-day gem wager (Dec ’24)', 'amber halo', 'middle');
      s += circle(xStreak, y + 10, 4.2, 'dot amber');
      s += text(xStreak - 8, y + 14, w < 520 ? 'Streak repair + freeze' : 'Streak repair + freeze (Nov 9, ’26)', 'amber halo', 'end');
      s += '</g>';

      s += line(X(sel) + cw / 2, 4, X(sel) + cw / 2, totalH, 'cursor');
      s += rect(x0, 0, pw, totalH, 'hit');
      geo = { X, cw, x0, pw };

      ui.summary.innerHTML = `<b>3</b> Super plans and a trial · <span class="blue">${num(nb)}</span> XP boosts · <b>${nd}</b> day items · <span class="amber">1</span> streak repair`;
      ui.view.innerHTML = legend([
        ['soft', 'Super plan'],
        ['blue', 'XP boosts (up to 60 min)'],
        ['mid', 'Day-long items'],
        ['amber round', 'Wager & streak repair'],
      ]) + svg(w, totalH + 22, 'Timeline of Super subscriptions, monthly XP boost counts, day-long items, and one-off streak events.', s);
      say();
    }

    function say() {
      const mo = months[sel], d = new Date(ms(mo + '-01'));
      const plan = D.subscriptions.filter(s => s.start.slice(0, 7) <= mo && s.end.slice(0, 7) >= mo).map(s => s.plan).join(' + ') || 'no paid plan (3-month gap)';
      const inMonth = ev.filter(e => e.t.startsWith(mo));
      const once = inMonth.filter(e => e.kind === 'streak' || e.kind === 'wager');
      const onceWords = once.length ? L(`<strong>${once.map(e => e.label).join(' and ').replace('and S', 'and s')}</strong> on ${fmt(once[0].t, false)}`,
        `${+once[0].t.slice(5, 7)}月${+once[0].t.slice(8)}日 <strong>${once.map(e => ONCE[e.label] || e.label).join('、')}</strong>`) : '';
      const rest = inMonth.length - boosts[sel] - dayItems[sel] - passes[sel] - once.length;
      ui.out.innerHTML = `<span><strong>${MON[d.getUTCMonth()]} ${d.getUTCFullYear()}</strong></span>` +
        (once.length ? `<span class="amber">${onceWords}</span>` : '') +
        `<span class="ink"><strong>${boosts[sel]}</strong> XP boosts</span><span><strong>${dayItems[sel]}</strong> day items · <strong>${passes[sel]}</strong> week passes</span>` +
        (rest ? `<span>${L(`<strong>${rest}</strong> more not drawn`, `另有 <strong>${rest}</strong> 件没有画出来`)}</span>` : '') +
        `<span>Plan: <strong>${plan}</strong></span>`;
    }

    bindTabs(ui.el, v => {
      filter = v;
      if (v === 'boost') sel = months.indexOf('2024-02');
      if (v === 'day') sel = months.indexOf('2026-09');
      if (v === 'special') sel = months.indexOf('2026-11');
      press(ui.el, v);
      draw();
    });
    hover(ui.view, x => {
      if (!geo || x < geo.x0) return;
      const i = clamp(Math.floor((x - geo.X(0)) / geo.cw), 0, months.length - 1);
      if (i !== sel) { sel = i; draw(); }
    });
    keys(ui.view, 'Shop items by month', d => { sel = clamp(sel + d, 0, months.length - 1); draw(); });
    fig.duoAction = a => {
      filter = 'all';
      press(ui.el, filter);
      if (a.month) sel = Math.max(0, months.indexOf(a.month));
      draw();
    };
    observe(ui.view, draw);
    draw();
  }

  // ------------------------------------------------- Figure 6: the courses
  function courses(fig, D) {
    let scale = 'linear', sel = 0;
    const list = D.courses, tot = list.reduce((a, c) => a + (c.xp || 0), 0);
    const PAIR = {
      'es<-en': 'EN→ES', 'fr<-en': 'EN→FR', 'zh-CN<-en': 'EN→ZH', 'en<-hi': 'HI→EN',
      'en<-zh-CN': 'ZH→EN', 'es<-zh-CN': 'ZH→ES', 'ko<-en': 'EN→KO', 'zh-HK<-zh-CN': 'ZH→YUE',
    };
    const ui = shell(fig, tabs('Scale', [['linear', 'Linear scale'], ['log', 'Log₁₀ scale']], scale));
    const t0 = ms('2024-01-01'), t1 = ms('2026-11-20');

    function draw() {
      const w = width(ui.view), showDate = w >= 540;
      const x0 = w < 480 ? 148 : 176;
      const dateW = showDate ? 136 : 0, gapX = showDate ? 24 : 0;
      const pw = w - x0 - dateW - gapX - (w < 480 ? 54 : 68), dx0 = w - dateW - 8;
      const rh = 30, max = 125265, H = list.length * rh;
      const L = v => scale === 'log' ? (v <= 0 ? 0 : Math.log10(v) / Math.log10(max)) : v / max;
      let s = '';

      s += text(x0, 10, scale === 'log' ? 'Course XP (log₁₀ scale)' : 'Course XP (linear scale)', 'ink');
      if (showDate) {
        s += text(dx0, 10, 'Last opened (2024–26)', 'ink');
        for (const [yr, lbl] of [['2024-01-01', "'24"], ['2025-01-01', "'25"], ['2026-01-01', "'26"]]) {
          const tx = dx0 + (ms(yr) - t0) / (t1 - t0) * (dateW - 8);
          s += line(tx, 16, tx, 16 + H, 'grid') + text(tx + 2, 16 + H + 15, lbl);
        }
      }

      if (scale === 'log') {
        (w < 480 ? [10, 1000, 100000] : [10, 100, 1000, 10000, 100000]).forEach(v => {
          const xx = x0 + L(v) * pw;
          s += line(xx, 16, xx, 16 + H, 'grid') + text(xx, 16 + H + 15, v >= 1000 ? (v / 1000) + 'k' : num(v), '', 'middle');
        });
      }

      list.forEach((c, i) => {
        const y = 16 + i * rh, isSel = i === sel;
        s += `<g data-i="${i}">` + rect(0, y, w, rh, 'hit');
        s += text(x0 - 8, y + 19, c.name, isSel ? 'strong' : 'ink', 'end');
        if (c.xp) {
          const bw = Math.max(2.5, L(c.xp) * pw);
          s += rect(x0, y + 7, bw, rh - 14, i === 0 ? 'bar on' : 'bar mid', 'rx="1.5"');
          s += text(x0 + bw + 6, y + 19, num(c.xp), isSel ? 'strong' : 'ink');
        } else {
          s += line(x0, y + 8, x0, y + rh - 8, 'axis');
          s += text(x0 + 7, y + 19, c.xp === 0 ? '0 XP' : (w < 480 ? 'no XP kept' : 'opened · no XP kept'));
        }
        if (showDate) {
          const tx = dx0 + (ms(c.last) - t0) / (t1 - t0) * (dateW - 8);
          s += line(dx0, y + 15, dx0 + dateW - 8, y + 15, 'grid');
          s += circle(tx, y + 15, isSel ? 4.2 : 3, i === 0 ? 'dot blue' : c.xp ? 'dot mid' : 'dot hollow');
        }
        s += '</g>';
      });

      ui.summary.innerHTML = `<span class="blue">98.2%</span> in Spanish (<b>125,265</b> XP) · French <b>2,110</b> · Chinese <b>180</b>`;
      ui.view.innerHTML = svg(w, 16 + H + (scale === 'log' || showDate ? 22 : 6), `XP across 8 opened courses on a ${scale} scale, plus last-opened date.`, s);
      all('[data-i]', ui.view).forEach(g => {
        const pick = () => { if (+g.dataset.i !== sel) { sel = +g.dataset.i; draw(); } };
        g.addEventListener('pointerenter', ev => { if (!resting(ev)) pick(); });
        g.addEventListener('click', pick);
      });
      const c = list[sel];
      ui.out.innerHTML = `<span><strong>${c.name}</strong> (${PAIR[c.id]})</span><span class="ink">${c.xp ? `<strong>${num(c.xp)} XP</strong> · ${pct(c.xp / tot, c.xp / tot < 0.01 ? 2 : 1)} of course XP` : `Opened out of curiosity · ${c.xp === 0 ? '0 XP recorded' : 'no XP kept'}`}</span><span>last touched <strong>${fmt(c.last)}</strong></span>`;
    }

    bindTabs(ui.el, v => { scale = v; press(ui.el, v); draw(); });
    keys(ui.view, 'Courses by XP', d => { sel = clamp(sel - d, 0, list.length - 1); draw(); });
    fig.duoAction = a => {
      if (a.scale) { scale = a.scale; press(ui.el, scale); }
      if (a.course) sel = Math.max(0, list.findIndex(c => c.name === a.course || c.id === a.course));
      draw();
    };
    observe(ui.view, draw);
    draw();
  }

  // ------------------------------------------------ Figure 7: where I am now
  function now(fig, D) {
    let mode = 'path', filter = 'all', sel = null;
    const credits = D.path.credits, K = D.knowledge;
    const TYPES = [
      ['CHEST', 'Lesson chest'],
      ['PRACTICE', 'Practice'],
      ['STORY', 'Story'],
      ['DUORADIO', 'DuoRadio'],
      ['VIDEO_CALL', 'Video call'],
      ['UNIT_REVIEW', 'Unit review'],
    ];
    const rowIdx = Object.fromEntries(TYPES.map(([k], i) => [k, i]));
    const tested = K.filter(k => k.seen), untested = K.length - tested.length;
    const accuracy = kind => {
      const ks = tested.filter(k => k.kind === kind);
      return pct(ks.reduce((a, k) => a + k.right, 0) / ks.reduce((a, k) => a + k.seen, 0), 1);
    };
    const seen = K.reduce((a, k) => a + k.seen, 0), right = K.reduce((a, k) => a + k.right, 0);

    const ui = shell(fig,
      tabs('View', [['path', 'Path sequence (88)'], ['skills', 'Tracked skills (73)']], mode) +
      `<div class="duo-pills" hidden role="group" aria-label="Skill kind">` +
      [['all', 'All (73)'], ['pattern', 'Patterns (53)'], ['word', 'Words (15)'], ['grammar', 'Grammar (5)']]
        .map(([k, l]) => `<button type="button" data-kind="${k}" aria-pressed="${k === 'all'}">${l}</button>`).join('') +
      `</div>`);
    const pillBox = $('.duo-pills', ui.el);
    all('[data-kind]', pillBox).forEach(b => b.addEventListener('click', () => {
      filter = b.dataset.kind;
      all('[data-kind]', pillBox).forEach(x => x.setAttribute('aria-pressed', String(x.dataset.kind === filter)));
      draw();
    }));

    let pts = [];
    function draw() {
      const w = width(ui.view);
      let s = '';
      pts = [];
      pillBox.hidden = mode !== 'skills';

      if (mode === 'path') {
        const x0 = w < 480 ? 84 : 100, pw = w - x0 - 30, rh = 30;
        const t0 = ms('2026-09-08'), t1 = ms('2026-11-11'), X = t => x0 + (Date.parse(t + ':00Z') - t0) / (t1 - t0) * pw;
        const Y = r => r * rh + 18;

        // Grid rows + right-hand counts
        TYPES.forEach(([k, l], r) => {
          const y = Y(r), cnt = credits.filter(c => c.kind === k).length;
          s += line(x0, y, x0 + pw, y) + text(x0 - 9, y + 4, l, 'ink', 'end') + text(x0 + pw + 8, y + 4, cnt, 'mono');
        });

        // Connect consecutive path steps completed within 36 hours so the 6-step unit cycle is visible
        for (let i = 1; i < credits.length; i++) {
          const a = credits[i - 1], b = credits[i];
          const dt = Date.parse(b.t + ':00Z') - Date.parse(a.t + ':00Z');
          if (dt <= 36 * 3600e3 && rowIdx[a.kind] !== rowIdx[b.kind]) {
            s += `<path d="M${f(X(a.t))},${f(Y(rowIdx[a.kind]))}L${f(X(b.t))},${f(Y(rowIdx[b.kind]))}" class="thread"/>`;
          }
        }

        // Activity dots
        const cur = sel && sel.kind ? sel : credits[credits.length - 1];
        credits.forEach(c => {
          const r = rowIdx[c.kind], x = X(c.t), y = Y(r);
          const speak = c.kind === 'VIDEO_CALL' || c.kind === 'STORY' || c.kind === 'DUORADIO';
          const cls = c === cur ? 'dot amber' : speak ? 'dot blue' : 'dot mid';
          s += circle(x, y, c === cur ? 5 : 3.8, cls);
          pts.push([x, y, c]);
        });

        const H = TYPES.length * rh;
        for (const d of ['2026-09-15', '2026-10-01', '2026-10-15', '2026-11-01']) {
          const xx = X(d + 'T00:00');
          s += line(xx, H, xx, H + 5, 'axis') + text(xx, H + 18, fmt(d, false), '', 'middle');
        }
        ui.summary.innerHTML = `Section <b>${D.path.section}</b>, Unit <b>${D.path.unit}</b> · <b>${credits.length}</b> steps since Sep 9`;
        ui.view.innerHTML = legend([
          ['blue round', 'Story, DuoRadio & Lily video call'],
          ['mid round', 'Chest, practice & unit review'],
          ['line', 'Consecutive steps within 36 hours'],
        ]) + svg(w, H + 24, 'Connected dot timeline of 88 Spanish path activities across the six recurring lesson steps.', s);
        ui.out.innerHTML = `<span><strong>${TYPES[rowIdx[cur.kind]][1]}</strong></span><span class="ink">${fmt(cur.t)} at <strong>${cur.t.slice(11)} ET</strong></span><span>Each unit cycles through all 6 steps (~15 completed of each)</span>`;
      } else {
        const x0 = 44, pw = w - x0 - 14, ph = 216, top = 14, xmax = 22;
        const X = v => x0 + 12 + v / xmax * (pw - 18), Y = a => top + ph - (a - 0.4) / 0.6 * ph;
        for (const a of [0.4, 0.6, 0.8, 1]) {
          s += line(x0, Y(a), x0 + pw, Y(a), a === 0.4 ? 'axis' : 'grid') + text(x0 - 7, Y(a) + 4, pct(a), '', 'end');
        }
        // Overall 87% accuracy benchmark line (375 / 432 tests)
        const avgAcc = right / seen;
        s += line(x0, Y(avgAcc), x0 + pw, Y(avgAcc), 'bench');
        s += text(x0 + pw - 4, Y(avgAcc) - 5, w < 480 ? `Average · ${pct(avgAcc, 0)}` : `Overall average · ${pct(avgAcc, 0)} (${right}/${seen} tests)`, 'ink halo', 'end');

        for (const v of [0, 5, 10, 15, 20]) {
          s += line(X(v), top + ph, X(v), top + ph + 4, 'axis') + text(X(v), top + ph + 17, v, '', 'middle');
        }
        s += text(x0 + pw / 2, top + ph + 34, 'Times tested →', '', 'middle');

        const totals = {}, used = {};
        tested.forEach(k => {
          const acc = k.right / k.seen, key = k.seen + ':' + acc.toFixed(3);
          totals[key] = (totals[key] || 0) + 1;
        });
        const cur = sel && sel.seen !== undefined ? sel : K[0];
        tested.forEach(k => {
          const acc = k.right / k.seen, key = k.seen + ':' + acc.toFixed(3);
          const j = (used[key] = (used[key] || 0) + 1) - 1, cnt = totals[key];
          const dx = (j - (cnt - 1) / 2) * 2.2;
          const x = Math.max(x0 + 10, X(k.seen) + dx), y = Y(Math.max(0.4, acc));
          const dim = filter !== 'all' && filter !== k.kind ? ' style="opacity:0.18"' : '';
          const cls = k === cur ? 'dot amber' : k.kind === 'word' ? 'dot blue' : k.kind === 'grammar' ? 'dot amber hollow' : 'dot mid';
          s += circle(x, y, k === cur ? 5.2 : 4, cls, dim);
          pts.push([x, y, k]);
        });

        ui.summary.innerHTML = `<b>73</b> tracked skills · <b>${num(seen)}</b> tests · <span class="blue">${pct(avgAcc, 0)}</span> correct`;
        ui.view.innerHTML = legend([
          ['mid round', `Sentence pattern (${accuracy('pattern')})`],
          ['blue round', `Vocabulary word (${accuracy('word')})`],
          ['amber hollow', `Grammar rule (${accuracy('grammar')})`],
        ]) + `<p class="duo-note">${untested} sentence patterns have no tests yet and are not plotted.</p>` + svg(w, top + ph + 40, `Scatter plot of ${tested.length} tested Spanish skills by times tested and accuracy.`, s);

        const label = { word: 'Vocabulary word', pattern: 'Sentence pattern', grammar: 'Grammar rule' }[cur.kind];
        ui.out.innerHTML = `<span><strong>${label}</strong> (hashed ID)</span><span class="ink">tested <strong>${cur.seen}×</strong></span><span><strong>${cur.right}</strong> right · <span class="${cur.wrong ? 'amber' : ''}">${cur.wrong} wrong</span> (${pct(cur.right / cur.seen, 0)})</span><span>last tested <strong>${fmt(cur.last)}</strong></span>`;
      }
    }

    bindTabs(ui.el, v => { mode = v; sel = null; press(ui.el, v); draw(); });
    hover(ui.view, (x, y) => {
      let b = null, bd = 20;
      pts.forEach(p => {
        const d = Math.hypot(p[0] - x, p[1] - y);
        if (d < bd) { bd = d; b = p[2]; }
      });
      if (b && b !== sel) { sel = b; draw(); }
    });
    keys(ui.view, L('Path steps and skills', '路径步骤和技能'), d => {
      const list = pts.map(p => p[2]).filter(k => mode === 'path' || filter === 'all' || k.kind === filter), at = list.indexOf(sel);
      if (list.length) { sel = list[at < 0 ? (d > 0 ? 0 : list.length - 1) : clamp(at + d, 0, list.length - 1)]; draw(); }
    });
    fig.duoAction = a => {
      if (a.view) { mode = a.view; sel = null; press(ui.el, mode); }
      draw();
    };
    observe(ui.view, draw);
    draw();
  }

  // ------------------------------------------------------------------- boot
  const early = {}; // the last link pressed for a figure that was not ready yet
  const figures = {
    'duo-run': run,
    'duo-ladder': ladder,
    'duo-calendar': calendar,
    'duo-clock': clock,
    'duo-receipts': receipts,
    'duo-courses': courses,
    'duo-now': now,
  };
  fetch(first.dataset.src).then(r => {
    if (!r.ok) throw Error('data unavailable');
    return r.json();
  }).then(D => {
    return window.inTurns(Object.entries(figures), ([id, mount]) => {
      const fig = document.getElementById(id);
      if (!fig) return;
      try { mount(fig, D); if (early[id]) fig.duoAction(early[id]); } catch (e) { console.error(id, e); window.figureFailed(fig); }
    });
  }).catch(e => {
    console.error(e);
    Object.keys(figures).forEach(id => {
      const fig = document.getElementById(id);
      if (fig) window.figureFailed(fig);
    });
  });

  document.addEventListener('click', ev => {
    const a = ev.target.closest('a.act[href^="#duo-"]');
    if (!a) return;
    const fig = document.getElementById(a.getAttribute('href').slice(1));
    if (fig && fig.duoAction) fig.duoAction(a.dataset);
    else if (fig) early[fig.id] = a.dataset;
  });
})();
