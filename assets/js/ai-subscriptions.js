/* An opening figure in plain DOM, then six open-paper HiDPI Canvas + 3D + spring-animated analytical instruments for
   "What every AI subscription actually buys you".
   Zero third-party libraries — pure vanilla Canvas 2D, 3D orbital projection,
   animated cubic-Bézier Sankey flows, 12-month credit rollover arcs, spring-
   sorted realized-value leaderboard, and radial breakdown ring. */
(function () {
  'use strict';

  const PROV_COL = {
    google: '#0155bf',
    anthropic: '#c05621',
    openai: '#087353',
  };

  const CAT_COL = {
    apiCredits: '#1e293b',
    storage: '#0155bf',
    youtube: '#d63426',
    healthHome: '#c6840b',
    health: '#0b7f86',
    home: '#c6840b',
    colab: '#4f46e5',
    flow: '#7c3aed',
    otherMedia: '#a855f7',
    compute: '#0387e7',
  };

  const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const lerp = (a, b, t) => a + (b - a) * t;

  function el(tag, attrs, text) {
    const node = document.createElement(tag);
    if (attrs) {
      for (const [k, v] of Object.entries(attrs)) {
        if (v === null || v === undefined) continue;
        if (k === 'class') node.className = v;
        else if (k === 'html') node.innerHTML = v;
        else node.setAttribute(k, String(v));
      }
    }
    if (text !== undefined && text !== null) node.textContent = String(text);
    return node;
  }

  function theme(fig) {
    const cs = getComputedStyle(fig);
    const get = (k, fb) => cs.getPropertyValue(k).trim() || fb;
    return {
      bg: get('--bg', '#ffffff'),
      subtle: get('--subtle', '#f3f3f2'),
      fg: get('--fg', '#282828'),
      fg2: get('--fg-2', '#504945'),
      fg3: get('--fg-3', '#676767'),
      line: get('--line', '#e6e5e3'),
      line2: get('--line-2', '#cfcecb'),
      google: get('--ai-google', '#0155bf'),
      claude: get('--ai-claude', '#c05621'),
      openai: get('--ai-openai', '#087353'),
      media: get('--ai-media', '#6d52b3'),
      amber: get('--ai-amber', '#8a5700'),
      red: get('--ai-red', '#ad2111'),
      slate: get('--ai-slate', '#647080'),
      sans: get('--font-sans', 'Inter, -apple-system, BlinkMacSystemFont, sans-serif'),
      mono: get('--font-mono', '"IBM Plex Mono", ui-monospace, SFMono-Regular, monospace'),
    };
  }

  function rgba(hex, a) {
    if (!hex || !hex.startsWith('#')) return hex || `rgba(40,40,40,${a})`;
    const h = hex.length === 4
      ? [parseInt(hex[1] + hex[1], 16), parseInt(hex[2] + hex[2], 16), parseInt(hex[3] + hex[3], 16)]
      : [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
    return `rgba(${h[0]},${h[1]},${h[2]},${a})`;
  }

  function setupCanvas(canvas) {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(280, Math.round(rect.width));
    const h = Math.max(180, Math.round(rect.height));
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx, w, h };
  }

  function roundRect(ctx, x, y, w, h, r) {
    const rr = Math.min(r, Math.max(0, w / 2), Math.max(0, h / 2));
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  }

  function haloText(ctx, text, x, y, fill, bg, align = 'left', baseline = 'middle', font = null) {
    if (font) ctx.font = font;
    ctx.textAlign = align;
    ctx.textBaseline = baseline;
    ctx.lineJoin = 'round';
    ctx.lineWidth = 3.6;
    ctx.strokeStyle = bg;
    ctx.strokeText(text, x, y);
    ctx.fillStyle = fill;
    ctx.fillText(text, x, y);
  }

  function drawSphere3D(ctx, x, y, r, baseCol, bgCol, alpha = 0.94, active = false) {
    if (active) {
      ctx.beginPath();
      ctx.arc(x, y, r + 5.5, 0, Math.PI * 2);
      ctx.fillStyle = rgba(baseCol, 0.16);
      ctx.fill();
      ctx.strokeStyle = rgba(baseCol, 0.55);
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
    const g = ctx.createRadialGradient(x - r * 0.34, y - r * 0.36, r * 0.08, x, y, r);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.28, rgba(baseCol, Math.min(1, alpha + 0.05)));
    g.addColorStop(1, rgba(baseCol, alpha * 0.82));
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = bgCol;
    ctx.lineWidth = 1.1;
    ctx.stroke();
  }

  function fmtUSD(v, decimals) {
    const neg = v < 0;
    const abs = Math.abs(v);
    const d = decimals !== undefined ? decimals : (abs >= 100 || Math.abs(abs - Math.round(abs)) < 0.005 ? 0 : 2);
    return (neg ? '−$' : '$') + abs.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
  }

  function fmtUSDExact(v) {
    const neg = v < 0;
    const abs = Math.abs(v);
    return (neg ? '−$' : '$') + abs.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  function fmtSignedUSD(v) {
    const sign = v > 0 ? '+' : v < 0 ? '−' : '';
    const abs = Math.abs(v);
    const d = abs >= 100 ? 0 : 2;
    return sign + '$' + abs.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
  }

  function fmtMult(val, price) {
    if (!price) return '—';
    const m = val / price;
    return (m >= 10 ? m.toFixed(1) : m.toFixed(2)) + '×';
  }

  function planPrice(p, annual) {
    return annual && p.annualMonthly ? p.annualMonthly : p.price;
  }

  function planVal(p, layer) {
    return layer === 'hard' ? p.totals.hard : layer === 'max' ? p.totals.max : p.totals.real;
  }

  function makeTooltip(parent) {
    const tip = el('div', { class: 'ais-tip' });
    parent.appendChild(tip);
    return {
      show(html, x, y) {
        tip.innerHTML = html;
        tip.classList.add('show');
        const rw = parent.clientWidth || 600;
        const rh = parent.clientHeight || 360;
        const tw = tip.offsetWidth || 210;
        const th = tip.offsetHeight || 64;
        const left = clamp(x + 14, 8, Math.max(8, rw - tw - 8));
        const top = y - th - 12 > 6 ? y - th - 12 : clamp(y + 14, 8, Math.max(8, rh - th - 8));
        tip.style.left = left + 'px';
        tip.style.top = top + 'px';
      },
      hide() {
        tip.classList.remove('show');
      },
    };
  }

  // A mouse points at a canvas, a finger taps it. After a tap the answer stays until the next tap somewhere else.
  function pointAt(canvas, show, hide) {
    canvas.addEventListener('pointermove', evt => { if (evt.pointerType !== 'touch') show(evt); });
    canvas.addEventListener('pointerleave', evt => { if (evt.pointerType !== 'touch') hide(); });
    canvas.addEventListener('click', show);
    document.addEventListener('click', evt => { if (evt.target !== canvas) hide(); });
  }

  const registry = {};

  /* =========================================================================
     OPENING FIGURE: TAP THE BILLS YOU ALREADY PAY
     Only list prices here, no estimates. A plan counts for a bill when it covers what that bill buys.
     ========================================================================= */
  function mountBills(fig, data) {
    const body = fig.querySelector('.ais-body');
    const BILLS = [
      { id: 'storage', label: '2 TB of storage', price: 10, covers: p => (p.hard.storageTB >= 2 ? 10 : 0) },
      { id: 'lite', label: 'YouTube Lite', price: 8.99, covers: p => Math.min(8.99, p.hard.youtube) },
      { id: 'family', label: 'YouTube Family', price: 26.99, covers: p => (p.hard.youtube >= 26.99 ? 26.99 : 0) },
      { id: 'health', label: 'Health Premium', price: 9.99, covers: p => p.hard.health },
      { id: 'home', label: 'Home Premium', price: 10, covers: p => Math.min(10, p.hard.home) },
      { id: 'colab', label: '200 Colab units', price: 19.98, covers: p => Math.min(19.98, p.hard.colab) },
      { id: 'api', label: '$200 of API calls', price: 200, covers: p => Math.min(200, p.hard.apiCredits) },
    ];
    const LOW = -60, HIGH = 200;          // the axis, in dollars; Pro 500 runs off the end
    const at = v => ((clamp(v, LOW, HIGH) - LOW) / (HIGH - LOW)) * 100;
    const picked = new Set();
    let chosen = null;

    const chips = el('div', { class: 'ais-bills', role: 'group', 'aria-label': 'Bills you already pay' });
    const chipOf = {};
    BILLS.forEach(b => {
      const c = el('button', { type: 'button', 'aria-pressed': 'false' }, b.label + (b.id === 'api' ? '' : ' '));
      if (b.id !== 'api') c.append(el('span', null, fmtUSD(b.price)));
      c.addEventListener('click', () => {
        if (picked.has(b.id)) picked.delete(b.id); else picked.add(b.id);
        if (picked.has(b.id) && b.id === 'lite') picked.delete('family');
        if (picked.has(b.id) && b.id === 'family') picked.delete('lite');
        chosen = null;
        update();
      });
      chips.append(c);
      chipOf[b.id] = c;
    });

    const say = el('p', { class: 'ais-say', role: 'status' });
    const top = el('div', { class: 'ais-net-top', 'aria-hidden': 'true' });
    top.append(el('span', null, 'AI plan'), el('span', null, 'You’d pay a month'));
    const list = el('ol', { class: 'ais-net' });
    const rows = {};
    data.plans.forEach(p => {
      const btn = el('button', { type: 'button' });
      const name = el('span', { class: 'n' });
      name.append(el('i', { style: 'background:' + PROV_COL[p.provider] }), document.createTextNode(p.name));
      const bar = el('span', { class: 'b', 'aria-hidden': 'true' });
      const fill = el('i', { class: 'f' });
      bar.append(fill, el('i', { class: 't', style: `left:${at(p.price)}%` }), el('i', { class: 'z', style: `left:${at(0)}%` }));
      const net = el('span', { class: 'v' });
      btn.append(name, bar, net);
      btn.addEventListener('click', () => { chosen = p.id; update(); });
      const li = el('li');
      li.append(btn);
      list.append(li);
      rows[p.id] = { p, li, btn, fill, net, rank: -1 };
    });
    body.innerHTML = '';
    body.append(chips, say, top, list);

    function update() {
      BILLS.forEach(b => chipOf[b.id].setAttribute('aria-pressed', picked.has(b.id) ? 'true' : 'false'));
      const scored = data.plans.map((p, i) => {
        const off = BILLS.reduce((sum, b) => sum + (picked.has(b.id) ? b.covers(p) : 0), 0);
        return { p, i, off, net: Math.round((p.price - off) * 100) / 100 };
      }).sort((a, b) => a.net - b.net || a.i - b.i);
      const shown = scored.find(s => s.p.id === chosen) || (picked.size ? scored.find(s => s.off > 0) : null);
      const held = document.activeElement;
      const rowH = list.firstChild.offsetHeight || 32;
      scored.forEach((s, rank) => {
        const r = rows[s.p.id], ahead = s.net < 0;
        const moved = r.rank < 0 || reducedMotion ? 0 : (r.rank - rank) * rowH;
        list.append(r.li);
        r.rank = rank;
        if (moved) {
          r.li.style.transition = 'none';
          r.li.style.transform = `translateY(${moved}px)`;
          requestAnimationFrame(() => requestAnimationFrame(() => { r.li.style.transition = ''; r.li.style.transform = ''; }));
        }
        const a = at(Math.min(0, s.net)), b = at(Math.max(0, s.net));
        r.fill.style.left = a + '%';
        r.fill.style.width = (b - a) + '%';
        r.fill.style.background = ahead ? 'var(--good)' : '';
        r.fill.classList.toggle('cut', s.net > HIGH);
        r.net.textContent = ahead ? '+' + fmtUSDExact(-s.net) : s.net === 0 ? '$0' : fmtUSDExact(s.net);
        r.net.classList.toggle('good', s.net <= 0);
        r.btn.setAttribute('aria-pressed', shown === s ? 'true' : 'false');
      });
      if (held && list.contains(held) && document.activeElement !== held) held.focus({ preventScroll: true });
      say.textContent = '';
      if (!shown) { say.textContent = 'Nothing tapped yet, so every plan costs its full price.'; return; }
      say.append(el('b', null, shown.p.name));
      say.append(shown.off < 0.005
        ? ` replaces none of these bills. You’d pay the full ${fmtUSDExact(shown.p.price)}.`
        : shown.net === 0
          ? ` costs ${fmtUSDExact(shown.p.price)} and replaces ${fmtUSDExact(shown.off)} of bills. You’d pay nothing for it.`
        : shown.net < 0
          ? ` costs ${fmtUSDExact(shown.p.price)} and replaces ${fmtUSDExact(shown.off)} of bills. You’d be ${fmtUSDExact(-shown.net)} ahead every month.`
          : ` costs ${fmtUSDExact(shown.p.price)} and replaces ${fmtUSDExact(shown.off)} of bills. You’d pay ${fmtUSDExact(shown.net)} a month.`);
    }
    update();
    fig.classList.add('ready');

    const SETS = { google: ['storage', 'lite', 'health', 'home', 'colab'], api: ['api'] };
    registry['ai-bills'] = {
      act(cmd) {
        picked.clear();
        (SETS[cmd] || []).forEach(id => picked.add(id));
        chosen = null;
        update();
      },
    };
  }

  /* =========================================================================
     FIGURE 1: DRAGGABLE 3D VALUE CUBE + 2D FRONTIER + STACKED BARS
     ========================================================================= */
  function mountLandscape(fig, data) {
    const body = fig.querySelector('.ais-body');
    const state = {
      view: 'cube',         // 'cube' | 'scatter' | 'bars'
      layer: 'real',        // 'hard' | 'real' | 'max'
      annual: false,
      selectedId: 'google-ai-pro',
      hoverId: null,
      yaw: -0.62,
      pitch: 0.34,
      vyaw: 0,
      vpitch: 0,
      dragging: false,
      lastX: 0,
      lastY: 0,
      barAnim: {},          // spring-interpolated bar values
    };
    data.plans.forEach(p => { state.barAnim[p.id] = { hard: p.totals.hard, media: p.media.real, comp: p.compute.real }; });

    const head = el('div', { class: 'ais-head' });
    const legend = el('div', { class: 'ais-legend' });
    legend.innerHTML = [
      '<span class="g"><i></i>Google AI</span>',
      '<span class="c"><i></i>Claude</span>',
      '<span class="o"><i></i>OpenAI</span>',
      '<span class="sq ink"><i></i>Hard Floor</span>',
      '<span class="sq m"><i></i>Media / Flow</span>',
    ].join('');

    const acts = el('div', { class: 'ais-actions' });
    const views = el('div', { class: 'tabs', role: 'group', 'aria-label': 'View' });
    const layers = el('div', { class: 'pills', role: 'group', 'aria-label': 'Value counted' });
    acts.append(views, layers);
    const viewBtns = [
      ['cube', '3D Cube'],
      ['scatter', '2D Frontier'],
      ['bars', 'Stacked Bars'],
    ].map(([id, lbl]) => {
      const b = el('button', { type: 'button', 'aria-pressed': state.view === id ? 'true' : 'false' }, lbl);
      b.addEventListener('click', () => { state.view = id; syncButtons(); drawNow(); });
      views.appendChild(b);
      return [id, b];
    });
    const layerBtns = [
      ['hard', 'Hard Floor'],
      ['real', 'Realistic'],
      ['max', 'Max Cap'],
    ].map(([id, lbl]) => {
      const b = el('button', { type: 'button', 'aria-pressed': state.layer === id ? 'true' : 'false' }, lbl);
      b.addEventListener('click', () => { state.layer = id; syncButtons(); drawNow(); });
      layers.appendChild(b);
      return [id, b];
    });
    const annualBtn = el('button', { type: 'button', 'aria-pressed': 'false' }, 'Annual');
    annualBtn.addEventListener('click', () => { state.annual = !state.annual; syncButtons(); drawNow(); });
    layers.appendChild(annualBtn);
    head.append(legend, acts);

    const wrap = el('div', { class: 'ais-canvas-wrap' });
    const canvas = el('canvas', { class: 'ais-canvas draggable', style: '--h: 385px', role: 'img', 'aria-label': 'Chart of twelve AI plans by monthly price, compute and media value, and hard retail floor. On realistic use Google AI Ultra 20x is highest at about $3,982 a month and ChatGPT Go lowest at $18.' });
    wrap.appendChild(canvas);
    const tip = makeTooltip(wrap);
    const readout = el('div', { class: 'ais-readout' });

    body.innerHTML = '';
    body.append(head, wrap, readout);

    let hitPoints = [];

    function syncButtons() {
      viewBtns.forEach(([id, b]) => b.setAttribute('aria-pressed', state.view === id ? 'true' : 'false'));
      layerBtns.forEach(([id, b]) => b.setAttribute('aria-pressed', state.layer === id ? 'true' : 'false'));
      annualBtn.setAttribute('aria-pressed', state.annual ? 'true' : 'false');
      canvas.classList.toggle('draggable', state.view === 'cube');
      legend.querySelectorAll('.sq').forEach(s => { s.hidden = state.view !== 'bars'; });
    }

    function updateReadout() {
      const id = state.hoverId || state.selectedId;
      const p = data.plans.find(x => x.id === id) || data.plans[0];
      const price = planPrice(p, state.annual);
      const cls = p.provider === 'google' ? 'g' : p.provider === 'anthropic' ? 'c' : 'o';
      readout.innerHTML = `
        <span><strong class="${cls}">${p.name}</strong> <span class="mono">${fmtUSDExact(price)}/mo${state.annual && p.annualMonthly ? ' (yr)' : ''}</span> · ${p.primaryModel} · <span class="muted">${p.perks[0]}</span></span>
        <span class="mono">Floor <strong>${fmtUSDExact(p.totals.hard)}</strong> (${fmtMult(p.totals.hard, price)}) · Real <strong>${fmtUSD(p.totals.real)}</strong> (${fmtMult(p.totals.real, price)}) · Max <strong>${fmtUSD(p.totals.max)}</strong></span>
      `;
    }

    function project3D(nx, ny, nz, cx, cy, scale) {
      // Center cube in [-1, 1]^3
      const x0 = (nx - 0.5) * 2;
      const y0 = (ny - 0.5) * 2;
      const z0 = (nz - 0.5) * 2;
      const cyaw = Math.cos(state.yaw), syaw = Math.sin(state.yaw);
      const cp = Math.cos(state.pitch), sp = Math.sin(state.pitch);
      const xr = x0 * cyaw - y0 * syaw;
      const yr = x0 * syaw + y0 * cyaw;
      const zr = z0 * cp - yr * sp;
      const depth = z0 * sp + yr * cp;
      const persp = 4.2 / (4.2 - depth * 0.68);
      return {
        x: cx + xr * scale * persp,
        y: cy - zr * scale * persp,
        depth,
        persp,
      };
    }

    function drawCube(ctx, w, h, C) {
      hitPoints = [];
      const cx = w * 0.50;
      const cy = h * 0.47;
      const scale = w < 500 ? Math.min(w * 0.23, h * 0.31) : Math.min(w * 0.30, h * 0.295);

      // Subtle shaded floor (Z = 0)
      const f00 = project3D(0, 0, 0, cx, cy, scale);
      const f10 = project3D(1, 0, 0, cx, cy, scale);
      const f11 = project3D(1, 1, 0, cx, cy, scale);
      const f01 = project3D(0, 1, 0, cx, cy, scale);
      ctx.beginPath();
      ctx.moveTo(f00.x, f00.y); ctx.lineTo(f10.x, f10.y); ctx.lineTo(f11.x, f11.y); ctx.lineTo(f01.x, f01.y);
      ctx.closePath();
      ctx.fillStyle = rgba(C.fg3, 0.045);
      ctx.fill();

      // Floor grid lines
      ctx.strokeStyle = rgba(C.line2, 0.55);
      ctx.lineWidth = 0.7;
      for (const t of [0.25, 0.5, 0.75]) {
        const a = project3D(t, 0, 0, cx, cy, scale), b = project3D(t, 1, 0, cx, cy, scale);
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
        const c = project3D(0, t, 0, cx, cy, scale), d = project3D(1, t, 0, cx, cy, scale);
        ctx.beginPath(); ctx.moveTo(c.x, c.y); ctx.lineTo(d.x, d.y); ctx.stroke();
      }

      // 12 edges of the cube
      const corners = [];
      for (let ix = 0; ix <= 1; ix++) for (let iy = 0; iy <= 1; iy++) for (let iz = 0; iz <= 1; iz++) {
        corners.push({ ix, iy, iz, p: project3D(ix, iy, iz, cx, cy, scale) });
      }
      const getC = (ix, iy, iz) => corners.find(c => c.ix === ix && c.iy === iy && c.iz === iz).p;
      const edges = [
        [[0,0,0],[1,0,0]], [[1,0,0],[1,1,0]], [[1,1,0],[0,1,0]], [[0,1,0],[0,0,0]],
        [[0,0,1],[1,0,1]], [[1,0,1],[1,1,1]], [[1,1,1],[0,1,1]], [[0,1,1],[0,0,1]],
        [[0,0,0],[0,0,1]], [[1,0,0],[1,0,1]], [[1,1,0],[1,1,1]], [[0,1,0],[0,1,1]],
      ];
      edges.forEach(([a, b], idx) => {
        const pa = getC(...a), pb = getC(...b);
        ctx.beginPath();
        ctx.moveTo(pa.x, pa.y); ctx.lineTo(pb.x, pb.y);
        ctx.strokeStyle = idx < 4 ? rgba(C.fg3, 0.42) : rgba(C.line2, 0.65);
        ctx.lineWidth = idx < 4 ? 1.0 : 0.75;
        ctx.stroke();
      });

      // Axis captions anchored cleanly inside canvas bounds
      const axX = project3D(0.5, -0.14, 0, cx, cy, scale);
      const axY = project3D(-0.14, 0.5, 0, cx, cy, scale);
      const axZ = project3D(0, 0, 1.12, cx, cy, scale);
      haloText(ctx, 'PRICE ($5 → $500, log)', clamp(axX.x, 74, w - 74), clamp(axX.y, 14, h - 10), C.fg3, C.bg, 'center', 'middle', `600 11px ${C.mono}`);
      haloText(ctx, state.layer === 'max' ? 'MAX COMPUTE (log)' : 'COMPUTE + MEDIA (log)', clamp(axY.x, 78, w - 78), clamp(axY.y, 14, h - 10), C.fg3, C.bg, 'center', 'middle', `600 11px ${C.mono}`);
      haloText(ctx, 'HARD FLOOR ($0 → $507)', clamp(axZ.x, 78, w - 78), clamp(axZ.y, 14, h - 10), C.google, C.bg, 'center', 'middle', `600 11px ${C.mono}`);

      // Compute normalized coordinates for all 12 plans
      const logPMin = Math.log10(4), logPMax = Math.log10(600);
      const yMaxRef = state.layer === 'max' ? 14000 : 4500;
      const logYMin = Math.log10(12), logYMax = Math.log10(yMaxRef);

      const items = data.plans.map(p => {
        const price = planPrice(p, state.annual);
        const nx = clamp((Math.log10(price) - logPMin) / (logPMax - logPMin), 0.03, 0.97);
        const cmVal = state.layer === 'hard'
          ? Math.max(12, p.totals.hard)
          : Math.max(12, (state.layer === 'max' ? p.media.max + p.compute.max : p.media.real + p.compute.real));
        const ny = clamp((Math.log10(cmVal) - logYMin) / (logYMax - logYMin), 0.03, 0.97);
        const nz = clamp(p.totals.hard / 530, 0, 0.97);
        const pt = project3D(nx, ny, nz, cx, cy, scale);
        const fl = project3D(nx, ny, 0, cx, cy, scale);
        const mult = planVal(p, state.layer) / price;
        const r = clamp(5.2 + Math.log10(Math.max(1, mult)) * 4.5, 5.2, 11.8) * pt.persp;
        return { p, price, nx, ny, nz, pt, fl, r, mult };
      }).sort((a, b) => a.pt.depth - b.pt.depth);

      // Draw floor drop-stems and spheres back-to-front
      const placedLabels = [];
      items.forEach(it => {
        const col = PROV_COL[it.p.provider];
        const isAct = it.p.id === state.hoverId || it.p.id === state.selectedId;

        // Shadow dot on Z=0 floor
        ctx.beginPath();
        ctx.ellipse(it.fl.x, it.fl.y, Math.max(2.5, it.r * 0.55), Math.max(1.5, it.r * 0.3), 0, 0, Math.PI * 2);
        ctx.fillStyle = rgba(col, it.nz > 0.02 ? 0.22 : 0.08);
        ctx.fill();

        // Vertical drop stem if floating above Z=0
        if (it.nz > 0.01) {
          ctx.beginPath();
          ctx.moveTo(it.fl.x, it.fl.y);
          ctx.lineTo(it.pt.x, it.pt.y);
          ctx.save();
          ctx.setLineDash([2.5, 2.5]);
          ctx.strokeStyle = rgba(col, isAct ? 0.85 : 0.48);
          ctx.lineWidth = isAct ? 1.5 : 1.05;
          ctx.stroke();
          ctx.restore();
        }

        drawSphere3D(ctx, it.pt.x, it.pt.y, it.r, col, C.bg, isAct ? 1 : 0.92, isAct);
        hitPoints.push({ p: it.p, x: it.pt.x, y: it.pt.y, r: Math.max(12, it.r + 4) });
      });

      // Second pass: collision-avoidant halo labels (prioritize active + highest value)
      const labelOrder = items.slice().sort((a, b) => {
        const aa = (a.p.id === state.hoverId || a.p.id === state.selectedId) ? 1 : 0;
        const ba = (b.p.id === state.hoverId || b.p.id === state.selectedId) ? 1 : 0;
        if (aa !== ba) return ba - aa;
        return b.p.totals.real - a.p.totals.real;
      });
      labelOrder.forEach(it => {
        const isAct = it.p.id === state.hoverId || it.p.id === state.selectedId;
        const txt = it.p.shortName + (isAct ? ` (${fmtMult(planVal(it.p, state.layer), it.price)})` : '');
        const boxW = txt.length * 6.0;
        const flipLeft = it.pt.x + it.r + 6 + boxW > w - 6;
        const align = flipLeft ? 'right' : 'left';
        const lx = flipLeft ? it.pt.x - it.r - 5 : it.pt.x + it.r + 5;
        const bx0 = flipLeft ? lx - boxW : lx;
        let ly = it.pt.y - 2;
        let collides = false;
        for (const b of placedLabels) {
          if (Math.abs(ly - b.y) < 12 && bx0 < b.x + b.w && bx0 + boxW > b.x) {
            ly = b.y + (ly >= b.y ? 12 : -12);
          }
        }
        for (const b of placedLabels) {
          if (Math.abs(ly - b.y) < 10.5 && bx0 < b.x + b.w && bx0 + boxW > b.x) {
            collides = true;
            break;
          }
        }
        if (!collides || isAct) {
          placedLabels.push({ x: bx0, y: ly, w: boxW });
          haloText(ctx, txt, lx, ly, isAct ? C.fg : C.fg2, C.bg, align, 'middle', `${isAct ? '600' : '500'} 11px ${C.sans}`);
        }
      });

      // Subtle drag cue in top-right
      ctx.font = `500 11px ${C.mono}`;
      ctx.fillStyle = C.fg3;
      ctx.textAlign = 'right';
      ctx.textBaseline = 'top';
      ctx.fillText('DRAG TO TURN · TAP A BALL', w - 6, 6);
    }

    function drawScatter(ctx, w, h, C) {
      hitPoints = [];
      const pad = { l: 58, r: 24, t: 22, b: 36 };
      const pw = w - pad.l - pad.r;
      const ph = h - pad.t - pad.b;

      const xMin = Math.log10(3.5), xMax = Math.log10(700);
      const yMinVal = state.layer === 'hard' ? 2.5 : 10;
      const yMaxVal = state.layer === 'hard' ? 900 : state.layer === 'max' ? 20000 : 7000;
      const yMin = Math.log10(yMinVal), yMax = Math.log10(yMaxVal);
      const sx = v => pad.l + ((Math.log10(Math.max(3.5, v)) - xMin) / (xMax - xMin)) * pw;
      const sy = v => pad.t + ph - ((Math.log10(Math.max(yMinVal, v)) - yMin) / (yMax - yMin)) * ph;

      // Grid
      ctx.strokeStyle = C.line; ctx.lineWidth = 0.8;
      ctx.font = `11px ${C.mono}`; ctx.fillStyle = C.fg3;
      [5, 10, 20, 50, 100, 200, 500].forEach(xv => {
        const x = sx(xv);
        ctx.beginPath(); ctx.moveTo(x, pad.t); ctx.lineTo(x, pad.t + ph); ctx.stroke();
        ctx.textAlign = 'center'; ctx.textBaseline = 'top';
        ctx.fillText('$' + xv, x, pad.t + ph + 7);
      });
      const yTicks = state.layer === 'hard' ? [5, 20, 100, 500] : [20, 100, 500, 2000, 10000];
      yTicks.filter(v => v >= yMinVal && v <= yMaxVal).forEach(yv => {
        const y = sy(yv);
        ctx.beginPath(); ctx.moveTo(pad.l, y); ctx.lineTo(pad.l + pw, y); ctx.stroke();
        ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
        ctx.fillText(fmtUSD(yv, 0), pad.l - 7, y);
      });

      const narrow = w < 520;

      // Clipped iso-multiplier rays
      ctx.save();
      ctx.beginPath(); ctx.rect(pad.l, pad.t, pw, ph); ctx.clip();
      const rays = state.layer === 'hard' ? [1, 2, 5] : [1, 5, 10, 20, 50];
      rays.forEach(m => {
        ctx.beginPath();
        ctx.moveTo(sx(3.5), sy(3.5 * m));
        ctx.lineTo(sx(700), sy(700 * m));
        ctx.setLineDash(m === 1 ? [4, 3] : [2, 4]);
        ctx.strokeStyle = m === 1 ? rgba(C.red, 0.72) : C.line2;
        ctx.lineWidth = m === 1 ? 1.4 : 0.9;
        ctx.stroke();
        ctx.setLineDash([]);
        const lxP = m === 1 ? 45 : !narrow ? (m === 50 ? 55 : 44)
          : state.layer === 'hard' ? 11 : m === 50 ? 9 : m === 5 || state.layer === 'max' ? 14 : 11;
        const lyV = lxP * m;
        if (lyV > yMinVal * 1.15 && lyV < yMaxVal * 0.85) {
          haloText(ctx, m === 1 ? '1× break-even' : m + '×', sx(lxP), sy(lyV) + (m === 1 ? 11 : -7), m === 1 ? C.red : C.fg3, C.bg, 'left', 'middle', `500 11px ${C.mono}`);
        }
      });
      ctx.restore();

      const offsets = {
        'google-ai-plus': [9, -6], 'chatgpt-go': [9, 10],
        'google-ai-pro': [10, -7], 'claude-pro': [10, 3], 'chatgpt-plus': [10, 12],
        'google-ai-ultra-5x': [-9, -8], 'claude-max': [10, -1], 'chatgpt-pro-100': [10, 11],
        'google-ai-ultra-20x': [-9, -8], 'claude-ultra': [10, -1], 'chatgpt-pro-200': [10, 11],
        'chatgpt-pro-500': [-10, -9],
      };
      if (narrow) {
        offsets['chatgpt-pro-500'] = [0, -14, 'center'];
        if (state.layer === 'hard') offsets['google-ai-plus'] = [0, -14, 'center'];
        else offsets['claude-max'] = [-9, 6];
      }
      // Claude Pro and ChatGPT Plus share a price, so their $0 markers sit side by side.
      const zeroShift = { 'claude-pro': -6, 'chatgpt-plus': 6 };

      data.plans.forEach(p => {
        const price = planPrice(p, state.annual);
        const val = planVal(p, state.layer);
        const zero = state.layer === 'hard' && val <= 0;
        const x = sx(price) + (zero ? zeroShift[p.id] || 0 : 0);
        const y = zero ? pad.t + ph - 8 : sy(val);
        const isAct = p.id === state.hoverId || p.id === state.selectedId;
        const col = PROV_COL[p.provider];

        if (zero) {
          ctx.beginPath(); ctx.arc(x, y, 5.2, 0, Math.PI * 2);
          ctx.fillStyle = C.bg; ctx.fill();
          ctx.strokeStyle = col; ctx.lineWidth = 1.8; ctx.stroke();
        } else {
          drawSphere3D(ctx, x, y, isAct ? 8 : 6.4, col, C.bg, 0.95, isAct);
        }
        hitPoints.push({ p, x, y, r: 12 });

        const [dx, dy, al] = zero ? [-5, p.id === 'claude-pro' ? -27 : -14, 'left'] : offsets[p.id] || [9, 0];
        const align = al || (dx < 0 ? 'right' : 'left');
        haloText(ctx, p.shortName + (zero ? ' ($0)' : ''), x + dx, y + dy, isAct ? C.fg : C.fg2, C.bg, align, 'middle', `${isAct ? '600' : '500'} 11px ${C.sans}`);
      });

      ctx.font = `11px ${C.sans}`; ctx.fillStyle = C.fg3;
      ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
      ctx.fillText('Monthly subscription price (log scale)', pad.l + pw / 2, h - 4);
    }

    function drawBars(ctx, w, h, C) {
      hitPoints = [];
      const padL = w < 520 ? 92 : 184;
      const padR = w < 520 ? 106 : 118;
      const padT = 22, padB = 18;
      const pw = w - padL - padR;

      const sorted = data.plans.slice().sort((a, b) => planVal(b, state.layer) - planVal(a, state.layer));
      const rowH = (h - padT - padB) / sorted.length;
      const maxVal = Math.max(
        state.layer === 'hard' ? 540 : state.layer === 'max' ? 12800 : 4200,
        ...sorted.map(p => Math.max(planVal(p, state.layer), planPrice(p, state.annual)))
      );

      // Grid ticks
      ctx.font = `11px ${C.mono}`; ctx.fillStyle = C.fg3;
      for (let i = 0; i <= 4; i += w < 520 ? 2 : 1) {
        const v = (maxVal / 4) * i;
        const x = padL + (v / maxVal) * pw;
        ctx.beginPath(); ctx.moveTo(x, padT - 4); ctx.lineTo(x, h - padB);
        ctx.strokeStyle = C.line; ctx.lineWidth = 0.8; ctx.stroke();
        ctx.textAlign = i === 0 ? 'left' : 'center'; ctx.textBaseline = 'bottom';
        ctx.fillText(fmtUSD(v, 0), x, padT - 6);
      }

      let needsSpring = false;
      sorted.forEach((p, i) => {
        const y = padT + i * rowH;
        const cy = y + rowH / 2;
        const price = planPrice(p, state.annual);
        const tHard = p.totals.hard;
        const tMedia = state.layer === 'hard' ? 0 : state.layer === 'max' ? p.media.max : p.media.real;
        const tComp = state.layer === 'hard' ? 0 : state.layer === 'max' ? p.compute.max : p.compute.real;

        const a = state.barAnim[p.id];
        if (!reducedMotion) {
          a.hard = lerp(a.hard, tHard, 0.22);
          a.media = lerp(a.media, tMedia, 0.22);
          a.comp = lerp(a.comp, tComp, 0.22);
          if (Math.abs(a.hard - tHard) > 0.4 || Math.abs(a.media - tMedia) > 0.4 || Math.abs(a.comp - tComp) > 0.4) needsSpring = true;
        } else {
          a.hard = tHard; a.media = tMedia; a.comp = tComp;
        }

        const isAct = p.id === state.hoverId || p.id === state.selectedId;
        if (isAct) {
          roundRect(ctx, 0, y + 1, w, rowH - 2, 4);
          ctx.fillStyle = rgba(C.google, 0.065);
          ctx.fill();
        }

        ctx.beginPath(); ctx.arc(8, cy, 3.6, 0, Math.PI * 2);
        ctx.fillStyle = PROV_COL[p.provider]; ctx.fill();

        ctx.font = `${isAct ? '600' : '500'} ${w < 520 ? 11 : 11.2}px ${C.sans}`;
        ctx.fillStyle = C.fg; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
        ctx.fillText(w < 520 ? p.shortName : p.name, 17, cy);

        if (w >= 520) {
          ctx.font = `11px ${C.mono}`; ctx.fillStyle = C.fg3; ctx.textAlign = 'right';
          ctx.fillText(fmtUSD(price), padL - 10, cy);
        }

        const bh = Math.min(14, rowH - 10);
        const by = cy - bh / 2;
        roundRect(ctx, padL, by, pw, bh, 3);
        ctx.fillStyle = C.subtle; ctx.fill();

        let cx = padL;
        const hw = (a.hard / maxVal) * pw;
        const mw = (a.media / maxVal) * pw;
        const cw = (a.comp / maxVal) * pw;
        if (hw > 0.5) {
          roundRect(ctx, cx, by, Math.max(2, hw), bh, 2);
          ctx.fillStyle = rgba(C.fg, 0.85); ctx.fill();
          cx += hw;
        }
        if (mw > 0.5) {
          ctx.fillStyle = rgba(C.media, 0.78);
          ctx.fillRect(cx, by, Math.max(1.5, mw), bh);
          cx += mw;
        }
        if (cw > 0.5) {
          roundRect(ctx, cx, by, Math.max(2, cw), bh, 2);
          ctx.fillStyle = rgba(PROV_COL[p.provider], 0.88); ctx.fill();
        }

        // Price marker tick
        const px = padL + Math.min(pw, (price / maxVal) * pw);
        ctx.beginPath(); ctx.moveTo(px, by - 3); ctx.lineTo(px, by + bh + 3);
        ctx.strokeStyle = C.red; ctx.lineWidth = 1.7; ctx.stroke();

        const tot = planVal(p, state.layer);
        ctx.font = `600 11px ${C.mono}`; ctx.fillStyle = C.fg; ctx.textAlign = 'left';
        ctx.fillText(fmtUSD(tot), padL + pw + 8, cy);
        ctx.fillStyle = tot >= price ? C.openai : C.fg3; ctx.textAlign = 'right';
        ctx.fillText(fmtMult(tot, price), w - 4, cy);

        hitPoints.push({ p, x: padL + pw / 2, y: cy, r: 999, rowY: y, rowH });
      });

      if (needsSpring) requestAnimationFrame(drawNow);
    }

    let rafId = 0;
    function drawNow() {
      const { ctx, w, h } = setupCanvas(canvas);
      const C = theme(fig);
      ctx.clearRect(0, 0, w, h);
      if (state.view === 'cube') drawCube(ctx, w, h, C);
      else if (state.view === 'scatter') drawScatter(ctx, w, h, C);
      else drawBars(ctx, w, h, C);
      updateReadout();
    }

    function tickInertia() {
      if (state.view === 'cube' && !state.dragging && (Math.abs(state.vyaw) > 0.0004 || Math.abs(state.vpitch) > 0.0004)) {
        state.yaw += state.vyaw;
        state.pitch = clamp(state.pitch + state.vpitch, -0.85, 1.1);
        state.vyaw *= 0.92;
        state.vpitch *= 0.92;
        drawNow();
        rafId = requestAnimationFrame(tickInertia);
      } else {
        rafId = 0;
      }
    }

    function hitTest(mx, my) {
      if (state.view === 'bars') {
        return hitPoints.find(hp => my >= hp.rowY && my <= hp.rowY + hp.rowH) || null;
      }
      let best = null, bestD = Infinity;
      for (const hp of hitPoints) {
        const d = Math.hypot(mx - hp.x, my - hp.y);
        if (d <= hp.r && d < bestD) { best = hp; bestD = d; }
      }
      return best;
    }

    canvas.addEventListener('pointerdown', evt => {
      const rect = canvas.getBoundingClientRect();
      const mx = evt.clientX - rect.left, my = evt.clientY - rect.top;
      const hit = hitTest(mx, my);
      if (hit) {
        state.selectedId = hit.p.id;
        drawNow();
      }
      if (state.view === 'cube') {
        state.dragging = true;
        state.lastX = evt.clientX;
        state.lastY = evt.clientY;
        state.vyaw = 0;
        state.vpitch = 0;
        canvas.setPointerCapture(evt.pointerId);
      }
    });

    canvas.addEventListener('pointermove', evt => {
      const rect = canvas.getBoundingClientRect();
      const mx = evt.clientX - rect.left, my = evt.clientY - rect.top;
      if (state.dragging && state.view === 'cube') {
        const dx = evt.clientX - state.lastX;
        const dy = evt.clientY - state.lastY;
        state.lastX = evt.clientX;
        state.lastY = evt.clientY;
        state.vyaw = dx * 0.007;
        state.vpitch = dy * 0.006;
        state.yaw += state.vyaw;
        state.pitch = clamp(state.pitch + state.vpitch, -0.85, 1.1);
        tip.hide();
        drawNow();
        return;
      }
      const hit = hitTest(mx, my);
      const nextHover = hit ? hit.p.id : null;
      if (nextHover !== state.hoverId) {
        state.hoverId = nextHover;
        drawNow();
      }
      if (hit) {
        const p = hit.p;
        const price = planPrice(p, state.annual);
        tip.show(
          `<strong>${p.name} (${fmtUSDExact(price)}/mo)</strong>` +
          `<div class="mono">Hard Floor: ${fmtUSDExact(p.totals.hard)} (${fmtMult(p.totals.hard, price)})</div>` +
          `<div class="mono">Realistic: ${fmtUSD(p.totals.real)} · Max: ${fmtUSD(p.totals.max)}</div>`,
          mx, my
        );
      } else {
        tip.hide();
      }
    });

    const endDrag = () => {
      if (state.dragging) {
        state.dragging = false;
        if (!rafId) rafId = requestAnimationFrame(tickInertia);
      }
    };
    canvas.addEventListener('pointerup', endDrag);
    canvas.addEventListener('pointercancel', endDrag);
    canvas.addEventListener('pointerleave', () => {
      state.hoverId = null;
      tip.hide();
      drawNow();
    });

    window.addEventListener('resize', drawNow);
    syncButtons();
    drawNow();
    fig.classList.add('ready');

    registry['ai-landscape'] = {
      act(cmd) {
        if (cmd === 'layer-hard') { state.layer = 'hard'; state.annual = false; state.view = 'bars'; }
        else if (cmd === 'layer-real') { state.layer = 'real'; }
        else if (cmd === 'layer-max') { state.layer = 'max'; }
        else if (cmd === 'view-scatter') { state.view = 'scatter'; state.layer = 'real'; state.annual = false; }
        else if (cmd === 'toggle-annual') { state.annual = true; state.selectedId = 'google-ai-pro'; state.layer = 'hard'; state.view = 'bars'; }
        else if (cmd.startsWith('plan-')) { state.selectedId = cmd.slice(5); state.view = 'scatter'; state.layer = 'real'; state.annual = false; }
        syncButtons();
        drawNow();
      },
    };
  }

  /* =========================================================================
     FIGURE 2: ANIMATED MONEY-TO-VALUE SANKEY FLOW RIVER (HiDPI Canvas)
     ========================================================================= */
  function mountAnatomy(fig, data) {
    const body = fig.querySelector('.ais-body');
    const state = {
      bracket: '20',          // 'budget' | '20' | '100' | '200' | 'top'
      layer: 'hard',          // 'hard' | 'real' | 'max'
      legacyStorage: false,
      ultraVeo: false,
      hoverKey: null,         // plan id OR category id
      phase: 0,
    };

    const head = el('div', { class: 'ais-head' });
    const leftTabs = el('div', { class: 'tabs', role: 'group', 'aria-label': 'Price tier' });
    const bracketBtns = [
      ['budget', 'Budget'],
      ['20', '$20 Tier'],
      ['100', '$100 Tier'],
      ['200', '$200 Tier'],
      ['top', '$200 vs $500'],
    ].map(([id, lbl]) => {
      const b = el('button', { type: 'button', 'aria-pressed': state.bracket === id ? 'true' : 'false' }, lbl);
      b.addEventListener('click', () => { state.bracket = id; sync(); draw(); });
      leftTabs.appendChild(b);
      return [id, b];
    });

    const rightTabs = el('div', { class: 'pills', role: 'group', 'aria-label': 'Value counted' });
    const layerBtns = [
      ['hard', 'Hard Floor'],
      ['real', 'Realistic'],
      ['max', 'Max Cap'],
    ].map(([id, lbl]) => {
      const b = el('button', { type: 'button', 'aria-pressed': state.layer === id ? 'true' : 'false' }, lbl);
      b.addEventListener('click', () => { state.layer = id; sync(); draw(); });
      rightTabs.appendChild(b);
      return [id, b];
    });
    head.append(leftTabs, rightTabs);

    const micro = el('div', { class: 'ais-micro' });
    micro.appendChild(el('span', { class: 'ais-micro-lbl' }, 'Sensitivity'));
    const legBtn = el('button', { type: 'button', 'aria-pressed': 'false' }, 'Legacy Storage ($10/TB)');
    legBtn.addEventListener('click', () => { state.legacyStorage = !state.legacyStorage; sync(); draw(); });
    const veoBtn = el('button', { type: 'button', 'aria-pressed': 'false' }, 'Ultra 5-cr Veo ($0.08/cr)');
    veoBtn.addEventListener('click', () => { state.ultraVeo = !state.ultraVeo; sync(); draw(); });
    const sens = el('div', { class: 'pills', role: 'group', 'aria-label': 'Sensitivity' });
    sens.append(legBtn, veoBtn);
    micro.append(sens);

    const wrap = el('div', { class: 'ais-canvas-wrap' });
    const canvas = el('canvas', { class: 'ais-canvas', style: '--h: 350px', role: 'img', 'aria-label': 'Flow chart from each plan’s monthly fee to the perks and compute it buys, one price tier at a time. The line below names the plan that returns the most.' });
    wrap.appendChild(canvas);
    const tip = makeTooltip(wrap);
    const readout = el('div', { class: 'ais-readout' });

    body.innerHTML = '';
    body.append(head, micro, wrap, readout);

    const CATS = [
      { id: 'apiCredits', label: 'Direct API Credits', short: 'API Credits', col: CAT_COL.apiCredits },
      { id: 'storage', label: 'Cloud Storage', short: 'Storage', col: CAT_COL.storage },
      { id: 'youtube', label: 'YouTube Premium', short: 'YouTube', col: CAT_COL.youtube },
      { id: 'health', label: 'Health Premium', short: 'Health', col: CAT_COL.health },
      { id: 'home', label: 'Home Premium', short: 'Home', col: CAT_COL.home },
      { id: 'colab', label: 'Colab GPU Units', short: 'Colab GPUs', col: CAT_COL.colab },
      { id: 'flow', label: 'Flow Video (Veo)', short: 'Flow Video', col: CAT_COL.flow },
      { id: 'otherMedia', label: 'Image / Voice / Music', short: 'Voice/Img', col: CAT_COL.otherMedia },
      { id: 'compute', label: 'LLM & Coding Compute', short: 'LLM & Code', col: CAT_COL.compute },
    ];

    function getBracketPlans() {
      if (state.bracket === 'top') return ['google-ai-ultra-20x', 'claude-ultra', 'chatgpt-pro-500'].map(id => data.plans.find(p => p.id === id));
      return data.plans.filter(p => p.bracket === state.bracket);
    }

    function getFlows(p) {
      const storage = state.legacyStorage ? p.hard.storageLegacy : p.hard.storage;
      const out = {
        apiCredits: p.hard.apiCredits,
        storage,
        youtube: p.hard.youtube,
        health: p.hard.health,
        home: p.hard.home,
        colab: p.hard.colab,
        flow: state.layer === 'hard' ? 0 : (state.layer === 'max' || state.ultraVeo ? p.media.flowMax : p.media.flowReal),
        otherMedia: state.layer === 'hard' ? 0 : (state.layer === 'max' ? p.media.otherMax : p.media.otherReal),
        compute: state.layer === 'hard' ? 0 : (state.layer === 'max' ? p.compute.max : p.compute.real),
      };
      return out;
    }

    function sync() {
      bracketBtns.forEach(([id, b]) => b.setAttribute('aria-pressed', state.bracket === id ? 'true' : 'false'));
      layerBtns.forEach(([id, b]) => b.setAttribute('aria-pressed', state.layer === id ? 'true' : 'false'));
      // A switch shows only where it changes something: the old storage prices and the cheaper clips are about Ultra.
      const ultra = state.bracket !== 'budget' && state.bracket !== '20';
      if (!ultra) state.legacyStorage = state.ultraVeo = false;
      legBtn.setAttribute('aria-pressed', state.legacyStorage ? 'true' : 'false');
      veoBtn.setAttribute('aria-pressed', state.ultraVeo ? 'true' : 'false');
      legBtn.hidden = !ultra;
      veoBtn.hidden = !ultra || state.layer !== 'real';
      micro.hidden = legBtn.hidden && veoBtn.hidden;
      pulseUntil = performance.now() + 4000;
      wake();
    }

    let hitZones = [];
    // Dots run along the ribbons for a few seconds after a change, and only on screen.
    let pulseId = 0, pulseUntil = 0, visible = false;
    function wake() { if (!reducedMotion && visible && !pulseId && performance.now() < pulseUntil) pulseId = requestAnimationFrame(loop); }
    function loop() {
      state.phase = (state.phase + 0.0045) % 1;
      pulseId = 0;
      draw();
      wake();
    }

    function draw() {
      const { ctx, w, h } = setupCanvas(canvas);
      const C = theme(fig);
      ctx.clearRect(0, 0, w, h);
      hitZones = [];

      const plans = getBracketPlans();
      const flowsByPlan = plans.map(p => {
        const f = getFlows(p);
        const tot = Object.values(f).reduce((s, v) => s + v, 0);
        return { p, f, tot };
      });

      const activeCats = CATS.map(cat => {
        const sum = flowsByPlan.reduce((s, x) => s + x.f[cat.id], 0);
        return { ...cat, sum };
      }).filter(c => c.sum > 0.01);

      const leftW = w < 560 ? 122 : 158;
      const rightW = w < 560 ? 132 : 188;
      const xL = leftW;
      const xR = w - rightW;
      const padT = 22, padB = 18;
      const availH = h - padT - padB;

      // Column headers
      ctx.font = `600 11px ${C.mono}`; ctx.fillStyle = C.fg3; ctx.textBaseline = 'top';
      ctx.textAlign = 'left'; ctx.fillText('SUBSCRIPTION FEE', 2, 3);
      ctx.textAlign = 'right'; ctx.fillText('VALUE OUTPUT ($/MO)', w - 2, 3);

      // Layout left plan nodes evenly with proportional active-flow cores
      const gapL = 14;
      const totalVal = Math.max(1, flowsByPlan.reduce((s, x) => s + x.tot, 0));
      const minNodeH = 44;
      const planSlotH = (availH - gapL * (plans.length - 1)) / plans.length;

      const leftNodes = flowsByPlan.map((item, idx) => {
        const y = padT + idx * (planSlotH + gapL);
        const boxH = Math.max(minNodeH, planSlotH);
        const activeH = item.tot > 0 ? clamp((item.tot / totalVal) * (availH * 0.82), 14, boxH - 4) : 0;
        return { ...item, y, boxH, activeY: y + (boxH - activeH) / 2, activeH, cursor: y + (boxH - activeH) / 2 };
      });

      // Layout right category nodes proportionally to sum
      const gapR = activeCats.length > 1 ? 8 : 0;
      const usableRightH = availH - gapR * Math.max(0, activeCats.length - 1);
      const rightSum = Math.max(1, activeCats.reduce((s, c) => s + c.sum, 0));
      // Small categories get a readable minimum height, taken from the taller ones.
      const minCatH = Math.min(15, usableRightH / Math.max(1, activeCats.length));
      const rawHeights = activeCats.map(c => Math.max(minCatH, (c.sum / rightSum) * usableRightH));
      const excess = rawHeights.reduce((s, v) => s + v, 0) - usableRightH;
      const spare = rawHeights.reduce((s, v) => s + v - minCatH, 0);
      const catHeights = rawHeights.map(v => (excess > 0 && spare > 0 ? v - excess * (v - minCatH) / spare : v));

      let ry = padT;
      const rightNodes = activeCats.map((c, idx) => {
        const nh = catHeights[idx];
        const node = { ...c, y: ry, h: nh, cursor: ry };
        ry += nh + gapR;
        return node;
      });

      // Draw ribbons (cubic Bézier Sankey bands)
      const ribbons = [];
      leftNodes.forEach(ln => {
        if (ln.tot <= 0) return;
        rightNodes.forEach(rn => {
          const v = ln.f[rn.id];
          if (v <= 0.01) return;
          const lh = (v / ln.tot) * ln.activeH;
          const rh = (v / rn.sum) * rn.h;
          const y0 = ln.cursor, y1 = ln.cursor + lh;
          const z0 = rn.cursor, z1 = rn.cursor + rh;
          ln.cursor += lh;
          rn.cursor += rh;
          ribbons.push({ ln, rn, v, y0, y1, z0, z1 });
        });
      });

      const mx = (xL + xR) * 0.5;
      ribbons.forEach(rb => {
        const dim = state.hoverKey && state.hoverKey !== rb.ln.p.id && state.hoverKey !== rb.rn.id;
        const hi = state.hoverKey && (state.hoverKey === rb.ln.p.id || state.hoverKey === rb.rn.id);
        const col = rb.rn.id === 'compute' ? PROV_COL[rb.ln.p.provider] : rb.rn.col;

        const grad = ctx.createLinearGradient(xL, 0, xR, 0);
        grad.addColorStop(0, rgba(PROV_COL[rb.ln.p.provider], dim ? 0.06 : hi ? 0.52 : 0.34));
        grad.addColorStop(1, rgba(col, dim ? 0.06 : hi ? 0.62 : 0.40));

        ctx.beginPath();
        ctx.moveTo(xL + 5, rb.y0);
        ctx.bezierCurveTo(mx, rb.y0, mx, rb.z0, xR - 5, rb.z0);
        ctx.lineTo(xR - 5, rb.z1);
        ctx.bezierCurveTo(mx, rb.z1, mx, rb.y1, xL + 5, rb.y1);
        ctx.closePath();
        ctx.fillStyle = grad;
        ctx.fill();

        // Subtle animated pulse dot flowing along prominent ribbons
        if (!reducedMotion && !dim && performance.now() < pulseUntil && (rb.z1 - rb.z0) >= 6) {
          const t = (state.phase + (rb.y0 * 0.003)) % 1;
          const mt = 1 - t;
          const yMidL = (rb.y0 + rb.y1) * 0.5;
          const yMidR = (rb.z0 + rb.z1) * 0.5;
          const px = mt*mt*mt*(xL+5) + 3*mt*mt*t*mx + 3*mt*t*t*mx + t*t*t*(xR-5);
          const py = mt*mt*mt*yMidL + 3*mt*mt*t*yMidL + 3*mt*t*t*yMidR + t*t*t*yMidR;
          ctx.beginPath();
          ctx.arc(px, py, hi ? 2.4 : 1.7, 0, Math.PI * 2);
          ctx.fillStyle = rgba(col, hi ? 0.85 : 0.55);
          ctx.fill();
        }
      });

      // Draw left plan bars + zero-flow stubs
      leftNodes.forEach(ln => {
        const col = PROV_COL[ln.p.provider];
        const dim = state.hoverKey && state.hoverKey !== ln.p.id && !ribbons.some(r => r.ln === ln && r.rn.id === state.hoverKey);
        const cy = ln.y + ln.boxH / 2;

        // Vertical accent bar
        roundRect(ctx, xL - 1, ln.y + 4, 6, ln.boxH - 8, 3);
        ctx.fillStyle = rgba(col, dim ? 0.25 : 0.92);
        ctx.fill();

        // Plan label + fee + multiplier
        ctx.font = `600 ${w < 560 ? 11 : 11.8}px ${C.sans}`;
        ctx.fillStyle = dim ? C.fg3 : C.fg;
        ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
        ctx.fillText(ln.p.shortName, xL - 10, cy - 11);

        ctx.font = `11px ${C.mono}`; ctx.fillStyle = C.fg3;
        ctx.fillText(`${fmtUSDExact(ln.p.price)}/mo`, xL - 10, cy + 3);

        ctx.font = `600 11px ${C.mono}`;
        ctx.fillStyle = ln.tot >= ln.p.price ? C.openai : C.red;
        ctx.fillText(ln.tot > 0 ? `→ ${fmtUSD(ln.tot)} (${fmtMult(ln.tot, ln.p.price)})` : '→ $0.00 (0×)', xL - 10, cy + 16);

        // If $0 flow (Claude Pro / ChatGPT Plus on Hard Floor), draw a sharp dead-end dashed stub!
        if (ln.tot <= 0.01) {
          const stubLen = w < 520 ? 22 : 46;
          ctx.save();
          ctx.setLineDash([3, 3]);
          ctx.beginPath(); ctx.moveTo(xL + 8, cy); ctx.lineTo(xL + 8 + stubLen, cy);
          ctx.strokeStyle = rgba(C.red, 0.55); ctx.lineWidth = 1.4; ctx.stroke();
          ctx.restore();
          ctx.beginPath(); ctx.moveTo(xL + 8 + stubLen, cy - 6); ctx.lineTo(xL + 8 + stubLen, cy + 6);
          ctx.strokeStyle = rgba(C.red, 0.7); ctx.lineWidth = 1.8; ctx.stroke();
          ctx.font = `500 11px ${C.mono}`; ctx.fillStyle = C.fg3; ctx.textAlign = 'left';
          ctx.fillText(w < 520 ? '$0' : 'no retail perks', xL + 14 + stubLen, cy);
        }

        hitZones.push({ kind: 'plan', key: ln.p.id, data: ln, x: 0, y: ln.y, w: xL + 10, h: ln.boxH });
      });

      // Draw right category bars & values
      rightNodes.forEach(rn => {
        const dim = state.hoverKey && state.hoverKey !== rn.id && !ribbons.some(r => r.rn === rn && r.ln.p.id === state.hoverKey);
        const cy = rn.y + rn.h / 2;

        roundRect(ctx, xR - 5, rn.y, 6, rn.h, 3);
        ctx.fillStyle = rgba(rn.col, dim ? 0.25 : 0.92);
        ctx.fill();

        // Value shown is hovered plan's contribution if hovering a plan, else bracket sum
        let shownVal = rn.sum;
        if (state.hoverKey && flowsByPlan.some(x => x.p.id === state.hoverKey)) {
          const fp = flowsByPlan.find(x => x.p.id === state.hoverKey);
          shownVal = fp.f[rn.id];
        }

        ctx.font = `500 11px ${C.sans}`;
        ctx.fillStyle = dim ? C.fg3 : C.fg;
        ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
        ctx.fillText(w < 560 ? rn.short : rn.label, xR + 8, cy);

        ctx.font = `600 11px ${C.mono}`;
        ctx.fillStyle = dim ? C.fg3 : C.fg2;
        ctx.textAlign = 'right';
        ctx.fillText(fmtUSD(shownVal), w - 2, cy);

        hitZones.push({ kind: 'cat', key: rn.id, data: rn, x: xR - 10, y: rn.y, w: rightW + 10, h: rn.h });
      });

      // Readout summary
      const best = flowsByPlan.slice().sort((a, b) => b.tot - a.tot)[0];
      const hovPlan = flowsByPlan.find(x => x.p.id === state.hoverKey);
      const target = hovPlan || best;
      const cls = target.p.provider === 'google' ? 'g' : target.p.provider === 'anthropic' ? 'c' : 'o';
      readout.innerHTML = `
        <span><strong class="${cls}">${target.p.name}</strong> <span class="mono">${fmtUSDExact(target.p.price)}/mo</span> → <strong>${fmtUSDExact(target.tot)}</strong> (${fmtMult(target.tot, target.p.price)})</span>
        <span class="mono muted">${state.legacyStorage ? 'Legacy $10/TB storage on' : '$5/TB storage benchmark'}${state.ultraVeo && state.layer !== 'hard' ? ' · Ultra 5-cr Veo on' : ''}</span>
      `;
    }

    pointAt(canvas, evt => {
      const rect = canvas.getBoundingClientRect();
      const mx = evt.clientX - rect.left, my = evt.clientY - rect.top;
      const hit = hitZones.find(z => mx >= z.x && mx <= z.x + z.w && my >= z.y && my <= z.y + z.h);
      const nk = hit ? hit.key : null;
      if (nk !== state.hoverKey) { state.hoverKey = nk; draw(); }
      if (hit && hit.kind === 'plan') {
        const ln = hit.data;
        tip.show(
          `<strong>${ln.p.name} (${fmtUSDExact(ln.p.price)}/mo)</strong>` +
          `<div class="mono">Total shown: ${fmtUSDExact(ln.tot)} (${fmtMult(ln.tot, ln.p.price)})</div>` +
          `<div class="mono">Net surplus: ${fmtSignedUSD(ln.tot - ln.p.price)}/mo</div>`,
          mx, my
        );
      } else if (hit && hit.kind === 'cat') {
        const rn = hit.data;
        tip.show(`<strong>${rn.label}</strong><div class="mono">Bracket total: ${fmtUSDExact(rn.sum)}/mo</div>`, mx, my);
      } else {
        tip.hide();
      }
    }, () => { if (state.hoverKey !== null) { state.hoverKey = null; draw(); } tip.hide(); });

    window.addEventListener('resize', draw);
    sync();
    draw();
    if (!reducedMotion) {
      new IntersectionObserver(entries => {
        visible = entries[entries.length - 1].isIntersecting;
        if (visible && !pulseUntil) pulseUntil = performance.now() + 4000;
        wake();
      }, { threshold: 0.3 }).observe(fig);
    }
    fig.classList.add('ready');

    registry['ai-anatomy'] = {
      act(cmd) {
        state.legacyStorage = false;
        state.ultraVeo = false;
        if (cmd === 'budget-hard') { state.bracket = 'budget'; state.layer = 'real'; }
        else if (cmd === '20-hard') { state.bracket = '20'; state.layer = 'hard'; }
        else if (cmd === '20-real') { state.bracket = '20'; state.layer = 'real'; }
        else if (cmd === '100-hard') { state.bracket = '100'; state.layer = 'hard'; }
        else if (cmd === '200-real') { state.bracket = '200'; state.layer = 'real'; }
        else if (cmd === 'legacy-storage') { state.bracket = '200'; state.layer = 'hard'; state.legacyStorage = true; }
        else if (cmd === 'veo-discount') { state.bracket = '200'; state.layer = 'real'; state.ultraVeo = true; }
        sync();
        draw();
      },
    };
  }

  /* =========================================================================
     FIGURE 3: TELEMETRY FUEL TUBES + 5H GATES + API PRICE SPECTRUM
     ========================================================================= */
  function mountCompute(fig, data) {
    const body = fig.querySelector('.ais-body');
    const state = {
      mode: 'tubes',        // 'tubes' | 'spectrum'
      util: 0.35,
      cacheHit: 0.70,
      googleCarbon: false,
      hoverRow: -1,
      animEff: 0.35 * (0.55 + 0.45 * (1 - 0.95 * 0.70)),
    };

    const head = el('div', { class: 'ais-head' });
    const legend = el('div', { class: 'ais-legend' });
    legend.innerHTML = [
      '<span class="g"><i></i>Google</span>',
      '<span class="c"><i></i>Claude</span>',
      '<span class="o"><i></i>OpenAI</span>',
      '<span><i></i>Notches = 5h lockout cap</span>',
    ].join('');

    const acts = el('div', { class: 'ais-actions' });
    const bTubes = el('button', { type: 'button', 'aria-pressed': 'true' }, 'Fuel Tubes');
    const bSpec = el('button', { type: 'button', 'aria-pressed': 'false' }, 'API Price Spectrum');
    const bCarb = el('button', { type: 'button', 'aria-pressed': 'false' }, 'Google Pro: Carbon Pool');
    bTubes.addEventListener('click', () => { state.mode = 'tubes'; sync(); draw(); });
    bSpec.addEventListener('click', () => { state.mode = 'spectrum'; sync(); draw(); });
    bCarb.addEventListener('click', () => { state.googleCarbon = !state.googleCarbon; sync(); draw(); });
    const modes = el('div', { class: 'tabs', role: 'group', 'aria-label': 'View' });
    modes.append(bTubes, bSpec);
    const pool = el('div', { class: 'pills' });
    pool.append(bCarb);
    acts.append(modes, pool);
    head.append(legend, acts);

    // Compact persistent hairline slider strip (zero card boxes!)
    const micro = el('div', { class: 'ais-micro' });
    const sUtil = el('label', { class: 'ais-inline-slider' });
    const oUtil = el('output', null, '35%');
    const iUtil = el('input', { type: 'range', min: 15, max: 100, step: 5, value: 35 });
    iUtil.addEventListener('input', () => { state.util = Number(iUtil.value) / 100; sync(); draw(); });
    sUtil.append(document.createTextNode('Utilization'), iUtil, oUtil);

    const sCache = el('label', { class: 'ais-inline-slider' });
    const oCache = el('output', null, '70%');
    const iCache = el('input', { type: 'range', min: 0, max: 85, step: 5, value: 70 });
    iCache.addEventListener('input', () => { state.cacheHit = Number(iCache.value) / 100; sync(); draw(); });
    sCache.append(document.createTextNode('Cache Hit'), iCache, oCache);

    const preBtns = [
      ['Uncached Max', 1.0, 0.0],
      ['Normal Dev', 0.35, 0.75],
      ['Casual', 0.20, 0.30],
    ].map(([lbl, u, c]) => {
      const b = el('button', { type: 'button' }, lbl);
      b.addEventListener('click', () => { state.util = u; state.cacheHit = c; sync(); draw(); });
      return [u, c, b];
    });
    const presets = el('div', { class: 'pills', role: 'group', 'aria-label': 'Presets' });
    presets.append(...preBtns.map(x => x[2]));
    micro.append(sUtil, sCache, presets);

    const wrap = el('div', { class: 'ais-canvas-wrap' });
    const canvas = el('canvas', { class: 'ais-canvas', style: '--h: 350px', role: 'img', 'aria-label': 'Bar chart of monthly API-priced compute for ten plans at the chosen utilization and cache hit rate. Google AI Ultra 20x has the second-highest ceiling at $9,483 a month against $737 for Claude Pro. A second view lists API prices for twelve models.' });
    wrap.appendChild(canvas);
    const tip = makeTooltip(wrap);
    const readout = el('div', { class: 'ais-readout' });

    body.innerHTML = '';
    body.append(head, micro, wrap, readout);

    const targetEff = () => state.util * (0.55 + 0.45 * (1 - 0.95 * state.cacheHit));

    const tracked = [
      'claude-pro', 'google-ai-pro', 'chatgpt-plus',
      'claude-max', 'google-ai-ultra-5x', 'chatgpt-pro-100',
      'google-ai-ultra-20x', 'claude-ultra', 'chatgpt-pro-200', 'chatgpt-pro-500',
    ].map(id => data.plans.find(p => p.id === id));

    function sync() {
      bTubes.setAttribute('aria-pressed', state.mode === 'tubes' ? 'true' : 'false');
      bSpec.setAttribute('aria-pressed', state.mode === 'spectrum' ? 'true' : 'false');
      bCarb.setAttribute('aria-pressed', state.googleCarbon ? 'true' : 'false');
      bCarb.hidden = state.mode !== 'tubes';
      micro.hidden = state.mode !== 'tubes';

      const up = Math.round(state.util * 100), cp = Math.round(state.cacheHit * 100);
      oUtil.textContent = up + '%';
      oCache.textContent = cp + '%';
      if (Number(iUtil.value) !== up) iUtil.value = up;
      if (Number(iCache.value) !== cp) iCache.value = cp;
      preBtns.forEach(([u, c, b]) => b.setAttribute('aria-pressed', (Math.abs(state.util - u) < 0.01 && Math.abs(state.cacheHit - c) < 0.01) ? 'true' : 'false'));
    }

    function drawTubes(ctx, w, h, C) {
      const te = targetEff();
      let needAnim = false;
      if (!reducedMotion && Math.abs(state.animEff - te) > 0.002) {
        state.animEff = lerp(state.animEff, te, 0.24);
        needAnim = true;
      } else {
        state.animEff = te;
      }

      const padL = w < 540 ? 88 : 162;
      const padR = w < 540 ? 105 : 156;
      const padT = 18, padB = 14;
      const pw = w - padL - padR;
      const rowH = (h - padT - padB) / tracked.length;
      const maxVal = 11200;
      const sx = v => padL + (Math.sqrt(v) / Math.sqrt(maxVal)) * pw;

      // Sqrt grid
      ctx.font = `11px ${C.mono}`; ctx.fillStyle = C.fg3;
      (w < 540 ? [0, 1000, 10000] : [0, 250, 1000, 3500, 10000]).forEach(v => {
        const x = sx(v);
        ctx.beginPath(); ctx.moveTo(x, padT - 4); ctx.lineTo(x, h - padB);
        ctx.strokeStyle = C.line; ctx.lineWidth = 0.7; ctx.stroke();
        ctx.textAlign = v === 0 ? 'left' : 'center'; ctx.textBaseline = 'bottom';
        ctx.fillText(v === 0 ? '$0' : fmtUSD(v, 0), x, padT - 5);
      });

      tracked.forEach((p, idx) => {
        const y = padT + idx * rowH;
        const cy = y + rowH / 2;
        const rawMax = (p.id === 'google-ai-pro' && state.googleCarbon) ? p.compute.altMax : p.compute.max;
        const effVal = rawMax * state.animEff;
        const col = PROV_COL[p.provider];
        const isHov = idx === state.hoverRow;

        if (isHov) {
          roundRect(ctx, 0, y + 1, w, rowH - 2, 4);
          ctx.fillStyle = rgba(col, 0.06); ctx.fill();
        }

        // Plan name + 5h lock badge
        ctx.font = `${isHov ? '600' : '500'} ${w < 540 ? 11 : 11.2}px ${C.sans}`;
        ctx.fillStyle = C.fg; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
        ctx.fillText(p.shortName, 4, cy);

        if (w >= 540) {
          const badgeTxt = p.has5hCap ? '5h wall' : 'no 5h';
          ctx.font = `600 11px ${C.mono}`;
          ctx.fillStyle = p.has5hCap ? C.fg3 : C.openai;
          ctx.textAlign = 'right';
          ctx.fillText(badgeTxt, padL - 10, cy);
        }

        const bh = Math.min(16, rowH - 9);
        const by = cy - bh / 2;

        // Track
        roundRect(ctx, padL, by, pw, bh, 3.5);
        ctx.fillStyle = C.subtle; ctx.fill();

        // Uncached max ceiling tube
        const rawW = Math.max(3, sx(rawMax) - padL);
        roundRect(ctx, padL, by, rawW, bh, 3.5);
        ctx.fillStyle = rgba(col, 0.16); ctx.fill();

        // Effective cached fluid fill
        const effW = Math.max(3, sx(effVal) - padL);
        const g = ctx.createLinearGradient(padL, 0, padL + effW, 0);
        g.addColorStop(0, rgba(col, 0.72));
        g.addColorStop(1, rgba(col, 0.96));
        roundRect(ctx, padL, by, effW, bh, 3.5);
        ctx.fillStyle = g; ctx.fill();

        // Etch 5-hour lockout gate notches inside capped tubes!
        if (p.has5hCap) {
          ctx.strokeStyle = rgba(C.bg, 0.75);
          ctx.lineWidth = 1.2;
          for (let gx = padL + 28; gx < padL + rawW - 6; gx += 28) {
            ctx.beginPath(); ctx.moveTo(gx, by + 2); ctx.lineTo(gx, by + bh - 2); ctx.stroke();
          }
        }

        // Subscription fee crimson needle
        const px = sx(p.price);
        ctx.beginPath(); ctx.moveTo(px, by - 2.5); ctx.lineTo(px, by + bh + 2.5);
        ctx.strokeStyle = C.red; ctx.lineWidth = 1.7; ctx.stroke();

        // Right-side numbers
        const rx = padL + pw + 8;
        ctx.font = `600 11px ${C.mono}`; ctx.fillStyle = C.fg; ctx.textAlign = 'left';
        ctx.fillText(fmtUSD(effVal, 0), rx, cy);
        ctx.font = `11px ${C.mono}`; ctx.fillStyle = C.fg3;
        if (w >= 540) {
          ctx.fillText('/ ' + fmtUSD(rawMax, 0), rx + 48, cy);
        }
        ctx.font = `600 11px ${C.mono}`; ctx.fillStyle = effVal >= p.price ? C.openai : C.red;
        ctx.textAlign = 'right';
        ctx.fillText((effVal / p.price).toFixed(1) + '×', w - 2, cy);
      });

      const effPct = Math.round(state.animEff * 100);
      const cPro = 737 * state.animEff;
      const gU20 = 9483 * state.animEff;
      readout.innerHTML = `
        <span>${state.googleCarbon ? `On Carbon, Google AI Pro gets <strong class="g">${fmtUSD(173 * state.animEff, 0)}/mo</strong> instead of <strong>${fmtUSD(524 * state.animEff, 0)}/mo</strong>.` : `Effective burn: <strong>${effPct}%</strong> of uncached cap · Claude Pro <strong class="c">${fmtUSD(cPro, 0)}/mo</strong> (${(cPro/20).toFixed(1)}×) · Ultra 20x <strong class="g">${fmtUSD(gU20, 0)}/mo</strong> (${(gU20/199.99).toFixed(1)}×)`}</span>
        <span class="mono muted">Red tick = monthly fee · sqrt axis</span>
      `;

      if (needAnim) requestAnimationFrame(draw);
    }

    function drawSpectrum(ctx, w, h, C) {
      const rates = data.apiRates;
      const padL = w < 540 ? 124 : 158;
      const padR = 72, padT = 24, padB = 22;
      const pw = w - padL - padR;
      const rowH = (h - padT - padB) / rates.length;

      const lMin = Math.log10(0.008), lMax = Math.log10(65);
      const sx = v => padL + ((Math.log10(Math.max(0.008, v)) - lMin) / (lMax - lMin)) * pw;

      ctx.font = `11px ${C.mono}`; ctx.fillStyle = C.fg3;
      [0.01, 0.1, 1, 10, 50].forEach(v => {
        const x = sx(v);
        ctx.beginPath(); ctx.moveTo(x, padT - 4); ctx.lineTo(x, h - padB);
        ctx.strokeStyle = C.line; ctx.lineWidth = 0.7; ctx.stroke();
        ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
        ctx.fillText('$' + v, x, padT - 6);
      });

      rates.forEach((r, idx) => {
        const y = padT + idx * rowH;
        const cy = y + rowH / 2;
        const col = PROV_COL[r.provider];
        const isHov = idx === state.hoverRow;
        if (isHov) {
          roundRect(ctx, 0, y + 1, w, rowH - 2, 4);
          ctx.fillStyle = rgba(col, 0.06); ctx.fill();
        }

        ctx.beginPath(); ctx.arc(7, cy, 3.2, 0, Math.PI * 2);
        ctx.fillStyle = col; ctx.fill();
        ctx.font = `${isHov ? '600' : '500'} 11px ${C.sans}`;
        ctx.fillStyle = C.fg; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
        ctx.fillText(r.model, 15, cy);

        const xc = sx(r.cachedInput), xi = sx(r.input), xo = sx(r.output);
        // Connecting span bar
        ctx.beginPath(); ctx.moveTo(xc, cy); ctx.lineTo(xo, cy);
        ctx.strokeStyle = rgba(col, 0.28); ctx.lineWidth = 3; ctx.stroke();
        ctx.beginPath(); ctx.moveTo(xi, cy); ctx.lineTo(xo, cy);
        ctx.strokeStyle = rgba(col, 0.65); ctx.lineWidth = 3; ctx.stroke();

        // Three nodes: Cached (hollow ring), Input (mid), Output (solid)
        ctx.beginPath(); ctx.arc(xc, cy, 4, 0, Math.PI * 2);
        ctx.fillStyle = C.bg; ctx.fill(); ctx.strokeStyle = col; ctx.lineWidth = 1.6; ctx.stroke();

        ctx.beginPath(); ctx.arc(xi, cy, 4.2, 0, Math.PI * 2);
        ctx.fillStyle = rgba(col, 0.65); ctx.fill();

        ctx.beginPath(); ctx.arc(xo, cy, 4.8, 0, Math.PI * 2);
        ctx.fillStyle = col; ctx.fill();

        ctx.font = `11px ${C.mono}`; ctx.fillStyle = C.fg2; ctx.textAlign = 'right';
        ctx.fillText(`$${r.input}/$${r.output}`, w - 2, cy);
      });

      readout.innerHTML = `
        <span><strong>Dec 2026 API Price Spectrum</strong> · Hollow dot = cached read · Mid dot = fresh input · Solid dot = output (per 1M tokens, log scale)</span>
        <span class="mono muted">Prompt caching cuts input cost 90–97.5%</span>
      `;
    }

    function draw() {
      const { ctx, w, h } = setupCanvas(canvas);
      const C = theme(fig);
      ctx.clearRect(0, 0, w, h);
      if (state.mode === 'tubes') drawTubes(ctx, w, h, C);
      else drawSpectrum(ctx, w, h, C);
    }

    pointAt(canvas, evt => {
      const rect = canvas.getBoundingClientRect();
      const mx = evt.clientX - rect.left, my = evt.clientY - rect.top;
      const list = state.mode === 'tubes' ? tracked : data.apiRates;
      const padT = state.mode === 'tubes' ? 18 : 24, padB = state.mode === 'tubes' ? 14 : 22;
      const rowH = (rect.height - padT - padB) / list.length;
      const idx = Math.floor((my - padT) / rowH);
      const valid = idx >= 0 && idx < list.length ? idx : -1;
      if (valid !== state.hoverRow) { state.hoverRow = valid; draw(); }
      if (valid >= 0) {
        if (state.mode === 'tubes') {
          const p = list[valid];
          const rawMax = (p.id === 'google-ai-pro' && state.googleCarbon) ? p.compute.altMax : p.compute.max;
          const eff = rawMax * state.animEff;
          tip.show(
            `<strong>${p.name} (${fmtUSDExact(p.price)}/mo)</strong>` +
            `<div class="mono">Telemetry cap: ${fmtUSD(rawMax, 0)}/mo (${p.has5hCap ? '5h cap' : 'no 5h wall'})</div>` +
            `<div class="mono">At ${Math.round(state.util*100)}% util / ${Math.round(state.cacheHit*100)}% cache: ${fmtUSD(eff, 0)}/mo</div>`,
            mx, my
          );
        } else {
          const r = list[valid];
          tip.show(
            `<strong>${r.model}</strong>` +
            `<div class="mono">Cached: $${r.cachedInput} · In: $${r.input} · Out: $${r.output} / 1M</div>` +
            `<div class="mono">${r.notes}</div>`,
            mx, my
          );
        }
      } else {
        tip.hide();
      }
    }, () => { if (state.hoverRow !== -1) { state.hoverRow = -1; draw(); } tip.hide(); });

    window.addEventListener('resize', draw);
    sync();
    draw();
    fig.classList.add('ready');

    registry['ai-compute'] = {
      act(cmd) {
        if (cmd === 'uncached') { state.mode = 'tubes'; state.util = 1.0; state.cacheHit = 0.0; state.googleCarbon = false; }
        else if (cmd === 'cached-agent') { state.mode = 'tubes'; state.util = 0.35; state.cacheHit = 0.75; state.googleCarbon = false; }
        else if (cmd === 'carbon-pool') { state.mode = 'tubes'; state.util = 1.0; state.cacheHit = 0.0; state.googleCarbon = true; }
        else if (cmd === 'rate-card') { state.mode = 'spectrum'; }
        sync();
        draw();
      },
    };
  }

  /* =========================================================================
     FIGURE 4: LIVE 12-MONTH API BURN TAPE & ROLLOVER RESERVOIR (HiDPI Canvas)
     ========================================================================= */
  function mountRebate(fig, data) {
    const body = fig.querySelector('.ais-body');
    const state = {
      apiSpend: 200,
      burstiness: 0.85,
      hoverMo: -1,
    };

    const head = el('div', { class: 'ais-head' });
    const legend = el('div', { class: 'ais-legend' });
    legend.innerHTML = [
      '<span class="o sq"><i></i>Credit captured</span>',
      '<span class="a sq"><i></i>Expired monthly waste</span>',
      '<span class="g"><i></i>Google 12m rollover arc</span>',
    ].join('');

    const acts = el('div', { class: 'pills', role: 'group', 'aria-label': 'Presets' });
    const presetBtns = [
      ['Zero API', 0, 0],
      ['Spiky $120', 120, 0.85],
      ['Steady $200', 200, 0],
      ['Spiky $200', 200, 0.85],
      ['Startup $500', 500, 0.45],
    ].map(([lbl, sp, bu]) => {
      const b = el('button', { type: 'button' }, lbl);
      b.addEventListener('click', () => { state.apiSpend = sp; state.burstiness = bu; sync(); draw(); });
      acts.appendChild(b);
      return [sp, bu, b];
    });
    head.append(legend, acts);

    const micro = el('div', { class: 'ais-micro' });
    const sSp = el('label', { class: 'ais-inline-slider' });
    const oSp = el('output');
    const iSp = el('input', { type: 'range', min: 0, max: 600, step: 10, value: state.apiSpend });
    iSp.addEventListener('input', () => { state.apiSpend = Number(iSp.value); sync(); draw(); });
    sSp.append(document.createTextNode('Avg monthly API bill'), iSp, oSp);

    const sBu = el('label', { class: 'ais-inline-slider' });
    const oBu = el('output');
    const iBu = el('input', { type: 'range', min: 0, max: 100, step: 5, value: Math.round(state.burstiness * 100) });
    iBu.addEventListener('input', () => { state.burstiness = Number(iBu.value) / 100; sync(); draw(); });
    sBu.append(document.createTextNode('Spend variance'), iBu, oBu);
    micro.append(sSp, sBu);

    const wrap = el('div', { class: 'ais-canvas-wrap' });
    const canvas = el('canvas', { class: 'ais-canvas', style: '--h: 365px', role: 'img', 'aria-label': 'Twelve months of API spending against two credit grants: $200 that expires each month and $100 that rolls over. With uneven spending part of the $200 grant expires; the $100 grant is fully used.' });
    wrap.appendChild(canvas);
    const tip = makeTooltip(wrap);
    const readout = el('div', { class: 'ais-readout' });

    body.innerHTML = '';
    body.append(head, micro, wrap, readout);

    const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const WTS = [0.35, 0.45, 2.05, 0.50, 0.60, 2.25, 0.35, 0.50, 1.95, 0.60, 0.45, 1.95];

    function simYear(grant, rollsOver) {
      let bank = 0;
      return WTS.map(wt => {
        const spend = state.apiSpend * (1 + state.burstiness * (wt - 1));
        if (rollsOver) {
          bank += grant;
          const used = Math.min(bank, spend);
          bank -= used;
          return { spend, used, wasted: 0, bank };
        } else {
          const used = Math.min(grant, spend);
          const wasted = Math.max(0, grant - used);
          return { spend, used, wasted, bank: 0 };
        }
      });
    }

    function sync() {
      oSp.textContent = fmtUSD(state.apiSpend, 0) + '/mo';
      if (Number(iSp.value) !== state.apiSpend) iSp.value = state.apiSpend;
      const bp = Math.round(state.burstiness * 100);
      oBu.textContent = bp + '%';
      if (Number(iBu.value) !== bp) iBu.value = bp;
      presetBtns.forEach(([sp, bu, b]) => b.setAttribute('aria-pressed', (state.apiSpend === sp && Math.abs(state.burstiness - bu) < 0.01) ? 'true' : 'false'));
    }

    function draw() {
      const { ctx, w, h } = setupCanvas(canvas);
      const C = theme(fig);
      ctx.clearRect(0, 0, w, h);

      const padL = 52, padR = 14, padT = 18;
      const pw = w - padL - padR;
      const colW = pw / 12;

      const exp200 = simYear(200, false);
      const rol100 = simYear(100, true);
      const maxSpend = Math.max(240, ...exp200.map(m => m.spend), ...rol100.map(m => m.bank + 100));

      // Split into 2 crisp lanes + bottom net-cost pill strip
      const lane1Top = padT + 14;
      const narrow = w < 620;
      const lane1H = narrow ? 98 : 112;
      const lane2Top = lane1Top + lane1H + 40;
      const lane2H = lane1H;
      const stripTop = lane2Top + lane2H + 28;

      // Lane 1 Header: Monthly Expiration ($200 Claude Ultra / ChatGPT Pro 200)
      const avgWasted200 = exp200.reduce((s, m) => s + m.wasted, 0) / 12;
      const avgUsed200 = exp200.reduce((s, m) => s + m.used, 0) / 12;
      ctx.font = `600 11px ${C.mono}`; ctx.fillStyle = C.fg2; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.fillText(narrow ? '$200 · EXPIRES MONTHLY' : 'CLAUDE ULTRA / CHATGPT PRO 200 ($200 GRANT · EXPIRES MONTHLY)', narrow ? 2 : padL, padT - 2);
      ctx.textAlign = 'right';
      ctx.fillStyle = avgWasted200 > 1 ? C.amber : C.openai;
      ctx.fillText(avgWasted200 > 1 ? `−${fmtUSD(avgWasted200, 0)}/mo wasted` : '100% captured', w - padR, padT - 2);

      // Baseline & $200 grant dashed ceiling in Lane 1
      const y1 = v => lane1Top + lane1H - (Math.min(v, maxSpend) / maxSpend) * lane1H;
      ctx.beginPath(); ctx.moveTo(padL, lane1Top + lane1H); ctx.lineTo(w - padR, lane1Top + lane1H);
      ctx.strokeStyle = C.line2; ctx.lineWidth = 0.9; ctx.stroke();

      const y200 = y1(200);
      ctx.save(); ctx.setLineDash([3, 3]);
      ctx.beginPath(); ctx.moveTo(padL, y200); ctx.lineTo(w - padR, y200);
      ctx.strokeStyle = rgba(C.fg3, 0.55); ctx.lineWidth = 1; ctx.stroke();
      ctx.restore();
      ctx.font = `11px ${C.mono}`; ctx.fillStyle = C.fg3; ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
      ctx.fillText('$200', padL - 6, y200);
      ctx.fillText('$0', padL - 6, lane1Top + lane1H);

      // Bars for Lane 1
      exp200.forEach((m, i) => {
        const bx = padL + i * colW + colW * 0.16;
        const bw = colW * 0.68;
        const isH = i === state.hoverMo;
        if (isH) {
          ctx.fillStyle = rgba(C.fg, 0.04);
          ctx.fillRect(padL + i * colW, lane1Top, colW, lane1H);
        }
        // Out-of-pocket spike above $200
        if (m.spend > 200) {
          const topY = y1(m.spend);
          roundRect(ctx, bx, topY, bw, y200 - topY, 2);
          ctx.fillStyle = rgba(C.fg3, 0.22); ctx.fill();
        }
        // Captured green credit
        const usedH = lane1Top + lane1H - y1(m.used);
        if (usedH > 0.5) {
          roundRect(ctx, bx, y1(m.used), bw, usedH, 2);
          ctx.fillStyle = rgba(C.openai, isH ? 0.95 : 0.78); ctx.fill();
        }
        // Wasted amber credit sitting between used and $200!
        if (m.wasted > 1) {
          const wTop = y200;
          const wH = y1(m.used) - y200;
          roundRect(ctx, bx, wTop, bw, wH, 2);
          ctx.fillStyle = rgba(C.amber, isH ? 0.55 : 0.34); ctx.fill();
          ctx.strokeStyle = rgba(C.amber, 0.85); ctx.lineWidth = 1; ctx.stroke();
        }
      });

      // Lane 2 Header: 12-Month Rollover ($100 Google AI Ultra 20x)
      const avgUsed100 = rol100.reduce((s, m) => s + m.used, 0) / 12;
      const capPct100 = Math.round((avgUsed100 / 100) * 100);
      ctx.font = `600 11px ${C.mono}`; ctx.fillStyle = C.fg2; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.fillText(narrow ? '$100 · 12-MO ROLLOVER' : 'GOOGLE AI ULTRA 20X ($100 GRANT · 12-MONTH ROLLOVER BANK)', narrow ? 2 : padL, lane2Top - 16);
      ctx.textAlign = 'right'; ctx.fillStyle = C.google;
      ctx.fillText(narrow ? `${capPct100}% used` : `${capPct100}% used · $0 expired`, w - padR, lane2Top - 16);

      const y2 = v => lane2Top + lane2H - (Math.min(v, maxSpend) / maxSpend) * lane2H;
      ctx.beginPath(); ctx.moveTo(padL, lane2Top + lane2H); ctx.lineTo(w - padR, lane2Top + lane2H);
      ctx.strokeStyle = C.line2; ctx.lineWidth = 0.9; ctx.stroke();

      const y100 = y2(100);
      ctx.save(); ctx.setLineDash([3, 3]);
      ctx.beginPath(); ctx.moveTo(padL, y100); ctx.lineTo(w - padR, y100);
      ctx.strokeStyle = rgba(C.google, 0.45); ctx.lineWidth = 1; ctx.stroke();
      ctx.restore();
      ctx.font = `11px ${C.mono}`; ctx.fillStyle = C.fg3; ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
      ctx.fillText('$100', padL - 6, y100);
      ctx.fillText('$0', padL - 6, lane2Top + lane2H);

      // Bars & curved rollover arcs for Lane 2
      rol100.forEach((m, i) => {
        const bx = padL + i * colW + colW * 0.16;
        const bw = colW * 0.68;
        const isH = i === state.hoverMo;
        if (isH) {
          ctx.fillStyle = rgba(C.google, 0.05);
          ctx.fillRect(padL + i * colW, lane2Top, colW, lane2H);
        }
        // Total spend outline
        if (m.spend > m.used + 1) {
          roundRect(ctx, bx, y2(m.spend), bw, y2(m.used) - y2(m.spend), 2);
          ctx.fillStyle = rgba(C.fg3, 0.18); ctx.fill();
        }
        // Used credit (can exceed $100 during spikes thanks to banked rollover!)
        const uH = lane2Top + lane2H - y2(m.used);
        if (uH > 0.5) {
          roundRect(ctx, bx, y2(m.used), bw, uH, 2);
          ctx.fillStyle = rgba(C.google, isH ? 0.95 : 0.78); ctx.fill();
        }
        // Curved rollover arc carrying banked balance forward to next month!
        if (m.bank > 1 && i < 11) {
          const xStart = bx + bw * 0.55;
          const xEnd = padL + (i + 1) * colW + colW * 0.45;
          const yFrom = y2(m.used);
          const yTo = y2(rol100[i + 1].used);
          const yArc = Math.max(lane2Top + 6, Math.min(yFrom, yTo) - 22 - Math.min(28, m.bank * 0.35));
          ctx.beginPath();
          ctx.moveTo(xStart, yFrom);
          ctx.quadraticCurveTo((xStart + xEnd) / 2, yArc, xEnd, yTo);
          ctx.strokeStyle = rgba(C.google, 0.85);
          ctx.lineWidth = clamp(1.8 + m.bank * 0.025, 1.8, 3.6);
          ctx.stroke();
          // Arrowhead dot at destination
          ctx.beginPath();
          ctx.arc(xEnd, yTo, 2.8, 0, Math.PI * 2);
          ctx.fillStyle = C.google;
          ctx.fill();
        }
        // Month labels
        ctx.font = `${isH ? '600' : '400'} 11px ${C.mono}`;
        ctx.fillStyle = isH ? C.fg : C.fg3;
        ctx.textAlign = 'center'; ctx.textBaseline = 'top';
        // Chinese months (10月) touch each other on a phone, so only the number is shown there.
        const mon = (window.zhT || String)(MONTHS[i]);
        ctx.fillText(narrow ? mon.replace('月', '') : mon, padL + i * colW + colW / 2, lane2Top + lane2H + 5);
      });

      // Bottom compact net-cost strip across all 6 high-tier plans
      const stripPlans = [
        { label: 'AI Pro', price: 19.99, grant: 10, roll: true, col: C.google },
        { label: 'Ultra 5x', price: 99.99, grant: 40, roll: true, col: C.google },
        { label: 'Ultra 20x', price: 199.99, grant: 100, roll: true, col: C.google },
        { label: 'Max / Pro 100', price: 100, grant: 100, roll: false, col: C.claude },
        { label: 'Ultra / Pro 200', price: 200, grant: 200, roll: false, col: C.claude },
        { label: 'Pro 500', price: 500, grant: 500, roll: false, col: C.openai },
      ];
      const perRow = narrow ? 3 : 6;
      const sw = (w - 4) / perRow;
      stripPlans.forEach((sp, i) => {
        const sim = simYear(sp.grant, sp.roll);
        const used = sim.reduce((s, m) => s + m.used, 0) / 12;
        const net = Math.max(0, sp.price - used);
        const sx0 = 2 + (i % perRow) * sw;
        const sy0 = stripTop + Math.floor(i / perRow) * 33;
        ctx.font = `500 11px ${C.sans}`; ctx.fillStyle = C.fg3; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
        ctx.fillText(sp.label, sx0, sy0);
        ctx.font = `600 11px ${C.mono}`; ctx.fillStyle = net < 1 ? C.openai : C.fg;
        ctx.fillText(net < 1 ? 'Net $0' : `Net ${fmtUSD(net, 0)}`, sx0, sy0 + 14);
      });

      readout.innerHTML = `
        <span>At <strong>${fmtUSD(state.apiSpend, 0)}/mo</strong> (${Math.round(state.burstiness*100)}% variance): Claude Ultra / Pro 200 net <strong class="c">${fmtUSD(200 - avgUsed200, 0)}/mo</strong> (<span class="a">${fmtUSD(avgWasted200, 0)}/mo expires</span>)</span>
        <span class="mono">Google Ultra 20x uses <strong class="g">${capPct100}%</strong> of its $100 grant</span>
      `;
    }

    pointAt(canvas, evt => {
      const rect = canvas.getBoundingClientRect();
      const mx = evt.clientX - rect.left, my = evt.clientY - rect.top;
      const padL = 52, padR = 14;
      const colW = (rect.width - padL - padR) / 12;
      const mo = Math.floor((mx - padL) / colW);
      const valid = mo >= 0 && mo < 12 && my < rect.height - 46 ? mo : -1;
      if (valid !== state.hoverMo) { state.hoverMo = valid; draw(); }
      if (valid >= 0) {
        const m200 = simYear(200, false)[valid];
        const m100 = simYear(100, true)[valid];
        tip.show(
          `<strong>${MONTHS[valid]} · Spend ${fmtUSD(m200.spend, 0)}</strong>` +
          `<div class="mono">$200 Monthly: ${fmtUSD(m200.used, 0)} used · ${fmtUSD(m200.wasted, 0)} expired</div>` +
          `<div class="mono">$100 Rollover: ${fmtUSD(m100.used, 0)} used · ${fmtUSD(m100.bank, 0)} banked</div>`,
          mx, my
        );
      } else {
        tip.hide();
      }
    }, () => { if (state.hoverMo !== -1) { state.hoverMo = -1; draw(); } tip.hide(); });

    window.addEventListener('resize', draw);
    sync();
    draw();
    fig.classList.add('ready');

    registry['ai-rebate'] = {
      act(cmd) {
        if (cmd === 'steady-200') { state.apiSpend = 200; state.burstiness = 0; }
        else if (cmd === 'spiky-200') { state.apiSpend = 200; state.burstiness = 0.85; }
        else if (cmd === 'zero-api') { state.apiSpend = 0; state.burstiness = 0; }
        else if (cmd === 'startup-500') { state.apiSpend = 500; state.burstiness = 0.45; }
        sync();
        draw();
      },
    };
  }

  /* =========================================================================
     FIGURE 5: SPRING-SORTED REALIZED-VALUE LEADERBOARD + RADIAL BREAKDOWN
     ========================================================================= */
  function mountCalculator(fig, data) {
    const body = fig.querySelector('.ais-body');
    const state = Object.assign({}, data.personas[0].state);
    let activePersona = data.personas[0].id;
    let focusPlanId = null;

    // Spring animation state for smooth rank gliding
    const anim = {};
    data.plans.forEach((p, idx) => { anim[p.id] = { y: idx, surplus: 0 }; });

    const head = el('div', { class: 'ais-head' });
    const acts = el('div', { class: 'pills', role: 'group', 'aria-label': 'Personas' });
    const personaBtns = data.personas.map(per => {
      const b = el('button', { type: 'button', 'aria-pressed': activePersona === per.id ? 'true' : 'false' }, per.label);
      b.addEventListener('click', () => {
        Object.assign(state, per.state);
        activePersona = per.id;
        focusPlanId = null;
        sync();
        kickAnim();
      });
      acts.appendChild(b);
      return [per.id, b];
    });
    head.appendChild(acts);

    // Sleek 4-column hairline micro-tuner (no boxy form wrapper!)
    const tuner = el('div', { class: 'ais-tuner' });

    function makeSegCell(label, opts, getter, setter) {
      const cell = el('div', { class: 'ais-tune-cell' });
      const top = el('div', { class: 'ais-tune-top' });
      const valEl = el('span', { class: 'v' });
      top.append(el('span', null, label), valEl);
      const seg = el('div', { class: 'ais-seg pills', role: 'group', 'aria-label': label });
      const btns = opts.map(([k, l]) => {
        const b = el('button', { type: 'button' }, l);
        b.addEventListener('click', () => { setter(k); activePersona = null; focusPlanId = null; sync(); kickAnim(); });
        seg.appendChild(b);
        return [k, b];
      });
      cell.append(top, seg);
      return { cell, sync(txt) { valEl.textContent = txt; btns.forEach(([k, b]) => b.setAttribute('aria-pressed', getter() === k ? 'true' : 'false')); } };
    }

    function makeSliderCell(label, min, max, step, getter, setter) {
      const cell = el('div', { class: 'ais-tune-cell' });
      const top = el('div', { class: 'ais-tune-top' });
      const out = el('output');
      top.append(el('span', null, label), out);
      const inp = el('input', { type: 'range', min, max, step, 'aria-label': label });
      inp.addEventListener('input', () => { setter(Number(inp.value)); activePersona = null; focusPlanId = null; sync(); kickAnim(); });
      cell.append(top, inp);
      return { cell, sync(txt, num) { out.textContent = txt; inp.setAttribute('aria-valuetext', txt); if (Number(inp.value) !== num) inp.value = num; } };
    }

    const cStor = makeSegCell('Storage need', [[0,'0'],[2,'2T'],[5,'5T'],[20,'20T'],[30,'30T']], () => state.storageTB, v => { state.storageTB = v; });
    const cYT = makeSegCell('YouTube', [['none','No'],['lite','Lite'],['family','Fam']], () => state.youtube, v => { state.youtube = v; });
    const cHome = makeSegCell('Home & Health', [['none','No'],['std','Std'],['adv','Adv']], () => state.home, v => { state.home = v; state.health = v !== 'none'; });
    const cCode = makeSliderCell('Coding agents', 0, 100, 5, () => Math.round(state.coding * 100), v => { state.coding = v / 100; });
    const cApi = makeSliderCell('API bill / mo', 0, 500, 20, () => state.apiSpend, v => { state.apiSpend = v; });
    const cColab = makeSliderCell('Colab GPUs', 0, 2000, 100, () => state.colab, v => { state.colab = v; });
    const cVid = makeSliderCell('Veo AI video', 0, 100, 10, () => Math.round(state.videoNeed * 100), v => { state.videoNeed = v / 100; });
    const cVI = makeSliderCell('Voice & Image', 0, 100, 10, () => Math.round(state.voiceImage * 100), v => { state.voiceImage = v / 100; });

    tuner.append(cStor.cell, cYT.cell, cHome.cell, cCode.cell, cApi.cell, cColab.cell, cVid.cell, cVI.cell);

    const wrap = el('div', { class: 'ais-canvas-wrap' });
    const canvas = el('canvas', { class: 'ais-canvas', style: '--h: 345px', role: 'img', 'aria-label': 'Ranking of twelve plans by monthly value minus price for the needs chosen above. The top plan is named in the line below.' });
    wrap.appendChild(canvas);
    const readout = el('div', { class: 'ais-readout' });

    body.innerHTML = '';
    body.append(head, tuner, wrap, readout);

    function breakdown(p) {
      const stor = (state.storageTB > 0 && p.hard.storageTB > 0)
        ? (p.hard.storageTB < 1 ? Math.min(3.99, Math.min(state.storageTB, p.hard.storageTB) * 10) : Math.min(state.storageTB, p.hard.storageTB) * 5.0)
        : 0;
      const yt = state.youtube === 'lite' ? Math.min(8.99, p.hard.youtube) : state.youtube === 'family' ? p.hard.youtube : 0;
      const hh = (state.health ? p.hard.health : 0) + (state.home === 'std' ? Math.min(10, p.hard.home) : state.home === 'adv' ? p.hard.home : 0);
      const colab = (state.colab > 0 && p.hard.colabUnits > 0) ? (Math.min(state.colab, p.hard.colabUnits) / 100) * 9.99 : 0;
      const api = (state.apiSpend > 0 && p.hard.apiCredits > 0) ? Math.min(state.apiSpend, p.hard.apiCredits) : 0;
      const vid = (state.videoNeed > 0 && p.media.flowReal > 0) ? Math.min(state.videoNeed * 400, p.media.flowReal) : 0;
      const vi = (state.voiceImage > 0 && p.media.otherReal > 0) ? Math.min(state.voiceImage * 100, p.media.otherReal) : 0;
      const demand = 30 + Math.pow(state.coding, 2.2) * 1400;
      const comp = Math.min(demand, p.compute.real);
      const total = stor + yt + hh + colab + api + vid + vi + comp;
      return {
        total,
        surplus: total - p.price,
        mult: total / p.price,
        parts: [
          { label: 'Coding & LLM', val: comp, col: PROV_COL[p.provider] },
          { label: 'API Credits', val: api, col: CAT_COL.apiCredits },
          { label: 'Storage', val: stor, col: CAT_COL.storage },
          { label: 'YouTube', val: yt, col: CAT_COL.youtube },
          { label: 'Health/Home', val: hh, col: CAT_COL.healthHome },
          { label: 'Colab GPUs', val: colab, col: CAT_COL.colab },
          { label: 'Veo Video', val: vid, col: CAT_COL.flow },
          { label: 'Voice/Image', val: vi, col: CAT_COL.otherMedia },
        ].filter(x => x.val > 0.2),
      };
    }

    function sync() {
      personaBtns.forEach(([id, b]) => b.setAttribute('aria-pressed', activePersona === id ? 'true' : 'false'));
      cStor.sync(state.storageTB === 0 ? 'None' : state.storageTB + ' TB');
      cYT.sync(state.youtube === 'none' ? '$0' : state.youtube === 'lite' ? '$9' : '$27');
      cHome.sync(state.home === 'none' ? 'Off' : state.home === 'std' ? 'Std ($20)' : 'Adv ($30)');
      const cp = Math.round(state.coding * 100);
      cCode.sync(state.coding < 0.3 ? 'Light' : state.coding < 0.7 ? 'Daily' : 'Heavy', cp);
      cApi.sync(fmtUSD(state.apiSpend, 0), state.apiSpend);
      cColab.sync(state.colab + ' u', state.colab);
      cVid.sync(Math.round(state.videoNeed * 100) + '%', Math.round(state.videoNeed * 100));
      cVI.sync(Math.round(state.voiceImage * 100) + '%', Math.round(state.voiceImage * 100));
    }

    let scoredCache = [];
    let animId = 0;

    function draw() {
      const { ctx, w, h } = setupCanvas(canvas);
      const C = theme(fig);
      ctx.clearRect(0, 0, w, h);

      const scored = data.plans.map(p => ({ p, ...breakdown(p) })).sort((a, b) => b.surplus - a.surplus);
      scoredCache = scored;

      const isDesk = w >= 620;
      const listW = isDesk ? Math.round(w * 0.62) : w;
      const padL = 94, padR = 68, padT = 16, padB = 8;
      const trackW = listW - padL - padR;
      const rowH = (h - padT - padB) / scored.length;

      let stillMoving = false;
      scored.forEach((s, rank) => {
        const a = anim[s.p.id];
        if (!reducedMotion) {
          a.y = lerp(a.y, rank, 0.22);
          a.surplus = lerp(a.surplus, s.surplus, 0.22);
          if (Math.abs(a.y - rank) > 0.008 || Math.abs(a.surplus - s.surplus) > 0.8) stillMoving = true;
        } else {
          a.y = rank; a.surplus = s.surplus;
        }
      });

      const maxPos = Math.max(80, ...scored.map(s => Math.max(0, anim[s.p.id].surplus)));
      const maxNeg = Math.max(40, ...scored.map(s => Math.max(0, -anim[s.p.id].surplus)));
      const zeroX = padL + (maxNeg / (maxNeg + maxPos)) * trackW;

      // Zero axis vertical line
      ctx.beginPath(); ctx.moveTo(zeroX, padT - 4); ctx.lineTo(zeroX, h - padB);
      ctx.strokeStyle = C.line2; ctx.lineWidth = 1; ctx.stroke();
      ctx.font = `600 11px ${C.mono}`; ctx.fillStyle = C.fg3; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
      ctx.fillText('$0 NET', zeroX, padT - 5);

      const focused = scored.find(s => s.p.id === focusPlanId) || scored[0];

      scored.forEach((s, rank) => {
        const a = anim[s.p.id];
        const y = padT + a.y * rowH;
        const cy = y + rowH / 2;
        const col = PROV_COL[s.p.provider];
        const isFoc = s.p.id === focused.p.id;

        if (isFoc) {
          roundRect(ctx, 0, y + 1, listW - 4, rowH - 2, 4);
          ctx.fillStyle = rgba(col, 0.075); ctx.fill();
        }

        // Dot + plan short name
        ctx.beginPath(); ctx.arc(8, cy, 3.3, 0, Math.PI * 2);
        ctx.fillStyle = col; ctx.fill();
        ctx.font = `${isFoc ? '600' : '500'} 11px ${C.sans}`;
        ctx.fillStyle = C.fg; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
        ctx.fillText(s.p.shortName, 17, cy);

        // Diverging bar
        const bh = Math.min(13, rowH - 10);
        const by = cy - bh / 2;
        roundRect(ctx, padL, by, trackW, bh, 2.5);
        ctx.fillStyle = C.subtle; ctx.fill();

        const barW = (Math.abs(a.surplus) / (maxNeg + maxPos)) * trackW;
        if (a.surplus >= 0) {
          roundRect(ctx, zeroX, by, Math.max(2, barW), bh, 2.5);
          ctx.fillStyle = rgba(col, isFoc ? 0.95 : 0.78); ctx.fill();
        } else {
          roundRect(ctx, zeroX - Math.max(2, barW), by, Math.max(2, barW), bh, 2.5);
          ctx.fillStyle = rgba(C.red, 0.76); ctx.fill();
        }

        ctx.font = `600 11px ${C.mono}`;
        ctx.fillStyle = s.surplus >= 0 ? C.openai : C.red;
        ctx.textAlign = 'right';
        ctx.fillText(fmtSignedUSD(s.surplus), listW - 8, cy);
      });

      // Right Panel (Desktop): Radial Realized-Value Breakdown Donut for Focused/Winner Plan!
      if (isDesk) {
        const rx0 = listW + 14;
        const rw = w - rx0;
        ctx.beginPath(); ctx.moveTo(listW + 5, 10); ctx.lineTo(listW + 5, h - 10);
        ctx.strokeStyle = C.line; ctx.lineWidth = 0.8; ctx.stroke();

        const dcx = rx0 + rw * 0.5;
        const dcy = 122;
        const R = Math.min(76, rw * 0.34);
        const rIn = R * 0.62;

        // Title
        ctx.font = `600 11.2px ${C.sans}`; ctx.fillStyle = C.fg; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
        ctx.fillText(`${focused.p.name} Breakdown`, dcx, 4);
        ctx.font = `11px ${C.mono}`; ctx.fillStyle = C.fg3;
        ctx.fillText(`Fee ${fmtUSDExact(focused.p.price)} → Realized ${fmtUSD(focused.total)}`, dcx, 20);

        // Donut arcs
        let ang = -Math.PI / 2;
        const tot = Math.max(1, focused.total);
        focused.parts.forEach(pt => {
          const span = (pt.val / tot) * Math.PI * 2;
          ctx.beginPath();
          ctx.arc(dcx, dcy, R, ang, ang + span);
          ctx.arc(dcx, dcy, rIn, ang + span, ang, true);
          ctx.closePath();
          ctx.fillStyle = rgba(pt.col, 0.88);
          ctx.fill();
          ctx.strokeStyle = C.bg; ctx.lineWidth = 1.6; ctx.stroke();
          ang += span;
        });

        // Inner price proportion ring (shows what fraction of realized value goes to covering the fee!)
        const priceFrac = clamp(focused.p.price / tot, 0, 1);
        ctx.beginPath();
        ctx.arc(dcx, dcy, rIn - 5, -Math.PI / 2, -Math.PI / 2 + priceFrac * Math.PI * 2);
        ctx.strokeStyle = rgba(C.red, 0.72); ctx.lineWidth = 2.6; ctx.stroke();

        // Center big callout
        ctx.font = `700 15px ${C.mono}`;
        ctx.fillStyle = focused.surplus >= 0 ? C.openai : C.red;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(fmtSignedUSD(focused.surplus), dcx, dcy - 7);
        ctx.font = `600 11px ${C.mono}`; ctx.fillStyle = C.fg2;
        ctx.fillText(`${focused.mult.toFixed(1)}× return`, dcx, dcy + 11);

        // Compact legend rows beneath donut
        let ly = dcy + R + 18;
        const shownParts = focused.parts.slice().sort((a, b) => b.val - a.val).slice(0, 6);
        shownParts.forEach(pt => {
          if (ly > h - 10) return;
          ctx.beginPath(); ctx.arc(rx0 + 10, ly, 3.3, 0, Math.PI * 2);
          ctx.fillStyle = pt.col; ctx.fill();
          ctx.font = `500 11px ${C.sans}`; ctx.fillStyle = C.fg2; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
          ctx.fillText(pt.label, rx0 + 19, ly);
          ctx.font = `600 11px ${C.mono}`; ctx.fillStyle = C.fg; ctx.textAlign = 'right';
          ctx.fillText(fmtUSD(pt.val, 0), w - 4, ly);
          ly += 17;
        });
      }

      const best = scored[0];
      const cls = best.p.provider === 'google' ? 'g' : best.p.provider === 'anthropic' ? 'c' : 'o';
      const perObj = data.personas.find(x => x.id === activePersona);
      const fcls = focused.p.provider === 'google' ? 'g' : focused.p.provider === 'anthropic' ? 'c' : 'o';
      const parts = focused.parts.slice().sort((x, y) => y.val - x.val).map(x => `${(window.zhT || String)(x.label)} ${fmtUSD(x.val, 0)}`).join(' · ');
      readout.innerHTML = focusPlanId
        ? `<span>You picked: <strong class="${fcls}">${focused.p.name}</strong> (<span class="mono">${fmtSignedUSD(focused.surplus)}/mo · ${focused.mult.toFixed(1)}×</span>)</span>`
        : `<span>Top pick: <strong class="${cls}">${best.p.name}</strong> (<span class="mono">${fmtSignedUSD(best.surplus)}/mo · ${best.mult.toFixed(1)}×</span>) <span class="muted">· ${perObj ? perObj.desc : 'Click any bar to inspect its breakdown.'}</span></span>`;
      if (!isDesk) readout.append(el('span', { class: 'mono' }, parts));      // the ring has no room on a phone

      if (stillMoving) animId = requestAnimationFrame(draw);
      else animId = 0;
    }

    function kickAnim() {
      if (!animId) animId = requestAnimationFrame(draw);
    }

    canvas.addEventListener('click', evt => {
      const rect = canvas.getBoundingClientRect();
      const mx = evt.clientX - rect.left, my = evt.clientY - rect.top;
      const listW = rect.width >= 620 ? rect.width * 0.62 : rect.width;
      if (mx <= listW) {
        const rowH = (rect.height - 24) / data.plans.length;
        const rank = Math.floor((my - 16) / rowH);
        if (rank >= 0 && rank < scoredCache.length) {
          focusPlanId = scoredCache[rank].p.id;
          draw();
        }
      }
    });

    window.addEventListener('resize', draw);
    sync();
    draw();
    fig.classList.add('ready');

    registry['ai-calculator'] = {
      act(cmd) {
        const found = data.personas.find(per => per.id === cmd);
        if (found) {
          Object.assign(state, found.state);
          activePersona = found.id;
          focusPlanId = null;
          sync();
          kickAnim();
        }
      },
    };
  }

  /* =========================================================================
     FIGURE 6: OPEN-PAPER EDITORIAL 12-PLAN MATRIX
     ========================================================================= */
  function mountMatrix(fig, data) {
    const body = fig.querySelector('.ais-body');
    const state = { provider: 'all', sortKey: 'real', sortDir: -1 };

    const head = el('div', { class: 'ais-head' });
    const filters = el('div', { class: 'pills', role: 'group', 'aria-label': 'Company' });
    const fBtns = [
      ['all', 'All 12'],
      ['google', 'Google AI'],
      ['anthropic', 'Claude'],
      ['openai', 'OpenAI'],
    ].map(([id, lbl]) => {
      const b = el('button', { type: 'button', 'aria-pressed': state.provider === id ? 'true' : 'false' }, lbl);
      b.addEventListener('click', () => { state.provider = id; render(); });
      filters.appendChild(b);
      return [id, b];
    });
    head.append(filters, el('span', { class: 'ais-legend' }, 'Click any column header to sort'));

    const wrap = el('div', { class: 'ais-matrix-wrap', tabindex: 0, role: 'region', 'aria-label': 'Plan table, scrolls sideways' });
    body.innerHTML = '';
    body.append(head, wrap);

    const cols = [
      { key: 'name', label: 'Plan', num: false, get: p => p.name },
      { key: 'price', label: 'Price', num: true, get: p => p.price },
      { key: 'hard', label: 'Hard Floor', num: true, get: p => p.totals.hard },
      { key: 'real', label: 'Realistic', num: true, get: p => p.totals.real },
      { key: 'max', label: 'Max Cap', num: true, get: p => p.totals.max },
      { key: 'api', label: 'API Credits', num: true, get: p => p.hard.apiCredits },
      { key: 'cap', label: '5h Wall', num: false, get: p => (p.has5hCap ? 1 : 0) },
      { key: 'model', label: 'Model & Coding', num: false, get: p => p.primaryModel },
    ];

    function render() {
      fBtns.forEach(([id, b]) => b.setAttribute('aria-pressed', state.provider === id ? 'true' : 'false'));
      const list = data.plans
        .filter(p => state.provider === 'all' || p.provider === state.provider)
        .slice()
        .sort((a, b) => {
          const col = cols.find(c => c.key === state.sortKey) || cols[3];
          const av = col.get(a), bv = col.get(b);
          return typeof av === 'string' ? av.localeCompare(bv) * state.sortDir : (av - bv) * state.sortDir;
        });

      const tbl = el('table', { class: 'ais-matrix' });
      const thead = el('thead');
      const trH = el('tr');
      cols.forEach(c => {
        const active = state.sortKey === c.key;
        const th = el('th', {
          class: c.num ? 'num' : '',
          scope: 'col',
          'aria-sort': active ? (state.sortDir > 0 ? 'ascending' : 'descending') : null,
        });
        const btn = el('button', { type: 'button', 'data-key': c.key }, c.label);
        if (active) btn.appendChild(el('span', { 'aria-hidden': 'true' }, state.sortDir > 0 ? ' ↑' : ' ↓'));
        btn.addEventListener('click', () => {
          if (state.sortKey === c.key) state.sortDir *= -1;
          else { state.sortKey = c.key; state.sortDir = c.num ? -1 : 1; }
          render();
          wrap.querySelector(`button[data-key="${c.key}"]`).focus({ preventScroll: true });
        });
        th.appendChild(btn);
        trH.appendChild(th);
      });
      thead.appendChild(trH);

      const tbody = el('tbody');
      list.forEach(p => {
        const tr = el('tr');
        const tdName = el('th', { scope: 'row' });
        tdName.innerHTML = `<span style="display:inline-block;width:6.5px;height:6.5px;border-radius:50%;background:${PROV_COL[p.provider]};margin-right:6px"></span><strong>${p.name}</strong>` +
          (p.ads ? ' <span class="ais-badge warn">Ads</span>' : '');
        const tdPrice = el('td', { class: 'num' }, fmtUSDExact(p.price));
        const tdHard = el('td', { class: 'num' });
        tdHard.innerHTML = p.totals.hard > 0 ? `<strong>${fmtUSDExact(p.totals.hard)}</strong>` : '<span style="color:var(--fg-3)">$0.00</span>';
        const tdReal = el('td', { class: 'num' }, `${fmtUSD(p.totals.real)} (${fmtMult(p.totals.real, p.price)})`);
        const tdMax = el('td', { class: 'num' }, fmtUSD(p.totals.max));
        const tdApi = el('td', { class: 'num' });
        tdApi.innerHTML = p.hard.apiCredits > 0
          ? `${fmtUSD(p.hard.apiCredits, 0)} <span class="ais-badge ${p.apiCreditsRollover === '12-mo rollover' ? 'good' : 'muted'}">${p.apiCreditsRollover === '12-mo rollover' ? '12m' : '1m'}</span>`
          : '<span style="color:var(--fg-3)">—</span>';
        const tdCap = el('td');
        tdCap.innerHTML = p.has5hCap ? '<span class="ais-badge muted">5h cap</span>' : '<span class="ais-badge good">No 5h</span>';
        const tdMod = el('td', null, `${p.primaryModel} · ${p.codingTool}`);
        tr.append(tdName, tdPrice, tdHard, tdReal, tdMax, tdApi, tdCap, tdMod);
        tbody.appendChild(tr);
      });

      tbl.append(thead, tbody);
      wrap.innerHTML = '';
      wrap.appendChild(tbl);
    }

    render();
    fig.classList.add('ready');

    registry['ai-matrix'] = {
      act(cmd) {
        if (cmd.startsWith('filter-')) { state.provider = cmd.slice(7); render(); }
        else if (cmd.startsWith('sort-')) { state.sortKey = cmd.slice(5); state.sortDir = -1; render(); }
      },
    };
  }

  /* =========================================================================
     BOOT & PROSE .act TRIGGERS
     ========================================================================= */
  const MOUNTERS = {
    bills: mountBills,
    landscape: mountLandscape,
    anatomy: mountAnatomy,
    compute: mountCompute,
    rebate: mountRebate,
    calculator: mountCalculator,
    matrix: mountMatrix,
  };

  // The readouts also change on hover, so only presses and slider commits are announced.
  function addStatus(fig) {
    if (!fig.querySelector('.ais-readout')) return;
    fig.appendChild(el('p', { class: 'visually-hidden ais-status', role: 'status' }));
    const body = fig.querySelector('.ais-body');
    body.addEventListener('click', evt => { if (evt.target.closest('button')) announce(fig); });
    body.addEventListener('change', () => announce(fig));
  }

  function announce(fig) {
    const status = fig && fig.querySelector('.ais-status');
    if (!status) return;
    clearTimeout(status.timer);
    // Wait for the bars to settle, because some readouts count up with them.
    status.timer = setTimeout(() => {
      status.textContent = fig.querySelector('.ais-readout').textContent.replace(/\s+/g, ' ').trim();
    }, 700);
  }

  function boot() {
    const figs = Array.prototype.slice.call(document.querySelectorAll('figure.fig.ais[data-ais]'));
    if (!figs.length) return;
    const early = {};                     // links pressed before their figure was ready
    const src = figs[0].getAttribute('data-src');
    if (!src) return;

    fetch(src)
      .then(r => { if (!r.ok) throw new Error('Failed to load ' + src); return r.json(); })
      .then(data => {
        return window.inTurns(figs, fig => {
          const fn = MOUNTERS[fig.getAttribute('data-ais')];
          if (!fn) return;
          try {
            fn(fig, data);
            addStatus(fig);
            if (early[fig.id]) { registry[fig.id].act(early[fig.id]); announce(fig); }
          } catch (err) {
            console.error(err);
            window.figureFailed(fig);
          }
        });
      })
      .catch(err => {
        console.error(err);
        figs.forEach(window.figureFailed);
      });

    document.querySelectorAll('.post-content a.act[data-do]').forEach(link => {
      link.addEventListener('click', evt => {
        const targetId = (link.getAttribute('href') || '').replace(/^#/, '');
        const cmd = link.getAttribute('data-do');
        if (!registry[targetId]) { early[targetId] = cmd; return; }
        evt.preventDefault();
        registry[targetId].act(cmd);
        const targetEl = document.getElementById(targetId);
        announce(targetEl);
        if (targetEl) targetEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
      });
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
