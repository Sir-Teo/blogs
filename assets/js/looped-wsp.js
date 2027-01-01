/* Looped Weight-Space Programming — 6 Museum-Grade 3D & Interactive Figures
   Vanilla HTML5 Canvas 2D + custom Phong 3D engine (zero external deps, 60fps, full light/dark):
   Fig 1 (#lt-how):   3D Looped Transformer Machine (morph Looped 1×6 ↔ Standard 6×) + 3D Voxel Maze (4 compass heads)
   Fig 2 (#lt-audit): 2^24 Float32 Wall + Live 32-bit IEEE-754 Microscope + Exact Mantissa Floors + 31-row census
   Fig 3 (#lt-zeros): Live High-Voltage Residual Cable & W1 Dielectric Spark Simulator + Causal Sweep & Loop Drift
   Fig 4 (#lt-train): Real 29×29 Phong-Lit 3D PyTorch Loss Canyon + 3D Gradient Skyscrapers + Recovery Basin
   Fig 5 (#lt-maze):  Float32 Surgical Autopsy (×1000 gauge + 1/256 grid-snap trapezoid) + 7-Size Matrix + Live Snake Race
   Fig 6 (#lt-gol):   Live 338-Weight Conway's Game of Life on an Orbitable Phong-Lit 3D Torus + Draw Mode
*/
(function () {
  'use strict';

  const figs = [...document.querySelectorAll('.lt-fig')];
  if (!figs.length) return;

  const $ = (s, e = document) => e.querySelector(s);
  const all = (s, e = document) => [...e.querySelectorAll(s)];
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const lerp = (a, b, t) => a + (b - a) * t;
  const smoothstep = (a, b, x) => {
    const t = clamp((x - a) / (b - a), 0, 1);
    return t * t * (3 - 2 * t);
  };
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const touchOnly = matchMedia('(hover: none)').matches;
  const HOVER = touchOnly ? 'Tap' : 'Hover';
  const CLICK = touchOnly ? 'Tap' : 'Click';

  // Under 600px the panels stack in a frame of about 380 logical px, so that
  // 10px canvas type stays readable on a phone.
  function watchNarrow(stage, onChange) {
    const lay = { nar: stage.clientWidth > 0 && stage.clientWidth < 600 };
    if ('ResizeObserver' in window) {
      new ResizeObserver(() => {
        const w = stage.clientWidth;
        if (!w || (w < 600) === lay.nar) return;
        lay.nar = w < 600;
        onChange();
      }).observe(stage);
    }
    return lay;
  }

  function nameCanvas(canvas, text) {
    if (canvas.getAttribute('aria-label') === text) return;
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', text);
  }

  // The readouts change on every frame, so only a pressed control is announced.
  function announceControls(fig, shell, statusEl) {
    const live = el('p', 'visually-hidden');
    live.setAttribute('role', 'status');
    shell.append(live);
    const say = () => setTimeout(() => { live.textContent = statusEl.textContent.trim().replace(/\s+/g, ' '); }, 0);
    shell.addEventListener('click', ev => { if (ev.target.closest('button, th')) say(); });
    shell.addEventListener('change', ev => { if (ev.target.matches('select')) say(); });
    fig.addEventListener('lt-command', say);
  }

  // -------------------------------------------------------------------------
  // Color, Typography & Canvas Helpers
  // -------------------------------------------------------------------------
  const rgbCache = new Map();
  function hexRgb(hex) {
    let hit = rgbCache.get(hex);
    if (hit) return hit;
    const h = (hex || '#0155bf').replace('#', '');
    hit = h.length === 3
      ? [parseInt(h[0] + h[0], 16), parseInt(h[1] + h[1], 16), parseInt(h[2] + h[2], 16)]
      : [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
    rgbCache.set(hex, hit);
    return hit;
  }
  function rgba(hex, a) {
    if (!hex || !hex.startsWith('#')) return hex;
    const [r, g, b] = hexRgb(hex);
    return `rgba(${r},${g},${b},${clamp(a, 0, 1).toFixed(3)})`;
  }
  function mixRgb(c1, c2, t) {
    const u = clamp(t, 0, 1);
    return [lerp(c1[0], c2[0], u), lerp(c1[1], c2[1], u), lerp(c1[2], c2[2], u)];
  }
  function shadeRgb(rgb, ndl, spec, dark, alpha = 1) {
    const sh = dark ? (0.48 + ndl * 0.62) : (0.64 + ndl * 0.48);
    const sp = spec * (dark ? 185 : 230);
    const r = clamp(rgb[0] * sh + sp, 0, 255) | 0;
    const g = clamp(rgb[1] * sh + sp, 0, 255) | 0;
    const b = clamp(rgb[2] * sh + sp, 0, 255) | 0;
    return alpha < 0.999 ? `rgba(${r},${g},${b},${alpha.toFixed(3)})` : `rgb(${r},${g},${b})`;
  }

  function readTokens() {
    const cs = getComputedStyle(document.documentElement);
    const g = k => cs.getPropertyValue(k).trim();
    const bg = g('--bg') || '#ffffff';
    const [br, bgc, bb] = hexRgb(bg.startsWith('#') ? bg : '#ffffff');
    const dark = (0.299 * br + 0.587 * bgc + 0.114 * bb) < 128;
    return {
      dark,
      bg,
      subtle: g('--bg_code') || (dark ? '#232322' : '#f3f3f2'),
      fg: g('--fg') || (dark ? '#ebebea' : '#282828'),
      fg2: g('--fg2') || (dark ? '#c7c5c2' : '#504945'),
      fg3: g('--fg3') || (dark ? '#9e9b97' : '#6b6866'),
      fg4: g('--fg4') || (dark ? '#85827f' : '#85827f'),
      line: g('--line') || (dark ? '#30302e' : '#e6e5e3'),
      line2: g('--line-2') || (dark ? '#444340' : '#c8c7c4'),
      blue: g('--accent') || '#0155bf',
      azure: g('--brand-azure') || '#0387e7',
      good: g('--good') || '#087353',
      amber: g('--amber') || '#8a5700',
      gold: g('--brand-amber') || '#f7a224',
      red: g('--bad') || '#ad2111',
      purple: g('--purple') || '#8f3f71',
      sans: '"Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
      mono: '"IBM Plex Mono", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
    };
  }

  function rrect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.roundRect(x, y, Math.max(0, w), Math.max(0, h), r);
  }

  function haloText(ctx, text, x, y, fill, halo, align = 'center', font = null, baseline = 'middle') {
    ctx.save();
    if (font) ctx.font = font;
    ctx.textAlign = align;
    ctx.textBaseline = baseline;
    ctx.lineJoin = 'round';
    ctx.miterLimit = 2;
    ctx.lineWidth = 3.6;
    ctx.strokeStyle = halo;
    ctx.strokeText(text, x, y);
    ctx.fillStyle = fill;
    ctx.fillText(text, x, y);
    ctx.restore();
  }

  function drawHatchRect(ctx, x, y, w, h, strokeColor, fillColor, spacing = 11) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();
    if (fillColor) {
      ctx.fillStyle = fillColor;
      ctx.fillRect(x, y, w, h);
    }
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = 1;
    for (let d = -h; d < w + h; d += spacing) {
      ctx.beginPath();
      ctx.moveTo(x + d, y);
      ctx.lineTo(x + d - h, y + h);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawArrow(ctx, x, y, ang, size, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(ang);
    ctx.beginPath();
    ctx.moveTo(size, 0);
    ctx.lineTo(-size * 0.72, -size * 0.54);
    ctx.lineTo(-size * 0.42, 0);
    ctx.lineTo(-size * 0.72, size * 0.54);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
    ctx.restore();
  }

  function prepCanvas(canvas, W, H) {
    const dpr = Math.min(window.devicePixelRatio || 2, 2.5);
    const pw = Math.round(W * dpr);
    const ph = Math.round(H * dpr);
    if (canvas.width !== pw || canvas.height !== ph) {
      canvas.width = pw;
      canvas.height = ph;
    }
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return ctx;
  }

  function fmtInt(n) {
    if (n == null) return '—';
    if (n >= 1e6) return (n / 1e6).toFixed(n >= 1e8 ? 1 : 2) + 'M';
    if (n >= 1e4) return (n / 1e3).toFixed(1) + 'k';
    return Number(n).toLocaleString('en-US');
  }

  function fmtSci(x) {
    if (x == null || x === 0) return '0';
    if (Math.abs(x) < 1000 && Math.abs(x) >= 0.01) return Number(x.toPrecision(3)).toString();
    const e = Math.floor(Math.log10(Math.abs(x)));
    const m = x / Math.pow(10, e);
    return `${m.toFixed(2)}×10^${e}`;
  }

  // Exact IEEE-754 mantissa truncation via DataView (matches Python uint64 bit-masking)
  const _dvBuf = new ArrayBuffer(8);
  const _dv = new DataView(_dvBuf);
  function truncBits(val, keepBits) {
    if (keepBits >= 53 || val === 0 || !Number.isFinite(val)) return val;
    _dv.setFloat64(0, val, false);
    const hi = _dv.getUint32(0, false);
    const lo = _dv.getUint32(4, false);
    const exp = (hi >>> 20) & 0x7ff;
    if (exp === 0 || exp === 0x7ff) return val;
    const shift = 53 - keepBits;
    let u = (BigInt(hi) << 32n) | BigInt(lo);
    const half = 1n << BigInt(shift - 1);
    const mask = ~((1n << BigInt(shift)) - 1n);
    u = (u + half) & mask;
    _dv.setUint32(0, Number((u >> 32n) & 0xffffffffn), false);
    _dv.setUint32(4, Number(u & 0xffffffffn), false);
    return _dv.getFloat64(0, false);
  }

  // Exact IEEE-754 32-bit float bit inspector
  const _f32 = new Float32Array(1);
  const _u32 = new Uint32Array(_f32.buffer);
  function ieee32Info(val) {
    _f32[0] = val;
    const u = _u32[0];
    const sign = (u >>> 31) & 1;
    const expRaw = (u >>> 23) & 0xff;
    const exp = expRaw - 127;
    const mant = u & 0x7fffff;
    const bits = [];
    for (let i = 31; i >= 0; i--) bits.push((u >>> i) & 1);
    const ulp = expRaw === 0 ? Math.pow(2, -149) : Math.pow(2, exp - 23);
    return { f32: _f32[0], sign, expRaw, exp, mant, bits, ulp, overWall: Math.abs(val) >= 16777216 };
  }

  // -------------------------------------------------------------------------
  // Shared Lightweight 3D Phong Camera & Painter Engine
  // Right-handed world: +X right, +Y toward viewer, +Z up.
  // -------------------------------------------------------------------------
  const LIGHT = [-0.46, 0.54, 0.705]; // unit-ish directional sunlight (upper-left-front)
  const HALF_V = [-0.22, 0.34, 0.914]; // half-vector for specular glints

  function makeCam(yaw, pitch, cx, cy, scale, dist = 7.2) {
    const cyw = Math.cos(yaw), syw = Math.sin(yaw);
    const cph = Math.cos(pitch), sph = Math.sin(pitch);
    return {
      yaw, pitch, cx, cy, scale, dist, cyw, syw, cph, sph,
      eye: [syw * cph, cyw * cph, sph],
    };
  }

  function proj3D(x, y, z, cam) {
    const xr = x * cam.cyw - y * cam.syw;
    const yr = x * cam.syw + y * cam.cyw;
    const zp = z * cam.cph - yr * cam.sph;
    const yp = z * cam.sph + yr * cam.cph;
    const persp = cam.dist / Math.max(0.8, cam.dist - yp);
    return {
      sx: cam.cx + xr * cam.scale * persp,
      sy: cam.cy - zp * cam.scale * persp,
      depth: yp,
      persp,
    };
  }

  function pushBox3D(queue, x0, x1, y0, y1, z0, z1, rgb, cam, opts = {}) {
    const alpha = opts.alpha ?? 1;
    const dark = !!opts.dark;
    const strokeAlpha = opts.strokeAlpha ?? (dark ? 0.16 : 0.12);
    const strokeCol = opts.strokeCol || (dark ? '#000000' : '#ffffff');
    const lw = opts.lw ?? 0.65;
    const c = [
      proj3D(x0, y0, z0, cam), // 0
      proj3D(x1, y0, z0, cam), // 1
      proj3D(x1, y1, z0, cam), // 2
      proj3D(x0, y1, z0, cam), // 3
      proj3D(x0, y0, z1, cam), // 4
      proj3D(x1, y0, z1, cam), // 5
      proj3D(x1, y1, z1, cam), // 6
      proj3D(x0, y1, z1, cam), // 7
    ];
    const faces = [
      { idx: [4, 5, 6, 7], n: [0, 0, 1], bias: 0.002 },  // top
      { idx: [0, 3, 2, 1], n: [0, 0, -1], bias: -0.002 }, // bottom
      { idx: [3, 2, 6, 7], n: [0, 1, 0], bias: 0 },       // front (+y)
      { idx: [0, 1, 5, 4], n: [0, -1, 0], bias: 0 },      // back (-y)
      { idx: [1, 2, 6, 5], n: [1, 0, 0], bias: 0 },       // right (+x)
      { idx: [0, 4, 7, 3], n: [-1, 0, 0], bias: 0 },      // left (-x)
    ];
    const ex = cam.eye[0], ey = cam.eye[1], ez = cam.eye[2];
    for (let i = 0; i < faces.length; i++) {
      const f = faces[i];
      if (f.n[0] * ex + f.n[1] * ey + f.n[2] * ez <= -0.14) continue;
      const pts = [c[f.idx[0]], c[f.idx[1]], c[f.idx[2]], c[f.idx[3]]];
      const depth = (pts[0].depth + pts[1].depth + pts[2].depth + pts[3].depth) * 0.25 + f.bias + (opts.depthBias || 0);
      const ndl = clamp(f.n[0] * LIGHT[0] + f.n[1] * LIGHT[1] + f.n[2] * LIGHT[2], 0, 1);
      const spec = f.n[2] > 0.5 ? Math.pow(clamp(HALF_V[2], 0, 1), 16) * (opts.spec ?? 0.22) : 0;
      const fill = opts.topRgb && f.n[2] > 0.5
        ? shadeRgb(opts.topRgb, ndl, spec, dark, alpha)
        : shadeRgb(rgb, ndl, spec, dark, alpha);
      queue.push({
        pts,
        depth,
        fill,
        stroke: strokeAlpha > 0 ? rgba(strokeCol, strokeAlpha) : null,
        lw,
        tag: opts.tag || null,
      });
    }
  }

  function flushQuads(ctx, queue) {
    queue.sort((a, b) => a.depth - b.depth);
    for (let i = 0; i < queue.length; i++) {
      const q = queue[i];
      ctx.beginPath();
      ctx.moveTo(q.pts[0].sx, q.pts[0].sy);
      for (let k = 1; k < q.pts.length; k++) ctx.lineTo(q.pts[k].sx, q.pts[k].sy);
      ctx.closePath();
      ctx.fillStyle = q.fill;
      ctx.fill();
      if (q.stroke) {
        ctx.strokeStyle = q.stroke;
        ctx.lineWidth = q.lw || 0.65;
        ctx.stroke();
      }
    }
  }

  function drawPlinthShadow(ctx, x0, x1, y0, y1, z, cam, dark) {
    const pts = [
      proj3D(x0, y0, z, cam),
      proj3D(x1, y0, z, cam),
      proj3D(x1, y1, z, cam),
      proj3D(x0, y1, z, cam),
    ];
    ctx.beginPath();
    pts.forEach((p, i) => (i ? ctx.lineTo(p.sx, p.sy) : ctx.moveTo(p.sx, p.sy)));
    ctx.closePath();
    ctx.fillStyle = dark ? 'rgba(0,0,0,0.34)' : 'rgba(20,30,50,0.05)';
    ctx.fill();
  }

  function attachOrbit(canvas, size, state, onChange, opts = {}) {
    let dragging = false;
    let moved = false;
    let sx = 0, sy = 0, yaw0 = 0, pitch0 = 0;
    const minP = opts.minPitch ?? 0.2;
    const maxP = opts.maxPitch ?? 1.28;
    const toLocal = ev => {
      const r = canvas.getBoundingClientRect();
      const [WW, WH] = size();
      return { x: (ev.clientX - r.left) * (WW / r.width), y: (ev.clientY - r.top) * (WH / r.height) };
    };
    canvas.addEventListener('pointerdown', ev => {
      const pt = toLocal(ev);
      if (opts.canOrbit && !opts.canOrbit(pt.x, pt.y)) return;
      dragging = true;
      moved = false;
      sx = ev.clientX;
      sy = ev.clientY;
      yaw0 = state.yaw;
      pitch0 = state.pitch;
      try { canvas.setPointerCapture(ev.pointerId); } catch (_) {}
    });
    canvas.addEventListener('pointermove', ev => {
      if (!dragging) return;
      const dx = ev.clientX - sx;
      const dy = ev.clientY - sy;
      if (Math.hypot(dx, dy) > 3) moved = true;
      if (!moved) return;
      state.yaw = yaw0 + dx * 0.0085;
      state.pitch = clamp(pitch0 + dy * 0.0072, minP, maxP);
      onChange();
    });
    const end = ev => {
      if (!dragging) return;
      dragging = false;
      try { canvas.releasePointerCapture(ev.pointerId); } catch (_) {}
      if (!moved && opts.onClick) {
        const pt = toLocal(ev);
        opts.onClick(pt.x, pt.y);
      }
    };
    canvas.addEventListener('pointerup', end);
    // The browser took the gesture to scroll the page: undo the tilt it caused.
    canvas.addEventListener('pointercancel', () => {
      if (!dragging) return;
      dragging = false;
      if (!moved) return;
      state.yaw = yaw0;
      state.pitch = pitch0;
      onChange();
    });
  }

  function ptInPoly(x, y, pts) {
    let inside = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const xi = pts[i].sx, yi = pts[i].sy, xj = pts[j].sx, yj = pts[j].sy;
      if (((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / (yj - yi + 1e-9) + xi)) inside = !inside;
    }
    return inside;
  }

  function el(tag, cls, html) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    return e;
  }

  function mountShell(fig) {
    const cap = fig.querySelector('figcaption');
    const shell = el('div', 'lt-shell');
    if (cap) fig.insertBefore(shell, cap);
    else fig.appendChild(shell);
    return shell;
  }

  function showTip(tip, stage, x, y, html) {
    tip.innerHTML = html;
    tip.classList.add('show');
    const sw = stage.clientWidth || 860;
    const sh = stage.clientHeight || 400;
    const tw = tip.offsetWidth || 210;
    const th = tip.offsetHeight || 82;
    let lx = x + 14;
    if (lx + tw > sw - 10) lx = x - tw - 14;
    let ly = y - th / 2;
    ly = clamp(ly, 8, Math.max(8, sh - th - 8));
    tip.style.left = `${clamp(lx, 8, Math.max(8, sw - tw - 8))}px`;
    tip.style.top = `${ly}px`;
  }
  function hideTip(tip) { tip.classList.remove('show'); }

  // Shared ambient animation registry (pauses cleanly when scrolled off-screen!)
  const controllers = new Map();
  const redrawFns = [];
  const ambientTickers = [];
  const visibleMap = new WeakMap();
  const io = 'IntersectionObserver' in window
    ? new IntersectionObserver(entries => {
        entries.forEach(e => visibleMap.set(e.target, e.isIntersecting));
        startAmbient();
      }, { rootMargin: '120px' })
    : null;

  let ambientTime = 0;
  let lastAmbientTs = 0;
  let ambientRunning = false;
  const isVisible = node => !io || visibleMap.get(node) === true;
  function startAmbient() {
    if (ambientRunning || !ambientTickers.some(item => isVisible(item.el))) return;
    ambientRunning = true;
    lastAmbientTs = 0;
    requestAnimationFrame(ambientLoop);
  }
  function ambientLoop(ts) {
    if (!ambientTickers.some(item => isVisible(item.el))) {
      ambientRunning = false;
      return;
    }
    if (!lastAmbientTs) lastAmbientTs = ts;
    const dt = Math.min(0.05, (ts - lastAmbientTs) / 1000);
    lastAmbientTs = ts;
    ambientTime += dt;
    // With reduced motion, only an animation the reader started may run.
    const calm = reducedMotion();
    for (let i = 0; i < ambientTickers.length; i++) {
      const item = ambientTickers[i];
      if (isVisible(item.el) && (!calm || (item.playing && item.playing()))) item.fn(ambientTime, dt);
    }
    requestAnimationFrame(ambientLoop);
  }

  // =========================================================================
  // FIGURE 1 (#lt-how): 3D Looped Transformer Machine & 3D Voxel Maze
  // =========================================================================
  // The repository calls its 19k-parameter solver just “maze”; the post uses the longer name.
  const fullName = n => n === 'maze' ? 'maze_core_19k' : n;

  function mountFig1(fig, D) {
    const shell = mountShell(fig);
    const anat = D.parity_anatomy;
    const wf = D.maze.wavefront;

    const state = {
      mode: 'parity',      // 'parity' | 'maze'
      arch: 'looped',      // 'looped' | 'stacked'
      morph: 0,            // 0 = looped 1×6, 1 = stacked 6 distinct blocks
      bits: [1, 0, 1, 1, 0, 1],
      t: 3,                // start mid-wave so the 3D machine looks alive on first glance!
      playing: false,
      yaw: -0.52,
      pitch: 0.46,
      mazeYaw: -0.62,
      mazePitch: 0.68,
      hoverCell: null,
      selectedCell: (() => {
        const lastG = wf.frames[wf.frames.length - 1].grid;
        const oi = lastG.indexOf('o');
        return oi >= 0 ? { r: Math.floor(oi / wf.side), c: oi % wf.side } : { r: 10, c: 5 };
      })(),
      cellQuads: [],
    };

    function runParityStates(bits) {
      const n = bits.length + 1;
      const M = anat.matrices;
      let h = [];
      for (let i = 0; i < n; i++) {
        const b = i === 0 ? 0 : bits[i - 1];
        h.push([1, b, 0, 0, i, i * i]);
      }
      const states = [{ t: 0, h: h.map(r => r.slice()), attn: null, afterAttn: null }];
      for (let step = 1; step <= bits.length; step++) {
        const Q = h.map(r => [r[0] * M.Wq[0][0] + r[4] * M.Wq[4][0], r[0] * M.Wq[0][1]]);
        const K = h.map(r => [r[4], r[5]]);
        const V = h.map(r => r[2]);
        const invS2 = 1 / Math.SQRT2;
        const attn = [];
        const hMid = h.map(r => r.slice());
        for (let i = 0; i < n; i++) {
          const scores = [];
          let mx = -Infinity;
          for (let j = 0; j <= i; j++) {
            const sc = (Q[i][0] * K[j][0] + Q[i][1] * K[j][1]) * invS2;
            scores.push(sc);
            if (sc > mx) mx = sc;
          }
          let sum = 0;
          const ex = scores.map(sc => { const v = Math.exp(sc - mx); sum += v; return v; });
          const w = ex.map(v => v / sum);
          attn.push(w);
          let val = 0;
          for (let j = 0; j <= i; j++) val += w[j] * V[j];
          hMid[i][3] += val;
        }
        const hNext = hMid.map(r => {
          const out = r.slice();
          const u = [];
          for (let k = 0; k < 8; k++) {
            let z = M.b1[k];
            for (let c = 0; c < 6; c++) z += r[c] * M.W1[c][k];
            u.push(z > 0 ? z : 0);
          }
          for (let c = 0; c < 6; c++) {
            let add = M.b2[c];
            for (let k = 0; k < 8; k++) add += u[k] * M.W2[k][c];
            out[c] += add;
          }
          return out;
        });
        h = hNext;
        states.push({ t: step, h: h.map(r => r.slice()), attn, afterAttn: hMid.map(r => r.slice()) });
      }
      return states;
    }

    let parityTrace = runParityStates(state.bits);

    // Controls Bar
    const bar = el('div', 'lt-bar');
    const gL = el('div', 'lt-bar-group');
    const pills = el('div', 'lt-pills');
    const btnPar = el('button', '', '1. 3D Looped Machine (Parity · 33w)');
    const btnMaz = el('button', '', '2. 3D Voxel Maze (4 Heads)');
    pills.append(btnPar, btnMaz);

    const archPills = el('div', 'lt-pills');
    const bLoop = el('button', '', 'Looped (1×6)');
    const bStack = el('button', '', 'Standard (6×)');
    archPills.append(bLoop, bStack);

    const btnPlay = el('button', 'lt-btn primary', '▶ Play');
    const btnStep = el('button', 'lt-btn', '+1 loop');
    gL.append(pills, archPills, btnPlay, btnStep);
    const statusEl = el('div', 'lt-status');
    bar.append(gL, statusEl);

    const legendEl = el('div', 'lt-legend');
    const bitsBar = el('div', 'lt-bits-bar');

    const rebuildBitsBar = () => {
      bitsBar.hidden = state.mode !== 'parity';
      bitsBar.innerHTML = '';
      bitsBar.append(el('span', '', 'Input bits:'));
      state.bits.forEach((b, idx) => {
        const chip = el('button', 'lt-bit-chip' + (b ? ' one' : ''), String(b));
        chip.title = `Flip bit ${idx + 1}`;
        chip.onclick = () => {
          state.bits[idx] = b ? 0 : 1;
          parityTrace = runParityStates(state.bits);
          rebuildBitsBar();
          draw();
        };
        bitsBar.append(chip);
      });
      const truth = state.bits.reduce((a, b) => a ^ b, 0);
      bitsBar.append(el('span', '', `&nbsp;·&nbsp;True XOR = <b style="color:var(--fg)">${truth}</b>`));
      bitsBar.append(el('span', 'lt-bits-hint', `Drag 3D block to orbit · ${CLICK.toLowerCase()} bits to flip`));
    };

    const stage = el('div', 'lt-stage');
    const canvas = el('canvas', 'lt-canvas orbitable');
    stage.append(canvas);

    const foot = el('div', 'lt-foot');
    const metricsEl = el('div', 'lt-metrics');
    const voiceEl = el('p', 'lt-voice');
    const scrubRow = el('div', 'lt-scrub-row');
    const scrubName = el('span', 'lt-scrub-name', 'Loop clock');
    const range = el('input', 'lt-range');
    range.type = 'range';
    range.min = '0';
    range.max = '6';
    range.step = '1';
    range.value = '3';
    const scrubLbl = el('span', 'lt-scrub-lbl', 'loop 3 / 6');
    scrubRow.append(scrubName, range, scrubLbl);
    foot.append(metricsEl, voiceEl, scrubRow);

    shell.append(bar, legendEl, bitsBar, stage, foot);

    announceControls(fig, shell, statusEl);
    range.setAttribute('aria-label', 'Loop clock');

    const PATH = wf.frames[wf.frames.length - 1].o_count;
    const DIST = wf.dist_from_g[wf.input.indexOf('S')];
    const LAST = wf.first_exact_loop;

    let WW = 880, WH = 528, SH = 528;
    const lay = watchNarrow(stage, () => draw());
    const inScene = (x, y) => (lay.nar ? y < SH : x < 525);

    function getMazeFrame(tVal) {
      const frames = wf.frames;
      let best = frames[0];
      for (let i = 0; i < frames.length; i++) {
        if (frames[i].loop <= tVal) best = frames[i];
      }
      return best;
    }

    function draw3DParity(ctx, T) {
      const N = state.bits.length;
      const tFloat = clamp(state.t, 0, N);
      const stepIdx = Math.min(N, Math.floor(tFloat + 1e-6));
      const frac = tFloat - Math.floor(tFloat);
      const isAttnPhase = state.playing ? frac < 0.5 : false;
      const curState = parityTrace[stepIdx];
      const nextState = parityTrace[Math.min(N, stepIdx + 1)];
      const hDisp = (state.playing && frac > 0.15 && frac < 0.6 && stepIdx < N && nextState.afterAttn)
        ? nextState.afterAttn
        : curState.h;

      const m = smoothstep(0, 1, state.morph);
      const cam = lay.nar ? makeCam(state.yaw, state.pitch, 172, 178, 84, 7.8) : makeCam(state.yaw, state.pitch, 266, 274, 116, 7.8);

      // Subtle viewport label
      ctx.textAlign = 'left';
      ctx.font = `600 10.5px ${T.mono}`;
      ctx.fillStyle = T.fg3;
      ctx.fillText(
        (lay.nar ? '' : m < 0.5 ? '3D LOOPED TRANSFORMER · ' : 'STANDARD TRANSFORMER · ')
          + (m < 0.5 ? '1 SHARED BLOCK REUSED 6× (33 NONZERO)' : '6 DISTINCT STACKED BLOCKS (6× WEIGHTS)'),
        16, 22
      );

      // Floating shadow plinth
      drawPlinthShadow(ctx, -1.65, 1.65, -1.35, 1.35, -1.08, cam, T.dark);

      const queue = [];
      const blueRgb = hexRgb(T.blue);
      const azureRgb = hexRgb(T.azure);
      const goodRgb = hexRgb(T.good);
      const amberRgb = hexRgb(T.amber);
      const redRgb = hexRgb(T.red);
      const slateRgb = T.dark ? [64, 68, 76] : [206, 212, 222];
      const slabBgRgb = T.dark ? [44, 52, 66] : [224, 234, 248];
      const mlpRgb = T.dark ? [42, 62, 56] : [214, 238, 229];

      // 1. Base 7x6 Residual Tensor Board (z = -0.98 .. -0.84)
      const nTok = N + 1, nCh = 6;
      const xMin = -1.38, xMax = 1.38, yMin = -0.96, yMax = 0.96;
      const dx = (xMax - xMin) / nTok, dy = (yMax - yMin) / nCh;
      pushBox3D(queue, xMin - 0.08, xMax + 0.08, yMin - 0.08, yMax + 0.08, -1.02, -0.90, slateRgb, cam, { dark: T.dark, strokeAlpha: 0.14 });

      // Extruded live register tiles on the residual tensor board!
      const activeTok = Math.min(N, Math.max(1, stepIdx));
      for (let i = 0; i < nTok; i++) {
        for (let c = 0; c < nCh; c++) {
          const val = hDisp[i][c];
          const gx0 = xMin + i * dx + 0.03;
          const gx1 = gx0 + dx - 0.06;
          const gy0 = yMin + c * dy + 0.03;
          const gy1 = gy0 + dy - 0.06;
          let col = slateRgb;
          let hgt = 0.045;
          if (c === 1 && val > 0.5) { col = blueRgb; hgt = 0.14; }
          else if (c === 2 && val > 0.5) { col = goodRgb; hgt = 0.22; }
          else if (c === 3 && val > 0.1) { col = amberRgb; hgt = 0.19; }
          else if (c === 5) { col = mixRgb(amberRgb, redRgb, clamp(val / 36, 0, 1)); hgt = 0.05 + clamp(val / 36, 0, 1) * 0.24; }
          else if (c === 4) { col = mixRgb(slateRgb, azureRgb, clamp(val / 6, 0, 1) * 0.55); hgt = 0.05 + (val / 6) * 0.08; }
          const isFront = i === activeTok && (c === 1 || c === 2 || c === 3);
          pushBox3D(queue, gx0, gx1, gy0, gy1, -0.90, -0.90 + hgt, col, cam, {
            dark: T.dark,
            spec: isFront ? 0.45 : 0.18,
            strokeAlpha: isFront ? 0.42 : 0.14,
          });
        }
      }

      // 2. Transformer Block(s) — smoothly morph between 1 sculpted Shared Block (m=0) and 6 Stacked Blocks (m=1)!
      if (m < 0.99) {
        const aBlock = 1 - m;
        // Attention Head Slab (z = -0.18 .. 0.10)
        pushBox3D(queue, -1.32, 1.32, -0.92, 0.92, -0.18 - m * 0.15, 0.10 - m * 0.15,
          mixRgb(slabBgRgb, blueRgb, isAttnPhase ? 0.46 : 0.28), cam, {
            dark: T.dark, alpha: 0.78 * aBlock, strokeCol: T.blue, strokeAlpha: 0.42 * aBlock, spec: 0.34,
          });
        // 8-ReLU MLP Slab (z = 0.44 .. 0.74)
        pushBox3D(queue, -1.32, 1.32, -0.92, 0.92, 0.44 - m * 0.12, 0.74 - m * 0.12,
          mixRgb(mlpRgb, goodRgb, !isAttnPhase && stepIdx > 0 ? 0.36 : 0.18), cam, {
            dark: T.dark, alpha: 0.84 * aBlock, strokeCol: T.good, strokeAlpha: 0.4 * aBlock, spec: 0.3,
          });
        // 8 glowing ReLU logic gate bars atop the MLP slab!
        for (let k = 0; k < 8; k++) {
          const kx0 = -1.16 + k * 0.295;
          const activeGate = k < 4 && stepIdx > 0;
          const gh = activeGate ? 0.15 : 0.06;
          pushBox3D(queue, kx0, kx0 + 0.19, -0.25, 0.25, 0.74 - m * 0.12, 0.74 - m * 0.12 + gh,
            activeGate ? goodRgb : slateRgb, cam, { dark: T.dark, alpha: 0.92 * aBlock, spec: 0.38 });
        }
      }

      if (m > 0.01) {
        // 6 distinct stacked blocks with different colors/weights W1..W6
        const palette = [blueRgb, azureRgb, goodRgb, amberRgb, hexRgb(T.purple), redRgb];
        for (let l = 0; l < 6; l++) {
          const zTarget = -0.45 + l * 0.31;
          const zBot = lerp(l < 3 ? -0.16 : 0.46, zTarget, m);
          const col = mixRgb(slabBgRgb, palette[l], 0.42);
          pushBox3D(queue, -1.24, 1.24, -0.82, 0.82, zBot, zBot + 0.18, col, cam, {
            dark: T.dark, alpha: 0.88 * m, strokeAlpha: 0.26 * m, spec: 0.28,
          });
        }
      }

      flushQuads(ctx, queue);

      // 3. Glowing 3D Attention Parabolic Arcs (i-1 -> i) inside the Shared Block!
      if (m < 0.7) {
        const aArc = 1 - m / 0.7;
        for (let i = 1; i < nTok; i++) {
          const xPrev = xMin + (i - 0.5) * dx;
          const xCur = xMin + (i + 0.5) * dx;
          const yAtt = yMin + 2.5 * dy; // from c2 (parity) to c3 (inbox)
          const isHot = i === activeTok;
          ctx.beginPath();
          const pts = [];
          for (let s = 0; s <= 16; s++) {
            const u = s / 16;
            const px = lerp(xPrev, xCur, u);
            const py = lerp(yAtt, yMin + 3.5 * dy, u);
            const pz = -0.68 + Math.sin(u * Math.PI) * (isHot ? 0.62 : 0.34);
            const p = proj3D(px, py, pz, cam);
            pts.push(p);
            s ? ctx.lineTo(p.sx, p.sy) : ctx.moveTo(p.sx, p.sy);
          }
          ctx.strokeStyle = isHot ? rgba(T.azure, 0.92 * aArc) : rgba(T.blue, 0.28 * aArc);
          ctx.lineWidth = isHot ? 2.6 : 1.15;
          ctx.stroke();

          if (isHot && !reducedMotion()) {
            const u = (ambientTime * 0.95) % 1;
            const k = clamp(Math.floor(u * 16), 0, 15);
            const px = lerp(pts[k].sx, pts[k + 1].sx, u * 16 - k);
            const py = lerp(pts[k].sy, pts[k + 1].sy, u * 16 - k);
            ctx.beginPath(); ctx.arc(px, py, 6, 0, Math.PI * 2);
            ctx.fillStyle = rgba(T.azure, 0.28 * aArc); ctx.fill();
            ctx.beginPath(); ctx.arc(px, py, 3, 0, Math.PI * 2);
            ctx.fillStyle = T.azure; ctx.fill();
          }
        }
      }

      // 4. Iconic 3D Glowing Feedback Conduit (loops out top of MLP around the right side back into Residual!)
      if (m < 0.85) {
        const aLoop = 1 - m / 0.85;
        const loopPts = [];
        const steps = 44;
        for (let k = 0; k <= steps; k++) {
          const u = k / steps;
          let x, y, z;
          if (u < 0.25) {
            const v = u / 0.25;
            x = lerp(0.55, 1.78, smoothstep(0, 1, v));
            y = lerp(0.0, 0.38, v);
            z = lerp(0.82, 0.96, Math.sin(v * Math.PI * 0.5));
          } else if (u < 0.75) {
            const v = (u - 0.25) / 0.5;
            const ang = lerp(Math.PI * 0.42, -Math.PI * 0.42, v);
            x = 1.62 + Math.cos(ang) * 0.44;
            y = 0.38;
            z = Math.sin(ang) * 0.98 - 0.04;
          } else {
            const v = (u - 0.75) / 0.25;
            x = lerp(1.78, 1.38, smoothstep(0, 1, v));
            y = lerp(0.38, 0.15, v);
            z = lerp(-0.95, -0.88, v);
          }
          loopPts.push(proj3D(x, y, z, cam));
        }

        // Glow under-stroke + crisp white casing + bright azure core
        ctx.save();
        ctx.beginPath();
        loopPts.forEach((p, i) => (i ? ctx.lineTo(p.sx, p.sy) : ctx.moveTo(p.sx, p.sy)));
        ctx.strokeStyle = rgba(T.blue, 0.18 * aLoop);
        ctx.lineWidth = 10;
        ctx.lineCap = 'round';
        ctx.stroke();

        ctx.strokeStyle = rgba(T.bg, 0.9 * aLoop);
        ctx.lineWidth = 5.2;
        ctx.stroke();

        ctx.strokeStyle = rgba(T.blue, 0.92 * aLoop);
        ctx.lineWidth = 2.8;
        ctx.stroke();

        // Arrowhead entering the residual tensor base
        const pEnd = loopPts[loopPts.length - 1];
        const pPrev = loopPts[loopPts.length - 3];
        drawArrow(ctx, pEnd.sx, pEnd.sy, Math.atan2(pEnd.sy - pPrev.sy, pEnd.sx - pPrev.sx), 8, rgba(T.blue, aLoop));

        // 3 Streaming Glowing Photons continuously orbiting the feedback loop!
        for (let pk = 0; pk < 3; pk++) {
          const u = (((ambientTime * (state.playing ? 0.65 : 0.28) + pk / 3) % 1) + 1) % 1;
          const idx = clamp(Math.floor(u * steps), 0, steps - 1);
          const f = u * steps - idx;
          const px = lerp(loopPts[idx].sx, loopPts[idx + 1].sx, f);
          const py = lerp(loopPts[idx].sy, loopPts[idx + 1].sy, f);
          ctx.beginPath(); ctx.arc(px, py, 7.5, 0, Math.PI * 2);
          ctx.fillStyle = rgba(T.azure, 0.26 * aLoop); ctx.fill();
          ctx.beginPath(); ctx.arc(px, py, 3.4, 0, Math.PI * 2);
          ctx.fillStyle = '#ffffff'; ctx.fill();
          ctx.strokeStyle = T.blue; ctx.lineWidth = 1.6; ctx.stroke();
        }
        ctx.restore();

        // Floating pill badge on the feedback arc
        const midP = loopPts[22];
        const pillTxt = `↺ loop ${stepIdx} / ${N}`;
        ctx.font = `600 10.5px ${T.mono}`;
        const pw = ctx.measureText(pillTxt).width + 16;
        rrect(ctx, midP.sx - pw * 0.5, midP.sy - 11, pw, 22, 11);
        ctx.fillStyle = rgba(T.bg, 0.95 * aLoop); ctx.fill();
        ctx.strokeStyle = rgba(T.blue, 0.65 * aLoop); ctx.lineWidth = 1.3; ctx.stroke();
        ctx.fillStyle = rgba(T.blue, aLoop); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(pillTxt, midP.sx, midP.sy);
      }

      // 5. Crisp 3D haloText landmarks (clamped cleanly inside left 3D viewport!)
      const pBaseL = proj3D(-0.15, 1.12, -0.96, cam);
      haloText(ctx, 'Residual Stream h (7×6)', clamp(pBaseL.sx, 95, 420), Math.min(SH - 14, pBaseL.sy + 14), T.fg2, T.bg, 'center', `600 10.5px ${T.sans}`);
      if (m < 0.5) {
        const pAttn = proj3D(-1.32, 0.32, -0.02, cam);
        const pMlp = proj3D(-1.32, 0.15, 0.62, cam);
        // Clean architectural left-aligned callouts with tiny horizontal leader tick
        const drawCallout = (px, py, txt, col) => {
          const lx = Math.max(16, Math.min(px - 10, 120));
          ctx.beginPath(); ctx.moveTo(lx + 4, py); ctx.lineTo(px, py);
          ctx.strokeStyle = rgba(col, 0.45); ctx.lineWidth = 1.1; ctx.stroke();
          haloText(ctx, txt, 16, py - 9, col, T.bg, 'left', `700 10px ${T.sans}`);
        };
        drawCallout(pAttn.sx, pAttn.sy, '1-Head Attention', T.blue);
        drawCallout(pMlp.sx, pMlp.sy, '8-ReLU XOR MLP', T.good);
      } else {
        const pTop = proj3D(0, 0, 1.38, cam);
        haloText(ctx, '6 distinct weight sets W₁…W₆ (no loop)', clamp(pTop.sx, 140, lay.nar ? 232 : 390), Math.max(44, pTop.sy - 12), T.fg, T.bg, 'center', `600 11px ${T.sans}`);
      }

      // -----------------------------------------------------------------------
      // Right Inspector Panel (x = 532..864): Live Register Matrix + Step + Softmax
      // -----------------------------------------------------------------------
      const rx = 532, rw = 332;
      ctx.save();
      if (lay.nar) ctx.translate(-512, SH - 8);
      // Card 1: Compact Live 7×6 Register Table (y = 16..244)
      rrect(ctx, rx, 16, rw, 226, 11);
      ctx.fillStyle = rgba(T.subtle, 0.45); ctx.fill();
      ctx.strokeStyle = T.line; ctx.lineWidth = 1; ctx.stroke();

      ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
      ctx.font = `600 10.5px ${T.mono}`; ctx.fillStyle = T.fg3;
      ctx.fillText(`LIVE REGISTERS h⁽${stepIdx}⁾  (7 TOKENS × 6 CH)`, rx + 13, 35);

      const colNames = ['c0', 'c1:b', 'c2:P', 'c3:in', 'c4:i', 'c5:i²'];
      const colX0 = rx + 54, colW = 44.5;
      colNames.forEach((cn, c) => {
        ctx.font = `600 9.5px ${T.mono}`;
        ctx.fillStyle = c === 2 ? T.good : (c === 3 ? T.amber : (c === 5 ? T.red : T.fg4));
        ctx.textAlign = 'center';
        ctx.fillText(cn, colX0 + (c + 0.5) * colW, 53);
      });

      for (let i = 0; i < nTok; i++) {
        const ry = 60 + i * 24.5;
        const isFront = i === activeTok && stepIdx > 0;
        if (isFront) {
          rrect(ctx, rx + 8, ry - 1, rw - 16, 22, 6);
          ctx.fillStyle = rgba(T.blue, 0.09); ctx.fill();
          ctx.strokeStyle = rgba(T.blue, 0.35); ctx.lineWidth = 1; ctx.stroke();
        }
        ctx.textAlign = 'left';
        ctx.font = `600 10px ${T.mono}`;
        ctx.fillStyle = isFront ? T.blue : T.fg3;
        ctx.fillText(i === 0 ? 'BOS' : `b${i}=${state.bits[i - 1]}`, rx + 13, ry + 13.5);

        for (let c = 0; c < nCh; c++) {
          const v = hDisp[i][c];
          const cxp = colX0 + c * colW;
          let bg = 'transparent', fg = T.fg3;
          if (c === 1 && v > 0.5) { bg = rgba(T.blue, 0.14); fg = T.blue; }
          else if (c === 2 && v > 0.5) { bg = rgba(T.good, 0.2); fg = T.good; }
          else if (c === 3 && v > 0.1) { bg = rgba(T.amber, 0.22); fg = T.amber; }
          else if (c === 5 && v >= 16) { bg = rgba(T.red, 0.13); fg = T.red; }
          if (bg !== 'transparent') {
            rrect(ctx, cxp + 3, ry + 1.5, colW - 6, 17, 4);
            ctx.fillStyle = bg; ctx.fill();
          }
          ctx.textAlign = 'center';
          ctx.font = `${(c === 2 || c === 3) ? 700 : 500} 10px ${T.mono}`;
          ctx.fillStyle = fg;
          ctx.fillText(Math.abs(v - Math.round(v)) < 0.02 ? String(Math.round(v)) : v.toFixed(1), cxp + colW * 0.5, ry + 13.5);
        }
      }

      // Card 2: Exact 2-Step Clock Cycle (y = 256..374)
      rrect(ctx, rx, 256, rw, 118, 11);
      ctx.fillStyle = T.bg; ctx.fill();
      ctx.strokeStyle = T.line; ctx.lineWidth = 1; ctx.stroke();

      ctx.textAlign = 'left';
      ctx.font = `600 10.5px ${T.mono}`; ctx.fillStyle = T.fg3;
      ctx.fillText('ONE CLOCK CYCLE = TWO SUB-STEPS', rx + 13, 276);

      const s1Active = state.playing && isAttnPhase;
      const s2Active = state.playing && !isAttnPhase;
      const drawSub = (y, num, title, desc, col, hot) => {
        rrect(ctx, rx + 11, y, rw - 22, 37, 7);
        ctx.fillStyle = hot ? rgba(col, 0.12) : rgba(T.subtle, 0.5); ctx.fill();
        ctx.strokeStyle = hot ? col : T.line; ctx.lineWidth = hot ? 1.4 : 0.9; ctx.stroke();
        ctx.font = `700 10.5px ${T.mono}`; ctx.fillStyle = col;
        ctx.fillText(num, rx + 20, y + 15);
        ctx.font = `600 11px ${T.sans}`; ctx.fillStyle = T.fg;
        ctx.fillText(title, rx + 39, y + 15);
        ctx.font = `400 10px ${T.mono}`; ctx.fillStyle = T.fg3;
        ctx.fillText(desc, rx + 39, y + 30);
      };
      drawSub(286, '1.', 'Attend left neighbor (i−1)', 'score = −50(j − (i−1))²  →  c3 ← c2[i−1]', T.blue, s1Active);
      drawSub(329, '2.', '8-ReLU local XOR update', 'c2 ← c1 ⊕ c3   (and clear inbox c3)', T.good, s2Active);

      // Card 3: Softmax Readout at final token b6 (y = 388..512)
      rrect(ctx, rx, 388, rw, 124, 11);
      ctx.fillStyle = T.bg; ctx.fill();
      ctx.strokeStyle = T.line; ctx.lineWidth = 1; ctx.stroke();

      const lastH = curState.h[N];
      const z0 = anat.matrices.b_out[0] + lastH[2] * anat.matrices.W_out[2][0];
      const z1 = anat.matrices.b_out[1] + lastH[2] * anat.matrices.W_out[2][1];
      const em = Math.max(z0, z1);
      const e0 = Math.exp(z0 - em), e1 = Math.exp(z1 - em);
      const p0 = e0 / (e0 + e1), p1 = e1 / (e0 + e1);
      const truth = state.bits.reduce((a, b) => a ^ b, 0);
      const pred = p1 > p0 ? 1 : 0;
      const done = stepIdx >= N;

      ctx.textAlign = 'left';
      ctx.font = `600 10.5px ${T.mono}`; ctx.fillStyle = T.fg3;
      ctx.fillText(`FINAL TOKEN b${N} READOUT`, rx + 13, 408);
      ctx.textAlign = 'right';
      ctx.font = `700 10.5px ${T.mono}`;
      ctx.fillStyle = done ? (pred === truth ? T.good : T.red) : T.blue;
      ctx.fillText(done ? (pred === truth ? `EXACT ✓ (XOR = ${truth})` : 'MISMATCH') : `WAVE AT b${stepIdx} / b${N}`, rx + rw - 13, 408);

      const drawProb = (y, lbl, prob, isWin) => {
        ctx.textAlign = 'left';
        ctx.font = `600 11px ${T.mono}`; ctx.fillStyle = isWin ? T.fg : T.fg3;
        ctx.fillText(lbl, rx + 13, y + 12);
        const bx = rx + 92, bw = 172;
        rrect(ctx, bx, y + 2, bw, 13, 6);
        ctx.fillStyle = T.subtle; ctx.fill();
        rrect(ctx, bx, y + 2, Math.max(6, bw * prob), 13, 6);
        ctx.fillStyle = isWin ? (done ? T.good : T.blue) : T.line2; ctx.fill();
        ctx.textAlign = 'right';
        ctx.font = `600 11px ${T.mono}`; ctx.fillStyle = isWin ? T.fg : T.fg3;
        ctx.fillText(`${(prob * 100).toFixed(1)}%`, rx + rw - 13, y + 12);
      };
      drawProb(426, 'Parity = 0', p0, p0 >= p1);
      drawProb(454, 'Parity = 1', p1, p1 > p0);

      ctx.textAlign = 'left';
      ctx.font = `400 10.5px ${T.sans}`; ctx.fillStyle = T.fg4;
      ctx.fillText(m < 0.5 ? 'Same 33 weights run every loop — zero new parameters.' : 'Standard depth needs 6 separate weight blocks (198w).', rx + 13, 496);
      ctx.restore();

      // Legend, status, metrics, voiceover
      legendEl.innerHTML = `
        <span class="blue"><i></i>Attention head (i−1 → i)</span>
        <span class="good"><i></i>Running parity c2 &amp; 8-ReLU MLP</span>
        <span class="amber"><i></i>Inbox c3</span>
        <span class="bad"><i></i>High-voltage rail c5 (i²)</span>
        <span style="margin-left:auto;color:var(--fg4)">Drag 3D scene to orbit</span>
      `;
      statusEl.innerHTML = m > 0.5
        ? `<span class="amber">Standard 6× stack</span> · 198w`
        : `Loop <b>${stepIdx}/${N}</b> · <span class="${done ? 'good' : 'blue'}">${done ? 'CONVERGED ✓' : 'WAVE PROPAGATING'}</span>`;
      scrubLbl.textContent = `loop ${stepIdx} / ${N}`;
      range.setAttribute('aria-valuetext', scrubLbl.textContent);
      nameCanvas(canvas, m > 0.5
        ? 'Standard transformer drawn as six stacked blocks, each with its own weights.'
        : 'Looped transformer drawn as one block whose output feeds back into its input, beside a table of the seven tokens and their six registers.');
      metricsEl.innerHTML = `
        <span>Active weights <b>${m > 0.5 ? '198 (6×)' : '33 (1×)'}</b></span>
        <span class="blue">Wave front <b>token b${stepIdx}</b></span>
        <span class="good">b${N} parity c2 <b>${Math.round(lastH[2])}</b></span>
        <span>True XOR <b>${truth}</b></span>
      `;
      voiceEl.innerHTML = m > 0.5
        ? `<b>Standard transformer (6 stacked blocks):</b> Running 6 sequential XOR steps requires 6 distinct weight matrices (<code>W₁…W₆</code>). Toggle back to <b>Looped (1×6)</b> to collapse all 6 layers into a single feedback loop.`
        : stepIdx === 0
          ? `<b>Loop 0 (embedded):</b> Input bits sit in <code>c1</code> and squared positions <code>i²</code> sit in <code>c5</code>. Press <b>▶ Play</b> or drag the slider to watch one shared block walk running parity across all 6 tokens.`
          : done
            ? `<b>Loop ${N} (converged):</b> Running parity reached <code>b${N}</code> with exact answer <b>${truth}</b>. ${CLICK} any input bit chip above to change the string and watch the 3D machine recompute live.`
            : `<b>Loop ${stepIdx} of ${N}:</b> The attention arc pulls <code>c2</code> from token <code>b${stepIdx - 1}</code> into inbox <code>c3</code>, then 8 ReLUs compute <code>c1 ⊕ c3</code> and pass the tensor back through the feedback conduit.`;
    }

    function draw3DMaze(ctx, T) {
      const tVal = Math.round(clamp(state.t, 0, LAST));
      const frame = getMazeFrame(tVal);
      const side = wf.side;
      const distMap = wf.dist_from_g;
      const grid = frame.grid;

      const cam = lay.nar ? makeCam(state.mazeYaw, state.mazePitch, 186, 176, 78, 8.4) : makeCam(state.mazeYaw, state.mazePitch, 262, 274, 112, 8.4);
      ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
      ctx.font = `600 10.5px ${T.mono}`; ctx.fillStyle = T.fg3;
      ctx.fillText(lay.nar ? 'maze_core_19k (922 NONZERO · 4 HEADS)' : '3D VOXEL MAZE · maze_core_19k (922 NONZERO · 4 COMPASS HEADS)', 16, 22);

      // Floating shadow plinth & floor slab
      const half = 1.48;
      const step = (half * 2) / side;
      drawPlinthShadow(ctx, -half - 0.08, half + 0.08, -half - 0.08, half + 0.08, -0.18, cam, T.dark);

      // Floor board (3D slab)
      const boardQ = [];
      pushBox3D(boardQ, -half - 0.05, half + 0.05, -half - 0.05, half + 0.05, -0.10, 0.0,
        T.dark ? [34, 35, 38] : [238, 239, 242], cam, { dark: T.dark, strokeAlpha: 0.18, strokeCol: T.line2 });
      flushQuads(ctx, boardQ);

      // Exact O(N) back-to-front painter traversal on the 30×30 grid!
      const rStart = cam.cyw >= 0 ? 0 : side - 1;
      const rEnd = cam.cyw >= 0 ? side : -1;
      const rStep = cam.cyw >= 0 ? 1 : -1;
      const cStart = cam.syw >= 0 ? 0 : side - 1;
      const cEnd = cam.syw >= 0 ? side : -1;
      const cStep = cam.syw >= 0 ? 1 : -1;

      const wallRgb = T.dark ? [84, 86, 92] : [64, 68, 76];
      const wallTopRgb = T.dark ? [108, 110, 118] : [86, 91, 102];
      const blueRgb = hexRgb(T.blue);
      const azureRgb = hexRgb(T.azure);
      const goldRgb = hexRgb(T.gold);
      const goodRgb = hexRgb(T.good);
      const redRgb = hexRgb(T.red);

      // Pre-compute face lightings for top + visible X side + visible Y side (blazing fast!)
      const xFaceSign = cam.eye[0] >= 0 ? 1 : -1;
      const yFaceSign = cam.eye[1] >= 0 ? 1 : -1;
      const ndlTop = clamp(LIGHT[2], 0, 1);
      const ndlX = clamp(xFaceSign * LIGHT[0], 0, 1);
      const ndlY = clamp(yFaceSign * LIGHT[1], 0, 1);

      const drawVoxel = (x0, x1, y0, y1, z1, rgb, topRgb, spec = 0.16, strokeTop = null) => {
        const b0 = proj3D(x0, y0, 0, cam), b1 = proj3D(x1, y0, 0, cam), b2 = proj3D(x1, y1, 0, cam), b3 = proj3D(x0, y1, 0, cam);
        const t0 = proj3D(x0, y0, z1, cam), t1 = proj3D(x1, y0, z1, cam), t2 = proj3D(x1, y1, z1, cam), t3 = proj3D(x0, y1, z1, cam);
        // Side Y
        ctx.beginPath();
        if (yFaceSign > 0) {
          ctx.moveTo(b3.sx, b3.sy); ctx.lineTo(b2.sx, b2.sy); ctx.lineTo(t2.sx, t2.sy); ctx.lineTo(t3.sx, t3.sy);
        } else {
          ctx.moveTo(b0.sx, b0.sy); ctx.lineTo(b1.sx, b1.sy); ctx.lineTo(t1.sx, t1.sy); ctx.lineTo(t0.sx, t0.sy);
        }
        ctx.closePath();
        ctx.fillStyle = shadeRgb(rgb, ndlY, 0, T.dark);
        ctx.fill();
        // Side X
        ctx.beginPath();
        if (xFaceSign > 0) {
          ctx.moveTo(b1.sx, b1.sy); ctx.lineTo(b2.sx, b2.sy); ctx.lineTo(t2.sx, t2.sy); ctx.lineTo(t1.sx, t1.sy);
        } else {
          ctx.moveTo(b0.sx, b0.sy); ctx.lineTo(b3.sx, b3.sy); ctx.lineTo(t3.sx, t3.sy); ctx.lineTo(t0.sx, t0.sy);
        }
        ctx.closePath();
        ctx.fillStyle = shadeRgb(rgb, ndlX, 0, T.dark);
        ctx.fill();
        // Top
        ctx.beginPath();
        ctx.moveTo(t0.sx, t0.sy); ctx.lineTo(t1.sx, t1.sy); ctx.lineTo(t2.sx, t2.sy); ctx.lineTo(t3.sx, t3.sy);
        ctx.closePath();
        ctx.fillStyle = shadeRgb(topRgb || rgb, ndlTop, spec, T.dark);
        ctx.fill();
        if (strokeTop) {
          ctx.strokeStyle = strokeTop;
          ctx.lineWidth = 0.6;
          ctx.stroke();
        }
        return [t0, t1, t2, t3];
      };

      const sel = state.hoverCell || state.selectedCell;
      let sPos = null, gPos = null;
      state.cellQuads = [];

      for (let r = rStart; r !== rEnd; r += rStep) {
        for (let c = cStart; c !== cEnd; c += cStep) {
          const idx = r * side + c;
          const ch = grid[idx];
          const x0 = -half + c * step + 0.004;
          const x1 = x0 + step - 0.008;
          const y0 = -half + r * step + 0.004;
          const y1 = y0 + step - 0.008;
          const isSel = sel && sel.r === r && sel.c === c;

          if (ch === '#') {
            drawVoxel(x0, x1, y0, y1, 0.21, wallRgb, wallTopRgb, 0.08, T.dark ? 'rgba(255,255,255,0.06)' : 'rgba(255,255,255,0.12)');
          } else if (ch === 'S') {
            const topPts = drawVoxel(x0, x1, y0, y1, 0.34, goodRgb, goodRgb, 0.35, 'rgba(255,255,255,0.5)');
            sPos = proj3D((x0 + x1) * 0.5, (y0 + y1) * 0.5, 0.42, cam);
            state.cellQuads.push({ r, c, pts: topPts });
          } else if (ch === 'G') {
            const topPts = drawVoxel(x0, x1, y0, y1, 0.34, redRgb, redRgb, 0.35, 'rgba(255,255,255,0.5)');
            gPos = proj3D((x0 + x1) * 0.5, (y0 + y1) * 0.5, 0.42, cam);
            state.cellQuads.push({ r, c, pts: topPts });
          } else if (ch === 'o') {
            const topPts = drawVoxel(x0, x1, y0, y1, 0.165, goldRgb, goldRgb, 0.36, 'rgba(255,255,255,0.45)');
            state.cellQuads.push({ r, c, pts: topPts });
          } else if (ch === '.') {
            const d = distMap[idx] >= 0 ? distMap[idx] : 60;
            const frac = clamp(d / 122, 0, 1);
            const h = lerp(0.135, 0.035, frac);
            const col = mixRgb(blueRgb, azureRgb, frac * 0.75);
            const topPts = drawVoxel(x0, x1, y0, y1, h, col, mixRgb(col, [255, 255, 255], T.dark ? 0.05 : 0.18), 0.24);
            state.cellQuads.push({ r, c, pts: topPts });
          } else {
            const p0 = proj3D(x0, y0, 0.004, cam), p1 = proj3D(x1, y0, 0.004, cam), p2 = proj3D(x1, y1, 0.004, cam), p3 = proj3D(x0, y1, 0.004, cam);
            state.cellQuads.push({ r, c, pts: [p0, p1, p2, p3] });
          }
          if (isSel && ch !== '#') {
            const ps = proj3D((x0 + x1) * 0.5, (y0 + y1) * 0.5, 0.22, cam);
            ctx.beginPath(); ctx.arc(ps.sx, ps.sy, 5.5, 0, Math.PI * 2);
            ctx.fillStyle = T.fg; ctx.fill();
            ctx.strokeStyle = T.bg; ctx.lineWidth = 2; ctx.stroke();
          }
        }
      }

      // 4 glowing 3D Compass Attention Beams from inspected cell to Down/Left/Right/Up!
      if (sel) {
        const cx3 = -half + (sel.c + 0.5) * step;
        const cy3 = -half + (sel.r + 0.5) * step;
        const pC = proj3D(cx3, cy3, 0.23, cam);
        const dirs = [
          { dr: 1, dc: 0, col: T.blue },
          { dr: 0, dc: -1, col: T.good },
          { dr: 0, dc: 1, col: T.amber },
          { dr: -1, dc: 0, col: T.purple },
        ];
        dirs.forEach(d => {
          const nr = sel.r + d.dr, nc = sel.c + d.dc;
          if (nr < 0 || nr >= side || nc < 0 || nc >= side) return;
          const pN = proj3D(-half + (nc + 0.5) * step, -half + (nr + 0.5) * step, 0.23, cam);
          ctx.beginPath();
          ctx.moveTo(pC.sx, pC.sy);
          ctx.lineTo(pN.sx, pN.sy);
          ctx.strokeStyle = T.bg; ctx.lineWidth = 4.2; ctx.stroke();
          ctx.strokeStyle = d.col; ctx.lineWidth = 2.2; ctx.stroke();
          drawArrow(ctx, pN.sx, pN.sy, Math.atan2(pN.sy - pC.sy, pN.sx - pC.sx), 5.5, d.col);
        });
      }

      // Floating S and G pins
      if (sPos) haloText(ctx, 'S · Start', sPos.sx, sPos.sy - 8, T.good, T.bg, 'center', `700 10.5px ${T.mono}`);
      if (gPos) haloText(ctx, 'G · Goal', gPos.sx, gPos.sy - 8, T.red, T.bg, 'center', `700 10.5px ${T.mono}`);

      // Right Inspector Panel (x = 532..864)
      const rx = 532, rw = 332;
      ctx.save();
      if (lay.nar) ctx.translate(-512, SH - 8);
      // Card 1: 4-Head Compass Diagram (y = 16..206)
      rrect(ctx, rx, 16, rw, 190, 11);
      ctx.fillStyle = rgba(T.subtle, 0.45); ctx.fill();
      ctx.strokeStyle = rgba(T.blue, 0.3); ctx.lineWidth = 1.1; ctx.stroke();

      ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
      ctx.font = `600 10.5px ${T.mono}`; ctx.fillStyle = T.blue;
      ctx.fillText('4 COMPASS ATTENTION HEADS', rx + 13, 35);

      const selIdx = sel.r * side + sel.c;
      const cellDesc = (r, c) => {
        if (r < 0 || r >= side || c < 0 || c >= side) return 'edge';
        const ch = grid[r * side + c];
        if (ch === '#') return 'wall';
        if (ch === 'S') return 'S';
        if (ch === 'G') return 'G';
        if (ch === 'o') return 'path';
        return distMap[r * side + c] >= 0 ? `d=${distMap[r * side + c]}` : 'open';
      };

      const cxC = rx + rw * 0.5, cyC = 118;
      const heads = [
        { k: 'H3 · Up', dx: 0, dy: -46, dr: -1, dc: 0, col: T.purple },
        { k: 'H1 · Left', dx: -98, dy: 0, dr: 0, dc: -1, col: T.good },
        { k: 'H2 · Right', dx: 98, dy: 0, dr: 0, dc: 1, col: T.amber },
        { k: 'H0 · Down', dx: 0, dy: 46, dr: 1, dc: 0, col: T.blue },
      ];
      heads.forEach(hd => {
        ctx.beginPath(); ctx.moveTo(cxC, cyC); ctx.lineTo(cxC + hd.dx, cyC + hd.dy);
        ctx.strokeStyle = rgba(hd.col, 0.55); ctx.lineWidth = 1.6; ctx.stroke();
        const bw = 92, bh = 32;
        rrect(ctx, cxC + hd.dx - bw * 0.5, cyC + hd.dy - bh * 0.5, bw, bh, 7);
        ctx.fillStyle = T.bg; ctx.fill();
        ctx.strokeStyle = rgba(hd.col, 0.65); ctx.lineWidth = 1.2; ctx.stroke();
        ctx.textAlign = 'center';
        ctx.font = `600 9.5px ${T.mono}`; ctx.fillStyle = hd.col;
        ctx.fillText(hd.k, cxC + hd.dx, cyC + hd.dy - 2);
        ctx.font = `500 9.5px ${T.mono}`; ctx.fillStyle = T.fg2;
        ctx.fillText(cellDesc(sel.r + hd.dr, sel.c + hd.dc), cxC + hd.dx, cyC + hd.dy + 11);
      });
      // Center inspected badge
      rrect(ctx, cxC - 34, cyC - 16, 68, 32, 8);
      ctx.fillStyle = T.fg; ctx.fill();
      ctx.textAlign = 'center';
      ctx.font = `700 10px ${T.mono}`; ctx.fillStyle = T.bg;
      ctx.fillText(`(${sel.r},${sel.c})`, cxC, cyC + 4);

      ctx.font = `500 10px ${T.mono}`; ctx.fillStyle = T.fg4;
      ctx.fillText('86-ReLU MLP · 35 channels · fixed point t=' + LAST, rx + rw * 0.5, 194);

      // Card 2: Two-Phase Timeline (y = 220..366)
      rrect(ctx, rx, 220, rw, 146, 11);
      ctx.fillStyle = T.bg; ctx.fill();
      ctx.strokeStyle = T.line; ctx.lineWidth = 1; ctx.stroke();

      ctx.textAlign = 'left';
      ctx.font = `600 10.5px ${T.mono}`; ctx.fillStyle = T.fg3;
      ctx.fillText(`TWO-PHASE EXECUTION  (d = ${DIST})`, rx + 13, 240);

      const bx = rx + 13, bw = rw - 26, by = 256, bh = 18;
      rrect(ctx, bx, by, bw * 0.495, bh, 5);
      ctx.fillStyle = rgba(T.blue, 0.18); ctx.fill();
      rrect(ctx, bx + bw * 0.505, by, bw * 0.495, bh, 5);
      ctx.fillStyle = rgba(T.gold, 0.24); ctx.fill();
      const px = bx + (frame.loop / LAST) * bw;
      ctx.fillStyle = frame.loop <= DIST ? T.blue : T.amber;
      ctx.fillRect(px - 1.5, by - 4, 3, bh + 8);

      ctx.font = `600 9.8px ${T.mono}`; ctx.fillStyle = T.blue;
      ctx.fillText(`1..${DIST} BFS Wave`, bx, by + 32);
      ctx.textAlign = 'right'; ctx.fillStyle = T.amber;
      ctx.fillText(`${DIST + 1}..${LAST} Traceback`, bx + bw, by + 32);

      const kpis = [
        ['Loop', `${frame.loop}/${LAST}`, T.fg],
        ['Reached', `${frame.visited}`, T.blue],
        ['Path (o)', `${frame.o_count}/${PATH}`, frame.o_count === PATH ? T.good : T.amber],
      ];
      kpis.forEach(([k, v, col], i) => {
        const kx = rx + 13 + i * 105;
        ctx.textAlign = 'left';
        ctx.font = `500 10px ${T.sans}`; ctx.fillStyle = T.fg4;
        ctx.fillText(k, kx, 322);
        ctx.font = `700 15px ${T.mono}`; ctx.fillStyle = col;
        ctx.fillText(v, kx, 344);
      });

      // Card 3: Inspected Cell Readout (y = 380..512)
      rrect(ctx, rx, 380, rw, 132, 11);
      ctx.fillStyle = T.bg; ctx.fill();
      ctx.strokeStyle = T.line; ctx.lineWidth = 1; ctx.stroke();

      const ch = grid[selIdx];
      const dG = distMap[selIdx];
      const stName = ch === '#' ? 'Wall (#)' : ch === 'S' ? 'Start (S)' : ch === 'G' ? 'Goal (G)'
        : ch === 'o' ? 'Shortest Path (o)' : ch === '.' ? 'BFS Terrace (reached)' : 'Unvisited Corridor';
      ctx.textAlign = 'left';
      ctx.font = `600 10.5px ${T.mono}`; ctx.fillStyle = T.fg3;
      ctx.fillText(`INSPECTED CELL (${sel.r}, ${sel.c})`, rx + 13, 400);
      ctx.font = `600 13.5px ${T.sans}`; ctx.fillStyle = T.fg;
      ctx.fillText(stName, rx + 13, 424);
      ctx.font = `500 11px ${T.mono}`; ctx.fillStyle = T.fg2;
      ctx.fillText(`Shortest distance to G: ${dG >= 0 ? dG + ' steps' : 'blocked'}`, rx + 13, 446);
      ctx.font = `400 11px ${T.sans}`; ctx.fillStyle = T.fg3;
      ctx.fillText(`${CLICK} any open 3D tile to move the 4-head probe.`, rx + 13, 474);
      ctx.fillText('Drag anywhere on the labyrinth to orbit.', rx + 13, 492);
      ctx.restore();

      legendEl.innerHTML = `
        <span class="bad"><i></i>Goal G (source)</span>
        <span class="blue"><i></i>3D BFS water terrace</span>
        <span class="gold"><i></i>Golden shortest path (o)</span>
        <span class="good"><i></i>Start S</span>
        <span style="margin-left:auto;color:var(--fg4)">Drag 3D maze to orbit</span>
      `;
      const phase = frame.loop === 0 ? 'INIT' : frame.loop <= DIST ? 'BFS WAVE' : frame.loop < LAST ? 'TRACEBACK' : 'FIXED POINT';
      statusEl.innerHTML = `Loop <b>${frame.loop}/${LAST}</b> · <span class="${frame.loop >= LAST ? 'good' : (frame.loop > DIST ? 'amber' : 'blue')}">${phase}</span>`;
      scrubLbl.textContent = `loop ${frame.loop} / ${LAST}`;
      range.setAttribute('aria-valuetext', scrubLbl.textContent);
      nameCanvas(canvas, 'A 30 by 30 maze in 3D. Blue tiles are cells the search wave has reached from the goal; gold tiles are the shortest path traced from the start.');
      metricsEl.innerHTML = `
        <span>Active weights <b>922</b></span>
        <span class="blue">BFS reached <b>${frame.visited} cells</b></span>
        <span class="${frame.o_count === PATH ? 'good' : 'amber'}">Path traced <b>${frame.o_count} / ${PATH}</b></span>
        <span>Fixed at 900 loops <b>✓</b></span>
      `;
      voiceEl.innerHTML = frame.loop <= DIST
        ? `<b>Loop ${frame.loop} · Phase 1 (BFS):</b> Sunlit blue distance terraces flow one Manhattan step per loop outward from <b>G</b> (${frame.visited} cells reached). Four compass heads read each tile’s four cardinal neighbors.`
        : frame.loop < LAST
          ? `<b>Loop ${frame.loop} · Phase 2 (Traceback):</b> The wave hit <b>S</b> at loop ${DIST}. Now the golden shortest-path ridge steps back toward <b>G</b> (${frame.o_count} / ${PATH} cells), breaking ties <code>D &lt; L &lt; R &lt; U</code>.`
          : `<b>Loop ${frame.loop} · Fixed Point:</b> All ${PATH} path tiles are locked in place. Running the same shared block 4× longer (to loop 900) leaves every cell unchanged.`;
    }

    function draw() {
      btnPar.setAttribute('aria-pressed', String(state.mode === 'parity'));
      btnMaz.setAttribute('aria-pressed', String(state.mode === 'maze'));
      archPills.hidden = state.mode !== 'parity';
      bLoop.setAttribute('aria-pressed', String(state.arch === 'looped'));
      bStack.setAttribute('aria-pressed', String(state.arch === 'stacked'));
      btnPlay.setAttribute('aria-pressed', String(state.playing));
      btnPlay.textContent = state.playing ? '❚❚ Pause' : '▶ Play';

      [WW, WH, SH] = lay.nar ? [372, 852, 336] : [880, 528, 528];
      stage.style.aspectRatio = `${WW} / ${WH}`;
      const ctx = prepCanvas(canvas, WW, WH);
      const T = readTokens();
      ctx.clearRect(0, 0, WW, WH);
      ctx.fillStyle = T.bg;
      ctx.fillRect(0, 0, WW, WH);
      if (state.mode === 'parity') draw3DParity(ctx, T);
      else draw3DMaze(ctx, T);
    }

    function setMode(m) {
      state.mode = m;
      state.playing = false;
      state.t = m === 'parity' ? 3 : 156;
      range.max = m === 'parity' ? String(state.bits.length) : String(LAST);
      range.value = String(state.t);
      rebuildBitsBar();
      draw();
    }

    btnPar.onclick = () => setMode('parity');
    btnMaz.onclick = () => setMode('maze');
    bLoop.onclick = () => { state.arch = 'looped'; if (reducedMotion()) state.morph = 0; draw(); };
    bStack.onclick = () => { state.arch = 'stacked'; if (reducedMotion()) state.morph = 1; draw(); };
    btnPlay.onclick = () => {
      const maxT = state.mode === 'parity' ? state.bits.length : LAST;
      if (state.t >= maxT - 0.05) state.t = 0;
      state.playing = !state.playing;
      draw();
    };
    btnStep.onclick = () => {
      state.playing = false;
      const maxT = state.mode === 'parity' ? state.bits.length : LAST;
      const inc = state.mode === 'parity' ? 1 : 8;
      state.t = state.t >= maxT ? 0 : Math.min(maxT, Math.floor(state.t) + inc);
      range.value = String(state.t);
      draw();
    };
    range.addEventListener('input', () => {
      state.playing = false;
      state.t = parseFloat(range.value);
      draw();
    });

    // Drag-to-orbit on left 3D viewport + click-to-pick cell in 3D maze
    const orbitProxy = {
      get yaw() { return state.mode === 'parity' ? state.yaw : state.mazeYaw; },
      set yaw(v) { if (state.mode === 'parity') state.yaw = v; else state.mazeYaw = v; },
      get pitch() { return state.mode === 'parity' ? state.pitch : state.mazePitch; },
      set pitch(v) { if (state.mode === 'parity') state.pitch = v; else state.mazePitch = v; },
    };
    attachOrbit(canvas, () => [WW, WH], orbitProxy, draw, {
      canOrbit: inScene,
      onClick: (x, y) => {
        if (state.mode !== 'maze' || !inScene(x, y)) return;
        for (let i = state.cellQuads.length - 1; i >= 0; i--) {
          const cq = state.cellQuads[i];
          if (ptInPoly(x, y, cq.pts)) {
            state.selectedCell = { r: cq.r, c: cq.c };
            draw();
            return;
          }
        }
      },
    });

    // Smooth ambient photon stream + morph interpolation + playback
    if (io) io.observe(fig);
    ambientTickers.push({
      el: fig,
      playing: () => state.playing,
      fn: (_t, dt) => {
        let dirty = false;
        const targetM = state.arch === 'stacked' ? 1 : 0;
        if (Math.abs(state.morph - targetM) > 0.002) {
          state.morph += (targetM - state.morph) * Math.min(1, dt * 8.5);
          if (Math.abs(state.morph - targetM) <= 0.002) state.morph = targetM;
          dirty = true;
        }
        if (state.playing) {
          const maxT = state.mode === 'parity' ? state.bits.length : LAST;
          const speed = state.mode === 'parity' ? 0.9 : 42;
          state.t += dt * speed;
          if (state.t >= maxT) {
            state.t = maxT;
            state.playing = false;
          }
          range.value = String(Math.floor(state.t));
          dirty = true;
        }
        if (state.mode === 'parity' && state.morph < 0.85) dirty = true; // animate streaming photons!
        if (dirty) draw();
      },
    });

    controllers.set(fig.id, cmd => {
      if (cmd.mode) setMode(cmd.mode);
      if (cmd.t != null) {
        state.t = cmd.t;
        range.value = String(state.t);
      }
      draw();
    });

    rebuildBitsBar();
    draw();
    redrawFns.push(draw);
  }

  // =========================================================================
  // FIGURE 2 (#lt-audit): 2^24 Float32 Wall + Live 32-Bit IEEE-754 Microscope
  // =========================================================================
  function mountFig2(fig, D) {
    const shell = mountShell(fig);
    const nets = D.audit.networks;
    const floors = D.audit.mantissa_floors;

    const state = {
      view: 'wall',     // 'wall' | 'floors' | 'table'
      filter: 'all',    // 'all' | 'pass' | 'fail'
      sortKey: 'max_abs',
      sortDir: -1,
      hoverNet: null,
      selectedNet: nets.find(n => n.name === 'maze_size_1k') || nets[0],
    };

    const bar = el('div', 'lt-bar');
    const gL = el('div', 'lt-bar-group');
    const vPills = el('div', 'lt-pills');
    const bWall = el('button', '', '1. 2²⁴ Float32 Wall');
    const bFloor = el('button', '', '2. Exact Mantissa Floors');
    const bTab = el('button', '', '3. All 29 Networks');
    vPills.append(bWall, bFloor, bTab);

    const fPills = el('div', 'lt-pills');
    const fAll = el('button', '', 'All (31)');
    const fPass = el('button', '', 'Pass');
    const fFail = el('button', '', 'Fail (4)');
    fPills.append(fAll, fPass, fFail);

    gL.append(vPills, fPills);
    const statusEl = el('div', 'lt-status');
    bar.append(gL, statusEl);

    const legendEl = el('div', 'lt-legend');

    const stage = el('div', 'lt-stage');
    const canvas = el('canvas', 'lt-canvas clickable');
    const tip = el('div', 'lt-tip');
    const tableWrap = el('div', 'lt-table-wrap');
    tableWrap.hidden = true;
    stage.append(canvas, tip, tableWrap);

    const ieeeBar = el('div', 'lt-ieee-strip');
    const foot = el('div', 'lt-foot');
    const voiceEl = el('p', 'lt-voice');
    foot.append(voiceEl);

    shell.append(bar, legendEl, stage, ieeeBar, foot);

    announceControls(fig, shell, statusEl);

    let WW = 880, WH = 382;
    const lay = watchNarrow(stage, () => update());

    let plotted = [];

    function renderIeeeStrip() {
      ieeeBar.hidden = state.view !== 'wall';
      if (state.view !== 'wall') return;
      const n = state.hoverNet || state.selectedNet;
      const info = ieee32Info(n.max_abs);
      const bitsHtml = info.bits.map((b, i) => {
        const cls = i === 0 ? 's' : (i <= 8 ? 'e' : (info.overWall ? 'm bad' : 'm'));
        const sep = (i === 0 || i === 8) ? '<span class="lt-bit-sep"></span>' : '';
        return `<span class="lt-bit ${cls}">${b}</span>${sep}`;
      }).join('');
      const ulpStr = info.ulp >= 1 ? info.ulp.toFixed(0) : info.ulp >= 0.001 ? info.ulp.toPrecision(2) : info.ulp.toExponential(1);
      ieeeBar.innerHTML = `
        <span style="color:var(--fg);font-weight:600">${esc(n.name)}</span>
        <span style="color:var(--fg4)">FP32 bits:</span>
        <span class="lt-ieee-bits">${bitsHtml}</span>
        <span style="margin-left:auto">
          max|w| = <b style="color:var(--fg)">${fmtSci(n.max_abs)}</b> ·
          ULP = <b style="color:${info.overWall ? 'var(--lt-bad)' : 'var(--lt-good)'}">${ulpStr}</b>
          ${info.overWall ? ' <span style="color:var(--lt-bad)">(odd ints lost)</span>' : ' <span style="color:var(--lt-good)">(exact)</span>'}
        </span>
      `;
    }

    function drawWall(ctx, T) {
      const pad = lay.nar ? { l: 56, r: 12, t: 28, b: 50 } : { l: 74, r: 28, t: 28, b: 50 };
      const pw = WW - pad.l - pad.r, ph = WH - pad.t - pad.b;
      const xMin = 1.25, xMax = 5.85;
      const yMin = 0.5, yMax = 11.2;
      const sx = v => pad.l + ((Math.log10(Math.max(10, v)) - xMin) / (xMax - xMin)) * pw;
      const sy = v => pad.t + ((yMax - Math.log10(Math.max(1, v))) / (yMax - yMin)) * ph;

      const wallY = sy(16777216); // 2^24

      // Hatched crimson dead-zone above 2^24!
      drawHatchRect(ctx, pad.l, pad.t, pw, wallY - pad.t, rgba(T.red, 0.095), rgba(T.red, 0.05), 11);

      // Grid lines
      ctx.font = `500 10.5px ${T.mono}`;
      [1, 3, 5, 7, 9, 11].forEach(e => {
        const y = sy(Math.pow(10, e));
        ctx.beginPath(); ctx.moveTo(pad.l, y); ctx.lineTo(pad.l + pw, y);
        ctx.strokeStyle = T.line; ctx.lineWidth = 0.85; ctx.stroke();
        ctx.textAlign = 'right'; ctx.textBaseline = 'middle'; ctx.fillStyle = T.fg4;
        ctx.fillText(`10^${e}`, pad.l - 9, y);
      });
      [2, 3, 4, 5].forEach(e => {
        const x = sx(Math.pow(10, e));
        ctx.beginPath(); ctx.moveTo(x, pad.t); ctx.lineTo(x, pad.t + ph);
        ctx.strokeStyle = T.line; ctx.lineWidth = 0.85; ctx.stroke();
        ctx.textAlign = 'center'; ctx.textBaseline = 'top'; ctx.fillStyle = T.fg4;
        ctx.fillText(`10^${e}`, x, pad.t + ph + 8);
      });

      // Axes & captions
      ctx.strokeStyle = T.line2; ctx.lineWidth = 1.1;
      ctx.beginPath(); ctx.moveTo(pad.l, pad.t); ctx.lineTo(pad.l, pad.t + ph); ctx.lineTo(pad.l + pw, pad.t + ph); ctx.stroke();
      ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
      ctx.font = `600 11px ${T.sans}`; ctx.fillStyle = T.fg3;
      ctx.fillText('Active (nonzero) parameters (log₁₀)', pad.l + pw * 0.5, WH - 11);
      ctx.save(); ctx.translate(lay.nar ? 12 : 18, pad.t + ph * 0.5); ctx.rotate(-Math.PI / 2);
      ctx.fillText('Largest weight  max |w|  (log₁₀)', 0, 0);
      ctx.restore();

      // Bold 2^24 float32 wall
      ctx.save();
      ctx.setLineDash([6, 4]);
      ctx.beginPath(); ctx.moveTo(pad.l, wallY); ctx.lineTo(pad.l + pw, wallY);
      ctx.strokeStyle = T.red; ctx.lineWidth = 2; ctx.stroke();
      ctx.restore();

      // Wall banner cleanly in top-left of hatched zone, and green summary cleanly in empty bottom-right!
      ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.font = `700 10.5px ${T.mono}`; ctx.fillStyle = T.red;
      ctx.fillText(lay.nar ? '2²⁴ FLOAT32 WALL · ULP ≥ 2' : '2²⁴ FLOAT32 WALL (16.78M) · ULP ≥ 2 → ODD INTEGERS VANISH', pad.l + 10, pad.t + 8);
      ctx.textAlign = 'right'; ctx.textBaseline = 'bottom';
      ctx.font = `600 10.5px ${T.mono}`; ctx.fillStyle = T.good;
      ctx.fillText(lay.nar ? 'BELOW 2²⁴: 20 / 20 PASS' : 'BELOW 2²⁴: 20 / 20 PASS NATIVE FP32', pad.l + pw - 12, pad.t + ph - 10);

      // Curved rescue arrow from maze_size_1k -> maze_891_fp32!
      const nOld = nets.find(n => n.name === 'maze_size_1k');
      const nNew = nets.find(n => n.name === 'maze_891_fp32');
      if (nOld && nNew && state.filter !== 'fail') {
        const x1 = sx(nOld.nonzero_params), y1 = sy(nOld.max_abs);
        const x2 = sx(nNew.nonzero_params), y2 = sy(nNew.max_abs);
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(x1, y1 + 6);
        ctx.bezierCurveTo(x1 - 50, (y1 + y2) * 0.5, x2 - 50, (y1 + y2) * 0.5, x2 - 4, y2 - 6);
        ctx.strokeStyle = T.good; ctx.lineWidth = 2.1; ctx.stroke();
        drawArrow(ctx, x2 - 4, y2 - 6, Math.PI * 0.42, 6.5, T.good);
        if (!lay.nar) haloText(ctx, '16× shrink', x1 - 44, (y1 + y2) * 0.5, T.good, T.bg, 'right', `700 10px ${T.mono}`);
        ctx.restore();
      }

      // Filter & plot dots with soft glowing halos
      plotted = [];
      const activeN = state.hoverNet || state.selectedNet;
      nets.forEach(n => {
        if (state.filter === 'pass' && n.f32_ok !== true) return;
        if (state.filter === 'fail' && n.f32_ok !== false) return;
        const x = sx(n.nonzero_params);
        const y = sy(n.max_abs);
        const isOurs = n.group === 'ours';
        const isChess = n.group === 'chess';
        const col = isOurs ? T.blue : (isChess ? T.purple : (n.f32_ok === false ? T.red : T.good));
        const r = isOurs ? 6.5 : (n.f32_ok === false ? 6.0 : 4.8);
        const isSel = activeN && activeN.name === n.name;
        plotted.push({ n, x, y, r, col });

        if (n.f32_ok === false || isOurs || isSel) {
          ctx.beginPath(); ctx.arc(x, y, r + (isSel ? 7 : 4.5), 0, Math.PI * 2);
          ctx.fillStyle = rgba(col, isSel ? 0.24 : 0.14); ctx.fill();
        }
        ctx.beginPath(); ctx.arc(x, y, isSel ? r + 1.4 : r, 0, Math.PI * 2);
        ctx.fillStyle = col; ctx.fill();
        ctx.strokeStyle = T.bg; ctx.lineWidth = isSel ? 2.2 : 1.5; ctx.stroke();
      });

      // Carefully placed haloText callouts (verified zero collision!)
      const labels = [
        { name: 'clrs_mst_prim', dx: -9, dy: 0, align: 'right', col: T.red },
        { name: 'web_of_lies', dx: 9, dy: -6, align: 'left', col: T.red },
        { name: 'shuffled_objects', dx: -9, dy: 4, align: 'right', col: T.red },
        { name: 'maze_size_1k', dx: 9, dy: -4, align: 'left', col: T.red },
        { name: 'dyck_languages', dx: 9, dy: 10, align: 'left', col: T.fg3, suffix: lay.nar ? '' : ' (exact in FP32)' },
        { name: 'maze_891_fp32', dx: 9, dy: 2, align: 'left', col: T.blue },
        { name: 'gol_338_core', dx: 9, dy: -3, align: 'left', col: T.blue },
        { name: 'parity', dx: 9, dy: 4, align: 'left', col: T.fg2 },
        { name: 'maze', dx: -9, dy: -6, align: 'right', col: T.fg2 },
        { name: 'chess_v16', dx: -9, dy: lay.nar ? 13 : -8, align: 'right', col: T.purple },
      ];
      labels.forEach(lb => {
        const hit = plotted.find(p => p.n.name === lb.name);
        if (!hit || (lay.nar && lb.name === 'parity')) return;
        haloText(ctx, fullName(lb.name) + (lb.suffix || ''), hit.x + lb.dx, hit.y + lb.dy, lb.col, T.bg, lb.align, `600 10px ${T.mono}`);
      });

      legendEl.innerHTML = `
        <span class="good"><i></i>Passes native FP32 (20/20 below 2²⁴)</span>
        <span class="bad"><i></i>Fails native FP32 (4/5 above 2²⁴)</span>
        <span class="blue"><i></i>Our 2 constructions</span>
        <span class="purple"><i></i>Chess (v16: 5-loop sparse check)</span>
        <span style="margin-left:auto;color:var(--fg4)">${HOVER} dots to inspect 32-bit float</span>
      `;
      statusEl.innerHTML = `<span class="good">20/20 pass &lt; 2²⁴</span> · <span class="bad">4/5 fail &gt; 2²⁴</span>`;
      voiceEl.innerHTML = `<b>The 2²⁴ Float32 Wall:</b> Every tested model below <code>16.78M</code> runs cleanly in native <code>float32</code>. Past <code>2²⁴</code>, 4 of 5 collapse because the IEEE-754 mantissa drops odd integers (<code>ULP ≥ 2</code>). ${HOVER} any dot to inspect its 32-bit binary representation above.`;
      nameCanvas(canvas, 'Scatter plot of 31 networks: nonzero parameters against largest weight. All 20 algorithmic models below 2 to the 24 pass native float32; four of the five above it fail.');
      renderIeeeStrip();
    }

    function drawFloors(ctx, T) {
      const pad = lay.nar ? { l: 116, r: 14, t: 46, b: 44 } : { l: 174, r: 44, t: 46, b: 44 };
      const pw = WW - pad.l - pad.r, ph = WH - pad.t - pad.b;
      const maxB = 42;
      const sx = b => pad.l + (b / maxB) * pw;

      // Hatched FP32 dead-zone (> 24 bits)
      const x24 = sx(24);
      drawHatchRect(ctx, x24, pad.t, pad.l + pw - x24, ph, rgba(T.red, 0.095), rgba(T.red, 0.048), 11);
      ctx.textAlign = 'right'; ctx.textBaseline = 'alphabetic';
      ctx.font = `700 10px ${T.mono}`; ctx.fillStyle = T.red;
      ctx.fillText(lay.nar ? 'FAILS FP32' : 'NEEDS > 24 BITS (FAILS FP32)', pad.l + pw, pad.t - 15);

      // Reference hardware precision lines cleanly staggered
      const refs = [
        { b: 8, lbl: 'BF16 (8b)', col: T.good, dy: -22 },
        { b: 11, lbl: 'FP16 (11b)', col: T.good, dy: -8 },
        { b: 24, lbl: 'FP32 (24b)', col: T.red, dy: -15 },
      ];
      refs.forEach(rf => {
        const x = sx(rf.b);
        ctx.save(); ctx.setLineDash([4, 3]);
        ctx.beginPath(); ctx.moveTo(x, pad.t); ctx.lineTo(x, pad.t + ph);
        ctx.strokeStyle = rgba(rf.col, 0.65); ctx.lineWidth = 1.4; ctx.stroke();
        ctx.restore();
        ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
        ctx.font = `700 10px ${T.mono}`; ctx.fillStyle = rf.col;
        ctx.fillText(rf.lbl, x, pad.t + rf.dy);
      });

      // X ticks
      [0, 8, 16, 24, 32, 40].forEach(b => {
        const x = sx(b);
        ctx.textAlign = 'center'; ctx.textBaseline = 'top';
        ctx.font = `500 10px ${T.mono}`; ctx.fillStyle = T.fg4;
        ctx.fillText(`${b}b`, x, pad.t + ph + 8);
      });
      ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
      ctx.font = `600 11px ${T.sans}`; ctx.fillStyle = T.fg3;
      ctx.fillText(lay.nar ? 'Minimum mantissa bits for exact execution' : 'Minimum IEEE-754 mantissa bits for exact execution (binary searched)', lay.nar ? WW * 0.5 : pad.l + pw * 0.5, WH - 8);

      const rowH = ph / floors.length;
      floors.forEach((f, i) => {
        const cy = pad.t + (i + 0.5) * rowH;
        const b = f.b_min;
        const col = b > 24 ? T.red : (f.group === 'ours' ? T.blue : (b <= 11 ? T.good : T.azure));
        const bw = sx(b) - pad.l;

        // Track
        rrect(ctx, pad.l, cy - 8, pw, 16, 8);
        ctx.fillStyle = rgba(T.subtle, 0.7); ctx.fill();

        // Gradient capsule bar
        const grad = ctx.createLinearGradient(pad.l, 0, pad.l + bw, 0);
        grad.addColorStop(0, rgba(col, 0.52));
        grad.addColorStop(1, col);
        rrect(ctx, pad.l, cy - 8, Math.max(12, bw), 16, 8);
        ctx.fillStyle = grad; ctx.fill();

        // Label left
        ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
        ctx.font = `${f.group === 'ours' ? 700 : 600} 11px ${T.mono}`;
        ctx.fillStyle = f.group === 'ours' ? T.blue : (b > 24 ? T.red : T.fg);
        ctx.fillText(fullName(f.name), pad.l - 10, cy);

        // Value tag right of capsule
        const extra = f.name === 'gol_338_core' ? '8b BF16 (11b mono)' : `${b}b`;
        ctx.textAlign = 'left';
        ctx.font = `700 10.5px ${T.mono}`; ctx.fillStyle = col;
        ctx.fillText(extra, sx(b) + 8, cy);
      });

      legendEl.innerHTML = `
        <span class="good"><i></i>≤ 11 bits (FP16 / BF16 safe)</span>
        <span class="azure"><i></i>12–24 bits (FP32 safe)</span>
        <span class="blue"><i></i>Our constructions (gol_338: 8b BF16 · maze_891: 20b)</span>
        <span class="bad"><i></i>&gt; 24 bits (fails FP32)</span>
      `;
      statusEl.innerHTML = `<b>9 circuits</b> binary-searched (5–53 bits)`;
      voiceEl.innerHTML = `<b>Exact mantissa floors:</b> <code>maze_core_19k</code> stays exact down to <b>9 bits</b> (below FP16), and our <code>gol_338_core</code> runs 50 chaotic generations in <b>8-bit BF16</b>. Fixing <code>maze_size_1k</code> drops its precision floor by 18 bits (<code>38b → 20b</code>).`;
      nameCanvas(canvas, `Bar chart of the fewest mantissa bits each circuit needs: ${floors.map(f => `${f.name} ${f.b_min}`).join(', ')}.`);
    }

    function fmtLoops(L, name) {
      if (!L) return name === 'gol_338_core' ? '1 / gen' : (name === 'maze_891_fp32' ? '1,415' : '—');
      if (typeof L === 'number') return fmtInt(L);
      if (typeof L === 'string') return L;
      const parts = [];
      if (L.log2) parts.push(L.log2 === 1 ? 'log₂n' : `${L.log2}·log₂n`);
      if (L.lin) {
        const coeff = L.lin === 1 ? '' : `${L.lin}`;
        const term = L.div && L.div > 1 ? `${coeff}n/${L.div}` : `${coeff}n`;
        parts.push(term);
      }
      if (L.const) {
        if (!parts.length) return fmtInt(L.const);
        parts.push(L.const > 0 ? `+ ${fmtInt(L.const)}` : `− ${fmtInt(Math.abs(L.const))}`);
      }
      return parts.length ? parts.join(' ') : '—';
    }

    function loopSortVal(L, name) {
      if (!L) return name === 'maze_891_fp32' ? 1415 : 1;
      if (typeof L === 'number') return L;
      return (L.const || 0) + (L.lin || 0) * (1000 / (L.div || 1)) + (L.log2 || 0) * 12;
    }

    function renderTable() {
      const sorted = nets.slice().sort((a, b) => {
        if (state.sortKey === 'loops') return (loopSortVal(a.loops, a.name) - loopSortVal(b.loops, b.name)) * state.sortDir;
        const va = a[state.sortKey] ?? -1, vb = b[state.sortKey] ?? -1;
        return typeof va === 'string' ? va.localeCompare(vb) * state.sortDir : (va - vb) * state.sortDir;
      });
      const cols = [
        ['name', 'Network'],
        ['nonzero_params', 'Nonzero'],
        ['total_params', 'Total'],
        ['sparsity_pct', 'Sparsity'],
        ['max_abs', 'max |w|'],
        ['loops', 'Loops'],
        ['f32_ok', 'FP32'],
      ];
      const ths = cols.map(([k, lbl]) => {
        const arrow = state.sortKey === k ? (state.sortDir > 0 ? ' ▲' : ' ▼') : '';
        return `<th data-k="${k}">${lbl}${arrow}</th>`;
      }).join('');
      const trs = sorted.map(n => {
        const sp = Number(n.sparsity_pct).toFixed(2) + '%';
        const fpTag = n.group === 'chess'
          ? (n.chess_check ? '<span class="lt-tag blue">5-loop ✓</span>' : '<span class="lt-tag muted">not run</span>')
          : n.f32_ok ? '<span class="lt-tag good">PASS</span>' : '<span class="lt-tag bad">FAIL</span>';
        const nameTag = n.group === 'ours' ? `${esc(n.name)} <span class="lt-tag blue">ours</span>` : esc(fullName(n.name));
        return `<tr>
          <td>${nameTag}</td>
          <td>${fmtInt(n.nonzero_params)}</td>
          <td>${fmtInt(n.total_params)}</td>
          <td><span class="lt-sp-bar"><span class="lt-sp-track"><span class="lt-sp-fill" style="width:${clamp(n.sparsity_pct, 0, 100)}%"></span></span>${sp}</span></td>
          <td>${fmtSci(n.max_abs)}</td>
          <td>${esc(fmtLoops(n.loops, n.name))}</td>
          <td>${fpTag}</td>
        </tr>`;
      }).join('');
      tableWrap.innerHTML = `<table class="lt-table"><thead><tr>${ths}</tr></thead><tbody>${trs}</tbody></table>`;
      all('th[data-k]', tableWrap).forEach(th => {
        th.onclick = () => {
          const k = th.dataset.k;
          if (state.sortKey === k) state.sortDir *= -1;
          else { state.sortKey = k; state.sortDir = k === 'name' ? 1 : -1; }
          renderTable();
        };
      });
      legendEl.innerHTML = `<span>${CLICK} any column header to sort all 31 audited networks (29 MBZUAI LoopedWSP + 2 our constructions).</span>`;
      statusEl.innerHTML = `<b>31 networks</b> · up to 99.97% exact zeros`;
      voiceEl.innerHTML = `<b>Full 31-row census:</b> Every MBZUAI network is mostly exact zeros, from <b>59.90%</b> on <code>clrs_lcs_length</code> to <b>99.97%</b> on <code>chess_v16</code> (160,878 active weights inside 470.6M parameters). These counts include position and word tables. In <code>parity</code> those hold all but 33 of the 8,227 nonzero weights.`;
    }

    function update() {
      bWall.setAttribute('aria-pressed', String(state.view === 'wall'));
      bFloor.setAttribute('aria-pressed', String(state.view === 'floors'));
      bTab.setAttribute('aria-pressed', String(state.view === 'table'));
      fPills.hidden = state.view !== 'wall';
      fAll.setAttribute('aria-pressed', String(state.filter === 'all'));
      fPass.setAttribute('aria-pressed', String(state.filter === 'pass'));
      fFail.setAttribute('aria-pressed', String(state.filter === 'fail'));

      const isTab = state.view === 'table';
      canvas.hidden = isTab;
      tableWrap.hidden = !isTab;
      ieeeBar.hidden = state.view !== 'wall';
      [WW, WH] = lay.nar ? [380, state.view === 'wall' ? 430 : 382] : [880, 382];
      stage.style.aspectRatio = isTab ? 'auto' : `${WW} / ${WH}`;
      hideTip(tip);

      if (isTab) {
        renderTable();
        return;
      }
      const ctx = prepCanvas(canvas, WW, WH);
      const T = readTokens();
      ctx.clearRect(0, 0, WW, WH);
      ctx.fillStyle = T.bg;
      ctx.fillRect(0, 0, WW, WH);
      if (state.view === 'wall') drawWall(ctx, T);
      else drawFloors(ctx, T);
    }

    bWall.onclick = () => { state.view = 'wall'; update(); };
    bFloor.onclick = () => { state.view = 'floors'; update(); };
    bTab.onclick = () => { state.view = 'table'; update(); };
    fAll.onclick = () => { state.filter = 'all'; update(); };
    fPass.onclick = () => { state.filter = 'pass'; update(); };
    fFail.onclick = () => { state.filter = 'fail'; update(); };

    const inspect = ev => {
      if (state.view !== 'wall') return;
      const r = canvas.getBoundingClientRect();
      const x = (ev.clientX - r.left) * (WW / r.width);
      const y = (ev.clientY - r.top) * (WH / r.height);
      let best = null, bestD = 20;
      for (const p of plotted) {
        const d = Math.hypot(p.x - x, p.y - y);
        if (d < bestD) { bestD = d; best = p; }
      }
      if (best) {
        if (state.hoverNet !== best.n) {
          state.hoverNet = best.n;
          update();
        }
        const n = best.n;
        const fpTxt = n.group === 'chess' ? (n.chess_check ? '5-loop sparse ✓' : 'not run') : n.f32_pass == null ? 'PASS' : (n.f32_ok ? `PASS (${n.f32_pass}/${n.n_tests})` : `FAIL (${n.f32_pass}/${n.n_tests})`);
        showTip(tip, stage, ev.clientX - r.left, ev.clientY - r.top, `
          <div class="t-head">${esc(n.name)}</div>
          <div class="t-row"><span class="t-k">Nonzero</span><span class="t-v">${fmtInt(n.nonzero_params)} (${Number(n.sparsity_pct).toFixed(2)}% zeros)</span></div>
          <div class="t-row"><span class="t-k">max |w|</span><span class="t-v">${fmtSci(n.max_abs)}</span></div>
          <div class="t-row"><span class="t-k">Native FP32</span><span class="t-v ${n.f32_ok === false ? 'bad' : (n.f32_ok || n.chess_check ? 'good' : '')}">${fpTxt}</span></div>
        `);
      } else {
        hideTip(tip);
        if (state.hoverNet) { state.hoverNet = null; update(); }
      }
    };
    canvas.addEventListener('pointermove', inspect);
    canvas.addEventListener('pointerdown', inspect);
    canvas.addEventListener('pointerleave', ev => {
      if (ev.pointerType !== 'mouse') return; // a tap keeps its readout
      hideTip(tip);
      if (state.hoverNet) { state.hoverNet = null; update(); }
    });
    canvas.addEventListener('click', () => {
      if (state.hoverNet) state.selectedNet = state.hoverNet;
    });

    controllers.set(fig.id, cmd => {
      if (cmd.view) state.view = cmd.view;
      if (cmd.filter) state.filter = cmd.filter;
      update();
    });

    update();
    redrawFns.push(update);
  }

  // =========================================================================
  // FIGURE 3 (#lt-zeros): Live High-Voltage Residual Cable & W1 Dielectric Simulator
  // =========================================================================
  function mountFig3(fig, D) {
    const shell = mountShell(fig);
    const Z = D.zeros;
    const W1 = D.train.parity_grad.w1_vals;
    const G1 = D.train.parity_grad.w1_grad_abs;

    const state = {
      mode: 'sweep',      // 'sweep' | 'drift'
      model: 'chains',    // starts on 'chains' so the 100% vs 0% gap at σ=1e-6 shines immediately!
      attack: 'zeros',    // 'zeros' (puncture insulation) | 'active' (jitter active wires)
      sigmaIdx: 5,        // 1e-6 on chains -> zeros_only = 0%, active_only = 100%!
      hoverCell: null,
    };

    const bar = el('div', 'lt-bar');
    const gL = el('div', 'lt-bar-group');
    const mPills = el('div', 'lt-pills');
    const bSw = el('button', '', '1. High-Voltage Cable & Sweep');
    const bDr = el('button', '', '2. Loop-by-Loop Drift');
    mPills.append(bSw, bDr);

    const aPills = el('div', 'lt-pills');
    const bAtkZ = el('button', '', '⚡ Puncture Zeros');
    const bAtkA = el('button', '', 'Jitter Active');
    aPills.append(bAtkZ, bAtkA);

    const selMod = el('select', 'lt-select');
    const modOptsSweep = [
      ['chains', 'chains (~1,000× gap)'],
      ['graph', 'graph (~1,000× gap)'],
      ['maze_19k', 'maze_core_19k (10–100× gap)'],
      ['gol_338', 'gol_338 (10–100× gap)'],
      ['parity', 'parity (under 10× gap)'],
    ];
    const modOptsDrift = [
      ['chains', 'chains (727× drift)'],
      ['graph', 'graph (6,400× drift)'],
      ['gol_338', 'gol_338 (1,520× drift)'],
      ['parity', 'parity (1.7× drift)'],
    ];
    const GAPS = {
      chains: 'at a σ about 1,000× smaller than',
      graph: 'at a σ about 1,000× smaller than',
      maze_19k: 'at a σ 10× to 100× smaller than',
      gol_338: 'at a σ 10× to 100× smaller than',
      parity: 'only slightly before (under 10× in σ)',
    };
    const fillModels = () => {
      const list = state.mode === 'sweep' ? modOptsSweep : modOptsDrift;
      selMod.innerHTML = '';
      list.forEach(([k, lbl]) => {
        const o = document.createElement('option');
        o.value = k; o.textContent = lbl;
        selMod.append(o);
      });
      if (!list.some(([k]) => k === state.model)) state.model = list[0][0];
      selMod.value = state.model;
    };

    gL.append(mPills, aPills, selMod);
    const statusEl = el('div', 'lt-status');
    bar.append(gL, statusEl);

    const legendEl = el('div', 'lt-legend');

    const stage = el('div', 'lt-stage');
    const canvas = el('canvas', 'lt-canvas');
    const tip = el('div', 'lt-tip');
    stage.append(canvas, tip);

    const foot = el('div', 'lt-foot');
    const metricsEl = el('div', 'lt-metrics');
    const voiceEl = el('p', 'lt-voice');
    const scrubRow = el('div', 'lt-scrub-row');
    const scrubName = el('span', 'lt-scrub-name', 'Noise σ');
    const range = el('input', 'lt-range');
    range.type = 'range';
    range.min = '0';
    range.max = '12';
    range.step = '1';
    range.value = '5';
    const scrubLbl = el('span', 'lt-scrub-lbl', 'σ = 1e-6');
    scrubRow.append(scrubName, range, scrubLbl);
    foot.append(metricsEl, voiceEl, scrubRow);

    shell.append(bar, legendEl, stage, foot);

    announceControls(fig, shell, statusEl);
    range.setAttribute('aria-label', 'Noise σ');
    selMod.setAttribute('aria-label', 'Network');

    let WW = 880, WH = 418;
    const lay = watchNarrow(stage, () => draw());
    // Right-hand chart: its own height, shorter when it sits under the circuit.
    const chartBox = () => ({
      pad: { l: 472, r: 22, t: 56, b: 54 },
      pw: lay.nar ? 326 : 386,
      PH: lay.nar ? 340 : 418,
    });

    const matX = 118, matY = 64, cw = 33, ch = 46; // 8*33=264, 6*46=276 -> ends at x=382, y=340

    function drawCircuitLeft(ctx, T, sigma, zAcc, aAcc) {
      const puncturing = state.attack === 'zeros' && sigma > 0;
      const jittering = state.attack === 'active' && sigma > 0;
      const shorted = puncturing && zAcc < 0.95;

      ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
      ctx.font = `600 11px ${T.sans}`; ctx.fillStyle = T.fg;
      ctx.fillText('High-Voltage Residual Bus & W₁ Dielectric Shield', 18, 26);
      ctx.font = `500 10px ${T.mono}`;
      ctx.fillStyle = shorted ? T.red : (puncturing ? T.amber : T.good);
      ctx.fillText(
        shorted ? 'INSULATION BREACHED — i² RAIL ARCING INTO XOR GATES'
          : jittering ? 'EXACT 0.0 SHIELD INTACT — ZERO CROSS-WIRE LEAKAGE'
          : 'EXACT 0.0 CERAMIC INSULATORS ISOLATE HIGH-VOLTAGE c5 (i²)',
        18, 43
      );

      // 6 horizontal residual wires entering W1 from the left
      const chNames = ['c0: 1', 'c1: bᵢ', 'c2: Pᵢ', 'c3: in', 'c4: i', 'c5: i²'];
      for (let r = 0; r < 6; r++) {
        const y = matY + (r + 0.5) * ch;
        const isHV = r === 5;
        // Copper wire trace
        ctx.beginPath(); ctx.moveTo(64, y); ctx.lineTo(matX + 8 * cw + 14, y);
        ctx.strokeStyle = isHV ? (shorted ? T.red : T.amber) : rgba(T.line2, 0.9);
        ctx.lineWidth = isHV ? 4.2 : 1.6;
        ctx.stroke();

        // High-voltage streaming charge pulses along c5 (i²) rail!
        if (isHV && !reducedMotion()) {
          for (let pk = 0; pk < 4; pk++) {
            const u = (((ambientTime * 0.6 + pk * 0.25) % 1) + 1) % 1;
            const px = lerp(66, matX + 8 * cw + 6, u);
            ctx.beginPath(); ctx.arc(px, y, 4.2, 0, Math.PI * 2);
            ctx.fillStyle = shorted ? rgba(T.red, 0.35) : rgba(T.gold, 0.35); ctx.fill();
            ctx.beginPath(); ctx.arc(px, y, 2, 0, Math.PI * 2);
            ctx.fillStyle = shorted ? T.red : T.gold; ctx.fill();
          }
        }

        // Row pill label
        ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
        ctx.font = `${isHV ? 700 : 500} 10.5px ${T.mono}`;
        ctx.fillStyle = isHV ? (shorted ? T.red : T.amber) : T.fg2;
        ctx.fillText(chNames[r], 58, y);
      }

      // Column headers (8 ReLU logic gates)
      for (let c = 0; c < 8; c++) {
        const cx = matX + (c + 0.5) * cw;
        const gateShort = shorted && c < 4;
        ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
        ctx.font = `600 9.5px ${T.mono}`;
        ctx.fillStyle = gateShort ? T.red : (c < 4 ? T.blue : T.fg4);
        ctx.fillText(`g${c}`, cx, matY - 7);
      }

      // 6x8 Beveled W1 Dielectric Crossbar
      const sparkIntensity = puncturing ? clamp((Math.log10(Math.max(1e-11, sigma)) + 9.5) / 6.5, 0.12, 1) : 0;
      // Live Jagged Electric Arcs leaping up from c5 (i²) rail into XOR gates g0..g3 when zeros are punctured!
      if (puncturing && sparkIntensity > 0.05) {
        const yFrom = matY + 5.5 * ch;
        for (let c = 0; c < 4; c++) {
          const cx = matX + (c + 0.5) * cw;
          const yTo = matY + 1.5 * ch;
          ctx.save();
          ctx.beginPath();
          ctx.moveTo(cx, yFrom);
          const segs = 10;
          const phase = Math.floor(ambientTime * 14) + c * 7;
          for (let s = 1; s < segs; s++) {
            const u = s / segs;
            const jitter = Math.sin(phase * 1.7 + s * 4.3 + c * 2.1) * (4 + sparkIntensity * 6.5);
            ctx.lineTo(cx + jitter, lerp(yFrom, yTo, u));
          }
          ctx.lineTo(cx, yTo);
          ctx.strokeStyle = rgba(T.red, 0.28 + sparkIntensity * 0.55);
          ctx.lineWidth = 3.5;
          ctx.stroke();
          ctx.strokeStyle = rgba(T.gold, 0.75 * sparkIntensity);
          ctx.lineWidth = 1.25;
          ctx.stroke();
          ctx.restore();
        }
      }

      for (let r = 0; r < 6; r++) {
        for (let c = 0; c < 8; c++) {
          const v = W1[r][c];
          const g = G1[r][c];
          const x = matX + c * cw + 2;
          const y = matY + r * ch + 4;
          const w = cw - 4, h = ch - 8;
          const isHov = state.hoverCell && state.hoverCell.r === r && state.hoverCell.c === c;
          const isZero = v === 0;
          const isHVZero = r === 5 && isZero && c < 4;

          // A nearly solid base, so the rail and the arcs pass behind the numbers.
          rrect(ctx, x, y, w, h, 5);
          ctx.fillStyle = rgba(T.bg, isHVZero && puncturing ? 1 : 0.86); ctx.fill();
          if (!isZero) {
            // Active copper weight jumper
            ctx.fillStyle = jittering ? rgba(T.azure, 0.25) : rgba(T.blue, 0.16);
            ctx.fill();
            ctx.strokeStyle = isHov ? T.fg : T.blue;
            ctx.lineWidth = isHov ? 2 : 1.3;
            ctx.stroke();
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.font = `700 10.5px ${T.mono}`; ctx.fillStyle = T.blue;
            ctx.fillText(v > 0 ? `+${v}` : String(v), x + w * 0.5, y + h * 0.5);
          } else {
            // Exact 0.0 dielectric insulator!
            if (isHVZero && puncturing) {
              ctx.fillStyle = rgba(T.red, 0.14 + sparkIntensity * 0.28);
              ctx.fill();
              ctx.strokeStyle = rgba(T.red, 0.45 + sparkIntensity * 0.5);
              ctx.lineWidth = isHov ? 2 : 1.3;
              ctx.stroke();
            } else {
              ctx.fillStyle = jittering ? rgba(T.good, 0.09) : (T.dark ? '#1f2022' : '#f7f7f6');
              ctx.fill();
              ctx.strokeStyle = isHov ? T.fg : (jittering ? rgba(T.good, 0.5) : T.line);
              ctx.lineWidth = isHov ? 1.8 : 0.9;
              ctx.stroke();
            }
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.font = `500 9.5px ${T.mono}`;
            ctx.fillStyle = (isHVZero && puncturing) ? T.red : (g > 1 ? rgba(T.amber, 0.8) : T.fg4);
            ctx.fillText(isHVZero && puncturing ? 'LEAK' : '0.0', x + w * 0.5, y + h * 0.5);
          }
        }
      }

      // Bottom 8 Gate Status LEDs (y = 352..386)
      for (let c = 0; c < 8; c++) {
        const cx = matX + (c + 0.5) * cw;
        const bad = shorted && c < 4;
        rrect(ctx, cx - 13, 354, 26, 18, 9);
        ctx.fillStyle = bad ? rgba(T.red, 0.16) : rgba(T.good, 0.14); ctx.fill();
        ctx.strokeStyle = bad ? T.red : T.good; ctx.lineWidth = 1; ctx.stroke();
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.font = `700 8.5px ${T.mono}`; ctx.fillStyle = bad ? T.red : T.good;
        ctx.fillText(bad ? 'ERR' : 'OK', cx, 363.5);
      }
      ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
      ctx.font = `600 9.5px ${T.mono}`; ctx.fillStyle = T.fg4;
      ctx.fillText('XOR gates', matX - 10, 363.5);

      ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
      ctx.font = `400 10.5px ${T.sans}`; ctx.fillStyle = T.fg4;
      ctx.fillText(`${HOVER} any W₁ cell for weight & |∂L/∂W₁|.${state.mode === 'sweep' ? ' Toggle attack mode above.' : ''}`, 18, 404);
    }

    function drawRightSweep(ctx, T) {
      const sw = Z.causal_sweeps[state.model];
      const zArr = sw.zeros_only, aArr = sw.active_only, dArr = sw.dense_all;
      const { pad, pw, PH } = chartBox();
      const ph = PH - pad.t - pad.b;

      ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
      ctx.font = `600 11px ${T.sans}`; ctx.fillStyle = T.fg;
      ctx.fillText(`Causal Noise Sweep · ${state.model}`, pad.l, 26);
      ctx.font = `500 10px ${T.mono}`; ctx.fillStyle = T.fg3;
      ctx.fillText(lay.nar ? 'Accuracy vs noise σ on zeros or on active weights' : 'Zeros: additive N(0, σ²) · active: relative, w·(1 + N(0, σ²))', pad.l, 43);

      const sx = idx => pad.l + (idx / (zArr.length - 1)) * pw;
      const sy = acc => pad.t + (1 - clamp(acc, 0, 1)) * ph;

      // Grid
      [0, 0.25, 0.5, 0.75, 1.0].forEach(v => {
        const y = sy(v);
        ctx.beginPath(); ctx.moveTo(pad.l, y); ctx.lineTo(pad.l + pw, y);
        ctx.strokeStyle = T.line; ctx.lineWidth = 0.85; ctx.stroke();
        ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
        ctx.font = `500 10px ${T.mono}`; ctx.fillStyle = T.fg4;
        ctx.fillText(`${Math.round(v * 100)}%`, pad.l - 7, y);
      });

      const tickIdxs = [0, 3, 5, 7, 10, 12];
      tickIdxs.forEach(i => {
        const x = sx(i);
        const s = zArr[i].sigma;
        const lbl = s === 0 ? '0' : `10^${Math.round(Math.log10(s))}`;
        ctx.textAlign = 'center'; ctx.textBaseline = 'top';
        ctx.font = `500 9.8px ${T.mono}`; ctx.fillStyle = T.fg4;
        ctx.fillText(lbl, x, pad.t + ph + 8);
      });
      ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
      ctx.font = `600 10.5px ${T.sans}`; ctx.fillStyle = T.fg3;
      ctx.fillText('Noise σ (absolute for zeros, relative for active)', pad.l + pw * 0.5, PH - 11);

      // Soft area wash between Active-only and Zeros-only
      ctx.beginPath();
      aArr.forEach((p, i) => (i ? ctx.lineTo(sx(i), sy(p.acc)) : ctx.moveTo(sx(i), sy(p.acc))));
      for (let i = zArr.length - 1; i >= 0; i--) ctx.lineTo(sx(i), sy(zArr[i].acc));
      ctx.closePath();
      ctx.fillStyle = rgba(T.red, 0.085);
      ctx.fill();

      // Curves
      const plotLine = (arr, col, lw, dash) => {
        ctx.save();
        if (dash) ctx.setLineDash(dash);
        ctx.beginPath();
        arr.forEach((p, i) => (i ? ctx.lineTo(sx(i), sy(p.acc)) : ctx.moveTo(sx(i), sy(p.acc))));
        ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.lineJoin = 'round'; ctx.stroke();
        ctx.restore();
      };
      plotLine(dArr, rgba(T.fg4, 0.7), 1.3, [4, 3]);
      plotLine(aArr, T.blue, 2.5);
      plotLine(zArr, T.red, 2.5);

      // Synced live vertical σ cursor
      const idx = clamp(state.sigmaIdx, 0, zArr.length - 1);
      const cx = sx(idx);
      const za = zArr[idx].acc, aa = aArr[idx].acc;
      ctx.save(); ctx.setLineDash([3, 3]);
      ctx.beginPath(); ctx.moveTo(cx, pad.t); ctx.lineTo(cx, pad.t + ph);
      ctx.strokeStyle = rgba(T.fg, 0.35); ctx.lineWidth = 1.2; ctx.stroke();
      ctx.restore();

      [[sy(aa), T.blue], [sy(za), T.red]].forEach(([py, col]) => {
        ctx.beginPath(); ctx.arc(cx, py, 8, 0, Math.PI * 2);
        ctx.fillStyle = rgba(col, 0.22); ctx.fill();
        ctx.beginPath(); ctx.arc(cx, py, 4.6, 0, Math.PI * 2);
        ctx.fillStyle = col; ctx.fill();
        ctx.strokeStyle = T.bg; ctx.lineWidth = 1.8; ctx.stroke();
      });

      // Bold survival-margin badge if gap is large
      if (aa - za >= 0.4) {
        const midY = (sy(aa) + sy(za)) * 0.5;
        const txt = `Δ = ${Math.round((aa - za) * 100)} pts`;
        ctx.font = `700 10.5px ${T.mono}`;
        const bw = ctx.measureText(txt).width + 16;
        const bx = clamp(cx + 10, pad.l + 8, pad.l + pw - bw - 8);
        rrect(ctx, bx, midY - 11, bw, 22, 11);
        ctx.fillStyle = rgba(T.bg, 0.94); ctx.fill();
        ctx.strokeStyle = T.red; ctx.lineWidth = 1.2; ctx.stroke();
        ctx.fillStyle = T.red; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(txt, bx + bw * 0.5, midY);
      }

      const sig = zArr[idx].sigma;
      const sigTxt = sig === 0 ? '0' : sig.toExponential(0);
      scrubLbl.textContent = `σ = ${sigTxt}`;
      range.setAttribute('aria-valuetext', scrubLbl.textContent);
      statusEl.innerHTML = `Zeros <span class="${za < 0.9 ? 'bad' : 'good'}">${Math.round(za * 100)}%</span> · Active <span class="blue">${Math.round(aa * 100)}%</span>`;
      metricsEl.innerHTML = `
        <span>Model <b>${state.model}</b></span>
        <span>Noise σ <b>${sigTxt}</b></span>
        <span class="bad">Zeros-only acc <b>${Math.round(za * 100)}%</b></span>
        <span class="blue">Active-only acc <b>${Math.round(aa * 100)}%</b></span>
      `;
      voiceEl.innerHTML = aa - za >= 0.4
        ? `<b>Insulation collapse at σ = ${sigTxt} (${state.model}):</b> Puncturing only exact zeros drops accuracy to <b>${Math.round(za * 100)}%</b> while jittering only the active weights holds <b>${Math.round(aa * 100)}%</b>. Toggle <b>Jitter Active</b> above to watch the dielectric shield hold.`
        : `<b>Scrub σ across the range:</b> On <code>${state.model}</code>, the crimson curve (zeros punctured) falls ${GAPS[state.model]} the blue curve (active wires jittered). Switch models above to compare across circuits.`;
    }

    function drawRightDrift(ctx, T) {
      const dr = Z.loop_drift[state.model] || Z.loop_drift.chains;
      const zArr = dr.zeros_only, aArr = dr.active_only;
      const { pad, pw, PH } = chartBox();
      const ph = PH - pad.t - pad.b;

      const maxV = Math.max(1e-6, ...zArr, ...aArr);
      const sx = i => pad.l + (i / (zArr.length - 1)) * pw;
      const sy = v => pad.t + (1 - clamp(v / maxV, 0, 1)) * ph;

      ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
      ctx.font = `600 11px ${T.sans}`; ctx.fillStyle = T.fg;
      ctx.fillText(`Compounding Residual Drift · ${state.model} (σ = ${dr.sigma.toExponential(0)})`, pad.l, 26);
      ctx.font = `500 10px ${T.mono}`; ctx.fillStyle = T.fg3;
      ctx.fillText(`L∞ state drift ||h_t − h*_t|| across ${dr.R} loops`, pad.l, 43);

      // Grid
      [0, 0.25, 0.5, 0.75, 1.0].forEach(f => {
        const y = pad.t + (1 - f) * ph;
        ctx.beginPath(); ctx.moveTo(pad.l, y); ctx.lineTo(pad.l + pw, y);
        ctx.strokeStyle = T.line; ctx.lineWidth = 0.85; ctx.stroke();
        ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
        ctx.font = `500 9.8px ${T.mono}`; ctx.fillStyle = T.fg4;
        ctx.fillText((maxV * f).toPrecision(2), pad.l - 7, y);
      });
      for (let k = 0; k <= 4; k++) {
        const i = Math.round((k / 4) * (zArr.length - 1));
        ctx.textAlign = 'center'; ctx.textBaseline = 'top';
        ctx.font = `500 9.8px ${T.mono}`; ctx.fillStyle = T.fg4;
        ctx.fillText(`t=${i}`, sx(i), pad.t + ph + 8);
      }

      // Shaded crimson drift rocket area
      ctx.beginPath();
      ctx.moveTo(sx(0), sy(0));
      zArr.forEach((v, i) => ctx.lineTo(sx(i), sy(v)));
      ctx.lineTo(sx(zArr.length - 1), sy(0));
      ctx.closePath();
      const gR = ctx.createLinearGradient(0, pad.t, 0, pad.t + ph);
      gR.addColorStop(0, rgba(T.red, 0.24));
      gR.addColorStop(1, rgba(T.red, 0.02));
      ctx.fillStyle = gR; ctx.fill();

      // Lines
      ctx.beginPath();
      zArr.forEach((v, i) => (i ? ctx.lineTo(sx(i), sy(v)) : ctx.moveTo(sx(i), sy(v))));
      ctx.strokeStyle = T.red; ctx.lineWidth = 2.6; ctx.stroke();

      ctx.beginPath();
      aArr.forEach((v, i) => (i ? ctx.lineTo(sx(i), sy(v)) : ctx.moveTo(sx(i), sy(v))));
      ctx.strokeStyle = T.blue; ctx.lineWidth = 2.4; ctx.stroke();

      const zEnd = zArr[zArr.length - 1], aEnd = aArr[aArr.length - 1];
      const rawRatio = aEnd > 1e-12 ? zEnd / aEnd : 0;
      const ratio = rawRatio < 10 ? Number(rawRatio.toFixed(1)) : Math.round(rawRatio);

      // Bold drift-gap callout badge
      const badge = `${ratio.toLocaleString()}× DRIFT GAP`;
      ctx.font = `700 12px ${T.mono}`;
      const bw = ctx.measureText(badge).width + 20;
      rrect(ctx, pad.l + 14, pad.t + 14, bw, 28, 14);
      ctx.fillStyle = rgba(T.red, 0.12); ctx.fill();
      ctx.strokeStyle = T.red; ctx.lineWidth = 1.3; ctx.stroke();
      ctx.fillStyle = T.red; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(badge, pad.l + 14 + bw * 0.5, pad.t + 28);

      statusEl.innerHTML = `<span class="bad">${ratio.toLocaleString()}× drift gap</span> at σ=${dr.sigma.toExponential(0)}`;
      metricsEl.innerHTML = `
        <span>Model <b>${state.model}</b></span>
        <span>Loops <b>${dr.R}</b></span>
        <span class="bad">Zeros-only drift <b>${zEnd.toPrecision(3)}</b></span>
        <span class="blue">Active-only drift <b>${aEnd.toPrecision(3)}</b></span>
      `;
      voiceEl.innerHTML = `<b>Compounding leakage (${state.model}, σ = ${dr.sigma.toExponential(0)}):</b> Over ${dr.R} loops, noise inside exact zeros drifts to <b>${zEnd.toPrecision(3)}</b> versus <b>${aEnd.toPrecision(3)}</b> when perturbing active weights — a <b>${ratio.toLocaleString()}×</b> gap.`;
    }

    function draw() {
      bSw.setAttribute('aria-pressed', String(state.mode === 'sweep'));
      bDr.setAttribute('aria-pressed', String(state.mode === 'drift'));
      aPills.hidden = state.mode !== 'sweep';
      scrubRow.hidden = state.mode !== 'sweep';
      bAtkZ.setAttribute('aria-pressed', String(state.attack === 'zeros'));
      bAtkA.setAttribute('aria-pressed', String(state.attack === 'active'));

      [WW, WH] = lay.nar ? [400, 756] : [880, 418];
      stage.style.aspectRatio = `${WW} / ${WH}`;
      const ctx = prepCanvas(canvas, WW, WH);
      const T = readTokens();
      ctx.clearRect(0, 0, WW, WH);
      ctx.fillStyle = T.bg;
      ctx.fillRect(0, 0, WW, WH);

      const sw = Z.causal_sweeps[state.model] || Z.causal_sweeps.chains;
      const idx = clamp(state.sigmaIdx, 0, sw.zeros_only.length - 1);
      const sig = state.mode === 'sweep' ? sw.zeros_only[idx].sigma : (Z.loop_drift[state.model]?.sigma || 1e-6);
      const za = state.mode === 'sweep' ? sw.zeros_only[idx].acc : 0.0;
      const aa = state.mode === 'sweep' ? sw.active_only[idx].acc : 1.0;

      drawCircuitLeft(ctx, T, sig, za, aa);
      ctx.save();
      if (lay.nar) ctx.translate(-424, 416);
      if (state.mode === 'sweep') drawRightSweep(ctx, T);
      else drawRightDrift(ctx, T);
      ctx.restore();
      nameCanvas(canvas, state.mode === 'sweep'
        ? `The 6 by 8 W1 weight matrix of parity beside accuracy curves for ${state.model}. Accuracy falls at a smaller noise level when noise hits the exact zeros than when it hits the active weights.`
        : `The 6 by 8 W1 weight matrix of parity beside state drift per loop for ${state.model}. Noise in the exact zeros drifts further than noise in the active weights.`);

      legendEl.innerHTML = `
        <span class="bad"><i></i>Zeros punctured (insulation broken)</span>
        <span class="blue"><i></i>Active weights jittered (zeros intact)</span>
        <span class="amber"><i></i>High-voltage c5 (i²) rail</span>
        ${state.mode === 'sweep' ? '<span style="margin-left:auto;color:var(--fg4)">Scrub σ below to stress the dielectric</span>' : ''}
      `;
    }

    bSw.onclick = () => { state.mode = 'sweep'; fillModels(); draw(); };
    bDr.onclick = () => { state.mode = 'drift'; fillModels(); draw(); };
    bAtkZ.onclick = () => { state.attack = 'zeros'; draw(); };
    bAtkA.onclick = () => { state.attack = 'active'; draw(); };
    selMod.onchange = () => { state.model = selMod.value; draw(); };
    range.addEventListener('input', () => { state.sigmaIdx = parseInt(range.value, 10); draw(); });

    const inspect = ev => {
      const r = canvas.getBoundingClientRect();
      const x = (ev.clientX - r.left) * (WW / r.width);
      const y = (ev.clientY - r.top) * (WH / r.height);
      const col = Math.floor((x - matX) / cw);
      const row = Math.floor((y - matY) / ch);
      if (row >= 0 && row < 6 && col >= 0 && col < 8) {
        state.hoverCell = { r: row, c: col };
        const w = W1[row][col], g = G1[row][col];
        showTip(tip, stage, ev.clientX - r.left, ev.clientY - r.top, `
          <div class="t-head">W₁[c${row}, g${col}]</div>
          <div class="t-row"><span class="t-k">Weight</span><span class="t-v">${w === 0 ? '0.0 (exact insulator)' : w}</span></div>
          <div class="t-row"><span class="t-k">|∂L/∂W₁|</span><span class="t-v ${g > 1 ? 'bad' : 'good'}">${g.toFixed(4)}</span></div>
          <div class="t-row"><span class="t-k">Role</span><span class="t-v">${row === 5 ? 'Isolates i² high-voltage rail' : (w === 0 ? 'Channel barrier' : 'Active XOR gate')}</span></div>
        `);
        draw();
      } else {
        hideTip(tip);
        if (state.hoverCell) { state.hoverCell = null; draw(); }
      }
    };
    canvas.addEventListener('pointermove', inspect);
    canvas.addEventListener('pointerdown', inspect);
    canvas.addEventListener('pointerleave', ev => {
      if (ev.pointerType !== 'mouse') return; // a tap keeps its readout
      hideTip(tip);
      if (state.hoverCell) { state.hoverCell = null; draw(); }
    });

    if (io) io.observe(fig);
    ambientTickers.push({
      el: fig,
      fn: () => { draw(); },
    });

    controllers.set(fig.id, cmd => {
      if (cmd.mode) state.mode = cmd.mode;
      fillModels();
      if (cmd.model) { state.model = cmd.model; selMod.value = cmd.model; }
      draw();
    });

    fillModels();
    draw();
    redrawFns.push(draw);
  }

  // =========================================================================
  // FIGURE 4 (#lt-train): Real 29×29 Phong-Lit 3D PyTorch Loss Canyon + 3D Gradient Skyscrapers
  // =========================================================================
  function mountFig4(fig, D) {
    const shell = mountShell(fig);
    const TR = D.train;
    const L2 = TR.landscape_2d;

    const state = {
      view: 'canyon',    // 'canyon' | 'grad' | 'basin'
      yaw: -0.68,
      pitch: 0.54,
      gradYaw: -0.62,
      gradPitch: 0.56,
      replayT: 11,       // path index in [0..11]
      replaying: false,
    };

    const bar = el('div', 'lt-bar');
    const gL = el('div', 'lt-bar-group');
    const pills = el('div', 'lt-pills');
    const bCan = el('button', '', '1. 3D Loss Canyon & OOD');
    const bGrd = el('button', '', '2. 3D Gradient Skyscrapers');
    const bBas = el('button', '', '3. Recovery Basin');
    pills.append(bCan, bGrd, bBas);

    const btnReplay = el('button', 'lt-btn primary', '▶ Replay Adam');
    gL.append(pills, btnReplay);
    const statusEl = el('div', 'lt-status');
    bar.append(gL, statusEl);

    const legendEl = el('div', 'lt-legend');
    const stage = el('div', 'lt-stage');
    const canvas = el('canvas', 'lt-canvas orbitable');
    stage.append(canvas);

    const foot = el('div', 'lt-foot');
    const metricsEl = el('div', 'lt-metrics');
    const voiceEl = el('p', 'lt-voice');
    foot.append(metricsEl, voiceEl);

    shell.append(bar, legendEl, stage, foot);

    announceControls(fig, shell, statusEl);

    let WW = 880, WH = 452;
    const SH = 330; // height of the 3D scene when the panels stack
    const lay = watchNarrow(stage, () => draw());

    // Bilinear surface height lookup z(a, b) from REAL PyTorch 29×29 loss grid!
    const aMin = L2.alphas[0], aMax = L2.alphas[L2.alphas.length - 1];
    const bMin = L2.betas[0], bMax = L2.betas[L2.betas.length - 1];
    const nG = L2.alphas.length;
    function sampleLoss(a, b) {
      const ua = clamp((a - aMin) / (aMax - aMin), 0, 1) * (nG - 1);
      const ub = clamp((b - bMin) / (bMax - bMin), 0, 1) * (nG - 1);
      const ia = Math.min(nG - 2, Math.floor(ua)), fa = ua - ia;
      const ib = Math.min(nG - 2, Math.floor(ub)), fb = ub - ib;
      const v00 = L2.loss[ib][ia], v10 = L2.loss[ib][ia + 1];
      const v01 = L2.loss[ib + 1][ia], v11 = L2.loss[ib + 1][ia + 1];
      return lerp(lerp(v00, v10, fa), lerp(v01, v11, fa), fb);
    }

    function toWorldCanyon(a, b, lossVal) {
      const wx = ((clamp(a, aMin, aMax) - aMin) / (aMax - aMin)) * 2.4 - 1.2;
      const wy = ((clamp(b, bMin, bMax) - bMin) / (bMax - bMin)) * 2.4 - 1.2;
      const wz = clamp((lossVal - 0.22) / 3.4, 0, 1.28) * 1.15 - 0.42;
      return [wx, wy, wz];
    }

    function draw3DCanyonAndOOD(ctx, T) {
      const cam = lay.nar ? makeCam(state.yaw, state.pitch, 184, 182, 98, 7.6) : makeCam(state.yaw, state.pitch, 255, 250, 134, 7.6);
      ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
      ctx.font = `600 10.5px ${T.mono}`; ctx.fillStyle = T.fg3;
      ctx.fillText(lay.nar ? '29×29 PYTORCH LOSS CANYON AROUND W*' : 'REAL 29×29 PYTORCH BPTT LOSS CANYON AROUND W* (DRAG TO ORBIT)', 16, 22);

      drawPlinthShadow(ctx, -1.26, 1.26, -1.26, 1.26, -0.52, cam, T.dark);

      // Project 29×29 grid
      const pts = [];
      for (let ib = 0; ib < nG; ib++) {
        const row = [];
        for (let ia = 0; ia < nG; ia++) {
          const lossV = L2.loss[ib][ia];
          const [wx, wy, wz] = toWorldCanyon(L2.alphas[ia], L2.betas[ib], lossV);
          row.push({ wx, wy, wz, lossV, p: proj3D(wx, wy, wz, cam) });
        }
        pts.push(row);
      }

      const quads = [];
      for (let ib = 0; ib < nG - 1; ib++) {
        for (let ia = 0; ia < nG - 1; ia++) {
          const q00 = pts[ib][ia], q10 = pts[ib][ia + 1], q11 = pts[ib + 1][ia + 1], q01 = pts[ib + 1][ia];
          const avgL = (q00.lossV + q10.lossV + q11.lossV + q01.lossV) * 0.25;
          const depth = (q00.p.depth + q10.p.depth + q11.p.depth + q01.p.depth) * 0.25;
          // World-space surface normal
          const dzdx = ((q10.wz + q11.wz) - (q00.wz + q01.wz)) * 0.5 / (2.4 / (nG - 1));
          const dzdy = ((q01.wz + q11.wz) - (q00.wz + q10.wz)) * 0.5 / (2.4 / (nG - 1));
          const nx = -dzdx, ny = -dzdy, nz = 1.0;
          const nl = Math.hypot(nx, ny, nz);
          const ndl = clamp((nx * LIGHT[0] + ny * LIGHT[1] + nz * LIGHT[2]) / nl, 0, 1);
          const spec = Math.pow(clamp((nx * HALF_V[0] + ny * HALF_V[1] + nz * HALF_V[2]) / nl, 0, 1), 16) * 0.36;
          quads.push({ pts: [q00.p, q10.p, q11.p, q01.p], avgL, depth, ndl, spec });
        }
      }
      quads.sort((a, b) => a.depth - b.depth);

      // Sunlit Phong coloring: emerald canyon floor -> sapphire slope -> violet-crimson cliff!
      const cVal = hexRgb(T.good);
      const cMid = T.dark ? [44, 118, 214] : [36, 126, 218];
      const cHi = T.dark ? [178, 66, 120] : [148, 56, 124];
      const cPeak = hexRgb(T.red);

      for (let i = 0; i < quads.length; i++) {
        const q = quads[i];
        const u = clamp((q.avgL - 0.24) / 3.3, 0, 1);
        let rgb;
        if (u < 0.08) rgb = mixRgb(cVal, T.dark ? [46, 168, 138] : [132, 224, 194], u / 0.08);
        else if (u < 0.42) rgb = mixRgb(T.dark ? [46, 152, 162] : [148, 210, 240], cMid, (u - 0.08) / 0.34);
        else if (u < 0.72) rgb = mixRgb(cMid, cHi, (u - 0.42) / 0.30);
        else rgb = mixRgb(cHi, cPeak, (u - 0.72) / 0.28);

        const isContour = Math.abs(u * 8 - Math.round(u * 8)) < 0.085 && u > 0.05;
        const sh = T.dark ? (0.50 + q.ndl * 0.58) : (0.64 + q.ndl * 0.48);
        const r = clamp(rgb[0] * sh + q.spec * 235 + (isContour ? 42 : 0), 0, 255) | 0;
        const g = clamp(rgb[1] * sh + q.spec * 235 + (isContour ? 42 : 0), 0, 255) | 0;
        const b = clamp(rgb[2] * sh + q.spec * 235 + (isContour ? 42 : 0), 0, 255) | 0;

        ctx.beginPath();
        ctx.moveTo(q.pts[0].sx, q.pts[0].sy); ctx.lineTo(q.pts[1].sx, q.pts[1].sy);
        ctx.lineTo(q.pts[2].sx, q.pts[2].sy); ctx.lineTo(q.pts[3].sx, q.pts[3].sy);
        ctx.closePath();
        ctx.fillStyle = `rgb(${r},${g},${b})`;
        ctx.fill();
        ctx.strokeStyle = isContour ? 'rgba(255,255,255,0.42)' : 'rgba(255,255,255,0.08)';
        ctx.lineWidth = isContour ? 0.85 : 0.38;
        ctx.stroke();
      }

      // Draw real PyTorch Masked & Dense Adam trajectories riding right atop the 3D surface!
      const maxIdx = clamp(Math.floor(state.replayT), 0, L2.masked_path.length - 1);
      const frac = clamp(state.replayT - maxIdx, 0, 1);

      const draw3DPath = (pathArr, col) => {
        const screenPts = [];
        for (let i = 0; i <= maxIdx; i++) {
          const pt = pathArr[i];
          const surfL = sampleLoss(pt.a, pt.b);
          const [wx, wy, wz] = toWorldCanyon(pt.a, pt.b, surfL);
          screenPts.push(proj3D(wx, wy, wz + 0.045, cam));
        }
        if (maxIdx < pathArr.length - 1 && frac > 0.01) {
          const p0 = pathArr[maxIdx], p1 = pathArr[maxIdx + 1];
          const a = lerp(p0.a, p1.a, frac), b = lerp(p0.b, p1.b, frac);
          const [wx, wy, wz] = toWorldCanyon(a, b, sampleLoss(a, b));
          screenPts.push(proj3D(wx, wy, wz + 0.045, cam));
        }
        if (screenPts.length >= 2) {
          ctx.beginPath();
          screenPts.forEach((p, i) => (i ? ctx.lineTo(p.sx, p.sy) : ctx.moveTo(p.sx, p.sy)));
          ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4.4; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke();
          ctx.strokeStyle = col; ctx.lineWidth = 2.4; ctx.stroke();
        }
        const tipP = screenPts[screenPts.length - 1];
        const pulse = 9.5 + Math.sin(ambientTime * 3.8) * 2.5;
        ctx.beginPath(); ctx.arc(tipP.sx, tipP.sy, pulse, 0, Math.PI * 2);
        ctx.fillStyle = rgba(col, 0.25); ctx.fill();
        ctx.beginPath(); ctx.arc(tipP.sx, tipP.sy, 5.4, 0, Math.PI * 2);
        ctx.fillStyle = col; ctx.fill();
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2; ctx.stroke();
        return tipP;
      };

      const pMask = draw3DPath(L2.masked_path, T.good);
      const pDense = draw3DPath(L2.dense_path, T.red);

      // W* origin pin + clean non-overlapping axis labels
      const w0 = toWorldCanyon(0, 0, sampleLoss(0, 0));
      const pW0 = proj3D(w0[0], w0[1], w0[2] + 0.06, cam);
      haloText(ctx, 'W*', pW0.sx - 12, pW0.sy - 10, T.fg, T.bg, 'center', `700 11px ${T.mono}`);
      const near = Math.hypot(pMask.sx - pDense.sx, pMask.sy - pDense.sy) < 60;
      if (!near) haloText(ctx, 'Masked (valley)', pMask.sx + 8, pMask.sy + 14, T.good, T.bg, 'left', `700 10px ${T.mono}`);
      if (!near) haloText(ctx, 'Dense (cliff)', pDense.sx, pDense.sy - 14, T.red, T.bg, 'center', `700 10px ${T.mono}`);

      // Axis labels placed cleanly on outer edges of the canyon plinth
      const pAxA = proj3D(1.18, -1.24, -0.35, cam);
      const pAxB = proj3D(-0.82, 1.36, -0.1, cam);
      haloText(ctx, 'α: active descent →', pAxA.sx, pAxA.sy - 6, T.fg2, T.bg, 'center', `600 10px ${T.mono}`);
      haloText(ctx, 'β: zero-wall cliff ↗', pAxB.sx, pAxB.sy + 14, T.red, T.bg, 'center', `600 10px ${T.mono}`);

      // -----------------------------------------------------------------------
      // Right Panel (x = 520..864): Top = PyTorch Accuracy Curves, Bottom = OOD n=16,32,64
      // -----------------------------------------------------------------------
      const rx = 524, rw = 340;
      ctx.save();
      if (lay.nar) ctx.translate(-508, SH);
      // Top chart (y = 42..204)
      ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
      ctx.font = `600 11px ${T.sans}`; ctx.fillStyle = T.fg;
      ctx.fillText('PyTorch BPTT Accuracy (200 Adam steps)', rx, 24);

      const cx0 = rx + 34, cw = rw - 42, cy0 = 42, ch = 148;
      const csx = st => cx0 + (st / 200) * cw;
      const csy = acc => cy0 + (1 - clamp((acc - 0.4) / 0.65, 0, 1)) * ch;

      [0.5, 0.75, 1.0].forEach(v => {
        const y = csy(v);
        ctx.beginPath(); ctx.moveTo(cx0, y); ctx.lineTo(cx0 + cw, y);
        ctx.strokeStyle = T.line; ctx.lineWidth = 0.85; ctx.stroke();
        ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
        ctx.font = `500 9.5px ${T.mono}`; ctx.fillStyle = T.fg4;
        ctx.fillText(`${Math.round(v * 100)}%`, cx0 - 6, y);
      });
      [0, 100, 200].forEach(s => {
        ctx.textAlign = 'center'; ctx.textBaseline = 'top';
        ctx.font = `500 9.5px ${T.mono}`; ctx.fillStyle = T.fg4;
        ctx.fillText(s ? String(s) : 'step 0', csx(s), cy0 + ch + 6);
      });

      const plotTr = (key, col, dash) => {
        const h = TR.trajectories[key].history;
        ctx.save();
        if (dash) ctx.setLineDash(dash);
        ctx.beginPath();
        h.forEach((p, i) => (i ? ctx.lineTo(csx(p.step), csy(p.acc)) : ctx.moveTo(csx(p.step), csy(p.acc))));
        ctx.strokeStyle = col; ctx.lineWidth = 2.2; ctx.lineJoin = 'round'; ctx.stroke();
        ctx.restore();
      };
      plotTr('masked_wstar_3e3', T.good);
      plotTr('dense_wstar_1e4', T.amber, [5, 3]);
      plotTr('dense_wstar_10x', rgba(T.red, 0.75), [3, 3]);
      plotTr('dense_wstar_3e3', T.red);

      // Synced step line with 3D canyon replay
      const curStep = L2.masked_path[maxIdx].step;
      ctx.save(); ctx.setLineDash([2, 2]);
      ctx.beginPath(); ctx.moveTo(csx(curStep), cy0); ctx.lineTo(csx(curStep), cy0 + ch);
      ctx.strokeStyle = rgba(T.fg, 0.35); ctx.lineWidth = 1.1; ctx.stroke();
      ctx.restore();

      haloText(ctx, 'Masked 3e-3: 100%', csx(100), csy(1.0) - 9, T.good, T.bg, 'center', `600 9.5px ${T.mono}`);
      haloText(ctx, 'Dense 3e-3, 10×', csx(97), csy(0.7), T.red, T.bg, 'center', `600 9.5px ${T.mono}`);
      haloText(ctx, 'Dense 1e-4', csx(177), csy(0.8), T.amber, T.bg, 'center', `600 9.5px ${T.mono}`);

      // Bottom Card: OOD Length Extrapolation Bars (y = 228..434)
      rrect(ctx, rx, 228, rw, 206, 11);
      ctx.fillStyle = rgba(T.subtle, 0.45); ctx.fill();
      ctx.strokeStyle = T.line; ctx.lineWidth = 1; ctx.stroke();

      ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
      ctx.font = `600 10.5px ${T.mono}`; ctx.fillStyle = T.fg3;
      ctx.fillText('OOD LENGTH GENERALIZATION (AFTER 200 STEPS)', rx + 13, 249);
      ctx.font = `400 10.5px ${T.sans}`; ctx.fillStyle = T.fg3;
      ctx.fillText('Dense lr=1e-4 looks fine at n=16, then crashes on n=32.', rx + 13, 266);

      const ood = TR.ood_length_check;
      const groups = [
        { k: 'n16', lbl: 'n = 16 (train)' },
        { k: 'n32', lbl: 'n = 32 (2× OOD)' },
        { k: 'n64', lbl: 'n = 64 (4× OOD)' },
      ];
      const by0 = 286, bhMax = 104;
      groups.forEach((g, gi) => {
        const gx = rx + 24 + gi * 106;
        const vals = [
          { v: ood.masked_3e3[g.k], col: T.good },
          { v: ood.dense_1e4[g.k], col: ood.dense_1e4[g.k] > 0.9 ? T.amber : T.red },
          { v: ood.dense_3e3[g.k], col: rgba(T.red, 0.55) },
        ];
        vals.forEach((b, bi) => {
          const bx = gx + bi * 26;
          const bh = Math.max(8, b.v * bhMax);
          rrect(ctx, bx, by0 + bhMax - bh, 20, bh, 4);
          ctx.fillStyle = b.col; ctx.fill();
          ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
          ctx.font = `700 8.5px ${T.mono}`; ctx.fillStyle = b.col;
          ctx.fillText(`${Math.round(b.v * 100)}`, bx + 10, by0 + bhMax - bh - 4);
        });
        ctx.textAlign = 'center'; ctx.textBaseline = 'top';
        ctx.font = `600 9.5px ${T.mono}`; ctx.fillStyle = T.fg2;
        ctx.fillText(g.lbl, gx + 36, by0 + bhMax + 8);
      });
      ctx.restore();
      nameCanvas(canvas, '3D loss surface around the hand-written weights, with accuracy over 200 Adam steps and accuracy at 16, 32 and 64 bits. Masked Adam stays at 100% at every length; dense Adam at learning rate 1e-4 drops to 48% at 32 bits.');

      const dp = L2.dense_path[maxIdx], mp = L2.masked_path[maxIdx];
      legendEl.innerHTML = `
        <span class="good"><i></i>Masked Adam (stays in the valley, β = 0)</span>
        <span class="bad"><i></i>Dense Adam (climbs the cliff on step 1)</span>
        <span class="amber"><i></i>Dense lr=1e-4 (breaks OOD n=32)</span>
        <span style="margin-left:auto;color:var(--fg4)">Drag 3D canyon to orbit</span>
      `;
      statusEl.innerHTML = `Step <b>${curStep}</b> · Masked <span class="good">100%</span> vs Dense <span class="bad">${Math.round(dp.acc * 100)}%</span>`;
      metricsEl.innerHTML = `
        <span class="good">Masked loss <b>${mp.loss.toFixed(3)}</b> (β = 0)</span>
        <span class="bad">Dense loss <b>${dp.loss.toFixed(3)}</b> (β = ${dp.b.toFixed(4)})</span>
        <span>Zero-wall grad share <b>99.995%</b></span>
      `;
      voiceEl.innerHTML = `<b>Real 29×29 PyTorch BPTT landscape:</b> Along the active direction <code>α</code> (with exact zeros frozen at <code>β = 0</code>), loss slopes down a valley (<code>0.313 → 0.200</code>, 100% accuracy on <code>n = 16, 32, 64</code>). Stepping off <code>β = 0</code> sends dense Adam up the cliff on step 1.`;
    }

    function draw3DGradSkyscrapers(ctx, T) {
      const G = TR.parity_grad;
      const cam = lay.nar ? makeCam(state.gradYaw, state.gradPitch, 186, 188, 88, 7.6) : makeCam(state.gradYaw, state.gradPitch, 276, 266, 134, 7.6);
      ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
      ctx.font = `600 10.5px ${T.mono}`; ctx.fillStyle = T.fg3;
      ctx.fillText(lay.nar ? '|∂L/∂W₁| AT W* (DRAG TO ORBIT)' : '3D GRADIENT SKYSCRAPERS |∂L/∂W₁| AT W* (DRAG TO ORBIT)', 16, 22);

      drawPlinthShadow(ctx, -1.42, 1.42, -1.16, 1.16, -0.58, cam, T.dark);

      const queue = [];
      const slateRgb = T.dark ? [54, 58, 66] : [224, 226, 230];
      const blueRgb = hexRgb(T.blue);
      const redRgb = hexRgb(T.red);
      const amberRgb = hexRgb(T.amber);
      pushBox3D(queue, -1.36, 1.36, -1.08, 1.08, -0.52, -0.44, slateRgb, cam, { dark: T.dark, strokeAlpha: 0.16 });

      const maxG = Math.max(...G.w1_grad_abs.flat());
      for (let r = 0; r < 6; r++) {
        for (let c = 0; c < 8; c++) {
          const val = G.w1_vals[r][c];
          const gr = G.w1_grad_abs[r][c];
          const x0 = -1.24 + c * 0.31 + 0.03;
          const x1 = x0 + 0.25;
          const y0 = -0.96 + r * 0.32 + 0.03;
          const y1 = y0 + 0.26;
          // Linear-plus-mild-root height so 32.3 towers dramatically over 0.1!
          const h = 0.035 + Math.pow(gr / maxG, 0.72) * 1.48;
          const isZero = val === 0;
          const col = !isZero ? blueRgb : (gr > 5 ? redRgb : (gr > 0.5 ? amberRgb : slateRgb));
          pushBox3D(queue, x0, x1, y0, y1, -0.44, -0.44 + h, col, cam, { dark: T.dark, spec: gr > 5 ? 0.42 : 0.18 });
        }
      }
      flushQuads(ctx, queue);

      // Halo annotations cleanly separated from the blazing c5 skyscrapers
      const pPeak = proj3D(-0.46, 0.78, 1.18, cam);
      haloText(ctx, 'c5 (i²) exact zeros: |∂L/∂W₁| = 32.3!', pPeak.sx, pPeak.sy - 10, T.red, T.bg, 'center', `700 10.5px ${T.mono}`);
      const pActBase = proj3D(-0.98, -0.58, -0.34, cam);
      const pActLbl = proj3D(-1.12, -0.68, 0.34, cam);
      ctx.save(); ctx.setLineDash([2, 2]);
      ctx.beginPath(); ctx.moveTo(pActBase.sx, pActBase.sy); ctx.lineTo(pActLbl.sx, pActLbl.sy + 8);
      ctx.strokeStyle = rgba(T.blue, 0.65); ctx.lineWidth = 1.2; ctx.stroke();
      ctx.restore();
      haloText(ctx, lay.nar ? 'Active: ~0.1' : 'Active XOR weights: ~0.1', Math.max(lay.nar ? 48 : 84, pActLbl.sx), pActLbl.sy, T.blue, T.bg, 'center', `700 10px ${T.mono}`);

      // Right Panel: Per-Matrix Gradient Breakdown (x = 556..864)
      const rx = 556, rw = 308;
      ctx.save();
      if (lay.nar) ctx.translate(-524, SH - 14);
      rrect(ctx, rx, 20, rw, 412, 11);
      ctx.fillStyle = rgba(T.subtle, 0.45); ctx.fill();
      ctx.strokeStyle = T.line; ctx.lineWidth = 1; ctx.stroke();

      ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
      ctx.font = `600 10.5px ${T.mono}`; ctx.fillStyle = T.fg3;
      ctx.fillText('GRADIENT NORM BY WEIGHT MATRIX', rx + 14, 42);

      // Big KPI callout
      rrect(ctx, rx + 14, 54, rw - 28, 66, 8);
      ctx.fillStyle = rgba(T.red, 0.09); ctx.fill();
      ctx.strokeStyle = rgba(T.red, 0.35); ctx.lineWidth = 1; ctx.stroke();
      ctx.font = `700 22px ${T.mono}`; ctx.fillStyle = T.red;
      ctx.fillText(`${G.zero_energy_pct.toFixed(3)}%`, rx + 24, 86);
      ctx.font = `500 10.5px ${T.sans}`; ctx.fillStyle = T.fg2;
      ctx.fillText(`of ||∇L||² hits exact zeros (${G.zero_to_active_ratio}× norm ratio)`, rx + 24, 107);

      const mats = G.per_matrix.filter(m => m.grad_zeros + m.grad_nz > 0.001)
        .sort((a, b) => (b.grad_zeros + b.grad_nz) - (a.grad_zeros + a.grad_nz));
      mats.slice(0, 7).forEach((m, i) => {
        const y = 148 + i * 38;
        ctx.textAlign = 'left';
        ctx.font = `600 10.5px ${T.mono}`; ctx.fillStyle = T.fg;
        ctx.fillText(m.name, rx + 14, y);
        ctx.textAlign = 'right';
        ctx.font = `600 10px ${T.mono}`; ctx.fillStyle = m.grad_zeros > m.grad_nz ? T.red : T.blue;
        ctx.fillText(`0s: ${m.grad_zeros.toFixed(2)} · nz: ${m.grad_nz.toFixed(2)}`, rx + rw - 14, y);
        const bw = rw - 28;
        rrect(ctx, rx + 14, y + 6, bw, 9, 4.5);
        ctx.fillStyle = T.bg; ctx.fill();
        const wZ = clamp(m.grad_zeros / 64, 0, 1) * bw;
        if (wZ > 1) {
          rrect(ctx, rx + 14, y + 6, Math.max(4, wZ), 9, 4.5);
          ctx.fillStyle = T.red; ctx.fill();
        }
        const wA = clamp(m.grad_nz / 64, 0, 1) * bw;
        if (wA > 0.5) {
          rrect(ctx, rx + 14 + wZ, y + 6, Math.max(3, wA), 9, 4.5);
          ctx.fillStyle = T.blue; ctx.fill();
        }
      });
      ctx.restore();
      nameCanvas(canvas, '3D bars of gradient size for each W1 weight. The tallest, up to 32.3, stand on exact zeros in the i-squared row; active weights are near 0.1.');

      legendEl.innerHTML = `
        <span class="bad"><i></i>Exact zero weights (|∂L/∂W₁| up to 32.3 on row c5)</span>
        <span class="blue"><i></i>Active XOR weights (|∂L/∂W₁| ≈ 0.1)</span>
        <span style="margin-left:auto;color:var(--fg4)">Drag 3D towers to orbit</span>
      `;
      statusEl.innerHTML = `<span class="bad">||g_zero|| = 64.53</span> vs <span class="blue">||g_active|| = 0.45</span>`;
      metricsEl.innerHTML = `
        <span class="bad">Zero gradient share <b>99.995%</b></span>
        <span>Zero/active norm ratio <b>142.7×</b></span>
        <span>Game of Life ratio <b>6.6× (97.8%)</b></span>
      `;
      voiceEl.innerHTML = `<b>Why Adam explodes on Step 1:</b> Because the high-voltage <code>c5 (i²)</code> wire sits directly beside active XOR neurons in <code>W₁</code>, <b>99.995%</b> of squared gradient energy blasts straight into exact zeros — towering 142.7× above every active weight combined.`;
    }

    function drawBasin(ctx, T) {
      const B = TR.recovery_basin;
      const pad = lay.nar ? { l: 44, r: 20, t: 48, b: 126 } : { l: 74, r: 34, t: 48, b: 56 };
      const pw = WW - pad.l - pad.r, ph = WH - pad.t - pad.b;
      const i4 = B.sigmas.indexOf(0.001);
      const sx = i => pad.l + (i / (B.sigmas.length - 1)) * pw;
      const sy = a => pad.t + (1 - clamp((a - 0.4) / 0.65, 0, 1)) * ph;

      ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
      ctx.font = `600 11.5px ${T.sans}`; ctx.fillStyle = T.fg;
      ctx.fillText(lay.nar ? 'Recovery Basin (PyTorch BPTT)' : 'Active-Weight Perturbation & Recovery Basin (PyTorch BPTT)', pad.l, 26);

      // Healing shaded region (sigma <= 0.001)
      const xHeal = sx(i4);
      rrect(ctx, pad.l, pad.t, xHeal - pad.l, ph, 6);
      ctx.fillStyle = rgba(T.good, 0.065); ctx.fill();
      ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.font = `700 10px ${T.mono}`; ctx.fillStyle = T.good;
      ctx.fillText(lay.nar ? 'HEALS (≤ 0.001)' : 'MASKED ADAM HEALING BASIN (≤ 0.001)', pad.l + 10, pad.t + ph - 20);

      // Grid
      [0.5, 0.75, 1.0].forEach(v => {
        const y = sy(v);
        ctx.beginPath(); ctx.moveTo(pad.l, y); ctx.lineTo(pad.l + pw, y);
        ctx.strokeStyle = T.line; ctx.lineWidth = 0.85; ctx.stroke();
        ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
        ctx.font = `500 10px ${T.mono}`; ctx.fillStyle = T.fg4;
        ctx.fillText(`${Math.round(v * 100)}%`, pad.l - 8, y);
      });
      B.sigmas.forEach((s, i) => {
        ctx.textAlign = 'center'; ctx.textBaseline = 'top';
        ctx.font = `500 10px ${T.mono}`; ctx.fillStyle = T.fg4;
        ctx.fillText(s === 0 ? '0' : s.toString(), sx(i), pad.t + ph + 10);
      });
      ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
      ctx.font = `600 11px ${T.sans}`; ctx.fillStyle = T.fg3;
      ctx.fillText(lay.nar ? 'Relative damage σ on active weights' : 'Initial relative Gaussian damage σ on active weights around W*', pad.l + pw * 0.5, pad.t + ph + 45);

      const line = (arr, field, col, lw, dash) => {
        ctx.save();
        if (dash) ctx.setLineDash(dash);
        ctx.beginPath();
        arr.forEach((p, i) => (i ? ctx.lineTo(sx(i), sy(p[field])) : ctx.moveTo(sx(i), sy(p[field]))));
        ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.lineJoin = 'round'; ctx.stroke();
        ctx.restore();
      };
      line(B.masked, 'init_acc', T.fg4, 1.6, [4, 3]);
      line(B.dense, 'final_acc', T.red, 2.4);
      line(B.masked, 'final_acc', T.good, 2.8);

      // Healing arrow at sigma = 0.001
      if (i4 >= 0) {
        const ax = sx(i4);
        const yInit = sy(B.masked[i4].init_acc), yFin = sy(B.masked[i4].final_acc);
        ctx.beginPath(); ctx.moveTo(ax, yInit - 4); ctx.lineTo(ax, yFin + 8);
        ctx.strokeStyle = T.good; ctx.lineWidth = 2.4; ctx.stroke();
        drawArrow(ctx, ax, yFin + 6, -Math.PI / 2, 7, T.good);
        haloText(ctx, `Heals ${Math.round(B.masked[i4].init_acc * 100)}% → 100%!`, ax + 10, (yInit + yFin) * 0.5, T.good, T.bg, 'left', `700 10.5px ${T.mono}`);
      }

      // Dots
      B.masked.forEach((p, i) => {
        ctx.beginPath(); ctx.arc(sx(i), sy(p.final_acc), 4.5, 0, Math.PI * 2);
        ctx.fillStyle = T.good; ctx.fill(); ctx.strokeStyle = T.bg; ctx.lineWidth = 1.6; ctx.stroke();
        ctx.beginPath(); ctx.arc(sx(i), sy(B.dense[i].final_acc), 4, 0, Math.PI * 2);
        ctx.fillStyle = T.red; ctx.fill(); ctx.strokeStyle = T.bg; ctx.lineWidth = 1.6; ctx.stroke();
      });

      // Wide random baseline note card cleanly top-right
      const nx = pad.l + pw - (lay.nar ? 282 : 270), ny = lay.nar ? pad.t + ph + 62 : pad.t + 14;
      rrect(ctx, nx, ny, 256, 52, 8);
      ctx.fillStyle = rgba(T.subtle, 0.85); ctx.fill();
      ctx.strokeStyle = T.line2; ctx.lineWidth = 1; ctx.stroke();
      ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
      ctx.font = `600 10px ${T.mono}`; ctx.fillStyle = T.fg2;
      ctx.fillText('FROM RANDOM INIT (8,642 PARAMS)', nx + 12, ny + 19);
      ctx.font = `400 10.5px ${T.sans}`; ctx.fillStyle = T.fg3;
      ctx.fillText('Wide Pre-LN AdamW stalls at ≤ 67% on 4-bit', nx + 12, ny + 37);

      legendEl.innerHTML = `
        <span class="good"><i></i>Masked Adam final accuracy</span>
        <span class="bad"><i></i>Dense Adam final accuracy</span>
        <span class="dash"><i></i>Initial accuracy before Adam</span>
      `;
      statusEl.innerHTML = `<span class="good">Heals 82% → 100%</span> at σ = 0.001`;
      metricsEl.innerHTML = `
        <span class="good">Recovery radius <b>σ ≤ 0.001</b></span>
        <span class="bad">Basin cliff <b>σ = 0.002</b></span>
        <span>Random 8,642p baseline <b>≤ 67% (4-bit)</b></span>
      `;
      voiceEl.innerHTML = `<b>Narrow local recovery basin:</b> With exact zeros frozen, Masked Adam repairs damaged active weights from <b>82% back to 100%</b> at <code>σ = 0.001</code> before the basin collapses sharply at <code>σ = 0.002</code>. Dense Adam collapses even at <code>σ = 0</code>.`;
      nameCanvas(canvas, 'Accuracy after 200 Adam steps against initial damage. Masked Adam recovers from 82% to 100% at sigma 0.001 and fails by 0.002; dense Adam ends near 50% everywhere.');
    }

    function draw() {
      bCan.setAttribute('aria-pressed', String(state.view === 'canyon'));
      bGrd.setAttribute('aria-pressed', String(state.view === 'grad'));
      bBas.setAttribute('aria-pressed', String(state.view === 'basin'));
      btnReplay.hidden = state.view !== 'canyon';
      btnReplay.textContent = state.replaying ? '❚❚ Replaying' : '▶ Replay Adam';
      canvas.classList.toggle('orbitable', state.view !== 'basin');

      [WW, WH] = lay.nar ? [372, state.view === 'basin' ? 452 : SH + 444] : [880, 452];
      stage.style.aspectRatio = `${WW} / ${WH}`;
      const ctx = prepCanvas(canvas, WW, WH);
      const T = readTokens();
      ctx.clearRect(0, 0, WW, WH);
      ctx.fillStyle = T.bg;
      ctx.fillRect(0, 0, WW, WH);

      if (state.view === 'canyon') draw3DCanyonAndOOD(ctx, T);
      else if (state.view === 'grad') draw3DGradSkyscrapers(ctx, T);
      else drawBasin(ctx, T);
    }

    bCan.onclick = () => { state.view = 'canyon'; draw(); };
    bGrd.onclick = () => { state.view = 'grad'; draw(); };
    bBas.onclick = () => { state.view = 'basin'; draw(); };
    btnReplay.onclick = () => {
      if (state.replaying) { state.replaying = false; draw(); return; }
      state.replayT = 0;
      state.replaying = true;
      draw();
    };

    const orbitProxy = {
      get yaw() { return state.view === 'grad' ? state.gradYaw : state.yaw; },
      set yaw(v) { if (state.view === 'grad') state.gradYaw = v; else state.yaw = v; },
      get pitch() { return state.view === 'grad' ? state.gradPitch : state.pitch; },
      set pitch(v) { if (state.view === 'grad') state.gradPitch = v; else state.pitch = v; },
    };
    attachOrbit(canvas, () => [WW, WH], orbitProxy, draw, {
      canOrbit: (x, y) => state.view !== 'basin' && (lay.nar ? y < SH : x < (state.view === 'grad' ? 545 : 515)),
    });

    if (io) io.observe(fig);
    ambientTickers.push({
      el: fig,
      playing: () => state.replaying,
      fn: (_t, dt) => {
        if (state.view === 'canyon') {
          if (state.replaying) {
            state.replayT += dt * 3.2;
            if (state.replayT >= L2.masked_path.length - 1) {
              state.replayT = L2.masked_path.length - 1;
              state.replaying = false;
            }
          }
          draw(); // keep subtle beacon pulse alive
        }
      },
    });

    controllers.set(fig.id, cmd => {
      if (cmd.view) state.view = cmd.view;
      draw();
    });

    draw();
    redrawFns.push(draw);
  }

  // =========================================================================
  // FIGURE 5 (#lt-maze): Float32 Surgical Autopsy + 7-Size Matrix + Live Snake Race
  // =========================================================================
  function mountFig5(fig, D) {
    const shell = mountShell(fig);
    const MZ = D.maze;
    const RES = MZ.rescue;

    const state = {
      tab: 'rescue',          // 'rescue' | 'matrix' | 'snake'
      stageKey: 'half_fix_f32', // start on Trap 2 so the dramatic +15.625 deadlock & 1/256 snap shine!
      maskNl: false,
      scrubX: 0.0,
      snakeProg: 1.0,
      snakeRacing: false,
    };

    const bar = el('div', 'lt-bar');
    const gL = el('div', 'lt-bar-group');
    const tPills = el('div', 'lt-pills');
    const bRes = el('button', '', '1. Float32 Autopsy');
    const bMat = el('button', '', '2. Generalization (7 Sizes)');
    const bSnk = el('button', '', '3. Snake Loop Race');
    tPills.append(bRes, bMat, bSnk);

    const stagePills = el('div', 'lt-pills');
    const stDefs = [
      ['orig_f64', 'Orig FP64'],
      ['orig_f32', 'Trap 1 (FP32)'],
      ['half_fix_f32', 'Trap 2 (Fix 1)'],
      ['maze_891_f32', '891w Fixed ✓'],
    ];
    const stBtns = stDefs.map(([k, lbl]) => {
      const b = el('button', '', lbl);
      b.dataset.k = k;
      b.onclick = () => { state.stageKey = k; update(); };
      stagePills.append(b);
      return b;
    });

    const btnNl = el('button', 'lt-btn', "Mask '\\n': OFF");
    btnNl.onclick = () => { state.maskNl = !state.maskNl; update(); };

    const btnRace = el('button', 'lt-btn primary', '▶ Replay Race');
    btnRace.onclick = () => { state.snakeProg = 0; state.snakeRacing = true; update(); };

    gL.append(tPills, stagePills, btnNl, btnRace);
    const statusEl = el('div', 'lt-status');
    bar.append(gL, statusEl);

    const legendEl = el('div', 'lt-legend');

    const stage = el('div', 'lt-stage');
    const canvas = el('canvas', 'lt-canvas');
    const matWrap = el('div', 'lt-matrix-wrap');
    matWrap.hidden = true;
    stage.append(canvas, matWrap);

    const batBar = el('div', 'lt-battery');
    const foot = el('div', 'lt-foot');
    const voiceEl = el('p', 'lt-voice');
    foot.append(voiceEl);

    shell.append(bar, legendEl, stage, batBar, foot);

    announceControls(fig, shell, statusEl);

    let WW = 880, WH = 412;
    const lay = watchNarrow(stage, () => update());
    // Left edge of the trapezoid plot on the canvas, and its width.
    const trapX = () => (lay.nar ? 40 : 492);
    const trapW = () => (lay.nar ? 332 : 362);

    // Exact Math.fround() trapezoid near bias 64,576
    const f32 = Math.fround;
    function f32Trap(x, dyadic) {
      const B = 64576;
      const r = v => Math.max(0, v);
      if (dyadic) {
        const s = f32(f32(f32(2) * r(f32(f32(B + 0.75) - f32(B + x)))) - f32(f32(2) * r(f32(f32(B + 0.25) - f32(B + x))))
          - f32(f32(2) * r(f32(f32(B - 0.25) - f32(B + x)))) + f32(f32(2) * r(f32(f32(B - 0.75) - f32(B + x)))));
        return s;
      }
      const s = f32(f32(f32(5) * r(f32(f32(B + 0.6) - f32(B + x)))) - f32(f32(5) * r(f32(f32(B + 0.4) - f32(B + x))))
        - f32(f32(5) * r(f32(f32(B - 0.4) - f32(B + x)))) + f32(f32(5) * r(f32(f32(B - 0.6) - f32(B + x)))));
      return s;
    }

    // Order snake cells along shortest path from S for live race replay!
    const snk = MZ.snake_comparison;
    const snakeOrder = (() => {
      const side = snk.side;
      const g = snk.r1850;
      const sIdx = g.indexOf('S');
      const seen = new Uint8Array(side * side);
      const q = [sIdx];
      seen[sIdx] = 1;
      const order = [];
      let head = 0;
      while (head < q.length) {
        const cur = q[head++];
        const r = Math.floor(cur / side), c = cur % side;
        if (g[cur] === 'o') order.push(cur);
        [[1, 0], [0, -1], [0, 1], [-1, 0]].forEach(([dr, dc]) => {
          const nr = r + dr, nc = c + dc;
          if (nr < 0 || nr >= side || nc < 0 || nc >= side) return;
          const ni = nr * side + nc;
          if (!seen[ni] && (g[ni] === 'o' || g[ni] === 'G')) {
            seen[ni] = 1;
            q.push(ni);
          }
        });
      }
      return order;
    })();

    function drawRescue(ctx, T) {
      batBar.hidden = false;
      // Left top (x = 46..430, y = 44..242): Loop trace o(t) for loops 1054..1065
      const lx = 50, lw = lay.nar ? 316 : 376, ly = 48, lh = 188;
      ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
      ctx.font = `600 11px ${T.sans}`; ctx.fillStyle = T.fg;
      ctx.fillText('Traceback Cell Count o(t) · Loops 1054–1065', 22, 24);
      ctx.font = `500 10px ${T.mono}`; ctx.fillStyle = T.fg3;
      ctx.fillText('Exact traceback adds +1 path cell per loop from t = 1057', 22, 39);

      const trAll = RES.trace;
      const ts = trAll.orig_f64.map(p => p.t);
      const lsx = i => lx + (i / (ts.length - 1)) * lw;
      const lsy = o => ly + (1 - clamp(o / 10, 0, 1)) * lh;

      [0, 2, 4, 6, 8, 10].forEach(v => {
        const y = lsy(v);
        ctx.beginPath(); ctx.moveTo(lx, y); ctx.lineTo(lx + lw, y);
        ctx.strokeStyle = T.line; ctx.lineWidth = 0.8; ctx.stroke();
        ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
        ctx.font = `500 9.5px ${T.mono}`; ctx.fillStyle = T.fg4;
        ctx.fillText(String(v), lx - 7, y);
      });
      [0, 3, 6, 9, 11].forEach(i => {
        ctx.textAlign = 'center'; ctx.textBaseline = 'top';
        ctx.font = `500 9.5px ${T.mono}`; ctx.fillStyle = T.fg4;
        ctx.fillText(String(ts[i]), lsx(i), ly + lh + 6);
      });

      const styles = {
        orig_f64: { col: T.fg3, dash: [4, 3] },
        orig_f32: { col: T.red },
        half_fix_f32: { col: T.amber },
        maze_891_f32: { col: T.good },
      };

      // Area fill under selected curve
      const selArr = trAll[state.stageKey];
      const selCol = styles[state.stageKey].col;
      ctx.beginPath();
      ctx.moveTo(lsx(0), lsy(0));
      selArr.forEach((p, i) => ctx.lineTo(lsx(i), lsy(p.o)));
      ctx.lineTo(lsx(selArr.length - 1), lsy(0));
      ctx.closePath();
      ctx.fillStyle = rgba(selCol, 0.14); ctx.fill();

      Object.entries(trAll).forEach(([k, arr]) => {
        const isSel = k === state.stageKey;
        const st = styles[k];
        ctx.save();
        if (st.dash) ctx.setLineDash(st.dash);
        ctx.beginPath();
        arr.forEach((p, i) => (i ? ctx.lineTo(lsx(i), lsy(p.o)) : ctx.moveTo(lsx(i), lsy(p.o))));
        ctx.strokeStyle = isSel ? st.col : rgba(st.col, 0.35);
        ctx.lineWidth = isSel ? 3.0 : 1.5;
        ctx.lineJoin = 'round';
        ctx.stroke();
        ctx.restore();
      });

      // Pulsing dot on active stage endpoint
      const lastP = selArr[selArr.length - 1];
      const ex = lsx(selArr.length - 1), ey = lsy(lastP.o);
      ctx.beginPath(); ctx.arc(ex, ey, 8, 0, Math.PI * 2); ctx.fillStyle = rgba(selCol, 0.24); ctx.fill();
      ctx.beginPath(); ctx.arc(ex, ey, 4.4, 0, Math.PI * 2); ctx.fillStyle = selCol; ctx.fill();
      ctx.strokeStyle = T.bg; ctx.lineWidth = 1.6; ctx.stroke();

      // Left Bottom (y = 272..392): Tactile ×1000 Downstream Amplifier Meter!
      const gx = lay.nar ? 12 : 22, gy = 274, gw = lay.nar ? 360 : 408, gh = 122;
      rrect(ctx, gx, gy, gw, gh, 10);
      ctx.fillStyle = rgba(T.subtle, 0.5); ctx.fill();
      ctx.strokeStyle = T.line; ctx.lineWidth = 1; ctx.stroke();

      const isTrap2 = state.stageKey === 'half_fix_f32';
      const isTrap1 = state.stageKey === 'orig_f32';
      const plateau = isTrap2 ? 1.015625 : (isTrap1 ? 0.0 : 1.0);
      const excess = Math.max(0, plateau - 1.0);
      const ampOut = excess * 1000;

      ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
      ctx.font = `600 10.5px ${T.mono}`; ctx.fillStyle = T.fg3;
      ctx.fillText('DOWNSTREAM ×1000 GATE AMPLIFIER (LOOP 1057 → 1058)', gx + 13, gy + 21);

      // Meter bar
      const mx = gx + 13, mw = gw - 26, my = gy + 44, mh = 22;
      rrect(ctx, mx, my, mw, mh, 6);
      ctx.fillStyle = T.bg; ctx.fill();
      ctx.strokeStyle = T.line2; ctx.lineWidth = 1; ctx.stroke();

      // Threshold tick at +1.0
      const thrX = mx + mw * 0.14;
      ctx.strokeStyle = T.red; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(thrX, my - 4); ctx.lineTo(thrX, my + mh + 4); ctx.stroke();

      const fillW = isTrap2 ? mw * 0.94 : 0;
      if (fillW > 0) {
        const grd = ctx.createLinearGradient(mx, 0, mx + fillW, 0);
        grd.addColorStop(0, T.amber); grd.addColorStop(1, T.red);
        rrect(ctx, mx + 2, my + 2, fillW - 4, mh - 4, 4);
        ctx.fillStyle = grd; ctx.fill();
      }
      ctx.font = `700 10.5px ${T.mono}`;
      ctx.fillStyle = isTrap2 ? '#ffffff' : (isTrap1 ? T.red : T.good);
      ctx.textAlign = isTrap2 ? 'right' : 'left'; ctx.textBaseline = 'middle';
      ctx.fillText(
        isTrap2 ? '+15.625  DEADLOCK!' : (isTrap1 ? '0.000 (never booted — Trap 1)' : '0.000  EXACT LOCK ✓'),
        isTrap2 ? mx + fillW - 10 : thrX + 8, my + mh * 0.5
      );

      ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
      ctx.font = `500 10.5px ${T.mono}`; ctx.fillStyle = T.fg2;
      ctx.fillText(
        isTrap2 ? (lay.nar ? '+1/64 overshoot × 1000 = +15.625 → deadlock' : 'Overshoot: +1/64 (0.015625) × 1000 = +15.625 → kills loop 1058')
          : isTrap1 ? (lay.nar ? 'Bias −30,998,529 > 2²⁴ → clock never starts' : 'Bias −30,998,529 > 2²⁴ (ULP = 2) → boot clock never triggers')
          : (lay.nar ? 'Overshoot: 0 × 1000 = 0 → smooth traceback' : 'Overshoot: 0.000000 × 1000 = 0.000 → smooth traceback!'),
        gx + 13, gy + 92
      );
      ctx.font = `400 10px ${T.sans}`; ctx.fillStyle = T.fg4;
      ctx.fillText('Red tick = +1.0 deadlock threshold inside residual channel c11.', gx + 13, gy + 110);

      // Right Panel (x = 468..860): Zoomed IEEE-754 1/256 Grid-Snap Trapezoid Microscope!
      ctx.save();
      if (lay.nar) ctx.translate(-450, 406);
      const rx = lay.nar ? 490 : 492, rw = trapW(), ry = 54, rh = 282;
      ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
      ctx.font = `600 11px ${T.sans}`; ctx.fillStyle = T.fg;
      ctx.fillText('Live Math.fround() Trapezoid near Bias 64,576', 462, 24);
      ctx.font = `500 10px ${T.mono}`; ctx.fillStyle = T.fg3;
      ctx.fillText(`FP32 spacing here is 1/256 = 0.00390625 (${touchOnly ? 'drag' : 'hover'} to scrub x)`, 462, 39);

      const tsx = x => rx + ((x + 1) / 2) * rw;
      const tsy = y => ry + (1 - clamp(y / 1.15, 0, 1)) * rh;

      // Discrete vertical 1/256 float32 grid ticks (subtle background microscope grid!)
      for (let k = -16; k <= 16; k++) {
        const gxPos = tsx(k / 16);
        ctx.beginPath(); ctx.moveTo(gxPos, ry); ctx.lineTo(gxPos, ry + rh);
        ctx.strokeStyle = k % 4 === 0 ? T.line : rgba(T.line, 0.45);
        ctx.lineWidth = k % 4 === 0 ? 0.9 : 0.5;
        ctx.stroke();
      }

      // 1.000 exact plateau target line + amber overshoot band [1.0, 1.015625]
      const y100 = tsy(1.0), yOver = tsy(1.015625);
      ctx.fillStyle = rgba(T.red, 0.14);
      ctx.fillRect(rx, yOver - 3, rw, Math.max(4, y100 - yOver + 3));
      ctx.save(); ctx.setLineDash([4, 3]);
      ctx.beginPath(); ctx.moveTo(rx, y100); ctx.lineTo(rx + rw, y100);
      ctx.strokeStyle = T.fg3; ctx.lineWidth = 1; ctx.stroke();
      ctx.restore();

      [0, 0.5, 1.0].forEach(v => {
        ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
        ctx.font = `500 9.5px ${T.mono}`; ctx.fillStyle = T.fg4;
        ctx.fillText(v.toFixed(1), rx - 6, tsy(v));
      });
      [-1, -0.5, 0, 0.5, 1].forEach(v => {
        ctx.textAlign = 'center'; ctx.textBaseline = 'top';
        ctx.font = `500 9.5px ${T.mono}`; ctx.fillStyle = T.fg4;
        ctx.fillText(String(v), tsx(v), ry + rh + 7);
      });

      // Plot decimal knots (±0.4, ±0.6) in amber/crimson AND dyadic knots (±0.25, ±0.75) in emerald!
      const plotTrap = (dyadic, col, lw) => {
        ctx.beginPath();
        for (let i = 0; i <= 160; i++) {
          const x = lerp(-1, 1, i / 160);
          const y = f32Trap(x, dyadic);
          i ? ctx.lineTo(tsx(x), tsy(y)) : ctx.moveTo(tsx(x), tsy(y));
        }
        ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.stroke();
      };
      plotTrap(false, T.amber, 2.3);
      plotTrap(true, T.good, 2.5);

      // Clean non-overlapping plateau callouts (never cross diagonal slopes!)
      haloText(ctx, 'Decimal (±0.4, ±0.6): 1.015625 (+1/64!)', tsx(0), yOver - 15, T.amber, T.bg, 'center', `700 9.8px ${T.mono}`);
      haloText(ctx, 'Dyadic: 1.000000 ✓', tsx(0), tsy(0.74), T.good, T.bg, 'center', `700 9.8px ${T.mono}`);

      // Live scrub cursor
      const sxC = tsx(state.scrubX);
      const yDec = f32Trap(state.scrubX, false), yDya = f32Trap(state.scrubX, true);
      ctx.save(); ctx.setLineDash([2, 2]);
      ctx.beginPath(); ctx.moveTo(sxC, ry); ctx.lineTo(sxC, ry + rh);
      ctx.strokeStyle = rgba(T.fg, 0.3); ctx.lineWidth = 1; ctx.stroke();
      ctx.restore();
      [[yDec, T.amber], [yDya, T.good]].forEach(([yv, col]) => {
        ctx.beginPath(); ctx.arc(sxC, tsy(yv), 4.5, 0, Math.PI * 2);
        ctx.fillStyle = col; ctx.fill(); ctx.strokeStyle = T.bg; ctx.lineWidth = 1.6; ctx.stroke();
      });

      // Live Math.fround readout footer inside right side
      ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
      ctx.font = `600 10px ${T.mono}`; ctx.fillStyle = T.fg2;
      ctx.fillText(`x = ${state.scrubX.toFixed(2)}  ·  decimal = ${yDec.toFixed(6)}  ·  dyadic = ${yDya.toFixed(6)}`, rx + rw * 0.5, 386);
      ctx.restore();
      nameCanvas(canvas, 'Traced path cells per loop beside the trapezoid gate in float32. With decimal knots the plateau is 1.015625 and traceback freezes after one cell; with binary knots it is exactly 1 and traceback continues.');

      // 20-Maze Battery Strip
      const isF64 = state.stageKey === 'orig_f64';
      batBar.hidden = isF64; // the 20-maze battery was only run in float32
      const cells = RES.battery_20.map((m, i) => {
        let cls = 'pass';
        if (state.stageKey === 'orig_f32') cls = m.orig_f32 ? 'pass' : 'fail';
        else if (state.stageKey === 'half_fix_f32') cls = m.half_f32 ? 'pass' : 'stuck';
        else if (state.stageKey === 'maze_891_f32') cls = m.m891_f32 ? 'pass' : 'fail';
        return `<span class="lt-bat-cell ${cls}" title="${esc(m.name)} (d=${m.dist})">${i + 1}</span>`;
      }).join('');
      const cnt = state.stageKey === 'orig_f32' ? RES.summary.orig_f32_pass
        : state.stageKey === 'half_fix_f32' ? RES.summary.half_fix_f32_pass
        : RES.summary.maze_891_f32_pass;
      batBar.innerHTML = `<span class="lt-bat-lbl">20× 30×30 Mazes (FP32)</span>${cells}<span style="margin-left:auto;font-weight:700;color:${cnt === 20 ? 'var(--lt-good)' : 'var(--lt-bad)'}">${cnt} / 20 exact</span>`;

      legendEl.innerHTML = `
        <span class="good"><i></i>Dyadic knots ±0.25, ±0.75 (exact 1.000000)</span>
        <span class="amber"><i></i>Decimal knots ±0.4, ±0.6 (+1/64 → +15.625 deadlock)</span>
        <span class="bad"><i></i>Trap 1 boot overflow (o = 0)</span>
      `;
      statusEl.innerHTML = isF64 ? `<b>Exact in FP64</b> · <span class="bad">38-bit floor</span>` : cnt === 20 ? `<span class="good">20/20 exact · 20-bit floor</span>` : `<span class="bad">0/20 exact in FP32</span>`;
      const voices = {
        orig_f64: `<b>Original 928w (FP64):</b> Runs cleanly in 64-bit precision, climbing +1 traced cell per loop starting at loop 1057.`,
        orig_f32: `<b>Trap 1 — Boot-up overflow:</b> Bias <code>−30,998,529</code> sits past <code>2²⁴</code> (<code>ULP = 2</code>). The boot clock never trips, solving <b>0/20</b> mazes.`,
        half_fix_f32: `<b>Trap 2 — Decimal-knot deadlock:</b> Shrinking the boot gate 16× starts traceback at loop 1057 (<code>o = 1</code>) and then stops. Decimal knots <code>±0.4, ±0.6</code> near 64,576 lift the plateau by <code>+1/64</code>, which the ×1000 amplifier blows into <code>+15.625</code>.`,
        maze_891_f32: `<b>Fix 1 + 2 (maze_891_fp32):</b> Binary dyadic knots <code>±0.25, ±0.75</code> snap onto the <code>1/256</code> grid with <code>0.000</code> overshoot and trim 928 → <b>891 weights</b> — solving <b>20/20</b> mazes + open room + unsolvable + snake@1850 in native float32.`,
      };
      voiceEl.innerHTML = voices[state.stageKey];
    }

    function renderMatrix() {
      batBar.hidden = true;
      const models = ['maze_core_19k', 'maze_size_40k', 'maze_size_20k', 'maze_size_10k', 'maze_size_5k', 'maze_size_1k'];
      const sizes = MZ.sizes;
      const thSizes = sizes.map(n => `<th>${n}×${n}</th>`).join('');
      const rows = models.map(m => {
        const gm = MZ.grid_matrix[m], am = MZ.adv_matrix[m];
        const tds = sizes.map(n => {
          const cell = gm[String(n)];
          const pass = state.maskNl ? cell.masked_pass : cell.raw_pass;
          if (pass === cell.n_total) return `<td><span class="lt-tag good">${pass}/${cell.n_total}</span></td>`;
          if (!state.maskNl && cell.nl_bug > 0 && cell.masked_pass === cell.n_total) return `<td><span class="lt-tag amber">\\n→#</span></td>`;
          return `<td><span class="lt-tag bad">${pass}/${cell.n_total}</span></td>`;
        }).join('');
        const openTag = am.open_room.exact ? '<span class="lt-tag good">EXACT</span>' : '<span class="lt-tag bad">FAIL</span>';
        const unsTag = am.unsolvable.clean ? '<span class="lt-tag good">CLEAN</span>' : '<span class="lt-tag bad">LEAK</span>';
        const sn = am.snake_405;
        const snkTag = sn.exact ? `<span class="lt-tag good">${sn.o_count}/${sn.expected_o}</span>` : `<span class="lt-tag amber">${sn.o_count}/${sn.expected_o}</span>`;
        return `<tr><td>${esc(m)}</td>${tds}<td class="sep-col">${openTag}</td><td>${unsTag}</td><td>${snkTag}</td></tr>`;
      }).join('');
      const extraRow = `<tr><td>maze_size_1k (R=1,850)</td>${sizes.map(() => '<td style="color:var(--fg4)">—</td>').join('')}<td class="sep-col" style="color:var(--fg4)">—</td><td style="color:var(--fg4)">—</td><td><span class="lt-tag good">${snk.r1850_o}/${snk.expected_o} ✓</span></td></tr>`;
      matWrap.innerHTML = `<table class="lt-matrix"><thead><tr><th>Network</th>${thSizes}<th class="sep-col">open_room</th><th>unsolvable</th><th>snake_405</th></tr></thead><tbody>${rows}${extraRow}</tbody></table>`;
      legendEl.innerHTML = `
        <span class="good"><i></i>3/3 exact</span>
        <span class="amber"><i></i>Newline head artifact (toggle Mask '\\n')</span>
        <span class="bad"><i></i>Size-bound failure</span>
      `;
      statusEl.innerHTML = `<b>21 mazes/model</b> across 7 sizes`;
      voiceEl.innerHTML = state.maskNl
        ? `<b>Mask '\\n' ON:</b> Stripping input newline slots reveals <code>maze_size_10k</code> solves <b>12/12</b> mazes on 10×10–29×29, where only its newline output head assumed 30 columns. At 31×31 and 40×40 it still fails.`
        : `<b>Generalization vs. shortcuts:</b> <code>maze_core_19k</code> solves all 21/21 mazes from 10×10 to 40×40. Toggle <b>Mask '\\n'</b> above to separate true BFS generalization from 30-column newline artifacts.`;
    }

    function drawSnake(ctx, T) {
      batBar.hidden = true;
      const side = snk.side;
      const cell = lay.nar ? 5.9 : 8.9, msz = side * cell;
      const curK = Math.round(state.snakeProg * snakeOrder.length);
      const leftVis = new Set(snakeOrder.slice(0, Math.min(curK, snk.r1415_o)));
      const rightVis = new Set(snakeOrder.slice(0, curK));

      const drawGrid = (ox, oy, visSet, capCount, title, sub, col, expired) => {
        ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
        ctx.font = `600 11.5px ${T.sans}`; ctx.fillStyle = T.fg;
        ctx.fillText(title, ox, oy - 22);
        ctx.font = `700 10.5px ${T.mono}`; ctx.fillStyle = col;
        ctx.fillText(sub, ox, oy - 7);

        rrect(ctx, ox - 2, oy - 2, msz + 4, msz + 4, 7);
        ctx.fillStyle = T.bg; ctx.fill();
        ctx.strokeStyle = expired ? T.amber : T.line2; ctx.lineWidth = expired ? 1.6 : 1; ctx.stroke();

        for (let r = 0; r < side; r++) {
          for (let c = 0; c < side; c++) {
            const idx = r * side + c;
            const ch = snk.input[idx];
            const x = ox + c * cell, y = oy + r * cell;
            if (ch === '#') {
              ctx.fillStyle = T.dark ? '#383a3f' : '#2f3238';
              ctx.fillRect(x, y, cell - 0.3, cell - 0.3);
            } else if (ch === 'S') {
              ctx.fillStyle = T.good; ctx.fillRect(x, y, cell, cell);
            } else if (ch === 'G') {
              ctx.fillStyle = T.red; ctx.fillRect(x, y, cell, cell);
            } else if (visSet.has(idx)) {
              ctx.fillStyle = col;
              ctx.fillRect(x + 0.5, y + 0.5, cell - 1, cell - 1);
            }
          }
        }
        // Glowing runner head
        if (visSet.size > 0 && visSet.size < capCount) {
          const headIdx = snakeOrder[Math.min(visSet.size - 1, snakeOrder.length - 1)];
          const hx = ox + (headIdx % side + 0.5) * cell, hy = oy + (Math.floor(headIdx / side) + 0.5) * cell;
          ctx.beginPath(); ctx.arc(hx, hy, 7, 0, Math.PI * 2); ctx.fillStyle = rgba(col, 0.32); ctx.fill();
          ctx.beginPath(); ctx.arc(hx, hy, 3.5, 0, Math.PI * 2); ctx.fillStyle = '#fff'; ctx.fill();
        }
        if (expired) {
          rrect(ctx, ox + msz * 0.5 - 82, oy + msz * 0.5 - 16, 164, 32, 8);
          ctx.fillStyle = rgba(T.bg, 0.94); ctx.fill();
          ctx.strokeStyle = T.amber; ctx.lineWidth = 1.6; ctx.stroke();
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.font = `700 11px ${T.mono}`; ctx.fillStyle = T.amber;
          ctx.fillText('CLOCK EXPIRED @ 67/403', ox + msz * 0.5, oy + msz * 0.5);
        }
      };

      const leftCount = Math.min(curK, snk.r1415_o);
      drawGrid(lay.nar ? 10 : 28, 66, leftVis, snk.r1415_o, lay.nar ? 'Default: R = 1,415' : 'Default budget: R = 1,415 loops', `${leftCount} / ${snk.expected_o} path cells`, T.amber, curK >= snk.r1415_o);
      drawGrid(lay.nar ? 197 : 320, 66, rightVis, snk.r1850_o, lay.nar ? 'Same weights: R = 1,850' : 'Same weights: R = 1,850 loops', `${curK} / ${snk.expected_o} path cells${curK >= snk.expected_o ? ' ✓' : ''}`, T.good, false);

      // Right loop budget breakdown (x = 614..858)
      const bx = 614, bw = lay.nar ? 364 : 244;
      ctx.save();
      if (lay.nar) ctx.translate(-604, 196);
      rrect(ctx, bx, 66, bw, 267, 11);
      ctx.fillStyle = rgba(T.subtle, 0.5); ctx.fill();
      ctx.strokeStyle = T.line; ctx.lineWidth = 1; ctx.stroke();

      ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
      ctx.font = `600 10.5px ${T.mono}`; ctx.fillStyle = T.fg3;
      ctx.fillText('WHERE THE 1,850 LOOPS GO', bx + 14, 92);

      const segs = [
        ['1. Boot coordinates', '945 loops', T.fg4, 945 / 1850],
        ['2. BFS wave (d=404)', '403 loops', T.blue, 403 / 1850],
        ['3. Traceback @ 1,415', '67 left', T.amber, 67 / 1850],
        ['3. Traceback @ 1,850', '403 full ✓', T.good, 403 / 1850],
      ];
      segs.forEach(([k, v, col, f], i) => {
        const y = 122 + i * 50;
        ctx.font = `500 11px ${T.sans}`; ctx.fillStyle = T.fg2; ctx.textAlign = 'left';
        ctx.fillText(k, bx + 14, y);
        ctx.font = `700 10.5px ${T.mono}`; ctx.fillStyle = col; ctx.textAlign = 'right';
        ctx.fillText(v, bx + bw - 14, y);
        rrect(ctx, bx + 14, y + 8, bw - 28, 10, 5);
        ctx.fillStyle = T.bg; ctx.fill();
        rrect(ctx, bx + 14, y + 8, Math.max(6, (bw - 28) * f), 10, 5);
        ctx.fillStyle = col; ctx.fill();
      });
      ctx.restore();
      nameCanvas(canvas, 'The snake maze traced twice with the same weights. At 1,415 loops the path stops at 67 of 403 cells; at 1,850 loops all 403 are traced.');

      legendEl.innerHTML = `
        <span class="amber"><i></i>R = 1,415 (halts at 67/403)</span>
        <span class="good"><i></i>R = 1,850 (identical weights → 403/403 exact ✓)</span>
      `;
      statusEl.innerHTML = `<span class="good">Zero weight edits</span> · 67 → 403 cells`;
      voiceEl.innerHTML = `<b>The clock runs out, not the algorithm:</b> <code>maze_size_1k</code> spends 945 loops booting coordinates and 403 on BFS, leaving only 67 loops for traceback. Raising <code>R</code> to 1,850 finishes all <b>403 / 403</b> cells cleanly — press <b>▶ Replay Race</b> to watch them run.`;
    }

    function update() {
      bRes.setAttribute('aria-pressed', String(state.tab === 'rescue'));
      bMat.setAttribute('aria-pressed', String(state.tab === 'matrix'));
      bSnk.setAttribute('aria-pressed', String(state.tab === 'snake'));
      stagePills.hidden = state.tab !== 'rescue';
      btnNl.hidden = state.tab !== 'matrix';
      btnRace.hidden = state.tab !== 'snake';
      btnNl.textContent = state.maskNl ? "Mask '\\n': ON" : "Mask '\\n': OFF";
      btnNl.classList.toggle('primary', state.maskNl);
      btnNl.classList.toggle('active', state.maskNl);
      stBtns.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.k === state.stageKey)));

      const isMat = state.tab === 'matrix';
      canvas.hidden = isMat;
      matWrap.hidden = !isMat;
      [WW, WH] = lay.nar ? [384, state.tab === 'snake' ? 544 : 806] : [880, 412];
      stage.style.aspectRatio = isMat ? 'auto' : `${WW} / ${WH}`;

      if (isMat) {
        renderMatrix();
        return;
      }
      const ctx = prepCanvas(canvas, WW, WH);
      const T = readTokens();
      ctx.clearRect(0, 0, WW, WH);
      ctx.fillStyle = T.bg;
      ctx.fillRect(0, 0, WW, WH);
      if (state.tab === 'rescue') drawRescue(ctx, T);
      else drawSnake(ctx, T);
    }

    bRes.onclick = () => { state.tab = 'rescue'; update(); };
    bMat.onclick = () => { state.tab = 'matrix'; update(); };
    bSnk.onclick = () => { state.tab = 'snake'; state.snakeProg = 1.0; state.snakeRacing = false; update(); };

    const scrub = ev => {
      if (state.tab !== 'rescue') return;
      const r = canvas.getBoundingClientRect();
      const x = (ev.clientX - r.left) * (WW / r.width);
      const y = (ev.clientY - r.top) * (WH / r.height);
      if (x < trapX() - 7 || x > trapX() + trapW() + 8 || (lay.nar && y < 406)) return;
      state.scrubX = clamp(((x - trapX()) / trapW()) * 2 - 1, -1, 1);
      update();
    };
    canvas.addEventListener('pointermove', scrub);
    canvas.addEventListener('pointerdown', scrub);

    if (io) io.observe(fig);
    ambientTickers.push({
      el: fig,
      playing: () => state.snakeRacing,
      fn: (_t, dt) => {
        if (state.tab === 'snake' && state.snakeRacing) {
          state.snakeProg += dt * 0.36;
          if (state.snakeProg >= 1) {
            state.snakeProg = 1;
            state.snakeRacing = false;
          }
          update();
        }
      },
    });

    controllers.set(fig.id, cmd => {
      if (cmd.tab) state.tab = cmd.tab;
      if (cmd.stage) state.stageKey = cmd.stage;
      if (cmd.masknl != null) state.maskNl = !!cmd.masknl;
      update();
    });

    update();
    redrawFns.push(update);
  }

  // =========================================================================
  // FIGURE 6 (#lt-gol): Live 338-Weight Conway's Game of Life on Orbitable 3D Torus
  // =========================================================================
  function mountFig6(fig, D) {
    const shell = mountShell(fig);
    const G = D.gol.live;
    const H = G.H, W = G.W, N = H * W, Dm = G.d_model;
    const WT = G.weights;

    const state = {
      view: 'torus',     // 'torus' | 'flat'
      preset: 'r_pentomino_16x16',
      prec: 'fp64',
      tool: 'draw',      // in flat mode: click draws! in torus mode: click inspects!
      gen: 0,
      playing: false,
      sel: { r: 7, c: 7 },
      h: null,
      truth: null,
      attnSel: null,
      timer: 0,
      yaw: 0.22,
      pitch: 0.56,
      torusQuads: [],
    };

    function makeNoiseMat(mat, sigma, seed0) {
      let s = seed0 >>> 0;
      const nextG = () => {
        s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
        const u1 = Math.max(1e-7, s / 4294967296);
        s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
        const u2 = s / 4294967296;
        return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2) * sigma;
      };
      return mat.map(row => Array.isArray(row)
        ? row.map(v => v === 0 ? nextG() : v)
        : (row === 0 ? nextG() : row));
    }

    const leakW = {
      W1: makeNoiseMat(WT.W1, 2e-4, 42),
      W2: makeNoiseMat(WT.W2, 2e-4, 99),
      Wq: makeNoiseMat(WT.Wq, 2e-4, 137),
      Wk: makeNoiseMat(WT.Wk, 2e-4, 211),
    };

    const PREC_NAMES = { fp64: 'FP64', fp32: 'FP32', fp16: 'FP16', bf16: 'BF16', b10: '10-bit clip', zleak: 'Zero leak' };
    const precBits = { fp64: 53, fp32: 24, fp16: 11, bf16: 8, b10: 10, zleak: 53 };
    const qVal = v => {
      const b = precBits[state.prec] || 53;
      return b >= 53 ? v : truncBits(v, b);
    };

    function golTruthStep(g) {
      const nxt = new Uint8Array(N);
      for (let r = 0; r < H; r++) {
        for (let c = 0; c < W; c++) {
          let sum = 0;
          for (let dr = -1; dr <= 1; dr++) {
            for (let dc = -1; dc <= 1; dc++) {
              if (dr === 0 && dc === 0) continue;
              sum += g[((r + dr + H) % H) * W + ((c + dc + W) % W)];
            }
          }
          const a = g[r * W + c];
          nxt[r * W + c] = (sum === 3 || (a === 1 && sum === 2)) ? 1 : 0;
        }
      }
      return nxt;
    }

    function embedGrid(gridArr) {
      const h = new Array(N);
      for (let r = 0; r < H; r++) {
        for (let c = 0; c < W; c++) {
          const i = r * W + c;
          const a = gridArr[i];
          const row = new Float64Array(Dm);
          for (let d = 0; d < Dm; d++) row[d] = qVal(WT.E_char[a][d] + WT.E_row[r][d] + WT.E_col[c][d]);
          h[i] = row;
        }
      }
      return h;
    }

    function computeAttnRow(h, selIdx) {
      const Wq = state.prec === 'zleak' ? leakW.Wq : WT.Wq;
      const Wk = state.prec === 'zleak' ? leakW.Wk : WT.Wk;
      const inv = 1 / Math.sqrt(8);
      const q = new Float64Array(8);
      for (let k = 0; k < 8; k++) {
        let s = 0;
        for (let d = 0; d < Dm; d++) s += h[selIdx][d] * qVal(Wq[d][k]);
        q[k] = qVal(s);
      }
      const sc = new Float64Array(N);
      let mx = -Infinity;
      for (let j = 0; j < N; j++) {
        let dot = 0;
        for (let k = 0; k < 8; k++) {
          let kv = 0;
          for (let d = 0; d < Dm; d++) kv += h[j][d] * qVal(Wk[d][k]);
          dot += q[k] * qVal(kv);
        }
        const v = qVal(dot * inv);
        sc[j] = v;
        if (v > mx) mx = v;
      }
      const a = new Float64Array(N);
      let sum = 0;
      for (let j = 0; j < N; j++) { a[j] = qVal(Math.exp(sc[j] - mx)); sum = qVal(sum + a[j]); }
      for (let j = 0; j < N; j++) a[j] = qVal(a[j] / sum);
      return a;
    }

    function transformerStep() {
      const h = state.h;
      const Wq = state.prec === 'zleak' ? leakW.Wq : WT.Wq;
      const Wk = state.prec === 'zleak' ? leakW.Wk : WT.Wk;
      const W1 = state.prec === 'zleak' ? leakW.W1 : WT.W1;
      const W2 = state.prec === 'zleak' ? leakW.W2 : WT.W2;
      const inv = 1 / Math.sqrt(8);

      const Q = new Array(N), K = new Array(N), V = new Float64Array(N);
      for (let i = 0; i < N; i++) {
        const qi = new Float64Array(8), ki = new Float64Array(8);
        for (let k = 0; k < 8; k++) {
          let sq = 0, sk = 0;
          for (let d = 0; d < Dm; d++) {
            sq += h[i][d] * qVal(Wq[d][k]);
            sk += h[i][d] * qVal(Wk[d][k]);
          }
          qi[k] = qVal(sq); ki[k] = qVal(sk);
        }
        Q[i] = qi; K[i] = ki; V[i] = qVal(h[i][8]);
      }

      const hNext = new Array(N);
      const selIdx = state.sel.r * W + state.sel.c;
      for (let i = 0; i < N; i++) {
        const sc = new Float64Array(N);
        let mx = -Infinity;
        const qi = Q[i];
        for (let j = 0; j < N; j++) {
          const kj = K[j];
          let dot = 0;
          for (let k = 0; k < 8; k++) dot += qi[k] * kj[k];
          const v = qVal(dot * inv);
          sc[j] = v;
          if (v > mx) mx = v;
        }
        let sum = 0, av = 0;
        const att = i === selIdx ? new Float64Array(N) : null;
        for (let j = 0; j < N; j++) {
          const e = qVal(Math.exp(sc[j] - mx));
          sum = qVal(sum + e);
          if (att) att[j] = e;
          sc[j] = e;
        }
        for (let j = 0; j < N; j++) {
          const w = qVal(sc[j] / sum);
          if (att) att[j] = w;
          av = qVal(av + qVal(w * V[j]));
        }
        if (att) state.attnSel = att;

        const hm = new Float64Array(h[i]);
        hm[9] = qVal(hm[9] + av);

        const u = new Float64Array(6);
        for (let k = 0; k < 6; k++) {
          let z = qVal(WT.b1[k]);
          for (let d = 0; d < Dm; d++) z = qVal(z + qVal(hm[d] * qVal(W1[d][k])));
          u[k] = z > 0 ? z : 0;
        }
        const ho = new Float64Array(hm);
        for (let d = 0; d < Dm; d++) {
          let add = 0;
          for (let k = 0; k < 6; k++) add = qVal(add + qVal(u[k] * qVal(W2[k][d])));
          ho[d] = qVal(ho[d] + add);
        }
        hNext[i] = ho;
      }
      state.h = hNext;
      state.truth = golTruthStep(state.truth);
      state.gen += 1;
    }

    function loadPreset(pk) {
      state.preset = pk;
      state.playing = false;
      clearInterval(state.timer);
      const grid = Uint8Array.from(G.presets[pk].grid);
      state.truth = grid;
      state.h = embedGrid(grid);
      state.gen = 0;
      state.attnSel = computeAttnRow(state.h, state.sel.r * W + state.sel.c);
      draw();
    }

    // Controls
    const bar = el('div', 'lt-bar');
    const gL = el('div', 'lt-bar-group');
    const vPills = el('div', 'lt-pills');
    const bTor = el('button', '', '3D Torus');
    const bFlt = el('button', '', 'Flat 16×16 / Draw');
    vPills.append(bTor, bFlt);

    const btnPlay = el('button', 'lt-btn primary', '▶ Play');
    const btnStep = el('button', 'lt-btn', '+1 loop');
    const btnReset = el('button', 'lt-btn', 'Reset');

    const selPre = el('select', 'lt-select');
    Object.entries(G.presets).forEach(([k, v]) => {
      const o = document.createElement('option');
      o.value = k; o.textContent = v.label;
      selPre.append(o);
    });
    const selPrec = el('select', 'lt-select');
    [
      ['fp64', 'FP64 (53b)'],
      ['fp32', 'FP32 (24b)'],
      ['fp16', 'FP16 (11b)'],
      ['bf16', 'BF16 (8b)'],
      ['b10', '10-bit clip'],
      ['zleak', 'Zero leak (σ=2e-4)'],
    ].forEach(([k, lbl]) => {
      const o = document.createElement('option');
      o.value = k; o.textContent = lbl;
      selPrec.append(o);
    });

    gL.append(vPills, btnPlay, btnStep, btnReset, selPre, selPrec);
    const statusEl = el('div', 'lt-status');
    bar.append(gL, statusEl);

    const legendEl = el('div', 'lt-legend');
    const stage = el('div', 'lt-stage');
    const canvas = el('canvas', 'lt-canvas orbitable');
    stage.append(canvas);

    const foot = el('div', 'lt-foot');
    const voiceEl = el('p', 'lt-voice');
    foot.append(voiceEl);
    shell.append(bar, legendEl, stage, foot);

    announceControls(fig, shell, statusEl);
    selPre.setAttribute('aria-label', 'Starting pattern');
    selPrec.setAttribute('aria-label', 'Number precision');

    let WW = 880, WH = 432;
    const SH = 404; // height of the board when the panels stack
    const lay = watchNarrow(stage, () => draw());
    const inScene = (x, y) => (lay.nar ? y < SH : x < 420);
    const bx = 26, by = 48, cell = 21.5;

    function draw3DTorus(ctx, T, preds) {
      const cx0 = lay.nar ? 200 : 214;
      const cam = makeCam(state.yaw, state.pitch, cx0, 232, lay.nar ? 106 : 118, 6.8);
      ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
      ctx.font = `600 10.5px ${T.mono}`; ctx.fillStyle = T.fg3;
      ctx.fillText('LIVE 338-WEIGHT TRANSFORMER ON 3D TORUS', 18, 24);
      ctx.font = `400 10.5px ${T.sans}`; ctx.fillStyle = T.fg4;
      ctx.fillText(`Drag to orbit · ${CLICK.toLowerCase()} any tile to inspect its 3×3 kernel`, 18, 40);

      // Subtle floating drop shadow ellipse beneath donut
      ctx.beginPath();
      ctx.ellipse(cx0, lay.nar ? 372 : 384, 134, 28, 0, 0, Math.PI * 2);
      ctx.fillStyle = T.dark ? 'rgba(0,0,0,0.34)' : 'rgba(20,30,50,0.05)';
      ctx.fill();

      const R = 1.18, rTube = 0.50;
      const surfPt = (u, v) => {
        const cu = Math.cos(u), su = Math.sin(u);
        const cv = Math.cos(v), sv = Math.sin(v);
        const rad = R + rTube * cv;
        return [rad * cu, rad * su, rTube * sv];
      };
      const surfNorm = (u, v) => {
        const cu = Math.cos(u), su = Math.sin(u);
        const cv = Math.cos(v), sv = Math.sin(v);
        return [cv * cu, cv * su, sv];
      };

      const deadRgb = T.dark ? [54, 58, 66] : [232, 235, 241];
      const aliveRgb = hexRgb(T.blue);
      const errRgb = hexRgb(T.red);
      const goodRgb = hexRgb(T.good);
      const quads = [];

      // Center row 7, col 7 on the sunlit front-top rim of the torus!
      const uOff = Math.PI * 0.44 - (7.5 / H) * Math.PI * 2;
      const vOff = Math.PI * 0.34 - (7.5 / W) * Math.PI * 2;

      for (let r = 0; r < H; r++) {
        const u0 = uOff + (r / H) * Math.PI * 2;
        const u1 = uOff + ((r + 1) / H) * Math.PI * 2;
        const um = (u0 + u1) * 0.5;
        for (let c = 0; c < W; c++) {
          const v0 = vOff + (c / W) * Math.PI * 2;
          const v1 = vOff + ((c + 1) / W) * Math.PI * 2;
          const vm = (v0 + v1) * 0.5;
          const n = surfNorm(um, vm);
          const eyeDot = n[0] * cam.eye[0] + n[1] * cam.eye[1] + n[2] * cam.eye[2];
          if (eyeDot < -0.18) continue;

          const p00 = proj3D(...surfPt(u0, v0), cam);
          const p10 = proj3D(...surfPt(u1, v0), cam);
          const p11 = proj3D(...surfPt(u1, v1), cam);
          const p01 = proj3D(...surfPt(u0, v1), cam);
          const depth = (p00.depth + p10.depth + p11.depth + p01.depth) * 0.25;

          const i = r * W + c;
          const alive = preds[i] === 1;
          const err = preds[i] !== state.truth[i];
          const dr = Math.min((r - state.sel.r + H) % H, (state.sel.r - r + H) % H);
          const dc = Math.min((c - state.sel.c + W) % W, (state.sel.c - c + W) % W);
          const inKern = dr <= 1 && dc <= 1;
          const isCenter = dr === 0 && dc === 0;

          let baseRgb = deadRgb;
          if (err) baseRgb = errRgb;
          else if (alive) baseRgb = aliveRgb;
          else if (inKern) baseRgb = mixRgb(deadRgb, goodRgb, 0.35);

          // Inner-hole ambient occlusion + directional Phong + specular
          const ao = 0.78 + 0.22 * (0.5 + 0.5 * Math.cos(vm));
          const ndl = clamp(n[0] * LIGHT[0] + n[1] * LIGHT[1] + n[2] * LIGHT[2], 0, 1) * ao;
          const spec = Math.pow(clamp(n[0] * HALF_V[0] + n[1] * HALF_V[1] + n[2] * HALF_V[2], 0, 1), 16) * (alive ? 0.44 : 0.20);
          const fill = shadeRgb(baseRgb, ndl, spec, T.dark);

          quads.push({
            r, c, pts: [p00, p10, p11, p01], depth, fill,
            stroke: isCenter ? T.good : (inKern ? rgba(T.good, 0.9) : (T.dark ? 'rgba(0,0,0,0.38)' : 'rgba(255,255,255,0.55)')),
            lw: isCenter ? 2.4 : (inKern ? 1.45 : 0.65),
          });
        }
      }
      quads.sort((a, b) => a.depth - b.depth);
      state.torusQuads = quads;
      flushQuads(ctx, quads);
    }

    function drawFlatBoard(ctx, T, preds) {
      ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
      ctx.font = `600 11px ${T.sans}`; ctx.fillStyle = T.fg;
      ctx.fillText(`Flat 16×16 Torus (${CLICK} to paint cells)`, bx, 26);
      ctx.font = `400 10.5px ${T.sans}`; ctx.fillStyle = T.fg4;
      ctx.fillText('Toggle cells alive/dead, then switch to 3D Torus!', bx, 40);

      rrect(ctx, bx - 1, by - 1, 16 * cell + 2, 16 * cell + 2, 7);
      ctx.fillStyle = T.bg; ctx.fill();
      ctx.strokeStyle = T.line2; ctx.lineWidth = 1; ctx.stroke();

      for (let r = 0; r < H; r++) {
        for (let c = 0; c < W; c++) {
          const i = r * W + c;
          const x = bx + c * cell, y = by + r * cell;
          ctx.strokeStyle = T.line; ctx.lineWidth = 0.7;
          ctx.strokeRect(x, y, cell, cell);
          if (preds[i]) {
            rrect(ctx, x + 2.5, y + 2.5, cell - 5, cell - 5, 4);
            ctx.fillStyle = preds[i] === state.truth[i] ? T.blue : T.red;
            ctx.fill();
          } else if (preds[i] !== state.truth[i]) {
            rrect(ctx, x + 3, y + 3, cell - 6, cell - 6, 4);
            ctx.strokeStyle = T.red; ctx.lineWidth = 1.8; ctx.stroke();
          }
        }
      }
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          const rr = (state.sel.r + dr + H) % H, cc = (state.sel.c + dc + W) % W;
          ctx.strokeStyle = (dr === 0 && dc === 0) ? T.good : rgba(T.good, 0.45);
          ctx.lineWidth = (dr === 0 && dc === 0) ? 2.2 : 1.2;
          ctx.strokeRect(bx + cc * cell + 1, by + rr * cell + 1, cell - 2, cell - 2);
        }
      }
    }

    function draw() {
      bTor.setAttribute('aria-pressed', String(state.view === 'torus'));
      bFlt.setAttribute('aria-pressed', String(state.view === 'flat'));
      btnPlay.setAttribute('aria-pressed', String(state.playing));
      btnPlay.textContent = state.playing ? '❚❚ Pause' : '▶ Play';
      selPre.value = state.preset;
      selPrec.value = state.prec;
      canvas.classList.toggle('orbitable', state.view === 'torus');
      canvas.classList.toggle('clickable', state.view === 'flat');

      [WW, WH] = lay.nar ? [402, SH + 414] : [880, 432];
      stage.style.aspectRatio = `${WW} / ${WH}`;
      const ctx = prepCanvas(canvas, WW, WH);
      const T = readTokens();
      ctx.clearRect(0, 0, WW, WH);
      ctx.fillStyle = T.bg;
      ctx.fillRect(0, 0, WW, WH);

      let alive = 0, exact = 0;
      const preds = new Uint8Array(N);
      for (let i = 0; i < N; i++) {
        const p = state.h[i][8] >= 0.5 ? 1 : 0;
        preds[i] = p;
        alive += p;
        if (p === state.truth[i]) exact++;
      }

      if (state.view === 'torus') draw3DTorus(ctx, T, preds);
      else drawFlatBoard(ctx, T, preds);

      // Right Side Inspector (x = 426..862)
      const rx = 426;
      const valX = lay.nar ? 812 : 860;
      ctx.save();
      if (lay.nar) ctx.translate(-418, SH);
      ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
      ctx.font = `600 11px ${T.sans}`; ctx.fillStyle = T.fg;
      ctx.fillText(`Head 0 Torus Attention & 10-d Residual · (${state.sel.r}, ${state.sel.c})`, rx, 26);

      // Attention mini 16×16 heatmap (x=426..586, y=46..206)
      const ax = rx, ay = 46, ac = 10;
      const att = state.attnSel || computeAttnRow(state.h, state.sel.r * W + state.sel.c);
      rrect(ctx, ax - 1, ay - 1, 16 * ac + 2, 16 * ac + 2, 5);
      ctx.strokeStyle = T.line2; ctx.lineWidth = 1; ctx.stroke();
      let top9 = 0;
      for (let r = 0; r < H; r++) {
        for (let c = 0; c < W; c++) {
          const w = att[r * W + c];
          const dr = Math.min((r - state.sel.r + H) % H, (state.sel.r - r + H) % H);
          const dc = Math.min((c - state.sel.c + W) % W, (state.sel.c - c + W) % W);
          if (dr <= 1 && dc <= 1) top9 += w;
          ctx.fillStyle = w > 0.01 ? rgba(T.good, clamp(w * 7.5, 0.14, 0.94)) : T.bg;
          ctx.fillRect(ax + c * ac + 0.5, ay + r * ac + 0.5, ac - 1, ac - 1);
          ctx.strokeStyle = rgba(T.line, 0.65); ctx.lineWidth = 0.5;
          ctx.strokeRect(ax + c * ac, ay + r * ac, ac, ac);
        }
      }
      ctx.font = `500 9.8px ${T.mono}`; ctx.fillStyle = T.fg4; ctx.textAlign = 'center';
      ctx.fillText(`Σ 3×3 mass = ${top9.toFixed(4)}`, ax + 80, ay + 176);

      // 10-channel signed residual bars (x=602..860)
      const selIdx = state.sel.r * W + state.sel.c;
      const hv = state.h[selIdx];
      let nbrSum = 0;
      for (let j = 0; j < N; j++) nbrSum += att[j] * state.h[j][8];
      const dispVec = Array.from(hv);
      dispVec[9] = nbrSum;
      const chNames = ['c0 cos θr', 'c1 sin θr', 'c2 cos2θr', 'c3 sin2θr', 'c4 cos θc', 'c5 sin θc', 'c6 cos2θc', 'c7 sin2θc', 'c8 alive a', 'c9 avg s'];
      const sx0 = lay.nar ? 668 : 678, barHalf = lay.nar ? 54 : 66;
      chNames.forEach((lbl, i) => {
        const y = 49 + i * 16.5;
        const val = dispVec[i];
        ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
        ctx.font = `${i >= 8 ? 600 : 400} 9.8px ${T.mono}`;
        ctx.fillStyle = i >= 8 ? T.fg : T.fg3;
        ctx.fillText(lbl, lay.nar ? 597 : 602, y + 8);
        const midX = sx0 + barHalf;
        ctx.fillStyle = T.line; ctx.fillRect(midX, y + 1, 1, 9);
        const w = clamp(Math.abs(val), 0, 1) * barHalf;
        rrect(ctx, val >= 0 ? midX : midX - w, y + 1.5, Math.max(1.5, w), 8, 2);
        ctx.fillStyle = i === 9 ? T.good : (val >= 0 ? T.blue : T.red);
        ctx.fill();
        ctx.textAlign = 'right';
        ctx.font = `500 9.8px ${T.mono}`; ctx.fillStyle = T.fg2;
        ctx.fillText(val.toFixed(2), valX, y + 8);
      });

      // Right Bottom: 4-ReLU Dyadic Life Bump (y = 256..406)
      const tx = 438, ty = 290, tw = lay.nar ? 366 : 416, th = 94;
      const uVal = 9 * nbrSum - 0.5 * hv[8];
      const tsx = u => tx + (clamp(u, 0, 9) / 9) * tw;
      const tsy = v => ty + (1 - v) * th;
      const trapFn = u => {
        const rl = z => z > 0 ? z : 0;
        return 4 * rl(u - 2.125) - 4 * rl(u - 2.375) - 4 * rl(u - 3.625) + 4 * rl(u - 3.875);
      };
      const outY = trapFn(uVal);

      ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
      ctx.font = `600 11px ${T.sans}`; ctx.fillStyle = T.fg;
      ctx.fillText('4-ReLU Dyadic Life Bump', rx, 256);
      ctx.textAlign = 'right';
      ctx.font = `600 10px ${T.mono}`; ctx.fillStyle = outY >= 0.5 ? T.good : T.fg3;
      ctx.fillText(`u = 9s − 0.5a = ${uVal.toFixed(2)} → ${outY >= 0.5 ? 'ALIVE (1)' : 'DEAD (0)'}`, valX, 256);

      ctx.beginPath(); ctx.moveTo(tx, ty + th); ctx.lineTo(tx + tw, ty + th);
      ctx.strokeStyle = T.line2; ctx.lineWidth = 1; ctx.stroke();
      [0, 2, 3, 4, 6, 8, 9].forEach(u => {
        ctx.font = `500 9.8px ${T.mono}`; ctx.fillStyle = T.fg4; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
        ctx.fillText(String(u), tsx(u), ty + th + 6);
      });

      ctx.beginPath();
      ctx.moveTo(tsx(0), tsy(0));
      [2.125, 2.375, 3.625, 3.875, 9].forEach(u => ctx.lineTo(tsx(u), tsy(trapFn(u))));
      ctx.lineTo(tsx(9), tsy(0)); ctx.closePath();
      const grad = ctx.createLinearGradient(0, ty, 0, ty + th);
      grad.addColorStop(0, rgba(T.good, 0.24));
      grad.addColorStop(1, rgba(T.good, 0.02));
      ctx.fillStyle = grad; ctx.fill();

      ctx.beginPath();
      ctx.moveTo(tsx(0), tsy(0));
      [2.125, 2.375, 3.625, 3.875, 9].forEach(u => ctx.lineTo(tsx(u), tsy(trapFn(u))));
      ctx.strokeStyle = T.good; ctx.lineWidth = 2.4; ctx.stroke();

      haloText(ctx, 'ALIVE plateau [2.375, 3.625]', tsx(3.0), ty - 12, T.good, T.bg, 'center', `600 9.8px ${T.mono}`);

      const ux = tsx(uVal), uy = tsy(outY);
      ctx.save(); ctx.setLineDash([3, 3]);
      ctx.beginPath(); ctx.moveTo(ux, ty); ctx.lineTo(ux, ty + th);
      ctx.strokeStyle = outY >= 0.5 ? T.good : T.fg4; ctx.lineWidth = 1.2; ctx.stroke();
      ctx.restore();
      ctx.beginPath(); ctx.arc(ux, uy, 8, 0, Math.PI * 2);
      ctx.fillStyle = rgba(outY >= 0.5 ? T.good : T.fg3, 0.22); ctx.fill();
      ctx.beginPath(); ctx.arc(ux, uy, 4.8, 0, Math.PI * 2);
      ctx.fillStyle = outY >= 0.5 ? T.good : T.fg3; ctx.fill();
      ctx.strokeStyle = T.bg; ctx.lineWidth = 1.8; ctx.stroke();

      ctx.restore();

      const okAll = exact === N;
      nameCanvas(canvas, `Game of Life on a 16 by 16 ${state.view === 'torus' ? '3D torus' : 'flat board'}, generation ${state.gen}: ${alive} cells alive, ${exact} of ${N} match exact Life. Beside it, the attention, registers and output of the inspected cell.`);
      legendEl.innerHTML = `
        <span class="blue"><i></i>Alive cell (exact Life match)</span>
        <span class="bad"><i></i>Precision / zero-leak error</span>
        <span class="good"><i></i>Inspected 3×3 Moore attention wrap</span>
        <span style="margin-left:auto;color:var(--fg4)">${state.view === 'torus' ? 'Drag 3D torus to orbit' : `${CLICK} cells to paint`}</span>
      `;
      statusEl.innerHTML = `gen <b>${state.gen}</b> · alive <b>${alive}</b> · <span class="${okAll ? 'good' : 'bad'}">${exact}/${N} ${okAll ? 'EXACT' : 'DRIFT'}</span>`;
      voiceEl.innerHTML = okAll
        ? `<b>Live 338-core-weight transformer (${PREC_NAMES[state.prec]}):</b> Every cell on the 3D torus matches exact Conway’s Game of Life (<b>256/256</b>). Try <code>BF16 (8b)</code> (stays exact) vs <code>${(window.zhT || String)('10-bit clip')}</code> or <code>${(window.zhT || String)('Zero leak')}</code> to watch errors bloom in red.`
        : `<b>Circuit drift detected (${exact}/256 exact):</b> Crimson tiles disagree with exact Conway’s Game of Life under <code>${(window.zhT || String)(PREC_NAMES[state.prec])}</code>. Reset or switch back to <code>BF16</code> / <code>FP16</code> / <code>FP32</code> to restore exact execution.`;
    }

    bTor.onclick = () => { state.view = 'torus'; draw(); };
    bFlt.onclick = () => { state.view = 'flat'; draw(); };
    btnPlay.onclick = () => {
      state.playing = !state.playing;
      clearInterval(state.timer);
      if (state.playing) state.timer = setInterval(() => {
        if (visibleMap.get(fig) === false) return;
        transformerStep();
        draw();
      }, 180);
      draw();
    };
    btnStep.onclick = () => { state.playing = false; clearInterval(state.timer); transformerStep(); draw(); };
    btnReset.onclick = () => loadPreset(state.preset);
    selPre.onchange = () => loadPreset(selPre.value);
    selPrec.onchange = () => { state.prec = selPrec.value; loadPreset(state.preset); };

    if (io) io.observe(fig);
    attachOrbit(canvas, () => [WW, WH], state, draw, {
      minPitch: -0.35,
      maxPitch: 1.35,
      canOrbit: (x, y) => state.view === 'torus' && inScene(x, y),
      onClick: (x, y) => {
        if (state.view === 'torus' && inScene(x, y)) {
          for (let i = state.torusQuads.length - 1; i >= 0; i--) {
            const q = state.torusQuads[i];
            if (ptInPoly(x, y, q.pts)) {
              state.sel = { r: q.r, c: q.c };
              state.attnSel = computeAttnRow(state.h, q.r * W + q.c);
              draw();
              return;
            }
          }
        }
      },
    });

    canvas.addEventListener('click', ev => {
      if (state.view !== 'flat') return;
      const r = canvas.getBoundingClientRect();
      const x = (ev.clientX - r.left) * (WW / r.width);
      const y = (ev.clientY - r.top) * (WH / r.height);
      const col = Math.floor((x - bx) / cell);
      const row = Math.floor((y - by) / cell);
      if (row >= 0 && row < H && col >= 0 && col < W) {
        const i = row * W + col;
        const nxt = state.truth[i] ? 0 : 1;
        state.truth[i] = nxt;
        state.h[i][8] = nxt;
        state.sel = { r: row, c: col };
        state.attnSel = computeAttnRow(state.h, i);
        draw();
      }
    });

    controllers.set(fig.id, cmd => {
      if (cmd.prec) state.prec = cmd.prec;
      if (cmd.preset) loadPreset(cmd.preset);
      if (cmd.steps) {
        for (let k = 0; k < cmd.steps; k++) transformerStep();
      }
      draw();
    });

    loadPreset('r_pentomino_16x16');
    redrawFns.push(draw);
  }

  // =========================================================================
  // BOOTSTRAP & INTERACTIVE PROSE TRIGGERS (.act)
  // =========================================================================
  const srcFig = figs.find(f => f.dataset.src);
  if (!srcFig) return;

  // A phrase pressed before the data arrives is kept, and played when it does.
  let early = null;
  const plain = ev => !ev.metaKey && !ev.ctrlKey && !ev.shiftKey && !ev.altKey;
  const keep = ev => { const a = ev.target.closest && ev.target.closest('a.act[data-fig]'); if (a && plain(ev)) early = a; };
  document.addEventListener('click', keep);

  fetch(srcFig.dataset.src)
    .then(r => {
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return r.json();
    })
    .then(D => {
      const map = {
        'lt-how': mountFig1,
        'lt-audit': mountFig2,
        'lt-zeros': mountFig3,
        'lt-train': mountFig4,
        'lt-maze': mountFig5,
        'lt-gol': mountFig6,
      };
      return window.inTurns(figs, f => {
        if (map[f.id]) map[f.id](f, D);
        f.classList.add('ready');
      });
    })
    .then(() => {
      startAmbient();

      // Wire inline .act links
      document.removeEventListener('click', keep);
      all('a.act[data-fig]').forEach(a => {
        a.addEventListener('click', ev => {
          if (!plain(ev)) return;
          ev.preventDefault();
          const fid = a.dataset.fig;
          const target = document.getElementById(fid);
          if (!target) return;
          let cmd = {};
          try { cmd = JSON.parse(a.dataset.cmd || '{}'); } catch (_) {}
          const fn = controllers.get(fid);
          if (fn) fn(cmd);
          target.dispatchEvent(new Event('lt-command'));
          // A figure taller than the window starts at its tabs, so the one just pressed is in sight.
          target.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: target.offsetHeight > innerHeight - 80 ? 'start' : 'center' });
          target.classList.remove('lt-flash');
          void target.offsetWidth;
          target.classList.add('lt-flash');
        });
      });

      if (early) early.click();

      // Instant Light/Dark theme canvas repaint
      new MutationObserver(() => redrawFns.forEach(fn => fn())).observe(document.documentElement, {
        attributes: true,
        attributeFilter: ['data-theme'],
      });
    })
    .catch(err => {
      console.error('LoopedWSP figures failed to load:', err);
      figs.filter(f => !f.classList.contains('ready')).forEach(f => window.figureFailed && window.figureFailed(f));
    });
})();

