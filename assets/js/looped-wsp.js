/* Looped Weight-Space Programming — Interactive Figures & Live Neural Execution Lab
   Zero external dependencies. Compact editorial chrome (Distill / Tufte / Ciechanowski):
     1. #wsp-gol-lab        Live 1-layer 1-head Conway's Game of Life transformer + bump curve
     2. #wsp-census         25-network (+2 ours) census, ULP ruler, rescue arc & linked brushing
     3. #wsp-basin          Zero-wall survival curves + crosshair & curve-spotlight mantissa cliff
     4. #wsp-generalization 6x6 pill matrix (NL-mask), 2-phase wavefront rail & snake budget bar
     5. #wsp-landscape      1D slices + crosshair, Tufte Adam dumbbell chart & 99.99% energy ribbon
     6. #wsp-rescue         Float32 rescue rail, o(t) crosshair & live Math.fround() trapezoid
*/
(function () {
  'use strict';

  const CONTROLLERS = {};
  const THEME_REDRAWS = [];

  function onThemeChange(fn) {
    THEME_REDRAWS.push(fn);
  }

  function setupCanvas(canvas, cssW, cssH) {
    const dpr = Math.min(2.5, window.devicePixelRatio || 1);
    canvas.width = Math.round(cssW * dpr);
    canvas.height = Math.round(cssH * dpr);
    canvas.style.width = `${cssW}px`;
    canvas.style.height = `${cssH}px`;
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return ctx;
  }

  function attachHoverTip(pane) {
    pane.style.position = 'relative';
    const tip = el('div', { class: 'wsp-hover-tip' });
    pane.appendChild(tip);
    return {
      show(ev, html) {
        const rect = pane.getBoundingClientRect();
        tip.innerHTML = html;
        tip.classList.add('show');
        let x = ev.clientX - rect.left + 12;
        let y = ev.clientY - rect.top - 10;
        const tw = tip.offsetWidth || 168;
        const th = tip.offsetHeight || 40;
        if (x + tw > rect.width - 6) x = Math.max(6, ev.clientX - rect.left - tw - 12);
        if (y + th > rect.height - 6) y = Math.max(6, rect.height - th - 6);
        if (y < 4) y = 4;
        tip.style.left = `${x}px`;
        tip.style.top = `${y}px`;
      },
      hide() {
        tip.classList.remove('show');
      },
    };
  }

  const NS = 'http://www.w3.org/2000/svg';
  function el(tag, attrs, children) {
    const node = document.createElement(tag);
    if (attrs) {
      for (const [k, v] of Object.entries(attrs)) {
        if (k === 'class') node.className = v;
        else if (k === 'text') node.textContent = v;
        else if (k === 'html') node.innerHTML = v;
        else if (k.startsWith('on') && typeof v === 'function') node.addEventListener(k.slice(2), v);
        else if (v !== null && v !== undefined) node.setAttribute(k, String(v));
      }
    }
    if (children) {
      for (const c of Array.isArray(children) ? children : [children]) {
        if (c === null || c === undefined) continue;
        node.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
      }
    }
    return node;
  }

  function svgEl(tag, attrs, children) {
    const node = document.createElementNS(NS, tag);
    if (attrs) {
      for (const [k, v] of Object.entries(attrs)) {
        if (k === 'text') node.textContent = v;
        else if (v !== null && v !== undefined) node.setAttribute(k, String(v));
      }
    }
    if (children) {
      for (const c of Array.isArray(children) ? children : [children]) {
        if (c === null || c === undefined) continue;
        node.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
      }
    }
    return node;
  }

  function svgXFromEvent(svg, ev, vw) {
    const rect = svg.getBoundingClientRect();
    if (!rect.width) return 0;
    return ((ev.clientX - rect.left) / rect.width) * vw;
  }

  function fmtInt(n) {
    return Number(n).toLocaleString('en-US');
  }

  const SUP = { '-': '⁻', '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹' };
  function toSup(n) {
    return String(n).split('').map(c => SUP[c] || c).join('');
  }

  function fmtSci(v) {
    if (v === 0) return '0';
    if (Math.abs(v) >= 1e5 || (Math.abs(v) > 0 && Math.abs(v) < 1e-2)) {
      const e = Math.floor(Math.log10(Math.abs(v)));
      const m = v / Math.pow(10, e);
      return `${m.toFixed(1)}×10${toSup(e)}`;
    }
    return Math.abs(v) >= 100 ? fmtInt(Math.round(v)) : Number(v).toPrecision(3);
  }

  // Exact IEEE-754 float64 mantissa truncation in JS using DataView (mirrors Python exp2)
  const _f64Buf = new ArrayBuffer(8);
  const _f64View = new DataView(_f64Buf);
  function quantVal(x, keepBits) {
    if (!keepBits || keepBits >= 53 || !Number.isFinite(x) || x === 0) return x;
    const drop = 53 - keepBits;
    _f64View.setFloat64(0, x, true);
    let lo = _f64View.getUint32(0, true);
    let hi = _f64View.getUint32(4, true);
    if (drop < 32) {
      const mask = (~((1 << drop) - 1)) >>> 0;
      lo = (lo & mask) >>> 0;
    } else {
      lo = 0;
      const hiDrop = drop - 32;
      const mask = (~((1 << hiDrop) - 1)) >>> 0;
      hi = (hi & mask) >>> 0;
    }
    _f64View.setUint32(0, lo, true);
    _f64View.setUint32(4, hi, true);
    return _f64View.getFloat64(0, true);
  }

  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function randn(rng) {
    const u1 = Math.max(1e-12, rng());
    const u2 = rng();
    return Math.sqrt(-2.0 * Math.log(u1)) * Math.cos(2.0 * Math.PI * u2);
  }

  function cssVar(name, fallback) {
    const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
    return v || fallback;
  }

  const COLORS = {
    parity: '#0155bf',
    chains: '#b57614',
    graph: '#8f3f71',
    maze_19k: '#0e9972',
    maze_928: '#ad2111',
    clrs_mst_prim: '#af3a03',
    maze_891_fp32: '#0387e7',
    gol_338: '#10b981',
  };

  // ===========================================================================
  // FIGURE 1: LIVE IN-BROWSER CONWAY'S GAME OF LIFE TRANSFORMER
  // ===========================================================================
  function mountGolLab(fig, data) {
    const gl = data.gol_live;
    const H = gl.H, W = gl.W, N = H * W, D = gl.d_model, DK = gl.dk, DFF = gl.d_ff;
    const baseW = gl.weights;

    let presetKey = 'r_pentomino_16x16';
    let precisionMode = 'fp64';
    let clickMode = 'inspect';
    let selCell = 7 * W + 7;
    let gen = 0;
    let playing = false;
    let timer = null;

    let curW = null;
    let H_mat = new Float64Array(N * D);
    let gtGrid = new Uint8Array(N);
    let trail = new Float32Array(N);
    let lastAttnRow = new Float64Array(N);
    let lastPreFfnSel = new Float64Array(D);

    function buildWeights(mode) {
      const rng = mulberry32(4242);
      const qBits = mode === 'fp32' ? 24 : mode === 'fp16' ? 11 : mode === 'b10' ? 10 : mode === 'bf16' ? 8 : 53;
      const noiseMode = mode === 'dense_1e4' ? 'dense_add' : mode === 'nz_1e4' ? 'nz_rel' : null;
      const sigma = 1e-4;

      function xform2d(mat, perturb) {
        return mat.map(row => row.map(v => {
          let x = v;
          if (perturb && noiseMode === 'dense_add') x += randn(rng) * sigma;
          else if (perturb && noiseMode === 'nz_rel' && x !== 0) x *= (1.0 + randn(rng) * sigma);
          return quantVal(x, qBits);
        }));
      }
      function xform1d(vec, perturb) {
        return vec.map(v => {
          let x = v;
          if (perturb && noiseMode === 'dense_add') x += randn(rng) * sigma;
          else if (perturb && noiseMode === 'nz_rel' && x !== 0) x *= (1.0 + randn(rng) * sigma);
          return quantVal(x, qBits);
        });
      }
      return {
        qBits,
        E_char: xform2d(baseW.E_char, false),
        E_row: xform2d(baseW.E_row, false),
        E_col: xform2d(baseW.E_col, false),
        Wq: xform2d(baseW.Wq, true),
        Wk: xform2d(baseW.Wk, true),
        Wv: xform2d(baseW.Wv, true),
        Wo: xform2d(baseW.Wo, true),
        W1: xform2d(baseW.W1, true),
        b1: xform1d(baseW.b1, true),
        W2: xform2d(baseW.W2, true),
        b2: xform1d(baseW.b2, true),
        W_out: xform2d(baseW.W_out, true),
        b_out: xform1d(baseW.b_out, true),
      };
    }

    function embedGrid(gridArr, resetTrail) {
      curW = buildWeights(precisionMode);
      const q = (v) => quantVal(v, curW.qBits);
      if (resetTrail) trail.fill(0);
      for (let r = 0; r < H; r++) {
        for (let c = 0; c < W; c++) {
          const i = r * W + c;
          const alive = gridArr[i] ? 1 : 0;
          gtGrid[i] = alive;
          const off = i * D;
          for (let d = 0; d < D; d++) {
            H_mat[off + d] = q(curW.E_char[alive][d] + curW.E_row[r][d] + curW.E_col[c][d]);
          }
        }
      }
      gen = 0;
      computeAttentionForSel();
    }

    function golStepGT(src) {
      const dst = new Uint8Array(N);
      for (let r = 0; r < H; r++) {
        for (let c = 0; c < W; c++) {
          let nbr = 0;
          for (let dr = -1; dr <= 1; dr++) {
            for (let dc = -1; dc <= 1; dc++) {
              if (dr === 0 && dc === 0) continue;
              nbr += src[((r + dr + H) % H) * W + ((c + dc + W) % W)];
            }
          }
          const a = src[r * W + c];
          dst[r * W + c] = (nbr === 3 || (a === 1 && nbr === 2)) ? 1 : 0;
        }
      }
      return dst;
    }

    function computeAttentionForSel() {
      const w = curW;
      const q = (v) => quantVal(v, w.qBits);
      const invSqrt = q(1.0 / Math.sqrt(DK));
      const Qs = new Float64Array(DK);
      const offS = selCell * D;
      for (let k = 0; k < DK; k++) {
        let sum = 0;
        for (let d = 0; d < D; d++) sum += H_mat[offS + d] * w.Wq[d][k];
        Qs[k] = q(sum * invSqrt);
      }
      const scores = new Float64Array(N);
      let smax = -Infinity;
      for (let j = 0; j < N; j++) {
        const offJ = j * D;
        let dot = 0;
        for (let k = 0; k < DK; k++) {
          let kj = 0;
          for (let d = 0; d < D; d++) kj += H_mat[offJ + d] * w.Wk[d][k];
          dot += Qs[k] * q(kj);
        }
        scores[j] = q(dot);
        if (scores[j] > smax) smax = scores[j];
      }
      let denom = 0;
      for (let j = 0; j < N; j++) {
        const e = q(Math.exp(q(scores[j] - smax)));
        lastAttnRow[j] = e;
        denom += e;
      }
      denom = q(denom);
      let vSum = 0;
      for (let j = 0; j < N; j++) {
        lastAttnRow[j] = q(lastAttnRow[j] / denom);
        let vj = 0;
        for (let d = 0; d < D; d++) vj += H_mat[j * D + d] * w.Wv[d][0];
        vSum += lastAttnRow[j] * q(vj);
      }
      for (let d = 0; d < D; d++) {
        lastPreFfnSel[d] = q(H_mat[offS + d] + q(vSum) * w.Wo[0][d]);
      }
    }

    function predictGrid() {
      const pred = new Uint8Array(N);
      const w = curW;
      for (let i = 0; i < N; i++) {
        const off = i * D;
        let l0 = w.b_out[0], l1 = w.b_out[1];
        for (let d = 0; d < D; d++) {
          l0 += H_mat[off + d] * w.W_out[d][0];
          l1 += H_mat[off + d] * w.W_out[d][1];
        }
        pred[i] = l1 > l0 ? 1 : 0;
      }
      return pred;
    }

    function stepTransformer() {
      const prevPred = predictGrid();
      for (let i = 0; i < N; i++) {
        trail[i] = prevPred[i] ? 1.0 : trail[i] * 0.62;
        if (trail[i] < 0.05) trail[i] = 0;
      }

      const w = curW;
      const q = (v) => quantVal(v, w.qBits);
      const invSqrt = q(1.0 / Math.sqrt(DK));

      const Q = new Float64Array(N * DK);
      const K = new Float64Array(N * DK);
      const V = new Float64Array(N);
      for (let i = 0; i < N; i++) {
        const off = i * D;
        for (let k = 0; k < DK; k++) {
          let sq = 0, sk = 0;
          for (let d = 0; d < D; d++) {
            const hd = H_mat[off + d];
            sq += hd * w.Wq[d][k];
            sk += hd * w.Wk[d][k];
          }
          Q[i * DK + k] = q(q(sq) * invSqrt);
          K[i * DK + k] = q(sk);
        }
        let sv = 0;
        for (let d = 0; d < D; d++) sv += H_mat[off + d] * w.Wv[d][0];
        V[i] = q(sv);
      }

      const H1 = new Float64Array(N * D);
      const rowS = new Float64Array(N);
      for (let i = 0; i < N; i++) {
        let smax = -Infinity;
        const qiOff = i * DK;
        for (let j = 0; j < N; j++) {
          const kjOff = j * DK;
          let dot = 0;
          for (let k = 0; k < DK; k++) dot += Q[qiOff + k] * K[kjOff + k];
          const s = q(dot);
          rowS[j] = s;
          if (s > smax) smax = s;
        }
        let denom = 0;
        for (let j = 0; j < N; j++) {
          const e = q(Math.exp(q(rowS[j] - smax)));
          rowS[j] = e;
          denom += e;
        }
        denom = q(denom);
        let av = 0;
        for (let j = 0; j < N; j++) {
          const aij = q(rowS[j] / denom);
          if (i === selCell) lastAttnRow[j] = aij;
          av += aij * V[j];
        }
        av = q(av);
        const off = i * D;
        for (let d = 0; d < D; d++) {
          const val = q(H_mat[off + d] + q(av * w.Wo[0][d]));
          H1[off + d] = val;
          if (i === selCell) lastPreFfnSel[d] = val;
        }
      }

      const hidden = new Float64Array(DFF);
      for (let i = 0; i < N; i++) {
        const off = i * D;
        for (let f = 0; f < DFF; f++) {
          let z = w.b1[f];
          for (let d = 0; d < D; d++) z += H1[off + d] * w.W1[d][f];
          z = q(z);
          hidden[f] = z > 0 ? z : 0;
        }
        for (let d = 0; d < D; d++) {
          let o = w.b2[d];
          for (let f = 0; f < DFF; f++) o += hidden[f] * w.W2[f][d];
          H_mat[off + d] = q(H1[off + d] + q(o));
        }
      }

      gtGrid = golStepGT(gtGrid);
      gen += 1;
    }

    // Build compact UI (zero KPI boxes; telemetry lives in the top bar)
    const card = el('div', { class: 'wsp-card' });
    const btnPlay = el('button', { class: 'wsp-btn primary', text: '▶ Play' });
    const btnStep = el('button', { class: 'wsp-btn', text: '+1 loop' });
    const btnReset = el('button', { class: 'wsp-btn', text: 'Reset' });

    const selPreset = el('select', { class: 'wsp-select', 'aria-label': 'Game of Life preset' }, [
      el('option', { value: 'r_pentomino_16x16', text: 'R-pentomino' }),
      el('option', { value: 'glider_16x16', text: 'Glider (torus)' }),
      el('option', { value: 'oscillators_16x16', text: 'Oscillators' }),
      el('option', { value: 'acorn_16x16', text: 'Acorn' }),
      el('option', { value: 'clear', text: 'Blank (draw)' }),
    ]);

    const selPrec = el('select', { class: 'wsp-select', 'aria-label': 'Weight precision or noise' }, [
      el('option', { value: 'fp64', text: 'FP64 (53b)' }),
      el('option', { value: 'fp32', text: 'FP32 (24b)' }),
      el('option', { value: 'fp16', text: 'FP16 (11b)' }),
      el('option', { value: 'b10', text: '10-bit (cliff)' }),
      el('option', { value: 'bf16', text: 'BF16 (8b)' }),
      el('option', { value: 'nz_1e4', text: 'nz_rel σ=1e−4' }),
      el('option', { value: 'dense_1e4', text: 'dense σ=1e−4' }),
    ]);

    const btnInspect = el('button', { class: 'wsp-btn active', text: 'Inspect' });
    const btnDraw = el('button', { class: 'wsp-btn', text: 'Draw' });
    const modeSeg = el('div', { class: 'wsp-seg' }, [btnInspect, btnDraw]);

    const metaEl = el('div', { class: 'wsp-meta' });

    const bar = el('div', { class: 'wsp-bar' }, [
      el('div', { class: 'wsp-controls' }, [btnPlay, btnStep, btnReset, selPreset, selPrec, modeSeg]),
      metaEl,
    ]);

    const BOARD_PX = 256;
    const ATTN_PX = 160;
    const cvBoard = el('canvas');
    const cvAttn = el('canvas');
    const boardSub = el('span', { class: 'wsp-pane-sub', text: 'click cell' });
    const attnSub = el('span', { class: 'wsp-pane-sub' });
    const chContainer = el('div', { class: 'wsp-ch-grid' });
    const bumpHeader = el('div', { class: 'wsp-pane-h', style: 'margin-bottom:4px;' });
    const bumpHost = el('div');

    const leftPane = el('div', { class: 'wsp-pane' }, [
      el('div', { class: 'wsp-pane-h' }, [el('span', { text: '16×16 Torus State (argmax)' }), boardSub]),
      el('div', { class: 'wsp-canvas-wrap' }, [cvBoard]),
    ]);

    const rightPane = el('div', { class: 'wsp-pane' }, [
      el('div', { class: 'wsp-pane-h' }, [el('span', { text: 'Head 0 Quartic Attention & 10-d Stream' }), attnSub]),
      el('div', { class: 'wsp-gol-top' }, [
        el('div', { class: 'wsp-canvas-wrap' }, [cvAttn]),
        chContainer,
      ]),
      el('div', { class: 'wsp-bump-wrap' }, [bumpHeader, bumpHost]),
    ]);

    const body = el('div', { class: 'wsp-body' }, [
      el('div', { class: 'wsp-split-gol' }, [leftPane, rightPane]),
    ]);
    card.appendChild(bar);
    card.appendChild(body);
    fig.insertBefore(card, fig.querySelector('figcaption'));

    const CH_LABELS = ['c0 cos θr', 'c1 sin θr', 'c2 cos2θr', 'c3 sin2θr', 'c4 cos θc', 'c5 sin θc', 'c6 cos2θc', 'c7 sin2θc', 'c8 alive a', 'c9 avg s'];

    function drawBumpSvg(uVal, aVal, sVal) {
      const VW = 420, VH = 78, PL = 22, PR = 14, PT = 14, PB = 20;
      const sx = (u) => PL + (Math.max(0, Math.min(9, u)) / 9) * (VW - PL - PR);
      const sy = (y) => VH - PB - y * (VH - PT - PB);
      const svg = svgEl('svg', { class: 'wsp-svg', viewBox: `0 0 ${VW} ${VH}` });

      // Shaded ALIVE plateau [2.375, 3.625]
      svg.appendChild(svgEl('rect', {
        x: sx(2.375), y: PT, width: sx(3.625) - sx(2.375), height: VH - PT - PB,
        fill: 'var(--good)', 'fill-opacity': 0.11,
      }));
      // Baseline
      svg.appendChild(svgEl('line', { x1: PL, y1: sy(0), x2: VW - PR, y2: sy(0), stroke: 'var(--line-2)' }));
      // 4-ReLU dyadic bump curve: knots at 2.25, 2.375, 3.625, 3.75
      const pts = [[0, 0], [2.25, 0], [2.375, 1], [3.625, 1], [3.75, 0], [9, 0]]
        .map(([x, y]) => `${sx(x).toFixed(1)},${sy(y).toFixed(1)}`).join(' ');
      svg.appendChild(svgEl('polyline', { points: pts, fill: 'none', stroke: 'var(--good)', 'stroke-width': 1.8 }));

      // Axis ticks
      for (const u of [0, 2, 3, 4, 6, 8, 9]) {
        const px = sx(u);
        svg.appendChild(svgEl('line', { x1: px, y1: sy(0), x2: px, y2: sy(0) + 3.5, stroke: 'var(--line-2)' }));
        svg.appendChild(svgEl('text', { x: px, y: VH - 5, 'font-size': 8.8, 'text-anchor': 'middle', class: 'mono', text: String(u) }));
      }
      svg.appendChild(svgEl('text', {
        x: sx(3), y: PT - 3, 'font-size': 8.5, 'text-anchor': 'middle', class: 'mono',
        style: 'fill:var(--good);font-weight:600;', text: 'ALIVE [2.375, 3.625]',
      }));

      // Live bump evaluation
      const yOut = Math.max(0, Math.min(1,
        8 * Math.max(0, uVal - 2.25) - 8 * Math.max(0, uVal - 2.375)
        - 8 * Math.max(0, uVal - 3.625) + 8 * Math.max(0, uVal - 3.75)
      ));
      const ux = sx(uVal), uy = sy(yOut);
      const willLive = yOut > 0.5;
      const dotCol = willLive ? 'var(--good)' : 'var(--accent)';
      svg.appendChild(svgEl('line', { x1: ux, y1: sy(0), x2: ux, y2: uy, stroke: dotCol, 'stroke-dasharray': '2 2', 'stroke-width': 1.2 }));
      svg.appendChild(svgEl('circle', { cx: ux, cy: uy, r: 4.5, fill: dotCol, stroke: 'var(--bg)', 'stroke-width': 1.4 }));
      const labelLeft = uVal > 6.8;
      const lx = (uVal >= 2.2 && uVal <= 3.9) ? sx(3.92) : ux + (labelLeft ? -7 : 7);
      const ly = (uVal >= 2.2 && uVal <= 3.9) ? PT + 14 : Math.max(PT + 10, uy - 4);
      svg.appendChild(svgEl('text', {
        x: lx, y: ly,
        'font-size': 9, 'text-anchor': labelLeft ? 'end' : 'start', class: 'mono halo',
        style: `fill:${dotCol};font-weight:600;`,
        text: `u=${uVal.toFixed(2)} → ${willLive ? 'ALIVE' : 'DEAD'}`,
      }));

      bumpHeader.innerHTML = '';
      bumpHeader.appendChild(el('span', { text: '4-ReLU Dyadic Life Bump' }));
      bumpHeader.appendChild(el('span', {
        class: 'wsp-pane-sub',
        text: `9s=${(9 * sVal).toFixed(2)} · a=${aVal.toFixed(2)} · u=${uVal.toFixed(3)}`,
      }));
      bumpHost.innerHTML = '';
      bumpHost.appendChild(svg);
    }

    function render() {
      const pred = predictGrid();
      const sr = Math.floor(selCell / W), sc = selCell % W;
      let alive = 0, exact = 0;
      for (let i = 0; i < N; i++) {
        alive += pred[i];
        if (pred[i] === gtGrid[i]) exact += 1;
      }

      const bg = cssVar('--bg', '#fcfbf9');
      const line = cssVar('--line', '#e6e4de');
      const accent = cssVar('--accent', '#0155bf');
      const bad = cssVar('--bad', '#ad2111');
      const good = cssVar('--good', '#0e9972');

      // Draw HiDPI Board with ghost trail & 3x3 toroidal neighborhood ring
      const ctx = setupCanvas(cvBoard, BOARD_PX, BOARD_PX);
      const cellPx = BOARD_PX / W;
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, BOARD_PX, BOARD_PX);

      for (let r = 0; r < H; r++) {
        for (let c = 0; c < W; c++) {
          const i = r * W + c;
          const x = c * cellPx, y = r * cellPx;
          // 3x3 toroidal Moore neighborhood tint around inspected cell
          const dr = Math.min(Math.abs(r - sr), H - Math.abs(r - sr));
          const dc = Math.min(Math.abs(c - sc), W - Math.abs(c - sc));
          if (dr <= 1 && dc <= 1) {
            ctx.fillStyle = 'rgba(14, 153, 114, 0.09)';
            ctx.fillRect(x, y, cellPx, cellPx);
          }
          if (pred[i]) {
            ctx.fillStyle = pred[i] === gtGrid[i] ? accent : bad;
            ctx.beginPath();
            ctx.roundRect(x + 1.4, y + 1.4, cellPx - 2.8, cellPx - 2.8, 2.5);
            ctx.fill();
          } else if (gtGrid[i]) {
            ctx.fillStyle = 'rgba(173, 33, 17, 0.24)';
            ctx.fillRect(x + 1.5, y + 1.5, cellPx - 3, cellPx - 3);
            ctx.strokeStyle = bad;
            ctx.lineWidth = 1;
            ctx.strokeRect(x + 2, y + 2, cellPx - 4, cellPx - 4);
          } else if (trail[i] > 0.05) {
            ctx.fillStyle = `rgba(1, 85, 191, ${(trail[i] * 0.20).toFixed(3)})`;
            ctx.beginPath();
            ctx.roundRect(x + 2.5, y + 2.5, cellPx - 5, cellPx - 5, 2);
            ctx.fill();
          }
          ctx.strokeStyle = line;
          ctx.lineWidth = 0.5;
          ctx.strokeRect(x + 0.25, y + 0.25, cellPx - 0.5, cellPx - 0.5);
        }
      }
      ctx.strokeStyle = good;
      ctx.lineWidth = 2;
      ctx.strokeRect(sc * cellPx + 1, sr * cellPx + 1, cellPx - 2, cellPx - 2);

      // Draw HiDPI Attention Map
      const actx = setupCanvas(cvAttn, ATTN_PX, ATTN_PX);
      const aPx = ATTN_PX / W;
      actx.fillStyle = bg;
      actx.fillRect(0, 0, ATTN_PX, ATTN_PX);
      const sortedA = Array.from(lastAttnRow).sort((a, b) => b - a);
      const maxA = sortedA[0] || 0;
      let top9Sum = 0;
      for (let k = 0; k < 9; k++) top9Sum += sortedA[k] || 0;

      for (let r = 0; r < H; r++) {
        for (let c = 0; c < W; c++) {
          const wv = lastAttnRow[r * W + c];
          const norm = maxA > 0 ? Math.min(1, wv / 0.115) : 0;
          if (norm > 0.01) {
            actx.fillStyle = `rgba(14, 153, 114, ${(0.12 + 0.86 * norm).toFixed(3)})`;
            actx.fillRect(c * aPx + 0.5, r * aPx + 0.5, aPx - 1, aPx - 1);
          }
          actx.strokeStyle = line;
          actx.lineWidth = 0.45;
          actx.strokeRect(c * aPx + 0.25, r * aPx + 0.25, aPx - 0.5, aPx - 0.5);
        }
      }
      actx.strokeStyle = accent;
      actx.lineWidth = 1.8;
      actx.strokeRect(sc * aPx + 0.9, sr * aPx + 0.9, aPx - 1.8, aPx - 1.8);

      // Compact inline header telemetry
      const okCls = exact === N ? 'good' : 'bad';
      metaEl.innerHTML = `<span>gen <b>${gen}</b></span><span>alive <b>${alive}</b></span><span class="${okCls}">${exact}/${N} ${exact === N ? 'EXACT' : 'ERR'}</span>`;
      attnSub.textContent = `(${sr},${sc}) · Σtop9=${top9Sum.toFixed(4)}`;

      // Diverging signed channel bars (-1 ← 0 → +1)
      chContainer.innerHTML = '';
      for (let d = 0; d < D; d++) {
        const val = lastPreFfnSel[d];
        const mag = Math.min(1, Math.abs(val));
        const leftPct = val >= 0 ? 50 : 50 - mag * 50;
        const widthPct = Math.max(1.5, mag * 50);
        const fill = el('div', {
          class: 'wsp-ch-fill' + (val < 0 ? ' neg' : d >= 8 ? ' good' : ''),
          style: `left:${leftPct.toFixed(1)}%;width:${widthPct.toFixed(1)}%`,
        });
        chContainer.appendChild(el('div', { class: 'wsp-ch-row' + (d >= 8 ? ' hi' : '') }, [
          el('span', { text: CH_LABELS[d] }),
          el('div', { class: 'wsp-ch-bar' }, [el('span', { class: 'wsp-ch-zero' }), fill]),
          el('span', { style: 'text-align:right;', text: val.toFixed(2) }),
        ]));
      }

      const aVal = lastPreFfnSel[8];
      const sVal = lastPreFfnSel[9];
      drawBumpSvg(9.0 * sVal - 0.5 * aVal, aVal, sVal);
    }

    function loadPreset(key) {
      presetKey = key;
      stopPlay();
      const arr = key === 'clear' ? new Array(N).fill(0) : gl.presets[key].grid;
      embedGrid(arr, true);
      render();
    }

    function stopPlay() {
      playing = false;
      btnPlay.textContent = '▶ Play';
      if (timer) { clearInterval(timer); timer = null; }
    }

    btnPlay.addEventListener('click', () => {
      if (playing) stopPlay();
      else {
        playing = true;
        btnPlay.textContent = '⏸ Pause';
        timer = setInterval(() => { stepTransformer(); render(); }, 180);
      }
    });
    btnStep.addEventListener('click', () => { stopPlay(); stepTransformer(); render(); });
    btnReset.addEventListener('click', () => loadPreset(presetKey));
    selPreset.addEventListener('change', () => loadPreset(selPreset.value));
    selPrec.addEventListener('change', () => {
      precisionMode = selPrec.value;
      embedGrid(Array.from(gtGrid), false);
      render();
    });
    btnInspect.addEventListener('click', () => {
      clickMode = 'inspect';
      btnInspect.classList.add('active');
      btnDraw.classList.remove('active');
      boardSub.textContent = 'click cell';
    });
    btnDraw.addEventListener('click', () => {
      clickMode = 'draw';
      btnDraw.classList.add('active');
      btnInspect.classList.remove('active');
      boardSub.textContent = 'click cells to toggle';
    });

    cvBoard.addEventListener('click', (ev) => {
      const rect = cvBoard.getBoundingClientRect();
      const c = Math.max(0, Math.min(W - 1, Math.floor(((ev.clientX - rect.left) / rect.width) * W)));
      const r = Math.max(0, Math.min(H - 1, Math.floor(((ev.clientY - rect.top) / rect.height) * H)));
      const idx = r * W + c;
      if (clickMode === 'draw') {
        stopPlay();
        const cur = Array.from(predictGrid());
        cur[idx] = cur[idx] ? 0 : 1;
        selCell = idx;
        embedGrid(cur, false);
      } else {
        selCell = idx;
        computeAttentionForSel();
      }
      render();
    });

    onThemeChange(render);
    loadPreset(presetKey);

    CONTROLLERS['wsp-gol-lab'] = function (cmd) {
      if (!cmd) return;
      if (cmd.preset) { selPreset.value = cmd.preset; loadPreset(cmd.preset); }
      if (cmd.prec) {
        precisionMode = cmd.prec;
        selPrec.value = cmd.prec;
        embedGrid(Array.from(gtGrid), false);
        render();
      }
      if (cmd.steps) {
        stopPlay();
        for (let i = 0; i < cmd.steps; i++) stepTransformer();
        render();
      }
      if (cmd.play && !playing) btnPlay.click();
    };
  }

  // ===========================================================================
  // FIGURE 2: 25-NETWORK (+2 OURS) CENSUS, ULP RULER & LINKED BRUSHING
  // ===========================================================================
  function mountCensus(fig, data) {
    const precMap = {};
    for (const p of data.exp1.precision) precMap[`${p.group}:${p.name}`] = p;

    const rows = data.exp1.census.map((c) => {
      const pr = precMap[`${c.group}:${c.name}`];
      return {
        name: c.name,
        group: c.group,
        total: c.total_params,
        nnz: c.nonzero_params,
        sparsity: c.sparsity_pct,
        max_abs: c.max_abs,
        d_model: c.d_model,
        layers: c.n_layers,
        heads: c.n_heads,
        f32: pr ? (pr.f32_ok ? 'pass' : 'fail') : 'untested',
        ours: false,
      };
    });

    const s891 = data.exp5.maze_891_fp32.ours_stats;
    rows.push({
      name: 'maze_891_fp32 (ours)',
      group: 'ours',
      total: s891.total_dense,
      nnz: s891.total_nnz,
      sparsity: Number((100 * (1 - s891.total_nnz / s891.total_dense)).toFixed(2)),
      max_abs: s891.max_abs,
      d_model: 12, layers: 1, heads: 3, f32: 'pass', ours: true,
    });
    const sGol = data.exp5.gol.stats_16x16;
    rows.push({
      name: 'gol_338_core (ours)',
      group: 'ours',
      total: sGol.core_dense,
      nnz: sGol.core_nnz,
      sparsity: Number((100 * (1 - sGol.core_nnz / sGol.core_dense)).toFixed(2)),
      max_abs: sGol.max_abs,
      d_model: 10, layers: 1, heads: 1, f32: 'pass', ours: true,
    });

    let filter = 'all';
    let scatterView = 'wall';
    let sortKey = 'max_abs';
    let sortAsc = false;
    let activeName = 'maze_size_1k';
    let hoverName = null;

    const nCore = rows.filter(r => r.group === 'core').length;
    const nMore = rows.filter(r => r.group === 'more').length;
    const nOurs = rows.filter(r => r.group === 'ours').length;
    const nFail = rows.filter(r => r.f32 === 'fail').length;
    const nPassAudited = rows.filter(r => !r.ours && r.f32 === 'pass').length;
    const nAudited = rows.filter(r => !r.ours && r.f32 !== 'untested').length;

    const card = el('div', { class: 'wsp-card' });
    const filterSeg = el('div', { class: 'wsp-seg' });
    const fBtns = {};
    for (const [k, lbl] of [['all', `All (${rows.length})`], ['core', `Core (${nCore})`], ['more', `More (${nMore})`], ['ours', `Ours (${nOurs})`], ['fail', `Fail (${nFail})`]]) {
      const b = el('button', { class: 'wsp-btn' + (k === filter ? ' active' : ''), text: lbl });
      b.addEventListener('click', () => {
        filter = k;
        Object.entries(fBtns).forEach(([fk, fb]) => fb.classList.toggle('active', fk === k));
        render();
      });
      fBtns[k] = b;
      filterSeg.appendChild(b);
    }

    const viewSeg = el('div', { class: 'wsp-seg' });
    const vBtns = {};
    for (const [vk, vlbl] of [['wall', '2²⁴ Float32 Wall'], ['sparsity', 'Sparsity']]) {
      const b = el('button', { class: 'wsp-btn' + (vk === scatterView ? ' active' : ''), text: vlbl });
      b.addEventListener('click', () => {
        scatterView = vk;
        Object.entries(vBtns).forEach(([k2, b2]) => b2.classList.toggle('active', k2 === vk));
        render();
      });
      vBtns[vk] = b;
      viewSeg.appendChild(b);
    }

    const bar = el('div', { class: 'wsp-bar' }, [
      el('div', { class: 'wsp-controls' }, [viewSeg, filterSeg]),
      el('div', { class: 'wsp-meta' }, [
        el('span', { html: `<b>${nPassAudited}/${nAudited}</b> LoopedWSP pass FP32 · <span class="good">+2 ours</span>` }),
      ]),
    ]);

    const svgPane = el('div', { class: 'wsp-pane' });
    const tablePane = el('div', { class: 'wsp-pane' });
    const tableWrap = el('div', { class: 'wsp-table-wrap' });
    const footEl = el('div', { class: 'wsp-foot' });
    tablePane.append(tableWrap, footEl);

    const body = el('div', { class: 'wsp-body' }, [
      el('div', { class: 'wsp-split' }, [svgPane, tablePane]),
    ]);
    card.append(bar, body);
    fig.insertBefore(card, fig.querySelector('figcaption'));

    function visibleRows() {
      const arr = rows.filter((r) => {
        if (filter === 'all') return true;
        if (filter === 'fail') return r.f32 === 'fail';
        return r.group === filter;
      });
      arr.sort((a, b) => {
        const av = a[sortKey], bv = b[sortKey];
        if (typeof av === 'string') return sortAsc ? av.localeCompare(bv) : bv.localeCompare(av);
        return sortAsc ? av - bv : bv - av;
      });
      return arr;
    }

    function updateLinkedHighlight(dotNodes, trNodes) {
      const focus = hoverName || activeName;
      for (const [name, g] of dotNodes.entries()) {
        const ring = g.querySelector('.brush-ring');
        if (ring) ring.setAttribute('opacity', name === focus ? '1' : '0');
      }
      for (const [name, tr] of trNodes.entries()) {
        tr.classList.toggle('is-active', name === focus);
      }
    }

    function render() {
      const vis = visibleRows();
      const VW = 420, VH = 286, PL = 46, PR = 14, PT = 30, PB = 34;
      const svg = svgEl('svg', { class: 'wsp-svg', viewBox: `0 0 ${VW} ${VH}` });

      let sx, sy, xLabel, panelTitle;
      if (scatterView === 'wall') {
        const xMin = 2.0, xMax = 10.6, yMin = 1.4, yMax = 6.0;
        sx = (v) => PL + ((Math.log10(Math.max(1, v)) - xMin) / (xMax - xMin)) * (VW - PL - PR);
        sy = (v) => VH - PB - ((Math.log10(Math.max(1, v)) - yMin) / (yMax - yMin)) * (VH - PT - PB);
        xLabel = 'Largest Weight Magnitude max|w| (log₁₀)';
        panelTitle = '2²⁴ Float32 Wall (19/19 below · 4/5 above fail)';

        // Ciechanowski-style Float32 ULP ruler along top
        svg.appendChild(svgEl('line', { x1: PL, y1: PT, x2: VW - PR, y2: PT, stroke: 'var(--line)' }));
        svg.appendChild(svgEl('text', { x: PL - 4, y: 12, 'font-size': 8.2, 'text-anchor': 'end', class: 'mono', text: 'ULP' }));
        const ulpStops = [
          [1e3, '2⁻¹⁴', false],
          [1e5, '2⁻⁷', false],
          [16777216, '1.0', true],
          [1.34e8, '8', true],
          [2.15e9, '128', true],
        ];
        for (const [val, lbl, danger] of ulpStops) {
          const px = sx(val);
          svg.appendChild(svgEl('line', { x1: px, y1: PT - 5, x2: px, y2: PT, stroke: danger ? 'var(--bad)' : 'var(--line-2)' }));
          svg.appendChild(svgEl('text', {
            x: px, y: 12, 'font-size': 8.3, 'text-anchor': 'middle', class: 'mono',
            style: danger ? 'fill:var(--bad);font-weight:600;' : '', text: lbl,
          }));
        }

        // Danger zone right of 2^24
        const wallX = sx(16777216);
        svg.appendChild(svgEl('rect', {
          x: wallX, y: PT, width: VW - PR - wallX, height: VH - PT - PB,
          fill: 'var(--bad)', 'fill-opacity': 0.06,
        }));
        svg.appendChild(svgEl('line', {
          x1: wallX, y1: PT, x2: wallX, y2: VH - PB,
          stroke: 'var(--bad)', 'stroke-dasharray': '4 3', 'stroke-width': 1.4,
        }));
        svg.appendChild(svgEl('text', {
          x: wallX + 4, y: PT + 12, 'font-size': 8.8, class: 'mono',
          style: 'fill:var(--bad);font-weight:600;', text: '2²⁴ (ULP ≥ 1)',
        }));

        // Rescue arc: maze_size_1k -> maze_891_fp32 (ours)
        const r1k = vis.find(r => r.name === 'maze_size_1k');
        const r891 = vis.find(r => r.name === 'maze_891_fp32 (ours)');
        if (r1k && r891) {
          const x1 = sx(r1k.max_abs), y1 = sy(r1k.nnz);
          const x2 = sx(r891.max_abs), y2 = sy(r891.nnz);
          const mx = (x1 + x2) / 2, my = Math.min(y1, y2) - 24;
          const defs = svgEl('defs', {}, svgEl('marker', {
            id: 'wsp-rescue-arrow', viewBox: '0 0 8 8', refX: 6, refY: 4, markerWidth: 5, markerHeight: 5, orient: 'auto',
          }, svgEl('path', { d: 'M1,1 L7,4 L1,7 Z', fill: 'var(--good)' })));
          svg.appendChild(defs);
          svg.appendChild(svgEl('path', {
            d: `M ${x1 - 4} ${y1 - 3} Q ${mx} ${my} ${x2 + 6} ${y2 - 2}`,
            fill: 'none', stroke: 'var(--good)', 'stroke-width': 1.5, 'stroke-dasharray': '3 2',
            'marker-end': 'url(#wsp-rescue-arrow)',
          }));
          svg.appendChild(svgEl('text', {
            x: mx, y: my + 8, 'font-size': 8.4, 'text-anchor': 'middle', class: 'mono halo',
            style: 'fill:var(--good);font-weight:600;', text: '16× shrink',
          }));
        }

        for (let e = 2; e <= 10; e += 2) {
          const px = sx(Math.pow(10, e));
          svg.appendChild(svgEl('line', { x1: px, y1: VH - PB, x2: px, y2: VH - PB + 4, stroke: 'var(--line-2)' }));
          svg.appendChild(svgEl('text', { x: px, y: VH - PB + 15, 'font-size': 9.2, 'text-anchor': 'middle', class: 'mono', text: `10${toSup(e)}` }));
        }
      } else {
        const xMin = 2.3, xMax = 7.9, yMin = 1.4, yMax = 6.0;
        sx = (v) => PL + ((Math.log10(Math.max(1, v)) - xMin) / (xMax - xMin)) * (VW - PL - PR);
        sy = (v) => VH - PB - ((Math.log10(Math.max(1, v)) - yMin) / (yMax - yMin)) * (VH - PT - PB);
        xLabel = 'Dense Parameters (log₁₀)';
        panelTitle = 'Dense Footprint vs Nonzero Circuit Size';

        for (const [sp, lbl] of [[0.9, '90% zero'], [0.99, '99% zero'], [0.999, '99.9% zero']]) {
          const off = Math.log10(1 - sp);
          const lx1 = Math.max(xMin, yMin - off);
          const lx2 = Math.min(xMax, yMax - off);
          if (lx2 > lx1) {
            svg.appendChild(svgEl('line', {
              x1: sx(Math.pow(10, lx1)), y1: sy(Math.pow(10, lx1 + off)),
              x2: sx(Math.pow(10, lx2)), y2: sy(Math.pow(10, lx2 + off)),
              stroke: 'var(--line-2)', 'stroke-dasharray': '3 3', 'stroke-width': 0.9,
            }));
            svg.appendChild(svgEl('text', {
              x: sx(Math.pow(10, lx2)) - 2, y: sy(Math.pow(10, lx2 + off)) - 4,
              'font-size': 8.5, 'text-anchor': 'end', text: lbl,
            }));
          }
        }
        for (let e = 3; e <= 7; e++) {
          const px = sx(Math.pow(10, e));
          svg.appendChild(svgEl('line', { x1: px, y1: VH - PB, x2: px, y2: VH - PB + 4, stroke: 'var(--line-2)' }));
          svg.appendChild(svgEl('text', { x: px, y: VH - PB + 15, 'font-size': 9.2, 'text-anchor': 'middle', class: 'mono', text: `10${toSup(e)}` }));
        }
      }

      // Axes & horizontal grid
      svg.appendChild(svgEl('line', { x1: PL, y1: VH - PB, x2: VW - PR, y2: VH - PB, stroke: 'var(--line-2)' }));
      svg.appendChild(svgEl('line', { x1: PL, y1: PT, x2: PL, y2: VH - PB, stroke: 'var(--line-2)' }));
      for (let e = 2; e <= 6; e++) {
        const py = sy(Math.pow(10, e));
        svg.appendChild(svgEl('line', { x1: PL, y1: py, x2: VW - PR, y2: py, stroke: 'var(--line)', 'stroke-opacity': 0.5 }));
        svg.appendChild(svgEl('text', { x: PL - 6, y: py + 3.2, 'font-size': 9.2, 'text-anchor': 'end', class: 'mono', text: `10${toSup(e)}` }));
      }
      svg.appendChild(svgEl('text', { x: (PL + VW - PR) / 2, y: VH - 4, 'font-size': 10, 'text-anchor': 'middle', text: xLabel }));
      svg.appendChild(svgEl('text', { x: 11, y: (PT + VH - PB) / 2, 'font-size': 10, 'text-anchor': 'middle', transform: `rotate(-90 11 ${(PT + VH - PB) / 2})`, text: 'Nonzero Weights (log₁₀)' }));

      const LPOS = scatterView === 'wall' ? {
        'gol_338_core (ours)': [7, 4, 'start'],
        'maze_891_fp32 (ours)': [-7, 13, 'end'],
        'maze_size_1k': [7, 11, 'start'],
        'web_of_lies': [-7, -6, 'end'],
        'shuffled_objects': [-7, 12, 'end'],
        'clrs_mst_prim': [-4, -9, 'end'],
        'dyck_languages': [-7, 12, 'end'],
      } : {
        'gol_338_core (ours)': [7, 4, 'start'],
        'maze_891_fp32 (ours)': [7, 12, 'start'],
        'maze_size_1k': [7, -6, 'start'],
        'web_of_lies': [-7, -7, 'end'],
        'shuffled_objects': [-8, -9, 'end'],
        'clrs_mst_prim': [-7, -7, 'end'],
      };

      svgPane.innerHTML = '';
      svgPane.appendChild(el('div', { class: 'wsp-pane-h' }, [
        el('span', { text: panelTitle }),
        el('span', { class: 'wsp-pane-sub', text: 'linked hover' }),
      ]));
      svgPane.appendChild(svg);
      const hover = attachHoverTip(svgPane);

      const dotNodes = new Map();
      const trNodes = new Map();

      for (const r of vis) {
        const cx = sx(scatterView === 'wall' ? r.max_abs : r.total), cy = sy(r.nnz);
        const col = r.ours ? '#0e9972' : r.f32 === 'fail' ? '#ad2111' : r.f32 === 'pass' ? '#0155bf' : '#817d79';
        const isAct = r.name === activeName;
        const g = svgEl('g', { style: 'cursor:pointer;' });
        g.appendChild(svgEl('circle', {
          class: 'brush-ring', cx, cy, r: 9.5, fill: col, 'fill-opacity': 0.20,
          opacity: isAct ? '1' : '0',
        }));
        g.appendChild(svgEl('circle', {
          cx, cy, r: r.ours ? 5.2 : 4.2, fill: col, stroke: 'var(--bg)', 'stroke-width': 1.3,
        }));
        if (LPOS[r.name]) {
          const [dx, dy, anchor] = LPOS[r.name];
          g.appendChild(svgEl('text', {
            x: cx + dx, y: cy + dy, 'font-size': 8.8, 'text-anchor': anchor, class: 'mono halo',
            style: `fill:${col};font-weight:${r.ours || r.f32 === 'fail' ? 600 : 400}`,
            text: r.name.replace(' (ours)', '*'),
          }));
        }
        const tipHtml = `<b>${r.name}</b><br>dense ${fmtInt(r.total)} · nnz ${fmtInt(r.nnz)} (${r.sparsity.toFixed(1)}% zero)<br>max|w| = ${fmtSci(r.max_abs)} · FP32: <b>${r.f32.toUpperCase()}</b>`;
        g.addEventListener('mouseenter', (ev) => { hoverName = r.name; updateLinkedHighlight(dotNodes, trNodes); hover.show(ev, tipHtml); });
        g.addEventListener('mousemove', (ev) => hover.show(ev, tipHtml));
        g.addEventListener('mouseleave', () => { hoverName = null; updateLinkedHighlight(dotNodes, trNodes); hover.hide(); });
        g.addEventListener('click', () => { activeName = r.name; render(); });
        svg.appendChild(g);
        dotNodes.set(r.name, g);
      }

      svgPane.appendChild(el('div', { class: 'wsp-legend' }, [
        el('span', { class: 'wsp-leg-item' }, [el('span', { class: 'wsp-leg-dot', style: 'background:#0155bf' }), 'FP32 Pass']),
        el('span', { class: 'wsp-leg-item' }, [el('span', { class: 'wsp-leg-dot', style: 'background:#ad2111' }), 'Fail (4)']),
        el('span', { class: 'wsp-leg-item' }, [el('span', { class: 'wsp-leg-dot', style: 'background:#0e9972' }), 'Ours']),
        el('span', { class: 'wsp-leg-item' }, [el('span', { class: 'wsp-leg-dot', style: 'background:#817d79' }), 'Untested (40k)']),
      ]));

      // Compact Table with Tufte sparsity micro-bars
      const ths = [
        ['name', 'Network', ''],
        ['total', 'Dense', 'num'],
        ['nnz', 'NNZ', 'num'],
        ['sparsity', 'Zero %', 'num'],
        ['max_abs', 'max|w|', 'num'],
        ['f32', 'FP32', ''],
      ];
      const thead = el('thead', {}, el('tr', {}, ths.map(([k, lbl, cls]) => {
        const arrow = sortKey === k ? (sortAsc ? ' ▲' : ' ▼') : '';
        return el('th', {
          class: cls, text: lbl + arrow,
          onclick: () => {
            if (sortKey === k) sortAsc = !sortAsc;
            else { sortKey = k; sortAsc = k === 'name'; }
            render();
          },
        });
      })));

      const tbody = el('tbody', {}, vis.map((r) => {
        const cls = (r.ours ? 'is-ours ' : '') + (r.f32 === 'fail' ? 'is-fail ' : '') + (r.name === activeName ? 'is-active' : '');
        const barCol = r.ours ? 'var(--good)' : r.f32 === 'fail' ? 'var(--bad)' : 'var(--fg-3)';
        const tr = el('tr', {
          class: cls.trim(),
          onclick: () => { activeName = r.name; render(); },
          onmouseenter: () => { hoverName = r.name; updateLinkedHighlight(dotNodes, trNodes); },
          onmouseleave: () => { hoverName = null; updateLinkedHighlight(dotNodes, trNodes); },
        }, [
          el('td', { text: r.name }),
          el('td', { class: 'num', text: fmtInt(r.total) }),
          el('td', { class: 'num', text: fmtInt(r.nnz) }),
          el('td', { class: 'num' }, [
            el('span', { class: 'wsp-sp-cell' }, [
              el('span', { class: 'wsp-sp-track' }, [el('span', { class: 'wsp-sp-fill', style: `width:${Math.min(100, r.sparsity).toFixed(0)}%;background:${barCol}` })]),
              el('span', { text: `${r.sparsity.toFixed(1)}%` }),
            ]),
          ]),
          el('td', { class: 'num', text: fmtSci(r.max_abs) }),
          el('td', { class: 'status-cell', text: r.f32 === 'pass' ? '✓' : r.f32 === 'fail' ? '✗' : '—' }),
        ]);
        trNodes.set(r.name, tr);
        return tr;
      }));
      tableWrap.innerHTML = '';
      tableWrap.appendChild(el('table', { class: 'wsp-table' }, [thead, tbody]));

      const sel = rows.find((r) => r.name === activeName) || vis[0];
      if (sel) {
        footEl.className = 'wsp-foot' + (sel.f32 === 'fail' ? ' bad' : sel.ours ? ' good' : '');
        footEl.innerHTML = `<span><b>${sel.name}</b> · <code>d=${sel.d_model}, L=${sel.layers}, H=${sel.heads}</code> · ${fmtInt(sel.nnz)}/${fmtInt(sel.total)} nnz (<b>${sel.sparsity.toFixed(1)}%</b> zero)</span><span>max|w| = <code>${fmtSci(sel.max_abs)}</code> · <b>${sel.f32.toUpperCase()}</b></span>`;
      }
    }

    render();

    CONTROLLERS['wsp-census'] = function (cmd) {
      if (!cmd) return;
      if (cmd.filter && fBtns[cmd.filter]) {
        filter = cmd.filter;
        Object.entries(fBtns).forEach(([fk, fb]) => fb.classList.toggle('active', fk === filter));
      }
      if (cmd.view && vBtns[cmd.view]) {
        scatterView = cmd.view;
        Object.entries(vBtns).forEach(([vk, vb]) => vb.classList.toggle('active', vk === scatterView));
      }
      if (cmd.select) activeName = cmd.select;
      render();
    };
  }

  // ===========================================================================
  // FIGURE 3: ZERO-WALL BASIN & CURVE-SPOTLIGHT MANTISSA CLIFF
  // ===========================================================================
  function mountBasin(fig, data) {
    const noiseModels = ['parity', 'chains', 'graph', 'maze_19k', 'gol_338'];
    const labels = {
      parity: 'parity (172)',
      chains: 'chains (4.8k)',
      graph: 'graph (7.0k)',
      maze_19k: 'maze_19k',
      maze_928: 'maze_928',
      clrs_mst_prim: 'clrs_mst_prim',
      maze_891_fp32: 'maze_891_fp32*',
      gol_338: 'gol_338*',
    };

    let selectedNoise = 'chains';
    let spotlightKey = null;

    const card = el('div', { class: 'wsp-card' });
    const modelSeg = el('div', { class: 'wsp-seg' });
    const btns = {};
    for (const m of noiseModels) {
      const b = el('button', { class: 'wsp-btn' + (m === selectedNoise ? ' active' : ''), text: m });
      b.addEventListener('click', () => {
        selectedNoise = m;
        Object.entries(btns).forEach(([k, btn]) => btn.classList.toggle('active', k === m));
        renderNoise();
      });
      btns[m] = b;
      modelSeg.appendChild(b);
    }

    const bar = el('div', { class: 'wsp-bar' }, [
      el('div', { class: 'wsp-controls' }, [modelSeg]),
      el('div', { class: 'wsp-meta' }, [
        el('span', { class: 'amber', text: '100×–1,000× zero-wall gap' }),
      ]),
    ]);

    const pLeft = el('div', { class: 'wsp-pane' });
    const pRight = el('div', { class: 'wsp-pane' });
    const body = el('div', { class: 'wsp-body' }, [el('div', { class: 'wsp-split' }, [pLeft, pRight])]);
    card.append(bar, body);
    fig.insertBefore(card, fig.querySelector('figcaption'));

    function getNoiseSeries(m) {
      if (m === 'gol_338') return data.exp5.gol.noise_sweep;
      return data.exp2.noise_sweeps[m];
    }

    function renderNoise() {
      const ser = getNoiseSeries(selectedNoise);
      const VW = 420, VH = 236, PL = 42, PR = 14, PT = 18, PB = 34;
      const sx = (s) => {
        const lx = s === 0 ? -11.2 : Math.log10(s);
        return PL + ((lx - (-11.5)) / (-0.8 - (-11.5))) * (VW - PL - PR);
      };
      const sy = (a) => VH - PB - a * (VH - PT - PB);

      const svg = svgEl('svg', { class: 'wsp-svg', viewBox: `0 0 ${VW} ${VH}` });
      for (const yv of [0, 0.25, 0.5, 0.75, 1.0]) {
        const py = sy(yv);
        svg.appendChild(svgEl('line', { x1: PL, y1: py, x2: VW - PR, y2: py, stroke: 'var(--line)', 'stroke-opacity': yv === 0 ? 1 : 0.65 }));
        svg.appendChild(svgEl('text', { x: PL - 6, y: py + 3.2, 'font-size': 9, 'text-anchor': 'end', class: 'mono', text: `${Math.round(yv * 100)}%` }));
      }
      for (const [sv, txt] of [[0, '0'], [1e-10, '10⁻¹⁰'], [1e-8, '10⁻⁸'], [1e-6, '10⁻⁶'], [1e-4, '10⁻⁴'], [1e-2, '10⁻²'], [1e-1, '10⁻¹']]) {
        const px = sx(sv);
        svg.appendChild(svgEl('line', { x1: px, y1: VH - PB, x2: px, y2: VH - PB + 4, stroke: 'var(--line-2)' }));
        svg.appendChild(svgEl('text', { x: px, y: VH - PB + 15, 'font-size': 8.8, 'text-anchor': 'middle', class: 'mono', text: txt }));
      }
      svg.appendChild(svgEl('text', { x: (PL + VW - PR) / 2, y: VH - 4, 'font-size': 9.8, 'text-anchor': 'middle', text: 'Perturbation Scale σ (log scale)' }));

      // Shaded amber zero-wall gap + bracket
      const dPts = ser.dense_add || [];
      const nPts = ser.nz_rel || [];
      const dHalf = dPts.find((p) => p.acc < 0.9);
      const nHalf = nPts.find((p) => p.acc < 0.9);
      if (dHalf && nHalf && nHalf.sigma > dHalf.sigma) {
        const gx1 = sx(dHalf.sigma), gx2 = sx(nHalf.sigma);
        svg.appendChild(svgEl('rect', {
          x: gx1, y: PT, width: Math.max(4, gx2 - gx1), height: VH - PT - PB,
          fill: 'var(--amber)', 'fill-opacity': 0.11,
        }));
        svg.appendChild(svgEl('path', {
          d: `M ${gx1} ${PT + 4} L ${gx1} ${PT} L ${gx2} ${PT} L ${gx2} ${PT + 4}`,
          fill: 'none', stroke: 'var(--amber)', 'stroke-width': 1.2,
        }));
        svg.appendChild(svgEl('text', {
          x: (gx1 + gx2) / 2, y: PT - 4, 'font-size': 8.8, 'text-anchor': 'middle', class: 'mono',
          style: 'fill:var(--amber);font-weight:600;',
          text: `${Math.round(nHalf.sigma / dHalf.sigma)}× gap`,
        }));
      }

      // Translucent area fills + curves
      for (const [mk, col, dash] of [['nz_rel', '#0155bf', '5 3'], ['dense_add', '#ad2111', '']]) {
        const arr = ser[mk] || [];
        if (!arr.length) continue;
        const linePts = arr.map((p) => `${sx(p.sigma).toFixed(1)},${sy(p.acc).toFixed(1)}`).join(' ');
        const areaPts = `${sx(arr[0].sigma).toFixed(1)},${sy(0).toFixed(1)} ${linePts} ${sx(arr[arr.length - 1].sigma).toFixed(1)},${sy(0).toFixed(1)}`;
        svg.appendChild(svgEl('polygon', { points: areaPts, fill: col, 'fill-opacity': 0.06 }));
        svg.appendChild(svgEl('polyline', {
          points: linePts, fill: 'none', stroke: col, 'stroke-width': 2.2,
          'stroke-dasharray': dash || null,
        }));
        for (const p of arr) {
          svg.appendChild(svgEl('circle', { cx: sx(p.sigma), cy: sy(p.acc), r: 3.1, fill: col, stroke: 'var(--bg)', 'stroke-width': 1 }));
        }
      }

      // Direct haloed labels on curves
      if (dHalf) {
        svg.appendChild(svgEl('text', {
          x: sx(dHalf.sigma) - 6, y: sy(0.45), 'font-size': 8.8, 'text-anchor': 'end', class: 'mono halo',
          style: 'fill:#ad2111;font-weight:600;', text: 'dense_add',
        }));
      }
      if (nHalf) {
        svg.appendChild(svgEl('text', {
          x: Math.min(VW - PR - 4, sx(nHalf.sigma) + 6), y: sy(0.62), 'font-size': 8.8,
          'text-anchor': sx(nHalf.sigma) > VW - 85 ? 'end' : 'start', class: 'mono halo',
          style: 'fill:#0155bf;font-weight:600;', text: 'nz_rel',
        }));
      }

      // Interactive vertical crosshair
      const xHair = svgEl('line', { x1: 0, y1: PT, x2: 0, y2: VH - PB, stroke: 'var(--fg-3)', 'stroke-dasharray': '2 2', 'stroke-width': 1, opacity: 0 });
      const hiD = svgEl('circle', { r: 4.8, fill: '#ad2111', stroke: 'var(--bg)', 'stroke-width': 1.5, opacity: 0 });
      const hiN = svgEl('circle', { r: 4.8, fill: '#0155bf', stroke: 'var(--bg)', 'stroke-width': 1.5, opacity: 0 });
      svg.append(xHair, hiN, hiD);

      pLeft.innerHTML = '';
      pLeft.appendChild(el('div', { class: 'wsp-pane-h' }, [
        el('span', { text: `Noise Survival: ${labels[selectedNoise]}` }),
        el('span', { class: 'wsp-pane-sub', text: 'scrub σ' }),
      ]));
      pLeft.appendChild(svg);
      const hoverN = attachHoverTip(pLeft);

      const sigmas = dPts.map(p => p.sigma);
      const overlay = svgEl('rect', { x: PL, y: PT, width: VW - PL - PR, height: VH - PT - PB, fill: 'transparent', style: 'cursor:crosshair;' });
      overlay.addEventListener('mousemove', (ev) => {
        if (!sigmas.length) return;
        const mx = svgXFromEvent(svg, ev, VW);
        let bestIdx = 0, bestDist = Infinity;
        for (let i = 0; i < sigmas.length; i++) {
          const dist = Math.abs(sx(sigmas[i]) - mx);
          if (dist < bestDist) { bestDist = dist; bestIdx = i; }
        }
        const dp = dPts[bestIdx], np = nPts[bestIdx];
        const px = sx(dp.sigma);
        xHair.setAttribute('x1', px); xHair.setAttribute('x2', px); xHair.setAttribute('opacity', '0.85');
        hiD.setAttribute('cx', px); hiD.setAttribute('cy', sy(dp.acc)); hiD.setAttribute('opacity', '1');
        if (np) { hiN.setAttribute('cx', px); hiN.setAttribute('cy', sy(np.acc)); hiN.setAttribute('opacity', '1'); }
        const sTxt = dp.sigma === 0 ? '0 (exact)' : fmtSci(dp.sigma);
        hoverN.show(ev, `<b>σ = ${sTxt}</b><br><span style="color:#ad2111">dense_add: ${(dp.acc * 100).toFixed(1)}%</span><br><span style="color:#0155bf">nz_rel: ${np ? (np.acc * 100).toFixed(1) + '%' : '—'}</span>`);
      });
      overlay.addEventListener('mouseleave', () => {
        xHair.setAttribute('opacity', '0'); hiD.setAttribute('opacity', '0'); hiN.setAttribute('opacity', '0');
        hoverN.hide();
      });
      svg.appendChild(overlay);
    }

    function renderCliff() {
      const VW = 420, VH = 236, PL = 42, PR = 14, PT = 18, PB = 34;
      const sx = (b) => PL + ((53 - b) / (53 - 7)) * (VW - PL - PR);
      const sy = (a) => VH - PB - a * (VH - PT - PB);

      const svg = svgEl('svg', { class: 'wsp-svg', viewBox: `0 0 ${VW} ${VH}` });
      for (const yv of [0, 0.25, 0.5, 0.75, 1.0]) {
        const py = sy(yv);
        svg.appendChild(svgEl('line', { x1: PL, y1: py, x2: VW - PR, y2: py, stroke: 'var(--line)', 'stroke-opacity': yv === 0 ? 1 : 0.65 }));
        svg.appendChild(svgEl('text', { x: PL - 6, y: py + 3.2, 'font-size': 9, 'text-anchor': 'end', class: 'mono', text: `${Math.round(yv * 100)}%` }));
      }
      for (const [b, name, dx, anchor] of [[24, 'FP32', 0, 'middle'], [11, 'FP16', -3, 'end'], [8, 'BF16', 3, 'start']]) {
        const px = sx(b);
        svg.appendChild(svgEl('line', { x1: px, y1: PT, x2: px, y2: VH - PB, stroke: 'var(--line-2)', 'stroke-dasharray': '3 3' }));
        svg.appendChild(svgEl('text', { x: px + dx, y: PT - 4, 'font-size': 8.5, 'text-anchor': anchor, class: 'mono strong', text: name }));
      }
      for (const b of [53, 36, 28, 24, 20, 16, 11, 8]) {
        svg.appendChild(svgEl('text', { x: sx(b), y: VH - PB + 15, 'font-size': 8.8, 'text-anchor': 'middle', class: 'mono', text: `${b}b` }));
      }
      svg.appendChild(svgEl('text', { x: (PL + VW - PR) / 2, y: VH - 4, 'font-size': 9.8, 'text-anchor': 'middle', text: 'IEEE-754 Mantissa Bits Retained (53b → 8b)' }));

      const curves = [
        ['maze_928', data.exp2.mantissa_cliff.maze_928.map(d => ({ b: d.bits, a: d.acc }))],
        ['clrs_mst_prim', data.exp2.mantissa_cliff.clrs_mst_prim.map(d => ({ b: d.bits, a: d.acc }))],
        ['maze_891_fp32', (data.exp5.maze_891_fp32.mantissa_cliff || []).map(d => ({ b: d.bits, a: d.exact ? 1.0 : 0.0 }))],
        ['graph', data.exp2.mantissa_cliff.graph.map(d => ({ b: d.bits, a: d.acc }))],
        ['maze_19k', data.exp2.mantissa_cliff.maze_19k.map(d => ({ b: d.bits, a: d.acc }))],
        ['gol_338', data.exp5.gol.mantissa_cliff_rpentomino_50g.map(d => ({ b: d.bits, a: d.exact ? 1.0 : 0.0 }))],
      ];

      pRight.innerHTML = '';
      pRight.appendChild(el('div', { class: 'wsp-pane-h' }, [
        el('span', { text: 'Mantissa Bit-Width Cliff' }),
        el('span', { class: 'wsp-pane-sub', text: 'hover legend to isolate' }),
      ]));
      pRight.appendChild(svg);
      const hoverC = attachHoverTip(pRight);

      const groupMap = new Map();
      const legMap = new Map();

      function applySpotlight() {
        for (const [k, g] of groupMap.entries()) {
          const active = !spotlightKey || spotlightKey === k;
          g.setAttribute('opacity', active ? '1' : '0.16');
          const pl = g.querySelector('polyline');
          if (pl) pl.setAttribute('stroke-width', spotlightKey === k ? '2.9' : (k === 'maze_891_fp32' || k === 'gol_338' ? '2.2' : '1.6'));
        }
        for (const [k, item] of legMap.entries()) {
          item.classList.toggle('hot', spotlightKey === k);
          item.style.opacity = !spotlightKey || spotlightKey === k ? '1' : '0.45';
        }
      }

      for (const [k, arr] of curves) {
        if (!arr.length) continue;
        const col = COLORS[k] || '#0155bf';
        const isOurs = k === 'maze_891_fp32' || k === 'gol_338';
        const g = svgEl('g');
        const pts = arr.map(p => `${sx(p.b).toFixed(1)},${sy(p.a).toFixed(1)}`);
        g.appendChild(svgEl('polyline', {
          points: pts.join(' '), fill: 'none', stroke: col,
          'stroke-width': isOurs ? 2.2 : 1.6,
          'stroke-dasharray': isOurs ? '4 2' : null,
        }));
        for (const p of arr) {
          const dot = svgEl('circle', {
            cx: sx(p.b), cy: sy(p.a), r: isOurs ? 3.5 : 2.9, fill: col,
            stroke: 'var(--bg)', 'stroke-width': 0.9, style: 'cursor:pointer;',
          });
          dot.addEventListener('mouseenter', (ev) => {
            spotlightKey = k; applySpotlight();
            hoverC.show(ev, `<b>${labels[k]}</b><br>${p.b}-bit mantissa · exact = <b>${(p.a * 100).toFixed(0)}%</b>`);
          });
          dot.addEventListener('mousemove', (ev) => hoverC.show(ev, `<b>${labels[k]}</b><br>${p.b}-bit mantissa · exact = <b>${(p.a * 100).toFixed(0)}%</b>`));
          dot.addEventListener('mouseleave', () => { spotlightKey = null; applySpotlight(); hoverC.hide(); });
          g.appendChild(dot);
        }
        svg.appendChild(g);
        groupMap.set(k, g);
      }

      const legend = el('div', { class: 'wsp-legend' });
      for (const [k] of curves) {
        const item = el('span', { class: 'wsp-leg-item interactive' }, [
          el('span', { class: 'wsp-leg-sw', style: `background:${COLORS[k]}` }),
          labels[k],
        ]);
        item.addEventListener('mouseenter', () => { spotlightKey = k; applySpotlight(); });
        item.addEventListener('mouseleave', () => { spotlightKey = null; applySpotlight(); });
        legMap.set(k, item);
        legend.appendChild(item);
      }
      pRight.appendChild(legend);
    }

    renderNoise();
    renderCliff();

    CONTROLLERS['wsp-basin'] = function (cmd) {
      if (!cmd) return;
      if (cmd.model && btns[cmd.model]) {
        selectedNoise = cmd.model;
        Object.entries(btns).forEach(([k, btn]) => btn.classList.toggle('active', k === selectedNoise));
        renderNoise();
      }
    };
  }

  // ===========================================================================
  // FIGURE 4: GENERALIZATION MATRIX, 2-PHASE WAVEFRONT & SNAKE BUDGET BAR
  // ===========================================================================
  function mountGeneralization(fig, data) {
    let tab = 'matrix';
    let maskNewlines = false;
    let wfIdx = data.maze_wavefront.frames.length - 1;
    let wfPlaying = false;
    let wfTimer = null;

    const card = el('div', { class: 'wsp-card' });
    const tabSeg = el('div', { class: 'wsp-seg' });
    const tBtns = {};
    for (const [k, lbl] of [['matrix', '6×6 Matrix'], ['wavefront', '30×30 Wavefront'], ['snake', 'snake_405 Budget']]) {
      const b = el('button', { class: 'wsp-btn' + (k === tab ? ' active' : ''), text: lbl });
      b.addEventListener('click', () => {
        tab = k;
        if (wfTimer) { clearInterval(wfTimer); wfTimer = null; wfPlaying = false; }
        Object.entries(tBtns).forEach(([tk, tb]) => tb.classList.toggle('active', tk === k));
        render();
      });
      tBtns[k] = b;
      tabSeg.appendChild(b);
    }

    const nlBtn = el('button', { class: 'wsp-btn', text: 'Mask \'\\n\': OFF' });
    nlBtn.addEventListener('click', () => {
      maskNewlines = !maskNewlines;
      nlBtn.classList.toggle('active', maskNewlines);
      nlBtn.textContent = `Mask '\\n': ${maskNewlines ? 'ON' : 'OFF'}`;
      render();
    });

    const metaEl = el('div', { class: 'wsp-meta', html: '<span>6 maze nets · <b>10×10 → 40×40</b></span>' });
    const bar = el('div', { class: 'wsp-bar' }, [
      el('div', { class: 'wsp-controls' }, [tabSeg, nlBtn]),
      metaEl,
    ]);

    const body = el('div', { class: 'wsp-body' });
    card.append(bar, body);
    fig.insertBefore(card, fig.querySelector('figcaption'));

    function drawMazeGrid(canvas, gridStr, side, cssSize) {
      const ctx = setupCanvas(canvas, cssSize, cssSize);
      const px = cssSize / side;
      const bg = cssVar('--bg', '#fcfbf9');
      const wall = cssVar('--fg', '#282828');
      const accent = cssVar('--accent', '#0155bf');
      const good = cssVar('--good', '#0e9972');
      const bad = cssVar('--bad', '#ad2111');
      const visBg = cssVar('--accent-soft', 'rgba(1,85,191,0.14)');

      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, cssSize, cssSize);
      for (let i = 0; i < gridStr.length; i++) {
        const ch = gridStr[i];
        const r = Math.floor(i / side), c = i % side;
        if (ch === '#') ctx.fillStyle = wall;
        else if (ch === 'S') ctx.fillStyle = good;
        else if (ch === 'G') ctx.fillStyle = bad;
        else if (ch === 'o') ctx.fillStyle = accent;
        else if (ch === '.') ctx.fillStyle = visBg;
        else continue;
        ctx.fillRect(c * px, r * px, px + 0.35, px + 0.35);
      }
    }

    function render() {
      nlBtn.hidden = tab !== 'matrix';
      body.innerHTML = '';

      if (tab === 'matrix') {
        const models = ['maze_core_19k', 'maze_size_40k', 'maze_size_20k', 'maze_size_10k', 'maze_size_5k', 'maze_size_1k'];
        const sizes = ['10', '15', '29', '30', '31', '40'];
        const hdr = el('tr', {}, [
          el('th', { class: 'row-h', text: 'Network' }),
          ...sizes.map(s => el('th', { text: `${s}×${s}` })),
          el('th', { text: 'open' }),
          el('th', { text: 'unsolv' }),
          el('th', { text: 'snake_405' }),
        ]);

        const nlAudit = data.exp3.maze_10k_newline_audit || {};
        const cell = (cls, txt) => el('td', { class: cls }, [el('span', { class: 'cell-pill', text: txt })]);

        const rows = models.map((m) => {
          const gm = data.exp3.grid_matrix[m];
          const am = data.exp3.adv_matrix[m];
          const tds = [el('th', { class: 'row-h', text: m })];
          for (const s of sizes) {
            const c = gm[s];
            const nlEntry = m === 'maze_size_10k' ? nlAudit[s] : null;
            if (nlEntry && nlEntry.masked_tie_break && !nlEntry.raw_valid) {
              const cnt = nlEntry.newlines_corrupted;
              tds.push(cell(maskNewlines ? 'pass' : 'warn', maskNewlines ? 'EXACT ✓' : (cnt ? `\\n→# (${cnt})` : '\\n→#')));
            } else {
              const ok = c && c.tie_break;
              tds.push(cell(ok ? 'pass' : 'fail', ok ? 'EXACT' : (c && c.o_count ? `o=${c.o_count}` : 'FAIL')));
            }
          }
          tds.push(cell(am.open_room.tie_break ? 'pass' : 'fail', am.open_room.tie_break ? 'EXACT' : 'FAIL'));
          tds.push(cell(am.unsolvable.clean ? 'pass' : 'fail', am.unsolvable.clean ? 'CLEAN' : `o=${am.unsolvable.o_count}`));
          tds.push(cell(am.snake_405.tie_break ? 'pass' : 'warn', am.snake_405.tie_break ? '403/403' : `${am.snake_405.o_count}/403`));
          return el('tr', {}, tds);
        });

        const ov = data.exp3.snake_1k_r1850;
        rows.push(el('tr', {}, [
          el('th', { class: 'row-h', text: 'maze_size_1k (R=1850)' }),
          ...sizes.map(() => el('td', { style: 'color:var(--fg-3);', text: '—' })),
          el('td', { style: 'color:var(--fg-3);', text: '—' }),
          el('td', { style: 'color:var(--fg-3);', text: '—' }),
          cell('pass', `${ov.o_count}/403 ✓`),
        ]));

        body.appendChild(el('div', { style: 'overflow-x:auto;' }, [
          el('table', { class: 'wsp-hm' }, [el('thead', {}, hdr), el('tbody', {}, rows)]),
        ]));
        body.appendChild(el('div', { class: 'wsp-foot' + (maskNewlines ? ' good' : '') }, [
          el('span', {
            html: maskNewlines
              ? '<b>Newline quirk masked:</b> Restoring input <code>\\n</code> flips <code>maze_size_10k</code> to <b>EXACT</b> on <code>10×10</code>–<code>29×29</code> (BFS generalizes; only the readout maps <code>\\n→#</code> when <code>col≠30</code>).'
              : '<b>Key takeaways:</b> <code>maze_core_19k</code> generalizes <code>10×10→40×40</code> · toggle <b>Mask \'\\n\'</b> to expose <code>maze_size_10k</code>\'s readout bug · raising <code>R=1415→1850</code> recovers <code>403/403</code> on <code>snake_405</code> with zero weight edits.',
          }),
        ]));
      } else if (tab === 'wavefront') {
        const wf = data.maze_wavefront;
        const frames = wf.frames;
        const cv = el('canvas');
        const slider = el('input', { type: 'range', min: 0, max: frames.length - 1, value: wfIdx });
        const lbl = el('span', { class: 'mono', style: 'min-width:96px;text-align:right;font-size:11px;' });
        const playBtn = el('button', { class: 'wsp-btn primary', text: '▶ Play' });
        const phaseFoot = el('div', { class: 'wsp-foot good' });

        // 2-phase timeline bar with live cursor
        const railWrap = el('div', { style: 'position:relative;margin:8px 0 6px;' });
        const phaseBar = el('div', { class: 'wsp-phase-bar', style: 'margin-bottom:0;' }, [
          el('div', { class: 'wsp-phase-seg', style: 'width:50%;background:var(--accent-soft);color:var(--accent);', text: 'BFS Wavefront 0→112' }),
          el('div', { class: 'wsp-phase-seg', style: 'width:50%;background:var(--good-soft);color:var(--good);', text: 'Traceback 112→224' }),
        ]);
        const cursor = el('div', { style: 'position:absolute;top:-3px;bottom:-3px;width:2.5px;background:var(--fg);border-radius:2px;transition:left 90ms;' });
        railWrap.append(phaseBar, cursor);

        function drawFrame() {
          const fr = frames[wfIdx];
          drawMazeGrid(cv, fr.grid, wf.side, 270);
          lbl.textContent = `loop ${fr.loop} / 224`;
          cursor.style.left = `calc(${Math.min(100, (fr.loop / 224) * 100).toFixed(1)}% - 1px)`;
          const phase = fr.loop === 0 ? 'Initial embedding (S & G seeded)'
            : fr.loop < 112 ? `BFS wavefront expanding (${fr.visited} cells touched)`
            : fr.loop === 112 ? 'Wavefront reaches G (d = 112) — traceback triggers'
            : fr.loop < 224 ? `Traceback walking back to S (${fr.o_count} / 111 'o' cells)`
            : 'EXACT convergence at 2d = 224 (fixed point through 4× loops)';
          phaseFoot.innerHTML = `<span><b>Loop ${fr.loop}</b> · ${phase}</span>`;
        }

        slider.addEventListener('input', () => { wfIdx = Number(slider.value); drawFrame(); });
        playBtn.addEventListener('click', () => {
          if (wfPlaying) {
            wfPlaying = false; playBtn.textContent = '▶ Play'; clearInterval(wfTimer); wfTimer = null;
          } else {
            wfPlaying = true; playBtn.textContent = '⏸ Pause';
            if (wfIdx >= frames.length - 1) wfIdx = 0;
            wfTimer = setInterval(() => {
              wfIdx = (wfIdx + 1) % frames.length;
              slider.value = String(wfIdx);
              drawFrame();
            }, 340);
          }
        });

        body.appendChild(el('div', { class: 'wsp-split', style: 'align-items:center;' }, [
          el('div', { class: 'wsp-pane' }, [el('div', { class: 'wsp-canvas-wrap' }, [cv])]),
          el('div', { class: 'wsp-pane' }, [
            el('div', { class: 'wsp-pane-h' }, [el('span', { text: 'maze_core_19k Loop Scrubber' }), el('span', { class: 'wsp-pane-sub', text: 'd = 112 · exact at 2d' })]),
            railWrap,
            el('div', { class: 'wsp-scrubber' }, [playBtn, slider, lbl]),
            phaseFoot,
            el('div', { class: 'wsp-legend' }, [
              el('span', { class: 'wsp-leg-item' }, [el('span', { class: 'wsp-leg-dot', style: 'background:var(--good)' }), 'Start S']),
              el('span', { class: 'wsp-leg-item' }, [el('span', { class: 'wsp-leg-dot', style: 'background:var(--bad)' }), 'Goal G']),
              el('span', { class: 'wsp-leg-item' }, [el('span', { class: 'wsp-leg-dot', style: 'background:var(--accent-soft);border:1px solid var(--accent)' }), 'BFS visited']),
              el('span', { class: 'wsp-leg-item' }, [el('span', { class: 'wsp-leg-dot', style: 'background:var(--accent)' }), 'Traceback o']),
            ]),
          ]),
        ]));
        drawFrame();
      } else {
        const sn = data.snake_comparison;
        const cv1 = el('canvas');
        const cv2 = el('canvas');
        drawMazeGrid(cv1, sn.r1415, sn.side, 250);
        drawMazeGrid(cv2, sn.r1850, sn.side, 250);

        const mkBudget = (traceLoops, totalR, ok) => el('div', { class: 'wsp-phase-bar', style: 'margin-top:8px;margin-bottom:0;' }, [
          el('div', { class: 'wsp-phase-seg', style: `width:${(945 / 1850 * 100).toFixed(1)}%;background:var(--subtle);color:var(--fg-2);`, text: '945 CORDIC' }),
          el('div', { class: 'wsp-phase-seg', style: `width:${(403 / 1850 * 100).toFixed(1)}%;background:var(--accent-soft);color:var(--accent);`, text: '403 BFS' }),
          el('div', { class: 'wsp-phase-seg', style: `width:${(traceLoops / 1850 * 100).toFixed(1)}%;background:${ok ? 'var(--good-soft)' : 'var(--bad-soft)'};color:${ok ? 'var(--good)' : 'var(--bad)'};`, text: `${traceLoops}` }),
          totalR < 1850 ? el('div', { class: 'wsp-phase-seg', style: `width:${((1850 - totalR) / 1850 * 100).toFixed(1)}%;background:transparent;color:var(--fg-3);border-left:1px dashed var(--line-2);`, text: 'cut off' }) : null,
        ]);

        body.appendChild(el('div', { class: 'wsp-split' }, [
          el('div', { class: 'wsp-pane' }, [
            el('div', { class: 'wsp-pane-h' }, [el('span', { text: 'Default R = 1,415' }), el('span', { class: 'wsp-badge bad', text: `o = ${sn.r1415_o} / 403` })]),
            el('div', { class: 'wsp-canvas-wrap' }, [cv1]),
            mkBudget(67, 1415, false),
          ]),
          el('div', { class: 'wsp-pane' }, [
            el('div', { class: 'wsp-pane-h' }, [el('span', { text: 'Same Weights · R = 1,850' }), el('span', { class: 'wsp-badge good', text: `o = ${sn.r1850_o} / 403 ✓` })]),
            el('div', { class: 'wsp-canvas-wrap' }, [cv2]),
            mkBudget(403, 1850, true),
          ]),
        ]));
        body.appendChild(el('div', { class: 'wsp-foot good' }, [
          el('span', { html: '<b>Exact budget arithmetic:</b> <code>945</code> CORDIC boot + <code>403</code> BFS leaves <code>1415 − 1348 = 67</code> traceback loops — matching all <code>67</code> observed cells. Extending <code>R → 1850</code> finishes all <code>403/403</code>.' }),
        ]));
      }
    }

    onThemeChange(() => { if (tab !== 'matrix') render(); });
    render();

    CONTROLLERS['wsp-generalization'] = function (cmd) {
      if (!cmd) return;
      if (typeof cmd.masknl === 'boolean') {
        maskNewlines = cmd.masknl;
        nlBtn.classList.toggle('active', maskNewlines);
        nlBtn.textContent = `Mask '\\n': ${maskNewlines ? 'ON' : 'OFF'}`;
      }
      if (cmd.tab && tBtns[cmd.tab]) {
        tab = cmd.tab;
        if (wfTimer) { clearInterval(wfTimer); wfTimer = null; wfPlaying = false; }
        Object.entries(tBtns).forEach(([tk, tb]) => tb.classList.toggle('active', tk === tab));
      }
      render();
    };
  }

  // ===========================================================================
  // FIGURE 5: 1D SLICES + CROSSHAIR, TUFTE ADAM DUMBBELL & 99.99% RIBBON
  // ===========================================================================
  function mountLandscape(fig, data) {
    let sliceNet = 'chains';
    let metric = 'loss';
    let rightView = 'adam';

    const card = el('div', { class: 'wsp-card' });
    const netSeg = el('div', { class: 'wsp-seg' });
    const nBtns = {};
    for (const k of ['parity', 'chains', 'graph', 'maze_19k']) {
      const b = el('button', { class: 'wsp-btn' + (k === sliceNet ? ' active' : ''), text: k });
      b.addEventListener('click', () => {
        sliceNet = k;
        Object.entries(nBtns).forEach(([nk, nb]) => nb.classList.toggle('active', nk === k));
        renderSlice();
      });
      nBtns[k] = b;
      netSeg.appendChild(b);
    }

    const metSeg = el('div', { class: 'wsp-seg' });
    const bLoss = el('button', { class: 'wsp-btn active', text: 'Loss' });
    const bAcc = el('button', { class: 'wsp-btn', text: 'Accuracy' });
    bLoss.addEventListener('click', () => { metric = 'loss'; bLoss.classList.add('active'); bAcc.classList.remove('active'); renderSlice(); });
    bAcc.addEventListener('click', () => { metric = 'acc'; bAcc.classList.add('active'); bLoss.classList.remove('active'); renderSlice(); });
    metSeg.append(bLoss, bAcc);

    const rightSeg = el('div', { class: 'wsp-seg' });
    const bAdam = el('button', { class: 'wsp-btn active', text: 'Adam Runs' });
    const bGrad = el('button', { class: 'wsp-btn', text: 'Gradient Anatomy' });
    bAdam.addEventListener('click', () => { rightView = 'adam'; bAdam.classList.add('active'); bGrad.classList.remove('active'); renderRight(); });
    bGrad.addEventListener('click', () => { rightView = 'grad'; bGrad.classList.add('active'); bAdam.classList.remove('active'); renderRight(); });
    rightSeg.append(bAdam, bGrad);

    const bar = el('div', { class: 'wsp-bar' }, [
      el('div', { class: 'wsp-controls' }, [netSeg, metSeg, rightSeg]),
      el('div', { class: 'wsp-meta' }, [el('span', { class: 'bad', text: '‖∇L(W*)‖ = 76.4 · 99.99% on zeros' })]),
    ]);

    const pLeft = el('div', { class: 'wsp-pane' });
    const pRight = el('div', { class: 'wsp-pane' });
    const body = el('div', { class: 'wsp-body' }, [el('div', { class: 'wsp-split' }, [pLeft, pRight])]);
    card.append(bar, body);
    fig.insertBefore(card, fig.querySelector('figcaption'));

    function renderSlice() {
      const sl = data.exp4.loss_slices_1d[sliceNet];
      const VW = 420, VH = 236, PL = 44, PR = 14, PT = 16, PB = 34;
      const sx = (a) => {
        const lx = a === 0 ? -5.8 : Math.log10(a);
        return PL + ((lx - (-6.1)) / (0.6 - (-6.1))) * (VW - PL - PR);
      };
      const allPts = [...sl.dense_unit, ...sl.sparse_unit];
      const maxL = Math.max(2.0, ...allPts.map(p => p.loss));
      const sy = (v) => metric === 'acc'
        ? VH - PB - v * (VH - PT - PB)
        : VH - PB - Math.min(1, v / maxL) * (VH - PT - PB);

      const svg = svgEl('svg', { class: 'wsp-svg', viewBox: `0 0 ${VW} ${VH}` });
      const yTicks = metric === 'acc' ? [0, 0.25, 0.5, 0.75, 1.0] : [0, maxL * 0.25, maxL * 0.5, maxL * 0.75, maxL];
      for (const yv of yTicks) {
        const py = sy(yv);
        svg.appendChild(svgEl('line', { x1: PL, y1: py, x2: VW - PR, y2: py, stroke: 'var(--line)', 'stroke-opacity': yv === 0 ? 1 : 0.65 }));
        svg.appendChild(svgEl('text', {
          x: PL - 6, y: py + 3.2, 'font-size': 9, 'text-anchor': 'end', class: 'mono',
          text: metric === 'acc' ? `${Math.round(yv * 100)}%` : yv.toFixed(1),
        }));
      }
      for (const [av, txt] of [[0, '0'], [1e-5, '10⁻⁵'], [3e-4, '3×10⁻⁴'], [3e-3, '3×10⁻³'], [3e-2, '3×10⁻²'], [0.3, '0.3'], [3, '3']]) {
        const px = sx(av);
        svg.appendChild(svgEl('line', { x1: px, y1: VH - PB, x2: px, y2: VH - PB + 4, stroke: 'var(--line-2)' }));
        svg.appendChild(svgEl('text', { x: px, y: VH - PB + 15, 'font-size': 8.8, 'text-anchor': 'middle', class: 'mono', text: txt }));
      }
      svg.appendChild(svgEl('text', { x: (PL + VW - PR) / 2, y: VH - 4, 'font-size': 9.8, 'text-anchor': 'middle', text: 'Step α along unit vector u (W* + αu)' }));

      for (const [k, col, dash] of [['sparse_unit', '#0155bf', '5 3'], ['dense_unit', '#ad2111', '']]) {
        const arr = sl[k];
        const linePts = arr.map(p => `${sx(p.alpha).toFixed(1)},${sy(metric === 'acc' ? p.acc : p.loss).toFixed(1)}`).join(' ');
        const areaPts = `${sx(arr[0].alpha).toFixed(1)},${sy(0).toFixed(1)} ${linePts} ${sx(arr[arr.length - 1].alpha).toFixed(1)},${sy(0).toFixed(1)}`;
        svg.appendChild(svgEl('polygon', { points: areaPts, fill: col, 'fill-opacity': 0.06 }));
        svg.appendChild(svgEl('polyline', { points: linePts, fill: 'none', stroke: col, 'stroke-width': 2.2, 'stroke-dasharray': dash || null }));
        for (const p of arr) {
          svg.appendChild(svgEl('circle', { cx: sx(p.alpha), cy: sy(metric === 'acc' ? p.acc : p.loss), r: 3.1, fill: col, stroke: 'var(--bg)', 'stroke-width': 1 }));
        }
      }

      // Direct haloed labels placed near each curve's transition cliff (never colliding on plateau)
      function cliffLabelPt(arr) {
        if (metric === 'acc') {
          const idx = arr.findIndex(p => p.acc < 0.85);
          return arr[idx > 0 ? idx : Math.floor(arr.length / 2)];
        }
        const mid = maxL * 0.35;
        const idx = arr.findIndex(p => p.loss >= mid);
        return arr[idx > 0 ? idx : Math.floor(arr.length / 2)];
      }
      const dPt = cliffLabelPt(sl.dense_unit);
      const sPt = cliffLabelPt(sl.sparse_unit);
      if (dPt && sPt) {
        const dx = sx(dPt.alpha), dy = sy(metric === 'acc' ? dPt.acc : dPt.loss);
        const sxP = sx(sPt.alpha), syP = sy(metric === 'acc' ? sPt.acc : sPt.loss);
        svg.appendChild(svgEl('text', {
          x: Math.max(PL + 44, dx - 6), y: Math.max(PT + 12, Math.min(VH - PB - 8, dy)),
          'font-size': 8.8, 'text-anchor': 'end', class: 'mono halo',
          style: 'fill:#ad2111;font-weight:600;', text: 'dense u',
        }));
        const sRight = sxP < VW - PR - 52;
        svg.appendChild(svgEl('text', {
          x: sRight ? sxP + 7 : sxP - 7, y: Math.max(PT + 12, Math.min(VH - PB - 8, syP + (Math.abs(sxP - dx) < 40 && Math.abs(syP - dy) < 18 ? 14 : 0))),
          'font-size': 8.8, 'text-anchor': sRight ? 'start' : 'end', class: 'mono halo',
          style: 'fill:#0155bf;font-weight:600;', text: 'sparse u',
        }));
      }

      const xHair = svgEl('line', { x1: 0, y1: PT, x2: 0, y2: VH - PB, stroke: 'var(--fg-3)', 'stroke-dasharray': '2 2', 'stroke-width': 1, opacity: 0 });
      const hiD = svgEl('circle', { r: 4.8, fill: '#ad2111', stroke: 'var(--bg)', 'stroke-width': 1.5, opacity: 0 });
      const hiS = svgEl('circle', { r: 4.8, fill: '#0155bf', stroke: 'var(--bg)', 'stroke-width': 1.5, opacity: 0 });
      svg.append(xHair, hiS, hiD);

      pLeft.innerHTML = '';
      pLeft.appendChild(el('div', { class: 'wsp-pane-h' }, [
        el('span', { text: `1D Slice L(W* + αu): ${sliceNet}` }),
        el('span', { class: 'wsp-pane-sub', text: 'scrub α' }),
      ]));
      pLeft.appendChild(svg);
      const hoverS = attachHoverTip(pLeft);

      const overlay = svgEl('rect', { x: PL, y: PT, width: VW - PL - PR, height: VH - PT - PB, fill: 'transparent', style: 'cursor:crosshair;' });
      overlay.addEventListener('mousemove', (ev) => {
        const mx = svgXFromEvent(svg, ev, VW);
        let bestIdx = 0, bestDist = Infinity;
        for (let i = 0; i < sl.dense_unit.length; i++) {
          const dist = Math.abs(sx(sl.dense_unit[i].alpha) - mx);
          if (dist < bestDist) { bestDist = dist; bestIdx = i; }
        }
        const dp = sl.dense_unit[bestIdx], sp = sl.sparse_unit[bestIdx];
        const px = sx(dp.alpha);
        xHair.setAttribute('x1', px); xHair.setAttribute('x2', px); xHair.setAttribute('opacity', '0.85');
        hiD.setAttribute('cx', px); hiD.setAttribute('cy', sy(metric === 'acc' ? dp.acc : dp.loss)); hiD.setAttribute('opacity', '1');
        if (sp) { hiS.setAttribute('cx', px); hiS.setAttribute('cy', sy(metric === 'acc' ? sp.acc : sp.loss)); hiS.setAttribute('opacity', '1'); }
        const aTxt = dp.alpha === 0 ? '0' : fmtSci(dp.alpha);
        hoverS.show(ev, `<b>α = ${aTxt}</b><br><span style="color:#ad2111">dense: L=${dp.loss.toFixed(3)} · ${(dp.acc * 100).toFixed(1)}%</span><br><span style="color:#0155bf">sparse: L=${sp.loss.toFixed(3)} · ${(sp.acc * 100).toFixed(1)}%</span>`);
      });
      overlay.addEventListener('mouseleave', () => {
        xHair.setAttribute('opacity', '0'); hiD.setAttribute('opacity', '0'); hiS.setAttribute('opacity', '0');
        hoverS.hide();
      });
      svg.appendChild(overlay);
    }

    function renderRight() {
      if (rightView === 'grad') {
        const gd = data.exp4.parity_grad_decomposition || {};
        const bt = gd.by_tensor || {};
        const rows = [
          { label: 'W1 zero walls (36)', val: (bt.W1 && bt.W1.grad_zero_l2) || 76.3391, col: '#ad2111' },
          { label: 'W_out zero walls (7)', val: (bt.W_out && bt.W_out.grad_zero_l2) || 3.0408, col: '#af3a03' },
          { label: 'All 33 active nonzeros', val: gd.grad_nonzero_l2 || 0.7991, col: '#0e9972' },
          { label: 'W2 zero walls (40)', val: (bt.W2 && bt.W2.grad_zero_l2) || 0.2591, col: '#b57614' },
          { label: 'Q/K/V/O zeros (56)', val: (bt.V && bt.V.grad_zero_l2) || 0.001, col: '#817d79' },
        ];

        // 100% stacked energy ribbon (99.99% on zeros vs 0.01% on active)
        const ribbon = el('div', { class: 'wsp-phase-bar', style: 'margin-bottom:8px;height:18px;' }, [
          el('div', { class: 'wsp-phase-seg', style: 'width:97.5%;background:var(--bad-soft);color:var(--bad);', text: '99.99% of ‖∇L‖² on 139 structural zero walls' }),
          el('div', { class: 'wsp-phase-seg', style: 'width:2.5%;background:var(--good);', title: '0.01% on 33 active weights' }),
        ]);

        const VW = 420, VH = 178, PL = 152, PR = 52, PT = 8, PB = 22;
        const rowH = (VH - PT - PB) / rows.length;
        const maxV = 80;
        const sx = (v) => PL + (Math.min(maxV, v) / maxV) * (VW - PL - PR);

        const svg = svgEl('svg', { class: 'wsp-svg', viewBox: `0 0 ${VW} ${VH}` });
        for (const t of [0, 20, 40, 60, 80]) {
          const px = sx(t);
          svg.appendChild(svgEl('line', { x1: px, y1: PT, x2: px, y2: VH - PB, stroke: 'var(--line)' }));
          svg.appendChild(svgEl('text', { x: px, y: VH - 6, 'font-size': 8.8, 'text-anchor': 'middle', class: 'mono', text: String(t) }));
        }
        rows.forEach((r, idx) => {
          const y = PT + idx * rowH + 5;
          const bh = rowH - 10;
          svg.appendChild(svgEl('text', { x: PL - 7, y: y + bh / 2 + 3.2, 'font-size': 9.8, 'text-anchor': 'end', class: 'ink', text: r.label }));
          svg.appendChild(svgEl('rect', { x: PL, y, width: VW - PL - PR, height: bh, rx: 3, fill: 'var(--subtle)' }));
          svg.appendChild(svgEl('rect', { x: PL, y, width: Math.max(2.5, (Math.min(maxV, r.val) / maxV) * (VW - PL - PR)), height: bh, rx: 3, fill: r.col, 'fill-opacity': 0.88 }));
          svg.appendChild(svgEl('text', { x: VW - PR + 5, y: y + bh / 2 + 3.2, 'font-size': 9.2, class: 'mono', style: `fill:${r.col};font-weight:600`, text: r.val.toFixed(2) }));
        });

        pRight.innerHTML = '';
        pRight.appendChild(el('div', { class: 'wsp-pane-h' }, [
          el('span', { text: '‖∇L(W*)‖₂ Breakdown (172 core params)' }),
          el('span', { class: 'wsp-pane-sub', text: '95.6× ratio' }),
        ]));
        pRight.append(ribbon, svg);
        pRight.appendChild(el('div', { class: 'wsp-foot bad' }, [
          el('span', { html: '<code>W₁</code>\'s 36 zeros separate huge <code>−i²</code> channels from active neurons, absorbing <b>‖g‖ = 76.34</b> vs <b>0.80</b> on all 33 active weights.' }),
        ]));
        return;
      }

      // Tufte Dumbbell / Directional Arrow Chart for BPTT Adam Runs
      const scratch = data.exp4.parity_adam_scratch;
      const avgScratch = scratch.reduce((s, r) => s + r.final_acc, 0) / scratch.length;
      const cmp = data.exp4.parity_sparse_vs_dense_adam || [];
      const findCmp = (sub) => cmp.find(r => r.label.includes(sub));

      const runs = [
        { label: 'Xavier scratch (5 seeds)', init: 0.494, fin: avgScratch, col: '#817d79', note: '50%' },
        { label: 'W* exact → Dense (3e−3)', init: 1.0, fin: (findCmp('W* exact, dense Adam lr=3e-3') || { final_acc: 0.508 }).final_acc, col: '#ad2111', note: '100→51%' },
        { label: 'W* exact → Dense (1e−4)', init: 1.0, fin: (findCmp('W* exact, dense Adam lr=1e-4') || { final_acc: 0.508 }).final_acc, col: '#ad2111', note: '100→51%' },
        { label: 'W* + 5% nz → Dense', init: 0.516, fin: (findCmp('5% nz_rel, dense') || { final_acc: 0.430 }).final_acc, col: '#af3a03', note: '52→43%' },
        { label: 'W* + 5% nz → Sparse', init: 0.516, fin: (findCmp('5% nz_rel, sparse') || { final_acc: 0.539 }).final_acc, col: '#b57614', note: '52→54%' },
        { label: 'W* exact → Sparse (3e−3)', init: 1.0, fin: (findCmp('W* exact, sparse-grad') || { final_acc: 1.0 }).final_acc, col: '#0e9972', note: '100% ✓' },
      ];

      const VW = 420, VH = 204, PL = 152, PR = 58, PT = 14, PB = 24;
      const rowH = (VH - PT - PB) / runs.length;
      const sx = (v) => PL + Math.max(0, Math.min(1, v)) * (VW - PL - PR);

      const svg = svgEl('svg', { class: 'wsp-svg', viewBox: `0 0 ${VW} ${VH}` });
      for (const v of [0.25, 0.5, 0.75, 1.0]) {
        const px = sx(v);
        svg.appendChild(svgEl('line', {
          x1: px, y1: PT, x2: px, y2: VH - PB,
          stroke: v === 0.5 ? 'var(--line-2)' : 'var(--line)',
          'stroke-dasharray': v === 0.5 ? '3 3' : null,
        }));
        svg.appendChild(svgEl('text', {
          x: px, y: VH - 7, 'font-size': 8.8, 'text-anchor': 'middle', class: 'mono',
          text: v === 0.5 ? '50% chance' : `${Math.round(v * 100)}%`,
        }));
      }

      runs.forEach((r, idx) => {
        const cy = PT + idx * rowH + rowH / 2;
        const x0 = sx(r.init), x1 = sx(r.fin);
        svg.appendChild(svgEl('text', { x: PL - 8, y: cy + 3.2, 'font-size': 9.8, 'text-anchor': 'end', class: 'ink', text: r.label }));
        svg.appendChild(svgEl('line', { x1: PL, y1: cy, x2: VW - PR, y2: cy, stroke: 'var(--line)', 'stroke-opacity': 0.45 }));

        if (Math.abs(x1 - x0) > 6) {
          svg.appendChild(svgEl('line', { x1: x0, y1: cy, x2: x1, y2: cy, stroke: r.col, 'stroke-width': 2.2 }));
          const dir = x1 < x0 ? 1 : -1;
          svg.appendChild(svgEl('path', {
            d: `M ${x1 + dir * 8} ${cy - 3.5} L ${x1 + dir * 2.5} ${cy} L ${x1 + dir * 8} ${cy + 3.5}`,
            fill: 'none', stroke: r.col, 'stroke-width': 1.8, 'stroke-linecap': 'round', 'stroke-linejoin': 'round',
          }));
        }
        // Hollow init circle + solid final circle
        svg.appendChild(svgEl('circle', { cx: x0, cy, r: 4.2, fill: 'var(--bg)', stroke: r.col, 'stroke-width': 1.8 }));
        svg.appendChild(svgEl('circle', { cx: x1, cy, r: 4.5, fill: r.col, stroke: 'var(--bg)', 'stroke-width': 1.2 }));
        if (r.init === 1.0 && r.fin === 1.0) {
          svg.appendChild(svgEl('circle', { cx: x1, cy, r: 8.5, fill: r.col, 'fill-opacity': 0.18 }));
        }
        svg.appendChild(svgEl('text', {
          x: VW - PR + 6, y: cy + 3.2, 'font-size': 9.2, class: 'mono',
          style: `fill:${r.col};font-weight:600;`, text: r.note,
        }));
      });

      pRight.innerHTML = '';
      pRight.appendChild(el('div', { class: 'wsp-pane-h' }, [
        el('span', { text: 'BPTT Adam on Parity (○ init → ● final)' }),
        el('span', { class: 'wsp-pane-sub', text: 'n=16, R=16' }),
      ]));
      pRight.appendChild(svg);
      pRight.appendChild(el('div', { class: 'wsp-foot bad' }, [
        el('span', { html: '<b>The Adam Paradox:</b> Dense Adam destroys <code>W*</code> (<code>100%→51%</code>) by leaking into 139 zero walls; masking gradients to 33 active weights drops loss <code>0.31→0.075</code> at <b>100%</b>.' }),
      ]));
    }

    renderSlice();
    renderRight();

    CONTROLLERS['wsp-landscape'] = function (cmd) {
      if (!cmd) return;
      if (cmd.slice && nBtns[cmd.slice]) {
        sliceNet = cmd.slice;
        Object.entries(nBtns).forEach(([nk, nb]) => nb.classList.toggle('active', nk === sliceNet));
        renderSlice();
      }
      if (cmd.metric) {
        metric = cmd.metric;
        bLoss.classList.toggle('active', metric === 'loss');
        bAcc.classList.toggle('active', metric === 'acc');
        renderSlice();
      }
      if (cmd.panel) {
        rightView = cmd.panel;
        bAdam.classList.toggle('active', rightView === 'adam');
        bGrad.classList.toggle('active', rightView === 'grad');
        renderRight();
      }
    };
  }

  // ===========================================================================
  // FIGURE 6: FLOAT32 SURGICAL RESCUE WORKBENCH + LIVE Math.fround() TRAPEZOID
  // ===========================================================================
  function mountRescue(fig, data) {
    const m891 = data.exp5.maze_891_fp32 || {};
    const trace = m891.rescue_trace || {};
    const bat = m891.stress_battery_7 || [];
    const s904 = m891.spec_904_stats || {};

    const STAGES = [
      {
        key: 'orig_f64',
        short: '1. Orig 928 · FP64',
        sub: 'max|w| = 31.0M · ref',
        col: '#0155bf',
        badge: 'EXACT (111/111)',
        badgeCls: '',
        note: '<b>Baseline in float64:</b> 53-bit mantissa resolves both <code>−30,998,529</code> and decimal knots <code>±0.6, ±0.4</code>. At <code>t=1057</code>, trapezoid hits <code>1.000000</code> and traceback marches <code>o = 1 → 111</code>.',
      },
      {
        key: 'orig_f32',
        short: '2. Orig 928 · FP32',
        sub: 'ULP = 2.0 · boot dead',
        col: '#ad2111',
        badge: 'DEAD (o = 0)',
        badgeCls: 'bad',
        note: '<b>Failure #1 (scale overflow):</b> Bias <code>−30,998,529</code> exceeds <code>2²⁴</code> where float32 spacing jumps to <code>ULP = 2.0</code>. CORDIC boot-up freezes at <code>c11 = −2062.0</code>; zero cells traced.',
      },
      {
        key: 'half_fix_f32',
        short: '3. Fix 1 · 16× shrink',
        sub: 'trap = 1.015625 · stuck',
        col: '#b57614',
        badge: 'DEADLOCK (o = 1)',
        badgeCls: 'amber',
        note: '<b>Failure #2 (hidden decimal trap):</b> 16× shrink rescues boot-up, but at bias <code>64,576</code> (<code>ULP = 1/256</code>), decimal knots <code>±0.6, ±0.4</code> round off-grid, overshooting the plateau to <b>1.015625 (+1/64)</b>. Gain <code>1000×</code> blows <code>+1/64</code> into <code>+15.625</code> at <code>t=1058</code>, deadlocking at <code>o = 1</code>.',
      },
      {
        key: 'maze_891_f32',
        short: '4. Fix 1+2 · 891 dyadic',
        sub: 'max|w| = 1.94M · 7/7 ✓',
        col: '#0e9972',
        badge: 'FP32 EXACT · 7/7',
        badgeCls: 'good',
        note: `<b>Complete rescue (−37 params):</b> Binary knots <code>[−0.75, −0.25, +0.25, +0.75]</code> with <code>W₂ = ±2</code> land exactly on the float32 grid (<code>trap = 1.000000</code>). Bitwise 5-bucket ASCII hash gives <b>${s904.total_params || 904}</b> (MBZUAI spec) or <b>891</b> (no dead <code>""</code> logit) — both <b>7/7 exact</b>.`,
      },
    ];

    // Live exact IEEE-754 float32 4-ReLU trapezoid evaluator at B = 64576
    const B_BIAS = 64576;
    const f32 = Math.fround;
    const relu32 = (v) => (v > 0 ? v : 0);
    function evalDecF32(x) {
      const z = f32(B_BIAS + x);
      const r1 = relu32(f32(z - f32(B_BIAS - 0.6)));
      const r2 = relu32(f32(z - f32(B_BIAS - 0.4)));
      const r3 = relu32(f32(z - f32(B_BIAS + 0.4)));
      const r4 = relu32(f32(z - f32(B_BIAS + 0.6)));
      return f32(f32(5 * r1) - f32(5 * r2) - f32(5 * r3) + f32(5 * r4));
    }
    function evalDyaF32(x) {
      const z = f32(B_BIAS + x);
      const r1 = relu32(f32(z - f32(B_BIAS - 0.75)));
      const r2 = relu32(f32(z - f32(B_BIAS - 0.25)));
      const r3 = relu32(f32(z - f32(B_BIAS + 0.25)));
      const r4 = relu32(f32(z - f32(B_BIAS + 0.75)));
      return f32(f32(2 * r1) - f32(2 * r2) - f32(2 * r3) + f32(2 * r4));
    }

    let activeIdx = 2;

    const card = el('div', { class: 'wsp-card' });
    const badgeEl = el('span', { class: 'wsp-badge amber', text: STAGES[activeIdx].badge });
    const bar = el('div', { class: 'wsp-bar' }, [
      el('div', { class: 'wsp-bar-title' }, [
        el('span', { text: 'Float32 Surgical Rescue · Loop 1054 → 1065 Autopsy' }),
      ]),
      el('div', { class: 'wsp-meta' }, [badgeEl]),
    ]);

    const stageRow = el('div', { class: 'wsp-stage-row' });
    const stageBtns = STAGES.map((st, idx) => {
      const b = el('button', {
        class: 'wsp-stage-btn' + (idx === activeIdx ? ' active' : ''),
        style: `--stage-col:${st.col}`,
      }, [
        el('div', { class: 'wsp-stage-head' }, [
          el('span', { class: 'wsp-stage-dot', style: `background:${st.col}` }),
          el('span', { text: st.short }),
        ]),
        el('div', { class: 'wsp-stage-sub', text: st.sub }),
      ]);
      b.addEventListener('click', () => { activeIdx = idx; render(); });
      stageRow.appendChild(b);
      return b;
    });

    const pLeft = el('div', { class: 'wsp-pane' });
    const pRight = el('div', { class: 'wsp-pane' });
    const noteFoot = el('div', { class: 'wsp-foot' });
    const pillStrip = el('div', { class: 'wsp-pill-strip' }, [
      el('span', { class: 'wsp-pill-label', text: '7-maze battery' }),
    ]);

    for (const m of bat) {
      const ok = !!m.ours_f32;
      pillStrip.appendChild(el('span', {
        class: ok ? 'wsp-pill good' : 'wsp-pill bad',
        text: `${m.name} (${m.ref_o}) ${ok ? '✓' : '✗'}`,
      }));
    }

    const body = el('div', { class: 'wsp-body' }, [
      stageRow,
      el('div', { class: 'wsp-split' }, [pLeft, pRight]),
      noteFoot,
      pillStrip,
    ]);
    card.append(bar, body);
    fig.insertBefore(card, fig.querySelector('figcaption'));

    function renderTraceChart(st) {
      const ref = trace.orig_f64 || [];
      const cur = trace[st.key] || [];
      const VW = 420, VH = 224, PL = 40, PR = 16, PT = 18, PB = 34;
      const tMin = 1054, tMax = 1065;
      const sx = (t) => PL + ((t - tMin) / (tMax - tMin)) * (VW - PL - PR);
      const sy = (o) => VH - PB - (Math.min(10, o) / 10) * (VH - PT - PB);

      const svg = svgEl('svg', { class: 'wsp-svg', viewBox: `0 0 ${VW} ${VH}` });
      svg.appendChild(svgEl('rect', {
        x: sx(1056.7), y: PT, width: sx(1058.3) - sx(1056.7), height: VH - PT - PB,
        fill: st.key === 'half_fix_f32' ? 'var(--amber)' : 'var(--accent)', 'fill-opacity': 0.10,
      }));
      svg.appendChild(svgEl('text', {
        x: sx(1057.5), y: PT - 4, 'font-size': 8.5, 'text-anchor': 'middle', class: 'mono',
        style: `fill:${st.key === 'half_fix_f32' ? 'var(--amber)' : 'var(--fg-3)'};font-weight:600;`,
        text: st.key === 'half_fix_f32' ? 't=1057 +1/64 → 1058 freeze' : 't=1057 traceback starts',
      }));

      for (const yv of [0, 2, 4, 6, 8, 10]) {
        const py = sy(yv);
        svg.appendChild(svgEl('line', { x1: PL, y1: py, x2: VW - PR, y2: py, stroke: 'var(--line)', 'stroke-opacity': yv === 0 ? 1 : 0.65 }));
        svg.appendChild(svgEl('text', { x: PL - 6, y: py + 3.2, 'font-size': 9, 'text-anchor': 'end', class: 'mono', text: String(yv) }));
      }
      for (let t = 1054; t <= 1065; t += 2) {
        const px = sx(t);
        svg.appendChild(svgEl('line', { x1: px, y1: VH - PB, x2: px, y2: VH - PB + 4, stroke: 'var(--line-2)' }));
        svg.appendChild(svgEl('text', { x: px, y: VH - PB + 15, 'font-size': 8.8, 'text-anchor': 'middle', class: 'mono', text: String(t) }));
      }
      svg.appendChild(svgEl('text', { x: (PL + VW - PR) / 2, y: VH - 4, 'font-size': 9.8, 'text-anchor': 'middle', text: 'Recurrent Loop t (example_30x30)' }));
      svg.appendChild(svgEl('text', { x: 11, y: (PT + VH - PB) / 2, 'font-size': 9.8, 'text-anchor': 'middle', transform: `rotate(-90 11 ${(PT + VH - PB) / 2})`, text: 'Traced Cells o' }));

      if (ref.length) {
        svg.appendChild(svgEl('polyline', {
          points: ref.map(r => `${sx(r.t).toFixed(1)},${sy(r.o).toFixed(1)}`).join(' '),
          fill: 'none', stroke: '#0155bf', 'stroke-width': 1.6, 'stroke-dasharray': '4 3', 'stroke-opacity': 0.5,
        }));
      }
      if (cur.length) {
        svg.appendChild(svgEl('polyline', {
          points: cur.map(r => `${sx(r.t).toFixed(1)},${sy(r.o).toFixed(1)}`).join(' '),
          fill: 'none', stroke: st.col, 'stroke-width': 2.4,
        }));
        for (const r of cur) {
          svg.appendChild(svgEl('circle', {
            cx: sx(r.t), cy: sy(r.o), r: r.t === 1057 || r.t === 1058 ? 4.2 : 3.0,
            fill: st.col, stroke: 'var(--bg)', 'stroke-width': 1.1,
          }));
        }
      }

      const xHair = svgEl('line', { x1: 0, y1: PT, x2: 0, y2: VH - PB, stroke: 'var(--fg-3)', 'stroke-dasharray': '2 2', 'stroke-width': 1, opacity: 0 });
      const hiDot = svgEl('circle', { r: 5, fill: st.col, stroke: 'var(--bg)', 'stroke-width': 1.6, opacity: 0 });
      svg.append(xHair, hiDot);

      const r57 = cur.find(r => r.t === 1057);
      pLeft.innerHTML = '';
      pLeft.appendChild(el('div', { class: 'wsp-pane-h' }, [
        el('span', { text: `Traced Cells o(t)` }),
        el('span', { class: 'wsp-pane-sub', text: r57 ? `t=1057 trap=${Number(r57.trap).toFixed(6)}` : 'scrub loop t' }),
      ]));
      pLeft.appendChild(svg);
      const hoverT = attachHoverTip(pLeft);

      const overlay = svgEl('rect', { x: PL, y: PT, width: VW - PL - PR, height: VH - PT - PB, fill: 'transparent', style: 'cursor:crosshair;' });
      overlay.addEventListener('mousemove', (ev) => {
        if (!cur.length) return;
        const mx = svgXFromEvent(svg, ev, VW);
        let best = cur[0], bestDist = Infinity;
        for (const r of cur) {
          const d = Math.abs(sx(r.t) - mx);
          if (d < bestDist) { bestDist = d; best = r; }
        }
        const px = sx(best.t), py = sy(best.o);
        xHair.setAttribute('x1', px); xHair.setAttribute('x2', px); xHair.setAttribute('opacity', '0.85');
        hiDot.setAttribute('cx', px); hiDot.setAttribute('cy', py); hiDot.setAttribute('opacity', '1');
        hoverT.show(ev, `<b>Loop t = ${best.t}</b><br>o = <b>${best.o}</b> · c11 = <b>${best.c11}</b><br>trap = <b>${Number(best.trap).toFixed(6)}</b>`);
      });
      overlay.addEventListener('mouseleave', () => { xHair.setAttribute('opacity', '0'); hiDot.setAttribute('opacity', '0'); hoverT.hide(); });
      svg.appendChild(overlay);
    }

    function renderTrapezoid(st) {
      const VW = 420, VH = 224, PL = 44, PR = 14, PT = 18, PB = 34;
      const sx = (x) => PL + ((x + 1.0) / 2.0) * (VW - PL - PR);
      // Display zoom: visually stretch [0.95, 1.05] slightly or plot exact [0, 1.12] with overshoot callout
      const sy = (y) => VH - PB - (y / 1.14) * (VH - PT - PB);

      const svg = svgEl('svg', { class: 'wsp-svg', viewBox: `0 0 ${VW} ${VH}` });

      // Subtle ULP = 1/256 tick marks along baseline (shown every 1/16 for clarity)
      for (let k = -16; k <= 16; k++) {
        const px = sx(k / 16);
        svg.appendChild(svgEl('line', {
          x1: px, y1: VH - PB, x2: px, y2: VH - PB + (k % 4 === 0 ? 4.5 : 2),
          stroke: k % 4 === 0 ? 'var(--line-2)' : 'var(--line)',
        }));
      }
      svg.appendChild(svgEl('line', { x1: PL, y1: VH - PB, x2: VW - PR, y2: VH - PB, stroke: 'var(--line-2)' }));

      // Target y = 1.0 reference line
      svg.appendChild(svgEl('line', { x1: PL, y1: sy(1.0), x2: VW - PR, y2: sy(1.0), stroke: 'var(--good)', 'stroke-dasharray': '4 3', 'stroke-width': 1.1 }));
      svg.appendChild(svgEl('text', { x: PL - 6, y: sy(1.0) + 3.2, 'font-size': 8.8, 'text-anchor': 'end', class: 'mono', style: 'fill:var(--good);font-weight:600;', text: '1.000' }));
      svg.appendChild(svgEl('text', { x: PL - 6, y: sy(0) + 3.2, 'font-size': 8.8, 'text-anchor': 'end', class: 'mono', text: '0.000' }));

      for (const xv of [-1, -0.5, 0, 0.5, 1]) {
        svg.appendChild(svgEl('text', { x: sx(xv), y: VH - PB + 15, 'font-size': 8.8, 'text-anchor': 'middle', class: 'mono', text: String(xv) }));
      }
      svg.appendChild(svgEl('text', { x: (PL + VW - PR) / 2, y: VH - 4, 'font-size': 9.8, 'text-anchor': 'middle', text: 'Offset x near bias 64,576 (live Math.fround · ULP = 1/256)' }));

      // Sample REAL Math.fround() outputs across x in [-1, 1]
      const decPts = [], dyaPts = [];
      for (let i = 0; i <= 160; i++) {
        const x = -1 + (2 * i) / 160;
        const yd = evalDecF32(x);
        const yb = evalDyaF32(x);
        // Slightly amplify overshoot above 1.0 (×4 visual zoom above 1.0) so +1/64 is unmistakable, while exact value is shown on hover!
        const ydVis = yd > 1.0 ? 1.0 + (yd - 1.0) * 4.5 : yd;
        decPts.push(`${sx(x).toFixed(1)},${sy(ydVis).toFixed(1)}`);
        dyaPts.push(`${sx(x).toFixed(1)},${sy(yb).toFixed(1)}`);
      }

      const showDec = st.key === 'half_fix_f32' || st.key === 'orig_f32';
      // Shaded overshoot sliver between 1.0 and decimal plateau
      if (showDec) {
        svg.appendChild(svgEl('rect', {
          x: sx(-0.4), y: sy(1.0 + 0.015625 * 4.5), width: sx(0.4) - sx(-0.4), height: sy(1.0) - sy(1.0 + 0.015625 * 4.5),
          fill: 'var(--amber)', 'fill-opacity': 0.22,
        }));
      }
      svg.appendChild(svgEl('polyline', {
        points: decPts.join(' '), fill: 'none', stroke: '#b57614',
        'stroke-width': showDec ? 2.4 : 1.4, 'stroke-opacity': showDec ? 1.0 : 0.35,
        'stroke-dasharray': showDec ? null : '3 3',
      }));
      svg.appendChild(svgEl('polyline', {
        points: dyaPts.join(' '), fill: 'none', stroke: '#0e9972',
        'stroke-width': !showDec ? 2.4 : 1.5, 'stroke-opacity': !showDec ? 1.0 : 0.45,
      }));

      svg.appendChild(svgEl('text', {
        x: sx(0), y: sy(1.0 + 0.015625 * 4.5) - 6, 'font-size': 8.8, 'text-anchor': 'middle', class: 'mono halo',
        style: `fill:#b57614;font-weight:${showDec ? 700 : 500};`,
        text: 'decimal → 1.015625 (+1/64 overshoot)',
      }));
      svg.appendChild(svgEl('text', {
        x: sx(0), y: sy(0.82), 'font-size': 8.8, 'text-anchor': 'middle', class: 'mono halo',
        style: `fill:#0e9972;font-weight:${!showDec ? 700 : 500};`,
        text: 'dyadic → exact 1.000000',
      }));

      // Interactive Math.fround() scrubber crosshair
      const xHair = svgEl('line', { x1: 0, y1: PT, x2: 0, y2: VH - PB, stroke: 'var(--fg-3)', 'stroke-dasharray': '2 2', 'stroke-width': 1, opacity: 0 });
      const hiDec = svgEl('circle', { r: 4.3, fill: '#b57614', stroke: 'var(--bg)', 'stroke-width': 1.4, opacity: 0 });
      const hiDya = svgEl('circle', { r: 4.3, fill: '#0e9972', stroke: 'var(--bg)', 'stroke-width': 1.4, opacity: 0 });
      svg.append(xHair, hiDec, hiDya);

      pRight.innerHTML = '';
      pRight.appendChild(el('div', { class: 'wsp-pane-h' }, [
        el('span', { text: 'Live Float32 Trapezoid (Math.fround)' }),
        el('span', { class: 'wsp-pane-sub', text: 'scrub x ∈ [−1, 1]' }),
      ]));
      pRight.appendChild(svg);
      const hoverF = attachHoverTip(pRight);

      const overlay = svgEl('rect', { x: PL, y: PT, width: VW - PL - PR, height: VH - PT - PB, fill: 'transparent', style: 'cursor:crosshair;' });
      overlay.addEventListener('mousemove', (ev) => {
        const mx = Math.max(PL, Math.min(VW - PR, svgXFromEvent(svg, ev, VW)));
        const x = -1 + 2 * ((mx - PL) / (VW - PL - PR));
        const yd = evalDecF32(x);
        const yb = evalDyaF32(x);
        const ydVis = yd > 1.0 ? 1.0 + (yd - 1.0) * 4.5 : yd;
        xHair.setAttribute('x1', mx); xHair.setAttribute('x2', mx); xHair.setAttribute('opacity', '0.85');
        hiDec.setAttribute('cx', mx); hiDec.setAttribute('cy', sy(ydVis)); hiDec.setAttribute('opacity', '1');
        hiDya.setAttribute('cx', mx); hiDya.setAttribute('cy', sy(yb)); hiDya.setAttribute('opacity', '1');
        hoverF.show(ev, `<b>x = ${x >= 0 ? '+' : ''}${x.toFixed(3)}</b> (f32: ${f32(B_BIAS + x).toFixed(4)})<br><span style="color:#b57614">decimal f32: <b>${yd.toFixed(6)}</b></span><br><span style="color:#0e9972">dyadic f32: <b>${yb.toFixed(6)}</b></span>`);
      });
      overlay.addEventListener('mouseleave', () => { xHair.setAttribute('opacity', '0'); hiDec.setAttribute('opacity', '0'); hiDya.setAttribute('opacity', '0'); hoverF.hide(); });
      svg.appendChild(overlay);
    }

    function render() {
      const st = STAGES[activeIdx];
      stageBtns.forEach((b, i) => b.classList.toggle('active', i === activeIdx));
      badgeEl.textContent = st.badge;
      badgeEl.className = 'wsp-badge' + (st.badgeCls ? ' ' + st.badgeCls : '');
      noteFoot.className = 'wsp-foot' + (st.badgeCls ? ' ' + st.badgeCls : '');
      noteFoot.innerHTML = `<span>${st.note}</span>`;
      renderTraceChart(st);
      renderTrapezoid(st);
    }

    render();

    CONTROLLERS['wsp-rescue'] = function (cmd) {
      if (!cmd) return;
      if (typeof cmd.stage === 'number' && cmd.stage >= 0 && cmd.stage < STAGES.length) {
        activeIdx = cmd.stage;
        render();
      } else if (typeof cmd.stage === 'string') {
        const idx = STAGES.findIndex(s => s.key === cmd.stage);
        if (idx >= 0) { activeIdx = idx; render(); }
      }
    };
  }

  // ===========================================================================
  // GLOBAL .act & .wsp-hero-card DISPATCHER + THEME OBSERVER
  // ===========================================================================
  function wireActionLinks() {
    document.querySelectorAll('[data-fig]').forEach((node) => {
      node.addEventListener('click', (ev) => {
        const figId = node.getAttribute('data-fig');
        const cmdRaw = node.getAttribute('data-cmd');
        const target = document.getElementById(figId);
        if (!target) return;
        if (node.tagName === 'A' || node.tagName === 'BUTTON') ev.preventDefault();
        if (cmdRaw && CONTROLLERS[figId]) {
          try {
            CONTROLLERS[figId](JSON.parse(cmdRaw));
          } catch (e) {
            console.warn('Invalid data-cmd JSON:', cmdRaw, e);
          }
        }
        target.scrollIntoView({ behavior: 'smooth', block: 'center' });
        target.classList.remove('wsp-flash');
        void target.offsetWidth;
        target.classList.add('wsp-flash');
      });
    });
  }

  async function init() {
    const rootFig = document.querySelector('.wsp-fig[data-src]');
    if (!rootFig) return;
    const src = rootFig.getAttribute('data-src');
    let data;
    try {
      const res = await fetch(src);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      data = await res.json();
    } catch (err) {
      console.error('Failed to load looped-wsp dataset:', err);
      return;
    }

    const golEl = document.getElementById('wsp-gol-lab');
    const cenEl = document.getElementById('wsp-census');
    const basEl = document.getElementById('wsp-basin');
    const genEl = document.getElementById('wsp-generalization');
    const lanEl = document.getElementById('wsp-landscape');
    const resEl = document.getElementById('wsp-rescue');

    if (golEl) { mountGolLab(golEl, data); golEl.classList.add('ready'); }
    if (cenEl) { mountCensus(cenEl, data); cenEl.classList.add('ready'); }
    if (basEl) { mountBasin(basEl, data); basEl.classList.add('ready'); }
    if (genEl) { mountGeneralization(genEl, data); genEl.classList.add('ready'); }
    if (lanEl) { mountLandscape(lanEl, data); lanEl.classList.add('ready'); }
    if (resEl) { mountRescue(resEl, data); resEl.classList.add('ready'); }

    wireActionLinks();

    // Redraw canvases cleanly on light/dark theme toggle
    const mo = new MutationObserver(() => {
      for (const fn of THEME_REDRAWS) {
        try { fn(); } catch (_) {}
      }
    });
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
