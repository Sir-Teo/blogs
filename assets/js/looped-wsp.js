/* Looped Weight-Space Programming — Interactive Figures & Live Neural Execution Lab
   Zero external dependencies. Hydrates five figures from assets/data/looped-wsp/data.json:
     1. #wsp-gol-lab        Live 1-layer 1-head Conway's Game of Life transformer in JS
     2. #wsp-census         25-network (+2 ours) dense vs nonzero scatter & sortable table
     3. #wsp-basin          Perturbation survival curves (dense_add vs nz_rel) & mantissa cliff
     4. #wsp-generalization 6x6 grid + adversarial matrix, 30x30 wavefront scrubber, snake_405
     5. #wsp-landscape      1D loss slices around W* & dense vs support-masked Adam on parity
*/
(function () {
  'use strict';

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

  function fmtInt(n) {
    return Number(n).toLocaleString('en-US');
  }
  function fmtSci(v) {
    if (v === 0) return '0';
    if (Math.abs(v) >= 1e5 || (Math.abs(v) > 0 && Math.abs(v) < 1e-2)) {
      const e = Math.floor(Math.log10(Math.abs(v)));
      const m = v / Math.pow(10, e);
      return `${m.toFixed(1)}×10^${e}`;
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

  // Deterministic seeded PRNG (Mulberry32) for reproducible live noise injection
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

  // Palette helpers (read CSS custom properties so dark mode works cleanly)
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
    let precisionMode = 'fp64'; // fp64 | fp32 | fp16 | b10 | bf16 | dense_1e5 | nz_1e5
    let clickMode = 'inspect';  // inspect | draw
    let selCell = 7 * W + 7;
    let gen = 0;
    let playing = false;
    let timer = null;

    // Active weights (possibly quantized or perturbed)
    let curW = null;
    // Current residual stream H_mat (N x D), ground-truth binary grid (N), and last attention row (N)
    let H_mat = new Float64Array(N * D);
    let gtGrid = new Uint8Array(N);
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

    function embedGrid(gridArr) {
      curW = buildWeights(precisionMode);
      const q = (v) => quantVal(v, curW.qBits);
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
              const rr = (r + dr + H) % H;
              const cc = (c + dc + W) % W;
              nbr += src[rr * W + cc];
            }
          }
          const a = src[r * W + c];
          dst[r * W + c] = (nbr === 3 || (a === 1 && nbr === 2)) ? 1 : 0;
        }
      }
      return dst;
    }

    // Compute exact attention row for `selCell` without stepping state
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

    // Run ONE REAL TRANSFORMER LOOP: Attention + Residual + ReLU FFN + Residual
    function stepTransformer() {
      const w = curW;
      const q = (v) => quantVal(v, w.qBits);
      const invSqrt = q(1.0 / Math.sqrt(DK));

      // Project Q (N x DK), K (N x DK), V (N)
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

      // Softmax Attention + Wo residual -> H1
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

      // ReLU FFN + residual -> H_mat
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

    // Build UI
    const card = el('div', { class: 'wsp-card' });
    const statusBadge = el('span', { class: 'wsp-badge good', text: '100.0% EXACT' });
    const btnPlay = el('button', { class: 'wsp-btn primary', text: '▶ Play' });
    const btnStep = el('button', { class: 'wsp-btn', text: 'Step (+1 loop)' });
    const btnReset = el('button', { class: 'wsp-btn', text: 'Reset' });

    const selPreset = el('select', { class: 'wsp-select', 'aria-label': 'Game of Life preset' }, [
      el('option', { value: 'r_pentomino_16x16', text: 'R-pentomino (chaotic)' }),
      el('option', { value: 'glider_16x16', text: 'Glider (torus wrap)' }),
      el('option', { value: 'oscillators_16x16', text: 'Oscillators (3 types)' }),
      el('option', { value: 'acorn_16x16', text: 'Acorn (methuselah)' }),
      el('option', { value: 'clear', text: 'Blank 16×16 (draw)' }),
    ]);

    const selPrec = el('select', { class: 'wsp-select', 'aria-label': 'Weight precision or noise' }, [
      el('option', { value: 'fp64', text: 'FP64 (53-bit exact)' }),
      el('option', { value: 'fp32', text: 'FP32 (24-bit)' }),
      el('option', { value: 'fp16', text: 'FP16 (11-bit)' }),
      el('option', { value: 'b10', text: '10-bit mantissa (cliff!)' }),
      el('option', { value: 'bf16', text: 'BF16 (8-bit)' }),
      el('option', { value: 'nz_1e4', text: 'nz_rel noise σ=1e−4' }),
      el('option', { value: 'dense_1e4', text: 'dense_add noise σ=1e−4' }),
    ]);

    const btnInspect = el('button', { class: 'wsp-btn active', text: 'Inspect cell' });
    const btnDraw = el('button', { class: 'wsp-btn', text: 'Toggle cells' });
    const modeSeg = el('div', { class: 'wsp-seg' }, [btnInspect, btnDraw]);

    const bar = el('div', { class: 'wsp-bar' }, [
      el('div', { class: 'wsp-bar-title' }, [
        el('span', { text: 'Live Transformer Execution · Conway’s Game of Life (338 core / 42 nnz)' }),
        statusBadge,
      ]),
      el('div', { class: 'wsp-controls' }, [selPreset, selPrec, modeSeg, btnStep, btnPlay, btnReset]),
    ]);

    // KPIs
    const kGen = el('div', { class: 'wsp-kpi-v accent', text: '0' });
    const kAlive = el('div', { class: 'wsp-kpi-v', text: '5' });
    const kMatch = el('div', { class: 'wsp-kpi-v good', text: '256 / 256' });
    const kU = el('div', { class: 'wsp-kpi-v', text: '0.000' });

    const kpis = el('div', { class: 'wsp-kpis' }, [
      el('div', { class: 'wsp-kpi' }, [el('div', { class: 'wsp-kpi-k', text: 'Loops (= Gens)' }), kGen]),
      el('div', { class: 'wsp-kpi' }, [el('div', { class: 'wsp-kpi-k', text: 'Alive Cells' }), kAlive]),
      el('div', { class: 'wsp-kpi' }, [el('div', { class: 'wsp-kpi-k', text: 'vs Exact GoL' }), kMatch]),
      el('div', { class: 'wsp-kpi' }, [el('div', { class: 'wsp-kpi-k', text: 'Bump u = 9s − ½a' }), kU]),
    ]);

    // Left: 16x16 Game of Life canvas
    const cvBoard = el('canvas', { width: 256, height: 256 });
    const boardSub = el('span', { class: 'wsp-panel-sub', text: 'click cell to inspect' });
    const leftPanel = el('div', { class: 'wsp-panel' }, [
      el('div', { class: 'wsp-panel-h' }, [el('span', { text: '16×16 Torus Output Logits (argmax)' }), boardSub]),
      el('div', { class: 'wsp-canvas-wrap' }, [cvBoard]),
    ]);

    // Right: Attention Map + 10-Channel Residual Stream
    const cvAttn = el('canvas', { width: 176, height: 176 });
    const attnSub = el('span', { class: 'wsp-panel-sub', text: 'cell (7, 7) · max=0.1111' });
    const chContainer = el('div', { class: 'wsp-ch-grid' });
    const chTip = el('div', { class: 'wsp-tip good' });

    const rightPanel = el('div', { class: 'wsp-panel' }, [
      el('div', { class: 'wsp-panel-h' }, [el('span', { text: 'Head 0 Softmax Attention (Quartic Cosine Kernel)' }), attnSub]),
      el('div', { style: 'display:grid;grid-template-columns:176px 1fr;gap:14px;align-items:center;' }, [
        el('div', { class: 'wsp-canvas-wrap' }, [cvAttn]),
        el('div', {}, [
          el('div', { style: 'font-size:11.5px;font-weight:600;margin-bottom:4px;', text: '10-Channel Residual Stream (pre-FFN)' }),
          chContainer,
        ]),
      ]),
      chTip,
    ]);

    const body = el('div', { class: 'wsp-body' }, [
      kpis,
      el('div', { class: 'wsp-grid-gol' }, [leftPanel, rightPanel]),
    ]);
    card.appendChild(bar);
    card.appendChild(body);
    fig.insertBefore(card, fig.querySelector('figcaption'));

    const CH_LABELS = ['c0 cos θr', 'c1 sin θr', 'c2 cos2θr', 'c3 sin2θr', 'c4 cos θc', 'c5 sin θc', 'c6 cos2θc', 'c7 sin2θc', 'c8 alive a', 'c9 avg s'];

    function render() {
      const pred = predictGrid();
      const sr = Math.floor(selCell / W), sc = selCell % W;
      let alive = 0, exact = 0;
      for (let i = 0; i < N; i++) {
        alive += pred[i];
        if (pred[i] === gtGrid[i]) exact += 1;
      }

      // Draw Board
      const ctx = cvBoard.getContext('2d');
      const cellPx = cvBoard.width / W;
      const bg = cssVar('--bg', '#ffffff');
      const line = cssVar('--line-2', '#d4d4d4');
      const accent = cssVar('--accent', '#0155bf');
      const bad = cssVar('--bad', '#ad2111');
      const good = cssVar('--good', '#0e9972');

      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, cvBoard.width, cvBoard.height);

      for (let r = 0; r < H; r++) {
        for (let c = 0; c < W; c++) {
          const i = r * W + c;
          const x = c * cellPx, y = r * cellPx;
          if (pred[i]) {
            ctx.fillStyle = pred[i] === gtGrid[i] ? accent : bad;
            ctx.fillRect(x + 1, y + 1, cellPx - 2, cellPx - 2);
          } else if (gtGrid[i]) {
            // False negative: outline in red
            ctx.fillStyle = 'rgba(173, 33, 17, 0.22)';
            ctx.fillRect(x + 1, y + 1, cellPx - 2, cellPx - 2);
          }
          ctx.strokeStyle = line;
          ctx.lineWidth = 0.6;
          ctx.strokeRect(x, y, cellPx, cellPx);
        }
      }
      // Highlight selected cell
      ctx.strokeStyle = good;
      ctx.lineWidth = 2.2;
      ctx.strokeRect(sc * cellPx + 1, sr * cellPx + 1, cellPx - 2, cellPx - 2);

      // Draw Attention Map for selCell
      const actx = cvAttn.getContext('2d');
      const aPx = cvAttn.width / W;
      actx.fillStyle = bg;
      actx.fillRect(0, 0, cvAttn.width, cvAttn.height);
      let maxA = 0, top9Sum = 0;
      const sortedA = Array.from(lastAttnRow).sort((a, b) => b - a);
      maxA = sortedA[0] || 0;
      for (let k = 0; k < 9; k++) top9Sum += sortedA[k] || 0;

      for (let r = 0; r < H; r++) {
        for (let c = 0; c < W; c++) {
          const i = r * W + c;
          const wv = lastAttnRow[i];
          const norm = maxA > 0 ? Math.min(1, wv / 0.12) : 0;
          actx.fillStyle = norm > 0.01 ? `rgba(14, 153, 114, ${0.12 + 0.88 * norm})` : bg;
          actx.fillRect(c * aPx, r * aPx, aPx, aPx);
          actx.strokeStyle = line;
          actx.lineWidth = 0.5;
          actx.strokeRect(c * aPx, r * aPx, aPx, aPx);
        }
      }
      actx.strokeStyle = accent;
      actx.lineWidth = 2;
      actx.strokeRect(sc * aPx + 1, sr * aPx + 1, aPx - 2, aPx - 2);

      // Update KPIs & Channel Bars
      kGen.textContent = String(gen);
      kAlive.textContent = String(alive);
      kMatch.textContent = `${exact} / ${N}`;
      kMatch.className = exact === N ? 'wsp-kpi-v good' : 'wsp-kpi-v bad';
      statusBadge.textContent = exact === N ? '100.0% EXACT' : `${((exact / N) * 100).toFixed(1)}% (${N - exact} err)`;
      statusBadge.className = exact === N ? 'wsp-badge good' : 'wsp-badge bad';

      const aVal = lastPreFfnSel[8];
      const sVal = lastPreFfnSel[9];
      const uVal = 9.0 * sVal - 0.5 * aVal;
      kU.textContent = uVal.toFixed(3);
      attnSub.textContent = `cell (${sr}, ${sc}) · top-9 sum=${top9Sum.toFixed(4)}`;

      chContainer.innerHTML = '';
      for (let d = 0; d < D; d++) {
        const val = lastPreFfnSel[d];
        const frac = Math.min(1, Math.abs(val));
        const fill = el('div', {
          class: 'wsp-ch-fill' + (val < 0 ? ' neg' : d >= 8 ? ' good' : ''),
          style: `left:0;width:${(frac * 100).toFixed(1)}%`,
        });
        chContainer.appendChild(el('div', { class: 'wsp-ch-row' }, [
          el('span', { text: CH_LABELS[d] }),
          el('div', { class: 'wsp-ch-bar' }, [fill]),
          el('span', { style: 'text-align:right;', text: val.toFixed(2) }),
        ]));
      }

      const willLive = uVal >= 2.375 && uVal <= 3.625;
      chTip.className = exact === N ? 'wsp-tip good' : 'wsp-tip bad';
      chTip.innerHTML = `<strong>Cell (${sr}, ${sc})</strong>: Moore sum <code>9s ≈ ${(9 * sVal).toFixed(2)}</code>, self <code>a = ${aVal.toFixed(2)}</code> → unified bump input <code>u = 9s − 0.5a = ${uVal.toFixed(3)}</code> ${willLive ? '∈ [2.375, 3.625] ⇒ <b>NEXT = ALIVE (1)</b>' : '∉ [2.375, 3.625] ⇒ <b>NEXT = DEAD (0)</b>'}. Every loop snaps <code>a</code> back to exact 0 or 1 via the dyadic plateau.`;
    }

    function loadPreset(key) {
      presetKey = key;
      stopPlay();
      const arr = key === 'clear' ? new Array(N).fill(0) : gl.presets[key].grid;
      embedGrid(arr);
      render();
    }

    function stopPlay() {
      playing = false;
      btnPlay.textContent = '▶ Play';
      if (timer) { clearInterval(timer); timer = null; }
    }

    btnPlay.addEventListener('click', () => {
      if (playing) {
        stopPlay();
      } else {
        playing = true;
        btnPlay.textContent = '⏸ Pause';
        timer = setInterval(() => {
          stepTransformer();
          render();
        }, 180);
      }
    });

    btnStep.addEventListener('click', () => {
      stopPlay();
      stepTransformer();
      render();
    });

    btnReset.addEventListener('click', () => loadPreset(presetKey));

    selPreset.addEventListener('change', () => loadPreset(selPreset.value));

    selPrec.addEventListener('change', () => {
      precisionMode = selPrec.value;
      const curBinary = Array.from(gtGrid);
      embedGrid(curBinary);
      render();
    });

    btnInspect.addEventListener('click', () => {
      clickMode = 'inspect';
      btnInspect.classList.add('active');
      btnDraw.classList.remove('active');
      boardSub.textContent = 'click cell to inspect';
    });
    btnDraw.addEventListener('click', () => {
      clickMode = 'draw';
      btnDraw.classList.add('active');
      btnInspect.classList.remove('active');
      boardSub.textContent = 'click cells to toggle alive/dead';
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
        embedGrid(cur);
      } else {
        selCell = idx;
        computeAttentionForSel();
      }
      render();
    });

    loadPreset(presetKey);
  }

  // ===========================================================================
  // FIGURE 2: 25-NETWORK (+2 OURS) WEIGHT-SPACE CENSUS & PRECISION AUDIT
  // ===========================================================================
  function mountCensus(fig, data) {
    const precMap = {};
    for (const p of data.exp1.precision) precMap[`${p.group}:${p.name}`] = p;

    // Combine 25 audited LoopedWSP networks + our 2 new networks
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
    let sortKey = 'total';
    let sortAsc = true;
    let activeName = 'maze_size_1k';

    const card = el('div', { class: 'wsp-card' });
    const filterSeg = el('div', { class: 'wsp-seg' });
    const filters = [
      ['all', 'All (27)'],
      ['core', 'Core (11)'],
      ['more', 'More (14)'],
      ['ours', 'Ours (2)'],
      ['fail', 'FP32 Fail (2)'],
    ];
    const fBtns = {};
    for (const [k, lbl] of filters) {
      const b = el('button', { class: 'wsp-btn' + (k === filter ? ' active' : ''), text: lbl });
      b.addEventListener('click', () => {
        filter = k;
        Object.entries(fBtns).forEach(([fk, fb]) => fb.classList.toggle('active', fk === k));
        render();
      });
      fBtns[k] = b;
      filterSeg.appendChild(b);
    }

    const bar = el('div', { class: 'wsp-bar' }, [
      el('div', { class: 'wsp-bar-title' }, [
        el('span', { text: '25 LoopedWSP Networks + 2 New Constructions · Sparsity & Float32 Audit' }),
        el('span', { class: 'wsp-badge', text: '18 / 20 pass FP32' }),
      ]),
      filterSeg,
    ]);

    const svgWrap = el('div', { class: 'wsp-panel' });
    const tableWrap = el('div', { class: 'wsp-table-wrap' });
    const tipBox = el('div', { class: 'wsp-tip' });

    const body = el('div', { class: 'wsp-body' }, [
      el('div', { class: 'wsp-grid-2' }, [
        svgWrap,
        el('div', {}, [tableWrap, tipBox]),
      ]),
    ]);
    card.appendChild(bar);
    card.appendChild(body);
    fig.insertBefore(card, fig.querySelector('figcaption'));

    function visibleRows() {
      let arr = rows.filter((r) => {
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

    function render() {
      const vis = visibleRows();
      // Scatter plot (log10 total vs log10 nnz)
      const VW = 440, VH = 295, PL = 52, PR = 18, PT = 16, PB = 38;
      const xMin = 2.3, xMax = 7.9, yMin = 1.4, yMax = 6.0;
      const sx = (v) => PL + ((Math.log10(Math.max(1, v)) - xMin) / (xMax - xMin)) * (VW - PL - PR);
      const sy = (v) => VH - PB - ((Math.log10(Math.max(1, v)) - yMin) / (yMax - yMin)) * (VH - PT - PB);

      const svg = svgEl('svg', { class: 'wsp-svg', viewBox: `0 0 ${VW} ${VH}` });
      // Sparsity contour lines: nnz = (1 - s) * total => log10(nnz) = log10(total) + log10(1-s)
      const contours = [[0.9, '90% zero'], [0.99, '99% zero'], [0.999, '99.9% zero']];
      for (const [sp, lbl] of contours) {
        const off = Math.log10(1 - sp);
        const lx1 = Math.max(xMin, yMin - off);
        const lx2 = Math.min(xMax, yMax - off);
        if (lx2 > lx1) {
          svg.appendChild(svgEl('line', {
            x1: sx(Math.pow(10, lx1)), y1: sy(Math.pow(10, lx1 + off)),
            x2: sx(Math.pow(10, lx2)), y2: sy(Math.pow(10, lx2 + off)),
            stroke: 'var(--line-2)', 'stroke-dasharray': '3 3', 'stroke-width': 1,
          }));
          svg.appendChild(svgEl('text', {
            x: sx(Math.pow(10, lx2)) - 2, y: sy(Math.pow(10, lx2 + off)) - 4,
            'font-size': 9, 'text-anchor': 'end', text: lbl,
          }));
        }
      }

      // Axes & Ticks
      svg.appendChild(svgEl('line', { x1: PL, y1: VH - PB, x2: VW - PR, y2: VH - PB, stroke: 'var(--line-2)' }));
      svg.appendChild(svgEl('line', { x1: PL, y1: PT, x2: PL, y2: VH - PB, stroke: 'var(--line-2)' }));
      for (let e = 3; e <= 7; e++) {
        const px = sx(Math.pow(10, e));
        svg.appendChild(svgEl('line', { x1: px, y1: VH - PB, x2: px, y2: VH - PB + 4, stroke: 'var(--line-2)' }));
        svg.appendChild(svgEl('text', { x: px, y: VH - PB + 16, 'font-size': 10, 'text-anchor': 'middle', class: 'mono', text: `10^${e}` }));
      }
      for (let e = 2; e <= 6; e++) {
        const py = sy(Math.pow(10, e));
        svg.appendChild(svgEl('line', { x1: PL - 4, y1: py, x2: PL, y2: py, stroke: 'var(--line-2)' }));
        svg.appendChild(svgEl('text', { x: PL - 7, y: py + 3.5, 'font-size': 10, 'text-anchor': 'end', class: 'mono', text: `10^${e}` }));
      }
      svg.appendChild(svgEl('text', { x: (PL + VW - PR) / 2, y: VH - 4, 'font-size': 11, 'text-anchor': 'middle', text: 'Dense Parameters (log₁₀)' }));
      svg.appendChild(svgEl('text', { x: 13, y: (PT + VH - PB) / 2, 'font-size': 11, 'text-anchor': 'middle', transform: `rotate(-90 13 ${(PT + VH - PB) / 2})`, text: 'Nonzero Weights (log₁₀)' }));

      // Points
      const LABEL_POS = {
        'gol_338_core (ours)': [7, 4, 'start'],
        'maze_891_fp32 (ours)': [8, 12, 'start'],
        'maze_size_1k': [8, -6, 'start'],
        'maze': [7, -4, 'start'],
        'hanoi': [-7, 11, 'end'],
        'clrs_mst_prim': [-7, -6, 'end'],
        'checker': [-7, 12, 'end'],
      };
      for (const r of vis) {
        const cx = sx(r.total), cy = sy(r.nnz);
        const col = r.ours ? '#0e9972' : r.f32 === 'fail' ? '#ad2111' : r.f32 === 'pass' ? '#0155bf' : '#817d79';
        const isAct = r.name === activeName;
        const g = svgEl('g', { style: 'cursor:pointer;' });
        if (isAct) {
          g.appendChild(svgEl('circle', { cx, cy, r: 9, fill: col, 'fill-opacity': 0.18 }));
        }
        g.appendChild(svgEl('circle', {
          cx, cy, r: r.ours ? 5.5 : isAct ? 5.5 : 4.2,
          fill: col, stroke: 'var(--bg)', 'stroke-width': 1.3,
        }));
        if (LABEL_POS[r.name]) {
          const [dx, dy, anchor] = LABEL_POS[r.name];
          g.appendChild(svgEl('text', {
            x: cx + dx, y: cy + dy, 'font-size': 9.2, 'text-anchor': anchor, class: 'mono',
            style: `fill:${col};font-weight:${isAct || r.ours || r.f32 === 'fail' ? 600 : 400}`,
            text: r.name.replace(' (ours)', '*'),
          }));
        }
        g.addEventListener('click', () => { activeName = r.name; render(); });
        svg.appendChild(g);
      }

      svgWrap.innerHTML = '';
      svgWrap.appendChild(el('div', { class: 'wsp-panel-h' }, [
        el('span', { text: 'Dense Footprint vs Nonzero Circuit Size' }),
        el('span', { class: 'wsp-panel-sub', text: 'click any dot' }),
      ]));
      svgWrap.appendChild(svg);
      svgWrap.appendChild(el('div', { class: 'wsp-legend' }, [
        el('span', { class: 'wsp-leg-item' }, [el('span', { class: 'wsp-leg-dot', style: 'background:#0155bf' }), 'FP32 Pass']),
        el('span', { class: 'wsp-leg-item' }, [el('span', { class: 'wsp-leg-dot', style: 'background:#ad2111' }), 'FP32 Fail']),
        el('span', { class: 'wsp-leg-item' }, [el('span', { class: 'wsp-leg-dot', style: 'background:#0e9972' }), 'Ours (FP32 Pass)']),
        el('span', { class: 'wsp-leg-item' }, [el('span', { class: 'wsp-leg-dot', style: 'background:#817d79' }), 'Untested (no runner)']),
      ]));

      // Table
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
          class: cls,
          text: lbl + arrow,
          onclick: () => {
            if (sortKey === k) sortAsc = !sortAsc;
            else { sortKey = k; sortAsc = k === 'name'; }
            render();
          },
        });
      })));

      const tbody = el('tbody', {}, vis.map((r) => {
        const cls = (r.ours ? 'is-ours ' : '') + (r.f32 === 'fail' ? 'is-fail' : '');
        const tr = el('tr', {
          class: cls.trim(),
          style: r.name === activeName ? 'outline:1.5px solid var(--accent);outline-offset:-1px;' : '',
          onclick: () => { activeName = r.name; render(); },
        }, [
          el('td', { text: r.name }),
          el('td', { class: 'num', text: fmtInt(r.total) }),
          el('td', { class: 'num', text: fmtInt(r.nnz) }),
          el('td', { class: 'num', text: `${r.sparsity.toFixed(1)}%` }),
          el('td', { class: 'num', text: fmtSci(r.max_abs) }),
          el('td', { class: 'status-cell', text: r.f32 === 'pass' ? '✓' : r.f32 === 'fail' ? '✗ FAIL' : '—' }),
        ]);
        return tr;
      }));
      tableWrap.innerHTML = '';
      tableWrap.appendChild(el('table', { class: 'wsp-table' }, [thead, tbody]));

      const sel = rows.find((r) => r.name === activeName) || vis[0];
      if (sel) {
        tipBox.className = sel.f32 === 'fail' ? 'wsp-tip bad' : sel.ours ? 'wsp-tip good' : 'wsp-tip';
        tipBox.innerHTML = `<strong>${sel.name}</strong> · <code>d=${sel.d_model}, L=${sel.layers}, H=${sel.heads}</code> · <code>${fmtInt(sel.nnz)}</code> nonzero weights out of <code>${fmtInt(sel.total)}</code> dense (<strong>${sel.sparsity.toFixed(2)}% zeros</strong>) · <code>max|w| = ${fmtSci(sel.max_abs)}</code> · float32: <strong>${sel.f32.toUpperCase()}</strong>.`;
      }
    }

    render();
  }

  // ===========================================================================
  // FIGURE 3: PERTURBATION BASINS (dense_add vs nz_rel) & MANTISSA CLIFF
  // ===========================================================================
  function mountBasin(fig, data) {
    const noiseModels = ['parity', 'chains', 'graph', 'maze_19k', 'maze_928', 'gol_338'];
    const labels = {
      parity: 'parity (24.8k)',
      chains: 'chains (4.8k)',
      graph: 'graph (7.0k)',
      maze_19k: 'maze_19k',
      maze_928: 'maze_928',
      clrs_mst_prim: 'clrs_mst_prim',
      maze_891_fp32: 'maze_891_fp32*',
      gol_338: 'gol_338*',
    };

    let selectedNoise = 'chains';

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
      el('div', { class: 'wsp-bar-title' }, [
        el('span', { text: 'Structural-Zero Isolation Walls & IEEE-754 Mantissa Cliffs' }),
        el('span', { class: 'wsp-badge amber', text: '100×–1,000× zero-wall gap' }),
      ]),
      modelSeg,
    ]);

    const pLeft = el('div', { class: 'wsp-panel' });
    const pRight = el('div', { class: 'wsp-panel' });
    const body = el('div', { class: 'wsp-body' }, [el('div', { class: 'wsp-grid-2' }, [pLeft, pRight])]);
    card.appendChild(bar);
    card.appendChild(body);
    fig.insertBefore(card, fig.querySelector('figcaption'));

    function getNoiseSeries(m) {
      if (m === 'gol_338') return data.exp5.gol.noise_sweep;
      return data.exp2.noise_sweeps[m];
    }

    function renderNoise() {
      const ser = getNoiseSeries(selectedNoise);
      const VW = 440, VH = 250, PL = 46, PR = 18, PT = 16, PB = 38;
      // Map sigma on log10 scale from -10 to -1 (place sigma=0 at -11)
      const sx = (s) => {
        const lx = s === 0 ? -11.2 : Math.log10(s);
        return PL + ((lx - (-11.5)) / (-0.8 - (-11.5))) * (VW - PL - PR);
      };
      const sy = (a) => VH - PB - a * (VH - PT - PB);

      const svg = svgEl('svg', { class: 'wsp-svg', viewBox: `0 0 ${VW} ${VH}` });
      for (const yv of [0, 0.25, 0.5, 0.75, 1.0]) {
        const py = sy(yv);
        svg.appendChild(svgEl('line', { x1: PL, y1: py, x2: VW - PR, y2: py, stroke: 'var(--line)' }));
        svg.appendChild(svgEl('text', { x: PL - 6, y: py + 3.5, 'font-size': 9.5, 'text-anchor': 'end', class: 'mono', text: `${Math.round(yv * 100)}%` }));
      }
      for (const [sv, txt] of [[0, '0'], [1e-10, '10⁻¹⁰'], [1e-8, '10⁻⁸'], [1e-6, '10⁻⁶'], [1e-4, '10⁻⁴'], [1e-2, '10⁻²'], [1e-1, '10⁻¹']]) {
        const px = sx(sv);
        svg.appendChild(svgEl('line', { x1: px, y1: VH - PB, x2: px, y2: VH - PB + 4, stroke: 'var(--line-2)' }));
        svg.appendChild(svgEl('text', { x: px, y: VH - PB + 16, 'font-size': 9.5, 'text-anchor': 'middle', class: 'mono', text: txt }));
      }
      svg.appendChild(svgEl('text', { x: (PL + VW - PR) / 2, y: VH - 4, 'font-size': 10.5, 'text-anchor': 'middle', text: 'Perturbation Scale σ (log scale)' }));

      const modes = [
        ['dense_add', '#ad2111', '', 'Dense additive (breaks 0-walls)'],
        ['nz_rel', '#0155bf', '5 3', 'Nonzero relative (preserves 0-walls)'],
      ];
      for (const [mk, col, dash] of modes) {
        const pts = (ser[mk] || []).map((p) => `${sx(p.sigma).toFixed(1)},${sy(p.acc).toFixed(1)}`);
        if (pts.length) {
          svg.appendChild(svgEl('polyline', {
            points: pts.join(' '), fill: 'none', stroke: col, 'stroke-width': 2.2,
            'stroke-dasharray': dash || null,
          }));
          for (const p of ser[mk]) {
            svg.appendChild(svgEl('circle', { cx: sx(p.sigma), cy: sy(p.acc), r: 3.3, fill: col, stroke: 'var(--bg)', 'stroke-width': 1 }));
          }
        }
      }

      pLeft.innerHTML = '';
      pLeft.appendChild(el('div', { class: 'wsp-panel-h' }, [
        el('span', { text: `Noise Survival: ${labels[selectedNoise]}` }),
        el('span', { class: 'wsp-panel-sub', text: 'exact match accuracy' }),
      ]));
      pLeft.appendChild(svg);
      pLeft.appendChild(el('div', { class: 'wsp-legend' }, [
        el('span', { class: 'wsp-leg-item' }, [el('span', { class: 'wsp-leg-sw', style: 'background:#ad2111' }), 'dense_add (all weights)']),
        el('span', { class: 'wsp-leg-item' }, [el('span', { class: 'wsp-leg-sw', style: 'background:#0155bf;border-top:2px dashed #0155bf;height:0' }), 'nz_rel (nonzeros only)']),
      ]));
    }

    function renderCliff() {
      const VW = 440, VH = 250, PL = 46, PR = 18, PT = 16, PB = 38;
      // X axis: mantissa bits from 53 (left) down to 7 (right)
      const sx = (b) => PL + ((53 - b) / (53 - 7)) * (VW - PL - PR);
      const sy = (a) => VH - PB - a * (VH - PT - PB);

      const svg = svgEl('svg', { class: 'wsp-svg', viewBox: `0 0 ${VW} ${VH}` });
      for (const yv of [0, 0.25, 0.5, 0.75, 1.0]) {
        const py = sy(yv);
        svg.appendChild(svgEl('line', { x1: PL, y1: py, x2: VW - PR, y2: py, stroke: 'var(--line)' }));
        svg.appendChild(svgEl('text', { x: PL - 6, y: py + 3.5, 'font-size': 9.5, 'text-anchor': 'end', class: 'mono', text: `${Math.round(yv * 100)}%` }));
      }

      // Reference format lines: FP32 (24b), FP16 (11b), BF16 (8b)
      for (const [b, name] of [[24, 'FP32'], [11, 'FP16'], [8, 'BF16']]) {
        const px = sx(b);
        svg.appendChild(svgEl('line', { x1: px, y1: PT, x2: px, y2: VH - PB, stroke: 'var(--line-2)', 'stroke-dasharray': '3 3' }));
        svg.appendChild(svgEl('text', { x: px, y: PT - 3, 'font-size': 9, 'text-anchor': 'middle', class: 'mono', text: name }));
      }
      for (const b of [53, 36, 28, 24, 20, 16, 11, 8]) {
        const px = sx(b);
        svg.appendChild(svgEl('text', { x: px, y: VH - PB + 16, 'font-size': 9.5, 'text-anchor': 'middle', class: 'mono', text: `${b}b` }));
      }
      svg.appendChild(svgEl('text', { x: (PL + VW - PR) / 2, y: VH - 4, 'font-size': 10.5, 'text-anchor': 'middle', text: 'IEEE-754 Mantissa Bits Retained (53b FP64 → 8b BF16)' }));

      // Curves: maze_928, clrs_mst_prim, maze_891_fp32 (ours), graph, maze_19k, gol_338 (ours)
      const curves = [
        ['maze_928', data.exp2.mantissa_cliff.maze_928.map(d => ({ b: d.bits, a: d.acc }))],
        ['clrs_mst_prim', data.exp2.mantissa_cliff.clrs_mst_prim.map(d => ({ b: d.bits, a: d.acc }))],
        ['maze_891_fp32', (data.exp5.maze_891_fp32.mantissa_cliff || []).map(d => ({ b: d.bits, a: d.exact ? 1.0 : 0.0 }))],
        ['graph', data.exp2.mantissa_cliff.graph.map(d => ({ b: d.bits, a: d.acc }))],
        ['maze_19k', data.exp2.mantissa_cliff.maze_19k.map(d => ({ b: d.bits, a: d.acc }))],
        ['gol_338', data.exp5.gol.mantissa_cliff_rpentomino_50g.map(d => ({ b: d.bits, a: d.exact ? 1.0 : 0.0 }))],
      ];

      for (const [k, arr] of curves) {
        if (!arr.length) continue;
        const col = COLORS[k] || '#0155bf';
        const isOurs = k === 'maze_891_fp32' || k === 'gol_338';
        const pts = arr.map(p => `${sx(p.b).toFixed(1)},${sy(p.a).toFixed(1)}`);
        svg.appendChild(svgEl('polyline', {
          points: pts.join(' '), fill: 'none', stroke: col,
          'stroke-width': isOurs ? 2.4 : 1.7,
          'stroke-dasharray': isOurs ? '4 2' : null,
        }));
        for (const p of arr) {
          svg.appendChild(svgEl('circle', { cx: sx(p.b), cy: sy(p.a), r: isOurs ? 3.2 : 2.6, fill: col }));
        }
      }

      pRight.innerHTML = '';
      pRight.appendChild(el('div', { class: 'wsp-panel-h' }, [
        el('span', { text: 'Mantissa Bit-Width Cliff' }),
        el('span', { class: 'wsp-panel-sub', text: 'weights + activations' }),
      ]));
      pRight.appendChild(svg);
      pRight.appendChild(el('div', { class: 'wsp-legend' }, curves.map(([k]) => (
        el('span', { class: 'wsp-leg-item' }, [
          el('span', { class: 'wsp-leg-sw', style: `background:${COLORS[k]}` }),
          labels[k],
        ])
      ))));
    }

    renderNoise();
    renderCliff();
  }

  // ===========================================================================
  // FIGURE 4: GENERALIZATION MATRIX, WAVEFRONT SCRUBBER & SNAKE-405
  // ===========================================================================
  function mountGeneralization(fig, data) {
    let tab = 'matrix'; // matrix | wavefront | snake
    let wfIdx = data.maze_wavefront.frames.length - 1;
    let wfPlaying = false;
    let wfTimer = null;

    const card = el('div', { class: 'wsp-card' });
    const tabSeg = el('div', { class: 'wsp-seg' });
    const tabs = [
      ['matrix', '6×6 Grid & Stress Matrix'],
      ['wavefront', '30×30 Wavefront (maze_19k)'],
      ['snake', 'snake_405: R=1415 vs R=1850'],
    ];
    const tBtns = {};
    for (const [k, lbl] of tabs) {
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

    const bar = el('div', { class: 'wsp-bar' }, [
      el('div', { class: 'wsp-bar-title' }, [
        el('span', { text: 'Maze Generalization, Loop-Budget Cutoffs & Wavefront Dynamics' }),
        el('span', { class: 'wsp-badge', text: '6 maze nets tested' }),
      ]),
      tabSeg,
    ]);

    const body = el('div', { class: 'wsp-body' });
    card.appendChild(bar);
    card.appendChild(body);
    fig.insertBefore(card, fig.querySelector('figcaption'));

    function drawMazeGrid(canvas, gridStr, side) {
      const ctx = canvas.getContext('2d');
      const px = canvas.width / side;
      const bg = cssVar('--bg', '#ffffff');
      const wall = cssVar('--fg', '#282828');
      const accent = cssVar('--accent', '#0155bf');
      const good = cssVar('--good', '#0e9972');
      const bad = cssVar('--bad', '#ad2111');
      const visBg = cssVar('--accent-soft', 'rgba(1,85,191,0.14)');

      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      for (let i = 0; i < gridStr.length; i++) {
        const ch = gridStr[i];
        const r = Math.floor(i / side), c = i % side;
        if (ch === '#') ctx.fillStyle = wall;
        else if (ch === 'S') ctx.fillStyle = good;
        else if (ch === 'G') ctx.fillStyle = bad;
        else if (ch === 'o') ctx.fillStyle = accent;
        else if (ch === '.') ctx.fillStyle = visBg;
        else continue;
        ctx.fillRect(c * px, r * px, Math.ceil(px), Math.ceil(px));
      }
    }

    function render() {
      body.innerHTML = '';
      if (tab === 'matrix') {
        const models = ['maze_core_19k', 'maze_size_40k', 'maze_size_20k', 'maze_size_10k', 'maze_size_5k', 'maze_size_1k'];
        const sizes = ['10', '15', '29', '30', '31', '40'];
        const hdr = el('tr', {}, [
          el('th', { class: 'row-h', text: 'Network' }),
          ...sizes.map(s => el('th', { text: `${s}×${s}` })),
          el('th', { text: 'open_room' }),
          el('th', { text: 'unsolvable' }),
          el('th', { text: 'snake_405' }),
        ]);

        const rows = models.map((m) => {
          const gm = data.exp3.grid_matrix[m];
          const am = data.exp3.adv_matrix[m];
          const tds = [el('th', { class: 'row-h', text: m })];
          for (const s of sizes) {
            const c = gm[s];
            const ok = c && c.tie_break;
            tds.push(el('td', {
              class: ok ? 'pass' : 'fail',
              text: ok ? 'EXACT' : (c && c.o_count ? `o=${c.o_count}` : 'FAIL'),
            }));
          }
          const or = am.open_room;
          tds.push(el('td', { class: or.tie_break ? 'pass' : 'fail', text: or.tie_break ? 'EXACT' : 'FAIL' }));
          const un = am.unsolvable;
          tds.push(el('td', { class: un.clean ? 'pass' : 'fail', text: un.clean ? 'CLEAN' : `o=${un.o_count}` }));
          const sn = am.snake_405;
          tds.push(el('td', {
            class: sn.tie_break ? 'pass' : 'warn',
            text: sn.tie_break ? '403/403' : `${sn.o_count}/403`,
          }));
          return el('tr', {}, tds);
        });

        // Add bonus row: maze_size_1k with R=1850 override
        const ov = data.exp3.snake_1k_r1850;
        rows.push(el('tr', {}, [
          el('th', { class: 'row-h', text: 'maze_size_1k (R=1850)' }),
          ...sizes.map(() => el('td', { style: 'color:var(--fg-3);', text: '—' })),
          el('td', { style: 'color:var(--fg-3);', text: '—' }),
          el('td', { style: 'color:var(--fg-3);', text: '—' }),
          el('td', { class: 'pass', text: `${ov.o_count}/403 ✓` }),
        ]));

        body.appendChild(el('div', { style: 'overflow-x:auto;' }, [
          el('table', { class: 'wsp-hm' }, [el('thead', {}, hdr), el('tbody', {}, rows)]),
        ]));
        body.appendChild(el('div', { class: 'wsp-tip' }, [
          el('span', { html: '<strong>Two sharp findings:</strong> (1) Four of the five size-sweep networks hardcode the 30×30 stride (failing even <code>29×29</code> and <code>31×31</code>), whereas <code>maze_core_19k</code> generalizes from <code>10×10</code> to <code>40×40</code>. (2) Every size-sweep network fails <code>snake_405</code> mid-traceback because its hardcoded loop budget expires; simply raising <code>R = 1415 → 1850</code> on <code>maze_size_1k</code> with <strong>zero weight edits</strong> recovers all <code>403/403</code> path cells.' }),
        ]));
      } else if (tab === 'wavefront') {
        const wf = data.maze_wavefront;
        const frames = wf.frames;
        const cv = el('canvas', { width: 300, height: 300 });
        const slider = el('input', { type: 'range', min: 0, max: frames.length - 1, value: wfIdx });
        const lbl = el('span', { class: 'mono', style: 'min-width:110px;text-align:right;' });
        const playBtn = el('button', { class: 'wsp-btn primary', text: '▶ Play' });
        const meta = el('div', { class: 'wsp-tip good' });

        function drawFrame() {
          const fr = frames[wfIdx];
          drawMazeGrid(cv, fr.grid, wf.side);
          lbl.textContent = `loop ${fr.loop} / 224`;
          const phase = fr.loop === 0 ? 'Initial embedding (S & G seeded)'
            : fr.loop < 112 ? `BFS wavefront expanding (${fr.visited} cells touched)`
            : fr.loop === 112 ? 'Wavefront hits goal G (d = 112) — traceback triggers!'
            : fr.loop < 224 ? `Traceback walking back to S (${fr.o_count} / 111 'o' cells)`
            : 'EXACT convergence at loop 224 = 2d (111/111 cells) — fixed point through 4× loops!';
          meta.innerHTML = `<strong>Loop ${fr.loop}</strong> · ${phase}`;
        }

        slider.addEventListener('input', () => {
          wfIdx = Number(slider.value);
          drawFrame();
        });
        playBtn.addEventListener('click', () => {
          if (wfPlaying) {
            wfPlaying = false;
            playBtn.textContent = '▶ Play';
            clearInterval(wfTimer); wfTimer = null;
          } else {
            wfPlaying = true;
            playBtn.textContent = '⏸ Pause';
            if (wfIdx >= frames.length - 1) wfIdx = 0;
            wfTimer = setInterval(() => {
              wfIdx = (wfIdx + 1) % frames.length;
              slider.value = String(wfIdx);
              drawFrame();
            }, 340);
          }
        });

        body.appendChild(el('div', { class: 'wsp-grid-2', style: 'align-items:center;' }, [
          el('div', { class: 'wsp-canvas-wrap' }, [cv]),
          el('div', {}, [
            el('div', { class: 'wsp-panel' }, [
              el('div', { class: 'wsp-panel-h' }, [el('span', { text: 'Real maze_core_19k Loop Scrubber' }), el('span', { class: 'wsp-panel-sub', text: 'd = 112, fixed at 4×' })]),
              el('div', { class: 'wsp-scrubber' }, [playBtn, slider, lbl]),
              meta,
              el('div', { class: 'wsp-legend' }, [
                el('span', { class: 'wsp-leg-item' }, [el('span', { class: 'wsp-leg-dot', style: 'background:var(--good)' }), 'Start S']),
                el('span', { class: 'wsp-leg-item' }, [el('span', { class: 'wsp-leg-dot', style: 'background:var(--bad)' }), 'Goal G']),
                el('span', { class: 'wsp-leg-item' }, [el('span', { class: 'wsp-leg-dot', style: 'background:var(--accent-soft);border:1px solid var(--accent)' }), 'BFS visited']),
                el('span', { class: 'wsp-leg-item' }, [el('span', { class: 'wsp-leg-dot', style: 'background:var(--accent)' }), 'Traceback path o']),
              ]),
            ]),
          ]),
        ]));
        drawFrame();
      } else {
        const sn = data.snake_comparison;
        const cv1 = el('canvas', { width: 270, height: 270 });
        const cv2 = el('canvas', { width: 270, height: 270 });
        drawMazeGrid(cv1, sn.r1415, sn.side);
        drawMazeGrid(cv2, sn.r1850, sn.side);

        body.appendChild(el('div', { class: 'wsp-grid-2' }, [
          el('div', { class: 'wsp-panel' }, [
            el('div', { class: 'wsp-panel-h' }, [el('span', { text: 'maze_size_1k · Default R = 1,415' }), el('span', { class: 'wsp-badge bad', text: `o = ${sn.r1415_o} / 403` })]),
            el('div', { class: 'wsp-canvas-wrap' }, [cv1]),
          ]),
          el('div', { class: 'wsp-panel' }, [
            el('div', { class: 'wsp-panel-h' }, [el('span', { text: 'Same Exact Weights · R = 1,850' }), el('span', { class: 'wsp-badge good', text: `o = ${sn.r1850_o} / 403 EXACT` })]),
            el('div', { class: 'wsp-canvas-wrap' }, [cv2]),
          ]),
        ]));
        body.appendChild(el('div', { class: 'wsp-tip good' }, [
          el('span', { html: '<strong>Budget arithmetic:</strong> <code>maze_size_1k</code> spends <code>945</code> loops on its CORDIC coordinate boot-up, leaving <code>1415 − 945 = 470</code> solve loops. On <code>snake_405</code> (shortest path <code>d = 404</code>), BFS uses <code>403</code> loops and only <code>67</code> loops remain for traceback—exactly matching the observed <code>67</code> emitted <code>o</code> cells! Extending <code>R</code> to <code>1850</code> finishes the entire <code>403</code>-cell corridor.' }),
        ]));
      }
    }

    render();
  }

  // ===========================================================================
  // FIGURE 5: 1D LOSS LANDSCAPE SLICES & WHY ADAM DESTROYS W*
  // ===========================================================================
  function mountLandscape(fig, data) {
    let sliceNet = 'chains';
    let metric = 'loss'; // loss | acc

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
    const bLoss = el('button', { class: 'wsp-btn active', text: 'Cross-Entropy' });
    const bAcc = el('button', { class: 'wsp-btn', text: 'Accuracy' });
    bLoss.addEventListener('click', () => { metric = 'loss'; bLoss.classList.add('active'); bAcc.classList.remove('active'); renderSlice(); });
    bAcc.addEventListener('click', () => { metric = 'acc'; bAcc.classList.add('active'); bLoss.classList.remove('active'); renderSlice(); });
    metSeg.append(bLoss, bAcc);

    const bar = el('div', { class: 'wsp-bar' }, [
      el('div', { class: 'wsp-bar-title' }, [
        el('span', { text: 'Loss Landscape Around W* & Exact-BPTT Adam on Parity' }),
        el('span', { class: 'wsp-badge bad', text: '‖∇L(W*)‖ = 76.4' }),
      ]),
      el('div', { class: 'wsp-controls' }, [netSeg, metSeg]),
    ]);

    const pLeft = el('div', { class: 'wsp-panel' });
    const pRight = el('div', { class: 'wsp-panel' });
    const body = el('div', { class: 'wsp-body' }, [el('div', { class: 'wsp-grid-2' }, [pLeft, pRight])]);
    card.appendChild(bar);
    card.appendChild(body);
    fig.insertBefore(card, fig.querySelector('figcaption'));

    function renderSlice() {
      const sl = data.exp4.loss_slices_1d[sliceNet];
      const VW = 440, VH = 250, PL = 48, PR = 16, PT = 16, PB = 38;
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
        svg.appendChild(svgEl('line', { x1: PL, y1: py, x2: VW - PR, y2: py, stroke: 'var(--line)' }));
        svg.appendChild(svgEl('text', {
          x: PL - 6, y: py + 3.5, 'font-size': 9.5, 'text-anchor': 'end', class: 'mono',
          text: metric === 'acc' ? `${Math.round(yv * 100)}%` : yv.toFixed(1),
        }));
      }
      for (const [av, txt] of [[0, '0'], [1e-5, '10⁻⁵'], [3e-4, '3×10⁻⁴'], [3e-3, '3×10⁻³'], [3e-2, '3×10⁻²'], [0.3, '0.3'], [3, '3']]) {
        const px = sx(av);
        svg.appendChild(svgEl('line', { x1: px, y1: VH - PB, x2: px, y2: VH - PB + 4, stroke: 'var(--line-2)' }));
        svg.appendChild(svgEl('text', { x: px, y: VH - PB + 16, 'font-size': 9.2, 'text-anchor': 'middle', class: 'mono', text: txt }));
      }
      svg.appendChild(svgEl('text', { x: (PL + VW - PR) / 2, y: VH - 4, 'font-size': 10.5, 'text-anchor': 'middle', text: 'Step distance α along unit vector u (W* + αu)' }));

      for (const [k, col, dash] of [['dense_unit', '#ad2111', ''], ['sparse_unit', '#0155bf', '5 3']]) {
        const arr = sl[k];
        const pts = arr.map(p => `${sx(p.alpha).toFixed(1)},${sy(metric === 'acc' ? p.acc : p.loss).toFixed(1)}`);
        svg.appendChild(svgEl('polyline', { points: pts.join(' '), fill: 'none', stroke: col, 'stroke-width': 2.3, 'stroke-dasharray': dash || null }));
        for (const p of arr) {
          svg.appendChild(svgEl('circle', { cx: sx(p.alpha), cy: sy(metric === 'acc' ? p.acc : p.loss), r: 3.3, fill: col, stroke: 'var(--bg)', 'stroke-width': 1 }));
        }
      }

      pLeft.innerHTML = '';
      pLeft.appendChild(el('div', { class: 'wsp-panel-h' }, [
        el('span', { text: `1D Slice L(W* + αu): ${sliceNet}` }),
        el('span', { class: 'wsp-panel-sub', text: metric === 'acc' ? 'accuracy' : 'cross-entropy' }),
      ]));
      pLeft.appendChild(svg);
      pLeft.appendChild(el('div', { class: 'wsp-legend' }, [
        el('span', { class: 'wsp-leg-item' }, [el('span', { class: 'wsp-leg-sw', style: 'background:#ad2111' }), 'Dense unit direction']),
        el('span', { class: 'wsp-leg-item' }, [el('span', { class: 'wsp-leg-sw', style: 'background:#0155bf;border-top:2px dashed #0155bf;height:0' }), 'Sparse-support unit direction']),
      ]));
    }

    function renderAdam() {
      const scratch = data.exp4.parity_adam_scratch;
      const avgScratch = scratch.reduce((s, r) => s + r.final_acc, 0) / scratch.length;
      const cmp = data.exp4.parity_sparse_vs_dense_adam || [];

      // Curate 6 crystal-clear bars
      const findCmp = (sub) => cmp.find(r => r.label.includes(sub));
      const bars = [
        { label: 'Xavier scratch (5 seeds mean)', init: 0.494, fin: avgScratch, col: '#817d79', note: `L=${scratch[0].final_loss.toFixed(2)}` },
        { label: 'W* exact → Dense Adam (3e−3)', init: 1.0, fin: (findCmp('W* exact, dense Adam lr=3e-3') || { final_acc: 0.508 }).final_acc, col: '#ad2111', note: 'L: 0.31→0.69' },
        { label: 'W* exact → Dense Adam (1e−4)', init: 1.0, fin: (findCmp('W* exact, dense Adam lr=1e-4') || { final_acc: 0.508 }).final_acc, col: '#ad2111', note: 'L: 0.31→0.69' },
        { label: 'W* + 5% nz → Dense Adam', init: 0.516, fin: (findCmp('5% nz_rel, dense') || { final_acc: 0.430 }).final_acc, col: '#af3a03', note: 'L→8.11' },
        { label: 'W* + 5% nz → Sparse Adam', init: 0.516, fin: (findCmp('5% nz_rel, sparse') || { final_acc: 0.539 }).final_acc, col: '#b57614', note: 'no recovery' },
        { label: 'W* exact → Sparse Adam (3e−3)', init: 1.0, fin: (findCmp('W* exact, sparse-grad') || { final_acc: 1.0 }).final_acc, col: '#0e9972', note: 'L: 0.31→0.075 ✓' },
      ];

      const VW = 440, VH = 250, PL = 178, PR = 58, PT = 14, PB = 28;
      const rowH = (VH - PT - PB) / bars.length;
      const sx = (v) => PL + v * (VW - PL - PR);

      const svg = svgEl('svg', { class: 'wsp-svg', viewBox: `0 0 ${VW} ${VH}` });
      // Chance line at 50%
      svg.appendChild(svgEl('line', { x1: sx(0.5), y1: PT, x2: sx(0.5), y2: VH - PB, stroke: 'var(--line-2)', 'stroke-dasharray': '3 3' }));
      svg.appendChild(svgEl('text', { x: sx(0.5), y: VH - 10, 'font-size': 9.5, 'text-anchor': 'middle', class: 'mono', text: '50% chance' }));
      svg.appendChild(svgEl('text', { x: sx(1.0), y: VH - 10, 'font-size': 9.5, 'text-anchor': 'middle', class: 'mono', text: '100%' }));

      bars.forEach((b, idx) => {
        const y = PT + idx * rowH + 6;
        const bh = rowH - 12;
        svg.appendChild(svgEl('text', { x: PL - 8, y: y + bh / 2 + 3.5, 'font-size': 10, 'text-anchor': 'end', text: b.label }));
        svg.appendChild(svgEl('rect', { x: PL, y, width: VW - PL - PR, height: bh, rx: 3, fill: 'var(--subtle)' }));
        svg.appendChild(svgEl('rect', { x: PL, y, width: Math.max(2, b.fin * (VW - PL - PR)), height: bh, rx: 3, fill: b.col, 'fill-opacity': 0.85 }));
        // Initial accuracy marker tick
        svg.appendChild(svgEl('line', { x1: sx(b.init), y1: y - 2, x2: sx(b.init), y2: y + bh + 2, stroke: 'var(--fg)', 'stroke-width': 1.5 }));
        svg.appendChild(svgEl('text', { x: VW - PR + 5, y: y + bh / 2 + 3.5, 'font-size': 9.5, class: 'mono', style: `fill:${b.col};font-weight:600`, text: `${(b.fin * 100).toFixed(0)}%` }));
      });

      pRight.innerHTML = '';
      pRight.appendChild(el('div', { class: 'wsp-panel-h' }, [
        el('span', { text: 'Exact-BPTT Adam on Parity (n=16, R=16)' }),
        el('span', { class: 'wsp-panel-sub', text: 'bar = final, tick = init' }),
      ]));
      pRight.appendChild(svg);
      pRight.appendChild(el('div', { class: 'wsp-tip bad' }, [
        el('span', { html: '<strong>The Adam Paradox:</strong> Starting <em>exactly</em> at <code>W*</code> (100% accuracy, <code>L = 0.313</code>), dense Adam collapses accuracy to <strong>50.8%</strong> even at <code>lr = 10⁻⁴</code> because it updates the 700 zero isolation walls. Masking gradients to the 101 nonzero support lets Adam push loss down to <code>0.075</code> at <strong>100% accuracy</strong>.' }),
      ]));
    }

    renderSlice();
    renderAdam();
  }

  // ===========================================================================
  // BOOTSTRAP
  // ===========================================================================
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

    if (golEl) { mountGolLab(golEl, data); golEl.classList.add('ready'); }
    if (cenEl) { mountCensus(cenEl, data); cenEl.classList.add('ready'); }
    if (basEl) { mountBasin(basEl, data); basEl.classList.add('ready'); }
    if (genEl) { mountGeneralization(genEl, data); genEl.classList.add('ready'); }
    if (lanEl) { mountLandscape(lanEl, data); lanEl.classList.add('ready'); }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