/* The opening figure: two counters, one exact and one kept in float32. Math.fround() does the rounding. */
(function () {
  'use strict';
  const fig = document.getElementById('lt-stick');
  if (!fig) return;
  const WALL = 16777216, START = WALL - 3, END = WALL + 9, BIAS = -30998529;
  const fmt = n => (n < 0 ? '\u2212' : '') + Math.abs(n).toLocaleString('en-US');
  const make = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
  const body = fig.querySelector('.lt-stick-body');
  const row = (cls, name) => { const r = make('div', 'lt-stick-row ' + cls), v = make('b'); r.append(make('span', '', name), v); return [r, v]; };
  const [exactRow, exactV] = row('exact', 'Exact'), [floatRow, floatV] = row('float', 'In float32');
  const line = make('div', 'lt-stick-line'), say = make('p', 'q-say'), bar = make('div', 'q-bar');
  line.setAttribute('aria-hidden', 'true'); say.setAttribute('role', 'status');
  const add = make('button', 'q-go', '+1'), bias = make('button', 'q-btn', 'The solver\u2019s number'), again = make('button', 'q-btn', 'Start over');
  [add, bias, again].forEach(b => { b.type = 'button'; bar.append(b); });
  add.setAttribute('aria-label', 'Add 1 to both');
  body.append(exactRow, floatRow, line, say, bar);
  let exact = START, float = START, solver = false;
  function draw() {
    exactV.textContent = fmt(exact); floatV.textContent = fmt(float);
    floatV.classList.toggle('off', float !== exact);
    // Every mark is a whole number. The tall ones are those float32 can hold.
    const from = solver ? BIAS - 7 : WALL - 6, span = 16, at = v => (v - from + 0.5) / span * 100;
    line.replaceChildren();
    for (let v = from; v < from + span; v++) {
      const i = make('i', Math.fround(v) === v ? 'held' : ''); i.style.left = at(v) + '%'; line.append(i);
    }
    const mark = (cls, v) => { const m = make('em', cls); m.style.left = at(v) + '%'; line.append(m); };
    mark('exact', exact); mark(float === exact ? 'float' : 'float off', float);
    const lost = exact - float;
    say.textContent = solver ? 'This number starts the last stage of the maze solver. float32 cannot hold it and keeps the even number beside it, so the stage never starts.'
      : exact === START ? 'Press +1 and watch both counters. Tall marks are the numbers float32 can hold.'
      : lost === 0 ? (exact === WALL ? 'Still together. Press it once more.' : 'Both counters agree.')
      : lost === 1 ? 'The float32 counter did not move. It has no 16,777,217, so it rounds back to 16,777,216.'
      : `Stuck. It has now lost ${lost} presses in a row.`;
    add.disabled = solver || exact >= END;
    bias.setAttribute('aria-pressed', String(solver));
  }
  const press = () => { if (solver || exact >= END) return; exact += 1; float = Math.fround(float + 1); draw(); };
  const show = on => { solver = on; exact = on ? BIAS : START; float = Math.fround(exact); draw(); };
  add.addEventListener('click', press);
  bias.addEventListener('click', () => show(true));
  again.addEventListener('click', () => show(false));
  document.addEventListener('click', e => {
    const a = e.target.closest && e.target.closest('a.act[href="#lt-stick"]');
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    if (a.dataset.stick === 'solver') show(true); else { if (solver) show(false); press(); }
    const r = fig.getBoundingClientRect();
    if (r.top < 0 || r.bottom > innerHeight) fig.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'center' });
  });
  draw();
})();
